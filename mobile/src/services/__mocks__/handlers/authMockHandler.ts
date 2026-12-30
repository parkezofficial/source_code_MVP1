import {
  API_ERROR_CODES,
  DEFAULT_ROLE,
  HTTP_METHODS,
  HTTP_STATUS,
  PROFILE_DEFAULTS,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { normalizeApiError } from '@/middlewares/error.interceptor';
import { createUuid, type ApiRequestOptions } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import { useAuthStore } from '@/store/auth.store';
import { useRoleStore } from '@/store/role.store';
import type { AuthUserDTO } from '@/types/TypesApi';
import type { Role } from '@/types/TypesDomain';

/** File-local demo OTP and default display name for `__DEV__` login simulation. */
const DEV_DEMO_OTP = '123456';
const DEV_DEMO_USER_NAME = 'PullOver Member';

let mockUser: AuthUserDTO = buildInitialMockUser();

function buildInitialMockUser(): AuthUserDTO {
  return {
    id: 'demo-user-1',
    name: DEV_DEMO_USER_NAME,
    phone: PROFILE_DEFAULTS.SUPPORT_PHONE,
    verified: true,
    role: DEFAULT_ROLE,
    termsAccepted: false,
  };
}

/** Resets simulated auth user state back to initial defaults (used in Jest tests). */
export function resetAuthMockState(): void {
  mockUser = buildInitialMockUser();
}

/**
 * Simulated backend handler for `/app-config`, `/auth/*`, and `/users/me/(terms|role|subscriptions)`.
 */
export function handleAuthMockRequests(
  path: string,
  options: ApiRequestOptions,
): { matched: boolean; data?: unknown } {
  const method = options.method ?? HTTP_METHODS.GET;

  if (path === ENDPOINTS.APP_CONFIG && method === HTTP_METHODS.GET) {
    return {
      matched: true,
      data: { serverTime: new Date().toISOString() },
    };
  }

  if (path === ENDPOINTS.AUTH.OTP_SEND && method === HTTP_METHODS.POST) {
    return {
      matched: true,
      data: {
        otpRequestId: `otp-${Date.now()}`,
        resendAvailableAt: new Date(Date.now() + 30_000).toISOString(),
      },
    };
  }

  if (path === ENDPOINTS.AUTH.OTP_VERIFY && method === HTTP_METHODS.POST) {
    const body = (options.body ?? {}) as { phone?: string; otp?: string };
    if (body.otp !== DEV_DEMO_OTP) {
      throw normalizeApiError({
        status: HTTP_STATUS.BAD_REQUEST,
        payload: {
          code: API_ERROR_CODES.UNKNOWN_ERROR,
          message: MESSAGES.onboarding.INVALID_OTP_BODY,
          requestId: createUuid(),
        },
      });
    }

    const activeRole = useRoleStore.getState().activeRole;
    const termsAccepted = useAuthStore.getState().termsAccepted;
    const phone = body.phone ? `+91 ${body.phone}` : PROFILE_DEFAULTS.SUPPORT_PHONE;
    mockUser = {
      ...mockUser,
      phone,
      role: activeRole,
      termsAccepted,
    };

    return {
      matched: true,
      data: {
        user: { ...mockUser },
        accessToken: 'dev-access-token',
        refreshToken: 'dev-refresh-token',
      },
    };
  }

  if (path === ENDPOINTS.USERS.TERMS && method === HTTP_METHODS.POST) {
    mockUser = { ...mockUser, termsAccepted: true };
    return { matched: true, data: { termsAccepted: true } };
  }

  if (path === ENDPOINTS.USERS.ROLE && method === HTTP_METHODS.PATCH) {
    const body = (options.body ?? {}) as { role?: Role };
    const role = body.role ?? DEFAULT_ROLE;
    mockUser = { ...mockUser, role };
    return { matched: true, data: { role } };
  }

  if (path === ENDPOINTS.USERS.SUBSCRIPTIONS && method === HTTP_METHODS.POST) {
    const body = (options.body ?? {}) as { planId?: string };
    return {
      matched: true,
      data: {
        planId: body.planId ?? 'pro-lot',
        status: 'active' as const,
        renewsAt: new Date(Date.now() + 30 * 86_400_000).toISOString(),
      },
    };
  }

  if (path === ENDPOINTS.AUTH.LOGOUT && method === HTTP_METHODS.POST) {
    return { matched: true, data: undefined };
  }

  return { matched: false };
}
