/**
 * Pure helpers that turn the school's Time Master, Period and Break Time settings plus timetable
 * entries into a weekly grid. Nothing here changes data; it only arranges what the backend returns.
 */
import { WEEK_DAYS, WEEKDAY_CODES, type TimetableEntry, type WeekDay } from '@/api/academics';
import type { BreakTime, Period, TimeMaster } from '@/api/setup';

export type Slot =
  | { kind: 'period'; key: string; number: number; start: string; end: string }
  | { kind: 'break'; key: string; name: string; start: string; end: string };

/** "09:00:00" → "09:00" */
export const hhmm = (t: string | null | undefined) => (t ? t.slice(0, 5) : '');

/**
 * Rows of the grid: the school's periods (Period master; if empty, the periods of the Time
 * Masters) with the break times placed between them by start time.
 */
export function buildSlots(periods: Period[], timeMasters: TimeMaster[], breaks: BreakTime[]): Slot[] {
  const byNumber = new Map<number, { start: string; end: string }>();
  for (const p of periods.filter((p) => p.is_active !== false)) byNumber.set(p.period_number, { start: hhmm(p.start_time), end: hhmm(p.end_time) });
  if (byNumber.size === 0) {
    for (const tm of timeMasters) {
      for (const p of tm.periods ?? []) if (!byNumber.has(p.period_number)) byNumber.set(p.period_number, { start: hhmm(p.start_time), end: hhmm(p.end_time) });
    }
  }
  const slots: Slot[] = Array.from(byNumber.entries()).map(([number, t]) => ({ kind: 'period', key: `p${number}`, number, ...t }));
  const seen = new Set<string>();
  for (const b of breaks) {
    const id = `${b.name}|${hhmm(b.start_break)}`;
    if (seen.has(id)) continue;
    seen.add(id);
    slots.push({ kind: 'break', key: `b${b.id}`, name: b.name || 'Break', start: hhmm(b.start_break), end: hhmm(b.end_break) });
  }
  return slots.sort(compareSlots);
}

/** By start time; at the same time a period comes before a break; periods by number. */
function compareSlots(a: Slot, b: Slot): number {
  const byTime = (a.start || '99').localeCompare(b.start || '99');
  if (byTime !== 0) return byTime;
  if (a.kind !== b.kind) return a.kind === 'period' ? -1 : 1;
  return a.kind === 'period' && b.kind === 'period' ? a.number - b.number : 0;
}

/** Period numbers that appear in entries but not in the settings, so no entry is hidden. */
export function addMissingPeriods(slots: Slot[], entries: TimetableEntry[]): Slot[] {
  const known = new Set(slots.filter((s) => s.kind === 'period').map((s) => (s as Extract<Slot, { kind: 'period' }>).number));
  const extra: Slot[] = [];
  for (const e of entries) {
    const n = e.period_detail?.period_number;
    if (n && !known.has(n)) {
      known.add(n);
      extra.push({ kind: 'period', key: `p${n}`, number: n, start: hhmm(e.period_detail?.start_time), end: hhmm(e.period_detail?.end_time) });
    }
  }
  return extra.length ? [...slots, ...extra].sort(compareSlots) : slots;
}

/** Days shown: those with an active Time Master (if any are set up), plus any day that has entries. Default Monday–Saturday. */
export function buildDays(timeMasters: TimeMaster[], entries: TimetableEntry[] = []): WeekDay[] {
  const set = new Set<WeekDay>();
  for (const tm of timeMasters) if (tm.is_active !== false && WEEKDAY_CODES[tm.weekday]) set.add(WEEKDAY_CODES[tm.weekday]);
  if (set.size === 0) WEEK_DAYS.slice(0, 6).forEach((d) => set.add(d));
  for (const e of entries) if ((WEEK_DAYS as readonly string[]).includes(e.day)) set.add(e.day as WeekDay);
  return WEEK_DAYS.filter((d) => set.has(d));
}

/** Time of a period on a given weekday: the day's Time Master if it has the period, else the slot time. */
export function periodTime(day: WeekDay, number: number, timeMasters: TimeMaster[], fallback: { start: string; end: string }) {
  const code = Object.keys(WEEKDAY_CODES).find((c) => WEEKDAY_CODES[c] === day);
  const tm = timeMasters.find((t) => t.weekday === code && t.is_active !== false);
  const p = tm?.periods?.find((x) => x.period_number === number);
  return p ? { start: hhmm(p.start_time), end: hhmm(p.end_time) } : fallback;
}

export const cellKey = (day: string, period: number) => `${day}|${period}`;

/** day|period → entries (more than one means a clash, e.g. in a teacher's timetable). */
export function indexEntries<T extends TimetableEntry>(entries: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const e of entries) {
    const n = e.period_detail?.period_number;
    if (!n) continue;
    const key = cellKey(e.day, n);
    map.set(key, [...(map.get(key) ?? []), e]);
  }
  return map;
}

/**
 * Other classes where the teacher already has the same day and period (same school year).
 * Period numbers are the school's own, so the same number means the same time.
 */
export function teacherClashes(
  teacherEntries: TimetableEntry[],
  day: string,
  period: number,
  classroom: number,
  sameYear: (classroomId: number) => boolean,
): TimetableEntry[] {
  return teacherEntries.filter((e) => e.day === day && e.period_detail?.period_number === period && e.classroom !== classroom && sameYear(e.classroom));
}
