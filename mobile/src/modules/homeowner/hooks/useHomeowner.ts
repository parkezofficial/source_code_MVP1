import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  CONST_VEHICLE_ALL,
  NOTICE_TONES,
  RECORD_STATES,
  ROLES,
  SPOT_AVAILABILITY,
  VEHICLE_TYPES,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import type { HomeSpaceFormValues } from '@/constants/ConstantsValidation';
import { AppApiError } from '@/middlewares/error.interceptor';
import { bookingsService } from '@/services/bookings.service';
import { checkInService } from '@/services/checkin.service';
import { hostService } from '@/services/host.service';
import { logsService } from '@/services/logs.service';
import { useUiStore } from '@/store/ui.store';
import type {
  DeclineBookingInput,
  HostDashboardDTO,
  HostSpaceDTO,
  LogQueryParams,
  SaveHostSpaceInput,
} from '@/types/TypesApi';
import type { ParkingRecord, SpotAvailability, VehicleType } from '@/types/TypesDomain';

/** Shared TanStack Query keys for the Private Space Owner (Homeowner) workspace. */
export const HOMEOWNER_QUERY_KEYS = {
  DASHBOARD: ['host', 'dashboard'] as const,
  LOGS: (vehicleFilter: VehicleLogFilter) => ['host', 'logs', vehicleFilter] as const,
};

/** Filter option for the Private Space Owner's Parking Log screen. */
export type VehicleLogFilter = typeof CONST_VEHICLE_ALL | VehicleType;

/** Monthly cash and vehicle count summary derived from homeowner parking records. */
export interface MonthlyCashSummary {
  totalCash: number;
  totalVehicles: number;
  carCount: number;
  bikeCount: number;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof AppApiError) {
    return error.userMessage;
  }
  return MESSAGES.network.GENERIC_ERROR;
}

/**
 * Computes the monthly cash total and vehicle counts from parking log records.
 * Excludes cancelled entries so the ledger reflects actual cash collected or in-progress stays.
 */
export function computeMonthlyCashSummary(records: readonly ParkingRecord[]): MonthlyCashSummary {
  return records.reduce<MonthlyCashSummary>(
    (acc, record) => {
      if (record.state === RECORD_STATES.CANCELLED) {
        return acc;
      }
      acc.totalCash += record.amount + (record.overstay ?? 0);
      acc.totalVehicles += 1;
      if (record.type === VEHICLE_TYPES.CAR) {
        acc.carCount += 1;
      } else {
        acc.bikeCount += 1;
      }
      return acc;
    },
    { totalCash: 0, totalVehicles: 0, carCount: 0, bikeCount: 0 },
  );
}

/** Maps a `HostSpaceDTO` into string-bound form defaults for `HomeSpaceScreen`. */
export function buildHostSpaceFormDefaults(space?: HostSpaceDTO): HomeSpaceFormValues {
  if (!space) {
    return {
      name: '',
      area: '',
      address: '',
      supportedVehicleTypes: [VEHICLE_TYPES.CAR, VEHICLE_TYPES.BIKE],
      maxLengthM: '5.0',
      maxWidthM: '2.3',
      maxHeightM: '2.1',
      carHourlyRate: '40',
      bikeHourlyRate: '20',
      carDailyRate: '',
      bikeDailyRate: '',
      carMonthlyRate: '',
      bikeMonthlyRate: '',
      amenities: [],
      rules: [],
      photoUrls: [],
    };
  }

  return {
    name: space.name,
    area: space.area,
    address: space.address,
    supportedVehicleTypes: [...space.supportedVehicleTypes],
    maxLengthM: String(space.maxLengthM),
    maxWidthM: String(space.maxWidthM),
    maxHeightM: String(space.maxHeightM),
    carHourlyRate: String(space.carHourlyRate),
    bikeHourlyRate: String(space.bikeHourlyRate),
    carDailyRate: space.carDailyRate ? String(space.carDailyRate) : '',
    bikeDailyRate: space.bikeDailyRate ? String(space.bikeDailyRate) : '',
    carMonthlyRate: space.carMonthlyRate ? String(space.carMonthlyRate) : '',
    bikeMonthlyRate: space.bikeMonthlyRate ? String(space.bikeMonthlyRate) : '',
    amenities: [...space.amenities],
    rules: [...space.rules],
    photoUrls: [...space.photoUrls],
  };
}

