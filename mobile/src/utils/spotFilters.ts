import {
  FILTER_DEFAULTS,
  PARKING_TYPES,
  SPOT_AVAILABILITY,
  VEHICLE_TYPES,
} from '@/constants/ConstantsDomain';
import { AMENITY_KEYS, ROLE_TABS } from '@/constants/ConstantsAppConfig';
import type { ParkingSpot, Role, RoleTab, SpotFilters } from '@/types/TypesDomain';

/** Maps canonical amenity keys to normalized display labels across spots and lots. */
export const AMENITY_ALIASES: Record<string, readonly string[]> = {
  [AMENITY_KEYS.CCTV]: [AMENITY_KEYS.CCTV, 'CCTV Surveillance', 'CCTV'],
  [AMENITY_KEYS.EV_FAST_CHARGING]: [
    AMENITY_KEYS.EV_FAST_CHARGING,
    'Fast EV Charging',
    'EV Charging',
  ],
  [AMENITY_KEYS.SECURITY_GUARD]: [AMENITY_KEYS.SECURITY_GUARD, '24/7 Security Guard', 'Guard'],
  [AMENITY_KEYS.ACCESS_24_7]: [AMENITY_KEYS.ACCESS_24_7, 'Gated Entry'],
};

function hasAvailableQuota(spot: ParkingSpot, vehicleType: SpotFilters['vehicleType']): boolean {
  if (spot.type === PARKING_TYPES.HOME) return true;
  return vehicleType === VEHICLE_TYPES.CAR
    ? (spot.carTotalBays ?? 0) > (spot.carOccupiedBays ?? 0)
    : (spot.bikeTotalBays ?? 0) > (spot.bikeOccupiedBays ?? 0);
}

/**
 * Filters parking spots by vehicle quota, area, type, live availability, amenities, and radius.
 * Generic over `T extends ParkingSpot` so callers passing enriched subtypes (e.g. `ExploreSpotItem`)
 * keep their extra fields without unsafe type assertions.
 */
export function filterSpots<T extends ParkingSpot>(
  spots: readonly T[],
  filters: SpotFilters,
): T[] {
  return spots.filter((spot) => {
    const hasVehicleQuota = hasAvailableQuota(spot, filters.vehicleType);
    const matchesArea =
      filters.area === FILTER_DEFAULTS.AREA_ALL || spot.area.includes(filters.area);
    const matchesType =
      filters.parkingType === PARKING_TYPES.ALL || spot.type === filters.parkingType;
    const matchesEmpty =
      !filters.emptyNow ||
      (spot.type === PARKING_TYPES.HOME
        ? spot.availability === SPOT_AVAILABILITY.EMPTY
        : hasVehicleQuota);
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

/** Returns the 4-tab navigation schema configured for the given user role. */
export function getRoleTabs(role: Role): readonly RoleTab[] {
  return ROLE_TABS[role];
}
