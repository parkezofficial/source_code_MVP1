import { CHECK_IN_CHALLENGE_DEFAULTS } from '@/constants/ConstantsDomain';

/** Parsed fields extracted from a scanned PullOver check-in QR payload string. */
export interface ParsedCheckInQr {
  bookingId: string;
  nonce: string;
  expiresAtMs: number;
  signature: string;
}

/**
 * Formats a 6-digit OTP into two 3-digit visual groups (`"123 456"`)
 * for effortless reading at the driveway gate.
 */
export function formatOtpGroups(otp: string): string {
  const clean = otp.trim();
  if (clean.length === CHECK_IN_CHALLENGE_DEFAULTS.OTP_LENGTH) {
    return `${clean.slice(0, 3)} ${clean.slice(3)}`;
  }
  return clean;
}

/**
 * Computes remaining validity seconds (`>= 0`) for a short-lived check-in challenge
 * using the server-authoritative `expiresAt` ISO timestamp.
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
 * Client-side structural parser for a scanned PullOver check-in QR payload.
 * Used for quick local format inspection; cryptographic signature and TTL verification
 * always happen on the backend API (`POST /bookings/:id/check-in`).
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
