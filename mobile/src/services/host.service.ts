import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import type { HostPublicProfileDTO } from '@/types/TypesApi';

export const hostService = {
  /**
   * Fetches a homeowner's public profile and reliability badges.
   */
  getPublicProfile(hostId: string): Promise<HostPublicProfileDTO> {
    return apiClient.get<HostPublicProfileDTO>(ENDPOINTS.SPOTS.HOST_PUBLIC(hostId));
  },
};
