import { describe, expect, it } from 'vitest';
import { leaveDays } from './leave';

describe('leaveDays', () => {
  it('counts calendar days inclusively', () => {
    expect(leaveDays('2026-11-02', '2026-11-02')).toBe(1);
    expect(leaveDays('2026-11-28', '2026-12-02')).toBe(5);
  });
  it('is 0 for an invalid range', () => {
    expect(leaveDays('2026-11-05', '2026-11-02')).toBe(0);
    expect(leaveDays('', '2026-11-02')).toBe(0);
  });
});
