import {
  API_ERROR_CODES,
  DEFAULT_ROLE,
  HTTP_METHODS,
  HTTP_STATUS,
  PARKING_TYPES,
  PROFILE_DEFAULTS,
  RATING_DIRECTIONS,
  REVIEW_SORT_OPTIONS,
  SPOT_AVAILABILITY,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { normalizeApiError } from '@/middlewares/error.interceptor';
import { INITIAL_SPOTS, INITIAL_VEHICLES } from '@/services/__mocks__/mockData';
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
  HostPublicProfileDTO,
  PublicSpotDTO,
  ReviewDTO,
  UpdateVehicleInput,
} from '@/types/TypesApi';
import type { ParkingSpot, Role, Vehicle } from '@/types/TypesDomain';

const DEV_DEMO_OTP = '123456';
const DEV_DEMO_USER_NAME = 'PullOver Member';

/** Approximate Bengaluru coordinates for mock Explore pins and map preview. */
const MOCK_SPOT_COORDINATES: Record<string, { latitude: number; longitude: number }> = {
  'greenwood-driveway': { latitude: 12.9352, longitude: 77.6245 },
  'oakview-driveway': { latitude: 12.9121, longitude: 77.6446 },
  'indiranagar-metro-deck': { latitude: 12.9784, longitude: 77.6408 },
  'mg-road-forum-lot': { latitude: 12.9756, longitude: 77.6066 },
};

const DEFAULT_COORDINATES = { latitude: 12.95, longitude: 77.62 };

/**
 * Converts a local seed `ParkingSpot` into a public-facing `PublicSpotDTO`.
 * Omits `hostPhone` (empty string) to enforce PullOver's no-phone-exchange privacy policy.
 */
function toPublicSpotDto(spot: ParkingSpot): PublicSpotDTO {
  const coords = MOCK_SPOT_COORDINATES[spot.id] ?? DEFAULT_COORDINATES;
  const isCommercial = spot.type === PARKING_TYPES.COMMERCIAL;
  const carAvailableBays = isCommercial
    ? Math.max(0, (spot.carTotalBays ?? 0) - (spot.carOccupiedBays ?? 0))
    : undefined;
  const bikeAvailableBays = isCommercial
    ? Math.max(0, (spot.bikeTotalBays ?? 0) - (spot.bikeOccupiedBays ?? 0))
    : undefined;

  return {
    id: spot.id,
    name: spot.name,
    type: spot.type,
    area: spot.area,
    address: spot.address,
    latitude: coords.latitude,
    longitude: coords.longitude,
    distanceKm: spot.distanceKm,
    rating: spot.rating,
    reviewsCount: spot.reviews,
    hostName: spot.host,
    hostPhone: '',
    verified: spot.verified,
    availability: spot.availability,
    instantBook: isCommercial,
    carHourlyRate: spot.carHourlyRate,
    bikeHourlyRate: spot.bikeHourlyRate,
    carDailyRate: spot.carDailyRate,
    bikeDailyRate: spot.bikeDailyRate,
    carMonthlyRate: spot.carMonthlyRate,
    bikeMonthlyRate: spot.bikeMonthlyRate,
    carYearlyRate: spot.carYearlyRate,
    bikeYearlyRate: spot.bikeYearlyRate,
    maxLengthM: spot.maxLengthM,
    maxWidthM: spot.maxWidthM,
    maxHeightM: spot.maxHeightM,
    carAvailableBays,
    bikeAvailableBays,
    imageKey: spot.imageKey,
    amenities: spot.amenities,
    rules: spot.rules,
  };
}

/** Sample host & commercial lot public profiles keyed by spot ID for dev testing. */
const MOCK_HOST_PROFILES: Record<string, HostPublicProfileDTO> = {
  'greenwood-driveway': {
    id: 'greenwood-driveway',
    name: 'Rajesh K.',
    verified: true,
    rating: 4.97,
    reviewsCount: 48,
    joinedAt: 'Mar 2025',
    bio: 'Covered residential driveway with CCTV and clean EV charging bay. Happy to host daytime and evening commuters.',
    badges: ['98% acceptance', 'Responds in ~3 min', '0% host cancellations'],
  },
  'oakview-driveway': {
    id: 'oakview-driveway',
    name: 'Ananya S.',
    verified: true,
    rating: 4.86,
    reviewsCount: 31,
    joinedAt: 'Jun 2025',
    bio: 'Quiet gated cul-de-sac driveway in HSR Sector 2 with well-lit access.',
    badges: ['95% acceptance', 'Responds in ~5 min', 'Low cancellation rate'],
  },
  'indiranagar-metro-deck': {
    id: 'indiranagar-metro-deck',
    name: 'Indiranagar Metro Commercial Deck',
    verified: true,
    rating: 4.8,
    reviewsCount: 184,
    joinedAt: 'Jan 2025',
    bio: 'Multi-level commercial parking facility with dedicated PullOver instant-booking bays, 24/7 security, and QR gate check-in.',
    badges: ['Instant booking', 'Dedicated PullOver quota', '24/7 security'],
  },
  'mg-road-forum-lot': {
    id: 'mg-road-forum-lot',
    name: 'MG Road Forum Parking Hub',
    verified: true,
    rating: 4.76,
    reviewsCount: 92,
    joinedAt: 'Feb 2025',
    bio: 'Central MG Road commercial parking hub near Trinity Metro with clear entry signage and dedicated Car & Bike PullOver quotas.',
    badges: ['Instant booking', '24/7 access', 'Verified commercial lot'],
  },
};

