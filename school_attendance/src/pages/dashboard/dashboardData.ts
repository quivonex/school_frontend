/**
 * Dashboard helpers. There is no dashboard or statistics endpoint in the backend, so every
 * number comes from an authorized list endpoint:
 *  - counts use the backend's opt-in pagination (page=1, page_size=1) and read `pagination.count`,
 *    which is the full count of the filtered query, not a page;
 *  - lists that are already complete (no paging) are counted directly.
 * A widget whose call fails shows "–" with the reason; it never shows a guessed number.
 */
import type { ApiResult } from '@/api/types';
import { errorMessage } from '@/api/errors';

/** One page of size 1: enough to read the total count. */
export const COUNT_PAGE = { page: 1, page_size: 1 } as const;

/** Total rows of a list reply: the pagination count when present, otherwise the list length. */
export function countOf(result: Pick<ApiResult<unknown>, 'pagination' | 'data'>): number {
  if (result.pagination) return result.pagination.count;
  return Array.isArray(result.data) ? result.data.length : 0;
}

export type Settled<T> = { ok: true; value: T } | { ok: false; error: string };

/** Runs one dashboard call; failures become a message instead of breaking the whole page. */
export async function settle<T>(promise: Promise<T>): Promise<Settled<T>> {
  try {
    return { ok: true, value: await promise };
  } catch (err) {
    return { ok: false, error: errorMessage(err) };
  }
}

/** Value to display for a settled number (or anything else). */
export function shown<T>(s: Settled<T> | undefined, format: (v: T) => string | number = (v) => String(v)): string | number {
  if (!s) return '…';
  return s.ok ? format(s.value) : '–';
}

/** English weekday name of a date, as the timetable stores it ("Monday"). */
export function weekdayOf(date = new Date()): string {
  return date.toLocaleDateString('en-US', { weekday: 'long' });
}

/** Items dated today or later, soonest first, at most `limit`. */
export function upcoming<T>(rows: T[], dateOf: (row: T) => string | null | undefined, today: string, limit = 5): T[] {
  return rows
    .filter((r) => {
      const d = dateOf(r);
      return !!d && d.slice(0, 10) >= today;
    })
    .sort((a, b) => String(dateOf(a)).localeCompare(String(dateOf(b))))
    .slice(0, limit);
}

/** Newest first, at most `limit`. */
export function latest<T>(rows: T[], dateOf: (row: T) => string | null | undefined, limit = 4): T[] {
  return rows
    .slice()
    .sort((a, b) => String(dateOf(b) ?? '').localeCompare(String(dateOf(a) ?? '')))
    .slice(0, limit);
}
