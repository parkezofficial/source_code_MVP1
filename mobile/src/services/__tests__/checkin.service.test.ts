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
import {
  createCheckInChallenge,
  generateSixDigitOtp,
  verifyCheckInChallenge,
} from '@/services/__mocks__/handlers/checkInRedisMockHandler';
import { checkInService } from '@/services/checkin.service';
import {
  formatOtpGroups,
  getCheckInRemainingSeconds,
  parseCheckInQrPayload,
} from '@/utils/checkInFormatters';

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

describe('checkInFormatters (frontend-only helpers)', () => {
  it('formats 6-digit OTP into readable 3-digit groups', () => {
    expect(formatOtpGroups('482913')).toBe('482 913');
    expect(formatOtpGroups('1234')).toBe('1234');
  });

  it('parses valid PullOver check-in QR payloads and rejects foreign URLs', () => {
    const now = 1_700_000_000_000;
    const challenge = createCheckInChallenge('bk-102', now);

    const parsed = parseCheckInQrPayload(challenge.qrToken);
    expect(parsed).not.toBeNull();
    expect(parsed?.bookingId).toBe('bk-102');
    expect(parsed?.nonce).toBe(challenge.nonce);
    expect(getCheckInRemainingSeconds(challenge.expiresAt, now)).toBe(300);

    expect(parseCheckInQrPayload('https://example.com/qr')).toBeNull();
  });
});

describe('checkInRedisMockHandler (simulated backend Redis TTL layer)', () => {
  it('generates a 6-digit numeric OTP and does not expose raw OTP in QR URL', () => {
    const now = 1_700_000_000_000;
    expect(generateSixDigitOtp()).toMatch(/^\d{6}$/);

    const challenge = createCheckInChallenge('bk-102', now);
    expect(challenge.ttlSeconds).toBe(CHECK_IN_CHALLENGE_DEFAULTS.TTL_SECONDS);
    expect(challenge.qrToken.includes(`otp=${challenge.otp}`)).toBe(false);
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

    const wrongOtp = challenge.otp === '000000' ? '111111' : '000000';
    expect(verifyCheckInChallenge(challenge, { pin: wrongOtp }, now + 10_000)).toEqual({
      valid: false,
      reason: 'invalid_otp',
    });

    expect(
      verifyCheckInChallenge(challenge, { qrToken: `${challenge.qrToken}0` }, now + 10_000),
    ).toEqual({
      valid: false,
      reason: 'invalid_qr',
    });

    expect(verifyCheckInChallenge(challenge, { pin: challenge.otp }, now + 300_000)).toEqual({
      valid: false,
      reason: 'expired',
    });
  });
});

describe('checkInService end-to-end API flow', () => {
  beforeEach(() => {
    resetDevMockState();
    installDevMockHandler();
  });

  it('rejects driver check-in before owner taps Verify Booking', async () => {
    await expect(
      checkInService.verifyArrival('bk-102', { pin: '123456' }),
    ).rejects.toBeInstanceOf(AppApiError);
  });

  it('verifies arrival via 6-digit OTP and evicts one-time challenge from Redis store', async () => {
    const generated = await checkInService.generateCode('bk-102');
    expect(getDevActiveCheckInChallenge('bk-102')?.otp).toBe(generated.otp);

    const activeBooking = await checkInService.verifyArrival('bk-102', {
      pin: generated.otp,
    });
    expect(activeBooking.status).toBe(BOOKING_STATUS.ACTIVE);
    expect(activeBooking.checkedIn).toBe(true);
    expect(getDevActiveCheckInChallenge('bk-102')).toBeUndefined();
  });

  it('verifies arrival via signed QR token and enforces lockout after 5 bad attempts', async () => {
    const generated = await checkInService.generateCode('bk-201');
    const activeBooking = await checkInService.verifyArrival('bk-201', {
      qrToken: generated.qrToken,
    });
    expect(activeBooking.status).toBe(BOOKING_STATUS.ACTIVE);

    const lockedChallenge = await checkInService.generateCode('bk-lock');
    const wrongOtp = lockedChallenge.otp === '000000' ? '999999' : '000000';
    for (let i = 0; i < CHECK_IN_CHALLENGE_DEFAULTS.MAX_VERIFY_ATTEMPTS; i += 1) {
      await expect(
        checkInService.verifyArrival('bk-lock', { pin: wrongOtp }),
      ).rejects.toBeInstanceOf(AppApiError);
    }

    try {
      await checkInService.verifyArrival('bk-lock', { pin: lockedChallenge.otp });
      throw new Error('Expected PIN_LOCKED_OUT error');
    } catch (err) {
      expect(err).toBeInstanceOf(AppApiError);
      expect((err as AppApiError).code).toBe(API_ERROR_CODES.PIN_LOCKED_OUT);
    }
  });
});
