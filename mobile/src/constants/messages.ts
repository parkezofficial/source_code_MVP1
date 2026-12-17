import type { ApiError } from '@/types/api';

/**
 * Centralized user-facing & error messages dictionary.
 * All screens and services must import strings/formatters from here rather than hardcoding duplicates.
 */
export const MESSAGES = {
  notFound: {
    SPOT_NOT_FOUND: 'This parking spot could not be found or is no longer listed.',
    BOOKING_NOT_FOUND: 'We could not find that booking.',
    CHAT_THREAD_NOT_FOUND: 'This chat conversation is unavailable.',
    ROUTE_NOT_FOUND: 'The requested screen could not be found.',
  },
  notExist: {
    VEHICLE_NOT_EXIST: 'Selected vehicle no longer exists. Please choose another vehicle.',
    USER_NOT_EXIST: 'User profile does not exist or has been removed.',
  },
  validation: {
    REQUIRED_FIELD: 'This field is required.',
    INVALID_PHONE: 'Enter a valid 10-digit Indian mobile number.',
    INVALID_OTP: 'Enter the 6-digit verification code.',
    INVALID_PLATE: 'Enter a valid vehicle registration plate.',
    INVALID_DIMENSIONS: 'Vehicle dimensions must be greater than zero.',
    INVALID_RATE: 'Enter a valid hourly cash rate.',
    TERMS_REQUIRED: 'You must accept the cash-only and liability terms to continue.',
    DISPUTE_DETAILS_REQUIRED: 'Please describe the issue before submitting.',
  },
  auth: {
    OTP_SENT: 'Verification code sent to your mobile number.',
    OTP_EXPIRED: 'Verification code expired. Request a new code to continue.',
    OTP_RESEND_WAIT: (seconds: number): string =>
      `You can request a new verification code in ${Math.max(1, Math.ceil(seconds))}s.`,
    SESSION_EXPIRED: 'Your session has expired. Please sign in again.',
    GOV_ID_REQUIRED: 'Government ID verification is required for this action.',
  },
  booking: {
    CASH_ONLY_NOTICE: 'Cash at spot only — no online payments or hidden platform fees.',
    FREE_CANCEL_NOTICE: 'Free cancellation while the homeowner request is pending.',
    QUOTA_EXHAUSTED: 'This commercial lot just reached full capacity for your vehicle type.',
    SPOT_OCCUPIED: 'This spot was just marked occupied. Choose another nearby spot.',
    BOOKING_ALREADY_ACCEPTED: 'This booking request has already been handled.',
    PIN_LOCKED_OUT: (retryAfterSeconds?: number): string =>
      typeof retryAfterSeconds === 'number' && retryAfterSeconds > 0
        ? `Too many incorrect check-in PIN attempts. Try again in ${Math.ceil(retryAfterSeconds)}s.`
        : 'Too many incorrect check-in PIN attempts. Please wait before trying again.',
    DISPUTE_WINDOW_CLOSED: 'The 24-hour post-session dispute window has closed.',
    COMMERCIAL_CHAT_DISABLED: 'In-app chat is only available for Home Parking bookings.',
  },
  network: {
    OFFLINE: 'You appear to be offline. Showing cached data where available.',
    TIMEOUT: 'The request timed out. Please check your connection and try again.',
    GENERIC_ERROR: 'Something went wrong. Please try again.',
  },
} as const;

/**
 * Resolves a structured backend ApiError into a safe, user-facing message.
 * Uses machine-readable `error.code` first (with optional dynamic `details`),
 * then falls back to `error.message` or a generic offline/network message.
 */
export function resolveApiErrorMessage(error: Partial<ApiError> | null | undefined): string {
  if (!error) return MESSAGES.network.GENERIC_ERROR;

  const retryAfterSeconds =
    typeof error.details?.retryAfterSeconds === 'number' ? error.details.retryAfterSeconds : undefined;

  switch (error.code) {
    case 'SPOT_NOT_FOUND':
      return MESSAGES.notFound.SPOT_NOT_FOUND;
    case 'BOOKING_NOT_FOUND':
      return MESSAGES.notFound.BOOKING_NOT_FOUND;
    case 'CHAT_THREAD_NOT_FOUND':
      return MESSAGES.notFound.CHAT_THREAD_NOT_FOUND;
    case 'VEHICLE_NOT_EXIST':
      return MESSAGES.notExist.VEHICLE_NOT_EXIST;
    case 'USER_NOT_EXIST':
      return MESSAGES.notExist.USER_NOT_EXIST;
    case 'OTP_EXPIRED':
      return MESSAGES.auth.OTP_EXPIRED;
    case 'OTP_RATE_LIMITED':
      return retryAfterSeconds !== undefined
        ? MESSAGES.auth.OTP_RESEND_WAIT(retryAfterSeconds)
        : MESSAGES.network.GENERIC_ERROR;
    case 'SESSION_EXPIRED':
    case 'UNAUTHORIZED':
      return MESSAGES.auth.SESSION_EXPIRED;
    case 'GOV_ID_REQUIRED':
      return MESSAGES.auth.GOV_ID_REQUIRED;
    case 'QUOTA_EXHAUSTED':
      return MESSAGES.booking.QUOTA_EXHAUSTED;
    case 'SPOT_OCCUPIED':
      return MESSAGES.booking.SPOT_OCCUPIED;
    case 'BOOKING_ALREADY_ACCEPTED':
      return MESSAGES.booking.BOOKING_ALREADY_ACCEPTED;
    case 'PIN_LOCKED_OUT':
      return MESSAGES.booking.PIN_LOCKED_OUT(retryAfterSeconds);
    case 'DISPUTE_WINDOW_CLOSED':
      return MESSAGES.booking.DISPUTE_WINDOW_CLOSED;
    case 'NETWORK_OFFLINE':
      return MESSAGES.network.OFFLINE;
    case 'REQUEST_TIMEOUT':
      return MESSAGES.network.TIMEOUT;
    default:
      return error.message && error.message.trim().length > 0
        ? error.message
        : MESSAGES.network.GENERIC_ERROR;
  }
}
