import type { RATING_DIRECTIONS } from '@/constants/ConstantsDomain';

import type {
  Booking,
  BookingStatus,
  CancellationReliability,
  ChatMessage,
  GovIdDocType,
  ParkingRecord,
  ParkingType,
  RatingDirection,
  RecordState,
  ReviewSortOption,
  Role,
  SpotAvailability,
  SpotImageKey,
  Vehicle,
  VehicleType,
  VerificationStatus,
} from './TypesDomain';

export interface AuthUserDTO {
  id: string;
  name: string;
  phone: string;
  email?: string;
  verified: boolean;
  role: Role;
  termsAccepted: boolean;
}

export interface SendOtpResponse {
  otpRequestId: string;
  resendAvailableAt: string;
}

export interface AuthSessionResponse {
  user: AuthUserDTO;
  accessToken: string;
  refreshToken: string;
}

export interface SubscriptionResponse {
  planId: string;
  status: 'active' | 'pending' | 'cancelled';
  renewsAt: string;
}

/**
 * Public-facing spot representation returned to drivers in Explore and Spot Details.
 * Excludes private owner/lot configuration fields.
 */
export interface PublicSpotDTO {
  id: string;
  name: string;
  type: ParkingType;
  area: string;
  address: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  rating: number;
  reviewsCount: number;
  hostName: string;
  hostPhone: string;
  verified: boolean;
  availability: SpotAvailability;
  instantBook: boolean;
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
  carAvailableBays?: number;
  bikeAvailableBays?: number;
  imageUrl?: string;
  imageKey: SpotImageKey;
  amenities: readonly string[];
  rules: readonly string[];
}

/**
 * Homeowner space configuration DTO used by Host Space & Pricing screens.
 */
export interface HostSpaceDTO {
  id: string;
  name: string;
  area: string;
  address: string;
  latitude: number;
  longitude: number;
  availability: SpotAvailability;
  supportedVehicleTypes: readonly VehicleType[];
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
  amenities: readonly string[];
  rules: readonly string[];
  photoUrls: readonly string[];
  updatedAt: string;
}

/**
 * Commercial lot configuration & live quota DTO used by Lot Setup & Dashboard.
 */
export interface CommercialLotDTO {
  id: string;
  name: string;
  area: string;
  address: string;
  latitude: number;
  longitude: number;
  instantBookingEnabled: boolean;
  carTotalBays: number;
  carOccupiedBays: number;
  bikeTotalBays: number;
  bikeOccupiedBays: number;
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
  amenities: readonly string[];
  rules: readonly string[];
  updatedAt: string;
}

/**
 * Standard cursor-paginated response envelope for list endpoints.
 */
export interface PaginatedResponse<T> {
  items: T[];
  nextCursor: string | null;
}

/**
 * Structured backend error contract used by error.interceptor.ts and UI error states.
 */
export interface ApiError {
  code: string;
  message: string;
  requestId: string;
  details?: Record<string, unknown>;
}

export type CreateVehicleInput = Omit<Vehicle, 'id'>;

export type UpdateVehicleInput = Partial<CreateVehicleInput>;

export interface SpotQueryParams {
  lat?: number;
  lng?: number;
  bbox?: string;
  radiusMeters?: number;
  startsAt?: string;
  endsAt?: string;
  vehicleType?: VehicleType;
  parkingType?: ParkingType;
  emptyNow?: boolean;
  amenities?: string;
  cursor?: string;
  limit?: number;
}

/**
 * Public-facing Private Space Owner profile (`C6`) visible to drivers before booking.
 * Includes upfront phone number for direct calls, bio, and reliability/response badges.
 */
export interface HostPublicProfileDTO {
  id: string;
  name: string;
  phone?: string;
  verified: boolean;
  rating: number;
  reviewsCount: number;
  joinedAt: string;
  bio?: string;
  responseSpeedLabel?: string;
  cancellationReliability?: CancellationReliability;
  spotName?: string;
  spotArea?: string;
  totalHostedStays?: number;
  badges: readonly string[];
}

export interface ReviewDTO {
  id: string;
  targetType: RatingDirection;
  authorName: string;
  authorRole: string;
  score: number;
  /** Omitted for `host` (owner) entries, which are star-rating only. */
  comment?: string;
  tags: readonly string[];
  createdAt: string;
}

