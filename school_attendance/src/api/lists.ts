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
  if (result.ok) return listData<T>(result);
  if (isEmptyListReply(result)) return [];
  throw ApiError.fromResult(result as ApiResult);
}

/** Only explicit legacy 'no rows' replies count as empty; a missing URL or parent does not. */
export function isEmptyListReply(result: ApiResult): boolean {
  if (result.status !== 404 || !result.raw || typeof result.raw !== 'object' || Array.isArray(result.raw)) return false;
  const raw = result.raw as Record<string, unknown>;
  if (result.code === 'empty_list') return true;
  const message = [raw.message, raw.msg, raw.error].find((v): v is string => typeof v === 'string');
  if (!message) return false;
  return /^no (?:[\w-]+ )*(?:records?|entries|data|teachers|students|drivers|buses|timetables|homework|structures|policies|attendance|assignments|categories|books|issues|routes|stops|staff|holidays|years|menus|notifications|applications|subjects|events|schools|trusts|logs|stock|payments|installments|visitors|donations|tours|history|results|details)(?: [\w-]+)* (?:found|available|exist)(?:\b|\.)/i.test(message.trim())
    || /^no (?:buses|students|teachers) assigned\b/i.test(message.trim())
    || /^no (?:records?|data) (?:for|to display)\b/i.test(message.trim());
}

/** Decode list envelopes without accidentally rendering an error/metadata object as a row. */
export function listData<T>(result: ApiResult): T[] {
  const data = result.data;
  if (Array.isArray(data)) return data as T[];
  if (data === null || data === undefined || data === '') return [];
  if (typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    for (const key of ['results', 'records', 'students', 'teachers', 'items']) {
      if (Array.isArray(obj[key])) return obj[key] as T[];
    }
    if ('id' in obj || 'pk' in obj) return [data as T];
  }
  throw new ApiError('Unexpected list response from the server.', result.status, result);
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
