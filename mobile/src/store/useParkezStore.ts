import { create } from 'zustand';

import {
  INITIAL_BOOKINGS,
  INITIAL_CHAT_MESSAGES,
  INITIAL_PARKING_RECORDS,
  INITIAL_SPOTS,
  INITIAL_VEHICLES,
} from '@/services/__mocks__/mockData';
import type {
  Booking,
  ChatMessage,
  ParkingRecord,
  ParkingSpot,
  Role,
  SpotFilters,
  Vehicle,
} from '@/types/domain';

const DEFAULT_FILTERS: SpotFilters = {
  vehicleType: 'car',
  area: 'All areas',
  parkingType: 'all',
  amenities: [],
  emptyNow: false,
  radiusKm: 5,
};

interface ParkezState {
  role: Role;
  termsAccepted: boolean;
  spots: ParkingSpot[];
  vehicles: Vehicle[];
  selectedVehicleId: string;
  savedSpotIds: string[];
  filters: SpotFilters;
  bookings: Booking[];
  records: ParkingRecord[];
  chatMessages: ChatMessage[];

  setRole: (role: Role) => void;
  acceptTerms: () => void;
  setSelectedVehicleId: (id: string) => void;
  addVehicle: (vehicle: Vehicle) => void;
  toggleSavedSpot: (spotId: string) => void;
  setFilters: (patch: Partial<SpotFilters>) => void;
  resetFilters: () => void;
}

export const useParkezStore = create<ParkezState>((set) => ({
  role: 'driver',
  termsAccepted: false,
  spots: INITIAL_SPOTS,
  vehicles: INITIAL_VEHICLES,
  selectedVehicleId: INITIAL_VEHICLES[0].id,
  savedSpotIds: ['greenwood-driveway'],
  filters: DEFAULT_FILTERS,
  bookings: INITIAL_BOOKINGS,
  records: INITIAL_PARKING_RECORDS,
  chatMessages: INITIAL_CHAT_MESSAGES,

  setRole: (role) => set({ role }),
  acceptTerms: () => set({ termsAccepted: true }),
  setSelectedVehicleId: (selectedVehicleId) => set({ selectedVehicleId }),
  addVehicle: (vehicle) =>
    set((state) => ({
      vehicles: [...state.vehicles, vehicle],
      selectedVehicleId: vehicle.primary ? vehicle.id : state.selectedVehicleId,
    })),
  toggleSavedSpot: (spotId) =>
    set((state) => ({
      savedSpotIds: state.savedSpotIds.includes(spotId)
        ? state.savedSpotIds.filter((id) => id !== spotId)
        : [...state.savedSpotIds, spotId],
    })),
  setFilters: (patch) =>
    set((state) => ({
      filters: { ...state.filters, ...patch },
    })),
  resetFilters: () => set({ filters: DEFAULT_FILTERS }),
}));
