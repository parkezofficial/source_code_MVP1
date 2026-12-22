import { API_ERROR_CODES } from '@/constants/ConstantsDomain';
import type { ApiError } from '@/types/TypesApi';

export const CONST_WELCOME_MSG = 'Welcome to ParkEZ' as const;

/**
 * Centralized user-facing & error messages dictionary.
 * All screens and services must import strings/formatters from here rather than hardcoding duplicates.
 */
export const MESSAGES = {
  onboarding: {
    WELCOME_TITLE: CONST_WELCOME_MSG,
    HOME_PLACEHOLDER: 'Your Home screen will be built here.',
    PHONE_TITLE: "What's your phone number?",
    PHONE_DESCRIPTION: "We'll use your number to verify your account and help keep ParkEZ secure.",
    INVALID_OTP_TITLE: 'Invalid OTP',
    INVALID_OTP_BODY: 'Please enter the correct OTP.',
    OTP_RESENT_TITLE: 'OTP Resent',
    OTP_RESENT_DEMO_BODY: 'Demo mode: no actual SMS was sent.',
    ROLE_SCREEN_TITLE: 'How will you use ParkEZ?',
    ROLE_SCREEN_SUBTITLE: 'You can switch or add roles anytime from Profile.',
    TERMS_SCREEN_TITLE: 'Community Terms',
    TERMS_SCREEN_SUBTITLE: 'Please review our core rules before using ParkEZ.',
    SUBSCRIPTION_TITLE: 'Commercial Lot Plans',
    SUBSCRIPTION_SUBTITLE: 'Choose a tier based on the total number of parking bays you operate.',
    SUBSCRIPTION_PREVIEW_NOTICE:
      'Your plan choice is saved for this local preview. No payment method or online checkout is collected here.',
  },
  vehicleFit: {
    FITS_BIKE_BAY: 'Fits this bike bay',
    LENGTH_EXCEEDED: (maxLengthM: number): string =>
      `Vehicle length exceeds ${maxLengthM.toFixed(1)}m bay`,
    WIDTH_EXCEEDED: (maxWidthM: number): string =>
      `Vehicle width exceeds ${maxWidthM.toFixed(1)}m bay`,
    HEIGHT_EXCEEDED: (maxHeightM: number): string =>
      `Vehicle height exceeds ${maxHeightM.toFixed(1)}m clearance`,
    FITS_VEHICLE: (vehicleName: string): string => `Fits ${vehicleName}`,
  },
  vehicles: {
    LIST_TITLE: 'My Vehicles',
    LIST_SUBTITLE: 'Select your active vehicle for Smart Fit checks',
    FORM_TITLE: 'Add Vehicle',
    FORM_SUBTITLE: 'Dimensions power Smart Vehicle Fit checks',
    MISSING_DETAILS_TITLE: 'Missing details',
    MISSING_DETAILS_BODY: 'Please enter vehicle name and plate number.',
    FILTER_ALL: 'All',
    FILTER_CARS: 'Cars',
    FILTER_BIKES: 'Bikes',
    TYPE_CAR_LABEL: 'Car',
    TYPE_BIKE_LABEL: 'Bike',
    TYPE_BIKE_OPTION: 'Bike / Scooter',
    DEFAULT_CATEGORY_CAR: 'Sedan',
    DEFAULT_CATEGORY_BIKE: 'Standard',
    DEFAULT_COLOR: 'Silver',
  },
  explore: {
    DRIVER_MODE_LABEL: 'Driver mode',
    ALL_SPACES_LABEL: 'All spaces',
    LOCKED_CASH_RATE_LABEL: 'Locked Cash Rate',
    CASH_BOOKING_PREVIEW_TITLE: 'Cash Booking Preview',
    CASH_BOOKING_PREVIEW_BODY: (rateText: string, spotName: string): string =>
      `Locked rate: ${rateText}/hr at ${spotName}. Booking Summary & Live Session screens will be wired in the next step.`,
    FIT_CLEARED: 'Smart Fit: Cleared',
    FIT_TOO_TIGHT: 'Smart Fit: Too Tight',
    HOME_DRIVEWAY_LABEL: 'Home Driveway',
    COMMERCIAL_LOT_LABEL: 'Commercial Lot',
    COVERED_BADGE: 'Covered',
    DRIVEWAY_BADGE: 'Driveway',
    LOT_BADGE: 'Lot',
  },
  bookings: {
    MY_BOOKINGS_TITLE: 'My Bookings',
    DETAILS_TITLE: 'Booking Details',
    ACTIVE_OR_UPCOMING: (count: number): string =>
      count === 1 ? '1 active booking' : `${count} active bookings`,
    TAB_ACTIVE: 'Active',
    TAB_COMPLETED: 'Completed',
    TAB_CANCELLED: 'Cancelled',
    STATUS_LIVE_SESSION: 'Live Session',
    STATUS_OVERSTAY: 'Overstay',
    STATUS_CONFIRMED: 'Confirmed',
    STATUS_PENDING: 'Pending Request',
    STATUS_COMPLETED: 'Completed',
    STATUS_CANCELLED: 'Cancelled',
    STATUS_DECLINED: 'Declined',
    STATUS_EXPIRED: 'Expired',
    STATUS_NO_SHOW: 'No-Show',
    TIMER_TIME_LEFT: 'TIME REMAINING',
    TIMER_OVERSTAY: 'OVERSTAY DURATION',
    TIMER_ARRIVAL_GRACE: 'ARRIVAL GRACE WINDOW',
    TIMER_REQUEST_WINDOW: 'HOST RESPONSE WINDOW',
    TIMER_ELAPSED: 'Elapsed',
    TIMER_SCHEDULED: 'Scheduled',
    TIMER_LEFT_SUFFIX: 'left',
    TIMER_OVERSTAY_SUFFIX: 'overstay',
    PRE_EXPIRY_WARNING: 'Less than 15 min remaining',
    EXTENSION_APPLIED: (minutes: number): string => `+${minutes} min extension added`,
    CASH_ESTIMATE_TITLE: 'Cash Settlement Preview',
    CASH_BASE_RATE: 'Base parking rate',
    CASH_OVERSTAY_FEE: 'Overstay fee',
    CASH_GRACE_ZERO: 'Grace active · ₹0',
    CASH_TOTAL_LABEL: 'Estimated cash at spot',
    CASH_PAID_LABEL: (amountText: string): string => `${amountText} cash paid`,
    CASH_ZERO_CANCELLED: '₹0 · Cancelled with no penalty',
    SPOT_VEHICLE_TITLE: 'Spot & Vehicle',
    BOOKING_ID_PREFIX: 'Booking ID',
    VIEW_DETAILS_CTA: 'View Timer & Details',
    EXPLORE_SPOTS_CTA: 'Explore Parking Spots',
    ACTION_CHECK_IN: 'Start Session (Check In)',
    ACTION_EXTEND: (minutes: number): string => `Extend +${minutes}m`,
    ACTION_END_SESSION: 'End Session & Pay Cash',
    ACTION_CANCEL_BOOKING: 'Cancel Booking',
    ACTION_CALL_OWNER: 'Call Owner',
    ACTION_CALL_LOT: 'Call Lot',
    ACTION_CHAT_HOST: 'Chat with Host',
    COMMERCIAL_NO_CHAT_NOTE: 'Commercial lot · Gate QR & phone only',
    CHAT_COMING_SOON_TITLE: 'Home Parking Chat',
    CHAT_COMING_SOON_BODY: 'In-app host chat will be wired in the next step.',
    EMPTY_ACTIVE_TITLE: 'No active bookings',
    EMPTY_ACTIVE_BODY:
      'Your live parking sessions and upcoming reservations will show up here with a live countdown.',
    EMPTY_COMPLETED_TITLE: 'No completed bookings yet',
    EMPTY_COMPLETED_BODY: 'Finished parking sessions and cash receipts will appear here.',
    EMPTY_CANCELLED_TITLE: 'No cancelled bookings',
    EMPTY_CANCELLED_BODY: 'Any cancelled, declined, or expired bookings will be listed here.',
    END_SESSION_CONFIRM_TITLE: 'Complete parking session?',
    END_SESSION_CONFIRM_BODY: (amountText: string): string =>
      `Confirm you have settled ${amountText} in cash at the spot. This booking will move to Completed.`,
    CANCEL_CONFIRM_TITLE: 'Cancel this booking?',
    CANCEL_CONFIRM_BODY: 'You will not be charged any cancellation fee. This booking will move to Cancelled.',
    CONFIRM_ACTION: 'Confirm',
    KEEP_BOOKING: 'Keep Booking',
    DEFAULT_CANCELLATION_REASON: 'Cancelled within free grace window',
    PLACEHOLDER: 'Bookings list and active parking session shortcuts will live here.',
  },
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
  uiKit: {
    DISMISS_NOTICE: 'Dismiss notification',
    QR_UNAVAILABLE: 'QR ticket unavailable right now.',
    QR_SCAN_HINT: 'Show this QR code at the gate or to your host to check in.',
  },
  navigation: {
    ROLE_SWITCHER_TITLE: 'Switch Workspace',
    ROLE_SWITCHER_SUBTITLE: 'Choose which ParkEZ role you want to use right now.',
    SWITCH_ROLE_BUTTON: 'Switch Role Workspace',
    COMMERCIAL_NO_CHAT_NOTE: 'Commercial Lot workspace uses Instant Book, QR/PIN, and direct phone calls only (no in-app chat).',
    WORKSPACE_PLACEHOLDER_BODY: 'This workspace screen will be built in Module 4.',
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
    case API_ERROR_CODES.SPOT_NOT_FOUND:
      return MESSAGES.notFound.SPOT_NOT_FOUND;
    case API_ERROR_CODES.BOOKING_NOT_FOUND:
      return MESSAGES.notFound.BOOKING_NOT_FOUND;
    case API_ERROR_CODES.CHAT_THREAD_NOT_FOUND:
      return MESSAGES.notFound.CHAT_THREAD_NOT_FOUND;
    case API_ERROR_CODES.VEHICLE_NOT_EXIST:
      return MESSAGES.notExist.VEHICLE_NOT_EXIST;
    case API_ERROR_CODES.USER_NOT_EXIST:
      return MESSAGES.notExist.USER_NOT_EXIST;
    case API_ERROR_CODES.OTP_EXPIRED:
      return MESSAGES.auth.OTP_EXPIRED;
    case API_ERROR_CODES.OTP_RATE_LIMITED:
      return retryAfterSeconds !== undefined
        ? MESSAGES.auth.OTP_RESEND_WAIT(retryAfterSeconds)
        : MESSAGES.network.GENERIC_ERROR;
    case API_ERROR_CODES.SESSION_EXPIRED:
    case API_ERROR_CODES.UNAUTHORIZED:
      return MESSAGES.auth.SESSION_EXPIRED;
    case API_ERROR_CODES.GOV_ID_REQUIRED:
      return MESSAGES.auth.GOV_ID_REQUIRED;
    case API_ERROR_CODES.QUOTA_EXHAUSTED:
      return MESSAGES.booking.QUOTA_EXHAUSTED;
    case API_ERROR_CODES.SPOT_OCCUPIED:
      return MESSAGES.booking.SPOT_OCCUPIED;
    case API_ERROR_CODES.BOOKING_ALREADY_ACCEPTED:
      return MESSAGES.booking.BOOKING_ALREADY_ACCEPTED;
    case API_ERROR_CODES.PIN_LOCKED_OUT:
      return MESSAGES.booking.PIN_LOCKED_OUT(retryAfterSeconds);
    case API_ERROR_CODES.DISPUTE_WINDOW_CLOSED:
      return MESSAGES.booking.DISPUTE_WINDOW_CLOSED;
    case API_ERROR_CODES.NETWORK_OFFLINE:
      return MESSAGES.network.OFFLINE;
    case API_ERROR_CODES.REQUEST_TIMEOUT:
      return MESSAGES.network.TIMEOUT;
    default:
      return error.message && error.message.trim().length > 0
        ? error.message
        : MESSAGES.network.GENERIC_ERROR;
  }
}
