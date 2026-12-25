import {
  API_ERROR_CODES,
  HTTP_METHODS,
  HTTP_STATUS,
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
import type { CreateVehicleInput, UpdateVehicleInput } from '@/types/TypesApi';
import type { Vehicle } from '@/types/TypesDomain';

let mockVehicles: Vehicle[] = INITIAL_VEHICLES.map((vehicle) => ({ ...vehicle }));

/** Resets in-memory mock collections back to initial seed fixtures (used in tests). */
export function resetDevMockState(): void {
  mockVehicles = INITIAL_VEHICLES.map((vehicle) => ({ ...vehicle }));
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

/**
 * `__DEV__`-only API mock handler backed by `mockData.ts` so screens using
 * `apiClient` services work locally without a running backend server.
 */
export const devMockHandler: DevMockHandler = async (path, options) => {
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
