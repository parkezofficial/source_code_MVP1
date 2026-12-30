import {
  CONST_VEHICLE_ALL,
  RECORD_STATES,
  SPOT_AVAILABILITY,
  UPLOAD_PURPOSES,
  VEHICLE_TYPES,
} from '@/constants/ConstantsDomain';
import { homeSpaceFormSchema } from '@/constants/ConstantsValidation';
import {
  buildHostLogQueryParams,
  buildHostSpaceFormDefaults,
  computeMonthlyCashSummary,
  toSaveHostSpaceInput,
} from '@/modules/homeowner/hooks/useHomeowner';
import { computeRequestSecondsLeft } from '@/modules/homeowner/hooks/useRequestCountdown';
import {
  installDevMockHandler,
  resetDevMockState,
} from '@/services/__mocks__/devMockHandler';
import { bookingsService } from '@/services/bookings.service';
import { hostService } from '@/services/host.service';
import { logsService } from '@/services/logs.service';
import { uploadsService } from '@/services/uploads.service';
import type { ParkingRecord } from '@/types/TypesDomain';

describe('Module 4D: Homeowner Operations', () => {
  beforeEach(() => {
    installDevMockHandler();
    resetDevMockState();
  });

  describe('computeRequestSecondsLeft', () => {
    it('computes remaining seconds using server-authoritative requestExpiresAt and serverClockOffset', () => {
      const nowMs = Date.parse('2026-12-30T10:00:00.000Z');
      const expiresAt = '2026-12-30T10:15:00.000Z';
      // Server is 30s ahead of device clock -> 14m 30s = 870s remaining
      const seconds = computeRequestSecondsLeft(
        { requestExpiresAt: expiresAt, requestSecondsLeft: 900 },
        30_000,
        nowMs,
      );
      expect(seconds).toBe(870);
    });

    it('clamps expired timestamps to 0 and falls back to requestSecondsLeft when ISO is missing', () => {
      const nowMs = Date.parse('2026-12-30T10:20:00.000Z');
      expect(
        computeRequestSecondsLeft(
          { requestExpiresAt: '2026-12-30T10:15:00.000Z', requestSecondsLeft: 300 },
          0,
          nowMs,
        ),
      ).toBe(0);

      expect(
        computeRequestSecondsLeft({ requestSecondsLeft: 420 }, 0, nowMs),
      ).toBe(420);
    });
  });

  describe('computeMonthlyCashSummary', () => {
    it('sums base + overstay amounts, counts cars/bikes, and excludes cancelled records', () => {
      const records: ParkingRecord[] = [
        {
          id: '1',
          person: 'A',
          vehicle: 'Sedan',
          plate: 'KA-01-AA-1111',
          place: 'Driveway',
          time: 'Today',
          amount: 120,
          overstay: 40,
          state: RECORD_STATES.COMPLETED,
          type: VEHICLE_TYPES.CAR,
        },
        {
          id: '2',
          person: 'B',
          vehicle: 'Scooter',
          plate: 'KA-01-BB-2222',
          place: 'Driveway',
          time: 'Yesterday',
          amount: 60,
          state: RECORD_STATES.PARKED,
          type: VEHICLE_TYPES.BIKE,
        },
        {
          id: '3',
          person: 'C',
          vehicle: 'SUV',
          plate: 'KA-01-CC-3333',
          place: 'Driveway',
          time: 'Dec 10',
          amount: 200,
          state: RECORD_STATES.CANCELLED,
          type: VEHICLE_TYPES.CAR,
        },
      ];

      expect(computeMonthlyCashSummary(records)).toEqual({
        totalCash: 220,
        totalVehicles: 2,
        carCount: 1,
        bikeCount: 1,
      });
    });
  });

  describe('homeSpaceFormSchema & mappers', () => {
    it('validates a complete space form and converts it to SaveHostSpaceInput', () => {
      const defaults = buildHostSpaceFormDefaults();
      const values = {
        ...defaults,
        name: 'Greenwood Driveway',
        area: 'Koramangala',
        address: 'No 14, 4th Block',
        carDailyRate: '250',
        rules: ['Reverse park only', '  '],
      };

      const parsed = homeSpaceFormSchema.safeParse(values);
      expect(parsed.success).toBe(true);

      const payload = toSaveHostSpaceInput(values);
      expect(payload.carHourlyRate).toBe(40);
      expect(payload.carDailyRate).toBe(250);
      expect(payload.bikeDailyRate).toBeUndefined();
      expect(payload.rules).toEqual(['Reverse park only']);
    });

    it('rejects empty vehicle types and non-positive hourly rates', () => {
      const defaults = buildHostSpaceFormDefaults();
      const parsed = homeSpaceFormSchema.safeParse({
        ...defaults,
        name: 'Greenwood Driveway',
        area: 'Koramangala',
        address: 'No 14, 4th Block',
        supportedVehicleTypes: [],
        carHourlyRate: '0',
      });

      expect(parsed.success).toBe(false);
    });
  });

  describe('devMockHandler homeowner service integration', () => {
    it('toggles availability, accepts/declines incoming requests, and saves space', async () => {
      const initial = await hostService.getHostDashboard();
      expect(initial.space.availability).toBe(SPOT_AVAILABILITY.EMPTY);
      expect(initial.pendingRequests.length).toBeGreaterThanOrEqual(2);

      const paused = await hostService.toggleHostAvailability(SPOT_AVAILABILITY.OCCUPIED);
      expect(paused.availability).toBe(SPOT_AVAILABILITY.OCCUPIED);

      const firstReqId = initial.pendingRequests[0].id;
      const secondReqId = initial.pendingRequests[1].id;

      await bookingsService.acceptBooking(firstReqId);
      await bookingsService.declineBooking(secondReqId);

      const updated = await hostService.getHostDashboard();
      expect(updated.pendingRequests.find((r) => r.id === firstReqId)).toBeUndefined();
      expect(updated.pendingRequests.find((r) => r.id === secondReqId)).toBeUndefined();
      expect(updated.activeBookings.some((b) => b.id === firstReqId)).toBe(true);
    });

    it('filters parking logs by vehicle type, exports CSV, and presigns uploads', async () => {
      const allLogs = await logsService.getLogs(buildHostLogQueryParams(CONST_VEHICLE_ALL));
      const bikeLogs = await logsService.getLogs(buildHostLogQueryParams(VEHICLE_TYPES.BIKE));

      expect(allLogs.items.length).toBeGreaterThan(bikeLogs.items.length);
      expect(bikeLogs.items.every((item) => item.type === VEHICLE_TYPES.BIKE)).toBe(true);

      const csv = await logsService.exportLogsCsv(buildHostLogQueryParams(CONST_VEHICLE_ALL));
      expect(csv.downloadUrl).toContain('.csv');

      const presign = await uploadsService.presignUpload({
        fileName: 'driveway.jpg',
        contentType: 'image/jpeg',
        purpose: UPLOAD_PURPOSES.HOST_SPACE_PHOTO,
      });
      expect(presign.uploadUrl).toContain('driveway.jpg');
    });
  });
});
