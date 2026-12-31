/**
 * Centralized API client configuration and versioned path segment constants.
 */

export const API_CONFIG = {
  V1_PREFIX: '/api/v1',
  DEFAULT_BASE_URL: 'https://api.pullover.local',
  DEFAULT_APP_VERSION: '1.0.0',
  DEFAULT_TIMEOUT_MS: 15_000,
  ENV_FLAG_FALSE: 'false',
  UUID_V4_TEMPLATE: 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx',
  ABORT_ERROR_NAME: 'AbortError',
} as const;

export const API_PATH_SEGMENTS = {
  APP_CONFIG: '/app-config',
  AUTH: {
    GOOGLE: '/auth/google',
    OTP_SEND: '/auth/otp/send',
    OTP_VERIFY: '/auth/otp/verify',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
  },
  USERS: {
    ME: '/users/me',
    TERMS: '/users/me/terms',
    ROLE: '/users/me/role',
    SUBSCRIPTIONS: '/subscriptions',
    VERIFICATIONS: '/verifications',
  },
  UPLOADS: {
    PRESIGN: '/uploads/presign',
  },
  VEHICLES: '/vehicles',
  SPOTS: '/spots',
  HOSTS: '/hosts',
  PUBLIC_SUFFIX: '/public',
  REVIEWS: '/reviews',
  HOST: {
    DASHBOARD: '/host/dashboard',
    SPACE: '/host/space',
    AVAILABILITY: '/host/space/availability',
    ANALYTICS: '/host/analytics',
  },
  LOTS: '/lots',
  LOT_SUFFIXES: {
    SETUP: '/setup',
    QUOTA: '/quota',
    GATE_ENTRY: '/gate/entry',
    GATE_EXIT: '/gate/exit',
  },
  LOGS: {
    LIST: '/logs',
    EXPORT: '/logs/export',
  },
  BOOKINGS: '/bookings',
  BOOKING_SUFFIXES: {
    ACCEPT: '/accept',
    DECLINE: '/decline',
    CANCEL: '/cancel',
    CHECK_IN: '/check-in',
    CHECK_IN_CODE: '/check-in-code',
    EXTEND: '/extend',
    CHECK_OUT: '/check-out',
  },
  RATINGS: '/ratings',
  CHAT: {
    THREADS: '/chat/threads',
    MESSAGES_SUFFIX: '/messages',
  },
  DISPUTES: '/disputes',
} as const;
