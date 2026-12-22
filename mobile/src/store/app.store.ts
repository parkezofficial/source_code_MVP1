import { create } from 'zustand';

import { BOOKING_STATUS } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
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
  checkInBooking: (bookingId: string) => void;
  extendBooking: (bookingId: string, extraMinutes: number) => void;
  completeBooking: (bookingId: string, elapsedSeconds: number) => void;
  cancelBooking: (bookingId: string, reason?: string) => void;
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
  checkInBooking: (bookingId) =>
    set((state) => ({
      bookings: state.bookings.map((booking) =>
        booking.id === bookingId
          ? {
              ...booking,
              status: BOOKING_STATUS.ACTIVE,
              checkedIn: true,
              checkedInAt: new Date().toISOString(),
              elapsedSeconds: 0,
            }
          : booking,
      ),
    })),
  extendBooking: (bookingId, extraMinutes) =>
    set((state) => ({
      bookings: state.bookings.map((booking) =>
        booking.id === bookingId
          ? {
              ...booking,
              extensionMinutes: booking.extensionMinutes + extraMinutes,
            }
          : booking,
      ),
    })),
  completeBooking: (bookingId, elapsedSeconds) =>
    set((state) => ({
      bookings: state.bookings.map((booking) =>
        booking.id === bookingId
          ? {
              ...booking,
              status: BOOKING_STATUS.COMPLETED,
              elapsedSeconds,
              completedAt: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
            }
          : booking,
      ),
    })),
  cancelBooking: (bookingId, reason) =>
    set((state) => ({
      bookings: state.bookings.map((booking) =>
        booking.id === bookingId
          ? {
              ...booking,
              status: BOOKING_STATUS.CANCELLED,
              cancellationReason: reason ?? MESSAGES.bookings.DEFAULT_CANCELLATION_REASON,
            }
          : booking,
      ),
    })),
}));
