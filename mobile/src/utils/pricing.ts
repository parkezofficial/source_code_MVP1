import { CONST_SETTLEMENT_CASH, PRICING_DURATIONS, VEHICLE_TYPES } from '@/constants/ConstantsDomain';
import type { CashTotal, ParkingSpot, PricingDuration, VehicleType } from '@/types/TypesDomain';

/**
 * Computes a pre-booking cash estimate or live UI overstay preview.
 * The backend owns the final immutable settlement ledger on check-out.
 */
export function calculateCashTotal(
  hourlyRate: number,
  durationMinutes: number,
  overstayMinutes = 0,
): CashTotal {
  const baseAmount = Math.round((hourlyRate * durationMinutes) / 60);
  const overstayAmount = Math.max(0, Math.round(overstayMinutes));
  return {
    baseAmount,
    overstayAmount,
    totalAmount: baseAmount + overstayAmount,
    method: CONST_SETTLEMENT_CASH,
  };
}

/**
 * Resolves the display rate for a spot, vehicle type, and duration tier.
 * Uses explicit spot rates when configured and falls back to MVP multipliers.
 */
export function getSpotRate(
  spot: ParkingSpot,
  vehicleType: VehicleType,
  duration: PricingDuration = PRICING_DURATIONS.HOUR,
): number {
  const isCar = vehicleType === VEHICLE_TYPES.CAR;
  const hourly = isCar ? spot.carHourlyRate : spot.bikeHourlyRate;
  const carDaily = spot.carDailyRate ?? hourly * 6;
  const carMonthly = spot.carMonthlyRate ?? carDaily * 18;

  if (duration === PRICING_DURATIONS.DAY) {
    return isCar ? carDaily : (spot.bikeDailyRate ?? Math.round(carDaily * 0.4));
  }

  if (duration === PRICING_DURATIONS.MONTH) {
    return isCar ? carMonthly : (spot.bikeMonthlyRate ?? Math.round(carMonthly * 0.35));
  }

  if (duration === PRICING_DURATIONS.YEAR) {
    const monthly = isCar ? carMonthly : (spot.bikeMonthlyRate ?? Math.round(carMonthly * 0.35));
    return isCar ? (spot.carYearlyRate ?? monthly * 12) : (spot.bikeYearlyRate ?? monthly * 12);
  }

  return hourly;
}
