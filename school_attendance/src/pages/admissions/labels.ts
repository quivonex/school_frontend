/** Shared labels and badge tones of the Admissions screens. */
import type { BrochureStatus } from '@/api/admissions';

export const STATUS_TONE: Record<BrochureStatus, 'warning' | 'success' | 'danger'> = {
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'danger',
};

export const PAYMENT_TONE: Record<string, 'warning' | 'success' | 'danger' | 'neutral'> = {
  Pending: 'warning',
  Completed: 'success',
  Failed: 'danger',
};

export const fullName = (r: { first_name?: unknown; middle_name?: unknown; last_name?: unknown }) =>
  [r.first_name, r.middle_name, r.last_name].filter(Boolean).join(' ');
