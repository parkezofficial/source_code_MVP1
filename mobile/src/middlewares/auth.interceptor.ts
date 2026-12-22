import { AUTH_HEADER_PREFIX } from '@/constants/ConstantsDomain';
import { appStorage } from '@/services/storage.service';
import { useAuthStore } from '@/store/auth.store';

export interface AuthTokenPair {
  accessToken: string;
  refreshToken: string;
}

export type RefreshTokenHandler = (refreshToken: string) => Promise<AuthTokenPair>;

let inFlightRefresh: Promise<string | null> | null = null;

/**
 * Attaches the Bearer access token from encrypted SecureStore to outgoing headers.
 */
export async function attachAuthHeader(
  headers: Record<string, string> = {},
): Promise<Record<string, string>> {
  const token = await appStorage.getAccessToken();
  if (!token) {
    return { ...headers };
  }

  return {
    ...headers,
    Authorization: `${AUTH_HEADER_PREFIX}${token}`,
  };
}

/**
 * Single-flight 401 refresh mutex. Concurrent callers share one refresh promise
 * so expired tokens never trigger parallel refresh races or premature sign-out.
 */
export async function refreshAccessTokenWithMutex(
  refreshHandler: RefreshTokenHandler,
): Promise<string | null> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = (async () => {
    try {
      const refreshToken = await appStorage.getRefreshToken();
      if (!refreshToken) {
        await useAuthStore.getState().signOut();
        return null;
      }

      const nextTokens = await refreshHandler(refreshToken);
      await appStorage.setAuthTokens(nextTokens.accessToken, nextTokens.refreshToken);
      return nextTokens.accessToken;
    } catch {
      await useAuthStore.getState().signOut();
      return null;
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}
