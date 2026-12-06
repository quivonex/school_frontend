/** The six roles of the backend (accounts.User.Role). */
export const ROLES = ['SUPERADMIN', 'ADMIN', 'TEACHER', 'STAFF', 'STUDENT', 'DRIVER'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  SUPERADMIN: 'Super admin',
  ADMIN: 'School admin',
  TEACHER: 'Teacher',
  STAFF: 'Staff',
  STUDENT: 'Student',
  DRIVER: 'Driver',
};

/** Roles that see full (unmasked) personal data and manage a school. */
export const ADMIN_ROLES: readonly Role[] = ['SUPERADMIN', 'ADMIN'];

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}
