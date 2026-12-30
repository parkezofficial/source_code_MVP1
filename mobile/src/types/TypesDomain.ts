import {
  ACCOUNT_SCOPES,
  BOOKING_STATUS,
  BOOKING_TABS,
  CANCELLATION_RELIABILITY,
  CARD_BRANDS,
  CHAT_SENDERS,
  CONST_SETTLEMENT_CASH,
  GOV_ID_DOC_TYPES,
  NOTICE_TONES,
  PARKING_TYPES,
  PAYMENT_METHOD_TYPES,
  PRICING_DURATIONS,
  RATING_DIRECTIONS,
  RATING_TABS,
  RECORD_STATES,
  REFERRAL_STATUS,
  REVIEW_SORT_OPTIONS,
  ROLES,
  SPOT_AVAILABILITY,
  SPOT_IMAGE_KEYS,
  THEME_PREFERENCES,
  VEHICLE_TYPES,
  VERIFICATION_STATUS,
} from '@/constants/ConstantsDomain';

export type Role = (typeof ROLES)[keyof typeof ROLES];

/** Credential scope distinguishing Personal (Driver/Private Space Owner) vs Commercial sessions. */
export type AccountScope = (typeof ACCOUNT_SCOPES)[keyof typeof ACCOUNT_SCOPES];

export type VehicleType = (typeof VEHICLE_TYPES)[keyof typeof VEHICLE_TYPES];

export type ParkingType = typeof PARKING_TYPES.HOME | typeof PARKING_TYPES.COMMERCIAL;

export type SpotAvailability = (typeof SPOT_AVAILABILITY)[keyof typeof SPOT_AVAILABILITY];

export type SpotImageKey = (typeof SPOT_IMAGE_KEYS)[keyof typeof SPOT_IMAGE_KEYS];

export type TabId =
  | 'explore'
  | 'bookings'
  | 'vehicles'
  | 'dashboard'
  | 'space'
  | 'setup'
  | 'log'
  | 'chat-profile'
  | 'profile';

export type RoleTabIcon =
  | 'map'
  | 'ticket'
  | 'car'
  | 'person'
  | 'home'
  | 'sliders'
  | 'clock';

export interface RoleTab {
  id: TabId;
  label: string;
  icon: RoleTabIcon;
}

export type SettlementMethod = typeof CONST_SETTLEMENT_CASH;

export type PricingDuration = (typeof PRICING_DURATIONS)[keyof typeof PRICING_DURATIONS];

export type NoticeTone = (typeof NOTICE_TONES)[keyof typeof NOTICE_TONES];

export interface Vehicle {
  id: string;
  name: string;
  type: VehicleType;
  category: string;
  plate: string;
  color: string;
  lengthM: number;
  widthM: number;
  heightM: number;
  primary: boolean;
}

export interface ParkingSpot {
  id: string;
  name: string;
  type: ParkingType;
  area: string;
  address: string;
  distanceKm: number;
  rating: number;
  reviews: number;
  phone: string;
  host: string;
  verified: boolean;
  availability: SpotAvailability;
  carHourlyRate: number;
  bikeHourlyRate: number;
  carDailyRate?: number;
  bikeDailyRate?: number;
  carMonthlyRate?: number;
  bikeMonthlyRate?: number;
  carYearlyRate?: number;
  bikeYearlyRate?: number;
  maxLengthM: number;
  maxWidthM: number;
  maxHeightM: number;
  carTotalBays?: number;
  carOccupiedBays?: number;
  bikeTotalBays?: number;
  bikeOccupiedBays?: number;
  imageKey: SpotImageKey;
  amenities: readonly string[];
  rules: readonly string[];
}

export interface VehicleFit {
  fits: boolean;
  reason: string;
}

export interface CashTotal {
  baseAmount: number;
  overstayAmount: number;
  totalAmount: number;
  method: SettlementMethod;
}

export interface SpotFilters {
  vehicleType: VehicleType;
  area: string;
  parkingType: typeof PARKING_TYPES.ALL | ParkingType;
  amenities: readonly string[];
  emptyNow: boolean;
  radiusKm?: number;
}

export type BookingStatus = (typeof BOOKING_STATUS)[keyof typeof BOOKING_STATUS];

export type BookingTab = (typeof BOOKING_TABS)[keyof typeof BOOKING_TABS];

export interface Booking {
  id: string;
  spotId: string;
  vehicleId: string;
  durationMinutes: number;
  status: BookingStatus;
  requestSecondsLeft: number;
  arrivalGraceSeconds: number;
  elapsedSeconds: number;
  checkedIn: boolean;
  extensionMinutes: number;
  createdAt: string;
  /** Server-authoritative UTC ISO timestamps for background-resilient timers */
  requestExpiresAt?: string;
  graceEndsAt?: string;
  checkedInAt?: string;
  completedAt?: string;
  cancellationReason?: string;
}

