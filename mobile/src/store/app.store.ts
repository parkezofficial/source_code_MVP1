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
  Vehicle,
} from '@/types/TypesDomain';

/**
 * Temporary mock entity store for PR #4 screens until TanStack Query hooks
 * and domain services (Module 2 Steps 4–5 / Module 4) replace mock arrays.
 * Client/UI state (role, selectedVehicleId, filters, auth, notices) lives in
 * `role.store.ts`, `exploreFilter.store.ts`, `auth.store.ts`, and `ui.store.ts`.
 */
interface AppEntityState {
  spots: ParkingSpot[];
  vehicles: Vehicle[];
  savedSpotIds: string[];
  bookings: Booking[];
  records: ParkingRecord[];
  chatMessages: ChatMessage[];

  addVehicle: (vehicle: Vehicle) => void;
  toggleSavedSpot: (spotId: string) => void;
}

export const useAppStore = create<AppEntityState>((set) => ({
  spots: INITIAL_SPOTS,
  vehicles: INITIAL_VEHICLES,
  savedSpotIds: ['greenwood-driveway'],
  bookings: INITIAL_BOOKINGS,
  records: INITIAL_PARKING_RECORDS,
  chatMessages: INITIAL_CHAT_MESSAGES,

  addVehicle: (vehicle) =>
    set((state) => ({
      vehicles: [...state.vehicles, vehicle],
    })),
  toggleSavedSpot: (spotId) =>
    set((state) => ({
      savedSpotIds: state.savedSpotIds.includes(spotId)
        ? state.savedSpotIds.filter((id) => id !== spotId)
        : [...state.savedSpotIds, spotId],
    })),
}));
