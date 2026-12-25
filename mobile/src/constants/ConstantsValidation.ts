import { z } from 'zod';

import { VEHICLE_TYPES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';

/**
 * Shared validation regexes and numeric bounds used across Zod form schemas
 * (Vehicles, Auth, Homeowner Space, Commercial Lot, and Disputes).
 */
export const VALIDATION_RULES = {
  PLATE_REGEX: /^[A-Za-z0-9][A-Za-z0-9\-\s]{4,14}$/,
  DECIMAL_REGEX: /^\d+(\.\d+)?$/,
  PHONE_REGEX: /^[0-9]{10}$/,
  OTP_REGEX: /^[0-9]{6}$/,
  DIGITS_ONLY_REGEX: /\D/g,
  WHITESPACE_REGEX: /\s+/g,
  CARD_GROUP_REGEX: /(\d{4})(?=\d)/g,
  MASTERCARD_BIN_REGEX: /^(5[1-5]|2[2-7])/,
  CARD_EXPIRY_REGEX: /^(\d{2})\/(\d{2})$/,
  UPI_ID_REGEX: /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/,
  OTP_LENGTH: 6,
  OTP_RESEND_FALLBACK_SECONDS: 30,
  MIN_VEHICLE_NAME_LENGTH: 2,
  MAX_DIMENSION_METERS: 15,
} as const;

/** Strips non-numeric characters and optionally caps the resulting digit string length. */
export function stripNonDigits(raw: string, maxLength?: number): string {
  const digits = raw.replace(VALIDATION_RULES.DIGITS_ONLY_REGEX, '');
  return typeof maxLength === 'number' ? digits.slice(0, maxLength) : digits;
}

/** Default Car and Bike dimensions (in meters) used to pre-populate new vehicle forms. */
export const VEHICLE_DEFAULT_DIMENSIONS = {
  [VEHICLE_TYPES.CAR]: { lengthM: '4.2', widthM: '1.8', heightM: '1.5' },
  [VEHICLE_TYPES.BIKE]: { lengthM: '2.1', widthM: '0.8', heightM: '1.15' },
} as const;

/** Checks that a string represents a positive decimal dimension within `MAX_DIMENSION_METERS`. */
export function isPositiveDimension(value: string): boolean {
  const trimmed = value.trim();
  if (!VALIDATION_RULES.DECIMAL_REGEX.test(trimmed)) {
    return false;
  }
  const parsed = Number(trimmed);
  return (
    Number.isFinite(parsed) &&
    parsed > 0 &&
    parsed <= VALIDATION_RULES.MAX_DIMENSION_METERS
  );
}

/** Reusable Zod string field for positive meter-based dimensions (`lengthM`, `widthM`, `heightM`). */
export const positiveDimensionField = z
  .string()
  .trim()
  .refine(isPositiveDimension, MESSAGES.validation.INVALID_DIMENSIONS);

/**
 * Zod validation schema for Add/Edit Vehicle forms.
 * Keeps dimensions as strings for `TextInput` binding and validates strict decimal bounds.
 */
export const vehicleFormSchema = z.object({
  type: z.enum([VEHICLE_TYPES.CAR, VEHICLE_TYPES.BIKE]),
  name: z.string().trim().min(VALIDATION_RULES.MIN_VEHICLE_NAME_LENGTH, MESSAGES.validation.REQUIRED_FIELD),
  plate: z
    .string()
    .trim()
    .regex(VALIDATION_RULES.PLATE_REGEX, MESSAGES.validation.INVALID_PLATE),
  category: z.string().trim(),
  color: z.string().trim(),
  lengthM: positiveDimensionField,
  widthM: positiveDimensionField,
  heightM: positiveDimensionField,
});

export type VehicleFormValues = z.infer<typeof vehicleFormSchema>;

/** Zod schema for 10-digit Indian mobile phone onboarding input. */
export const phoneFormSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(VALIDATION_RULES.PHONE_REGEX, MESSAGES.validation.INVALID_PHONE),
});

export type PhoneFormValues = z.infer<typeof phoneFormSchema>;

/** Zod schema for 6-digit OTP verification input. */
export const otpFormSchema = z.object({
  otp: z
    .string()
    .trim()
    .regex(VALIDATION_RULES.OTP_REGEX, MESSAGES.validation.INVALID_OTP),
});

export type OtpFormValues = z.infer<typeof otpFormSchema>;
