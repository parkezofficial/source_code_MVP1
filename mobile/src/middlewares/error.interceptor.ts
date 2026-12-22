import { API_ERROR_CODES, HTTP_STATUS, UNKNOWN_REQUEST_ID } from '@/constants/ConstantsDomain';
import { MESSAGES, resolveApiErrorMessage } from '@/constants/ConstantsMessages';
import type { ApiError } from '@/types/TypesApi';

export class AppApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId: string;
  readonly userMessage: string;
  readonly details?: Record<string, unknown>;
  readonly apiError: ApiError;

  constructor(params: {
    status: number;
    apiError: ApiError;
    userMessage: string;
  }) {
    super(params.userMessage);
    this.name = 'AppApiError';
    this.status = params.status;
    this.code = params.apiError.code;
    this.requestId = params.apiError.requestId;
    this.userMessage = params.userMessage;
    this.details = params.apiError.details;
    this.apiError = params.apiError;
  }
}

export type ErrorReporter = (error: AppApiError) => void;

let registeredReporter: ErrorReporter | null = null;

/**
 * Registers an external crash/error reporter (e.g. Sentry) for unexpected/5xx API failures.
 */
export function registerErrorReporter(reporter: ErrorReporter | null): void {
  registeredReporter = reporter;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readStringField(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

export interface NormalizeApiErrorInput {
  status?: number;
  payload?: unknown;
  fallbackRequestId?: string;
  isOffline?: boolean;
  isTimeout?: boolean;
}

/**
 * Normalizes HTTP, network, and timeout failures into a structured `AppApiError`
 * backed by `MESSAGES` / `resolveApiErrorMessage()`. Never logs PII.
 */
export function normalizeApiError({
  status = 0,
  payload,
  fallbackRequestId = UNKNOWN_REQUEST_ID,
  isOffline = false,
  isTimeout = false,
}: NormalizeApiErrorInput): AppApiError {
  const record = isRecord(payload) ? payload : {};

  let code = readStringField(record, 'code');
  if (!code) {
    if (isOffline) {
      code = API_ERROR_CODES.NETWORK_OFFLINE;
    } else if (isTimeout) {
      code = API_ERROR_CODES.REQUEST_TIMEOUT;
    } else if (status === HTTP_STATUS.UNAUTHORIZED) {
      code = API_ERROR_CODES.SESSION_EXPIRED;
    } else {
      code = API_ERROR_CODES.UNKNOWN_ERROR;
    }
  }

  const requestId = readStringField(record, 'requestId') ?? fallbackRequestId;
  const rawMessage = readStringField(record, 'message') ?? MESSAGES.network.GENERIC_ERROR;
  const details = isRecord(record.details) ? record.details : undefined;

  const apiError: ApiError = {
    code,
    message: rawMessage,
    requestId,
    ...(details ? { details } : {}),
  };

  const userMessage = resolveApiErrorMessage(apiError);
  const appError = new AppApiError({ status, apiError, userMessage });

  if (status >= HTTP_STATUS.INTERNAL_SERVER_ERROR || (status === 0 && !isOffline && !isTimeout)) {
    if (registeredReporter) {
      registeredReporter(appError);
    }
    if (__DEV__) {
      console.warn('[API Error]', {
        status: appError.status,
        code: appError.code,
        requestId: appError.requestId,
      });
    }
  }

  return appError;
}
