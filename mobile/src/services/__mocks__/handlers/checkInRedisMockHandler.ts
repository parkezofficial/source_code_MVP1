import {
  API_ERROR_CODES,
  BOOKING_STATUS,
  CHECK_IN_CHALLENGE_DEFAULTS,
  HTTP_METHODS,
  HTTP_STATUS,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { normalizeApiError } from '@/middlewares/error.interceptor';
import { INITIAL_BOOKINGS } from '@/services/__mocks__/mockData';
import { createUuid, type ApiRequestOptions } from '@/services/api/client';
import type { CheckInBookingInput, CheckInChallengeDTO } from '@/types/TypesApi';
import type { Booking } from '@/types/TypesDomain';
import { parseCheckInQrPayload } from '@/utils/checkInFormatters';

/** File-local character set and length for random challenge nonces. */
const NONCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DEFAULT_NONCE_LENGTH = 12;

/** Result returned when validating a driver's OTP or scanned QR against an active Redis entry. */
export interface CheckInVerifyResult {
  valid: boolean;
  reason?: 'expired' | 'invalid_otp' | 'invalid_qr' | 'missing_input';
}

interface StoredChallengeEntry {
  challenge: CheckInChallengeDTO;
  failedAttempts: number;
}

/**
 * Simulated Redis-TTL store (keyed by `bookingId`).
 * Production equivalent: `SETEX booking:checkin:<bookingId> 300 <json>` in Redis.
 * Delete this entire file once the Node/Redis backend replaces `devMockHandler`.
 */
const redisChallengeStore = new Map<string, StoredChallengeEntry>();

/** Generates a random 32-bit unsigned integer via WebCrypto when available. */
function nextRandomUint32(): number {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    cryptoObj.getRandomValues(buf);
    return buf[0];
  }
  return Math.floor(Math.random() * 0xffffffff);
}

/** Generates a free, zero-API 6-digit zero-padded numeric OTP (e.g. `"482913"`). */
export function generateSixDigitOtp(): string {
  const max = 10 ** CHECK_IN_CHALLENGE_DEFAULTS.OTP_LENGTH;
  const value = nextRandomUint32() % max;
  return String(value).padStart(CHECK_IN_CHALLENGE_DEFAULTS.OTP_LENGTH, '0');
}

/** Generates a short URL-safe nonce so every generated QR payload is unique. */
export function generateChallengeNonce(length: number = DEFAULT_NONCE_LENGTH): string {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += NONCE_ALPHABET[nextRandomUint32() % NONCE_ALPHABET.length];
  }
  return out;
}

/**
 * Lightweight deterministic 64-bit FNV-1a-style integrity checksum (16 hex chars)
 * binding `bookingId`, `otp`, `nonce`, and `expiresAtMs`.
 * Replace with server-side HMAC-SHA256 when moving to the Node/Redis backend.
 */
