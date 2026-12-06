import type { ApiResult } from './types';

/** Thrown by the API layer for any non-successful reply (or a network failure: status 0). */
export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;
  readonly code: string | null;
  readonly result: ApiResult | null;

  constructor(message: string, status: number, result: ApiResult | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = result?.fieldErrors ?? {};
    this.code = result?.code ?? null;
    this.result = result;
  }

  static fromResult(result: ApiResult): ApiError {
    return new ApiError(result.message, result.status, result);
  }
}

/** Thrown when the caller aborted the request (AbortController); callers ignore it. */
export class CancelledError extends Error {
  constructor() {
    super('Request cancelled');
    this.name = 'CancelledError';
  }
}

export function isCancelled(error: unknown): error is CancelledError {
  return error instanceof CancelledError;
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** Message to show for any thrown value. */
export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (isApiError(error)) return error.message || fallback;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
