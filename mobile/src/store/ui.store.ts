import { create } from 'zustand';

import { NOTICE_TONES } from '@/constants/ConstantsDomain';
import { appStorage } from '@/services/storage.service';
import type {
  NoticeTone,
  NotificationPreferences,
  ThemePreference,
} from '@/types/TypesDomain';

export type { NoticeTone };

export interface UiNotice {
  message: string;
  tone: NoticeTone;
}

/**
 * Client-only UI state store (banners, connectivity, server clock offset,
 * theme preference, and notification toggles). Persists user preferences via `appStorage`.
 */
interface UiState {
  notice: UiNotice | null;
  isOffline: boolean;
  serverClockOffset: number;
  themePreference: ThemePreference;
  notificationPrefs: NotificationPreferences;
  showNotice: (message: string, tone?: NoticeTone) => void;
  clearNotice: () => void;
  setOffline: (isOffline: boolean) => void;
  setServerClockOffset: (offsetMs: number) => void;
  setThemePreference: (preference: ThemePreference) => void;
  updateNotificationPref: <K extends keyof NotificationPreferences>(
    key: K,
    value: NotificationPreferences[K],
  ) => void;
}

export const useUiStore = create<UiState>()((set, get) => ({
  notice: null,
  isOffline: false,
  serverClockOffset: appStorage.getServerClockOffset(),
  themePreference: appStorage.getThemePreference(),
  notificationPrefs: appStorage.getNotificationPrefs(),

  showNotice: (message, tone = NOTICE_TONES.INFO) => set({ notice: { message, tone } }),
  clearNotice: () => set({ notice: null }),
  setOffline: (isOffline) => set({ isOffline }),
  setServerClockOffset: (offsetMs) => {
    appStorage.setServerClockOffset(offsetMs);
    set({ serverClockOffset: offsetMs });
  },
  setThemePreference: (preference) => {
    appStorage.setThemePreference(preference);
    set({ themePreference: preference });
  },
  updateNotificationPref: (key, value) => {
    const next: NotificationPreferences = {
      ...get().notificationPrefs,
      [key]: value,
    };
    appStorage.setNotificationPrefs(next);
    set({ notificationPrefs: next });
  },
}));
