import {
  API_ERROR_CODES,
  BOOKING_STATUS,
  BOOKING_TIMER_DEFAULTS,
  CANCELLATION_RELIABILITY,
  CHECK_IN_CHALLENGE_DEFAULTS,
  DEFAULT_ROLE,
  HTTP_METHODS,
  HTTP_STATUS,
  PROFILE_DEFAULTS,
  RATING_DIRECTIONS,
  RECORD_STATES,
  REVIEW_SORT_OPTIONS,
  SPOT_AVAILABILITY,
  VEHICLE_TYPES,
  VERIFICATION_STATUS,
} from '@/constants/ConstantsDomain';
import { AMENITY_KEYS } from '@/constants/ConstantsAppConfig';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { normalizeApiError } from '@/middlewares/error.interceptor';
import {
  INITIAL_BOOKINGS,
  INITIAL_PARKING_RECORDS,
  INITIAL_PROFILE,
  INITIAL_VEHICLES,
} from '@/services/__mocks__/mockData';
import {
  createUuid,
  registerDevMockHandler,
  type ApiRequestOptions,
  type DevMockHandler,
} from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import { useAuthStore } from '@/store/auth.store';
import { useRoleStore } from '@/store/role.store';
import type {
  AuthUserDTO,
  CheckInBookingInput,
  CheckInChallengeDTO,
  CreateVehicleInput,
  HostDashboardDTO,
  HostPublicProfileDTO,
  HostSpaceDTO,
  PresignUploadInput,
  ReviewDTO,
  SaveHostSpaceInput,
  SubmitGovIdResponse,
  UpdateVehicleInput,
} from '@/types/TypesApi';
import type {
  Booking,
  ParkingRecord,
  ReviewSortOption,
  Role,
  SpotAvailability,
  Vehicle,
  VehicleType,
} from '@/types/TypesDomain';
import {
  createCheckInChallenge,
  verifyCheckInChallenge,
} from '@/utils/checkInChallenge';

const DEV_DEMO_OTP = '123456';
const DEV_DEMO_USER_NAME = 'PullOver Member';

let mockVehicles: Vehicle[] = INITIAL_VEHICLES.map((vehicle) => ({ ...vehicle }));
let mockUser: AuthUserDTO = {
  id: 'demo-user-1',
  name: DEV_DEMO_USER_NAME,
  phone: PROFILE_DEFAULTS.SUPPORT_PHONE,
  verified: true,
  role: DEFAULT_ROLE,
  termsAccepted: false,
};

function buildInitialHostSpace(): HostSpaceDTO {
  return {
    id: 'greenwood-driveway',
    name: 'Greenwood Villa Covered Driveway',
    area: 'Koramangala 4th Block',
    address: 'No. 14, Greenwood Villa, 4th Block, Koramangala',
    latitude: 12.9352,
    longitude: 77.6245,
    availability: SPOT_AVAILABILITY.EMPTY,
    supportedVehicleTypes: [VEHICLE_TYPES.CAR, VEHICLE_TYPES.BIKE],
    carHourlyRate: 40,
    bikeHourlyRate: 20,
    carDailyRate: 250,
    bikeDailyRate: 120,
    carMonthlyRate: 4500,
    bikeMonthlyRate: 2000,
    maxLengthM: 5.2,
    maxWidthM: 2.4,
    maxHeightM: 2.2,
    amenities: [AMENITY_KEYS.COVERED_ROOF, AMENITY_KEYS.CCTV, AMENITY_KEYS.EV_FAST_CHARGING],
    rules: [
      'Reverse parking required inside the covered bay',
      'Please close the outer gate upon arrival and exit',
    ],
    photoUrls: [],
    updatedAt: new Date().toISOString(),
  };
}

