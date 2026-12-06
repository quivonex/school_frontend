import { describe, expect, it } from 'vitest';
import type { TimetableEntry } from '@/api/academics';
import type { BreakTime, Period, TimeMaster } from '@/api/setup';
import { addMissingPeriods, buildDays, buildSlots, indexEntries, periodTime, teacherClashes } from './gridLayout';

const periods: Period[] = [
  { id: 1, school: 1, period_number: 1, start_time: '08:00:00', end_time: '08:40:00', is_active: true },
  { id: 2, school: 1, period_number: 2, start_time: '08:40:00', end_time: '09:20:00', is_active: true },
  { id: 3, school: 1, period_number: 3, start_time: '09:40:00', end_time: '10:20:00', is_active: true },
];
const breaks: BreakTime[] = [{ id: 7, school: 1, name: 'Short break', start_break: '09:20:00', end_break: '09:40:00', break_number: 1 }];
const tm = (weekday: string, extra: Partial<TimeMaster> = {}): TimeMaster => ({
  id: 1, school: 1, weekday, weekday_display: weekday, periods: null, break_time: [], start_time: '08:00', end_time: '13:00', is_active: true, ...extra,
});
const entry = (id: number, day: string, period: number, classroom = 10): TimetableEntry => ({
  id, classroom, teacher_subject: 1, day, period_detail: { period_number: period }, is_active: true, flag: true,
});

describe('timetable grid', () => {
  it('orders periods and places breaks between them by time', () => {
    const slots = buildSlots(periods, [], breaks);
    expect(slots.map((s) => (s.kind === 'break' ? 'B' : s.number))).toEqual([1, 2, 'B', 3]);
    expect(slots[0]).toMatchObject({ start: '08:00', end: '08:40' });
  });

  it('falls back to Time Master periods when no Period master exists', () => {
    const slots = buildSlots([], [tm('MON', { periods: [{ period_number: 1, start_time: '07:30', end_time: '08:10' }] })], []);
    expect(slots).toHaveLength(1);
    expect(slots[0]).toMatchObject({ kind: 'period', number: 1, start: '07:30' });
  });

  it('adds periods used by entries but missing from the settings', () => {
    const slots = addMissingPeriods(buildSlots(periods, [], []), [entry(1, 'Monday', 8)]);
    expect(slots.some((s) => s.kind === 'period' && s.number === 8)).toBe(true);
  });

  it('shows the days of active Time Masters, plus days that have entries', () => {
    expect(buildDays([])).toEqual(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']);
    expect(buildDays([tm('MON'), tm('TUE'), tm('WED', { is_active: false })])).toEqual(['Monday', 'Tuesday']);
    expect(buildDays([tm('MON')], [entry(1, 'Sunday', 1)])).toEqual(['Monday', 'Sunday']);
  });

  it('uses the weekday Time Master time for a period when it differs', () => {
    const masters = [tm('SAT', { periods: [{ period_number: 1, start_time: '07:00:00', end_time: '07:30:00' }] })];
    expect(periodTime('Saturday', 1, masters, { start: '08:00', end: '08:40' })).toEqual({ start: '07:00', end: '07:30' });
    expect(periodTime('Monday', 1, masters, { start: '08:00', end: '08:40' })).toEqual({ start: '08:00', end: '08:40' });
  });

  it('indexes entries by day and period and finds a teacher busy in another class', () => {
    const entries = [entry(1, 'Monday', 1, 10), entry(2, 'Monday', 1, 11), entry(3, 'Tuesday', 2, 11)];
    expect(indexEntries(entries).get('Monday|1')).toHaveLength(2);
    const clashes = teacherClashes(entries, 'Monday', 1, 10, () => true);
    expect(clashes.map((e) => e.id)).toEqual([2]);
    expect(teacherClashes(entries, 'Monday', 1, 10, (c) => c !== 11)).toHaveLength(0);
  });
});
