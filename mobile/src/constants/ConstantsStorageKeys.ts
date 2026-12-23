/**
 * Centralized storage key constants for MMKV and Expo SecureStore.
 */

export const STORAGE_KEYS = {
  ACTIVE_ROLE: 'pullover.activeRole',
  SELECTED_VEHICLE_ID: 'pullover.selectedVehicleId',
  OFFLINE_TICKET: 'pullover.offlineTicket',
  SERVER_CLOCK_OFFSET: 'pullover.serverClockOffset',
  AUTH_USER: 'pullover.auth.user',
  TERMS_ACCEPTED: 'pullover.auth.termsAccepted',
  THEME_PREFERENCE: 'pullover.ui.themePreference',
  NOTIFICATION_PREFS: 'pullover.ui.notificationPrefs',
} as const;

export const SECURE_KEYS = {
  ACCESS_TOKEN: 'pullover.auth.accessToken',
  REFRESH_TOKEN: 'pullover.auth.refreshToken',
  CHECK_IN_PIN: 'pullover.booking.checkInPin',
} as const;
