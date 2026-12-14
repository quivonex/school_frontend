/**
 * The backend apps reply in different formats, for example:
 *   {status: 'success' | 'error', msg, data, error}         (accounts, bus, items)
 *   {status: true | false, message, data, error}            (school_profile, feeStucture)
 *   {success: true | false, message, data}                  (school_homework)
 *   {detail: '...'}                                         (DRF errors: 401 / 403 / 404 / 429)
 *   [ ... ] or {count, page, page_size, total_pages, results} (plain / paginated lists)
 * normalizeResponse() turns all of them into one ApiResult.
 */
import type { ApiResult, Pagination } from './types';

type Dict = Record<string, unknown>;

const DEFAULT_MESSAGES: Record<number, string> = {
  0: 'Cannot reach the server. Check your connection and try again.',
  400: 'Please check the details and try again.',
  401: 'Your session has ended. Please log in again.',
  403: 'You do not have permission to do this.',
  404: 'The requested record was not found.',
  405: 'This action is not supported.',
  408: 'The server took too long to answer. Please try again.',
  409: 'This conflicts with existing data. Reload and try again.',
  413: 'The file is too large.',
  429: 'Too many requests. Please wait a moment and try again.',
  500: 'Something went wrong on the server. Please try again later.',
  502: 'The server is not reachable right now.',
  503: 'The service is temporarily unavailable.',
  504: 'The server took too long to answer. Please try again.',
};

export function defaultMessage(status: number): string {
  if (DEFAULT_MESSAGES[status]) return DEFAULT_MESSAGES[status];
  if (status >= 500) return DEFAULT_MESSAGES[500];
  if (status >= 400) return DEFAULT_MESSAGES[400];
  return '';
}

/** True for exception text rather than a message written for users. */
export function looksTechnical(text: string): boolean {
  return (
    text.length > 300 ||
    /traceback|exception|errno|integrityerror|doesnotexist|keyerror|typeerror|valueerror|attributeerror|sql|\.py\b|line \d+|<html|<!doctype/i.test(text)
  );
}

function isDict(value: unknown): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function firstText(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (Array.isArray(value)) {
    for (const item of value) {
      const text = firstText(item);
      if (text) return text;
    }
  }
  if (isDict(value)) {
    for (const item of Object.values(value)) {
      const text = firstText(item);
      if (text) return text;
    }
  }
  return null;
}

/** Serializer errors look like {field: ['msg', ...]} (possibly nested). */
function looksLikeFieldErrors(value: unknown): value is Dict {
  if (!isDict(value)) return false;
  const entries = Object.values(value);
  return (
    entries.length > 0 &&
    entries.every(
      (v) =>
        (Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'string' || isDict(x))) ||
        typeof v === 'string' ||
        (isDict(v) && looksLikeFieldErrors(v)),
    )
  );
}

export function extractFieldErrors(value: unknown): Record<string, string> {
  // Some views wrap the serializer errors in a list: {"errors": [{"field": ["msg"]}]}
  if (Array.isArray(value) && value.length === 1 && isDict(value[0])) value = value[0];
  if (!looksLikeFieldErrors(value)) return {};
  const result: Record<string, string> = {};
  for (const [key, item] of Object.entries(value)) {
    const text = firstText(item);
    if (!text) continue;
    const field = key === 'non_field_errors' || key === '__all__' ? '_form' : key;
    result[field] = text;
  }
  return result;
}

function readPagination(value: unknown): Pagination | null {
  if (!isDict(value)) return null;
  const inner = isDict(value.data) ? value.data : null;
  const source = isDict(value.pagination) ? value.pagination : inner && isDict(inner.pagination) ? inner.pagination : value;
  const { count, page, page_size: pageSize, total_pages: totalPages } = source as Dict;
  if ([count, page, pageSize, totalPages].every((n) => typeof n === 'number')) {
    return {
      count: count as number,
      page: page as number,
      page_size: pageSize as number,
      total_pages: totalPages as number,
    };
  }
  return null;
}

export function normalizeResponse<T = unknown>(httpStatus: number, body: unknown): ApiResult<T> {
  const httpOk = httpStatus >= 200 && httpStatus < 300;
  const dict = isDict(body) ? body : null;

  // Application-level failure flags (some views answer 200 with status false).
  const flaggedError =
    dict !== null &&
    (dict.status === false ||
      dict.status === 'error' ||
      dict.status === 'failed' ||
      dict.success === false);
  const htmlReply = typeof body === 'string' && /^\s*(?:<!doctype html|<html\b)/i.test(body);
  const ok = httpOk && !flaggedError && !htmlReply;

  let data: unknown = body;
  if (dict) {
    if ('data' in dict) data = dict.data;
    else if (Array.isArray(dict.results)) data = dict.results;
    if (isDict(data) && Array.isArray(data.results) && readPagination(dict)) data = data.results;
  }

  let fieldErrors: Record<string, string> = {};
  let code: string | null = null;
  if (!ok && dict) {
    for (const key of ['error', 'errors', 'details', 'data']) {
      const found = extractFieldErrors(dict[key]);
      if (Object.keys(found).length) {
        fieldErrors = found;
        break;
      }
    }
    // A plain DRF validation error is the field map itself: {"field": ["msg"]}
    if (!Object.keys(fieldErrors).length && !('detail' in dict) && !('msg' in dict) && !('message' in dict)) {
      fieldErrors = extractFieldErrors(dict);
    }
    if (typeof dict.error === 'string' && /^[a-z_]+$/.test(dict.error)) code = dict.error;
    else if (typeof dict.code === 'string') code = dict.code;
  }

  let message = '';
  if (dict) {
    for (const key of ['msg', 'message', 'detail']) {
      const text = firstText(dict[key]);
      if (text) {
        message = text;
        break;
      }
    }
    if (!message && !ok && typeof dict.error === 'string' && !code) message = dict.error;
  }
  if (!ok && (!message || /^validation failed\.?$/i.test(message)) && fieldErrors._form) {
    message = fieldErrors._form;
  }
  if (!message && !ok) message = firstText(Object.values(fieldErrors)) || defaultMessage(httpStatus) || 'Unexpected response from the server.';
  // Server errors must not show exception text (stack traces, SQL, file paths) to users.
  if (!ok && httpStatus >= 500 && looksTechnical(message)) message = defaultMessage(httpStatus);

  return {
    ok,
    status: httpStatus,
    message,
    data: data as T,
    fieldErrors,
    code,
    pagination: readPagination(dict),
    raw: body,
  };
}
