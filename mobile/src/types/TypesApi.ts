import type { RATING_DIRECTIONS } from '@/constants/ConstantsDomain';

import type {
  ParkingType,
  RatingDirection,
  ReviewSortOption,
  Role,
  SpotAvailability,
  SpotImageKey,
  Vehicle,
  VehicleType,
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

export interface HostPublicProfileDTO {
  id: string;
  name: string;
  verified: boolean;
  rating: number;
  reviewsCount: number;
  joinedAt: string;
  bio?: string;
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