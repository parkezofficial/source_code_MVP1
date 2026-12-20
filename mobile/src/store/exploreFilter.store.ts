import { create } from 'zustand';

import { FILTER_DEFAULTS } from '@/constants/ConstantsDomain';
import type { ParkingType, PricingDuration, SpotFilters, VehicleType } from '@/types/TypesDomain';

export interface ExploreFilterState extends SpotFilters {
  durationFilter: PricingDuration;
  searchQuery: string;
  setVehicleType: (vehicleType: VehicleType) => void;
  setArea: (area: string) => void;
  setParkingType: (parkingType: typeof FILTER_DEFAULTS.PARKING_TYPE | ParkingType) => void;
  toggleAmenity: (amenity: string) => void;
  setAmenities: (amenities: readonly string[]) => void;
  setEmptyNow: (emptyNow: boolean) => void;
  setRadiusKm: (radiusKm: number | undefined) => void;
  setDurationFilter: (duration: PricingDuration) => void;
  setSearchQuery: (query: string) => void;
  resetFilters: () => void;
}

const INITIAL_FILTER_VALUES: Pick<
  ExploreFilterState,
  'vehicleType' | 'area' | 'parkingType' | 'amenities' | 'emptyNow' | 'radiusKm' | 'durationFilter' | 'searchQuery'
> = {
  vehicleType: FILTER_DEFAULTS.VEHICLE_TYPE,
  area: FILTER_DEFAULTS.AREA_ALL,
  parkingType: FILTER_DEFAULTS.PARKING_TYPE,
  amenities: [],
  emptyNow: FILTER_DEFAULTS.EMPTY_NOW,
  radiusKm: FILTER_DEFAULTS.RADIUS_KM,
  durationFilter: FILTER_DEFAULTS.DURATION,
  searchQuery: FILTER_DEFAULTS.SEARCH_QUERY,
};

export const useExploreFilterStore = create<ExploreFilterState>()((set) => ({
  ...INITIAL_FILTER_VALUES,

  setVehicleType: (vehicleType) => set({ vehicleType }),
  setArea: (area) => set({ area }),
  setParkingType: (parkingType) => set({ parkingType }),
  toggleAmenity: (amenity) =>
    set((state) => {
      const exists = state.amenities.includes(amenity);
      return {
        amenities: exists
          ? state.amenities.filter((item) => item !== amenity)
          : [...state.amenities, amenity],
      };
    }),
  setAmenities: (amenities) => set({ amenities }),
  setEmptyNow: (emptyNow) => set({ emptyNow }),
  setRadiusKm: (radiusKm) => set({ radiusKm }),
  setDurationFilter: (durationFilter) => set({ durationFilter }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  resetFilters: () => set({ ...INITIAL_FILTER_VALUES }),
}));
