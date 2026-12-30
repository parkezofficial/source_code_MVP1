import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { MMKV } from 'react-native-mmkv';

import {
  ACCOUNT_SCOPES,
  DEFAULT_ACCOUNT_SCOPE,
  ROLES,
  THEME_PREFERENCES,
} from '@/constants/ConstantsDomain';
import { SECURE_KEYS, STORAGE_KEYS } from '@/constants/ConstantsStorageKeys';
import type {
  AccountScope,
  NotificationPreferences,
  Role,
  ThemePreference,
} from '@/types/TypesDomain';

/** Persisted authenticated user summary stored in MMKV (tokens remain in SecureStore). */
export interface StoredAuthUser {
  id: string;
  name: string;
  phone: string;
  email?: string;
  city?: string;
  bio?: string;
  avatarUri?: string;
  verified: boolean;
  role: Role;
}

/** Active booking QR ticket metadata cached in MMKV for offline garage access (no PIN). */
export interface OfflineTicketCache {
  bookingId: string;
  spotId: string;
  spotName: string;
  qrPayload: string;
  cachedAt: string;
}

const VALID_ROLES = new Set<string>(Object.values(ROLES));
const VALID_THEMES = new Set<string>(Object.values(THEME_PREFERENCES));
const VALID_ACCOUNT_SCOPES = new Set<string>(Object.values(ACCOUNT_SCOPES));

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  bookingUpdates: true,
  timerAlerts: true,
  hostMessages: true,
  referralRewards: true,
  promotions: false,
};

interface KeyValueAdapter {
  getString(key: string): string | undefined;
  getNumber(key: string): number | undefined;
  getBoolean(key: string): boolean | undefined;
  set(key: string, value: string | number | boolean): void;
  remove(key: string): boolean;
  clearAll(): void;
}

function createMemoryAdapter(): KeyValueAdapter {
  const store = new Map<string, string | number | boolean>();
  return {
    getString: (key) => {
      const value = store.get(key);
      return typeof value === 'string' ? value : undefined;
    },
    getNumber: (key) => {
      const value = store.get(key);
      return typeof value === 'number' ? value : undefined;
    },
    getBoolean: (key) => {
      const value = store.get(key);
      return typeof value === 'boolean' ? value : undefined;
    },
    set: (key, value) => {
      store.set(key, value);
    },
    remove: (key) => store.delete(key),
    clearAll: () => store.clear(),
  };
}

let mmkvInstance: KeyValueAdapter | null = null;

function isExpoGoRuntime(): boolean {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-constants') as typeof import('expo-constants');
    const storeClient = mod.ExecutionEnvironment?.StoreClient ?? 'storeClient';
    return mod.default?.executionEnvironment === storeClient;
  } catch {
    return false;
  }
}

function getKv(): KeyValueAdapter {
  if (mmkvInstance) return mmkvInstance;

  if (Platform.OS === 'web' || isExpoGoRuntime()) {
    mmkvInstance = createMemoryAdapter();
    return mmkvInstance;
  }

  try {
    // Lazy-require react-native-mmkv so Expo Go doesn't evaluate NitroModules at module load time.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { createMMKV } = require('react-native-mmkv') as typeof import('react-native-mmkv');
    const mmkv: MMKV = createMMKV({ id: 'pullover-storage' });
    mmkvInstance = mmkv;
  } catch {
    // Fallback for Jest or environments without native MMKV JSI bindings
    mmkvInstance = createMemoryAdapter();
  }

  return mmkvInstance;
}

/** Low-level synchronous KV wrapper backed by lazy MMKV or an in-memory fallback on Web/Expo Go. */
export const kvStorage = {
  getString(key: string): string | undefined {
    return getKv().getString(key);
  },
  getNumber(key: string): number | undefined {
    return getKv().getNumber(key);
  },
  getBoolean(key: string): boolean | undefined {
    return getKv().getBoolean(key);
  },
  set(key: string, value: string | number | boolean): void {
    getKv().set(key, value);
  },
  remove(key: string): boolean {
    return getKv().remove(key);
  },
  getJSON<T>(key: string): T | null {
    const raw = getKv().getString(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },
  setJSON<T>(key: string, value: T): void {
    getKv().set(key, JSON.stringify(value));
  },
  clearAll(): void {
    getKv().clearAll();
  },
};

const secureFallback = new Map<string, string>();

/** Encrypted credential wrapper backed by Expo SecureStore with an in-memory Web fallback. */
export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      return secureFallback.get(key) ?? null;
    }
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return secureFallback.get(key) ?? null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      secureFallback.set(key, value);
      return;
    }
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      secureFallback.set(key, value);
    }
  },
  async removeItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      secureFallback.delete(key);
      return;
    }
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      secureFallback.delete(key);
    }
  },
};

