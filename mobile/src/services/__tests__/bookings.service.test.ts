import { BOOKING_STATUS, RATING_DIRECTIONS } from '@/constants/ConstantsDomain';
import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import { bookingsService } from '@/services/bookings.service';
import type {
  CheckOutBookingResponse,
  CreateBookingInput,
  PaginatedResponse,
  ReviewDTO,
  SubmitRatingInput,
} from '@/types/TypesApi';
import type { Booking } from '@/types/TypesDomain';

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.0' } },
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock('react-native-mmkv', () => ({
  createMMKV: jest.fn(() => ({
    getString: () => undefined,
    getNumber: () => undefined,
    getBoolean: () => undefined,
    set: () => undefined,
    remove: () => false,
    clearAll: () => undefined,
  })),
}));

const SAMPLE_BOOKING: Booking = {
  id: 'bk-1',
  spotId: 'greenwood-driveway',
  vehicleId: 'veh-1',
  durationMinutes: 120,
  status: BOOKING_STATUS.PENDING,
  requestSecondsLeft: 180,
  arrivalGraceSeconds: 900,
  elapsedSeconds: 0,
  checkedIn: false,
  extensionMinutes: 0,
  createdAt: '2026-12-22T10:00:00.000Z',
};

describe('bookingsService', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('lists and fetches bookings by ID', async () => {
    const page: PaginatedResponse<Booking> = { items: [SAMPLE_BOOKING], nextCursor: null };
    const getSpy = jest
      .spyOn(apiClient, 'get')
      .mockResolvedValueOnce(page)
      .mockResolvedValueOnce(SAMPLE_BOOKING);

    expect(
      await bookingsService.getBookings({ status: BOOKING_STATUS.PENDING }),
    ).toEqual(page);
    expect(await bookingsService.getBookingById('bk-1')).toEqual(SAMPLE_BOOKING);

    expect(getSpy).toHaveBeenNthCalledWith(1, ENDPOINTS.BOOKINGS.LIST, {
      query: { status: BOOKING_STATUS.PENDING },
    });
    expect(getSpy).toHaveBeenNthCalledWith(2, ENDPOINTS.BOOKINGS.BY_ID('bk-1'));
  });

  it('handles booking lifecycle mutations and post-session rating', async () => {
    const createInput: CreateBookingInput = {
      spotId: 'greenwood-driveway',
      vehicleId: 'veh-1',
      durationMinutes: 120,
    };
    const checkOutResponse: CheckOutBookingResponse = {
      booking: { ...SAMPLE_BOOKING, status: BOOKING_STATUS.COMPLETED },
      finalCashAmount: 100,
      overstayAmount: 20,
      settledAt: '2026-12-22T12:15:00.000Z',
    };
    const ratingInput: SubmitRatingInput = {
      bookingId: 'bk-1',
      targetType: RATING_DIRECTIONS.HOST,
      score: 5,
      tags: ['Smooth entry'],
    };
    const reviewDto: ReviewDTO = {
      id: 'rev-1',
      targetType: RATING_DIRECTIONS.HOST,
      authorName: 'Aarav',
      authorRole: 'Driver',
      score: 5,
      tags: ['Smooth entry'],
      createdAt: '2026-12-22T12:20:00.000Z',
    };

    const postSpy = jest
      .spyOn(apiClient, 'post')
      .mockResolvedValueOnce(SAMPLE_BOOKING)
      .mockResolvedValueOnce({ ...SAMPLE_BOOKING, status: BOOKING_STATUS.CONFIRMED })
      .mockResolvedValueOnce({ ...SAMPLE_BOOKING, status: BOOKING_STATUS.DECLINED })
      .mockResolvedValueOnce({ ...SAMPLE_BOOKING, status: BOOKING_STATUS.CANCELLED })
      .mockResolvedValueOnce({ ...SAMPLE_BOOKING, status: BOOKING_STATUS.ACTIVE, checkedIn: true })
      .mockResolvedValueOnce({ ...SAMPLE_BOOKING, extensionMinutes: 30 })
      .mockResolvedValueOnce(checkOutResponse)
      .mockResolvedValueOnce(reviewDto);

    expect(await bookingsService.createBooking(createInput)).toEqual(SAMPLE_BOOKING);
    expect(await bookingsService.acceptBooking('bk-1')).toMatchObject({
      status: BOOKING_STATUS.CONFIRMED,
    });
    expect(await bookingsService.declineBooking('bk-1', { reason: 'Full' })).toMatchObject({
      status: BOOKING_STATUS.DECLINED,
    });
    expect(await bookingsService.cancelBooking('bk-1', { reason: 'Plans changed' })).toMatchObject({
      status: BOOKING_STATUS.CANCELLED,
    });
    expect(await bookingsService.checkInBooking('bk-1', { pin: '4821' })).toMatchObject({
      status: BOOKING_STATUS.ACTIVE,
      checkedIn: true,
    });
    expect(await bookingsService.extendBooking('bk-1', { additionalMinutes: 30 })).toMatchObject({
      extensionMinutes: 30,
    });
    expect(await bookingsService.checkOutBooking('bk-1')).toEqual(checkOutResponse);
    expect(await bookingsService.submitRating(ratingInput)).toEqual(reviewDto);

    expect(postSpy).toHaveBeenNthCalledWith(1, ENDPOINTS.BOOKINGS.LIST, createInput);
    expect(postSpy).toHaveBeenNthCalledWith(2, ENDPOINTS.BOOKINGS.ACCEPT('bk-1'));
    expect(postSpy).toHaveBeenNthCalledWith(3, ENDPOINTS.BOOKINGS.DECLINE('bk-1'), {
      reason: 'Full',
    });
    expect(postSpy).toHaveBeenNthCalledWith(4, ENDPOINTS.BOOKINGS.CANCEL('bk-1'), {
      reason: 'Plans changed',
    });
    expect(postSpy).toHaveBeenNthCalledWith(5, ENDPOINTS.BOOKINGS.CHECK_IN('bk-1'), {
      pin: '4821',
    });
    expect(postSpy).toHaveBeenNthCalledWith(6, ENDPOINTS.BOOKINGS.EXTEND('bk-1'), {
      additionalMinutes: 30,
    });
    expect(postSpy).toHaveBeenNthCalledWith(7, ENDPOINTS.BOOKINGS.CHECK_OUT('bk-1'));
    expect(postSpy).toHaveBeenNthCalledWith(8, ENDPOINTS.BOOKINGS.RATINGS, ratingInput);
  });
});