export function computeCheckInSignature(
  bookingId: string,
  otp: string,
  nonce: string,
  expiresAtMs: number,
): string {
  const input = `${bookingId}|${otp}|${nonce}|${expiresAtMs}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

/** Creates a fresh 5-minute check-in challenge (6-digit OTP + signed QR without raw OTP). */
export function createCheckInChallenge(
  bookingId: string,
  nowMs: number = Date.now(),
  ttlSeconds: number = CHECK_IN_CHALLENGE_DEFAULTS.TTL_SECONDS,
): CheckInChallengeDTO {
  const otp = generateSixDigitOtp();
  const nonce = generateChallengeNonce();
  const expiresAtMs = nowMs + ttlSeconds * 1000;
  const signature = computeCheckInSignature(bookingId, otp, nonce, expiresAtMs);

  const qrToken = `${CHECK_IN_CHALLENGE_DEFAULTS.QR_SCHEME}?b=${encodeURIComponent(
    bookingId,
  )}&n=${encodeURIComponent(nonce)}&exp=${expiresAtMs}&sig=${signature}`;

  return {
    bookingId,
    otp,
    qrToken,
    nonce,
    createdAt: new Date(nowMs).toISOString(),
    expiresAt: new Date(expiresAtMs).toISOString(),
    ttlSeconds,
  };
}

/** Verifies a driver's 6-digit OTP or scanned QR token against an active Redis challenge entry. */
export function verifyCheckInChallenge(
  stored: CheckInChallengeDTO,
  input: { pin?: string; qrToken?: string },
  nowMs: number = Date.now(),
): CheckInVerifyResult {
  const expiresMs = Date.parse(stored.expiresAt);
  if (!Number.isFinite(expiresMs) || nowMs >= expiresMs) {
    return { valid: false, reason: 'expired' };
  }

  const trimmedPin = input.pin?.trim();
  const trimmedQr = input.qrToken?.trim();

  if (!trimmedPin && !trimmedQr) {
    return { valid: false, reason: 'missing_input' };
  }

  if (trimmedQr) {
    const parsed = parseCheckInQrPayload(trimmedQr);
    if (!parsed) {
      return { valid: false, reason: 'invalid_qr' };
    }
    const expectedSig = computeCheckInSignature(
      stored.bookingId,
      stored.otp,
      stored.nonce,
      expiresMs,
    );
    const matches =
      trimmedQr === stored.qrToken &&
      parsed.bookingId === stored.bookingId &&
      parsed.nonce === stored.nonce &&
      parsed.signature === expectedSig;
    return matches ? { valid: true } : { valid: false, reason: 'invalid_qr' };
  }

  return trimmedPin === stored.otp
    ? { valid: true }
    : { valid: false, reason: 'invalid_otp' };
}

/** Clears the simulated Redis store (called by `resetDevMockState` in tests). */
export function resetCheckInRedisMockState(): void {
  redisChallengeStore.clear();
}

/** Returns the active (non-expired) challenge for `__DEV__` simulator testing. */
export function getDevActiveCheckInChallenge(
  bookingId: string,
): CheckInChallengeDTO | undefined {
  const entry = redisChallengeStore.get(bookingId);
  if (!entry) return undefined;
  if (Date.now() >= Date.parse(entry.challenge.expiresAt)) {
    redisChallengeStore.delete(bookingId);
    return undefined;
  }
  return { ...entry.challenge };
}

/**
 * Handles `POST /bookings/:id/check-in-code` and `POST /bookings/:id/check-in`
 * against the simulated Redis-TTL store.
 */
export function handleCheckInMockRequests(
  path: string,
  options: ApiRequestOptions,
  context: {
    defaultSpotId: string;
    findHostBooking: (bookingId: string) => Booking | undefined;
    markHostBookingActive: (booking: Booking) => void;
  },
): { matched: boolean; data?: unknown } {
  const method = options.method ?? HTTP_METHODS.GET;

  const checkInCodeMatch = path.match(/^\/api\/v1\/bookings\/([^/]+)\/check-in-code$/);
  if (checkInCodeMatch && method === HTTP_METHODS.POST) {
    const bookingId = checkInCodeMatch[1];
    const challenge = createCheckInChallenge(
      bookingId,
      Date.now(),
      CHECK_IN_CHALLENGE_DEFAULTS.TTL_SECONDS,
    );
    redisChallengeStore.set(bookingId, {
      challenge,
      failedAttempts: 0,
    });
    return { matched: true, data: { ...challenge } };
  }

  const checkInMatch = path.match(/^\/api\/v1\/bookings\/([^/]+)\/check-in$/);
  if (checkInMatch && method === HTTP_METHODS.POST) {
    const bookingId = checkInMatch[1];
    const input = (options.body ?? {}) as CheckInBookingInput;
    const entry = redisChallengeStore.get(bookingId);

    if (!entry) {
      throw normalizeApiError({
        status: HTTP_STATUS.BAD_REQUEST,
        payload: {
          code: API_ERROR_CODES.UNKNOWN_ERROR,
          message: MESSAGES.bookings.VERIFY_CODE_MISSING_ERROR,
          requestId: createUuid(),
        },
      });
    }

    if (entry.failedAttempts >= CHECK_IN_CHALLENGE_DEFAULTS.MAX_VERIFY_ATTEMPTS) {
      throw normalizeApiError({
        status: HTTP_STATUS.TOO_MANY_REQUESTS,
        payload: {
          code: API_ERROR_CODES.PIN_LOCKED_OUT,
          message: MESSAGES.booking.PIN_LOCKED_OUT(60),
          requestId: createUuid(),
          details: { retryAfterSeconds: 60 },
        },
      });
    }

    const result = verifyCheckInChallenge(entry.challenge, input);
    if (!result.valid) {
      if (result.reason === 'expired') {
        redisChallengeStore.delete(bookingId);
        throw normalizeApiError({
          status: HTTP_STATUS.BAD_REQUEST,
          payload: {
            code: API_ERROR_CODES.OTP_EXPIRED,
            message: MESSAGES.bookings.VERIFY_CODE_EXPIRED_ERROR,
            requestId: createUuid(),
          },
        });
      }

      entry.failedAttempts += 1;
      throw normalizeApiError({
        status: HTTP_STATUS.BAD_REQUEST,
        payload: {
          code: API_ERROR_CODES.UNKNOWN_ERROR,
          message: MESSAGES.bookings.VERIFY_CODE_MISMATCH_ERROR,
          requestId: createUuid(),
        },
      });
    }

    // One-time use: evict challenge immediately after successful verification
    redisChallengeStore.delete(bookingId);

    const existingHostBooking = context.findHostBooking(bookingId);
    const existingSeedBooking = INITIAL_BOOKINGS.find((b) => b.id === bookingId);
    const baseBooking: Booking = existingHostBooking ??
      existingSeedBooking ?? {
        id: bookingId,
        spotId: context.defaultSpotId,
        vehicleId: 'bmw-330i',
        durationMinutes: 120,
        status: BOOKING_STATUS.CONFIRMED,
        requestSecondsLeft: 0,
        arrivalGraceSeconds: 0,
        elapsedSeconds: 0,
        checkedIn: false,
        extensionMinutes: 0,
        createdAt: 'Just now',
      };

    const checkedInBooking: Booking = {
      ...baseBooking,
      status: BOOKING_STATUS.ACTIVE,
      checkedIn: true,
      checkedInAt: new Date().toISOString(),
      elapsedSeconds: 0,
    };

    if (existingHostBooking) {
      context.markHostBookingActive(checkedInBooking);
    }

    return { matched: true, data: checkedInBooking };
  }

  return { matched: false };
}
