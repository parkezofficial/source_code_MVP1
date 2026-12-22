import {
  CONST_SETTLEMENT_CASH,
  FILTER_DEFAULTS,
  PARKING_TYPES,
  PRICING_DURATIONS,
  SPOT_AVAILABILITY,
  SPOT_IMAGE_KEYS,
  VEHICLE_TYPES,
} from '@/constants/ConstantsDomain';
import { AMENITY_KEYS, ROLE_TABS, SETTLEMENT_METHODS } from '@/constants/ConstantsAppConfig';
import type { ParkingSpot, Vehicle } from '@/types/TypesDomain';
import { formatClock, formatDuration, formatMoney, formatShortTime, telHref } from '@/utils/formatters';
import { calculateCashTotal, getSpotRate } from '@/utils/pricing';
import { filterSpots } from '@/utils/spotFilters';
import { checkVehicleFit } from '@/utils/vehicleFit';

const SAMPLE_VEHICLES: readonly Vehicle[] = [
  {
    id: 'bmw-330i',
    name: 'BMW 330i',
    type: VEHICLE_TYPES.CAR,
    category: 'Sedan',
    plate: 'KA-01-MJ-4421',
    color: 'Mineral Grey',
    lengthM: 4.71,
    widthM: 1.83,
    heightM: 1.44,
    primary: true,
  },
  {
    id: 'tesla-model-y',
    name: 'Tesla Model Y',
    type: VEHICLE_TYPES.CAR,
    category: 'Compact SUV',
    plate: 'KA-05-NB-8812',
    color: 'Pearl White',
    lengthM: 4.75,
    widthM: 1.92,
    heightM: 1.62,
    primary: false,
  },
  {
    id: 'ducati-scrambler',
    name: 'Ducati Scrambler',
    type: VEHICLE_TYPES.BIKE,
    category: 'Standard',
    plate: 'KA-03-EX-9009',
    color: 'Deep Black',
    lengthM: 2.1,
    widthM: 0.84,
    heightM: 1.15,
    primary: false,
  },
];

const SAMPLE_SPOTS: readonly ParkingSpot[] = [
  {
    id: 'greenwood-driveway',
    name: 'Greenwood Villa Covered Driveway',
    type: PARKING_TYPES.HOME,
    area: 'Koramangala 4th Block',
    address: 'Greenwood Villa, 4th Block',
    distanceKm: 0.35,
    rating: 4.97,
    reviews: 48,
    phone: '+91 98450 12345',
    host: 'Rajesh K.',
    verified: true,
    availability: SPOT_AVAILABILITY.EMPTY,
    carHourlyRate: 40,
    bikeHourlyRate: 20,
    carDailyRate: 250,
    carMonthlyRate: 4500,
    maxLengthM: 5.2,
    maxWidthM: 2.4,
    maxHeightM: 2.2,
    imageKey: SPOT_IMAGE_KEYS.HOME,
    amenities: [
      AMENITY_KEYS.COVERED_ROOF,
      AMENITY_KEYS.CCTV,
      AMENITY_KEYS.EV_FAST_CHARGING,
      'Gated Entry',
    ],
    rules: ['Reverse parking required', 'Please close outer gate upon parking'],
  },
  {
    id: 'oakview-driveway',
    name: 'Oakview Private Driveway',
    type: PARKING_TYPES.HOME,
    area: 'HSR Layout',
    address: 'Sector 2, HSR Layout',
    distanceKm: 1.8,
    rating: 4.86,
    reviews: 31,
    phone: '+91 98450 21376',
    host: 'Ananya S.',
    verified: true,
    availability: SPOT_AVAILABILITY.EMPTY,
    carHourlyRate: 35,
    bikeHourlyRate: 18,
    carDailyRate: 220,
    carMonthlyRate: 3900,
    maxLengthM: 4.5,
    maxWidthM: 2,
    maxHeightM: 1.9,
    imageKey: SPOT_IMAGE_KEYS.HOME,
    amenities: [AMENITY_KEYS.COVERED_ROOF, 'Lighting', 'CCTV'],
    rules: ['Park within marked bay', 'Keep the entry clear'],
  },
  {
    id: 'indiranagar-metro-deck',
    name: 'Indiranagar Metro Commercial Deck',
    type: PARKING_TYPES.COMMERCIAL,
    area: 'Indiranagar',
    address: '100ft Road, Metro Pillar #124',
    distanceKm: 0.6,
    rating: 4.8,
    reviews: 184,
    phone: '+91 80 2525 9900',
    host: 'Metro Deck Attendant',
    verified: true,
    availability: SPOT_AVAILABILITY.EMPTY,
    carHourlyRate: 30,
    bikeHourlyRate: 15,
    carDailyRate: 200,
    carMonthlyRate: 3500,
    maxLengthM: 5,
    maxWidthM: 2.3,
    maxHeightM: 2.4,
    carTotalBays: 10,
    carOccupiedBays: 7,
    bikeTotalBays: 15,
    bikeOccupiedBays: 12,
    imageKey: SPOT_IMAGE_KEYS.COMMERCIAL,
    amenities: [
      '24/7 Security Guard',
      'CCTV Surveillance',
      AMENITY_KEYS.COVERED_ROOF,
      'Fast EV Charging',
    ],
    rules: ['Maximum height 2.4m', 'Follow marked bay and exit arrows'],
  },
  {
    id: 'mg-road-forum-lot',
    name: 'MG Road Forum Parking Hub',
    type: PARKING_TYPES.COMMERCIAL,
    area: 'MG Road',
    address: 'MG Road, near Trinity Metro',
    distanceKm: 2.4,
    rating: 4.76,
    reviews: 92,
    phone: '+91 80 2210 4455',
    host: 'Forum Lot Attendant',
    verified: true,
    availability: SPOT_AVAILABILITY.EMPTY,
    carHourlyRate: 40,
    bikeHourlyRate: 20,
    carDailyRate: 240,
    carMonthlyRate: 4200,
    maxLengthM: 5.1,
    maxWidthM: 2.35,
    maxHeightM: 2.3,
    carTotalBays: 18,
    carOccupiedBays: 14,
    bikeTotalBays: 28,
    bikeOccupiedBays: 18,
    imageKey: SPOT_IMAGE_KEYS.COMMERCIAL,
    amenities: ['Guard', 'CCTV', AMENITY_KEYS.ACCESS_24_7, 'Lighting'],
    rules: ['Keep the drive aisle clear', 'Follow attendant directions'],
  },
];