export interface ReviewQueryParams {
  spotId?: string;
  hostId?: string;
  driverId?: string;
  targetType?: RatingDirection;
  sort?: ReviewSortOption;
  cursor?: string;
  limit?: number;
}

/**
 * Owner (`host`) receives star ratings + tags only; `spot`, `driver`, and `lot`
 * support both star ratings and written reviews.
 */
export type SubmitRatingInput =
  | {
    bookingId: string;
    targetType: typeof RATING_DIRECTIONS.HOST;
    score: number;
    tags?: readonly string[];
  }
  | {
    bookingId: string;
    targetType: Exclude<RatingDirection, typeof RATING_DIRECTIONS.HOST>;
    score: number;
    tags?: readonly string[];
    comment?: string;
  };

/**
 * Homeowner dashboard summary: space config, pending requests, active stays, and daily earnings.
 */
export interface HostDashboardDTO {
  space: HostSpaceDTO;
  pendingRequests: Booking[];
  activeBookings: Booking[];
  todayEarnings: number;
}

/**
 * Single week's aggregated cash earnings and occupancy count within a calendar month.
 * Contains strictly aggregated counters — never driver PII (names, phones, or plates).
 */
export interface HostWeeklyEarningDTO {
  weekNumber: number;
  label: string;
  dateRange: string;
  cashEarned: number;
  occupiedCount: number;
  emptyDays: number;
}

/**
 * Single month's aggregated occupancy and cash earnings record for a Private Space Owner.
 */
export interface HostMonthlyAnalyticsDTO {
  monthKey: string;
  label: string;
  shortLabel: string;
  occupiedCount: number;
  emptyDays: number;
  totalDays: number;
  cashEarned: number;
  weeklyBreakdown: HostWeeklyEarningDTO[];
}

/**
 * Server-scoped analytics payload returned by `GET /api/v1/host/analytics`.
 * Derived strictly from the authenticated owner's JWT session (no client-supplied owner ID)
 * to prevent horizontal privilege escalation / IDOR.
 */
export interface HostAnalyticsDTO {
  months: HostMonthlyAnalyticsDTO[];
  generatedAt: string;
}

/**
 * Payload for saving homeowner space settings (`PUT /host/space`).
 * Omits server-owned `id` and `updatedAt` so the client cannot forge or overwrite them.
 */
export type SaveHostSpaceInput = Omit<HostSpaceDTO, 'id' | 'updatedAt'>;

/**
 * Payload for commercial lot setup (`PUT /lots/:id/setup`).
 * Omits server-owned `id`/`updatedAt` and live `carOccupiedBays`/`bikeOccupiedBays` counters
 * so editing pricing or rules cannot accidentally overwrite live gate/booking occupancy.
 */
export type UpdateLotSetupInput = Omit<
  CommercialLotDTO,
  'id' | 'carOccupiedBays' | 'bikeOccupiedBays' | 'updatedAt'
>;

/**
 * Partial payload for quick bay/capacity adjustments (`PATCH /lots/:id/quota`)
 * without resending the full lot configuration.
 */
export interface UpdateLotQuotaInput {
  carTotalBays?: number;
  carOccupiedBays?: number;
  bikeTotalBays?: number;
  bikeOccupiedBays?: number;
}

/**
 * Payload for gate entry/exit scans (`POST /lots/:id/gate-entry` and `/gate-exit`),
 * supporting either a booked reservation (`bookingId`) or walk-in (`plate` + `vehicleType`).
 */
export interface GateScanInput {
  bookingId?: string;
  plate?: string;
  vehicleType?: VehicleType;
}

/**
 * Backend response after a gate scan: updated lot bay counts, optional matched booking, and timestamp.
 */
export interface GateScanResponse {
  lot: CommercialLotDTO;
  booking?: Booking;
  recordedAt: string;
}

/**
 * Filter and cursor-pagination query parameters for `GET /logs`.
 */
export interface LogQueryParams {
  role?: Role;
  state?: RecordState;
  vehicleType?: VehicleType;
  search?: string;
  from?: string;
  to?: string;
  cursor?: string;
  limit?: number;
}

/**
 * Signed CSV export response from `GET /logs/export`.
 */
export interface LogExportResponse {
  downloadUrl: string;
  expiresAt: string;
}

/**
 * Filter and cursor-pagination query parameters for `GET /bookings`.
 */
