import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { API_CONFIG } from '@/constants/ConstantsApi';
import { API_HEADERS, HTTP_METHODS, HTTP_STATUS } from '@/constants/ConstantsDomain';
import {
  attachAuthHeader,
  refreshAccessTokenWithMutex,
  type AuthTokenPair,
} from '@/middlewares/auth.interceptor';
import { normalizeApiError } from '@/middlewares/error.interceptor';
import { ENDPOINTS } from '@/services/api/endpoints';

export type HttpMethod = (typeof HTTP_METHODS)[keyof typeof HTTP_METHODS];

export interface ApiRequestOptions {
  method?: HttpMethod;
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  headers?: Record<string, string>;
  requiresAuth?: boolean;
  idempotencyKey?: string;
  timeoutMs?: number;
}

export type DevMockHandler = (
  path: string,
  options: ApiRequestOptions,
) => Promise<{ matched: boolean; data?: unknown }>;

const MUTATION_METHODS = new Set<HttpMethod>([
  HTTP_METHODS.POST,
  HTTP_METHODS.PUT,
  HTTP_METHODS.PATCH,
  HTTP_METHODS.DELETE,
]);

let devMockHandler: DevMockHandler | null = null;

/**
 * Registers a `__DEV__`-only mock responder. Always ignored in production builds
 * so mock fixtures are tree-shaken out of release bundles.
 */
export function registerDevMockHandler(handler: DevMockHandler | null): void {
  if (__DEV__) {
    devMockHandler = handler;
  }
}

export function isMockApiEnabled(): boolean {
  if (!__DEV__) return false;
  return process.env.EXPO_PUBLIC_USE_MOCK_API !== API_CONFIG.ENV_FLAG_FALSE;
}

export function getApiBaseUrl(): string {
  return process.env.EXPO_PUBLIC_API_URL ?? API_CONFIG.DEFAULT_BASE_URL;
}

export function createUuid(): string {
  const randomUuid = globalThis.crypto?.randomUUID?.();
  if (randomUuid) return randomUuid;

  return API_CONFIG.UUID_V4_TEMPLATE.replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const value = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined>,
): string {
  const base = getApiBaseUrl().replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${base}${normalizedPath}`;

  if (!query) return url;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      params.append(key, String(value));
    }
  }
  const qs = params.toString();
  return qs.length > 0 ? `${url}?${qs}` : url;
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === HTTP_STATUS.NO_CONTENT) return undefined;
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === API_CONFIG.ABORT_ERROR_NAME;
}

function getAppVersion(): string {
  return Constants.expoConfig?.version ?? API_CONFIG.DEFAULT_APP_VERSION;
}

async function refreshViaApi(refreshToken: string): Promise<AuthTokenPair> {
  const response = await fetch(buildUrl(ENDPOINTS.AUTH.REFRESH), {
    method: HTTP_METHODS.POST,
    headers: {
      [API_HEADERS.CONTENT_TYPE]: API_HEADERS.JSON_CONTENT_TYPE,
      [API_HEADERS.ACCEPT]: API_HEADERS.JSON_CONTENT_TYPE,
      [API_HEADERS.REQUEST_ID]: createUuid(),
      [API_HEADERS.APP_VERSION]: getAppVersion(),
      [API_HEADERS.PLATFORM]: Platform.OS,
    },
    body: JSON.stringify({ refreshToken }),
  });

  const payload = await parseResponseBody(response);
  if (!response.ok) {
    throw normalizeApiError({ status: response.status, payload });
  }

  return payload as AuthTokenPair;
}

async function executeFetch<T>(
  path: string,
  options: ApiRequestOptions,
  hasRetriedAuth: boolean,
): Promise<T> {
  const method = options.method ?? HTTP_METHODS.GET;
  const requestId = createUuid();
  const isMutation = MUTATION_METHODS.has(method);

  if (__DEV__ && devMockHandler && isMockApiEnabled()) {
    const mockResult = await devMockHandler(path, options);
    if (mockResult.matched) {
      return mockResult.data as T;
    }
  }

  let headers: Record<string, string> = {
    [API_HEADERS.ACCEPT]: API_HEADERS.JSON_CONTENT_TYPE,
    [API_HEADERS.REQUEST_ID]: requestId,
    [API_HEADERS.APP_VERSION]: getAppVersion(),
    [API_HEADERS.PLATFORM]: Platform.OS,
    ...(options.body !== undefined
      ? { [API_HEADERS.CONTENT_TYPE]: API_HEADERS.JSON_CONTENT_TYPE }
      : {}),
    ...(isMutation
      ? { [API_HEADERS.IDEMPOTENCY_KEY]: options.idempotencyKey ?? createUuid() }
      : {}),
    ...options.headers,
  };

  if (options.requiresAuth !== false) {
    headers = await attachAuthHeader(headers);
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? API_CONFIG.DEFAULT_TIMEOUT_MS;
  const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw normalizeApiError({ isTimeout: true, fallbackRequestId: requestId });
    }
    throw normalizeApiError({ isOffline: true, fallbackRequestId: requestId });
  } finally {
    clearTimeout(timeoutHandle);
  }

  if (
    response.status === HTTP_STATUS.UNAUTHORIZED &&
    options.requiresAuth !== false &&
    !hasRetriedAuth
  ) {
    const refreshedAccessToken = await refreshAccessTokenWithMutex(refreshViaApi);
    if (refreshedAccessToken) {
      return executeFetch<T>(path, options, true);
    }
  }

  const payload = await parseResponseBody(response);
  if (!response.ok) {
    throw normalizeApiError({
      status: response.status,
      payload,
      fallbackRequestId: requestId,
    });
  }

  return payload as T;
}

export const apiClient = {
  request<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
    return executeFetch<T>(path, options, false);
  },
  get<T>(
    path: string,
    options: Omit<ApiRequestOptions, 'method' | 'body'> = {},
  ): Promise<T> {
    return executeFetch<T>(path, { ...options, method: HTTP_METHODS.GET }, false);
  },
  post<T>(
    path: string,
    body?: unknown,
    options: Omit<ApiRequestOptions, 'method' | 'body'> = {},
  ): Promise<T> {
    return executeFetch<T>(path, { ...options, method: HTTP_METHODS.POST, body }, false);
  },
  put<T>(
    path: string,
    body?: unknown,
    options: Omit<ApiRequestOptions, 'method' | 'body'> = {},
  ): Promise<T> {
    return executeFetch<T>(path, { ...options, method: HTTP_METHODS.PUT, body }, false);
  },
  patch<T>(
    path: string,
    body?: unknown,
    options: Omit<ApiRequestOptions, 'method' | 'body'> = {},
  ): Promise<T> {
    return executeFetch<T>(path, { ...options, method: HTTP_METHODS.PATCH, body }, false);
  },
  delete<T>(
    path: string,
    options: Omit<ApiRequestOptions, 'method'> = {},
  ): Promise<T> {
    return executeFetch<T>(path, { ...options, method: HTTP_METHODS.DELETE }, false);
  },
};
