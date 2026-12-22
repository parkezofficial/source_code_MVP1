import { BOOKING_STATUS, VEHICLE_TYPES } from '@/constants/ConstantsDomain';
import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import { lotsService } from '@/services/lots.service';
import type {
  CommercialLotDTO,
  GateScanInput,
  GateScanResponse,
  UpdateLotQuotaInput,
  UpdateLotSetupInput,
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

const SAMPLE_LOT: CommercialLotDTO = {
  id: 'lot-1',
  name: 'Metro Commercial Deck',
  area: 'MG Road',
  address: '45 Church Street',
  latitude: 12.9756,
  longitude: 77.6066,
  instantBookingEnabled: true,
  carTotalBays: 50,
  carOccupiedBays: 12,
  bikeTotalBays: 30,
  bikeOccupiedBays: 8,
  carHourlyRate: 60,
  bikeHourlyRate: 25,
  maxLengthM: 5.2,
  maxWidthM: 2.3,
  maxHeightM: 2.5,
  amenities: ['CCTV 24/7', 'Security Guard'],
  rules: ['Follow bay markings'],
  updatedAt: '2026-12-22T10:00:00.000Z',
};

describe('lotsService', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('updates commercial lot setup via PUT ENDPOINTS.LOTS.SETUP', async () => {
    const input: UpdateLotSetupInput = {
      name: SAMPLE_LOT.name,
      area: SAMPLE_LOT.area,
      address: SAMPLE_LOT.address,
      latitude: SAMPLE_LOT.latitude,
      longitude: SAMPLE_LOT.longitude,
      instantBookingEnabled: SAMPLE_LOT.instantBookingEnabled,
      carTotalBays: SAMPLE_LOT.carTotalBays,
      bikeTotalBays: SAMPLE_LOT.bikeTotalBays,
      carHourlyRate: SAMPLE_LOT.carHourlyRate,
      bikeHourlyRate: SAMPLE_LOT.bikeHourlyRate,
      maxLengthM: SAMPLE_LOT.maxLengthM,
      maxWidthM: SAMPLE_LOT.maxWidthM,
      maxHeightM: SAMPLE_LOT.maxHeightM,
      amenities: SAMPLE_LOT.amenities,
      rules: SAMPLE_LOT.rules,
    };

    const putSpy = jest.spyOn(apiClient, 'put').mockResolvedValueOnce(SAMPLE_LOT);

    expect(await lotsService.updateLotSetup('lot-1', input)).toEqual(SAMPLE_LOT);
    expect(putSpy).toHaveBeenCalledWith(ENDPOINTS.LOTS.SETUP('lot-1'), input);
  });

  it('updates bay quota via PATCH ENDPOINTS.LOTS.QUOTA', async () => {
    const input: UpdateLotQuotaInput = { carOccupiedBays: 15 };
    const updatedLot: CommercialLotDTO = { ...SAMPLE_LOT, carOccupiedBays: 15 };

    const patchSpy = jest.spyOn(apiClient, 'patch').mockResolvedValueOnce(updatedLot);

    expect(await lotsService.updateLotQuota('lot-1', input)).toEqual(updatedLot);
    expect(patchSpy).toHaveBeenCalledWith(ENDPOINTS.LOTS.QUOTA('lot-1'), input);
  });

  it('records gate entry and exit via POST gate endpoints', async () => {
    const entryInput: GateScanInput = { bookingId: 'bk-101' };
    const exitInput: GateScanInput = { plate: 'KA01AB1234', vehicleType: VEHICLE_TYPES.CAR };

    const entryResponse: GateScanResponse = {
      lot: { ...SAMPLE_LOT, carOccupiedBays: 13 },
      booking: {
        id: 'bk-101',
        spotId: 'lot-1',
        vehicleId: 'veh-1',
        durationMinutes: 60,
        status: BOOKING_STATUS.ACTIVE,
        requestSecondsLeft: 0,
        arrivalGraceSeconds: 0,
        elapsedSeconds: 0,
        checkedIn: true,
        extensionMinutes: 0,
        createdAt: '2026-12-22T10:00:00.000Z',
      },
      recordedAt: '2026-12-22T10:05:00.000Z',
    };
    const exitResponse: GateScanResponse = {
      lot: SAMPLE_LOT,
      recordedAt: '2026-12-22T11:05:00.000Z',
    };

    const postSpy = jest
      .spyOn(apiClient, 'post')
      .mockResolvedValueOnce(entryResponse)
      .mockResolvedValueOnce(exitResponse);

    expect(await lotsService.recordGateEntry('lot-1', entryInput)).toEqual(entryResponse);
    expect(await lotsService.recordGateExit('lot-1', exitInput)).toEqual(exitResponse);

    expect(postSpy).toHaveBeenNthCalledWith(1, ENDPOINTS.LOTS.GATE_ENTRY('lot-1'), entryInput);
    expect(postSpy).toHaveBeenNthCalledWith(2, ENDPOINTS.LOTS.GATE_EXIT('lot-1'), exitInput);
  });
});
