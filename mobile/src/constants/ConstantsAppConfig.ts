import { CONST_SETTLEMENT_CASH, ROLES } from '@/constants/ConstantsDomain';
import type { HelpFaqItem, Role, RoleTab } from '@/types/TypesDomain';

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
  [ROLES.HOMEOWNER]: 'Private Space Owner',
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
  ID: 'pro-lot',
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

/** Static Help & Support FAQ entries shipped in-app without touching __mocks__. */
export const HELP_FAQ_ITEMS: readonly HelpFaqItem[] = [
  {
    id: 'faq-1',
    category: 'Payments',
    question: 'How does Cash at Spot settlement work?',
    answer:
      'PullOver locks your agreed hourly/daily rate when you book. At check-out, you pay the exact total directly to the homeowner or lot attendant in cash — zero hidden platform fees.',
  },
  {
    id: 'faq-2',
    category: 'Check-In',
    question: 'What if I have no mobile signal in a basement garage?',
    answer:
      'Your active booking QR code is cached offline on your device so you can always present it at the gate. Timers automatically resync once your signal returns.',
  },
  {
    id: 'faq-3',
    category: 'Cancellations',
    question: 'Is there any fee for cancelling a booking?',
    answer:
      'Cancelling while a homeowner request is still pending or within your free arrival grace window carries ₹0 penalty.',
  },
  {
    id: 'faq-4',
    category: 'Commercial Lots',
    question: 'Why is in-app chat unavailable for Commercial Lots?',
    answer:
      'Commercial lots operate with Instant Booking, gate QR scanning, and direct phone support. In-app chat is reserved exclusively for Home Parking hosts and drivers.',
  },
  {
    id: 'faq-5',
    category: 'Disputes',
    question: 'How do I report an issue after a session ends?',
    answer:
      'Open the completed booking from My Bookings within 24 hours of check-out to file a dispute with photos or notes. Our support team reviews every report promptly.',
  },
];