describe('PullOver product rules', () => {
  it('keeps exactly four role tabs for driver, homeowner, and commercial and excludes commercial chat', () => {
    expect(ROLE_TABS.driver.map((tab) => tab.label)).toEqual([
      'Explore',
      'My Bookings',
      'My Vehicles',
      'Chat & Profile',
    ]);
    expect(ROLE_TABS.homeowner.map((tab) => tab.label)).toEqual([
      'Dashboard',
      'My Space & Pricing',
      'Parking Log',
      'Chat & Profile',
    ]);
    expect(ROLE_TABS.commercial.map((tab) => tab.label)).toEqual([
      'Lot Dashboard',
      'Lot Setup & Quota',
      'Parking Log',
      'Profile & Settings',
    ]);
    expect(ROLE_TABS.commercial.some((tab) => tab.id === 'chat-profile')).toBe(false);
  });

  it('offers cash at the spot only and totals the agreed two-hour rate without fees', () => {
    expect(SETTLEMENT_METHODS).toEqual([CONST_SETTLEMENT_CASH]);
    expect(calculateCashTotal(40, 120)).toEqual({
      baseAmount: 80,
      overstayAmount: 0,
      totalAmount: 80,
      method: CONST_SETTLEMENT_CASH,
    });
  });

  it('adds the shown one-rupee-per-minute overstay to the cash total', () => {
    expect(calculateCashTotal(40, 120, 20).totalAmount).toBe(100);
  });

  it('blocks the Tesla from the short HSR bay while allowing the BMW in the Greenwood bay', () => {
    const tesla = SAMPLE_VEHICLES.find((vehicle) => vehicle.id === 'tesla-model-y');
    const bmw = SAMPLE_VEHICLES.find((vehicle) => vehicle.id === 'bmw-330i');
    const shortBay = SAMPLE_SPOTS.find((spot) => spot.id === 'oakview-driveway');
    const greenwood = SAMPLE_SPOTS.find((spot) => spot.id === 'greenwood-driveway');

    expect(tesla && shortBay ? checkVehicleFit(tesla, shortBay).fits : true).toBe(false);
    expect(bmw && greenwood ? checkVehicleFit(bmw, greenwood).fits : false).toBe(true);
  });

  it('keeps spots beyond the selected 2 km radius out of results', () => {
    const nearbySpots = filterSpots(SAMPLE_SPOTS, {
      vehicleType: VEHICLE_TYPES.CAR,
      area: FILTER_DEFAULTS.AREA_ALL,
      parkingType: PARKING_TYPES.ALL,
      amenities: [],
      emptyNow: false,
      radiusKm: 2,
    });

    expect(nearbySpots.map((spot) => spot.id)).toEqual([
      'greenwood-driveway',
      'oakview-driveway',
      'indiranagar-metro-deck',
    ]);
  });

  it('matches the same EV amenity across homeowner and commercial listing labels', () => {
    const evSpots = filterSpots(SAMPLE_SPOTS, {
      vehicleType: VEHICLE_TYPES.CAR,
      area: FILTER_DEFAULTS.AREA_ALL,
      parkingType: PARKING_TYPES.ALL,
      amenities: [AMENITY_KEYS.EV_FAST_CHARGING],
      emptyNow: false,
    });

    expect(evSpots.map((spot) => spot.id)).toEqual([
      'greenwood-driveway',
      'indiranagar-metro-deck',
    ]);
  });

  it('resolves explicit and derived spot rates for car and bike', () => {
    const spot = SAMPLE_SPOTS[0];
    expect(getSpotRate(spot, VEHICLE_TYPES.CAR, PRICING_DURATIONS.HOUR)).toBe(40);
    expect(getSpotRate(spot, VEHICLE_TYPES.BIKE, PRICING_DURATIONS.HOUR)).toBe(20);
    expect(getSpotRate(spot, VEHICLE_TYPES.CAR, PRICING_DURATIONS.DAY)).toBe(250);
    expect(getSpotRate(spot, VEHICLE_TYPES.BIKE, PRICING_DURATIONS.DAY)).toBe(100);
    expect(getSpotRate(spot, VEHICLE_TYPES.CAR, PRICING_DURATIONS.MONTH)).toBe(4500);
    expect(getSpotRate(spot, VEHICLE_TYPES.BIKE, PRICING_DURATIONS.MONTH)).toBe(1575);
    expect(getSpotRate(spot, VEHICLE_TYPES.CAR, PRICING_DURATIONS.YEAR)).toBe(54000);
  });

  it('formats money, clocks, durations, and tel links', () => {
    expect(formatMoney(1500)).toBe('₹1,500');
    expect(formatClock(3665)).toBe('01:01:05');
    expect(formatShortTime(125)).toBe('02:05');
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(120)).toBe('2 hrs');
    expect(formatDuration(90)).toBe('1 hr 30 min');
    expect(telHref('+91 98450 12345')).toBe('tel:+919845012345');
  });
});
