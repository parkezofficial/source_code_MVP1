import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { NOTICE_TONES, VEHICLE_TYPES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import {
    VEHICLE_DEFAULT_DIMENSIONS,
    vehicleFormSchema,
    type VehicleFormValues,
} from '@/constants/ConstantsValidation';
import { AppApiError } from '@/middlewares/error.interceptor';
import { vehiclesService } from '@/services/vehicles.service';
import { useUiStore } from '@/store/ui.store';
import type { CreateVehicleInput, UpdateVehicleInput } from '@/types/TypesApi';
import type { Vehicle, VehicleType } from '@/types/TypesDomain';

export { vehicleFormSchema, type VehicleFormValues };

/** Shared TanStack Query cache key for the signed-in driver's vehicles list. */
export const VEHICLES_QUERY_KEY = ['vehicles'] as const;

/** Returns sensible default form values for a Car or Bike, or pre-fills an existing vehicle. */
export function buildVehicleFormDefaults(
    existing?: Vehicle,
    fallbackType: VehicleType = VEHICLE_TYPES.CAR,
): VehicleFormValues {
    if (existing) {
        return {
            type: existing.type,
            name: existing.name,
            plate: existing.plate,
            category: existing.category,
            color: existing.color,
            lengthM: String(existing.lengthM),
            widthM: String(existing.widthM),
            heightM: String(existing.heightM),
        };
    }

    const isBike = fallbackType === VEHICLE_TYPES.BIKE;
    const defaultDims = VEHICLE_DEFAULT_DIMENSIONS[fallbackType];
    return {
        type: fallbackType,
        name: '',
        plate: '',
        category: isBike
            ? MESSAGES.vehicles.DEFAULT_CATEGORY_BIKE
            : MESSAGES.vehicles.DEFAULT_CATEGORY_CAR,
        color: '',
        lengthM: defaultDims.lengthM,
        widthM: defaultDims.widthM,
        heightM: defaultDims.heightM,
    };
}

/** Converts validated form values into a normalized `CreateVehicleInput` API payload. */
export function toVehiclePayload(
    values: VehicleFormValues,
    primary: boolean,
): CreateVehicleInput {
    const isBike = values.type === VEHICLE_TYPES.BIKE;
    return {
        type: values.type,
        name: values.name.trim(),
        plate: values.plate.trim().toUpperCase(),
        category:
            values.category.trim() ||
            (isBike ? MESSAGES.vehicles.DEFAULT_CATEGORY_BIKE : MESSAGES.vehicles.DEFAULT_CATEGORY_CAR),
        color: values.color.trim() || MESSAGES.vehicles.DEFAULT_COLOR,
        lengthM: Number(values.lengthM.trim()),
        widthM: Number(values.widthM.trim()),
        heightM: Number(values.heightM.trim()),
        primary,
    };
}

function getErrorMessage(error: unknown): string {
    if (error instanceof AppApiError) {
        return error.userMessage;
    }
    return MESSAGES.network.GENERIC_ERROR;
}

/** Fetches the driver's vehicles list via `vehiclesService`. */
export function useVehiclesQuery() {
    return useQuery({
        queryKey: VEHICLES_QUERY_KEY,
        queryFn: () => vehiclesService.getVehicles(),
    });
}

/** Creates a new vehicle, invalidates the vehicles cache, and shows a confirmation notice. */
export function useCreateVehicleMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (input: CreateVehicleInput) => vehiclesService.createVehicle(input),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: VEHICLES_QUERY_KEY });
            useUiStore.getState().showNotice(MESSAGES.vehicles.SAVED_NOTICE, NOTICE_TONES.SUCCESS);
        },
        onError: (error) => {
            useUiStore.getState().showNotice(getErrorMessage(error), NOTICE_TONES.ERROR);
        },
    });
}

/** Updates an existing vehicle by ID, invalidates the cache, and shows a confirmation notice. */
export function useUpdateVehicleMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ vehicleId, input }: { vehicleId: string; input: UpdateVehicleInput }) =>
            vehiclesService.updateVehicle(vehicleId, input),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: VEHICLES_QUERY_KEY });
            useUiStore.getState().showNotice(MESSAGES.vehicles.UPDATED_NOTICE, NOTICE_TONES.SUCCESS);
        },
        onError: (error) => {
            useUiStore.getState().showNotice(getErrorMessage(error), NOTICE_TONES.ERROR);
        },
    });
}

/** Deletes a vehicle by ID, invalidates the cache, and clears selection if needed. */
export function useDeleteVehicleMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (vehicleId: string) => vehiclesService.deleteVehicle(vehicleId),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: VEHICLES_QUERY_KEY });
            useUiStore.getState().showNotice(MESSAGES.vehicles.DELETED_NOTICE, NOTICE_TONES.INFO);
        },
        onError: (error) => {
            useUiStore.getState().showNotice(getErrorMessage(error), NOTICE_TONES.ERROR);
        },
    });
}