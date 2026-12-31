import { hostAnalyticsSchema } from '@/constants/ConstantsValidation';
import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import type {
  HostAnalyticsDTO,
  HostDashboardDTO,
  HostPublicProfileDTO,
  HostSpaceDTO,
  SaveHostSpaceInput,
} from '@/types/TypesApi';
import type { SpotAvailability } from '@/types/TypesDomain';

export const hostService = {
  /**
   * Fetches a homeowner's public profile and reliability badges.
   */
  getHostPublicProfile(hostId: string): Promise<HostPublicProfileDTO> {
    return apiClient.get<HostPublicProfileDTO>(ENDPOINTS.HOST.PUBLIC(hostId));
  },

  /**
   * Fetches the homeowner's dashboard summary, pending requests, and active stays.
   */
  getHostDashboard(): Promise<HostDashboardDTO> {
    return apiClient.get<HostDashboardDTO>(ENDPOINTS.HOST.DASHBOARD);
  },

  /**
   * Creates or updates the homeowner's parking space, rates, and rules.
   */
  saveHostSpace(input: SaveHostSpaceInput): Promise<HostSpaceDTO> {
    return apiClient.put<HostSpaceDTO>(ENDPOINTS.HOST.SPACE, input);
  },

  /**
   * Toggles homeowner space availability (e.g., available vs. paused).
   */
  toggleHostAvailability(availability: SpotAvailability): Promise<HostSpaceDTO> {
    return apiClient.patch<HostSpaceDTO>(ENDPOINTS.HOST.AVAILABILITY, {
      availability,
    });
  },

  /**
   * Fetches aggregated monthly & weekly occupancy and cash earnings analytics
   * scoped strictly to the authenticated Private Space Owner's session (no ownerId param).
   * Validates the API response with `hostAnalyticsSchema` at the service boundary.
   */
  async getHostAnalytics(): Promise<HostAnalyticsDTO> {
    const raw = await apiClient.get<unknown>(ENDPOINTS.HOST.ANALYTICS);
    return hostAnalyticsSchema.parse(raw);
  },
};