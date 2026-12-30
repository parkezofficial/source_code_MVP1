/**
 * Single source of truth for all domain string/enum constants and filter defaults.
 * Keep zero runtime imports here so `src/types/domain.ts` can derive types without circular imports.
 */

// Roles
export const CONST_ROLE_DRIVER = 'driver' as const;
export const CONST_ROLE_HOMEOWNER = 'homeowner' as const;
export const CONST_ROLE_COMMERCIAL = 'commercial' as const;
export const CONST_ROLE_ADMIN = 'admin' as const;

export const ROLES = {
  DRIVER: CONST_ROLE_DRIVER,
  HOMEOWNER: CONST_ROLE_HOMEOWNER,
  COMMERCIAL: CONST_ROLE_COMMERCIAL,
  ADMIN: CONST_ROLE_ADMIN,
} as const;

export const DEFAULT_ROLE = ROLES.DRIVER;

/**
 * Credential portal scope distinguishing Personal accounts (Driver / Private Space Owner)
 * from Commercial accounts (Commercial Parking Space Owner).
 * Sessions cannot cross between scopes in-place; switching requires signing in via the other portal.
 */
export const ACCOUNT_SCOPES = {
  PERSONAL: 'personal',
  COMMERCIAL: 'commercial',
} as const;

export const DEFAULT_ACCOUNT_SCOPE = ACCOUNT_SCOPES.PERSONAL;

// Vehicle Types
export const CONST_VEHICLE_CAR = 'car' as const;
export const CONST_VEHICLE_BIKE = 'bike' as const;
export const CONST_VEHICLE_ALL = 'all' as const;

export const VEHICLE_TYPES = {
  CAR: CONST_VEHICLE_CAR,
  BIKE: CONST_VEHICLE_BIKE,
} as const;

// Parking Types & Availability
export const CONST_PARKING_HOME = 'home' as const;
export const CONST_PARKING_COMMERCIAL = 'commercial' as const;
export const CONST_PARKING_ALL = 'all' as const;

export const PARKING_TYPES = {
  HOME: CONST_PARKING_HOME,
  COMMERCIAL: CONST_PARKING_COMMERCIAL,
  ALL: CONST_PARKING_ALL,
} as const;

export const CONST_AVAILABILITY_EMPTY = 'empty' as const;
export const CONST_AVAILABILITY_OCCUPIED = 'occupied' as const;

export const SPOT_AVAILABILITY = {
  EMPTY: CONST_AVAILABILITY_EMPTY,
  OCCUPIED: CONST_AVAILABILITY_OCCUPIED,
} as const;

export const SPOT_IMAGE_KEYS = {
  HOME: CONST_PARKING_HOME,
  COMMERCIAL: CONST_PARKING_COMMERCIAL,
} as const;

// Pricing & Settlement
export const CONST_DURATION_HOUR = 'Hour' as const;
export const CONST_DURATION_DAY = 'Day' as const;
export const CONST_DURATION_MONTH = 'Month' as const;
export const CONST_DURATION_YEAR = 'Year' as const;

export const PRICING_DURATIONS = {
  HOUR: CONST_DURATION_HOUR,
  DAY: CONST_DURATION_DAY,
  MONTH: CONST_DURATION_MONTH,
  YEAR: CONST_DURATION_YEAR,
} as const;

export const CONST_SETTLEMENT_CASH = 'Cash at spot' as const;

// Booking & Parking Records
export const BOOKING_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  DECLINED: 'declined',
  EXPIRED: 'expired',
  NO_SHOW: 'no-show',
} as const;

export const BOOKING_TABS = {
  ACTIVE: 'active',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
} as const;

export const ACTIVE_BOOKING_STATUSES = [
  BOOKING_STATUS.PENDING,
  BOOKING_STATUS.CONFIRMED,
  BOOKING_STATUS.ACTIVE,
] as const;

export const COMPLETED_BOOKING_STATUSES = [
  BOOKING_STATUS.COMPLETED,
] as const;

export const CANCELLED_BOOKING_STATUSES = [
  BOOKING_STATUS.CANCELLED,
  BOOKING_STATUS.DECLINED,
  BOOKING_STATUS.EXPIRED,
  BOOKING_STATUS.NO_SHOW,
] as const;

export const BOOKING_TIMER_DEFAULTS = {
  PRE_EXPIRY_WARNING_SECONDS: 15 * 60,
  EXTENSION_STEP_MINUTES: 30,
  ARRIVAL_GRACE_SECONDS: 20 * 60,
  HOST_REQUEST_URGENT_SECONDS: 15 * 60,
  HOST_REQUEST_WARNING_SECONDS: 3 * 60,
} as const;

/**
 * Configuration for the short-lived check-in verification challenge (Redis TTL style):
 * 6-digit OTP + unique signed QR payload generated only when the owner clicks "Verify Booking".
 */
export const CHECK_IN_CHALLENGE_DEFAULTS = {
  OTP_LENGTH: 6,
  TTL_SECONDS: 5 * 60,
  MAX_VERIFY_ATTEMPTS: 5,
  QR_SCHEME: 'pullover://checkin/v1',
} as const;

/** Upload categories sent to `POST /uploads/presign` for direct-to-storage uploads. */
export const UPLOAD_PURPOSES = {
  HOST_SPACE_PHOTO: 'host_space_photo',
  GOV_ID: 'gov_id',
  DISPUTE_EVIDENCE: 'dispute_evidence',
  PROFILE_AVATAR: 'profile_avatar',
} as const;

/** Maximum number of photos a Private Space Owner can attach to a driveway listing. */
export const HOST_SPACE_MAX_PHOTOS = 8;

