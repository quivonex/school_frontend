const IST = 'Asia/Kolkata';

/** "29 Nov 2026, 10:33 am" in Indian time. Returns "-" for empty or invalid values. */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: IST }).format(date);
}

/** "29 Nov 2026" in Indian time. */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: IST }).format(date);
}

/** Rupees with Indian digit grouping: 1,25,000.00 */
export function formatCurrency(value: number | string | null | undefined): string {
  const amount = Number(value);
  if (value === null || value === undefined || value === '' || Number.isNaN(amount)) return '-';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
}

/** Initials for avatars: "Asha Patil" -> "AP". */
export function initials(name: string | null | undefined): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** "school_admin" / "fee-record" -> "School admin" / "Fee record". */
export function humanize(value: string): string {
  const text = value.replace(/[_-]+/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

/** "08:30:00" -> "08:30" (value for <input type="time"> and for display). */
export function hhmm(value: string | null | undefined): string {
  if (!value) return '';
  const match = /^(\d{1,2}):(\d{2})/.exec(value);
  return match ? `${match[1].padStart(2, '0')}:${match[2]}` : value;
}

/** Form value helpers: numbers and booleans travel as strings inside forms. */
export const str = (value: unknown): string => (value === null || value === undefined ? '' : String(value));
export const bool = (value: string): boolean => value === 'true';
export const num = (value: string): number | null => (value.trim() === '' ? null : Number(value));
