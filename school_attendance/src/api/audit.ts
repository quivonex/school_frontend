/**
 * Audit log (accounts app, GET auth/audit-logs/). One row per API call: who, method, path, result,
 * IP, user agent and duration. Request bodies are never stored. Read-only.
 * Admins see their own school; the super admin sees all schools and may filter by `school`.
 * Without page parameters the backend returns at most 500 rows, so this screen always pages.
 */
import { api } from './client';
import type { Role } from '@/config/roles';

export interface AuditLogEntry {
  id: number;
  user: number | null;
  username: string;
  role: Role | '';
  school: number | null;
  method: string;
  path: string;
  status_code: number;
  ip_address: string | null;
  user_agent: string;
  duration_ms: number;
  created_at: string;
}

export interface AuditQuery {
  username?: string;
  role?: string;
  method?: string;
  path?: string;
  status_code?: string;
  date_from?: string;
  date_to?: string;
  school?: number;
  page: number;
  page_size: number;
}

/** Drops empty values so the backend does not filter on them. */
export function auditParams(q: AuditQuery): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null && String(v).trim() !== '') out[k] = typeof v === 'string' ? v.trim() : v;
  return out;
}

export const auditApi = {
  list: (q: AuditQuery, signal?: AbortSignal) => api.get<AuditLogEntry[]>('auth/audit-logs/', { params: auditParams(q), signal }),
};

/** Module of a request path, e.g. "/api/v1/student_prof/student_filter/" -> "student_prof". */
export function moduleOf(path: string): string {
  const parts = path.replace(/^\/+/, '').replace(/^api\/v1\//, '').split('/').filter(Boolean);
  return parts[0] ?? '';
}

/** Read / change / failed, from method and status code. */
export function auditOutcome(e: Pick<AuditLogEntry, 'status_code'>): 'ok' | 'denied' | 'error' | 'client' {
  if (e.status_code === 401 || e.status_code === 403) return 'denied';
  if (e.status_code >= 500) return 'error';
  if (e.status_code >= 400) return 'client';
  return 'ok';
}
