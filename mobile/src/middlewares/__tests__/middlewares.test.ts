import { QueryClient } from '@tanstack/react-query';
import { AppState, type AppStateStatus } from 'react-native';

import { API_ERROR_CODES, HTTP_STATUS, ROLES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import {
  subscribeAppLifecycle,
  syncServerClockOffset,
} from '@/middlewares/appState.middleware';
import {
  attachAuthHeader,
  refreshAccessTokenWithMutex,
} from '@/middlewares/auth.interceptor';
import {
  AppApiError,
  normalizeApiError,
  registerErrorReporter,
} from '@/middlewares/error.interceptor';
import { appStorage, kvStorage } from '@/services/storage.service';
import { useAuthStore } from '@/store/auth.store';
import { useUiStore } from '@/store/ui.store';

let mockAppStateHandler: ((state: AppStateStatus) => void) | null = null;
const mockRemoveSubscription = jest.fn();

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
  AppState: {
    currentState: 'background',
    addEventListener: jest.fn((_event: string, handler: (state: AppStateStatus) => void) => {
      mockAppStateHandler = handler;
      return { remove: mockRemoveSubscription };
    }),
  },
}));

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
});

jest.mock('react-native-mmkv', () => {
  const store = new Map<string, string | number | boolean>();
  return {
    createMMKV: jest.fn(() => ({
      getString: (key: string) => {
        const value = store.get(key);
        return typeof value === 'string' ? value : undefined;
      },
      getNumber: (key: string) => {
        const value = store.get(key);
        return typeof value === 'number' ? value : undefined;
      },
      getBoolean: (key: string) => {
        const value = store.get(key);
        return typeof value === 'boolean' ? value : undefined;
      },
      set: (key: string, value: string | number | boolean) => {
        store.set(key, value);
      },
      remove: (key: string) => store.delete(key),
      clearAll: () => store.clear(),
    })),
  };
});

describe('Middlewares', () => {
  beforeEach(async () => {
    kvStorage.clearAll();
    registerErrorReporter(null);
    useUiStore.getState().setOffline(false);
    useUiStore.getState().setServerClockOffset(0);
    await useAuthStore.getState().signOut();
    mockAppStateHandler = null;
    mockRemoveSubscription.mockClear();
  });

  it('attaches Bearer token when signed in and omits it when signed out', async () => {
    expect(await attachAuthHeader({ 'X-Test': '1' })).toEqual({ 'X-Test': '1' });

    await appStorage.setAuthTokens('access-abc', 'refresh-xyz');
    expect(await attachAuthHeader({ 'X-Test': '1' })).toEqual({
      'X-Test': '1',
      Authorization: 'Bearer access-abc',
    });
  });

  it('shares a single refresh flight across concurrent 401 calls and signs out on failure', async () => {
    await appStorage.setAuthTokens('expired-access', 'valid-refresh');

    const refreshHandler = jest.fn(async (token: string) => {
      expect(token).toBe('valid-refresh');
      return { accessToken: 'new-access', refreshToken: 'new-refresh' };
    });

    const [t1, t2, t3] = await Promise.all([
      refreshAccessTokenWithMutex(refreshHandler),
      refreshAccessTokenWithMutex(refreshHandler),
      refreshAccessTokenWithMutex(refreshHandler),
    ]);

    expect(refreshHandler).toHaveBeenCalledTimes(1);
    expect([t1, t2, t3]).toEqual(['new-access', 'new-access', 'new-access']);
    expect(await appStorage.getAccessToken()).toBe('new-access');
    expect(await appStorage.getRefreshToken()).toBe('new-refresh');

    await useAuthStore.getState().signIn({
      user: {
        id: 'u1',
        name: 'Driver',
        phone: '+91 90000 00000',
        verified: true,
        role: ROLES.DRIVER,
      },
      accessToken: 'a1',
      refreshToken: 'r1',
    });

    const failedRefresh = jest.fn(async () => {
      throw new Error('Refresh revoked');
    });
    expect(await refreshAccessTokenWithMutex(failedRefresh)).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(await appStorage.getAccessToken()).toBeNull();
  });

  it('normalizes structured ApiError codes, dynamic Retry-After, offline, and 5xx reporting', () => {
    const reporter = jest.fn();
    registerErrorReporter(reporter);

    const quotaErr = normalizeApiError({
      status: HTTP_STATUS.CONFLICT,
      payload: {
        code: API_ERROR_CODES.QUOTA_EXHAUSTED,
        message: 'Raw server message',
        requestId: 'req-123',
      },
    });
    expect(quotaErr).toBeInstanceOf(AppApiError);
    expect(quotaErr.userMessage).toBe(MESSAGES.booking.QUOTA_EXHAUSTED);
    expect(quotaErr.requestId).toBe('req-123');
    expect(reporter).not.toHaveBeenCalled();

    const pinLockedErr = normalizeApiError({
      status: HTTP_STATUS.TOO_MANY_REQUESTS,
      payload: {
        code: API_ERROR_CODES.PIN_LOCKED_OUT,
        requestId: 'req-429',
        details: { retryAfterSeconds: 45 },
      },
    });
    expect(pinLockedErr.userMessage).toBe(MESSAGES.booking.PIN_LOCKED_OUT(45));

    const offlineErr = normalizeApiError({ isOffline: true, fallbackRequestId: 'req-off' });
    expect(offlineErr.code).toBe(API_ERROR_CODES.NETWORK_OFFLINE);
    expect(offlineErr.userMessage).toBe(MESSAGES.network.OFFLINE);
    expect(reporter).not.toHaveBeenCalled();

    const serverErr = normalizeApiError({
      status: HTTP_STATUS.INTERNAL_SERVER_ERROR,
      payload: { requestId: 'req-500' },
    });
    expect(serverErr.code).toBe(API_ERROR_CODES.UNKNOWN_ERROR);
    expect(reporter).toHaveBeenCalledWith(serverErr);
  });

  it('syncs serverClockOffset and invalidates queries on foreground resume and reconnect', async () => {
    const offset = syncServerClockOffset(10_500, 10_000);
    expect(offset).toBe(500);
    expect(useUiStore.getState().serverClockOffset).toBe(500);

    const queryClient = new QueryClient();
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries').mockResolvedValue();

    const connectivity: { listener?: (connected: boolean) => void } = {};
    const onSyncServerTime = jest.fn(async () => 22_000);

    const unsubscribe = subscribeAppLifecycle({
      queryClient,
      onSyncServerTime,
      registerConnectivityListener: (cb) => {
        connectivity.listener = cb;
        return jest.fn();
      },
    });

    expect(AppState.addEventListener).toHaveBeenCalled();
    mockAppStateHandler?.('active');
    await Promise.resolve();
    await Promise.resolve();

    expect(onSyncServerTime).toHaveBeenCalledTimes(1);
    expect(invalidateSpy).toHaveBeenCalledTimes(1);

    connectivity.listener?.(false);
    expect(useUiStore.getState().isOffline).toBe(true);

    connectivity.listener?.(true);
    await Promise.resolve();
    await Promise.resolve();

    expect(useUiStore.getState().isOffline).toBe(false);
    expect(onSyncServerTime).toHaveBeenCalledTimes(2);
    expect(invalidateSpy).toHaveBeenCalledTimes(2);

    unsubscribe();
    expect(mockRemoveSubscription).toHaveBeenCalled();
    queryClient.clear();
  });
});
