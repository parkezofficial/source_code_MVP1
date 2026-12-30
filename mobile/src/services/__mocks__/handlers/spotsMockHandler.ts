import {
  API_ERROR_CODES,
  HTTP_METHODS,
  HTTP_STATUS,
  PARKING_TYPES,
  RATING_DIRECTIONS,
  REVIEW_SORT_OPTIONS,
  SPOT_AVAILABILITY,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { normalizeApiError } from '@/middlewares/error.interceptor';
import { INITIAL_SPOTS } from '@/services/__mocks__/mockData';
import { createUuid, type ApiRequestOptions } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import type {
  HostPublicProfileDTO,
  PublicSpotDTO,
  ReviewDTO,
} from '@/types/TypesApi';
import type { ParkingSpot } from '@/types/TypesDomain';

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

/** Public profiles for commercial lots (homeowner profiles fall through to `hostMockHandler`). */
const COMMERCIAL_LOT_PROFILES: Record<string, HostPublicProfileDTO> = {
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

interface MockSpotReviewEntry extends ReviewDTO {
  spotId: string;
  hostId: string;
}

/**
 * Spot-scoped reviews enforcing PullOver's rating policy:
 * - `host` (Private Space Owner) entries include star score + tags ONLY (`comment` omitted).
 * - `spot`, `lot`, and `driver` entries include both star score and written review (`comment`).
 */
const MOCK_SPOT_REVIEWS: readonly MockSpotReviewEntry[] = [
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
    comment:
      'QR gate entry took 10 seconds and the PullOver bays were reserved right near the elevator.',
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
 * Domain mock handler for Module 4C (Explore) endpoints:
 * - `GET /api/v1/spots` & `GET /api/v1/spots/:id`
 * - `GET /api/v1/hosts/:id/public` for commercial lot IDs (homeowner IDs delegate to `hostMockHandler`)
 * - `GET /api/v1/reviews` when scoped by `spotId` (host-only queries delegate to `hostMockHandler`)
 */
export function handleSpotsMockRequests(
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
  if (hostId && COMMERCIAL_LOT_PROFILES[hostId]) {
    return {
      matched: true,
      data: { ...COMMERCIAL_LOT_PROFILES[hostId] },
    };
  }

  if (path === ENDPOINTS.SPOTS.REVIEWS && typeof options.query?.spotId === 'string') {
    const query = options.query;
    const spotIdFilter = query.spotId as string;
    const targetTypeFilter = typeof query.targetType === 'string' ? query.targetType : undefined;
    const sort = typeof query.sort === 'string' ? query.sort : REVIEW_SORT_OPTIONS.RECENT;

    const filtered = MOCK_SPOT_REVIEWS.filter((review) => {
      if (review.spotId !== spotIdFilter) return false;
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
