import {
  API_ERROR_CODES,
  DEFAULT_ROLE,
  HTTP_METHODS,
  HTTP_STATUS,
  PROFILE_DEFAULTS,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { normalizeApiError } from '@/middlewares/error.interceptor';
import { INITIAL_VEHICLES } from '@/services/__mocks__/mockData';
import {
  createUuid,
  registerDevMockHandler,
  type ApiRequestOptions,
  type DevMockHandler,
} from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import { useAuthStore } from '@/store/auth.store';
import { useRoleStore } from '@/store/role.store';
import type {
  AuthUserDTO,
  CreateVehicleInput,
  UpdateVehicleInput,
} from '@/types/TypesApi';
import type { Role, Vehicle } from '@/types/TypesDomain';

const DEV_DEMO_OTP = '123456';
const DEV_DEMO_USER_NAME = 'PullOver Member';

let mockVehicles: Vehicle[] = INITIAL_VEHICLES.map((vehicle) => ({ ...vehicle }));
let mockUser: AuthUserDTO = {
  id: 'demo-user-1',
  name: DEV_DEMO_USER_NAME,
  phone: PROFILE_DEFAULTS.SUPPORT_PHONE,
  verified: true,
  role: DEFAULT_ROLE,
  termsAccepted: false,
};

/** Resets in-memory mock collections back to initial seed fixtures (used in tests). */
export function resetDevMockState(): void {
  mockVehicles = INITIAL_VEHICLES.map((vehicle) => ({ ...vehicle }));
  mockUser = {
    id: 'demo-user-1',
    name: DEV_DEMO_USER_NAME,
    phone: PROFILE_DEFAULTS.SUPPORT_PHONE,
    verified: true,
    role: DEFAULT_ROLE,
    termsAccepted: false,
  };
}

function extractVehicleId(path: string): string | null {
  const prefix = `${ENDPOINTS.VEHICLES.LIST}/`;
  if (!path.startsWith(prefix)) {
    return null;
  }
  const id = path.slice(prefix.length).split('?')[0];
  return id.length > 0 ? id : null;
}

function notFoundVehicleError() {
  return normalizeApiError({
    status: HTTP_STATUS.NOT_FOUND,
    payload: {
      code: API_ERROR_CODES.VEHICLE_NOT_EXIST,
      message: MESSAGES.notExist.VEHICLE_NOT_EXIST,
      requestId: createUuid(),
    },
  });
}

function handleVehicleRequests(
  path: string,
  options: ApiRequestOptions,
): { matched: boolean; data?: unknown } {
  const method = options.method ?? HTTP_METHODS.GET;

  if (path === ENDPOINTS.VEHICLES.LIST) {
    if (method === HTTP_METHODS.GET) {
      return {
        matched: true,
        data: mockVehicles.map((vehicle) => ({ ...vehicle })),
      };
    }

    if (method === HTTP_METHODS.POST) {
      const input = options.body as CreateVehicleInput;
      if (input.primary) {
        mockVehicles = mockVehicles.map((vehicle) => ({ ...vehicle, primary: false }));
      }
      const created: Vehicle = {
        ...input,
        id: `veh-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      };
      mockVehicles = [...mockVehicles, created];
      return { matched: true, data: { ...created } };
    }
  }

  const vehicleId = extractVehicleId(path);
  if (!vehicleId) {
    return { matched: false };
  }

  const index = mockVehicles.findIndex((vehicle) => vehicle.id === vehicleId);

  if (method === HTTP_METHODS.PUT) {
    if (index === -1) {
      throw notFoundVehicleError();
    }
    const patch = options.body as UpdateVehicleInput;
    if (patch.primary) {
      mockVehicles = mockVehicles.map((vehicle) => ({ ...vehicle, primary: false }));
    }
    const updated: Vehicle = {
      ...mockVehicles[index],
      ...patch,
      id: vehicleId,
    };
    mockVehicles = mockVehicles.map((vehicle) =>
      vehicle.id === vehicleId ? updated : vehicle,
    );
    return { matched: true, data: { ...updated } };
  }

  if (method === HTTP_METHODS.DELETE) {
    if (index === -1) {
      throw notFoundVehicleError();
    }
    mockVehicles = mockVehicles.filter((vehicle) => vehicle.id !== vehicleId);
    return { matched: true, data: undefined };
  }

  return { matched: false };
}

function handleAuthAndConfigRequests(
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
    return {
      matched: true,
      data: undefined,
    };
  }

  return { matched: false };
}

/**
 * `__DEV__`-only API mock handler backed by `mockData.ts` so screens using
 * `apiClient` services work locally without a running backend server.
 */
export const devMockHandler: DevMockHandler = async (path, options) => {
  const authResult = handleAuthAndConfigRequests(path, options);
  if (authResult.matched) {
    return authResult;
  }

  const vehicleResult = handleVehicleRequests(path, options);
  if (vehicleResult.matched) {
    return vehicleResult;
  }

  return { matched: false };
};

/**
 * Registers `devMockHandler` with `apiClient` in `__DEV__` builds.
 * Safe no-op in release builds because callers gate the require behind `if (__DEV__)`.
 */
export function installDevMockHandler(): void {
  if (__DEV__) {
    registerDevMockHandler(devMockHandler);
  }
}
