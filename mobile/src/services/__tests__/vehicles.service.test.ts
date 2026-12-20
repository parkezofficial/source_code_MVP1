import { VEHICLE_TYPES } from '@/constants/ConstantsDomain';
import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import { kvStorage } from '@/services/storage.service';
import { vehiclesService } from '@/services/vehicles.service';
import { useRoleStore } from '@/store/role.store';
import type { Vehicle } from '@/types/TypesDomain';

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

jest.mock('react-native-mmkv', () => {
  const store = new Map<string, string | number | boolean>();
  return {
    createMMKV: jest.fn(() => ({
      getString: (key: string) => {
        const value = store.get(key);
        return typeof value === 'string' ? value : undefined;
      },
      getNumber: (key: string) => {
        const value = store.get(key);
        return typeof value === 'number' ? value : undefined;
      },
      getBoolean: (key: string) => {
        const value = store.get(key);
        return typeof value === 'boolean' ? value : undefined;
      },
      set: (key: string, value: string | number | boolean) => {
        store.set(key, value);
      },
      remove: (key: string) => store.delete(key),
      clearAll: () => store.clear(),
    })),
  };
});

const SAMPLE_VEHICLE: Vehicle = {
  id: 'veh-1',
  name: 'Hyundai i20',
  type: VEHICLE_TYPES.CAR,
  category: 'Hatchback',
  plate: 'KA-01-AB-1234',
  color: 'Silver',
  lengthM: 3.99,
  widthM: 1.77,
  heightM: 1.5,
  primary: true,
};

describe('vehiclesService', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    kvStorage.clearAll();
    useRoleStore.getState().reset();
  });

  it('fetches vehicles list', async () => {
    const getSpy = jest.spyOn(apiClient, 'get').mockResolvedValueOnce([SAMPLE_VEHICLE]);
    const list = await vehiclesService.getVehicles();
    expect(list).toEqual([SAMPLE_VEHICLE]);
    expect(getSpy).toHaveBeenCalledWith(ENDPOINTS.VEHICLES.LIST);
  });

  it('creates a vehicle and selects it when primary or none selected', async () => {
    jest.spyOn(apiClient, 'post').mockResolvedValueOnce(SAMPLE_VEHICLE);

    const created = await vehiclesService.createVehicle({
      name: SAMPLE_VEHICLE.name,
      type: SAMPLE_VEHICLE.type,
      category: SAMPLE_VEHICLE.category,
      plate: SAMPLE_VEHICLE.plate,
      color: SAMPLE_VEHICLE.color,
      lengthM: SAMPLE_VEHICLE.lengthM,
      widthM: SAMPLE_VEHICLE.widthM,
      heightM: SAMPLE_VEHICLE.heightM,
      primary: true,
    });

    expect(created.id).toBe('veh-1');
    expect(useRoleStore.getState().selectedVehicleId).toBe('veh-1');
  });

  it('updates a vehicle and updates selectedVehicleId when marked primary', async () => {
    const secondary: Vehicle = { ...SAMPLE_VEHICLE, id: 'veh-2', primary: false };
    useRoleStore.getState().setSelectedVehicleId('veh-1');

    const putSpy = jest
      .spyOn(apiClient, 'put')
      .mockResolvedValueOnce({ ...secondary, primary: true });

    await vehiclesService.updateVehicle('veh-2', { primary: true });
    expect(putSpy).toHaveBeenCalledWith(ENDPOINTS.VEHICLES.BY_ID('veh-2'), { primary: true });
    expect(useRoleStore.getState().selectedVehicleId).toBe('veh-2');
  });

  it('deletes the active vehicle and clears selectedVehicleId', async () => {
    useRoleStore.getState().setSelectedVehicleId('veh-1');
    const deleteSpy = jest.spyOn(apiClient, 'delete').mockResolvedValueOnce(undefined);

    await vehiclesService.deleteVehicle('veh-1');
    expect(deleteSpy).toHaveBeenCalledWith(ENDPOINTS.VEHICLES.BY_ID('veh-1'));
    expect(useRoleStore.getState().selectedVehicleId).toBeNull();
  });
});
