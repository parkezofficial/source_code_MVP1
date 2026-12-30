import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import type { SubmitGovIdInput, SubmitGovIdResponse } from '@/types/TypesApi';

/**
 * Post-signup Government ID verification service (`E1`).
 * Accepts pre-signed storage URLs produced by `uploadsService.uploadPhotoWithPresign`
 * so sensitive identity documents never travel as base64 through the API server.
 */
export const verificationsService = {
  /** Submits Government ID front/back and selfie URLs for manual verification. */
  submitGovId(input: SubmitGovIdInput): Promise<SubmitGovIdResponse> {
    return apiClient.post<SubmitGovIdResponse>(ENDPOINTS.USERS.VERIFICATIONS, input);
  },
};
