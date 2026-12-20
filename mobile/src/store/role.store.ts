import { create } from 'zustand';

import { DEFAULT_ROLE } from '@/constants/ConstantsDomain';
import { appStorage } from '@/services/storage.service';
import type { Role } from '@/types/TypesDomain';

interface RoleState {
  activeRole: Role;
  selectedVehicleId: string | null;
  setRole: (role: Role) => void;
  setSelectedVehicleId: (vehicleId: string | null) => void;
  reset: () => void;
}

export const useRoleStore = create<RoleState>()((set) => ({
  activeRole: appStorage.getActiveRole() ?? DEFAULT_ROLE,
  selectedVehicleId: appStorage.getSelectedVehicleId(),

  setRole: (role) => {
    appStorage.setActiveRole(role);
    set({ activeRole: role });
  },

  setSelectedVehicleId: (vehicleId) => {
    appStorage.setSelectedVehicleId(vehicleId);
    set({ selectedVehicleId: vehicleId });
  },

  reset: () => {
    appStorage.setActiveRole(DEFAULT_ROLE);
    appStorage.setSelectedVehicleId(null);
    set({
      activeRole: DEFAULT_ROLE,
      selectedVehicleId: null,
    });
  },
}));
