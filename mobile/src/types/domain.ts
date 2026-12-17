export type Role = 'driver' | 'homeowner' | 'commercial' | 'admin';

export type VehicleType = 'car' | 'bike';

export type ParkingType = 'home' | 'commercial';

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

export type SettlementMethod = 'Cash at spot';

export type PricingDuration = 'Hour' | 'Day' | 'Month' | 'Year';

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
  availability: 'empty' | 'occupied';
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
  imageKey: 'home' | 'commercial';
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
  parkingType: 'all' | ParkingType;
  amenities: readonly string[];
  emptyNow: boolean;
  radiusKm?: number;
}

export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'active'
  | 'completed'
  | 'cancelled'
  | 'declined'
  | 'expired'
  | 'no-show';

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
}

export interface ParkingRecord {
  id: string;
  person: string;
  vehicle: string;
  plate: string;
  place: string;
  time: string;
  amount: number;
  overstay?: number;
  state: 'completed' | 'parked' | 'cancelled';
  type: VehicleType;
}

export interface ChatMessage {
  id: string;
  sender: 'host' | 'driver';
  text: string;
  time: string;
}

export interface RatingTarget {
  name: string;
  place: string;
  direction: 'host' | 'driver' | 'lot';
  twoWay: boolean;
}
