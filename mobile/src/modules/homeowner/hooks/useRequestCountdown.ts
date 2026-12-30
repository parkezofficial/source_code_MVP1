import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { BOOKING_TIMER_DEFAULTS } from '@/constants/ConstantsDomain';
import { useUiStore } from '@/store/ui.store';
import type { Booking } from '@/types/TypesDomain';

export interface RequestCountdownState {
  secondsLeft: number;
  isExpired: boolean;
  isUrgent: boolean;
}

/**
 * Pure helper computing remaining seconds for a pending homeowner request.
 * Prefers server-authoritative `requestExpiresAt` adjusted by `serverClockOffset`,
 * falling back to `requestSecondsLeft` when no ISO expiry timestamp is present.
 */
export function computeRequestSecondsLeft(
  booking: Pick<Booking, 'requestExpiresAt' | 'requestSecondsLeft'>,
  serverClockOffsetMs: number,
  nowMs: number = Date.now(),
): number {
  if (booking.requestExpiresAt) {
    const expiresMs = Date.parse(booking.requestExpiresAt);
    if (Number.isFinite(expiresMs)) {
      const syncedNowMs = nowMs + serverClockOffsetMs;
      return Math.max(0, Math.floor((expiresMs - syncedNowMs) / 1000));
    }
  }
  return Math.max(0, Math.floor(booking.requestSecondsLeft));
}

/**
 * Live 1-second countdown hook for incoming Homeowner booking requests (15-min urgent window).
 * Resyncs immediately when the app returns to foreground so timers never drift in background.
 */
export function useRequestCountdown(
  booking: Pick<Booking, 'requestExpiresAt' | 'requestSecondsLeft'>,
): RequestCountdownState {
  const serverClockOffset = useUiStore((s) => s.serverClockOffset);
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    computeRequestSecondsLeft(booking, serverClockOffset),
  );

  useEffect(() => {
    const sync = () => {
      setSecondsLeft(computeRequestSecondsLeft(booking, serverClockOffset));
    };

    sync();
    const intervalId = setInterval(sync, 1000);
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        sync();
      }
    });

    return () => {
      clearInterval(intervalId);
      appStateSub.remove();
    };
  }, [booking, serverClockOffset]);

  return {
    secondsLeft,
    isExpired: secondsLeft <= 0,
    isUrgent:
      secondsLeft > 0 && secondsLeft <= BOOKING_TIMER_DEFAULTS.HOST_REQUEST_WARNING_SECONDS,
  };
}
