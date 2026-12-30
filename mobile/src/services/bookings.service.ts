import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import type {
  BookingQueryParams,
  CancelBookingInput,
  CheckInBookingInput,
  CheckInChallengeDTO,
  CheckOutBookingResponse,
  CreateBookingInput,
  DeclineBookingInput,
  ExtendBookingInput,
  PaginatedResponse,
  ReviewDTO,
  SubmitRatingInput,
} from '@/types/TypesApi';
import type { Booking } from '@/types/TypesDomain';

/**
 * Bookings API service managing the full reservation lifecycle, check-in/out,
 * extensions, and post-session ratings.
 */
export const bookingsService = {
  /**
   * Fetches cursor-paginated bookings for the signed-in user, optionally filtered by status.
   */
  getBookings(params?: BookingQueryParams): Promise<PaginatedResponse<Booking>> {
    return apiClient.get<PaginatedResponse<Booking>>(ENDPOINTS.BOOKINGS.LIST, {
      query: params as Record<string, string | number | boolean | undefined>,
    });
  },

  /**
   * Fetches a single booking by ID for live countdowns, check-in, or receipt views.
   */
  getBookingById(bookingId: string): Promise<Booking> {
    return apiClient.get<Booking>(ENDPOINTS.BOOKINGS.BY_ID(bookingId));
  },

  /**
   * Creates a new booking request (or instant booking) for a spot and vehicle.
   */
  createBooking(input: CreateBookingInput): Promise<Booking> {
    return apiClient.post<Booking>(ENDPOINTS.BOOKINGS.LIST, input);
  },

  /**
   * Homeowner accepts a pending booking request, starting the arrival grace window.
   */
  acceptBooking(bookingId: string): Promise<Booking> {
    return apiClient.post<Booking>(ENDPOINTS.BOOKINGS.ACCEPT(bookingId));
  },

  /**
   * Homeowner declines a pending booking request with an optional reason.
   */
  declineBooking(bookingId: string, input?: DeclineBookingInput): Promise<Booking> {
    return apiClient.post<Booking>(ENDPOINTS.BOOKINGS.DECLINE(bookingId), input);
  },

  /**
   * Driver cancels an upcoming or pending booking with an optional reason.
   */
  cancelBooking(bookingId: string, input?: CancelBookingInput): Promise<Booking> {
    return apiClient.post<Booking>(ENDPOINTS.BOOKINGS.CANCEL(bookingId), input);
  },

  /**
   * Generates a short-lived 6-digit OTP and signed QR payload (Redis 5-min TTL)
   * when the Private Space Owner taps "Verify Booking" upon the driver's arrival.
   */
  generateCheckInCode(bookingId: string): Promise<CheckInChallengeDTO> {
    return apiClient.post<CheckInChallengeDTO>(ENDPOINTS.BOOKINGS.CHECK_IN_CODE(bookingId));
  },

  /**
   * Marks arrival at the spot using a 6-digit OTP or scanned QR token, starting the active parking timer.
   */
  checkInBooking(bookingId: string, input: CheckInBookingInput): Promise<Booking> {
    return apiClient.post<Booking>(ENDPOINTS.BOOKINGS.CHECK_IN(bookingId), input);
  },

  /**
   * Extends an active booking by the requested number of minutes.
   */
  extendBooking(bookingId: string, input: ExtendBookingInput): Promise<Booking> {
    return apiClient.post<Booking>(ENDPOINTS.BOOKINGS.EXTEND(bookingId), input);
  },

  /**
   * Completes the stay and returns the server-authoritative cash settlement breakdown.
   */
  checkOutBooking(bookingId: string): Promise<CheckOutBookingResponse> {
    return apiClient.post<CheckOutBookingResponse>(ENDPOINTS.BOOKINGS.CHECK_OUT(bookingId));
  },

  /**
   * Submits a post-session rating (and optional written review for non-host targets).
   */
  submitRating(input: SubmitRatingInput): Promise<ReviewDTO> {
    return apiClient.post<ReviewDTO>(ENDPOINTS.BOOKINGS.RATINGS, input);
  },
};
