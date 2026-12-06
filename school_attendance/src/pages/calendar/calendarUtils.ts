/** Date helpers for the holiday calendar (local dates as "YYYY-MM-DD", no time zone shifts). */
import type { Holiday } from '@/api/leave';

export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const pad = (n: number) => String(n).padStart(2, '0');
export const isoOf = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

/** English month name of a date, as stored in the holiday's `month` field. */
export function monthNameOf(iso: string): string {
  const m = Number(iso.slice(5, 7));
  return m >= 1 && m <= 12 ? MONTH_NAMES[m - 1] : '';
}

/** Moves "YYYY-MM" by `delta` months. */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/** Weeks (Monday first) of a month; days outside the month are null. */
export function monthWeeks(month: string): Array<Array<string | null>> {
  const [y, m] = month.split('-').map(Number);
  const days = new Date(y, m, 0).getDate();
  const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const cells: Array<string | null> = [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => isoOf(y, m, i + 1))];
  while (cells.length % 7) cells.push(null);
  const weeks: Array<Array<string | null>> = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** Last day of a holiday (to_date, or from_date for a one-day holiday). */
export const holidayEnd = (h: Pick<Holiday, 'from_date' | 'to_date'>) => h.to_date || h.from_date || '';

/** Holidays covering a date. */
export function holidaysOn(date: string, holidays: Holiday[]): Holiday[] {
  return holidays.filter((h) => h.from_date && h.from_date <= date && date <= holidayEnd(h));
}

/** Holidays that overlap a month ("YYYY-MM"). */
export function holidaysInMonth(month: string, holidays: Holiday[]): Holiday[] {
  const start = `${month}-01`;
  const end = `${month}-31`;
  return holidays.filter((h) => h.from_date && h.from_date <= end && holidayEnd(h) >= start);
}

/** Number of calendar days of a holiday (inclusive). */
export function holidayLength(h: Pick<Holiday, 'from_date' | 'to_date'>): number {
  if (!h.from_date) return 0;
  const ms = new Date(`${holidayEnd(h)}T00:00:00Z`).getTime() - new Date(`${h.from_date}T00:00:00Z`).getTime();
  return ms < 0 ? 0 : Math.round(ms / 86_400_000) + 1;
}
