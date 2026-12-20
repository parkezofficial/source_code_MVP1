import type {
  ParkingType,
  Role,
  SpotAvailability,
  SpotImageKey,
  VehicleType,
  Vehicle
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