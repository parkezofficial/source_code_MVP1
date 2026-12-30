import { useQuery } from '@tanstack/react-query';

import { RATING_DIRECTIONS, RATING_TABS } from '@/constants/ConstantsDomain';
import { hostService } from '@/services/host.service';
import { spotsService } from '@/services/spots.service';
import type { RatingTab, ReviewSortOption } from '@/types/TypesDomain';

/** Shared TanStack Query keys for the Private Space Owner Public Profile (`C6`). */
export const HOST_PUBLIC_QUERY_KEYS = {
  PROFILE: (hostId: string) => ['host', 'public', hostId] as const,
  REVIEWS: (hostId: string, tab: RatingTab, sort: ReviewSortOption) =>
    ['host', 'public', hostId, 'reviews', tab, sort] as const,
};

/** Fetches a Private Space Owner's public profile, bio, upfront phone, and reliability badges. */
export function useHostPublicProfileQuery(hostId: string) {
  return useQuery({
    queryKey: HOST_PUBLIC_QUERY_KEYS.PROFILE(hostId),
    queryFn: () => hostService.getHostPublicProfile(hostId),
    enabled: hostId.trim().length > 0,
  });
}

/**
 * Fetches sortable ratings for a Private Space Owner's Public Profile (`C6`):
 * - `taken` fetches `RATING_DIRECTIONS.HOST` ratings received by the owner (star rating + tags only)
 * - `given` fetches `RATING_DIRECTIONS.DRIVER` ratings authored by the owner for past parkers
 */
export function useHostPublicReviewsQuery(
  hostId: string,
  tab: RatingTab,
  sort: ReviewSortOption,
) {
  const targetType =
    tab === RATING_TABS.TAKEN ? RATING_DIRECTIONS.HOST : RATING_DIRECTIONS.DRIVER;

  return useQuery({
    queryKey: HOST_PUBLIC_QUERY_KEYS.REVIEWS(hostId, tab, sort),
    queryFn: () =>
      spotsService.getSpotReviews({
        hostId,
        targetType,
        sort,
      }),
    enabled: hostId.trim().length > 0,
  });
}
