import type { ParkingSpot, Vehicle, VehicleFit } from '@/types/domain';

export function checkVehicleFit(vehicle: Vehicle, spot: ParkingSpot): VehicleFit {
  if (vehicle.type === 'bike') {
    return { fits: true, reason: 'Fits this bike bay' };
  }
  if (vehicle.lengthM > spot.maxLengthM) {
    return { fits: false, reason: `Vehicle length exceeds ${spot.maxLengthM.toFixed(1)}m bay` };
  }
  if (vehicle.widthM > spot.maxWidthM) {
    return { fits: false, reason: `Vehicle width exceeds ${spot.maxWidthM.toFixed(1)}m bay` };
  }
  if (vehicle.heightM > spot.maxHeightM) {
    return { fits: false, reason: `Vehicle height exceeds ${spot.maxHeightM.toFixed(1)}m clearance` };
  }
  return { fits: true, reason: `Fits ${vehicle.name}` };
}