function buildInitialHostPendingRequests(): Booking[] {
  const now = Date.now();
  return [
    {
      id: 'host-req-1',
      spotId: 'greenwood-driveway',
      vehicleId: 'bmw-330i',
      durationMinutes: 120,
      status: BOOKING_STATUS.PENDING,
      requestSecondsLeft: 14 * 60 + 20,
      arrivalGraceSeconds: BOOKING_TIMER_DEFAULTS.ARRIVAL_GRACE_SECONDS,
      elapsedSeconds: 0,
      checkedIn: false,
      extensionMinutes: 0,
      createdAt: 'Just now',
      requestExpiresAt: new Date(now + (14 * 60 + 20) * 1000).toISOString(),
    },
    {
      id: 'host-req-2',
      spotId: 'greenwood-driveway',
      vehicleId: 'ducati-scrambler',
      durationMinutes: 180,
      status: BOOKING_STATUS.PENDING,
      requestSecondsLeft: 8 * 60 + 45,
      arrivalGraceSeconds: BOOKING_TIMER_DEFAULTS.ARRIVAL_GRACE_SECONDS,
      elapsedSeconds: 0,
      checkedIn: false,
      extensionMinutes: 0,
      createdAt: '6 mins ago',
      requestExpiresAt: new Date(now + (8 * 60 + 45) * 1000).toISOString(),
    },
  ];
}

function buildInitialHostActiveBookings(): Booking[] {
  const now = Date.now();
  return [
    {
      id: 'host-active-1',
      spotId: 'greenwood-driveway',
      vehicleId: 'tesla-model-y',
      durationMinutes: 120,
      status: BOOKING_STATUS.ACTIVE,
      requestSecondsLeft: 0,
      arrivalGraceSeconds: 0,
      elapsedSeconds: 35 * 60,
      checkedIn: true,
      extensionMinutes: 0,
      createdAt: 'Today, 09:15 AM',
      checkedInAt: new Date(now - 35 * 60 * 1000).toISOString(),
    },
  ];
}

function buildInitialHostLogs(): ParkingRecord[] {
  return [
    ...INITIAL_PARKING_RECORDS.map((record) => ({ ...record })),
    {
      id: 'rec-host-3',
      person: 'Karan Mehta',
      vehicle: 'Hyundai Creta',
      plate: 'KA-01-MN-7742',
      place: 'Greenwood Villa Covered Driveway',
      time: 'Dec 26 · 4h 00m',
      amount: 160,
      overstay: 40,
      state: RECORD_STATES.COMPLETED,
      type: VEHICLE_TYPES.CAR,
    },
    {
      id: 'rec-host-4',
      person: 'Neha Rao',
      vehicle: 'Royal Enfield Hunter 350',
      plate: 'KA-03-JK-3190',
      place: 'Greenwood Villa Covered Driveway',
      time: 'Dec 24 · 2h 30m',
      amount: 50,
      state: RECORD_STATES.COMPLETED,
      type: VEHICLE_TYPES.BIKE,
    },
    {
      id: 'rec-host-5',
      person: 'Vikram Iyer',
      vehicle: 'Honda City',
      plate: 'KA-05-PQ-5518',
      place: 'Greenwood Villa Covered Driveway',
      time: 'Today · Active',
      amount: 120,
      state: RECORD_STATES.PARKED,
      type: VEHICLE_TYPES.CAR,
    },
  ];
}

let mockHostSpace: HostSpaceDTO = buildInitialHostSpace();
let mockHostPendingRequests: Booking[] = buildInitialHostPendingRequests();
let mockHostActiveBookings: Booking[] = buildInitialHostActiveBookings();
let mockHostTodayEarnings = 240;
let mockHostLogs: ParkingRecord[] = buildInitialHostLogs();

/**
 * In-memory Redis-TTL simulation for short-lived check-in verification challenges.
 * Keyed by `bookingId`; entries expire automatically after `TTL_SECONDS` (5 minutes)
 * and track failed verification attempts to enforce `MAX_VERIFY_ATTEMPTS` lockout.
 */
interface StoredChallengeEntry {
  challenge: CheckInChallengeDTO;
  failedAttempts: number;
}
const mockCheckInChallenges = new Map<string, StoredChallengeEntry>();

/**
 * `__DEV__` helper for simulator / Expo Go testing: returns the active (non-expired)
 * check-in challenge for `bookingId`, or `undefined` if none has been generated yet.
 */
export function getDevActiveCheckInChallenge(
  bookingId: string,
): CheckInChallengeDTO | undefined {
  const entry = mockCheckInChallenges.get(bookingId);
  if (!entry) return undefined;
  if (Date.now() >= Date.parse(entry.challenge.expiresAt)) {
    mockCheckInChallenges.delete(bookingId);
    return undefined;
  }
  return { ...entry.challenge };
}

