/**
 * Centralized storage key constants for MMKV and Expo SecureStore.
 */

export const STORAGE_KEYS = {
  ACTIVE_ROLE: 'parkez.activeRole',
  SELECTED_VEHICLE_ID: 'parkez.selectedVehicleId',
  OFFLINE_TICKET: 'parkez.offlineTicket',
  SERVER_CLOCK_OFFSET: 'parkez.serverClockOffset',
  AUTH_USER: 'parkez.auth.user',
  TERMS_ACCEPTED: 'parkez.auth.termsAccepted',
} as const;

export const SECURE_KEYS = {
  ACCESS_TOKEN: 'parkez.auth.accessToken',
  REFRESH_TOKEN: 'parkez.auth.refreshToken',
  CHECK_IN_PIN: 'parkez.booking.checkInPin',
} as const;