export type RecordState = (typeof RECORD_STATES)[keyof typeof RECORD_STATES];

export interface ParkingRecord {
  id: string;
  person: string;
  vehicle: string;
  plate: string;
  place: string;
  time: string;
  amount: number;
  overstay?: number;
  state: RecordState;
  type: VehicleType;
}

export type ChatSender = (typeof CHAT_SENDERS)[keyof typeof CHAT_SENDERS];

export interface ChatMessage {
  id: string;
  sender: ChatSender;
  text: string;
  time: string;
}

export type RatingDirection = (typeof RATING_DIRECTIONS)[keyof typeof RATING_DIRECTIONS];

export type ReviewSortOption = (typeof REVIEW_SORT_OPTIONS)[keyof typeof REVIEW_SORT_OPTIONS];

/** Tab discriminator for Ratings Taken (received) vs. Ratings Given views. */
export type RatingTab = (typeof RATING_TABS)[keyof typeof RATING_TABS];

/** Government ID document type submitted on `VerifyIdScreen` (`E1`). */
export type GovIdDocType = (typeof GOV_ID_DOC_TYPES)[keyof typeof GOV_ID_DOC_TYPES];

/** Government ID verification status badge state. */
export type VerificationStatus =
  (typeof VERIFICATION_STATUS)[keyof typeof VERIFICATION_STATUS];

/** BlaBlaCar-style cancellation reliability badge tier. */
export type CancellationReliability =
  (typeof CANCELLATION_RELIABILITY)[keyof typeof CANCELLATION_RELIABILITY];

export interface RatingTarget {
  name: string;
  place: string;
  direction: RatingDirection;
  twoWay: boolean;
}

/** User-selectable color theme mode persisted in local storage. */
export type ThemePreference = (typeof THEME_PREFERENCES)[keyof typeof THEME_PREFERENCES];

/** Supported saved payment method categories on the Profile Payments screen. */
export type PaymentMethodType = (typeof PAYMENT_METHOD_TYPES)[keyof typeof PAYMENT_METHOD_TYPES];

/** Card network label for display on saved card rows. */
export type CardBrand = (typeof CARD_BRANDS)[keyof typeof CARD_BRANDS];

/** Saved payment method (card or UPI) stored in client state until backend billing APIs wire in. */
export interface PaymentMethod {
  id: string;
  type: PaymentMethodType;
  label: string;
  subtitle: string;
  brand?: CardBrand;
  last4?: string;
  expiry?: string;
  upiId?: string;
  isDefault: boolean;
}

/** Editable user profile summary displayed across the Profile hub and Edit Info screen. */
export interface UserProfileInfo {
  name: string;
  phone: string;
  email: string;
  city: string;
  avatarUri?: string;
  /** Optional short intro bio captured during onboarding (`A7`) or profile editing. */
  bio?: string;
  verified: boolean;
  /** Granular Gov ID verification status (`unverified` | `pending` | `verified`). */
  verificationStatus?: VerificationStatus;
  /** BlaBlaCar-style cancellation reliability tier. */
  cancellationReliability?: CancellationReliability;
  /** Host response speed badge text (e.g., "Usually replies in 5 mins"). */
  responseSpeedLabel?: string;
  /** Percentage of incoming host requests accepted (0-100). */
  acceptanceRate?: number;
  memberSince: string;
  rating: number;
  totalRatings: number;
  referralCode: string;
}

/** Individual rating/review item received or given by the user (respects host rating-only rule). */
export interface UserRatingItem {
  id: string;
  reviewerName: string;
  spotName: string;
  rating: number;
  tags: readonly string[];
  /** Present for spot/driver/lot targets; omitted when targetType is host. */
  comment?: string;
  date: string;
  targetType: RatingDirection;
  /** Whether this rating was received (`taken`) or authored (`given`); defaults to `taken`. */
  flow?: RatingTab;
}

/** Status of an invited friend in the Refer & Earn program. */
export type ReferralStatus = (typeof REFERRAL_STATUS)[keyof typeof REFERRAL_STATUS];

/** Single referral invite record for the Referrals screen. */
export interface ReferralRecord {
  id: string;
  inviteeName: string;
  status: ReferralStatus;
  rewardAmount: number;
  date: string;
}

/** Per-category notification toggles persisted in Settings. */
export interface NotificationPreferences {
  bookingUpdates: boolean;
  timerAlerts: boolean;
  hostMessages: boolean;
  referralRewards: boolean;
  promotions: boolean;
}

/** Static FAQ item displayed in the Help & Support accordion. */
export interface HelpFaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}