/** Domain-typed persistence facade separating fast MMKV preferences from encrypted SecureStore secrets. */
export const appStorage = {
  getActiveRole(): Role | null {
    const role = kvStorage.getString(STORAGE_KEYS.ACTIVE_ROLE);
    if (role && VALID_ROLES.has(role)) {
      return role as Role;
    }
    return null;
  },
  setActiveRole(role: Role): void {
    kvStorage.set(STORAGE_KEYS.ACTIVE_ROLE, role);
  },

  getSelectedVehicleId(): string | null {
    return kvStorage.getString(STORAGE_KEYS.SELECTED_VEHICLE_ID) ?? null;
  },
  setSelectedVehicleId(vehicleId: string | null): void {
    if (vehicleId === null) {
      kvStorage.remove(STORAGE_KEYS.SELECTED_VEHICLE_ID);
      return;
    }
    kvStorage.set(STORAGE_KEYS.SELECTED_VEHICLE_ID, vehicleId);
  },

  getAuthUser(): StoredAuthUser | null {
    return kvStorage.getJSON<StoredAuthUser>(STORAGE_KEYS.AUTH_USER);
  },
  setAuthUser(user: StoredAuthUser | null): void {
    if (user === null) {
      kvStorage.remove(STORAGE_KEYS.AUTH_USER);
      return;
    }
    kvStorage.setJSON(STORAGE_KEYS.AUTH_USER, user);
  },

  getTermsAccepted(): boolean {
    return kvStorage.getBoolean(STORAGE_KEYS.TERMS_ACCEPTED) ?? false;
  },
  setTermsAccepted(accepted: boolean): void {
    kvStorage.set(STORAGE_KEYS.TERMS_ACCEPTED, accepted);
  },

  /** Reads whether the user currently holds an active commercial lot subscription. */
  getCommercialSubscription(): boolean {
    return kvStorage.getBoolean(STORAGE_KEYS.COMMERCIAL_SUBSCRIPTION) ?? false;
  },
  /** Persists the commercial lot subscription gate status in local KV storage. */
  setCommercialSubscription(active: boolean): void {
    kvStorage.set(STORAGE_KEYS.COMMERCIAL_SUBSCRIPTION, active);
  },

  /** Reads the persisted credential portal scope (`personal` vs `commercial`). */
  getAccountScope(): AccountScope {
    const raw = kvStorage.getString(STORAGE_KEYS.ACCOUNT_SCOPE);
    if (raw && VALID_ACCOUNT_SCOPES.has(raw)) {
      return raw as AccountScope;
    }
    return DEFAULT_ACCOUNT_SCOPE;
  },
  /** Persists the credential portal scope (`personal` vs `commercial`) in local KV storage. */
  setAccountScope(scope: AccountScope): void {
    kvStorage.set(STORAGE_KEYS.ACCOUNT_SCOPE, scope);
  },

  getOfflineTicket(): OfflineTicketCache | null {
    return kvStorage.getJSON<OfflineTicketCache>(STORAGE_KEYS.OFFLINE_TICKET);
  },
  setOfflineTicket(ticket: OfflineTicketCache | null): void {
    if (ticket === null) {
      kvStorage.remove(STORAGE_KEYS.OFFLINE_TICKET);
      return;
    }
    kvStorage.setJSON(STORAGE_KEYS.OFFLINE_TICKET, ticket);
  },

  getServerClockOffset(): number {
    return kvStorage.getNumber(STORAGE_KEYS.SERVER_CLOCK_OFFSET) ?? 0;
  },
  setServerClockOffset(offsetMs: number): void {
    kvStorage.set(STORAGE_KEYS.SERVER_CLOCK_OFFSET, offsetMs);
  },

  /** Reads persisted Light/Dark/System theme preference, defaulting to System. */
  getThemePreference(): ThemePreference {
    const raw = kvStorage.getString(STORAGE_KEYS.THEME_PREFERENCE);
    if (raw && VALID_THEMES.has(raw)) {
      return raw as ThemePreference;
    }
    return THEME_PREFERENCES.SYSTEM;
  },
  /** Persists the user's chosen theme preference in local KV storage. */
  setThemePreference(preference: ThemePreference): void {
    kvStorage.set(STORAGE_KEYS.THEME_PREFERENCE, preference);
  },

  /** Reads persisted notification toggle preferences, merged with safe defaults. */
  getNotificationPrefs(): NotificationPreferences {
    const saved = kvStorage.getJSON<Partial<NotificationPreferences>>(
      STORAGE_KEYS.NOTIFICATION_PREFS,
    );
    return { ...DEFAULT_NOTIFICATION_PREFS, ...(saved ?? {}) };
  },
  /** Persists notification toggle preferences in local KV storage. */
  setNotificationPrefs(prefs: NotificationPreferences): void {
    kvStorage.setJSON(STORAGE_KEYS.NOTIFICATION_PREFS, prefs);
  },

  async setAuthTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([
      secureStorage.setItem(SECURE_KEYS.ACCESS_TOKEN, accessToken),
      secureStorage.setItem(SECURE_KEYS.REFRESH_TOKEN, refreshToken),
    ]);
  },
  async getAccessToken(): Promise<string | null> {
    return secureStorage.getItem(SECURE_KEYS.ACCESS_TOKEN);
  },
  async getRefreshToken(): Promise<string | null> {
    return secureStorage.getItem(SECURE_KEYS.REFRESH_TOKEN);
  },
  async clearAuthTokens(): Promise<void> {
    await Promise.all([
      secureStorage.removeItem(SECURE_KEYS.ACCESS_TOKEN),
      secureStorage.removeItem(SECURE_KEYS.REFRESH_TOKEN),
    ]);
  },

  async setCheckInPin(pin: string): Promise<void> {
    await secureStorage.setItem(SECURE_KEYS.CHECK_IN_PIN, pin);
  },
  async getCheckInPin(): Promise<string | null> {
    return secureStorage.getItem(SECURE_KEYS.CHECK_IN_PIN);
  },
  async clearCheckInPin(): Promise<void> {
    await secureStorage.removeItem(SECURE_KEYS.CHECK_IN_PIN);
  },
};