function parseOptionalRate(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

/** Converts validated `HomeSpaceFormValues` into a `SaveHostSpaceInput` API payload. */
export function toSaveHostSpaceInput(
  values: HomeSpaceFormValues,
  existing?: HostSpaceDTO,
): SaveHostSpaceInput {
  return {
    name: values.name.trim(),
    area: values.area.trim(),
    address: values.address.trim(),
    latitude: existing?.latitude ?? 12.9352,
    longitude: existing?.longitude ?? 77.6245,
    availability: existing?.availability ?? SPOT_AVAILABILITY.EMPTY,
    supportedVehicleTypes: [...values.supportedVehicleTypes],
    carHourlyRate: Number(values.carHourlyRate.trim()),
    bikeHourlyRate: Number(values.bikeHourlyRate.trim()),
    carDailyRate: parseOptionalRate(values.carDailyRate),
    bikeDailyRate: parseOptionalRate(values.bikeDailyRate),
    carMonthlyRate: parseOptionalRate(values.carMonthlyRate),
    bikeMonthlyRate: parseOptionalRate(values.bikeMonthlyRate),
    carYearlyRate: existing?.carYearlyRate,
    bikeYearlyRate: existing?.bikeYearlyRate,
    maxLengthM: Number(values.maxLengthM.trim()),
    maxWidthM: Number(values.maxWidthM.trim()),
    maxHeightM: Number(values.maxHeightM.trim()),
    amenities: [...values.amenities],
    rules: values.rules.map((rule) => rule.trim()).filter(Boolean),
    photoUrls: [...values.photoUrls],
  };
}

/** Fetches the Private Space Owner dashboard (space config, pending requests, active stays, daily cash). */
export function useHostDashboardQuery() {
  return useQuery({
    queryKey: HOMEOWNER_QUERY_KEYS.DASHBOARD,
    queryFn: () => hostService.getHostDashboard(),
  });
}

/**
 * Optimistically toggles driveway availability between Empty and Occupied,
 * rolling back cleanly if the backend request fails.
 */
export function useToggleHostAvailabilityMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (availability: SpotAvailability) =>
      hostService.toggleHostAvailability(availability),
    onMutate: async (nextAvailability) => {
      await queryClient.cancelQueries({ queryKey: HOMEOWNER_QUERY_KEYS.DASHBOARD });
      const previous = queryClient.getQueryData<HostDashboardDTO>(
        HOMEOWNER_QUERY_KEYS.DASHBOARD,
      );

      if (previous) {
        queryClient.setQueryData<HostDashboardDTO>(HOMEOWNER_QUERY_KEYS.DASHBOARD, {
          ...previous,
          space: {
            ...previous.space,
            availability: nextAvailability,
          },
        });
      }

      return { previous };
    },
    onSuccess: (updatedSpace) => {
      const notice =
        updatedSpace.availability === SPOT_AVAILABILITY.EMPTY
          ? MESSAGES.homeowner.TOGGLE_UPDATED_EMPTY
          : MESSAGES.homeowner.TOGGLE_UPDATED_OCCUPIED;
      useUiStore.getState().showNotice(notice, NOTICE_TONES.SUCCESS);
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(HOMEOWNER_QUERY_KEYS.DASHBOARD, context.previous);
      }
      useUiStore.getState().showNotice(getErrorMessage(error), NOTICE_TONES.ERROR);
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: HOMEOWNER_QUERY_KEYS.DASHBOARD });
    },
  });
}

