import { describe, expect, it } from 'vitest';
import { countOf, latest, settle, shown, upcoming, weekdayOf } from './dashboardData';

describe('dashboard data', () => {
  it('counts from the pagination block, not from the page', () => {
    expect(countOf({ pagination: { count: 1234, page: 1, page_size: 1, total_pages: 1234 }, data: [{}] })).toBe(1234);
    expect(countOf({ pagination: null, data: [1, 2, 3] })).toBe(3);
    expect(countOf({ pagination: null, data: null })).toBe(0);
  });

  it('turns failures into a dash instead of a number', async () => {
    const bad = await settle(Promise.reject(new Error('Forbidden')));
    expect(bad).toEqual({ ok: false, error: 'Forbidden' });
    expect(shown(bad)).toBe('–');
    expect(shown(await settle(Promise.resolve(7)))).toBe('7');
    expect(shown(undefined)).toBe('…');
  });

  it('keeps upcoming items from today and sorts them', () => {
    const rows = [{ d: '2026-12-05' }, { d: '2026-11-29' }, { d: '2026-11-30' }, { d: null }];
    expect(upcoming(rows, (r) => r.d, '2026-11-30').map((r) => r.d)).toEqual(['2026-11-30', '2026-12-05']);
    expect(latest(rows, (r) => r.d, 2).map((r) => r.d)).toEqual(['2026-12-05', '2026-11-30']);
  });

  it('names the weekday as the timetable does', () => {
    expect(weekdayOf(new Date(2026, 10, 30))).toBe('Monday');
  });
});
