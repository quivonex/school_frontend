import { describe, expect, it } from 'vitest';
import { stockPeriod, usageStamp } from '@/api/inventory';
import { quantityError } from './stockRules';

describe('stock rules', () => {
  it('accepts only whole numbers for stock in', () => {
    expect(quantityError('5', 'in', 'kg', null)).toBeNull();
    expect(quantityError('2.5', 'in', 'kg', 10)).toMatch(/whole/);
    expect(quantityError('0', 'in', 'kg', 10)).toMatch(/whole/);
  });
  it('refuses use or waste above the balance, converting grams', () => {
    expect(quantityError('3', 'use', 'kg', 2)).toMatch(/Not enough/);
    expect(quantityError('1500', 'waste', 'g', 2)).toBeNull();
    expect(quantityError('2500', 'waste', 'g', 2)).toMatch(/Not enough/);
    expect(quantityError('1', 'use', 'kg', null)).toMatch(/Not enough/);
  });
  it('allows any non-negative adjustment', () => {
    expect(quantityError('0', 'set', 'kg', 5)).toBeNull();
    expect(quantityError('-1', 'set', 'kg', 5)).toMatch(/negative/);
  });
  it('maps a month to the backend codes and stamps usage', () => {
    expect(stockPeriod('2026-11')).toEqual({ month: 'Nov', year: 2026 });
    expect(usageStamp(new Date(2026, 10, 5, 14, 7, 9))).toEqual({ used_date: '05-11-2026', used_time: '02:07:09 PM' });
    expect(usageStamp(new Date(2026, 0, 1, 0, 0, 0)).used_time).toBe('12:00:00 AM');
  });
});
