/**
 * The single HTTP client. Every module calls `api.post/get/...`, which:
 *  - sends the access token as "Authorization: Bearer ..."
 *  - on a 401 refreshes the tokens once (one refresh at a time, also across tabs) and retries
 *  - turns every reply into an ApiResult and throws ApiError when it is not successful
 */
import axios, { type AxiosRequestConfig, type AxiosResponse } from 'axios';
import { env } from '@/config/env';
import { tokenStorage } from '@/auth/tokenStorage';
import { ApiError, CancelledError } from './errors';
import { defaultMessage, normalizeResponse } from './normalize';
import type { ApiResult, TokenPair } from './types';

export interface RequestOptions extends Omit<AxiosRequestConfig, 'url' | 'method' | 'data'> {
  /** Do not send the access token (login, forgot password). */
  anonymous?: boolean;
  /** Do not try to refresh on 401 (the refresh call itself). */
  skipRefresh?: boolean;
  /** Return the result instead of throwing when the reply is not successful. */
  allowError?: boolean;
}

export const http = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: env.timeoutMs,
  headers: { Accept: 'application/json' },
});

/** Called once the session cannot be recovered (refresh failed). Set by AuthProvider. */
let onSessionExpired: (() => void) | null = null;
export function setSessionExpiredHandler(handler: (() => void) | null): void {
  onSessionExpired = handler;
}

/** Removes a leading slash so URLs match the backend table ("auth/login/"). */
export function endpoint(url: string): string {
  return url.replace(/^\/+/, '');
}

async function rawSend(url: string, config: AxiosRequestConfig, options: RequestOptions): Promise<AxiosResponse> {
  const headers: Record<string, string> = { ...((config.headers as Record<string, string>) ?? {}) };
  const token = tokenStorage.getAccess();
  if (token && !options.anonymous) headers.Authorization = `Bearer ${token}`;
  return http.request({ ...config, url: endpoint(url), headers, validateStatus: () => true });
}

// ---------------------------------------------------------------- token refresh
let refreshing: Promise<boolean> | null = null;

async function doRefresh(): Promise<boolean> {
  const refresh = tokenStorage.getRefresh(); // read inside the lock: another tab may have rotated it
  if (!refresh) return false;
  try {
    const response = await http.post('auth/token/refresh/', { refresh_token: refresh }, { validateStatus: () => true });
    const result = normalizeResponse<TokenPair>(response.status, response.data);
    if (result.ok && result.data?.access_token) {
      tokenStorage.setTokens(result.data.access_token, result.data.refresh_token || refresh);
      return true;
    }
    // Another tab may have refreshed with the same token a moment ago: adopt its token if it changed.
    const latest = tokenStorage.getRefresh();
    if (latest && latest !== refresh) return doRefresh();
    return false;
  } catch {
    return false; // network failure: keep the session, the next call will try again
  }
}

/** Refreshes the tokens. Concurrent callers share one request; tabs take turns via the Web Locks API. */
export function refreshTokens(): Promise<boolean> {
  if (!refreshing) {
    const run = () => doRefresh();
    const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
    // Await the lock result to flatten the callback promise in the DOM typings.
    refreshing = (async () => (locks ? await locks.request('school-token-refresh', run) : await run()))().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

// ---------------------------------------------------------------- requests
async function request<T>(
  method: AxiosRequestConfig['method'],
  url: string,
  data: unknown,
  options: RequestOptions = {},
): Promise<ApiResult<T>> {
  const { anonymous, skipRefresh, allowError, ...axiosConfig } = options;
  const config: AxiosRequestConfig = { ...axiosConfig, method, data };
  const flags = { anonymous, skipRefresh, allowError };

  let response: AxiosResponse;
  try {
    response = await rawSend(url, config, flags);
    if (response.status === 401 && !anonymous && !skipRefresh && tokenStorage.getRefresh()) {
      if (await refreshTokens()) {
        response = await rawSend(url, config, flags);
      } else {
        tokenStorage.clear();
        onSessionExpired?.();
      }
    }
  } catch (error) {
    // A request cancelled by the caller (AbortController) is not a failure to report.
    if (axios.isCancel(error)) throw new CancelledError();
    const timedOut = axios.isAxiosError(error) && error.code === 'ECONNABORTED';
    const message = timedOut ? 'The server took too long to answer. Please try again.' : defaultMessage(0);
    throw new ApiError(message, 0);
  }

  const body = await readBody(response);
  const result = normalizeResponse<T>(response.status, body);
  if (!result.ok && !allowError) throw ApiError.fromResult(result as ApiResult);
  return result;
}

/** Blob replies (PDF downloads) that carry a JSON error are decoded so the message can be shown. */
async function readBody(response: AxiosResponse): Promise<unknown> {
  const body = response.data;
  if (typeof Blob !== 'undefined' && body instanceof Blob && response.status >= 400) {
    try {
      return JSON.parse(await body.text());
    } catch {
      return null;
    }
  }
  return body;
}

export const api = {
  get: <T = unknown>(url: string, options?: RequestOptions) => request<T>('GET', url, undefined, options),
  post: <T = unknown>(url: string, data?: unknown, options?: RequestOptions) =>
    request<T>('POST', url, data ?? {}, options),
  put: <T = unknown>(url: string, data?: unknown, options?: RequestOptions) => request<T>('PUT', url, data, options),
  patch: <T = unknown>(url: string, data?: unknown, options?: RequestOptions) =>
    request<T>('PATCH', url, data, options),
  delete: <T = unknown>(url: string, data?: unknown, options?: RequestOptions) =>
    request<T>('DELETE', url, data, options),
  /** Sends a multipart form (files). Values that are null/undefined are left out. */
  upload: <T = unknown>(url: string, fields: Record<string, unknown>, options?: RequestOptions) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) {
      if (value === null || value === undefined) continue;
      if (value instanceof Blob) form.append(key, value);
      else if (Array.isArray(value)) value.forEach((item) => form.append(key, item instanceof Blob ? item : String(item)));
      else form.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
    }
    return request<T>('POST', url, form, options);
  },
};
