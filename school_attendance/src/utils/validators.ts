/**
 * Client-side checks that mirror the backend rules, so users see problems before
 * submitting. The server stays the authority: its field errors are always shown too.
 */
import type { Role } from '@/config/roles';

export type Validator = (value: string) => string | null;

export const required =
  (label = 'This field'): Validator =>
  (value) =>
    value.trim() ? null : `${label} is required.`;

export const email: Validator = (value) =>
  !value.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? null : 'Enter a valid e-mail address.';

/** Password-reset codes are OTP_LENGTH (6) digits on the backend. */
export const otp: Validator = (value) => (/^\d{6}$/.test(value.trim()) ? null : 'Enter the 6-digit code.');

/**
 * Django's validators (all users): at least 8 characters and not entirely numeric.
 * Batch 5 rule for ADMIN / SUPERADMIN: letters and numbers both required.
 * Similarity to the username and common passwords are checked only by the server.
 */
export function passwordProblems(password: string, role?: Role | null): string[] {
  const problems: string[] = [];
  if (password.length < 8) problems.push('Use at least 8 characters.');
  if (/^\d+$/.test(password)) problems.push('The password cannot be entirely numeric.');
  if (role === 'ADMIN' || role === 'SUPERADMIN') {
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      problems.push('Admin passwords need both letters and numbers.');
    }
  }
  return problems;
}

export function strongPassword(role?: Role | null): Validator {
  return (value) => passwordProblems(value, role)[0] ?? null;
}

export function matches(other: () => string, message = 'The passwords do not match.'): Validator {
  return (value) => (value === other() ? null : message);
}

/** Runs validators in order and returns the first message. */
export function runValidators(value: string, validators: Validator[]): string | null {
  for (const validate of validators) {
    const message = validate(value);
    if (message) return message;
  }
  return null;
}

/** Regex check with the backend's own message. */
export function pattern(re: RegExp, message: string): Validator {
  return (value) => (!value.trim() || re.test(value.trim()) ? null : message);
}

export function maxLength(max: number): Validator {
  return (value) => (value.length <= max ? null : `Use at most ${max} characters.`);
}

/** Non-negative whole number. */
export const wholeNumber: Validator = (value) =>
  !value.trim() || /^\d+$/.test(value.trim()) ? null : 'Enter a whole number (0 or more).';

/** "2025-2026": second year must follow the first. */
export const academicYear: Validator = (value) => {
  const match = /^(\d{4})\s*[-/]\s*(\d{2}|\d{4})$/.exec(value.trim());
  if (!match) return 'Use the format 2025-2026.';
  const start = Number(match[1]);
  const end = match[2].length === 2 ? Math.floor(start / 100) * 100 + Number(match[2]) : Number(match[2]);
  return end === start + 1 ? null : 'The second year must be the year after the first.';
};

/** End time must be after start time ("HH:MM" strings). */
export function after(start: () => string, message = 'The end time must be after the start time.'): Validator {
  return (value) => (!value || !start() || value > start() ? null : message);
}

export const url: Validator = (value) => {
  if (!value.trim()) return null;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? null : 'Enter a valid web address (https://...).';
  } catch {
    return 'Enter a valid web address (https://...).';
  }
};

export const decimal: Validator = (value) =>
  !value.trim() || /^-?\d+(\.\d+)?$/.test(value.trim()) ? null : 'Enter a number.';


// Shared optional-field checks. Combine with required() where needed.
export const personName: Validator = pattern(/^(?=.*\p{L})[\p{L}\p{M} .'\u2019-]+$/u, 'Enter a valid name using letters.');
export const mobileNumber: Validator = pattern(/^[0-9]{10}$/, 'Mobile number must be exactly 10 digits.');
export const aadhaarNumber: Validator = pattern(/^[0-9]{12}$/, 'Aadhaar number must be exactly 12 digits.');
export const panNumber: Validator = pattern(/^[A-Z]{5}[0-9]{4}[A-Z]$/, 'Enter a valid PAN format.');
export const pinCode: Validator = pattern(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit PIN code.');
export const alphanumeric: Validator = pattern(/^[A-Za-z0-9]+$/, 'Use letters and numbers only.');
export const digitsOnly: Validator = pattern(/^[0-9]+$/, 'Use digits only.');
export const ifscCode: Validator = pattern(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Enter a valid IFSC format.');
export const nonnegativeAmount: Validator = pattern(/^[0-9]+(\.[0-9]+)?$/, 'Enter a non-negative amount.');
export const birthDate: Validator = (value) => {
  if (!value) return null;
  const now = new Date();
  const today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  return value > today ? 'Date of birth cannot be in the future.' : null;
};
export const limitDigits = (value: string, max: number): string => value.replace(/[^0-9]/g, '').slice(0, max);
