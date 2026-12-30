import {
  handleAuthMockRequests,
  resetAuthMockState,
} from '@/services/__mocks__/handlers/authMockHandler';
import {
  getDevActiveCheckInChallenge,
  handleCheckInMockRequests,
  resetCheckInRedisMockState,
} from '@/services/__mocks__/handlers/checkInRedisMockHandler';
import {
  handleHostMockRequests,
  hostMockStoreBridge,
  resetHostMockState,
} from '@/services/__mocks__/handlers/hostMockHandler';
import { handleSpotsMockRequests } from '@/services/__mocks__/handlers/spotsMockHandler';
import {
  handleVehicleMockRequests,
  resetVehiclesMockState,
} from '@/services/__mocks__/handlers/vehiclesMockHandler';
import {
  registerDevMockHandler,
  type DevMockHandler,
} from '@/services/api/client';

/** Re-export for Jest tests inspecting the simulated Redis-TTL store. */
export { getDevActiveCheckInChallenge };

/** Resets all in-memory mock-backend collections back to initial seed fixtures (used in tests). */
export function resetDevMockState(): void {
  resetAuthMockState();
  resetVehiclesMockState();
  resetHostMockState();
  resetCheckInRedisMockState();
}

/**
 * `__DEV__`-only API mock router that dispatches requests to domain-scoped mock handlers
 * (`auth`, `vehicles`, `check-in Redis TTL`, `spots/explore`, `host/logs/reviews/verifications`).
 * Metro tree-shakes this entire folder out of production builds because callers require it
 * strictly inside `if (__DEV__)`.
 */
export const devMockHandler: DevMockHandler = async (path, options) => {
  const authResult = handleAuthMockRequests(path, options);
  if (authResult.matched) {
    return authResult;
  }

  const vehicleResult = handleVehicleMockRequests(path, options);
  if (vehicleResult.matched) {
    return vehicleResult;
  }

  const checkInResult = handleCheckInMockRequests(path, options, {
    defaultSpotId: hostMockStoreBridge.getDefaultSpotId(),
    findHostBooking: hostMockStoreBridge.findHostBooking,
    markHostBookingActive: hostMockStoreBridge.markHostBookingActive,
  });
  if (checkInResult.matched) {
    return checkInResult;
  }

  const spotsResult = handleSpotsMockRequests(path, options);
  if (spotsResult.matched) {
    return spotsResult;
  }

  const hostResult = handleHostMockRequests(path, options);
  if (hostResult.matched) {
    return hostResult;
  }

  return { matched: false };
};

/**
 * Registers `devMockHandler` with `apiClient` in `__DEV__` builds.
 * Safe no-op in release builds.
 */
export function installDevMockHandler(): void {
  if (__DEV__) {
    registerDevMockHandler(devMockHandler);
  }
}
