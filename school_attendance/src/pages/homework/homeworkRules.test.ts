import { describe, expect, it } from 'vitest';
import { dueDateError, homeworkStatus } from './homeworkRules';

describe('homework rules', () => {
  it('refuses a due date before the assigned date', () => {
    expect(dueDateError('2026-11-29', '2026-11-28')).toMatch(/before/);
    expect(dueDateError('2026-11-29', '2026-11-29')).toBeNull();
    expect(dueDateError('', '2026-11-28')).toBeNull();
  });
  it('gives the status from the due date', () => {
    expect(homeworkStatus('2026-11-28', '2026-11-29')).toBe('overdue');
    expect(homeworkStatus('2026-11-29', '2026-11-29')).toBe('today');
    expect(homeworkStatus('2026-12-01', '2026-11-29')).toBe('upcoming');
  });
});
