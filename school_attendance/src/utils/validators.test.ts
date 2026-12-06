import { describe, expect, it } from 'vitest';
import { academicYear, after, email, matches, otp, passwordProblems, pattern, required, runValidators, url, wholeNumber } from './validators';

describe('validators', () => {
  it('required', () => {
    expect(required('Name')('  ')).toBe('Name is required.');
    expect(required()('x')).toBeNull();
  });

  it('email and otp', () => {
    expect(email('a@b.in')).toBeNull();
    expect(email('nope')).not.toBeNull();
    expect(otp('123456')).toBeNull();
    expect(otp('12345')).not.toBeNull();
  });

  it('password rules match the backend (8+ chars, not numeric; admins need letters + numbers)', () => {
    expect(passwordProblems('short')).toHaveLength(1);
    expect(passwordProblems('12345678')).toContain('The password cannot be entirely numeric.');
    expect(passwordProblems('abcdefgh', 'TEACHER')).toEqual([]);
    expect(passwordProblems('abcdefgh', 'ADMIN')).toContain('Admin passwords need both letters and numbers.');
    expect(passwordProblems('abcd1234', 'SUPERADMIN')).toEqual([]);
  });

  it('matches and runValidators', () => {
    expect(matches(() => 'a')('b')).not.toBeNull();
    expect(runValidators('', [required('X'), email])).toBe('X is required.');
  });

  it('batch 2 rules', () => {
    expect(academicYear('2025-2026')).toBeNull();
    expect(academicYear('2025-26')).toBeNull();
    expect(academicYear('2025-2027')).not.toBeNull();
    expect(academicYear('25-26')).not.toBeNull();
    expect(after(() => '09:00')('08:30')).not.toBeNull();
    expect(after(() => '09:00')('09:45')).toBeNull();
    expect(pattern(/^\d{6}$/, 'six')('41100')).toBe('six');
    expect(wholeNumber('3')).toBeNull();
    expect(wholeNumber('-1')).not.toBeNull();
    expect(url('https://school.in')).toBeNull();
    expect(url('school')).not.toBeNull();
  });
});
