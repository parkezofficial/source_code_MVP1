import { ISSUE_REASONS } from '@/constants/ConstantsAppConfig';
import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import { disputesService } from '@/services/disputes.service';
import type { CreateDisputeInput, DisputeDTO } from '@/types/TypesApi';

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

describe('disputesService', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('files a dispute via POST ENDPOINTS.DISPUTES.CREATE', async () => {
    const input: CreateDisputeInput = {
      bookingId: 'bk-1',
      reason: ISSUE_REASONS[0],
      details: 'Host requested extra cash at checkout.',
    };
    const created: DisputeDTO = {
      id: 'disp-1',
      bookingId: 'bk-1',
      reason: ISSUE_REASONS[0],
      details: 'Host requested extra cash at checkout.',
      status: 'open',
      createdAt: '2026-12-22T12:30:00.000Z',
    };

    const postSpy = jest.spyOn(apiClient, 'post').mockResolvedValueOnce(created);

    expect(await disputesService.createDispute(input)).toEqual(created);
    expect(postSpy).toHaveBeenCalledWith(ENDPOINTS.DISPUTES.CREATE, input);
  });
});
