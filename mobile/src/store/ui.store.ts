import { create } from 'zustand';

import { NOTICE_TONES } from '@/constants/ConstantsDomain';
import { appStorage } from '@/services/storage.service';
import type { NoticeTone } from '@/types/TypesDomain';

export type { NoticeTone };

export interface UiNotice {
  message: string;
  tone: NoticeTone;
}

interface UiState {
  notice: UiNotice | null;
  isOffline: boolean;
  serverClockOffset: number;
  showNotice: (message: string, tone?: NoticeTone) => void;
  clearNotice: () => void;
  setOffline: (isOffline: boolean) => void;
  setServerClockOffset: (offsetMs: number) => void;
}

export const useUiStore = create<UiState>()((set) => ({
  notice: null,
  isOffline: false,
  serverClockOffset: appStorage.getServerClockOffset(),

  showNotice: (message, tone = NOTICE_TONES.INFO) => set({ notice: { message, tone } }),
  clearNotice: () => set({ notice: null }),
  setOffline: (isOffline) => set({ isOffline }),
  setServerClockOffset: (offsetMs) => {
    appStorage.setServerClockOffset(offsetMs);
    set({ serverClockOffset: offsetMs });
  },
}));
