import { ROLES } from '@/constants/ConstantsDomain';
import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import { authService } from '@/services/auth.service';
import { appStorage, kvStorage } from '@/services/storage.service';
import { useAuthStore } from '@/store/auth.store';
import { useRoleStore } from '@/store/role.store';

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.0' } },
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

describe('authService', () => {
  beforeEach(async () => {
    jest.restoreAllMocks();
    kvStorage.clearAll();
    useRoleStore.getState().reset();
    await useAuthStore.getState().signOut();
  });

  it('sends OTP without requiring auth header', async () => {
    const postSpy = jest.spyOn(apiClient, 'post').mockResolvedValueOnce({
      otpRequestId: 'otp-req-1',
      resendAvailableAt: '2026-12-20T15:00:30Z',
    });

    const result = await authService.sendPhoneOtp('9845012345');
    expect(result.otpRequestId).toBe('otp-req-1');
    expect(postSpy).toHaveBeenCalledWith(
      ENDPOINTS.AUTH.OTP_SEND,
      { phone: '9845012345' },
      { requiresAuth: false },
    );
  });

  it('verifies OTP and hydrates authStore, roleStore, and storage', async () => {
    jest.spyOn(apiClient, 'post').mockResolvedValueOnce({
      user: {
        id: 'u-1',
        name: 'Aditya P.',
        phone: '+91 98450 12345',
        verified: true,
        role: ROLES.HOMEOWNER,
        termsAccepted: true,
      },
      accessToken: 'acc-1',
      refreshToken: 'ref-1',
    });

    await authService.verifyPhoneOtp({
      phone: '9845012345',
      otp: '123456',
      otpRequestId: 'otp-req-1',
    });

    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().user?.id).toBe('u-1');
    expect(useAuthStore.getState().termsAccepted).toBe(true);
    expect(useRoleStore.getState().activeRole).toBe(ROLES.HOMEOWNER);
    expect(await appStorage.getAccessToken()).toBe('acc-1');
  });

  it('updates role across roleStore and authStore, and cleans up on logout', async () => {
    await useAuthStore.getState().signIn({
      user: {
        id: 'u-1',
        name: 'Aditya P.',
        phone: '+91 98450 12345',
        verified: true,
        role: ROLES.DRIVER,
      },
      accessToken: 'acc-1',
      refreshToken: 'ref-1',
    });

    jest.spyOn(apiClient, 'patch').mockResolvedValueOnce({ role: ROLES.COMMERCIAL });
    await authService.updateRole(ROLES.COMMERCIAL);

    expect(useRoleStore.getState().activeRole).toBe(ROLES.COMMERCIAL);
    expect(useAuthStore.getState().user?.role).toBe(ROLES.COMMERCIAL);

    jest.spyOn(apiClient, 'post').mockRejectedValueOnce(new Error('offline'));
    await authService.logout();

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
    expect(useRoleStore.getState().activeRole).toBe(ROLES.DRIVER);
    expect(await appStorage.getAccessToken()).toBeNull();
  });
});
