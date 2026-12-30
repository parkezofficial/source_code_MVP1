import { CHECK_IN_CHALLENGE_DEFAULTS } from '@/constants/ConstantsDomain';
import type { CheckInChallengeDTO } from '@/types/TypesApi';

const NONCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DEFAULT_NONCE_LENGTH = 12;

/** Parsed fields extracted from a PullOver check-in QR payload string. */
export interface ParsedCheckInQr {
  bookingId: string;
  nonce: string;
  expiresAtMs: number;
  signature: string;
}

/** Result returned when verifying a driver's OTP or scanned QR token against an active challenge. */
export interface CheckInVerifyResult {
  valid: boolean;
  reason?: 'expired' | 'invalid_otp' | 'invalid_qr' | 'missing_input';
}

/**
 * Generates random unsigned 32-bit integers using WebCrypto when available,
 * falling back to `Math.random()` only in non-crypto JS test runtimes.
 */
function nextRandomUint32(): number {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    cryptoObj.getRandomValues(buf);
    return buf[0];
  }
  return Math.floor(Math.random() * 0xffffffff);
}

/**
 * Generates a 6-digit zero-padded numeric OTP (e.g. `"482913"`).
 * Uses zero paid third-party APIs; ready to be mirrored on the Node/Redis backend.
 */
export function generateSixDigitOtp(): string {
  const max = 10 ** CHECK_IN_CHALLENGE_DEFAULTS.OTP_LENGTH;
  const value = nextRandomUint32() % max;
  return String(value).padStart(CHECK_IN_CHALLENGE_DEFAULTS.OTP_LENGTH, '0');
}

/**
 * Generates a short URL-safe alphanumeric nonce that makes every generated QR unique.
 */
export function generateChallengeNonce(length: number = DEFAULT_NONCE_LENGTH): string {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += NONCE_ALPHABET[nextRandomUint32() % NONCE_ALPHABET.length];
  }
  return out;
}

/**
 * Lightweight deterministic 64-bit FNV-1a-style integrity checksum (16 hex chars)
 * binding `bookingId`, `otp`, `nonce`, and `expiresAtMs` into the QR signature.
 * In production, the backend replaces this with an HMAC-SHA256 using a server secret.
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

/**
 * Creates a fresh short-lived check-in verification challenge (6-digit OTP + unique signed QR).
 * Designed to be stored in Redis with a short TTL (`CHECK_IN_CHALLENGE_DEFAULTS.TTL_SECONDS`).
 */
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

/**
 * Parses a scanned PullOver check-in QR payload string.
 * Returns `null` if the QR does not match the PullOver check-in scheme or lacks required params.
 */
export function parseCheckInQrPayload(raw: string): ParsedCheckInQr | null {
  const trimmed = raw.trim();
  const prefix = `${CHECK_IN_CHALLENGE_DEFAULTS.QR_SCHEME}?`;
  if (!trimmed.startsWith(prefix)) {
    return null;
  }

  const queryPart = trimmed.slice(prefix.length);
  const params = new Map<string, string>();
  for (const pair of queryPart.split('&')) {
    const eqIndex = pair.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = pair.slice(0, eqIndex);
    const val = decodeURIComponent(pair.slice(eqIndex + 1));
    params.set(key, val);
  }

  const bookingId = params.get('b');
  const nonce = params.get('n');
  const expRaw = params.get('exp');
  const signature = params.get('sig');
  const expiresAtMs = expRaw ? Number(expRaw) : Number.NaN;

  if (!bookingId || !nonce || !signature || !Number.isFinite(expiresAtMs)) {
    return null;
  }

  return { bookingId, nonce, expiresAtMs, signature };
}

/**
 * Returns remaining validity seconds (`>= 0`) for a short-lived check-in challenge.
 */
export function getCheckInRemainingSeconds(
  expiresAt: string,
  nowMs: number = Date.now(),
): number {
  const expiresMs = Date.parse(expiresAt);
  if (!Number.isFinite(expiresMs)) return 0;
  return Math.max(0, Math.ceil((expiresMs - nowMs) / 1000));
}

/**
 * Verifies a driver's submitted 6-digit OTP or scanned QR token against an active challenge.
 */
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
