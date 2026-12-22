import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import type {
  PaginatedResponse,
  PublicSpotDTO,
  ReviewDTO,
  ReviewQueryParams,
  SpotQueryParams,
} from '@/types/TypesApi';

export const spotsService = {
  /**
   * Cursor-paginated geo-search for Explore (supports map bbox, radius, and time window).
   */
  getSpots(
    params: SpotQueryParams = {},
  ): Promise<PaginatedResponse<PublicSpotDTO>> {
    return apiClient.get<PaginatedResponse<PublicSpotDTO>>(ENDPOINTS.SPOTS.LIST, {
      query: { ...params },
    });
  },

  /**
   * Fetches full public details for SpotDetailsScreen.
   */
  getSpotById(spotId: string): Promise<PublicSpotDTO> {
    return apiClient.get<PublicSpotDTO>(ENDPOINTS.SPOTS.BY_ID(spotId));
  },

  /**
   * Fetches cursor-paginated reviews/ratings for a parking spot or commercial lot.
   */
  getSpotReviews(
    params: ReviewQueryParams,
  ): Promise<PaginatedResponse<ReviewDTO>> {
    return apiClient.get<PaginatedResponse<ReviewDTO>>(ENDPOINTS.SPOTS.REVIEWS, {
      query: { ...params },
    });
  },
};