interface MockReviewEntry extends ReviewDTO {
  spotId: string;
  hostId: string;
}

/**
 * Sample reviews enforcing PullOver's rating policy:
 * - `host` (Private Space Owner) entries include star score + tags ONLY (`comment` omitted).
 * - `spot`, `lot`, and `driver` entries include both star score and written review (`comment`).
 */
const MOCK_REVIEWS: readonly MockReviewEntry[] = [
  {
    id: 'rev-1',
    spotId: 'greenwood-driveway',
    hostId: 'greenwood-driveway',
    targetType: RATING_DIRECTIONS.SPOT,
    authorName: 'Karthik M.',
    authorRole: 'Driver',
    score: 5,
    comment: 'Super wide entry and clean covered roof. Exact cash rate honored.',
    tags: ['Easy access', 'Accurate dimensions', 'Fair cash rate'],
    createdAt: '2026-12-20T10:00:00.000Z',
  },
  {
    id: 'rev-2',
    spotId: 'greenwood-driveway',
    hostId: 'greenwood-driveway',
    targetType: RATING_DIRECTIONS.HOST,
    authorName: 'Meera R.',
    authorRole: 'Driver',
    score: 5,
    tags: ['Quick approval', 'Respectful', 'On-time gate open'],
    createdAt: '2026-12-18T14:30:00.000Z',
  },
  {
    id: 'rev-3',
    spotId: 'greenwood-driveway',
    hostId: 'greenwood-driveway',
    targetType: RATING_DIRECTIONS.DRIVER,
    authorName: 'Rajesh K.',
    authorRole: 'Private Space Owner',
    score: 5,
    comment: 'Parked neatly within the marked lines and checked out right on time.',
    tags: ['Clean parking', 'Punctual'],
    createdAt: '2026-12-15T18:00:00.000Z',
  },
  {
    id: 'rev-4',
    spotId: 'oakview-driveway',
    hostId: 'oakview-driveway',
    targetType: RATING_DIRECTIONS.SPOT,
    authorName: 'Nikhil P.',
    authorRole: 'Driver',
    score: 4,
    comment: 'Well-lit driveway and calm lane. Slightly snug for large SUVs.',
    tags: ['Well lit', 'Safe lane'],
    createdAt: '2026-12-19T09:15:00.000Z',
  },
  {
    id: 'rev-5',
    spotId: 'oakview-driveway',
    hostId: 'oakview-driveway',
    targetType: RATING_DIRECTIONS.HOST,
    authorName: 'Divya S.',
    authorRole: 'Driver',
    score: 5,
    tags: ['Fast responder', 'Clear instructions'],
    createdAt: '2026-12-16T11:45:00.000Z',
  },
  {
    id: 'rev-6',
    spotId: 'indiranagar-metro-deck',
    hostId: 'indiranagar-metro-deck',
    targetType: RATING_DIRECTIONS.LOT,
    authorName: 'Arjun V.',
    authorRole: 'Driver',
    score: 5,
    comment: 'QR gate entry took 10 seconds and the PullOver bays were reserved right near the elevator.',
    tags: ['Fast QR check-in', '24/7 security', 'EV available'],
    createdAt: '2026-12-22T08:00:00.000Z',
  },
  {
    id: 'rev-7',
    spotId: 'indiranagar-metro-deck',
    hostId: 'indiranagar-metro-deck',
    targetType: RATING_DIRECTIONS.LOT,
    authorName: 'Sneha K.',
    authorRole: 'Driver',
    score: 4,
    comment: 'Busy during evening rush hour, but cash checkout was smooth and transparent.',
    tags: ['Transparent cash rate', 'Covered bays'],
    createdAt: '2026-12-14T19:20:00.000Z',
  },
  {
    id: 'rev-8',
    spotId: 'mg-road-forum-lot',
    hostId: 'mg-road-forum-lot',
    targetType: RATING_DIRECTIONS.LOT,
    authorName: 'Rohan D.',
    authorRole: 'Driver',
    score: 5,
    comment: 'Great location right next to Trinity Metro. Clear height signs and helpful guard.',
    tags: ['Great location', '24/7 access'],
    createdAt: '2026-12-21T16:10:00.000Z',
  },
];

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

function notFoundSpotError() {
  return normalizeApiError({
    status: HTTP_STATUS.NOT_FOUND,
    payload: {
      code: API_ERROR_CODES.SPOT_NOT_FOUND,
      message: MESSAGES.notFound.SPOT_NOT_FOUND,
      requestId: createUuid(),
    },
  });
}

function extractSpotId(path: string): string | null {
  const prefix = `${ENDPOINTS.SPOTS.LIST}/`;
  if (!path.startsWith(prefix)) {
    return null;
  }
  const id = path.slice(prefix.length).split('?')[0];
  return id.length > 0 ? id : null;
}