export interface BookingQueryParams {
  status?: BookingStatus;
  cursor?: string;
  limit?: number;
}

/**
 * Payload for creating a new parking booking (`POST /bookings`).
 * Omits server-assigned `id`, `status`, timers, and timestamps.
 */
export interface CreateBookingInput {
  spotId: string;
  vehicleId: string;
  durationMinutes: number;
  startsAt?: string;
}

/**
 * Optional reason payload when a homeowner declines a pending request (`POST /bookings/:id/decline`).
 */
export interface DeclineBookingInput {
  reason?: string;
}

/**
 * Optional reason payload when a driver cancels a booking (`POST /bookings/:id/cancel`).
 */
export interface CancelBookingInput {
  reason?: string;
}

/**
 * Payload for checking in at a spot (`POST /bookings/:id/check-in`) via 6-digit OTP or signed QR token.
 */
export interface CheckInBookingInput {
  pin?: string;
  qrToken?: string;
}

/**
 * Short-lived check-in verification challenge generated only when the owner clicks "Verify Booking"
 * upon the driver's arrival (`POST /bookings/:id/check-in-code`).
 * Backed by Redis TTL (5 minutes) on the server so codes expire automatically.
 */
export interface CheckInChallengeDTO {
  bookingId: string;
  otp: string;
  qrToken: string;
  nonce: string;
  createdAt: string;
  expiresAt: string;
  ttlSeconds: number;
}

/**
 * Payload for extending an active parking stay (`POST /bookings/:id/extend`).
 */
export interface ExtendBookingInput {
  additionalMinutes: number;
}

/**
 * Server-authoritative cash settlement summary returned on check-out (`POST /bookings/:id/check-out`).
 */
export interface CheckOutBookingResponse {
  booking: Booking;
  finalCashAmount: number;
  overstayAmount: number;
  settledAt: string;
}

/**
 * Summary of an active Home Parking chat thread (`GET /chat/threads`).
 * Commercial Lots do not participate in in-app chat.
 */
export interface ChatThreadDTO {
  id: string;
  bookingId: string;
  participantName: string;
  spotName: string;
  lastMessage?: string;
  updatedAt: string;
  unreadCount: number;
}

/**
 * Cursor-pagination parameters for fetching messages in a chat thread.
 */
export interface ChatMessagesQueryParams {
  cursor?: string;
  limit?: number;
}

/**
 * Payload for sending a chat message (`POST /chat/threads/:id/messages`).
 * Omits server-owned `id`, `sender`, and `time`.
 */
export interface SendChatMessageInput {
  text: string;
}

/**
 * Payload for filing a 24-hour post-session dispute (`POST /disputes`).
 */
export interface CreateDisputeInput {
  bookingId: string;
  reason: string;
  details: string;
  evidenceUrls?: readonly string[];
}

/**
 * Dispute record returned after filing a report (`POST /disputes`).
 */
export interface DisputeDTO {
  id: string;
  bookingId: string;
  reason: string;
  details: string;
  status: 'open' | 'under_review' | 'resolved';
  createdAt: string;
}

export type ParkingLogResponse = PaginatedResponse<ParkingRecord>;
export type ChatMessagesResponse = PaginatedResponse<ChatMessage>;

/** Supported direct-to-storage upload categories for pre-signed URLs. */
export type UploadPurpose =
  | 'host_space_photo'
  | 'gov_id'
  | 'dispute_evidence'
  | 'profile_avatar';

/** Request payload for `POST /uploads/presign` to obtain a short-lived storage upload URL. */
export interface PresignUploadInput {
  fileName: string;
  contentType: string;
  purpose: UploadPurpose;
}

/** Response from `POST /uploads/presign` containing the signed PUT URL and final public URL. */
export interface PresignUploadResponse {
  uploadUrl: string;
  publicUrl: string;
  expiresAt: string;
}

/**
 * Payload for submitting post-signup Government ID verification (`POST /users/me/verifications`).
 * Contains pre-signed storage URLs only — raw Gov ID images are never sent as base64 or cached on disk.
 */
export interface SubmitGovIdInput {
  docType: GovIdDocType;
  frontPhotoUrl: string;
  backPhotoUrl: string;
  selfiePhotoUrl: string;
}

/** Response returned after submitting a Government ID verification request. */
export interface SubmitGovIdResponse {
  status: VerificationStatus;
  submittedAt: string;
}