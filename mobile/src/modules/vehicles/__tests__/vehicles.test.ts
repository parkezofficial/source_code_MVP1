import { VEHICLE_TYPES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import {
  isPositiveDimension,
  vehicleFormSchema,
} from '@/constants/ConstantsValidation';
import {
  buildVehicleFormDefaults,
  toVehiclePayload,
} from '@/modules/vehicles/hooks/useVehicles';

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

describe('Module 4B Vehicles validation & helpers', () => {
  it('validates positive numeric dimensions strictly', () => {
    expect(isPositiveDimension('4.2')).toBe(true);
    expect(isPositiveDimension('0.8')).toBe(true);
    expect(isPositiveDimension('0')).toBe(false);
    expect(isPositiveDimension('-1.5')).toBe(false);
    expect(isPositiveDimension('4.2abc')).toBe(false);
    expect(isPositiveDimension('20')).toBe(false);
  });

  it('validates vehicleFormSchema and rejects invalid plates or dimensions', () => {
    const valid = vehicleFormSchema.safeParse({
      type: VEHICLE_TYPES.CAR,
      name: 'Hyundai i20',
      plate: 'ka-01-ab-1234',
      category: 'Hatchback',
      color: 'White',
      lengthM: '3.99',
      widthM: '1.77',
      heightM: '1.5',
    });
    expect(valid.success).toBe(true);

    const invalid = vehicleFormSchema.safeParse({
      type: VEHICLE_TYPES.CAR,
      name: 'A',
      plate: '!!',
      category: '',
      color: '',
      lengthM: '4.2abc',
      widthM: '1.8',
      heightM: '1.5',
    });
    expect(invalid.success).toBe(false);
  });

  it('builds defaults and normalizes payload with uppercase plate and fallback color/category', () => {
    const bikeDefaults = buildVehicleFormDefaults(undefined, VEHICLE_TYPES.BIKE);
    expect(bikeDefaults.type).toBe(VEHICLE_TYPES.BIKE);
    expect(bikeDefaults.category).toBe(MESSAGES.vehicles.DEFAULT_CATEGORY_BIKE);

    const payload = toVehiclePayload(
      {
        ...bikeDefaults,
        name: '  Royal Enfield Classic  ',
        plate: 'ka-03-ex-1122',
        category: '',
        color: '',
      },
      true,
    );

    expect(payload).toEqual({
      type: VEHICLE_TYPES.BIKE,
      name: 'Royal Enfield Classic',
      plate: 'KA-03-EX-1122',
      category: MESSAGES.vehicles.DEFAULT_CATEGORY_BIKE,
      color: MESSAGES.vehicles.DEFAULT_COLOR,
      lengthM: 2.1,
      widthM: 0.8,
      heightM: 1.15,
      primary: true,
    });
  });
});
