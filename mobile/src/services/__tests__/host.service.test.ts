import { BOOKING_STATUS, SPOT_AVAILABILITY, VEHICLE_TYPES } from '@/constants/ConstantsDomain';
import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import { hostService } from '@/services/host.service';
import type {
  HostDashboardDTO,
  HostPublicProfileDTO,
  HostSpaceDTO,
  SaveHostSpaceInput,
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

const SAMPLE_SPACE: HostSpaceDTO = {
  id: 'host-space-1',
  name: 'Greenwood Covered Driveway',
  area: 'Indiranagar',
  address: '12th Main, HAL 2nd Stage',
  latitude: 12.9716,
  longitude: 77.6412,
  availability: SPOT_AVAILABILITY.EMPTY,
  supportedVehicleTypes: [VEHICLE_TYPES.CAR, VEHICLE_TYPES.BIKE],
  carHourlyRate: 40,
  bikeHourlyRate: 20,
  maxLengthM: 4.8,
  maxWidthM: 2.1,
  maxHeightM: 2.2,
  amenities: ['Covered', 'CCTV'],
  rules: ['No overnight horns'],
  photoUrls: ['https://example.com/driveway.jpg'],
  updatedAt: '2026-12-22T10:00:00.000Z',
};

describe('hostService', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('fetches host public profile from ENDPOINTS.HOST.PUBLIC', async () => {
    const profile: HostPublicProfileDTO = {
      id: 'host-1',
      name: 'Rohan Mehta',
      verified: true,
      rating: 4.9,
      reviewsCount: 24,
      joinedAt: '2025-01-10T00:00:00.000Z',
      badges: ['Verified Host'],
    };

    const getSpy = jest.spyOn(apiClient, 'get').mockResolvedValueOnce(profile);

    expect(await hostService.getHostPublicProfile('host-1')).toEqual(profile);
    expect(getSpy).toHaveBeenCalledWith(ENDPOINTS.HOST.PUBLIC('host-1'));
  });

  it('fetches host dashboard from ENDPOINTS.HOST.DASHBOARD', async () => {
    const dashboard: HostDashboardDTO = {
      space: SAMPLE_SPACE,
      pendingRequests: [
        {
          id: 'bk-1',
          spotId: 'host-space-1',
          vehicleId: 'veh-1',
          durationMinutes: 120,
          status: BOOKING_STATUS.PENDING,
          requestSecondsLeft: 180,
          arrivalGraceSeconds: 900,
          elapsedSeconds: 0,
          checkedIn: false,
          extensionMinutes: 0,
          createdAt: '2026-12-22T10:00:00.000Z',
        },
      ],
      activeBookings: [],
      todayEarnings: 320,
    };

    const getSpy = jest.spyOn(apiClient, 'get').mockResolvedValueOnce(dashboard);

    expect(await hostService.getHostDashboard()).toEqual(dashboard);
    expect(getSpy).toHaveBeenCalledWith(ENDPOINTS.HOST.DASHBOARD);
  });

  it('saves host space via PUT ENDPOINTS.HOST.SPACE', async () => {
    const input: SaveHostSpaceInput = {
      name: SAMPLE_SPACE.name,
      area: SAMPLE_SPACE.area,
      address: SAMPLE_SPACE.address,
      latitude: SAMPLE_SPACE.latitude,
      longitude: SAMPLE_SPACE.longitude,
      availability: SAMPLE_SPACE.availability,
      supportedVehicleTypes: SAMPLE_SPACE.supportedVehicleTypes,
      carHourlyRate: SAMPLE_SPACE.carHourlyRate,
      bikeHourlyRate: SAMPLE_SPACE.bikeHourlyRate,
      maxLengthM: SAMPLE_SPACE.maxLengthM,
      maxWidthM: SAMPLE_SPACE.maxWidthM,
      maxHeightM: SAMPLE_SPACE.maxHeightM,
      amenities: SAMPLE_SPACE.amenities,
      rules: SAMPLE_SPACE.rules,
      photoUrls: SAMPLE_SPACE.photoUrls,
    };

    const putSpy = jest.spyOn(apiClient, 'put').mockResolvedValueOnce(SAMPLE_SPACE);

    expect(await hostService.saveHostSpace(input)).toEqual(SAMPLE_SPACE);
    expect(putSpy).toHaveBeenCalledWith(ENDPOINTS.HOST.SPACE, input);
  });

  it('toggles host availability via PATCH ENDPOINTS.HOST.AVAILABILITY', async () => {
    const updated: HostSpaceDTO = {
      ...SAMPLE_SPACE,
      availability: SPOT_AVAILABILITY.OCCUPIED,
    };

    const patchSpy = jest.spyOn(apiClient, 'patch').mockResolvedValueOnce(updated);

    expect(await hostService.toggleHostAvailability(SPOT_AVAILABILITY.OCCUPIED)).toEqual(
      updated,
    );
    expect(patchSpy).toHaveBeenCalledWith(ENDPOINTS.HOST.AVAILABILITY, {
      availability: SPOT_AVAILABILITY.OCCUPIED,
    });
  });
});
