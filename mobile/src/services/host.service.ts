import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import type {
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
};