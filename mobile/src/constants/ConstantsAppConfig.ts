import { CONST_SETTLEMENT_CASH, ROLES } from '@/constants/ConstantsDomain';
import type { Role, RoleTab } from '@/types/TypesDomain';

export const SWITCHABLE_ROLES: readonly Exclude<Role, typeof ROLES.ADMIN>[] = [
  ROLES.DRIVER,
  ROLES.HOMEOWNER,
  ROLES.COMMERCIAL,
] as const;

export const ROLE_TABS: Record<Role, readonly RoleTab[]> = {
  [ROLES.DRIVER]: [
    { id: 'explore', label: 'Explore', icon: 'map' },
    { id: 'bookings', label: 'My Bookings', icon: 'ticket' },
    { id: 'vehicles', label: 'My Vehicles', icon: 'car' },
    { id: 'chat-profile', label: 'Chat & Profile', icon: 'person' },
  ],
  [ROLES.HOMEOWNER]: [
    { id: 'dashboard', label: 'Dashboard', icon: 'home' },
    { id: 'space', label: 'My Space & Pricing', icon: 'sliders' },
    { id: 'log', label: 'Parking Log', icon: 'clock' },
    { id: 'chat-profile', label: 'Chat & Profile', icon: 'person' },
  ],
  [ROLES.COMMERCIAL]: [
    { id: 'dashboard', label: 'Lot Dashboard', icon: 'home' },
    { id: 'setup', label: 'Lot Setup & Quota', icon: 'sliders' },
    { id: 'log', label: 'Parking Log', icon: 'clock' },
    { id: 'profile', label: 'Profile & Settings', icon: 'person' },
  ],
  [ROLES.ADMIN]: [
    { id: 'dashboard', label: 'Admin Dashboard', icon: 'home' },
    { id: 'log', label: 'Audit Log', icon: 'clock' },
    { id: 'profile', label: 'Profile & Settings', icon: 'person' },
  ],
};

export const ROLE_NAMES: Record<Role, string> = {
  [ROLES.DRIVER]: 'Driver / Rider',
  [ROLES.HOMEOWNER]: 'Homeowner',
  [ROLES.COMMERCIAL]: 'Commercial Lot Owner',
  [ROLES.ADMIN]: 'Admin',
};

/**
 * Default Expo Router landing route for each role workspace.
 * Uses distinct route segments per role group to prevent Expo Router URL collisions.
 */
export const ROLE_LANDING_ROUTES: Record<Role, string> = {
  [ROLES.DRIVER]: '/(driver)/explore',
  [ROLES.HOMEOWNER]: '/(homeowner)/home-dashboard',
  [ROLES.COMMERCIAL]: '/(commercial)/lot-dashboard',
  [ROLES.ADMIN]: '/(driver)/explore',
};

export const SETTLEMENT_METHODS = [CONST_SETTLEMENT_CASH] as const;

export const AMENITY_CHOICES = [
  'CCTV 24/7',
  'EV Fast Charging',
  'Covered Roof',
  'Security Guard',
  '24/7 Access',
] as const;

export type AmenityChoice = (typeof AMENITY_CHOICES)[number];

export const AMENITY_KEYS = {
  CCTV: AMENITY_CHOICES[0],
  EV_FAST_CHARGING: AMENITY_CHOICES[1],
  COVERED_ROOF: AMENITY_CHOICES[2],
  SECURITY_GUARD: AMENITY_CHOICES[3],
  ACCESS_24_7: AMENITY_CHOICES[4],
} as const;

export const ISSUE_REASONS = [
  'Host demanded extra money beyond locked cash rate',
  'Spot was occupied/inaccessible',
  'Host did not show up',
  'Vehicle damage dispute',
  'Unsafe conditions',
] as const;

export type IssueReason = (typeof ISSUE_REASONS)[number];

/** 24-hour post-session dispute window in seconds */
export const ISSUE_WINDOW_SECONDS = 24 * 60 * 60;

export const ONBOARDING_TERMS = [
  {
    number: '01',
    title: 'Cash-Only Settlement',
    copy: 'All payments are settled 100% in cash upon arrival. No card transactions, wallets, or platform fees.',
  },
  {
    number: '02',
    title: 'No Extra-Money Demands',
    copy: 'Hosts may never demand more than the Locked Agreed Cash Price shown at booking.',
  },
  {
    number: '03',
    title: 'Vehicle & Bay Liability',
    copy: 'Drivers are responsible for parking within marked boundaries and adhering to height clearance limits.',
  },
  {
    number: '04',
    title: 'Cancellation Grace Window',
    copy: 'Free cancellation is guaranteed up to 30 minutes before booking start time.',
  },
] as const;

export const COMMERCIAL_PRO_PLAN = {
  NAME: 'Pro Lot',
  BAY_CAP_TEXT: 'Up to 50 dedicated PullOver bays',
  MONTHLY_PRICE_TEXT: '₹1,999',
  PERIOD_TEXT: '/ month',
  FEATURES: [
    'PIN & QR Gate Verification',
    'Real-Time Empty/Occupied Status',
    'Dedicated PullOver quota',
  ] as const,
} as const;
