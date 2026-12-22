import {
  PARKING_TYPES,
  RATING_DIRECTIONS,
  REVIEW_SORT_OPTIONS,
  VEHICLE_TYPES,
} from '@/constants/ConstantsDomain';
import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import { hostService } from '@/services/host.service';
import { spotsService } from '@/services/spots.service';
import type {
  HostPublicProfileDTO,
  PaginatedResponse,
  PublicSpotDTO,
  ReviewDTO,
} from '@/types/TypesApi';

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

jest.mock('react-native-mmkv', () => ({
  createMMKV: jest.fn(() => ({
    getString: () => undefined,
    getNumber: () => undefined,
    getBoolean: () => undefined,
    set: () => undefined,
    remove: () => false,
    clearAll: () => undefined,
  })),
}));

const SAMPLE_SPOT: PublicSpotDTO = {
  id: 'greenwood-driveway',
  name: 'Greenwood Villa Covered Driveway',
  type: PARKING_TYPES.HOME,
  area: 'Koramangala 4th Block',
  address: 'Greenwood Villa, 4th Block',
  latitude: 12.9352,
  longitude: 77.6245,
  distanceKm: 0.35,
  rating: 4.97,
  reviewsCount: 48,
  hostName: 'Rajesh K.',
  hostPhone: '+91 98450 12345',
  verified: true,
  availability: 'empty',
  instantBook: false,
  carHourlyRate: 40,
  bikeHourlyRate: 20,
  maxLengthM: 5.2,
  maxWidthM: 2.4,
  maxHeightM: 2.2,
  imageKey: 'home',
  amenities: ['Covered Roof'],
  rules: ['Reverse parking required'],
};

describe('spotsService', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it('fetches cursor-paginated spots with geo filters', async () => {
    const response: PaginatedResponse<PublicSpotDTO> = {
      items: [SAMPLE_SPOT],
      nextCursor: 'cursor-2',
    };
    const getSpy = jest.spyOn(apiClient, 'get').mockResolvedValueOnce(response);

    const result = await spotsService.getSpots({
      lat: 12.935,
      lng: 77.624,
      radiusMeters: 2000,
      vehicleType: VEHICLE_TYPES.CAR,
      cursor: 'cursor-1',
    });

    expect(result).toEqual(response);
    expect(getSpy).toHaveBeenCalledWith(ENDPOINTS.SPOTS.LIST, {
      query: {
        lat: 12.935,
        lng: 77.624,
        radiusMeters: 2000,
        vehicleType: VEHICLE_TYPES.CAR,
        cursor: 'cursor-1',
      },
    });
  });

  it('fetches single spot details, host public profile, and reviews', async () => {
    const profile: HostPublicProfileDTO = {
      id: 'host-1',
      name: 'Rajesh K.',
      verified: true,
      rating: 4.97,
      reviewsCount: 48,
      joinedAt: '2025-01-10T00:00:00Z',
      badges: ['Super Host'],
    };
    const reviewsPage: PaginatedResponse<ReviewDTO> = {
      items: [
        {
          id: 'rev-1',
          targetType: RATING_DIRECTIONS.SPOT,
          authorName: 'Rahul S.',
          authorRole: 'Driver',
          score: 5,
          comment: 'Clean covered driveway.',
          tags: ['Punctual'],
          createdAt: '2026-12-19T10:00:00Z',
        },
        {
          id: 'rat-1',
          targetType: RATING_DIRECTIONS.HOST,
          authorName: 'Rahul S.',
          authorRole: 'Driver',
          score: 5,
          tags: ['Helpful Host'],
          createdAt: '2026-12-19T10:00:00Z',
        },
      ],
      nextCursor: null,
    };

    const getSpy = jest
      .spyOn(apiClient, 'get')
      .mockResolvedValueOnce(SAMPLE_SPOT)
      .mockResolvedValueOnce(profile)
      .mockResolvedValueOnce(reviewsPage);

    expect(await spotsService.getSpotById('greenwood-driveway')).toEqual(SAMPLE_SPOT);
    expect(await hostService.getPublicProfile('host-1')).toEqual(profile);
    expect(
      await spotsService.getSpotReviews({
        spotId: 'greenwood-driveway',
        targetType: RATING_DIRECTIONS.SPOT,
        sort: REVIEW_SORT_OPTIONS.HIGHEST,
      }),
    ).toEqual(reviewsPage);

    expect(getSpy).toHaveBeenNthCalledWith(1, ENDPOINTS.SPOTS.BY_ID('greenwood-driveway'));
    expect(getSpy).toHaveBeenNthCalledWith(2, ENDPOINTS.SPOTS.HOST_PUBLIC('host-1'));
    expect(getSpy).toHaveBeenNthCalledWith(3, ENDPOINTS.SPOTS.REVIEWS, {
      query: {
        spotId: 'greenwood-driveway',
        targetType: RATING_DIRECTIONS.SPOT,
        sort: REVIEW_SORT_OPTIONS.HIGHEST,
      },
    });
  });
});
