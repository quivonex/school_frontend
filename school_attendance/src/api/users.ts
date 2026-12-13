/**
 * Login management: auth/register/, auth/password/admin-reset/ and the profile lists used to
 * attach a login to an existing teacher / student / staff / driver profile.
 */
import type { Role } from '@/config/roles';
import { api } from './client';
import { listOrEmpty } from './lists';
import type { User } from './types';

export interface RegisterPayload {
  username: string;
  password: string;
  role: Role;
  email?: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  contact_number?: string;
  address?: string;
  /** Required for ADMIN; filled from the profile for profile roles. */
  school?: number;
  /** Required for TEACHER / STUDENT / STAFF / DRIVER: a profile that has no login yet. */
  profile_id?: number;
}

/** The fields the profile lists have in common (enough to pick a profile). */
export interface ProfileSummary {
  id: number;
  user: number | null;
  school?: number | null;
  first_name?: string;
  middle_name?: string;
  middel_name?: string;
  last_name?: string;
  name?: string;
  full_name?: string;
  username?: string | null;
  role?: string;
  standard?: string;
  division?: string;
  roll_number?: string;
  contact_number?: string;
  mobile_number?: string;
}

export const PROFILE_ROLES: readonly Role[] = ['TEACHER', 'STUDENT', 'STAFF', 'DRIVER'];

/** Profiles of a school for one role (each list endpoint verified in its app's views.py). */
export async function profilesFor(role: Role, school: number): Promise<ProfileSummary[]> {
  switch (role) {
    case 'TEACHER':
      return listOrEmpty<ProfileSummary>('teacher_profile/teachers-by-school/', { school_id: school });
    case 'STUDENT':
      return listOrEmpty<ProfileSummary>('student_prof/student_retrieveall/', { school_id: school });
    case 'DRIVER':
      return listOrEmpty<ProfileSummary>('school_bus/driver_retrieveAll_by_school/', { school_id: school });
    case 'STAFF': {
      // staff/staff/list/ has no school parameter: the server limits admins to their school;
      // for the super admin the rows are filtered here.
      const rows = await listOrEmpty<ProfileSummary>('staff/staff/list/');
      return rows.filter((row) => row.school === undefined || row.school === school);
    }
    default:
      return [];
  }
}

export function profileName(profile: ProfileSummary): string {
  const parts = [profile.first_name, profile.middle_name ?? profile.middel_name, profile.last_name].filter(Boolean);
  return profile.full_name?.trim() || parts.join(' ').trim() || profile.name || `#${profile.id}`;
}

export interface AccountSummary {
  total_accounts: number;
  active_accounts: number;
  inactive_accounts: number;
  without_login: number;
}
export interface AccountList {
  accounts: User[];
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export const usersApi = {
  accounts: (params: { search?: string; role?: string; status?: string; page?: number; page_size?: number }, signal?: AbortSignal) =>
    api.get<AccountList>('auth/accounts/', { params, signal }),
  summary: (signal?: AbortSignal) => api.get<AccountSummary>('auth/accounts/summary/', { signal }),
  updateAccount: (id: number, payload: { username: string; email: string | null }) => api.patch<User>('auth/accounts/' + id + '/', payload),
  setAccountStatus: (id: number, is_active: boolean) => api.patch<User>('auth/accounts/' + id + '/status/', { is_active }),
  register: (payload: RegisterPayload) => api.post<{ user: User }>('auth/register/', payload),
  /** user_id or username + new_password. Admins: only teachers / students / staff / drivers of their school. */
  adminResetPassword: (payload: { username?: string; user_id?: number; new_password: string }) =>
    api.post<{ user_id: number; username: string }>('auth/password/admin-reset/', payload),
};