/** Saves homeowner space configuration, dimensions, amenities, photos, rates, and rules. */
export function useSaveHostSpaceMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SaveHostSpaceInput) => hostService.saveHostSpace(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: HOMEOWNER_QUERY_KEYS.DASHBOARD });
      useUiStore
        .getState()
        .showNotice(MESSAGES.homeowner.SPACE_SAVED_NOTICE, NOTICE_TONES.SUCCESS);
    },
    onError: (error) => {
      useUiStore.getState().showNotice(getErrorMessage(error), NOTICE_TONES.ERROR);
    },
  });
}

/** Accepts a pending incoming driveway booking request and refreshes dashboard state. */
export function useAcceptHostRequestMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bookingId: string) => bookingsService.acceptBooking(bookingId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: HOMEOWNER_QUERY_KEYS.DASHBOARD });
      useUiStore
        .getState()
        .showNotice(MESSAGES.homeowner.REQUEST_ACCEPTED_NOTICE, NOTICE_TONES.SUCCESS);
    },
    onError: (error) => {
      useUiStore.getState().showNotice(getErrorMessage(error), NOTICE_TONES.ERROR);
    },
  });
}

/** Declines a pending incoming driveway booking request and refreshes dashboard state. */
export function useDeclineHostRequestMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ bookingId, input }: { bookingId: string; input?: DeclineBookingInput }) =>
      bookingsService.declineBooking(bookingId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: HOMEOWNER_QUERY_KEYS.DASHBOARD });
      useUiStore
        .getState()
        .showNotice(MESSAGES.homeowner.REQUEST_DECLINED_NOTICE, NOTICE_TONES.INFO);
    },
    onError: (error) => {
      useUiStore.getState().showNotice(getErrorMessage(error), NOTICE_TONES.ERROR);
    },
  });
}

/** Builds `LogQueryParams` scoped to the Private Space Owner role and active vehicle filter. */
export function buildHostLogQueryParams(vehicleFilter: VehicleLogFilter): LogQueryParams {
  return {
    role: ROLES.HOMEOWNER,
    ...(vehicleFilter !== CONST_VEHICLE_ALL ? { vehicleType: vehicleFilter } : {}),
  };
}

/** Fetches the Private Space Owner's parking logs filtered by All / Car / Bike. */
export function useHostLogsQuery(vehicleFilter: VehicleLogFilter) {
  return useQuery({
    queryKey: HOMEOWNER_QUERY_KEYS.LOGS(vehicleFilter),
    queryFn: () => logsService.getLogs(buildHostLogQueryParams(vehicleFilter)),
  });
}

/** Requests a signed CSV export URL for the currently filtered homeowner parking logs. */
export function useExportHostLogsMutation() {
  return useMutation({
    mutationFn: (vehicleFilter: VehicleLogFilter) =>
      logsService.exportLogsCsv(buildHostLogQueryParams(vehicleFilter)),
    onSuccess: () => {
      useUiStore
        .getState()
        .showNotice(MESSAGES.homeowner.LOG_EXPORT_SUCCESS_NOTICE, NOTICE_TONES.SUCCESS);
    },
    onError: (error) => {
      useUiStore.getState().showNotice(getErrorMessage(error), NOTICE_TONES.ERROR);
    },
  });
}

/**
 * Generates a short-lived 6-digit OTP & signed QR payload (Redis 5-min TTL)
 * when the Private Space Owner taps "Verify Booking" upon driver arrival.
 */
export function useGenerateCheckInCodeMutation() {
  return useMutation({
    mutationFn: (bookingId: string) => checkInService.generateCode(bookingId),
    onSuccess: () => {
      useUiStore
        .getState()
        .showNotice(MESSAGES.homeowner.VERIFY_GENERATED_NOTICE, NOTICE_TONES.SUCCESS);
    },
    onError: (error) => {
      useUiStore.getState().showNotice(getErrorMessage(error), NOTICE_TONES.ERROR);
    },
  });
}
