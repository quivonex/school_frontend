import { beforeEach, describe, expect, it } from 'vitest';
import { deductionIds, salaryIds } from './recordIds';

describe('remembered record ids', () => {
  beforeEach(() => localStorage.clear());
  it('stores salary ids per teacher and year', () => {
    expect(salaryIds.get(5, 2026)).toBeNull();
    salaryIds.set(5, 2026, 41);
    salaryIds.set(5, 2025, 12);
    expect(salaryIds.get(5, 2026)).toBe(41);
    expect(salaryIds.get(6, 2026)).toBeNull();
    salaryIds.remove(5, 2026);
    expect(salaryIds.get(5, 2026)).toBeNull();
    expect(salaryIds.get(5, 2025)).toBe(12);
  });
  it('stores the deduction settings id per school and survives bad JSON', () => {
    localStorage.setItem('school.deductions', '{bad');
    expect(deductionIds.get(1)).toBeNull();
    deductionIds.set(1, 3);
    expect(deductionIds.get(1)).toBe(3);
  });
});
