import {
  API_ERROR_CODES,
  BOOKING_STATUS,
  CHECK_IN_CHALLENGE_DEFAULTS,
} from '@/constants/ConstantsDomain';
import { AppApiError } from '@/middlewares/error.interceptor';
import {
  getDevActiveCheckInChallenge,
  installDevMockHandler,
  resetDevMockState,
} from '@/services/__mocks__/devMockHandler';
import { bookingsService } from '@/services/bookings.service';
import {
  createCheckInChallenge,
  generateSixDigitOtp,
  getCheckInRemainingSeconds,
  parseCheckInQrPayload,
  verifyCheckInChallenge,
} from '@/utils/checkInChallenge';

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.0' } },
  ExecutionEnvironment: { StoreClient: 'storeClient' },
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

describe('checkInChallenge pure utility', () => {
  it('generates a 6-digit numeric OTP', () => {
    const otp = generateSixDigitOtp();
    expect(otp).toMatch(/^\d{6}$/);
  });

  it('creates a unique signed QR payload with 5-min TTL and does not leak raw OTP in QR', () => {
    const now = 1_700_000_000_000;
    const challenge = createCheckInChallenge('bk-102', now);

    expect(challenge.bookingId).toBe('bk-102');
    expect(challenge.otp).toMatch(/^\d{6}$/);
    expect(challenge.ttlSeconds).toBe(CHECK_IN_CHALLENGE_DEFAULTS.TTL_SECONDS);
    expect(challenge.qrToken.startsWith(`${CHECK_IN_CHALLENGE_DEFAULTS.QR_SCHEME}?`)).toBe(true);
    expect(challenge.qrToken.includes(`otp=${challenge.otp}`)).toBe(false);

    const parsed = parseCheckInQrPayload(challenge.qrToken);
    expect(parsed).not.toBeNull();
    expect(parsed?.bookingId).toBe('bk-102');
    expect(parsed?.nonce).toBe(challenge.nonce);
    expect(getCheckInRemainingSeconds(challenge.expiresAt, now)).toBe(300);
  });

  it('verifies valid 6-digit OTP and signed QR, and rejects wrong, tampered, or expired codes', () => {
    const now = 1_700_000_000_000;
    const challenge = createCheckInChallenge('bk-102', now, 300);

    expect(verifyCheckInChallenge(challenge, { pin: challenge.otp }, now + 10_000)).toEqual({
      valid: true,
    });
    expect(verifyCheckInChallenge(challenge, { qrToken: challenge.qrToken }, now + 10_000)).toEqual({
      valid: true,
    });

    // Wrong OTP
    const wrongOtp = challenge.otp === '000000' ? '111111' : '000000';
    expect(verifyCheckInChallenge(challenge, { pin: wrongOtp }, now + 10_000)).toEqual({
      valid: false,
      reason: 'invalid_otp',
    });

    // Tampered QR signature
    const tamperedQr = `${challenge.qrToken}0`;
    expect(verifyCheckInChallenge(challenge, { qrToken: tamperedQr }, now + 10_000)).toEqual({
      valid: false,
      reason: 'invalid_qr',
    });

    // Foreign QR string
    expect(parseCheckInQrPayload('https://example.com/qr')).toBeNull();

    // Expired after 5 minutes
    expect(verifyCheckInChallenge(challenge, { pin: challenge.otp }, now + 300_000)).toEqual({
      valid: false,
      reason: 'expired',
    });
  });
});

describe('check-in verification Redis-TTL devMockHandler flow', () => {
  beforeEach(() => {
    resetDevMockState();
    installDevMockHandler();
  });

  it('rejects driver check-in before owner taps Verify Booking', async () => {
    await expect(
      bookingsService.checkInBooking('bk-102', { pin: '123456' }),
    ).rejects.toBeInstanceOf(AppApiError);
  });

  it('verifies driver check-in via 6-digit OTP and evicts one-time challenge', async () => {
    const generated = await bookingsService.generateCheckInCode('bk-102');
    expect(getDevActiveCheckInChallenge('bk-102')?.otp).toBe(generated.otp);

    const activeBooking = await bookingsService.checkInBooking('bk-102', {
      pin: generated.otp,
    });
    expect(activeBooking.status).toBe(BOOKING_STATUS.ACTIVE);
    expect(activeBooking.checkedIn).toBe(true);
    // One-time challenge evicted after use
    expect(getDevActiveCheckInChallenge('bk-102')).toBeUndefined();
  });

  it('verifies driver check-in via signed QR token and enforces lockout after 5 bad attempts', async () => {
    const generated = await bookingsService.generateCheckInCode('bk-201');
    const activeBooking = await bookingsService.checkInBooking('bk-201', {
      qrToken: generated.qrToken,
    });
    expect(activeBooking.status).toBe(BOOKING_STATUS.ACTIVE);

    // Trigger lockout on a fresh booking
    const lockedChallenge = await bookingsService.generateCheckInCode('bk-lock');
    const wrongOtp = lockedChallenge.otp === '000000' ? '999999' : '000000';
    for (let i = 0; i < CHECK_IN_CHALLENGE_DEFAULTS.MAX_VERIFY_ATTEMPTS; i += 1) {
      await expect(
        bookingsService.checkInBooking('bk-lock', { pin: wrongOtp }),
      ).rejects.toBeInstanceOf(AppApiError);
    }

    try {
      await bookingsService.checkInBooking('bk-lock', { pin: lockedChallenge.otp });
      throw new Error('Expected PIN_LOCKED_OUT error');
    } catch (err) {
      expect(err).toBeInstanceOf(AppApiError);
      expect((err as AppApiError).code).toBe(API_ERROR_CODES.PIN_LOCKED_OUT);
    }
  });
});
