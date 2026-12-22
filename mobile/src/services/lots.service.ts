import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import type {
    CommercialLotDTO,
    GateScanInput,
    GateScanResponse,
    UpdateLotQuotaInput,
    UpdateLotSetupInput,
} from '@/types/TypesApi';

/**
 * Commercial Lot API service for lot configuration, live bay quota adjustments,
 * and gate entry/exit scans.
 */
export const lotsService = {
    /**
     * Saves commercial lot configuration, rates, dimensions, and instant-booking toggle.
     */
    updateLotSetup(lotId: string, input: UpdateLotSetupInput): Promise<CommercialLotDTO> {
        return apiClient.put<CommercialLotDTO>(ENDPOINTS.LOTS.SETUP(lotId), input);
    },

    /**
     * Adjusts live car/bike bay counts or total capacity without resending full lot setup.
     */
    updateLotQuota(lotId: string, input: UpdateLotQuotaInput): Promise<CommercialLotDTO> {
        return apiClient.patch<CommercialLotDTO>(ENDPOINTS.LOTS.QUOTA(lotId), input);
    },

    /**
     * Records a vehicle entering the commercial lot gate and increments occupied bays.
     */
    recordGateEntry(lotId: string, input: GateScanInput): Promise<GateScanResponse> {
        return apiClient.post<GateScanResponse>(ENDPOINTS.LOTS.GATE_ENTRY(lotId), input);
    },

    /**
     * Records a vehicle exiting the commercial lot gate and frees the bay.
     */
    recordGateExit(lotId: string, input: GateScanInput): Promise<GateScanResponse> {
        return apiClient.post<GateScanResponse>(ENDPOINTS.LOTS.GATE_EXIT(lotId), input);
    },
};