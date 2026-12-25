import { COMMERCIAL_PRO_PLAN } from '@/constants/ConstantsAppConfig';
import { DEFAULT_ROLE, ROLES, VEHICLE_TYPES } from '@/constants/ConstantsDomain';
import { AppApiError } from '@/middlewares/error.interceptor';
import {
  installDevMockHandler,
  resetDevMockState,
} from '@/services/__mocks__/devMockHandler';
import { registerDevMockHandler } from '@/services/api/client';
import { authService } from '@/services/auth.service';
import { kvStorage } from '@/services/storage.service';
import { vehiclesService } from '@/services/vehicles.service';
import { useAuthStore } from '@/store/auth.store';
import { useRoleStore } from '@/store/role.store';

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.0' } },
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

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

describe('devMockHandler (vehicles)', () => {
  beforeEach(() => {
    kvStorage.clearAll();
    useRoleStore.getState().reset();
    resetDevMockState();
    installDevMockHandler();
  });

  afterAll(() => {
    registerDevMockHandler(null);
  });

  it('supports GET, POST, PUT, and DELETE for vehicles via vehiclesService', async () => {
    const initial = await vehiclesService.getVehicles();
    expect(initial.length).toBeGreaterThan(0);

    const created = await vehiclesService.createVehicle({
      name: 'Tata Nexon EV',
      type: VEHICLE_TYPES.CAR,
      category: 'SUV',
      plate: 'KA-01-EV-2026',
      color: 'Teal',
      lengthM: 3.99,
      widthM: 1.81,
      heightM: 1.61,
      primary: true,
    });
    expect(useRoleStore.getState().selectedVehicleId).toBe(created.id);

    const updated = await vehiclesService.updateVehicle(created.id, {
      color: 'White',
    });
    expect(updated.color).toBe('White');

    await vehiclesService.deleteVehicle(created.id);
    expect(useRoleStore.getState().selectedVehicleId).toBeNull();

    const afterDelete = await vehiclesService.getVehicles();
    expect(afterDelete.some((v) => v.id === created.id)).toBe(false);
  });

  it('throws 404 AppApiError when updating a missing vehicle', async () => {
    await expect(
      vehiclesService.updateVehicle('missing-id', { color: 'Black' }),
    ).rejects.toBeInstanceOf(AppApiError);
  });

  it('supports auth onboarding flow via authService in dev mock mode', async () => {
    const sent = await authService.sendPhoneOtp('9845012345');
    expect(sent.otpRequestId).toBeTruthy();

    await expect(
      authService.verifyPhoneOtp({
        phone: '9845012345',
        otp: '000000',
        otpRequestId: sent.otpRequestId,
      }),
    ).rejects.toBeInstanceOf(AppApiError);

    const session = await authService.verifyPhoneOtp({
      phone: '9845012345',
      otp: '123456',
      otpRequestId: sent.otpRequestId,
    });
    expect(session.accessToken).toBe('dev-access-token');
    expect(useAuthStore.getState().isAuthenticated).toBe(true);

    const termsRes = await authService.acceptTerms();
    expect(termsRes.termsAccepted).toBe(true);

    const roleRes = await authService.updateRole(ROLES.COMMERCIAL);
    expect(roleRes.role).toBe(ROLES.COMMERCIAL);

    const subRes = await authService.activateSubscription(COMMERCIAL_PRO_PLAN.ID);
    expect(subRes.planId).toBe(COMMERCIAL_PRO_PLAN.ID);
    expect(subRes.status).toBe('active');

    await authService.logout();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useRoleStore.getState().activeRole).toBe(DEFAULT_ROLE);
  });
});