function extractPublicHostId(path: string): string | null {
  const match = /^\/api\/v1\/hosts\/([^/?]+)\/public$/.exec(path);
  return match?.[1] ?? null;
}

/**
 * Handles Explore discovery (`GET /spots`, `GET /spots/:id`), host public profile
 * (`GET /hosts/:id/public`), and reviews (`GET /reviews`) requests in `__DEV__`.
 */
function handleSpotAndHostRequests(
  path: string,
  options: ApiRequestOptions,
): { matched: boolean; data?: unknown } {
  const method = options.method ?? HTTP_METHODS.GET;
  if (method !== HTTP_METHODS.GET) {
    return { matched: false };
  }

  if (path === ENDPOINTS.SPOTS.LIST) {
    const query = options.query ?? {};
    const parkingType = typeof query.parkingType === 'string' ? query.parkingType : undefined;
    const emptyNow = query.emptyNow === true || query.emptyNow === 'true';
    const radiusMeters =
      typeof query.radiusMeters === 'number'
        ? query.radiusMeters
        : typeof query.radiusMeters === 'string'
          ? Number(query.radiusMeters)
          : undefined;
    const amenitiesParam = typeof query.amenities === 'string' ? query.amenities : '';
    const requiredAmenities = amenitiesParam
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);

    const items = INITIAL_SPOTS.map(toPublicSpotDto).filter((spot) => {
      if (parkingType && parkingType !== PARKING_TYPES.ALL && spot.type !== parkingType) {
        return false;
      }
      if (emptyNow && spot.availability !== SPOT_AVAILABILITY.EMPTY) {
        return false;
      }
      if (
        radiusMeters !== undefined &&
        Number.isFinite(radiusMeters) &&
        spot.distanceKm * 1000 > radiusMeters
      ) {
        return false;
      }
      if (requiredAmenities.length > 0) {
        const lowerAmenities = spot.amenities.map((a) => a.toLowerCase());
        const matchesAll = requiredAmenities.every((req) =>
          lowerAmenities.some((a) => a.includes(req)),
        );
        if (!matchesAll) return false;
      }
      return true;
    });

    return {
      matched: true,
      data: {
        items,
        nextCursor: null,
      },
    };
  }

  const spotId = extractSpotId(path);
  if (spotId) {
    const found = INITIAL_SPOTS.find((spot) => spot.id === spotId);
    if (!found) {
      throw notFoundSpotError();
    }
    return {
      matched: true,
      data: toPublicSpotDto(found),
    };
  }

  const hostId = extractPublicHostId(path);
  if (hostId) {
    const profile = MOCK_HOST_PROFILES[hostId];
    if (profile) {
      return { matched: true, data: { ...profile } };
    }
    const matchingSpot = INITIAL_SPOTS.find((spot) => spot.id === hostId);
    if (!matchingSpot) {
      throw notFoundSpotError();
    }
    const fallbackProfile: HostPublicProfileDTO = {
      id: matchingSpot.id,
      name: matchingSpot.host,
      verified: matchingSpot.verified,
      rating: matchingSpot.rating,
      reviewsCount: matchingSpot.reviews,
      joinedAt: '2025',
      badges: ['Verified PullOver Host'],
    };
    return { matched: true, data: fallbackProfile };
  }

  if (path === ENDPOINTS.SPOTS.REVIEWS) {
    const query = options.query ?? {};
    const spotIdFilter = typeof query.spotId === 'string' ? query.spotId : undefined;
    const hostIdFilter = typeof query.hostId === 'string' ? query.hostId : undefined;
    const targetTypeFilter = typeof query.targetType === 'string' ? query.targetType : undefined;
    const sort = typeof query.sort === 'string' ? query.sort : REVIEW_SORT_OPTIONS.RECENT;

    const filtered = MOCK_REVIEWS.filter((review) => {
      if (spotIdFilter && review.spotId !== spotIdFilter) return false;
      if (hostIdFilter && review.hostId !== hostIdFilter) return false;
      if (targetTypeFilter && review.targetType !== targetTypeFilter) return false;
      return true;
    }).map(({ spotId: _spotId, hostId: _hostId, ...dto }): ReviewDTO => {
      // Enforce owner rating-only rule: strip comment for host targetType.
      if (dto.targetType === RATING_DIRECTIONS.HOST) {
        const { comment: _omitted, ...ownerOnly } = dto;
        return ownerOnly;
      }
      return dto;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sort === REVIEW_SORT_OPTIONS.HIGHEST) {
        return b.score - a.score || b.createdAt.localeCompare(a.createdAt);
      }
      if (sort === REVIEW_SORT_OPTIONS.LOWEST) {
        return a.score - b.score || b.createdAt.localeCompare(a.createdAt);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });

    return {
      matched: true,
      data: {
        items: sorted,
        nextCursor: null,
      },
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

  const spotAndHostResult = handleSpotAndHostRequests(path, options);
  if (spotAndHostResult.matched) {
    return spotAndHostResult;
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
