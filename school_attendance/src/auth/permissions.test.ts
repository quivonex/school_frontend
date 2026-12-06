import { describe, expect, it } from 'vitest';
import { allowedEndpoints, canAny, canCall } from './permissions';
import { ACCESS_POLICY } from '@/config/accessPolicy';
import { canSeeItem, findNavItem, navigationFor } from '@/config/navigation';

describe('permissions mirror the backend role table', () => {
  it('lets SUPERADMIN call everything, including super-admin-only URLs', () => {
    expect(canCall('SUPERADMIN', 'superuser/superadmin/create/')).toBe(true);
    expect(canCall('SUPERADMIN', 'student_prof/student_retrieve/')).toBe(true);
  });

  it('uses the generated ACCESS_POLICY for other roles', () => {
    const [url, roles] = Object.entries(ACCESS_POLICY).find(([, r]) => !r.includes('DRIVER'))!;
    expect(canCall(roles.find((r) => r !== 'SUPERADMIN')!, url)).toBe(true);
    expect(canCall('DRIVER', url)).toBe(false);
  });

  it('refuses unknown URLs (not in the table = super admin only)', () => {
    expect(canCall('ADMIN', 'superuser/superadmin/create/')).toBe(false);
    expect(canCall('ADMIN', 'not/a/real/url/')).toBe(false);
  });

  it('handles the accounts endpoints that are outside the table', () => {
    expect(canCall('STUDENT', 'auth/consent/')).toBe(true);
    expect(canCall('ADMIN', 'auth/audit-logs/')).toBe(true);
    expect(canCall('TEACHER', 'auth/audit-logs/')).toBe(false);
  });

  it('accepts /api/v1/ and leading slashes', () => {
    const url = Object.keys(ACCESS_POLICY)[0];
    const role = ACCESS_POLICY[url].find((r) => r !== 'SUPERADMIN')!;
    expect(canCall(role, `/api/v1/${url}`)).toBe(canCall(role, url));
  });

  it('checks prefixes with canAny / allowedEndpoints', () => {
    expect(canAny('ADMIN', ['student_prof/'])).toBe(true);
    expect(allowedEndpoints('ADMIN', 'student_prof/').every((u) => u.startsWith('student_prof/'))).toBe(true);
    expect(canAny(null, ['student_prof/'])).toBe(false);
  });

  it('builds role menus: super admin sees platform, drivers do not see students', () => {
    expect(navigationFor('SUPERADMIN').some((g) => g.key === 'platform')).toBe(true);
    expect(navigationFor('ADMIN').flatMap((g) => g.items.map((i) => i.key))).not.toContain('trusts');
    expect(canSeeItem('DRIVER', findNavItem('students')!)).toBe(false);
    expect(canSeeItem('ADMIN', findNavItem('students')!)).toBe(true);
    for (const role of ['SUPERADMIN', 'ADMIN', 'TEACHER', 'STAFF', 'STUDENT', 'DRIVER'] as const) {
      const keys = navigationFor(role).flatMap((g) => g.items.map((i) => i.key));
      expect(keys).toEqual(expect.arrayContaining(['dashboard', 'profile', 'change-password', 'privacy']));
    }
  });
});

describe('batch 7: audit log and data deletion access', () => {
  it('lets only admins and the super admin read the audit log and process deletion requests', () => {
    for (const url of ['auth/audit-logs/', 'auth/data-deletion/requests/', 'auth/data-deletion/process/']) {
      expect(canCall('SUPERADMIN', url)).toBe(true);
      expect(canCall('ADMIN', url)).toBe(true);
      for (const role of ['TEACHER', 'STAFF', 'STUDENT', 'DRIVER'] as const) expect(canCall(role, url)).toBe(false);
    }
  });

  it('lets every signed-in role ask for its own data and deletion', () => {
    for (const role of ['SUPERADMIN', 'ADMIN', 'TEACHER', 'STAFF', 'STUDENT', 'DRIVER'] as const) {
      expect(canCall(role, 'auth/my-data/')).toBe(true);
      expect(canCall(role, 'auth/data-deletion/')).toBe(true);
    }
    expect(canCall(null, 'auth/my-data/')).toBe(false);
  });

  it('hides the teacher reporting review, which the backend policy does not list', () => {
    expect(canCall('ADMIN', 'superuser/Treporting-request/update/')).toBe(false);
  });
});
