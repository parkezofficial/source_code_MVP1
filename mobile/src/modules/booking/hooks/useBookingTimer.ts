import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import {
  ACTIVE_BOOKING_STATUSES,
  BOOKING_STATUS,
  BOOKING_TABS,
  BOOKING_TIMER_DEFAULTS,
  COMPLETED_BOOKING_STATUSES,
} from '@/constants/ConstantsDomain';
import type { Booking, BookingStatus, BookingTab } from '@/types/TypesDomain';

export interface BookingTimerSnapshot {
  /** Total allotted parking duration in seconds (base + extensions) */
  totalDurationSeconds: number;
  /** Seconds elapsed since check-in (for active sessions) */
  elapsedSeconds: number;
  /** Seconds remaining before scheduled end, grace expiry, or request expiry */
  remainingSeconds: number;
  /** Seconds past scheduled end (0 if still within allotted time) */
  overstaySeconds: number;
  /** Whole minutes of overstay (for cash preview) */
  overstayMinutes: number;
  /** Progress ratio in [0, 1] representing fraction of allotted time remaining */
  remainingRatio: number;
  /** True when an active checked-in session has <= 15m left and is not yet in overstay */
  isPreExpiryWarning: boolean;
  /** True when an active checked-in session has exceeded its allotted duration */
  isOverstay: boolean;
  /** True when a live 1-second tick is needed */
  isLive: boolean;
}

/**
 * Categorizes any booking status into one of the three Bookings tabs:
 * Active (`pending`, `confirmed`, `active`), Completed (`completed`),
 * or Cancelled (`cancelled`, `declined`, `expired`, `no-show`).
 */
export function getBookingTabForStatus(status: BookingStatus): BookingTab {
  if ((ACTIVE_BOOKING_STATUSES as readonly string[]).includes(status)) {
    return BOOKING_TABS.ACTIVE;
  }
  if ((COMPLETED_BOOKING_STATUSES as readonly string[]).includes(status)) {
    return BOOKING_TABS.COMPLETED;
  }
  return BOOKING_TABS.CANCELLED;
}

/**
 * Computes a deterministic timer snapshot for a booking at `nowMs`.
 * Uses server-authoritative ISO timestamps (`checkedInAt`, `graceEndsAt`,
 * `requestExpiresAt`) when available, falling back to stored second counters.
 */
export function computeBookingTimerSnapshot(
  booking: Booking,
  nowMs: number = Date.now(),
): BookingTimerSnapshot {
  const totalDurationSeconds = Math.max(
    60,
    (booking.durationMinutes + booking.extensionMinutes) * 60,
  );

  // Ongoing checked-in session
  if (booking.status === BOOKING_STATUS.ACTIVE || booking.checkedIn) {
    const isActiveStatus = booking.status === BOOKING_STATUS.ACTIVE;
    let elapsedSeconds = booking.elapsedSeconds;

    if (isActiveStatus && booking.checkedInAt) {
      const checkedInMs = Date.parse(booking.checkedInAt);
      if (!Number.isNaN(checkedInMs)) {
        elapsedSeconds = Math.max(0, Math.floor((nowMs - checkedInMs) / 1000));
      }
    }

    const rawRemaining = totalDurationSeconds - elapsedSeconds;
    const remainingSeconds = Math.max(0, rawRemaining);
    const overstaySeconds = Math.max(0, -rawRemaining);
    const overstayMinutes = Math.floor(overstaySeconds / 60);
    const remainingRatio = Math.max(0, Math.min(1, remainingSeconds / totalDurationSeconds));
    const isOverstay = isActiveStatus && overstaySeconds > 0;
    const isPreExpiryWarning =
      isActiveStatus &&
      !isOverstay &&
      remainingSeconds > 0 &&
      remainingSeconds <= BOOKING_TIMER_DEFAULTS.PRE_EXPIRY_WARNING_SECONDS;

    return {
      totalDurationSeconds,
      elapsedSeconds,
      remainingSeconds,
      overstaySeconds,
      overstayMinutes,
      remainingRatio,
      isPreExpiryWarning,
      isOverstay,
      isLive: isActiveStatus,
    };
  }

  // Confirmed (awaiting arrival / check-in)
  if (booking.status === BOOKING_STATUS.CONFIRMED) {
    let remainingSeconds = booking.arrivalGraceSeconds;
    if (booking.graceEndsAt) {
      const graceEndsMs = Date.parse(booking.graceEndsAt);
      if (!Number.isNaN(graceEndsMs)) {
        remainingSeconds = Math.max(0, Math.floor((graceEndsMs - nowMs) / 1000));
      }
    }
    const graceTotal = Math.max(
      BOOKING_TIMER_DEFAULTS.ARRIVAL_GRACE_SECONDS,
      booking.arrivalGraceSeconds || BOOKING_TIMER_DEFAULTS.ARRIVAL_GRACE_SECONDS,
    );
    return {
      totalDurationSeconds,
      elapsedSeconds: 0,
      remainingSeconds,
      overstaySeconds: 0,
      overstayMinutes: 0,
      remainingRatio: Math.max(0, Math.min(1, remainingSeconds / graceTotal)),
      isPreExpiryWarning: false,
      isOverstay: false,
      isLive: remainingSeconds > 0,
    };
  }

  // Pending homeowner approval (15-min request countdown)
  if (booking.status === BOOKING_STATUS.PENDING) {
    let remainingSeconds = booking.requestSecondsLeft;
    if (booking.requestExpiresAt) {
      const expiresMs = Date.parse(booking.requestExpiresAt);
      if (!Number.isNaN(expiresMs)) {
        remainingSeconds = Math.max(0, Math.floor((expiresMs - nowMs) / 1000));
      }
    }
    const windowTotal = Math.max(900, booking.requestSecondsLeft || 900);
    return {
      totalDurationSeconds,
      elapsedSeconds: 0,
      remainingSeconds,
      overstaySeconds: 0,
      overstayMinutes: 0,
      remainingRatio: Math.max(0, Math.min(1, remainingSeconds / windowTotal)),
      isPreExpiryWarning: false,
      isOverstay: false,
      isLive: remainingSeconds > 0,
    };
  }

  // Completed / Cancelled / Closed
  return {
    totalDurationSeconds,
    elapsedSeconds: booking.elapsedSeconds,
    remainingSeconds: 0,
    overstaySeconds: 0,
    overstayMinutes: 0,
    remainingRatio: 0,
    isPreExpiryWarning: false,
    isOverstay: false,
    isLive: false,
  };
}

/**
 * Subscribes to a 1-second timer tick for live bookings and re-syncs immediately
 * when the app returns to the foreground.
 */
export function useBookingTimer(booking: Booking | undefined): BookingTimerSnapshot | null {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const snapshot = booking ? computeBookingTimerSnapshot(booking, nowMs) : null;
  const shouldTick = Boolean(snapshot?.isLive);

  useEffect(() => {
    if (!shouldTick) return;

    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        setNowMs(Date.now());
      }
    });

    return () => {
      clearInterval(interval);
      appStateSub.remove();
    };
  }, [shouldTick]);

  return snapshot;
}
