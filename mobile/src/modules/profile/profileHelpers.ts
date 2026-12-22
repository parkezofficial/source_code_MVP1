import { CARD_BRANDS, REFERRAL_STATUS } from '@/constants/ConstantsDomain';
import type { CardBrand, ReferralRecord } from '@/types/TypesDomain';

/**
 * Strips non-digits and groups a card number into 4-digit visual chunks (max 16 digits).
 */
export function formatCardNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

/**
 * Formats an expiry string into `MM/YY` (max 4 digits).
 */
export function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/**
 * Detects the display card network from the leading BIN digits.
 */
export function detectCardBrand(cardNumber: string): CardBrand {
  const digits = cardNumber.replace(/\D/g, '');
  if (digits.startsWith('4')) return CARD_BRANDS.VISA;
  if (digits.startsWith('34') || digits.startsWith('37')) return CARD_BRANDS.AMEX;
  if (/^(5[1-5]|2[2-7])/.test(digits)) return CARD_BRANDS.MASTERCARD;
  return CARD_BRANDS.RUPAY;
}

/**
 * Validates a 16-digit card number, non-empty holder name, and valid MM/YY expiry.
 */
export function isValidCardInput(params: {
  cardNumber: string;
  holderName: string;
  expiry: string;
}): boolean {
  const digits = params.cardNumber.replace(/\D/g, '');
  if (digits.length !== 16) return false;
  if (params.holderName.trim().length < 2) return false;

  const match = /^(\d{2})\/(\d{2})$/.exec(params.expiry.trim());
  if (!match) return false;
  const month = Number(match[1]);
  return month >= 1 && month <= 12;
}

/**
 * Validates standard Indian UPI virtual payment addresses (e.g. `name@okhdfcbank`).
 */
export function isValidUpiId(raw: string): boolean {
  return /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(raw.trim());
}

/**
 * Computes total completed referral reward earnings in INR.
 */
export function calculateTotalReferralEarnings(records: readonly ReferralRecord[]): number {
  return records
    .filter((item) => item.status === REFERRAL_STATUS.COMPLETED)
    .reduce((sum, item) => sum + item.rewardAmount, 0);
}
