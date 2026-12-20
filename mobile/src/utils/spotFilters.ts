import { ROLE_TABS } from '@/constants/parkez';
import type { ParkingSpot, Role, RoleTab, SpotFilters } from '@/types/domain';

export const AMENITY_ALIASES: Record<string, readonly string[]> = {
  'CCTV 24/7': ['CCTV 24/7', 'CCTV Surveillance', 'CCTV'],
  'EV Fast Charging': ['EV Fast Charging', 'Fast EV Charging', 'EV Charging'],
  'Security Guard': ['Security Guard', '24/7 Security Guard', 'Guard'],
  '24/7 Access': ['24/7 Access', 'Gated Entry'],
};

function hasAvailableQuota(spot: ParkingSpot, vehicleType: SpotFilters['vehicleType']): boolean {
  if (spot.type === 'home') return true;
  return vehicleType === 'car'
    ? (spot.carTotalBays ?? 0) > (spot.carOccupiedBays ?? 0)
    : (spot.bikeTotalBays ?? 0) > (spot.bikeOccupiedBays ?? 0);
}

export function filterSpots(spots: readonly ParkingSpot[], filters: SpotFilters): ParkingSpot[] {
  return spots.filter((spot) => {
    const hasVehicleQuota = hasAvailableQuota(spot, filters.vehicleType);
    const matchesArea = filters.area === 'All areas' || spot.area.includes(filters.area);
    const matchesType = filters.parkingType === 'all' || spot.type === filters.parkingType;
    const matchesEmpty =
      !filters.emptyNow ||
      (spot.type === 'home' ? spot.availability === 'empty' : hasVehicleQuota);
    const matchesAmenities = filters.amenities.every((amenity) =>
      (AMENITY_ALIASES[amenity] ?? [amenity]).some((alias) => spot.amenities.includes(alias)),
    );
    const matchesRadius = filters.radiusKm === undefined || spot.distanceKm <= filters.radiusKm;
    return (
      hasVehicleQuota &&
      matchesArea &&
      matchesType &&
      matchesEmpty &&
      matchesAmenities &&
      matchesRadius
    );
  });
}

export function getRoleTabs(role: Role): readonly RoleTab[] {
  return ROLE_TABS[role];
}
