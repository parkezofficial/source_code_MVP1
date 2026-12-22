import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import type { CreateDisputeInput, DisputeDTO } from '@/types/TypesApi';

/**
 * Disputes API service for reporting post-session issues within the 24-hour dispute window.
 */
export const disputesService = {
  /**
   * Files a 24-hour post-session dispute (e.g., extra-money demand or safety issue).
   */
  createDispute(input: CreateDisputeInput): Promise<DisputeDTO> {
    return apiClient.post<DisputeDTO>(ENDPOINTS.DISPUTES.CREATE, input);
  },
};
