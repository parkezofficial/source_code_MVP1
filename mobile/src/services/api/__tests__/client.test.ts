import { API_ERROR_CODES, API_HEADERS, HTTP_STATUS } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { AppApiError } from '@/middlewares/error.interceptor';
import { apiClient, registerDevMockHandler } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import { appStorage, kvStorage } from '@/services/storage.service';
import { useAuthStore } from '@/store/auth.store';

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.2.3' } },
}));

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
});

jest.mock('react-native-mmkv', () => {
  const store = new Map<string, string | number | boolean>();
  return {
    createMMKV: jest.fn(() => ({
      getString: (key: string) => {
        const value = store.get(key);
        return typeof value === 'string' ? value : undefined;
      },
      getNumber: (key: string) => {
        const value = store.get(key);
        return typeof value === 'number' ? value : undefined;
      },
      getBoolean: (key: string) => {
        const value = store.get(key);
        return typeof value === 'boolean' ? value : undefined;
      },
      set: (key: string, value: string | number | boolean) => {
        store.set(key, value);
      },
      remove: (key: string) => store.delete(key),
      clearAll: () => store.clear(),
    })),
  };
});

describe('API Client', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    kvStorage.clearAll();
    registerDevMockHandler(null);
    await useAuthStore.getState().signOut();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    registerDevMockHandler(null);
  });

  it('attaches tracing headers on GET and Idempotency-Key on mutations', async () => {
    await appStorage.setAuthTokens('tok-1', 'ref-1');

    const fetchMock = jest.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      return new Response(JSON.stringify({ ok: true, method: init?.method }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    await apiClient.get(ENDPOINTS.SPOTS.LIST, { query: { radiusMeters: 2000, area: undefined } });
    const [getUrl, getInit] = fetchMock.mock.calls[0];
    const getHeaders = getInit?.headers as Record<string, string>;
    expect(String(getUrl)).toContain('/api/v1/spots?radiusMeters=2000');
    expect(getHeaders[API_HEADERS.REQUEST_ID]).toBeTruthy();
    expect(getHeaders[API_HEADERS.APP_VERSION]).toBe('1.2.3');
    expect(getHeaders[API_HEADERS.PLATFORM]).toBe('ios');
    expect(getHeaders.Authorization).toBe('Bearer tok-1');
    expect(getHeaders[API_HEADERS.IDEMPOTENCY_KEY]).toBeUndefined();

    await apiClient.post(ENDPOINTS.BOOKINGS.LIST, { spotId: 's1' });
    const [, postInit] = fetchMock.mock.calls[1];
    const postHeaders = postInit?.headers as Record<string, string>;
    expect(postHeaders[API_HEADERS.IDEMPOTENCY_KEY]).toBeTruthy();
  });

  it('refreshes expired access token on 401 and retries the request once', async () => {
    await appStorage.setAuthTokens('stale-token', 'valid-refresh');

    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: API_ERROR_CODES.SESSION_EXPIRED, requestId: 'r1' }), {
          status: HTTP_STATUS.UNAUTHORIZED,
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ accessToken: 'fresh-token', refreshToken: 'fresh-refresh' }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'me' }), { status: 200 }),
      );
    globalThis.fetch = fetchMock as typeof fetch;

    const result = await apiClient.get<{ id: string }>(ENDPOINTS.USERS.ME);
    expect(result).toEqual({ id: 'me' });
    expect(fetchMock).toHaveBeenCalledTimes(3);

    const retryHeaders = fetchMock.mock.calls[2][1]?.headers as Record<string, string>;
    expect(retryHeaders.Authorization).toBe('Bearer fresh-token');
  });

  it('normalizes 409 conflict into AppApiError and supports dev mock handler', async () => {
    const fetchMock = jest.fn(async () =>
      new Response(
        JSON.stringify({
          code: API_ERROR_CODES.QUOTA_EXHAUSTED,
          message: 'No bays left',
          requestId: 'req-409',
        }),
        { status: HTTP_STATUS.CONFLICT },
      ),
    );
    globalThis.fetch = fetchMock as typeof fetch;

    await expect(apiClient.post(ENDPOINTS.BOOKINGS.LIST, {})).rejects.toMatchObject({
      name: 'AppApiError',
      status: HTTP_STATUS.CONFLICT,
      code: API_ERROR_CODES.QUOTA_EXHAUSTED,
      userMessage: MESSAGES.booking.QUOTA_EXHAUSTED,
      requestId: 'req-409',
    } satisfies Partial<AppApiError>);

    registerDevMockHandler(async (path) => {
      if (path === ENDPOINTS.APP_CONFIG) {
        return { matched: true, data: { serverTime: '2026-12-20T12:00:00Z' } };
      }
      return { matched: false };
    });

    const config = await apiClient.get<{ serverTime: string }>(ENDPOINTS.APP_CONFIG);
    expect(config.serverTime).toBe('2026-12-20T12:00:00Z');
  });
});
