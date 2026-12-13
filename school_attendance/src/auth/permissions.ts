/**
 * Permission checks for menus, routes and buttons. They mirror the backend exactly:
 *  - SUPERADMIN may call everything (RolePolicyPermission),
 *  - other roles may call a URL when the backend table (ACCESS_POLICY) lists their role,
 *  - URLs outside the table are super-admin only (IsSuperAdmin views) unless marked public / any-user.
 * The server still enforces everything; this only avoids showing actions that would be refused.
 */
import { ACCESS_POLICY } from '@/config/accessPolicy';
import type { Role } from '@/config/roles';

/** Endpoints open to any logged-in user (accounts app, IsAuthenticated). */
const ANY_USER = new Set([
  'auth/me/',
  'auth/logout/',
  'auth/logout-all/',
  'auth/change-password/',
  'auth/consent/',
  'auth/my-data/',
  'auth/data-deletion/',
]);

/** accounts app endpoints for ADMIN and SUPERADMIN (IsSuperAdminOrSchoolAdmin). */
const ADMINS = new Set([
  'auth/register/',
  'auth/accounts/',
  'auth/accounts/summary/',
  'auth/password/admin-reset/',
  'auth/audit-logs/',
  'auth/data-deletion/requests/',
  'auth/data-deletion/process/',
]);

function clean(url: string): string {
  return url.replace(/^\/+/, '').replace(/^api\/v1\//, '');
}

/** May `role` call this endpoint? */
export function canCall(role: Role | null | undefined, url: string): boolean {
  if (!role) return false;
  if (role === 'SUPERADMIN') return true;
  const key = clean(url);
  if (ANY_USER.has(key)) return true;
  if (ADMINS.has(key) || /^auth\/accounts\/\d+\/(status\/)?$/.test(key)) return role === 'ADMIN';
  return ACCESS_POLICY[key]?.includes(role) ?? false;
}

/** May `role` call at least one endpoint starting with any of these prefixes (e.g. "student_prof/")? */
export function canAny(role: Role | null | undefined, prefixes: readonly string[]): boolean {
  if (!role) return false;
  if (role === 'SUPERADMIN') return true;
  return prefixes.some((prefix) => {
    const key = clean(prefix);
    if (ANY_USER.has(key) || ADMINS.has(key)) return canCall(role, key);
    return Object.keys(ACCESS_POLICY).some((url) => url.startsWith(key) && canCall(role, url));
  });
}

/** Endpoints under a prefix that `role` may call (used by module screens to show actions). */
export function allowedEndpoints(role: Role | null | undefined, prefix: string): string[] {
  const key = clean(prefix);
  return Object.keys(ACCESS_POLICY).filter((url) => url.startsWith(key) && canCall(role, url));
}
