import { RECORD_STATES, ROLES, VEHICLE_TYPES } from '@/constants/ConstantsDomain';
import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import { logsService } from '@/services/logs.service';
import type {
  LogExportResponse,
  LogQueryParams,
  ParkingLogResponse,
} from '@/types/TypesApi';

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.0' } },
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock('react-native-mmkv', () => ({
  createMMKV: jest.fn(() => ({
    getString: () => undefined,
    getNumber: () => undefined,
    getBoolean: () => undefined,
    set: () => undefined,
    remove: () => false,
    clearAll: () => undefined,
  })),
}));

describe('logsService', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('fetches filtered parking logs from ENDPOINTS.LOGS.LIST', async () => {
    const query: LogQueryParams = {
      role: ROLES.HOMEOWNER,
      state: RECORD_STATES.COMPLETED,
      vehicleType: VEHICLE_TYPES.CAR,
      limit: 20,
    };
    const response: ParkingLogResponse = {
      items: [
        {
          id: 'rec-1',
          person: 'Aarav',
          vehicle: 'Honda City',
          plate: 'KA05MN9988',
          place: 'Greenwood Driveway',
          time: '10:00 AM',
          amount: 120,
          state: RECORD_STATES.COMPLETED,
          type: VEHICLE_TYPES.CAR,
        },
      ],
      nextCursor: null,
    };

    const getSpy = jest.spyOn(apiClient, 'get').mockResolvedValueOnce(response);

    expect(await logsService.getLogs(query)).toEqual(response);
    expect(getSpy).toHaveBeenCalledWith(ENDPOINTS.LOGS.LIST, { query });
  });

  it('requests CSV export URL from ENDPOINTS.LOGS.EXPORT', async () => {
    const query: LogQueryParams = { role: ROLES.COMMERCIAL };
    const exportResponse: LogExportResponse = {
      downloadUrl: 'https://cdn.pullover.app/exports/logs-123.csv',
      expiresAt: '2026-12-22T12:00:00.000Z',
    };

    const getSpy = jest.spyOn(apiClient, 'get').mockResolvedValueOnce(exportResponse);

    expect(await logsService.exportLogsCsv(query)).toEqual(exportResponse);
    expect(getSpy).toHaveBeenCalledWith(ENDPOINTS.LOGS.EXPORT, { query });
  });
});