/** Resets in-memory mock collections back to initial seed fixtures (used in tests). */
export function resetDevMockState(): void {
  mockVehicles = INITIAL_VEHICLES.map((vehicle) => ({ ...vehicle }));
  mockUser = {
    id: 'demo-user-1',
    name: DEV_DEMO_USER_NAME,
    phone: PROFILE_DEFAULTS.SUPPORT_PHONE,
    verified: true,
    role: DEFAULT_ROLE,
    termsAccepted: false,
  };
  mockHostSpace = buildInitialHostSpace();
  mockHostPendingRequests = buildInitialHostPendingRequests();
  mockHostActiveBookings = buildInitialHostActiveBookings();
  mockHostTodayEarnings = 240;
  mockHostLogs = buildInitialHostLogs();
  mockCheckInChallenges.clear();
}

function extractVehicleId(path: string): string | null {
  const prefix = `${ENDPOINTS.VEHICLES.LIST}/`;
  if (!path.startsWith(prefix)) {
    return null;
  }
  const id = path.slice(prefix.length).split('?')[0];
  return id.length > 0 ? id : null;
}

function notFoundVehicleError() {
  return normalizeApiError({
    status: HTTP_STATUS.NOT_FOUND,
    payload: {
      code: API_ERROR_CODES.VEHICLE_NOT_EXIST,
      message: MESSAGES.notExist.VEHICLE_NOT_EXIST,
      requestId: createUuid(),
    },
  });
}