export const RECORD_STATES = {
  COMPLETED: 'completed',
  PARKED: 'parked',
  CANCELLED: 'cancelled',
} as const;

export const CHAT_SENDERS = {
  HOST: 'host',
  DRIVER: CONST_ROLE_DRIVER,
} as const;

export const RATING_DIRECTIONS = {
  HOST: 'host',
  SPOT: 'spot',
  DRIVER: CONST_ROLE_DRIVER,
  LOT: 'lot',
} as const;

export const REVIEW_SORT_OPTIONS = {
  RECENT: 'recent',
  HIGHEST: 'highest',
  LOWEST: 'lowest',
} as const;

/** Segmented tabs for BlaBlaCar-style Ratings Taken vs. Ratings Given views (`E4`, `C6`). */
export const RATING_TABS = {
  TAKEN: 'taken',
  GIVEN: 'given',
} as const;

/** Supported Government ID document types for post-signup verification (`E1`). */
export const GOV_ID_DOC_TYPES = {
  AADHAAR: 'aadhaar',
  DRIVING_LICENSE: 'driving_license',
  PASSPORT: 'passport',
} as const;

/** Post-signup Government ID verification lifecycle states. */
export const VERIFICATION_STATUS = {
  UNVERIFIED: 'unverified',
  PENDING: 'pending',
  VERIFIED: 'verified',
} as const;

/** BlaBlaCar-style cancellation reliability levels displayed on profiles. */
export const CANCELLATION_RELIABILITY = {
  RARELY: 'rarely',
  SOMETIMES: 'sometimes',
  FREQUENTLY: 'frequently',
} as const;

/** Maximum character length for a user's profile bio (`A7` & `EditProfileScreen`). */
export const PROFILE_BIO_MAX_LENGTH = 140;

export const NOTICE_TONES = {
  INFO: 'info',
  SUCCESS: 'success',
  WARNING: 'warning',
  ERROR: 'error',
} as const;

// Theme & Profile Settings
export const THEME_PREFERENCES = {
  SYSTEM: 'system',
  LIGHT: 'light',
  DARK: 'dark',
} as const;

export const PAYMENT_METHOD_TYPES = {
  CARD: 'card',
  UPI: 'upi',
  CASH: 'cash',
} as const;

export const CARD_BRANDS = {
  VISA: 'Visa',
  MASTERCARD: 'Mastercard',
  RUPAY: 'RuPay',
  AMEX: 'Amex',
} as const;

export const REFERRAL_STATUS = {
  COMPLETED: 'completed',
  PENDING: 'pending',
} as const;

export const PROFILE_DEFAULTS = {
  REFERRAL_REWARD_INR: 50,
  SUPPORT_PHONE: '+91 80 4568 2200',
  SUPPORT_EMAIL: 'support@pullover.app',
  APP_VERSION: '1.0.0',
} as const;

// Explore Filter Defaults
export const CONST_AREA_ALL = 'All areas' as const;
export const CONST_DEFAULT_RADIUS_KM = 5;

export const FILTER_DEFAULTS = {
  VEHICLE_TYPE: VEHICLE_TYPES.CAR,
  AREA_ALL: CONST_AREA_ALL,
  PARKING_TYPE: PARKING_TYPES.ALL,
  EMPTY_NOW: false,
  RADIUS_KM: CONST_DEFAULT_RADIUS_KM,
  DURATION: PRICING_DURATIONS.HOUR,
  SEARCH_QUERY: '',
} as const;

// Machine-readable Backend API Error Codes
export const API_ERROR_CODES = {
  SPOT_NOT_FOUND: 'SPOT_NOT_FOUND',
  BOOKING_NOT_FOUND: 'BOOKING_NOT_FOUND',
  CHAT_THREAD_NOT_FOUND: 'CHAT_THREAD_NOT_FOUND',
  VEHICLE_NOT_EXIST: 'VEHICLE_NOT_EXIST',
  USER_NOT_EXIST: 'USER_NOT_EXIST',
  OTP_EXPIRED: 'OTP_EXPIRED',
  OTP_RATE_LIMITED: 'OTP_RATE_LIMITED',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  GOV_ID_REQUIRED: 'GOV_ID_REQUIRED',
  QUOTA_EXHAUSTED: 'QUOTA_EXHAUSTED',
  SPOT_OCCUPIED: 'SPOT_OCCUPIED',
  BOOKING_ALREADY_ACCEPTED: 'BOOKING_ALREADY_ACCEPTED',
  PIN_LOCKED_OUT: 'PIN_LOCKED_OUT',
  DISPUTE_WINDOW_CLOSED: 'DISPUTE_WINDOW_CLOSED',
  NETWORK_OFFLINE: 'NETWORK_OFFLINE',
  REQUEST_TIMEOUT: 'REQUEST_TIMEOUT',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
} as const;

export const HTTP_STATUS = {
  OK: 200,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const HTTP_METHODS = {
  GET: 'GET',
  POST: 'POST',
  PUT: 'PUT',
  PATCH: 'PATCH',
  DELETE: 'DELETE',
} as const;

export const API_HEADERS = {
  CONTENT_TYPE: 'Content-Type',
  ACCEPT: 'Accept',
  JSON_CONTENT_TYPE: 'application/json',
  REQUEST_ID: 'X-Request-ID',
  APP_VERSION: 'X-App-Version',
  PLATFORM: 'X-Platform',
  IDEMPOTENCY_KEY: 'Idempotency-Key',
} as const;

export const AUTH_HEADER_PREFIX = 'Bearer ' as const;
export const UNKNOWN_REQUEST_ID = 'unknown' as const;
