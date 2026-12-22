import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import type {
  LogExportResponse,
  LogQueryParams,
  ParkingLogResponse,
} from '@/types/TypesApi';

/**
 * Parking Log API service for querying historical parking records and exporting CSV reports.
 */
export const logsService = {
  /**
   * Fetches cursor-paginated parking logs filtered by role, state, vehicle type, or date range.
   */
  getLogs(params?: LogQueryParams): Promise<ParkingLogResponse> {
    return apiClient.get<ParkingLogResponse>(ENDPOINTS.LOGS.LIST, {
      query: params as Record<string, string | number | boolean | undefined>,
    });
  },

  /**
   * Requests a temporary signed CSV download URL for the filtered parking logs.
   */
  exportLogsCsv(params?: LogQueryParams): Promise<LogExportResponse> {
    return apiClient.get<LogExportResponse>(ENDPOINTS.LOGS.EXPORT, {
      query: params as Record<string, string | number | boolean | undefined>,
    });
  },
};
