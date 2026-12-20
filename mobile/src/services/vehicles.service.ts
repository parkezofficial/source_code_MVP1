import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import { useRoleStore } from '@/store/role.store';
import type { CreateVehicleInput, UpdateVehicleInput } from '@/types/TypesApi';
import type { Vehicle } from '@/types/TypesDomain';


export const vehiclesService = {
  /**
   * Fetches all vehicles belonging to the signed-in driver.
   */
  getVehicles(): Promise<Vehicle[]> {
    return apiClient.get<Vehicle[]>(ENDPOINTS.VEHICLES.LIST);
  },

  /**
   * Creates a new vehicle on the backend and selects it if primary or none selected.
   */
  async createVehicle(input: CreateVehicleInput): Promise<Vehicle> {
    const created = await apiClient.post<Vehicle>(ENDPOINTS.VEHICLES.LIST, input);
    const { selectedVehicleId, setSelectedVehicleId } = useRoleStore.getState();

    if (created.primary || !selectedVehicleId) {
      setSelectedVehicleId(created.id);
    }

    return created;
  },
  /**
  * Updates an existing vehicle and activates it if marked primary.
  */
  async updateVehicle(
    vehicleId: string,
    input: UpdateVehicleInput,
  ): Promise<Vehicle> {
    const updated = await apiClient.put<Vehicle>(
      ENDPOINTS.VEHICLES.BY_ID(vehicleId),
      input,
    );

    if (updated.primary) {
      useRoleStore.getState().setSelectedVehicleId(updated.id);
    }

    return updated;
  },
  /**
 * Deletes a vehicle and clears selectedVehicleId if it was the active one.
 */
  async deleteVehicle(vehicleId: string): Promise<void> {
    await apiClient.delete<void>(ENDPOINTS.VEHICLES.BY_ID(vehicleId));
    const { selectedVehicleId, setSelectedVehicleId } = useRoleStore.getState();

    if (selectedVehicleId === vehicleId) {
      setSelectedVehicleId(null);
    }
  },
};