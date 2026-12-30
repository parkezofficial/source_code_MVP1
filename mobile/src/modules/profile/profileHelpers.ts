import {
  CANCELLATION_RELIABILITY,
  CARD_BRANDS,
  RATING_DIRECTIONS,
  RATING_TABS,
  REFERRAL_STATUS,
  REVIEW_SORT_OPTIONS,
  VERIFICATION_STATUS,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { stripNonDigits, VALIDATION_RULES } from '@/constants/ConstantsValidation';
import type {
  CancellationReliability,
  CardBrand,
  RatingDirection,
  RatingTab,
  ReferralRecord,
  ReviewSortOption,
  UserProfileInfo,
  UserRatingItem,
  VerificationStatus,
} from '@/types/TypesDomain';

/**
 * Strips non-digits and groups a card number into 4-digit visual chunks (max 16 digits).
 */
export function formatCardNumberInput(raw: string): string {
  const digits = stripNonDigits(raw, 16);
  return digits.replace(VALIDATION_RULES.CARD_GROUP_REGEX, '$1 ');
}

/**
 * Formats an expiry string into `MM/YY` (max 4 digits).
 */
export function formatExpiryInput(raw: string): string {
  const digits = stripNonDigits(raw, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/**
 * Detects the display card network from the leading BIN digits.
 */
export function detectCardBrand(cardNumber: string): CardBrand {
  const digits = stripNonDigits(cardNumber);
  if (digits.startsWith('4')) return CARD_BRANDS.VISA;
  if (digits.startsWith('34') || digits.startsWith('37')) return CARD_BRANDS.AMEX;
  if (VALIDATION_RULES.MASTERCARD_BIN_REGEX.test(digits)) return CARD_BRANDS.MASTERCARD;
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
  const digits = stripNonDigits(params.cardNumber);
  if (digits.length !== 16) return false;
  if (params.holderName.trim().length < 2) return false;

  const match = VALIDATION_RULES.CARD_EXPIRY_REGEX.exec(params.expiry.trim());
  if (!match) return false;
  const month = Number(match[1]);
  return month >= 1 && month <= 12;
}

/**
 * Validates standard Indian UPI virtual payment addresses (e.g. `name@okhdfcbank`).
 */
export function isValidUpiId(raw: string): boolean {
  return VALIDATION_RULES.UPI_ID_REGEX.test(raw.trim());
}

/**
 * Computes total completed referral reward earnings in INR.
 */
export function calculateTotalReferralEarnings(records: readonly ReferralRecord[]): number {
  return records
    .filter((item) => item.status === REFERRAL_STATUS.COMPLETED)
    .reduce((sum, item) => sum + item.rewardAmount, 0);
}

/** Pill visual tone supported by `Pill` for profile trust badges. */
export type ProfileBadgeTone = 'good' | 'warning' | 'danger' | 'soft';

/** Maps a BlaBlaCar-style cancellation reliability tier to display copy and badge tone. */
export function getReliabilityBadgeInfo(tier?: CancellationReliability): {
  label: string;
  tone: ProfileBadgeTone;
} {
  switch (tier) {
    case CANCELLATION_RELIABILITY.FREQUENTLY:
      return { label: MESSAGES.profile.RELIABILITY_FREQUENTLY, tone: 'danger' };
    case CANCELLATION_RELIABILITY.SOMETIMES:
      return { label: MESSAGES.profile.RELIABILITY_SOMETIMES, tone: 'warning' };
    case CANCELLATION_RELIABILITY.RARELY:
    default:
      return { label: MESSAGES.profile.RELIABILITY_RARELY, tone: 'good' };
  }
}

/** Resolves effective Gov ID verification status, label, and badge tone from profile state. */
export function getVerificationStatusInfo(
  profile: Pick<UserProfileInfo, 'verified' | 'verificationStatus'>,
): {
  status: VerificationStatus;
  label: string;
  tone: ProfileBadgeTone;
} {
  const status: VerificationStatus =
    profile.verificationStatus ??
    (profile.verified ? VERIFICATION_STATUS.VERIFIED : VERIFICATION_STATUS.UNVERIFIED);

  switch (status) {
    case VERIFICATION_STATUS.VERIFIED:
      return { status, label: MESSAGES.profile.VERIFY_ID_STATUS_VERIFIED, tone: 'good' };
    case VERIFICATION_STATUS.PENDING:
      return { status, label: MESSAGES.profile.VERIFY_ID_STATUS_PENDING, tone: 'warning' };
    case VERIFICATION_STATUS.UNVERIFIED:
    default:
      return { status, label: MESSAGES.profile.VERIFY_ID_STATUS_UNVERIFIED, tone: 'soft' };
  }
}

/**
 * Enforces the PullOver rating rule: Private Space Owners (`host`) receive star ratings + tags
 * only (no written comments), while `spot`, `driver`, and `lot` targets allow written reviews.
 */
export function shouldShowRatingComment(
  targetType: RatingDirection,
  comment?: string,
): boolean {
  return targetType !== RATING_DIRECTIONS.HOST && Boolean(comment && comment.trim().length > 0);
}

/** Filters ratings by `taken` vs `given` tab and sorts by `recent`, `highest`, or `lowest`. */
export function filterAndSortUserRatings(
  ratings: readonly UserRatingItem[],
  tab: RatingTab,
  sortBy: ReviewSortOption,
): UserRatingItem[] {
  const filtered = ratings.filter((item) => (item.flow ?? RATING_TABS.TAKEN) === tab);
  const copy = [...filtered];
  if (sortBy === REVIEW_SORT_OPTIONS.HIGHEST) {
    return copy.sort((a, b) => b.rating - a.rating);
  }
  if (sortBy === REVIEW_SORT_OPTIONS.LOWEST) {
    return copy.sort((a, b) => a.rating - b.rating);
  }
  return copy;
}
