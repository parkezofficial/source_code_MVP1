import type { Role, RoleTab } from '@/types/domain';

export const ROLE_TABS: Record<Role, readonly RoleTab[]> = {
  driver: [
    { id: 'explore', label: 'Explore', icon: 'map' },
    { id: 'bookings', label: 'My Bookings', icon: 'ticket' },
    { id: 'vehicles', label: 'My Vehicles', icon: 'car' },
    { id: 'chat-profile', label: 'Chat & Profile', icon: 'person' },
  ],
  homeowner: [
    { id: 'dashboard', label: 'Dashboard', icon: 'home' },
    { id: 'space', label: 'My Space & Pricing', icon: 'sliders' },
    { id: 'log', label: 'Parking Log', icon: 'clock' },
    { id: 'chat-profile', label: 'Chat & Profile', icon: 'person' },
  ],
  commercial: [
    { id: 'dashboard', label: 'Lot Dashboard', icon: 'home' },
    { id: 'setup', label: 'Lot Setup & Quota', icon: 'sliders' },
    { id: 'log', label: 'Parking Log', icon: 'clock' },
    { id: 'profile', label: 'Profile & Settings', icon: 'person' },
  ],
  admin: [
    { id: 'dashboard', label: 'Admin Dashboard', icon: 'home' },
    { id: 'log', label: 'Audit Log', icon: 'clock' },
    { id: 'profile', label: 'Profile & Settings', icon: 'person' },
  ],
};

export const ROLE_NAMES: Record<Role, string> = {
  driver: 'Driver / Rider',
  homeowner: 'Homeowner',
  commercial: 'Commercial Lot Owner',
  admin: 'Admin',
};

export const SETTLEMENT_METHODS = ['Cash at spot'] as const;

export const AMENITY_CHOICES = [
  'CCTV 24/7',
  'EV Fast Charging',
  'Covered Roof',
  'Security Guard',
  '24/7 Access',
] as const;

export type AmenityChoice = (typeof AMENITY_CHOICES)[number];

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