function handleVehicleRequests(
  path: string,
  options: ApiRequestOptions,
): { matched: boolean; data?: unknown } {
  const method = options.method ?? HTTP_METHODS.GET;

  if (path === ENDPOINTS.VEHICLES.LIST) {
    if (method === HTTP_METHODS.GET) {
      return {
        matched: true,
        data: mockVehicles.map((vehicle) => ({ ...vehicle })),
      };
    }

    if (method === HTTP_METHODS.POST) {
      const input = options.body as CreateVehicleInput;
      if (input.primary) {
        mockVehicles = mockVehicles.map((vehicle) => ({ ...vehicle, primary: false }));
      }
      const created: Vehicle = {
        ...input,
        id: `veh-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      };
      mockVehicles = [...mockVehicles, created];
      return { matched: true, data: { ...created } };
    }
  }

  const vehicleId = extractVehicleId(path);
  if (!vehicleId) {
    return { matched: false };
  }

  const index = mockVehicles.findIndex((vehicle) => vehicle.id === vehicleId);

  if (method === HTTP_METHODS.PUT) {
    if (index === -1) {
      throw notFoundVehicleError();
    }
    const patch = options.body as UpdateVehicleInput;
    if (patch.primary) {
      mockVehicles = mockVehicles.map((vehicle) => ({ ...vehicle, primary: false }));
    }
    const updated: Vehicle = {
      ...mockVehicles[index],
      ...patch,
      id: vehicleId,
    };
    mockVehicles = mockVehicles.map((vehicle) =>
      vehicle.id === vehicleId ? updated : vehicle,
    );
    return { matched: true, data: { ...updated } };
  }

  if (method === HTTP_METHODS.DELETE) {
    if (index === -1) {
      throw notFoundVehicleError();
    }
    mockVehicles = mockVehicles.filter((vehicle) => vehicle.id !== vehicleId);
    return { matched: true, data: undefined };
  }

  return { matched: false };
}

function handleAuthAndConfigRequests(
  path: string,
  options: ApiRequestOptions,
): { matched: boolean; data?: unknown } {
  const method = options.method ?? HTTP_METHODS.GET;

  if (path === ENDPOINTS.APP_CONFIG && method === HTTP_METHODS.GET) {
    return {
      matched: true,
      data: { serverTime: new Date().toISOString() },
    };
  }

  if (path === ENDPOINTS.AUTH.OTP_SEND && method === HTTP_METHODS.POST) {
    return {
      matched: true,
      data: {
        otpRequestId: `otp-${Date.now()}`,
        resendAvailableAt: new Date(Date.now() + 30_000).toISOString(),
      },
    };
  }

  if (path === ENDPOINTS.AUTH.OTP_VERIFY && method === HTTP_METHODS.POST) {
    const body = (options.body ?? {}) as { phone?: string; otp?: string };
    if (body.otp !== DEV_DEMO_OTP) {
      throw normalizeApiError({
        status: HTTP_STATUS.BAD_REQUEST,
        payload: {
          code: API_ERROR_CODES.UNKNOWN_ERROR,
          message: MESSAGES.onboarding.INVALID_OTP_BODY,
          requestId: createUuid(),
        },
      });
    }

    const activeRole = useRoleStore.getState().activeRole;
    const termsAccepted = useAuthStore.getState().termsAccepted;
    const phone = body.phone ? `+91 ${body.phone}` : PROFILE_DEFAULTS.SUPPORT_PHONE;
    mockUser = {
      ...mockUser,
      phone,
      role: activeRole,
      termsAccepted,
    };

    return {
      matched: true,
      data: {
        user: { ...mockUser },
        accessToken: 'dev-access-token',
        refreshToken: 'dev-refresh-token',
      },
    };
  }

  if (path === ENDPOINTS.USERS.TERMS && method === HTTP_METHODS.POST) {
    mockUser = { ...mockUser, termsAccepted: true };
    return { matched: true, data: { termsAccepted: true } };
  }

  if (path === ENDPOINTS.USERS.ROLE && method === HTTP_METHODS.PATCH) {
    const body = (options.body ?? {}) as { role?: Role };
    const role = body.role ?? DEFAULT_ROLE;
    mockUser = { ...mockUser, role };
    return { matched: true, data: { role } };
  }

  if (path === ENDPOINTS.USERS.SUBSCRIPTIONS && method === HTTP_METHODS.POST) {
    const body = (options.body ?? {}) as { planId?: string };
    return {
      matched: true,
      data: {
        planId: body.planId ?? 'pro-lot',
        status: 'active' as const,
        renewsAt: new Date(Date.now() + 30 * 86_400_000).toISOString(),
      },
    };
  }

  if (path === ENDPOINTS.AUTH.LOGOUT && method === HTTP_METHODS.POST) {
    return {
      matched: true,
      data: undefined,
    };
  }

  return { matched: false };
}

function handleHostAndLogRequests(
  path: string,
  options: ApiRequestOptions,
): { matched: boolean; data?: unknown } {
  const method = options.method ?? HTTP_METHODS.GET;

  if (path === ENDPOINTS.HOST.DASHBOARD && method === HTTP_METHODS.GET) {
    const dashboard: HostDashboardDTO = {
      space: {
        ...mockHostSpace,
        supportedVehicleTypes: [...mockHostSpace.supportedVehicleTypes],
        amenities: [...mockHostSpace.amenities],
        rules: [...mockHostSpace.rules],
        photoUrls: [...mockHostSpace.photoUrls],
      },
      pendingRequests: mockHostPendingRequests.map((req) => ({ ...req })),
      activeBookings: mockHostActiveBookings.map((booking) => ({ ...booking })),
      todayEarnings: mockHostTodayEarnings,
    };
    return { matched: true, data: dashboard };
  }

  if (path === ENDPOINTS.HOST.AVAILABILITY && method === HTTP_METHODS.PATCH) {
    const body = (options.body ?? {}) as { availability?: SpotAvailability };
    const nextAvailability = body.availability ?? SPOT_AVAILABILITY.EMPTY;
    mockHostSpace = {
      ...mockHostSpace,
      availability: nextAvailability,
      updatedAt: new Date().toISOString(),
    };
    return { matched: true, data: { ...mockHostSpace } };
  }

  if (path === ENDPOINTS.HOST.SPACE && method === HTTP_METHODS.PUT) {
    const input = options.body as SaveHostSpaceInput;
    mockHostSpace = {
      ...mockHostSpace,
      ...input,
      id: mockHostSpace.id,
      updatedAt: new Date().toISOString(),
    };
    return { matched: true, data: { ...mockHostSpace } };
  }

  if (path === ENDPOINTS.UPLOADS.PRESIGN && method === HTTP_METHODS.POST) {
    const input = (options.body ?? {}) as Partial<PresignUploadInput>;
    const safeName = encodeURIComponent(input.fileName ?? `photo-${Date.now()}.jpg`);
    return {
      matched: true,
      data: {
        uploadUrl: `https://uploads.pullover.local/presigned/${safeName}`,
        publicUrl: `https://cdn.pullover.local/host-spaces/${safeName}`,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      },
    };
  }

  const acceptMatch = path.match(/^\/api\/v1\/bookings\/([^/]+)\/accept$/);
  if (acceptMatch && method === HTTP_METHODS.POST) {
    const bookingId = acceptMatch[1];
    const target = mockHostPendingRequests.find((req) => req.id === bookingId);
    if (!target) {
      throw normalizeApiError({
        status: HTTP_STATUS.NOT_FOUND,
        payload: {
          code: API_ERROR_CODES.BOOKING_NOT_FOUND,
          message: MESSAGES.notFound.BOOKING_NOT_FOUND,
          requestId: createUuid(),
        },
      });
    }
    const accepted: Booking = {
      ...target,
      status: BOOKING_STATUS.CONFIRMED,
      requestSecondsLeft: 0,
      graceEndsAt: new Date(
        Date.now() + BOOKING_TIMER_DEFAULTS.ARRIVAL_GRACE_SECONDS * 1000,
      ).toISOString(),
    };
    mockHostPendingRequests = mockHostPendingRequests.filter((req) => req.id !== bookingId);
    mockHostActiveBookings = [accepted, ...mockHostActiveBookings];
    return { matched: true, data: accepted };
  }

  const declineMatch = path.match(/^\/api\/v1\/bookings\/([^/]+)\/decline$/);
  if (declineMatch && method === HTTP_METHODS.POST) {
    const bookingId = declineMatch[1];
    const target = mockHostPendingRequests.find((req) => req.id === bookingId);
    if (!target) {
      throw normalizeApiError({
        status: HTTP_STATUS.NOT_FOUND,
        payload: {
          code: API_ERROR_CODES.BOOKING_NOT_FOUND,
          message: MESSAGES.notFound.BOOKING_NOT_FOUND,
          requestId: createUuid(),
        },
      });
    }
    const declined: Booking = {
      ...target,
      status: BOOKING_STATUS.DECLINED,
      requestSecondsLeft: 0,
    };
    mockHostPendingRequests = mockHostPendingRequests.filter((req) => req.id !== bookingId);
    return { matched: true, data: declined };
  }

  const checkInCodeMatch = path.match(/^\/api\/v1\/bookings\/([^/]+)\/check-in-code$/);
  if (checkInCodeMatch && method === HTTP_METHODS.POST) {
    const bookingId = checkInCodeMatch[1];
    const challenge = createCheckInChallenge(
      bookingId,
      Date.now(),
      CHECK_IN_CHALLENGE_DEFAULTS.TTL_SECONDS,
    );
    mockCheckInChallenges.set(bookingId, {
      challenge,
      failedAttempts: 0,
    });
    return { matched: true, data: { ...challenge } };
  }

  const checkInMatch = path.match(/^\/api\/v1\/bookings\/([^/]+)\/check-in$/);
  if (checkInMatch && method === HTTP_METHODS.POST) {
    const bookingId = checkInMatch[1];
    const input = (options.body ?? {}) as CheckInBookingInput;
    const entry = mockCheckInChallenges.get(bookingId);

    if (!entry) {
      throw normalizeApiError({
        status: HTTP_STATUS.BAD_REQUEST,
        payload: {
          code: API_ERROR_CODES.UNKNOWN_ERROR,
          message: MESSAGES.bookings.VERIFY_CODE_MISSING_ERROR,
          requestId: createUuid(),
        },
      });
    }

    if (entry.failedAttempts >= CHECK_IN_CHALLENGE_DEFAULTS.MAX_VERIFY_ATTEMPTS) {
      throw normalizeApiError({
        status: HTTP_STATUS.TOO_MANY_REQUESTS,
        payload: {
          code: API_ERROR_CODES.PIN_LOCKED_OUT,
          message: MESSAGES.booking.PIN_LOCKED_OUT(60),
          requestId: createUuid(),
          details: { retryAfterSeconds: 60 },
        },
      });
    }

    const result = verifyCheckInChallenge(entry.challenge, input);
    if (!result.valid) {
      if (result.reason === 'expired') {
        mockCheckInChallenges.delete(bookingId);
        throw normalizeApiError({
          status: HTTP_STATUS.BAD_REQUEST,
          payload: {
            code: API_ERROR_CODES.OTP_EXPIRED,
            message: MESSAGES.bookings.VERIFY_CODE_EXPIRED_ERROR,
            requestId: createUuid(),
          },
        });
      }

      entry.failedAttempts += 1;
      throw normalizeApiError({
        status: HTTP_STATUS.BAD_REQUEST,
        payload: {
          code: API_ERROR_CODES.UNKNOWN_ERROR,
          message: MESSAGES.bookings.VERIFY_CODE_MISMATCH_ERROR,
          requestId: createUuid(),
        },
      });
    }

    // One-time use: evict challenge from Redis-TTL store immediately after verification
    mockCheckInChallenges.delete(bookingId);

    const existingHostBooking = mockHostActiveBookings.find((b) => b.id === bookingId);
    const existingSeedBooking = INITIAL_BOOKINGS.find((b) => b.id === bookingId);
    const baseBooking: Booking = existingHostBooking ??
      existingSeedBooking ?? {
        id: bookingId,
        spotId: mockHostSpace.id,
        vehicleId: 'bmw-330i',
        durationMinutes: 120,
        status: BOOKING_STATUS.CONFIRMED,
        requestSecondsLeft: 0,
        arrivalGraceSeconds: 0,
        elapsedSeconds: 0,
        checkedIn: false,
        extensionMinutes: 0,
        createdAt: 'Just now',
      };

    const checkedInBooking: Booking = {
      ...baseBooking,
      status: BOOKING_STATUS.ACTIVE,
      checkedIn: true,
      checkedInAt: new Date().toISOString(),
      elapsedSeconds: 0,
    };

    if (existingHostBooking) {
      mockHostActiveBookings = mockHostActiveBookings.map((b) =>
        b.id === bookingId ? checkedInBooking : b,
      );
    }

    return { matched: true, data: checkedInBooking };
  }

  if (path === ENDPOINTS.LOGS.LIST && method === HTTP_METHODS.GET) {
    const vehicleType = options.query?.vehicleType as VehicleType | undefined;
    const filtered = vehicleType
      ? mockHostLogs.filter((record) => record.type === vehicleType)
      : mockHostLogs;
    return {
      matched: true,
      data: {
        items: filtered.map((record) => ({ ...record })),
        nextCursor: null,
      },
    };
  }

  if (path === ENDPOINTS.LOGS.EXPORT && method === HTTP_METHODS.GET) {
    return {
      matched: true,
      data: {
        downloadUrl: `https://exports.pullover.local/parking-logs-${Date.now()}.csv`,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      },
    };
  }

  const hostPublicMatch = path.match(/^\/api\/v1\/hosts\/([^/]+)\/public$/);
  if (hostPublicMatch && method === HTTP_METHODS.GET) {
    const hostId = hostPublicMatch[1];
    const isSelf = hostId === 'me' || hostId === 'demo-user-1';
    const profile: HostPublicProfileDTO = {
      id: hostId,
      name: isSelf ? INITIAL_PROFILE.name : 'Rajesh K.',
      phone: isSelf ? INITIAL_PROFILE.phone : '+91 98450 12345',
      verified: true,
      rating: isSelf ? INITIAL_PROFILE.rating : 4.97,
      reviewsCount: isSelf ? INITIAL_PROFILE.totalRatings : 48,
      joinedAt: isSelf ? INITIAL_PROFILE.memberSince : 'Aug 2025',
      bio:
        isSelf
          ? INITIAL_PROFILE.bio
          : 'Friendly Koramangala homeowner with a covered gated bay and CCTV.',
      responseSpeedLabel: INITIAL_PROFILE.responseSpeedLabel ?? 'Usually replies in 5 mins',
      cancellationReliability:
        INITIAL_PROFILE.cancellationReliability ?? CANCELLATION_RELIABILITY.RARELY,
      spotName: mockHostSpace.name,
      spotArea: mockHostSpace.area,
      totalHostedStays: 42,
      badges: ['Gov ID Verified', '96% Acceptance', 'Cash at Spot'],
    };
    return { matched: true, data: profile };
  }

  if (path === ENDPOINTS.SPOTS.REVIEWS && method === HTTP_METHODS.GET) {
    const targetType = options.query?.targetType as string | undefined;
    const sort = (options.query?.sort as ReviewSortOption | undefined) ?? REVIEW_SORT_OPTIONS.RECENT;

    const seedReviews: ReviewDTO[] = [
      {
        id: 'rev-host-1',
        targetType: RATING_DIRECTIONS.HOST,
        authorName: 'Karan Mehta',
        authorRole: 'Driver',
        score: 5,
        tags: ['Quick approval', 'Clear gate instructions', 'Exact cash rate'],
        createdAt: 'Dec 26, 2026',
      },
      {
        id: 'rev-host-2',
        targetType: RATING_DIRECTIONS.HOST,
        authorName: 'Neha Rao',
        authorRole: 'Rider',
        score: 5,
        tags: ['Responsive host', 'Safe neighborhood'],
        createdAt: 'Dec 22, 2026',
      },
      {
        id: 'rev-spot-1',
        targetType: RATING_DIRECTIONS.SPOT,
        authorName: 'Vikram Iyer',
        authorRole: 'Driver',
        score: 4,
        comment: 'Covered bay fits compact SUVs comfortably; lighting is bright at night.',
        tags: ['Covered roof', 'Well lit'],
        createdAt: 'Dec 19, 2026',
      },
      {
        id: 'rev-driver-1',
        targetType: RATING_DIRECTIONS.DRIVER,
        authorName: 'Karan Mehta',
        authorRole: 'Driver',
        score: 5,
        comment: 'Parked neatly inside bay lines and closed the outer gate on exit.',
        tags: ['Punctual', 'Neat parking'],
        createdAt: 'Dec 26, 2026',
      },
      {
        id: 'rev-driver-2',
        targetType: RATING_DIRECTIONS.DRIVER,
        authorName: 'Neha Rao',
        authorRole: 'Rider',
        score: 4,
        comment: 'Shared ETA ahead of arrival and settled exact cash.',
        tags: ['Exact cash', 'Polite'],
        createdAt: 'Dec 22, 2026',
      },
    ];

    let filtered = targetType
      ? seedReviews.filter((review) => review.targetType === targetType)
      : seedReviews;

    filtered = [...filtered];
    if (sort === REVIEW_SORT_OPTIONS.HIGHEST) {
      filtered.sort((a, b) => b.score - a.score);
    } else if (sort === REVIEW_SORT_OPTIONS.LOWEST) {
      filtered.sort((a, b) => a.score - b.score);
    }

    return {
      matched: true,
      data: {
        items: filtered,
        nextCursor: null,
      },
    };
  }

  if (path === ENDPOINTS.USERS.VERIFICATIONS && method === HTTP_METHODS.POST) {
    const response: SubmitGovIdResponse = {
      status: VERIFICATION_STATUS.PENDING,
      submittedAt: new Date().toISOString(),
    };
    return { matched: true, data: response };
  }

  return { matched: false };
}

/**
 * `__DEV__`-only API mock handler backed by `mockData.ts` so screens using
 * `apiClient` services work locally without a running backend server.
 */
export const devMockHandler: DevMockHandler = async (path, options) => {
  const authResult = handleAuthAndConfigRequests(path, options);
  if (authResult.matched) {
    return authResult;
  }

  const vehicleResult = handleVehicleRequests(path, options);
  if (vehicleResult.matched) {
    return vehicleResult;
  }

  const hostResult = handleHostAndLogRequests(path, options);
  if (hostResult.matched) {
    return hostResult;
  }

  return { matched: false };
};

/**
 * Registers `devMockHandler` with `apiClient` in `__DEV__` builds.
 * Safe no-op in release builds because callers gate the require behind `if (__DEV__)`.
 */
export function installDevMockHandler(): void {
  if (__DEV__) {
    registerDevMockHandler(devMockHandler);
  }
}
