import {
  BOOKING_STATUS,
  BOOKING_TABS,
} from '@/constants/ConstantsDomain';
import {
  computeBookingTimerSnapshot,
  getBookingTabForStatus,
} from '@/modules/booking/hooks/useBookingTimer';
import type { Booking } from '@/types/TypesDomain';

function makeBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 'bk-test',
    spotId: 'greenwood-driveway',
    vehicleId: 'bmw-330i',
    durationMinutes: 120,
    status: BOOKING_STATUS.ACTIVE,
    requestSecondsLeft: 0,
    arrivalGraceSeconds: 0,
    elapsedSeconds: 0,
    checkedIn: true,
    extensionMinutes: 0,
    createdAt: 'Today, 10:00 AM',
    ...overrides,
  };
}

describe('getBookingTabForStatus', () => {
  it('maps pending, confirmed, and active bookings to the Active tab', () => {
    expect(getBookingTabForStatus(BOOKING_STATUS.PENDING)).toBe(BOOKING_TABS.ACTIVE);
    expect(getBookingTabForStatus(BOOKING_STATUS.CONFIRMED)).toBe(BOOKING_TABS.ACTIVE);
    expect(getBookingTabForStatus(BOOKING_STATUS.ACTIVE)).toBe(BOOKING_TABS.ACTIVE);
  });

  it('maps completed bookings to the Completed tab', () => {
    expect(getBookingTabForStatus(BOOKING_STATUS.COMPLETED)).toBe(BOOKING_TABS.COMPLETED);
  });

  it('maps cancelled, declined, expired, and no-show bookings to the Cancelled tab', () => {
    expect(getBookingTabForStatus(BOOKING_STATUS.CANCELLED)).toBe(BOOKING_TABS.CANCELLED);
    expect(getBookingTabForStatus(BOOKING_STATUS.DECLINED)).toBe(BOOKING_TABS.CANCELLED);
    expect(getBookingTabForStatus(BOOKING_STATUS.EXPIRED)).toBe(BOOKING_TABS.CANCELLED);
    expect(getBookingTabForStatus(BOOKING_STATUS.NO_SHOW)).toBe(BOOKING_TABS.CANCELLED);
  });
});

describe('computeBookingTimerSnapshot', () => {
  const baseNow = Date.parse('2026-12-22T10:00:00.000Z');

  it('computes remaining time and progress ratio for an active session with checkedInAt', () => {
    const booking = makeBooking({
      durationMinutes: 120,
      checkedInAt: new Date(baseNow - 30 * 60 * 1000).toISOString(),
    });

    const snapshot = computeBookingTimerSnapshot(booking, baseNow);

    expect(snapshot.isLive).toBe(true);
    expect(snapshot.elapsedSeconds).toBe(30 * 60);
    expect(snapshot.remainingSeconds).toBe(90 * 60);
    expect(snapshot.overstaySeconds).toBe(0);
    expect(snapshot.isOverstay).toBe(false);
    expect(snapshot.isPreExpiryWarning).toBe(false);
    expect(snapshot.remainingRatio).toBeCloseTo(0.75, 4);
  });

  it('triggers the 15-minute pre-expiry warning and reflects extensions', () => {
    const booking = makeBooking({
      durationMinutes: 60,
      checkedInAt: new Date(baseNow - 50 * 60 * 1000).toISOString(),
    });

    const warnSnapshot = computeBookingTimerSnapshot(booking, baseNow);
    expect(warnSnapshot.remainingSeconds).toBe(10 * 60);
    expect(warnSnapshot.isPreExpiryWarning).toBe(true);
    expect(warnSnapshot.isOverstay).toBe(false);

    const extendedSnapshot = computeBookingTimerSnapshot(
      { ...booking, extensionMinutes: 30 },
      baseNow,
    );
    expect(extendedSnapshot.remainingSeconds).toBe(40 * 60);
    expect(extendedSnapshot.isPreExpiryWarning).toBe(false);
  });

  it('computes overstay seconds and minutes when elapsed exceeds allotted duration', () => {
    const booking = makeBooking({
      durationMinutes: 60,
      checkedInAt: new Date(baseNow - 75 * 60 * 1000).toISOString(),
    });

    const snapshot = computeBookingTimerSnapshot(booking, baseNow);

    expect(snapshot.remainingSeconds).toBe(0);
    expect(snapshot.overstaySeconds).toBe(15 * 60);
    expect(snapshot.overstayMinutes).toBe(15);
    expect(snapshot.isOverstay).toBe(true);
    expect(snapshot.isPreExpiryWarning).toBe(false);
  });

  it('computes arrival grace countdown for confirmed bookings', () => {
    const booking = makeBooking({
      status: BOOKING_STATUS.CONFIRMED,
      checkedIn: false,
      arrivalGraceSeconds: 15 * 60,
      graceEndsAt: new Date(baseNow + 10 * 60 * 1000).toISOString(),
    });

    const snapshot = computeBookingTimerSnapshot(booking, baseNow);

    expect(snapshot.isLive).toBe(true);
    expect(snapshot.remainingSeconds).toBe(10 * 60);
    expect(snapshot.elapsedSeconds).toBe(0);
  });

  it('returns non-live zeroed countdown for completed and cancelled bookings', () => {
    const completed = computeBookingTimerSnapshot(
      makeBooking({ status: BOOKING_STATUS.COMPLETED, elapsedSeconds: 7200 }),
      baseNow,
    );
    expect(completed.isLive).toBe(false);
    expect(completed.remainingSeconds).toBe(0);

    const cancelled = computeBookingTimerSnapshot(
      makeBooking({ status: BOOKING_STATUS.CANCELLED, checkedIn: false }),
      baseNow,
    );
    expect(cancelled.isLive).toBe(false);
    expect(cancelled.remainingSeconds).toBe(0);
  });
});
