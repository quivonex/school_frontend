import { describe, expect, it } from 'vitest';
import type { Holiday } from '@/api/leave';
import { holidayLength, holidaysInMonth, holidaysOn, monthNameOf, monthWeeks, shiftMonth } from './calendarUtils';

const h = (id: number, from: string, to: string | null): Holiday => ({ id, school_id: 1, month: '', from_date: from, to_date: to, festival: `H${id}`, paid_holiday: true });

describe('calendar utils', () => {
  it('builds Monday-first weeks', () => {
    // 1 Nov 2026 is a Sunday: six empty cells before it.
    const weeks = monthWeeks('2026-11');
    expect(weeks[0].slice(0, 6)).toEqual([null, null, null, null, null, null]);
    expect(weeks[0][6]).toBe('2026-11-01');
    expect(weeks.flat().filter(Boolean)).toHaveLength(30);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });

  it('shifts months across years', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  });

  it('names the month of a date', () => {
    expect(monthNameOf('2026-08-15')).toBe('August');
    expect(monthNameOf('')).toBe('');
  });

  it('finds holidays on a date and in a month', () => {
    const list = [h(1, '2026-10-30', '2026-11-02'), h(2, '2026-11-14', null), h(3, '2026-12-25', '2026-12-25')];
    expect(holidaysOn('2026-11-01', list).map((x) => x.id)).toEqual([1]);
    expect(holidaysOn('2026-11-14', list).map((x) => x.id)).toEqual([2]);
    expect(holidaysInMonth('2026-11', list).map((x) => x.id)).toEqual([1, 2]);
  });

  it('counts holiday days inclusively', () => {
    expect(holidayLength(h(1, '2026-10-30', '2026-11-02'))).toBe(4);
    expect(holidayLength(h(2, '2026-11-14', null))).toBe(1);
    expect(holidayLength(h(3, '2026-11-14', '2026-11-10'))).toBe(0);
  });
});
