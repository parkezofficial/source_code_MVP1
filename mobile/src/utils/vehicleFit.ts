import { VEHICLE_TYPES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import type { ParkingSpot, Vehicle, VehicleFit } from '@/types/TypesDomain';

/** Checks whether a vehicle fits a spot's length, width, and height clearance limits. */
export function checkVehicleFit(vehicle: Vehicle, spot: ParkingSpot): VehicleFit {
  if (vehicle.type === VEHICLE_TYPES.BIKE) {
    return { fits: true, reason: MESSAGES.vehicleFit.FITS_BIKE_BAY };
  }
  if (vehicle.lengthM > spot.maxLengthM) {
    return { fits: false, reason: MESSAGES.vehicleFit.LENGTH_EXCEEDED(spot.maxLengthM) };
  }
  if (vehicle.widthM > spot.maxWidthM) {
    return { fits: false, reason: MESSAGES.vehicleFit.WIDTH_EXCEEDED(spot.maxWidthM) };
  }
  if (vehicle.heightM > spot.maxHeightM) {
    return { fits: false, reason: MESSAGES.vehicleFit.HEIGHT_EXCEEDED(spot.maxHeightM) };
  }
  return { fits: true, reason: MESSAGES.vehicleFit.FITS_VEHICLE(vehicle.name) };
}
