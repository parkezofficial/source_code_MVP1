import { useQuery } from '@tanstack/react-query';

import {
  FILTER_DEFAULTS,
  PARKING_TYPES,
  RATING_DIRECTIONS,
} from '@/constants/ConstantsDomain';
import { hostService } from '@/services/host.service';
import { spotsService } from '@/services/spots.service';
import { vehiclesService } from '@/services/vehicles.service';
import type {
  PublicSpotDTO,
  ReviewDTO,
  ReviewQueryParams,
  SpotQueryParams,
} from '@/types/TypesApi';
import type { ParkingSpot, PricingDuration } from '@/types/TypesDomain';

/**
 * TanStack Query cache keys owned by Module 4C (Explore).
 * Kept local to avoid cross-module imports while matching the shared `'vehicles'` key.
 */
export const EXPLORE_QUERY_KEYS = {
  spots: (params?: SpotQueryParams) => ['spots', params ?? {}] as const,
  spotDetail: (spotId: string) => ['spots', 'detail', spotId] as const,
  hostPublicProfile: (hostId: string) => ['hosts', 'public', hostId] as const,
  reviews: (params: ReviewQueryParams) => ['reviews', params] as const,
  vehicles: ['vehicles'] as const,
} as const;

/**
 * Enriched Explore spot model combining `ParkingSpot` (required by pure `utils/`
 * fit/pricing/filter functions) with `PublicSpotDTO` map coordinates and instant-book flag.
 */
export interface ExploreSpotItem extends ParkingSpot {
  latitude: number;
  longitude: number;
  instantBook: boolean;
  carAvailableBays?: number;
  bikeAvailableBays?: number;
}

/**
 * Adapts a backend `PublicSpotDTO` into an `ExploreSpotItem` compatible with
 * `checkVehicleFit`, `getSpotRate`, and `filterSpots`.
 * Keeps `phone` blank to respect PullOver's no-phone-exchange privacy policy.
 */
export function publicSpotDtoToExploreSpot(dto: PublicSpotDTO): ExploreSpotItem {
  const isCommercial = dto.type === PARKING_TYPES.COMMERCIAL;

  return {
    id: dto.id,
    name: dto.name,
    type: dto.type,
    area: dto.area,
    address: dto.address,
    distanceKm: dto.distanceKm,
    rating: dto.rating,
    reviews: dto.reviewsCount,
    phone: '',
    host: dto.hostName,
    verified: dto.verified,
    availability: dto.availability,
    carHourlyRate: dto.carHourlyRate,
    bikeHourlyRate: dto.bikeHourlyRate,
    carDailyRate: dto.carDailyRate,
    bikeDailyRate: dto.bikeDailyRate,
    carMonthlyRate: dto.carMonthlyRate,
    bikeMonthlyRate: dto.bikeMonthlyRate,
    carYearlyRate: dto.carYearlyRate,
    bikeYearlyRate: dto.bikeYearlyRate,
    maxLengthM: dto.maxLengthM,
    maxWidthM: dto.maxWidthM,
    maxHeightM: dto.maxHeightM,
    carTotalBays: isCommercial ? (dto.carAvailableBays ?? 0) : undefined,
    carOccupiedBays: isCommercial ? 0 : undefined,
    bikeTotalBays: isCommercial ? (dto.bikeAvailableBays ?? 0) : undefined,
    bikeOccupiedBays: isCommercial ? 0 : undefined,
    imageKey: dto.imageKey,
    amenities: [...dto.amenities],
    rules: [...dto.rules],
    latitude: dto.latitude,
    longitude: dto.longitude,
    instantBook: dto.instantBook,
    carAvailableBays: dto.carAvailableBays,
    bikeAvailableBays: dto.bikeAvailableBays,
  };
}

/** Fetches parking spots for Explore via `spotsService` and adapts them for UI & pure utils. */
export function useSpotsQuery(params: SpotQueryParams = {}) {
  return useQuery({
    queryKey: EXPLORE_QUERY_KEYS.spots(params),
    queryFn: async () => {
      const response = await spotsService.getSpots(params);
      return {
        items: response.items.map(publicSpotDtoToExploreSpot),
        nextCursor: response.nextCursor,
      };
    },
  });
}

/** Fetches a single spot's public details by ID via `spotsService`. */
export function useSpotDetailQuery(spotId?: string) {
  return useQuery({
    queryKey: EXPLORE_QUERY_KEYS.spotDetail(spotId ?? ''),
    queryFn: async () => {
      const dto = await spotsService.getSpotById(spotId ?? '');
      return publicSpotDtoToExploreSpot(dto);
    },
    enabled: Boolean(spotId),
  });
}

/** Fetches a host or commercial lot's public profile and reliability badges via `hostService`. */
export function useHostPublicProfileQuery(hostId?: string) {
  return useQuery({
    queryKey: EXPLORE_QUERY_KEYS.hostPublicProfile(hostId ?? ''),
    queryFn: () => hostService.getHostPublicProfile(hostId ?? ''),
    enabled: Boolean(hostId),
  });
}

/** Fetches sortable reviews/ratings for a spot, lot, or host via `spotsService`. */
export function useSpotReviewsQuery(params: ReviewQueryParams, enabled = true) {
  return useQuery({
    queryKey: EXPLORE_QUERY_KEYS.reviews(params),
    queryFn: () => spotsService.getSpotReviews(params),
    enabled: enabled && Boolean(params.spotId || params.hostId || params.driverId),
  });
}

/**
 * Counts how many non-default filters are active so `ExploreScreen` can render
 * an accurate badge count on its Filters button.
 */
export function countActiveExploreFilters(state: {
  area: string;
  parkingType: string;
  amenities: readonly string[];
  emptyNow: boolean;
  radiusKm?: number;
  durationFilter: PricingDuration;
}): number {
  let count = 0;
  if (state.area !== FILTER_DEFAULTS.AREA_ALL) count += 1;
  if (state.parkingType !== FILTER_DEFAULTS.PARKING_TYPE) count += 1;
  if (state.emptyNow) count += 1;
  if (state.radiusKm !== undefined) count += 1;
  if (state.durationFilter !== FILTER_DEFAULTS.DURATION) count += 1;
  count += state.amenities.length;
  return count;
}

/**
 * Filters a list of reviews by the active `taken` vs `given` tab and parking type:
 * - Commercial lots (`isCommercial`) only display one-way facility (`lot`) reviews.
 * - Home hosts show `spot` + `host` entries under `taken`, and `driver` entries under `given`.
 */
export function filterPublicProfileReviews(
  reviews: readonly ReviewDTO[],
  isCommercial: boolean,
  activeTab: 'taken' | 'given',
): ReviewDTO[] {
  if (isCommercial) {
    return reviews.filter((item) => item.targetType === RATING_DIRECTIONS.LOT);
  }
  if (activeTab === 'given') {
    return reviews.filter((item) => item.targetType === RATING_DIRECTIONS.DRIVER);
  }
  return reviews.filter(
    (item) =>
      item.targetType === RATING_DIRECTIONS.SPOT ||
      item.targetType === RATING_DIRECTIONS.HOST,
  );
}

/**
 * Fetches the driver's saved vehicles for Smart Vehicle Fit checks without
 * importing from `modules/vehicles/`. Shares the `['vehicles']` TanStack Query cache.
 */
export function useExploreVehiclesQuery() {
  return useQuery({
    queryKey: EXPLORE_QUERY_KEYS.vehicles,
    queryFn: () => vehiclesService.getVehicles(),
  });
}
