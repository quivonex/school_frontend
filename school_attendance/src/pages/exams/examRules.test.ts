import { describe, expect, it } from 'vitest';
import { dateOutsideExam, dateTaken, endDateError, endTimeError, examStatus, marksError } from './examRules';

const exam = { start_date: '2026-12-01', end_date: '2026-12-10' };

describe('exam rules', () => {
  it('gives the status from the dates', () => {
    expect(examStatus(exam, '2026-11-30')).toBe('upcoming');
    expect(examStatus(exam, '2026-12-01')).toBe('ongoing');
    expect(examStatus(exam, '2026-12-11')).toBe('completed');
  });
  it('checks date and time order', () => {
    expect(endDateError('2026-12-02', '2026-12-01')).toMatch(/before/);
    expect(endDateError('2026-12-02', '2026-12-02')).toBeNull();
    expect(endTimeError('10:00', '10:00')).toMatch(/after/);
    expect(endTimeError('10:00', '12:00')).toBeNull();
  });
  it('flags a paper outside the exam dates', () => {
    expect(dateOutsideExam('2026-12-11', exam)).toMatch(/Outside/);
    expect(dateOutsideExam('2026-12-05', exam)).toBeNull();
  });
  it('finds a date already used (exam_date is unique in the backend)', () => {
    const rows = [{ id: 1, exam_date: '2026-12-03', is_active: true }, { id: 2, exam_date: '2026-12-04', is_active: false }] as never[];
    expect(dateTaken(rows, '2026-12-03')?.id).toBe(1);
    expect(dateTaken(rows, '2026-12-03', 1)).toBeNull();
    expect(dateTaken(rows, '2026-12-04')).toBeNull();
  });
  it('checks marks against the paper total', () => {
    expect(marksError('', 80)).toBeNull();
    expect(marksError('81', 80)).toBe('Max 80');
    expect(marksError('8.5', 80)).toBe('Whole number');
    expect(marksError('-1', 80)).toBe('Whole number');
    expect(marksError('80', 80)).toBeNull();
  });
});
