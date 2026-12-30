import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import type { CheckInBookingInput, CheckInChallengeDTO } from '@/types/TypesApi';
import type { Booking } from '@/types/TypesDomain';

/**
 * Dedicated Check-In Verification API service.
 * Separates dynamic QR & 6-digit OTP generation/verification (Redis-TTL backed on the server)
 * from general booking CRUD so UI components never touch mock handlers or raw endpoints.
 */
export const checkInService = {
  /**
   * Requests the backend to generate a short-lived 6-digit OTP and signed QR payload
   * (stored in Redis with a 5-minute TTL) when the owner taps "Verify Booking" on arrival.
   */
  generateCode(bookingId: string): Promise<CheckInChallengeDTO> {
    return apiClient.post<CheckInChallengeDTO>(ENDPOINTS.BOOKINGS.CHECK_IN_CODE(bookingId));
  },

  /**
   * Submits the driver's scanned QR token or typed 6-digit OTP to verify arrival
   * and transition the booking into an `ACTIVE` live session.
   */
  verifyArrival(bookingId: string, input: CheckInBookingInput): Promise<Booking> {
    return apiClient.post<Booking>(ENDPOINTS.BOOKINGS.CHECK_IN(bookingId), input);
  },

  /**
   * `__DEV__`-only simulator helper: returns the active Redis-simulated QR payload for
   * a booking so developers can test QR scanning in Expo Go without two physical devices.
   * Always returns `undefined` in production builds.
   */
  getDevSimulatedQrToken(bookingId: string): string | undefined {
    if (!__DEV__) return undefined;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getDevActiveCheckInChallenge } = require('@/services/__mocks__/handlers/checkInRedisMockHandler') as {
      getDevActiveCheckInChallenge: (id: string) => CheckInChallengeDTO | undefined;
    };
    return getDevActiveCheckInChallenge(bookingId)?.qrToken;
  },
};
