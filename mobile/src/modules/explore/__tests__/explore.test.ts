import {
  API_ERROR_CODES,
  FILTER_DEFAULTS,
  HTTP_METHODS,
  PARKING_TYPES,
  PRICING_DURATIONS,
  RATING_DIRECTIONS,
  REVIEW_SORT_OPTIONS,
  SPOT_AVAILABILITY,
  SPOT_IMAGE_KEYS,
} from '@/constants/ConstantsDomain';
import { AppApiError } from '@/middlewares/error.interceptor';
import {
  countActiveExploreFilters,
  filterPublicProfileReviews,
  publicSpotDtoToExploreSpot,
} from '@/modules/explore/hooks/useExplore';
import { devMockHandler, resetDevMockState } from '@/services/__mocks__/devMockHandler';
import { ENDPOINTS } from '@/services/api/endpoints';
import type {
  HostPublicProfileDTO,
  PaginatedResponse,
  PublicSpotDTO,
  ReviewDTO,
} from '@/types/TypesApi';

describe('Module 4C — Explore helpers & dev mock endpoints', () => {
  beforeEach(() => {
    resetDevMockState();
  });

  describe('publicSpotDtoToExploreSpot', () => {
    it('maps PublicSpotDTO into ExploreSpotItem while keeping phone blank for privacy', () => {
      const dto: PublicSpotDTO = {
        id: 'test-lot-1',
        name: 'Test Commercial Deck',
        type: PARKING_TYPES.COMMERCIAL,
        area: 'Indiranagar',
        address: '100ft Road',
        latitude: 12.9784,
        longitude: 77.6408,
        distanceKm: 0.75,
        rating: 4.9,
        reviewsCount: 42,
        hostName: 'Metro Attendant',
        hostPhone: '+91 99999 00000',
        verified: true,
        availability: SPOT_AVAILABILITY.EMPTY,
        instantBook: true,
        carHourlyRate: 30,
        bikeHourlyRate: 15,
        carDailyRate: 200,
        carMonthlyRate: 3500,
        maxLengthM: 5.0,
        maxWidthM: 2.3,
        maxHeightM: 2.4,
        carAvailableBays: 4,
        bikeAvailableBays: 6,
        imageKey: SPOT_IMAGE_KEYS.COMMERCIAL,
        amenities: ['Covered Roof'],
        rules: ['Max height 2.4m'],
      };

      const spot = publicSpotDtoToExploreSpot(dto);

      expect(spot.id).toBe('test-lot-1');
      expect(spot.reviews).toBe(42);
      expect(spot.host).toBe('Metro Attendant');
      expect(spot.phone).toBe('');
      expect(spot.latitude).toBe(12.9784);
      expect(spot.longitude).toBe(77.6408);
      expect(spot.instantBook).toBe(true);
      expect(spot.carAvailableBays).toBe(4);
      expect(spot.bikeAvailableBays).toBe(6);
    });
  });

  describe('countActiveExploreFilters', () => {
    it('returns 0 when all filters are at default values', () => {
      expect(
        countActiveExploreFilters({
          area: FILTER_DEFAULTS.AREA_ALL,
          parkingType: FILTER_DEFAULTS.PARKING_TYPE,
          amenities: [],
          emptyNow: false,
          radiusKm: undefined,
          durationFilter: FILTER_DEFAULTS.DURATION,
        }),
      ).toBe(0);
    });

    it('counts each non-default filter and each selected amenity', () => {
      expect(
        countActiveExploreFilters({
          area: 'Indiranagar',
          parkingType: PARKING_TYPES.HOME,
          amenities: ['Covered Roof', 'EV Fast Charging'],
          emptyNow: true,
          radiusKm: 2,
          durationFilter: PRICING_DURATIONS.DAY,
        }),
      ).toBe(7);
    });
  });

  describe('filterPublicProfileReviews', () => {
    const sampleReviews: ReviewDTO[] = [
      {
        id: 'r-spot',
        targetType: RATING_DIRECTIONS.SPOT,
        authorName: 'Driver A',
        authorRole: 'Driver',
        score: 5,
        comment: 'Great bay',
        tags: ['Easy access'],
        createdAt: '2026-12-20T10:00:00.000Z',
      },
      {
        id: 'r-host',
        targetType: RATING_DIRECTIONS.HOST,
        authorName: 'Driver B',
        authorRole: 'Driver',
        score: 5,
        tags: ['Fast responder'],
        createdAt: '2026-12-19T10:00:00.000Z',
      },
      {
        id: 'r-driver',
        targetType: RATING_DIRECTIONS.DRIVER,
        authorName: 'Host A',
        authorRole: 'Private Space Owner',
        score: 5,
        comment: 'Punctual driver',
        tags: ['Punctual'],
        createdAt: '2026-12-18T10:00:00.000Z',
      },
      {
        id: 'r-lot',
        targetType: RATING_DIRECTIONS.LOT,
        authorName: 'Driver C',
        authorRole: 'Driver',
        score: 4,
        comment: 'Smooth QR gate',
        tags: ['24/7 security'],
        createdAt: '2026-12-17T10:00:00.000Z',
      },
    ];

    it('separates taken (spot + host) vs given (driver) reviews for Home hosts', () => {
      const taken = filterPublicProfileReviews(sampleReviews, false, 'taken');
      const given = filterPublicProfileReviews(sampleReviews, false, 'given');

      expect(taken.map((r) => r.id)).toEqual(['r-spot', 'r-host']);
      expect(given.map((r) => r.id)).toEqual(['r-driver']);
    });

    it('returns only one-way lot reviews for Commercial lots regardless of tab', () => {
      const taken = filterPublicProfileReviews(sampleReviews, true, 'taken');
      const given = filterPublicProfileReviews(sampleReviews, true, 'given');

      expect(taken.map((r) => r.id)).toEqual(['r-lot']);
      expect(given.map((r) => r.id)).toEqual(['r-lot']);
    });
  });

  describe('devMockHandler Explore endpoints', () => {
    it('serves GET /spots with coordinates, empty hostPhone, and parkingType filtering', async () => {
      const result = await devMockHandler(ENDPOINTS.SPOTS.LIST, {
        method: HTTP_METHODS.GET,
        query: { parkingType: PARKING_TYPES.COMMERCIAL },
      });

      expect(result.matched).toBe(true);
      const payload = result.data as PaginatedResponse<PublicSpotDTO>;
      expect(payload.items.length).toBeGreaterThan(0);
      expect(payload.items.every((s) => s.type === PARKING_TYPES.COMMERCIAL)).toBe(true);
      expect(payload.items.every((s) => s.hostPhone === '')).toBe(true);
      expect(payload.items.every((s) => typeof s.latitude === 'number')).toBe(true);
    });

    it('serves GET /spots/:id and throws SPOT_NOT_FOUND for unknown IDs', async () => {
      const found = await devMockHandler(ENDPOINTS.SPOTS.BY_ID('greenwood-driveway'), {
        method: HTTP_METHODS.GET,
      });
      expect(found.matched).toBe(true);
      expect((found.data as PublicSpotDTO).id).toBe('greenwood-driveway');

      await expect(
        devMockHandler(ENDPOINTS.SPOTS.BY_ID('does-not-exist'), {
          method: HTTP_METHODS.GET,
        }),
      ).rejects.toMatchObject<Partial<AppApiError>>({
        code: API_ERROR_CODES.SPOT_NOT_FOUND,
      });
    });

    it('serves GET /hosts/:id/public with badges and bio', async () => {
      const result = await devMockHandler(ENDPOINTS.HOST.PUBLIC('greenwood-driveway'), {
        method: HTTP_METHODS.GET,
      });
      expect(result.matched).toBe(true);
      const profile = result.data as HostPublicProfileDTO;
      expect(profile.verified).toBe(true);
      expect(profile.badges.length).toBeGreaterThan(0);
    });

    it('serves GET /reviews sorted by score and omits comment on host (owner) ratings', async () => {
      const result = await devMockHandler(ENDPOINTS.SPOTS.REVIEWS, {
        method: HTTP_METHODS.GET,
        query: {
          spotId: 'greenwood-driveway',
          sort: REVIEW_SORT_OPTIONS.HIGHEST,
        },
      });
      expect(result.matched).toBe(true);
      const payload = result.data as PaginatedResponse<ReviewDTO>;
      expect(payload.items.length).toBeGreaterThan(0);

      const hostRating = payload.items.find((r) => r.targetType === RATING_DIRECTIONS.HOST);
      expect(hostRating).toBeDefined();
      expect(hostRating?.comment).toBeUndefined();
    });
  });
});
