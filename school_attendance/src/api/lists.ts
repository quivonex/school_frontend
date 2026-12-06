/**
 * Helpers for list endpoints.
 * Several backend list views answer 404 ("No ... records found") when the list is empty;
 * listOrEmpty() turns that into an empty list so screens show their empty state.
 */
import { api, type RequestOptions } from './client';
import { ApiError } from './errors';
import type { ApiResult } from './types';

export async function listOrEmpty<T>(url: string, body: unknown = {}, options: RequestOptions = {}): Promise<T[]> {
  const result = await api.post<T[] | T>(url, body, { ...options, allowError: true });
  if (result.ok) return toArray<T>(result.data);
  if (result.status === 404) return [];
  throw ApiError.fromResult(result as ApiResult);
}

/** Some views return one object inside a list ("data": [obj]); this always gives an array. */
export function toArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value === null || value === undefined || value === '') return [];
  return [value as T];
}

/** For views that return {"data": [obj]} for a single record. */
export function first<T>(value: unknown): T {
  return (Array.isArray(value) ? value[0] : value) as T;
}

/** Drops empty values so optional fields are not sent as "" (FKs and numbers would fail). */
export function compact<T extends Record<string, unknown>>(values: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [key, value] of Object.entries(values)) {
    if (value === '' || value === undefined || value === null) continue;
    (out as Record<string, unknown>)[key] = value;
  }
  return out;
}
