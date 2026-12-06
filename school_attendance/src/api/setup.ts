/**
 * School setup: academic years (marksheet app) and the school_profile time master, periods,
 * break times, leave policies and role tab access. No delete endpoints exist except the
 * academic year soft delete.
 */
import { api } from './client';
import { listOrEmpty } from './lists';

/** List views without a school filter return every school's rows to the super admin: keep one school. */
const ofSchool = <T extends { school: number | null }>(school: number) => (rows: T[]) =>
  rows.filter((row) => row.school === school);

export interface AcademicYear {
  id: number;
  school: number | null;
  year_range: string;
  is_active: boolean;
  is_current: boolean;
  flag: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export const WEEKDAYS = [
  { value: 'MON', label: 'Monday' },
  { value: 'TUE', label: 'Tuesday' },
  { value: 'WED', label: 'Wednesday' },
  { value: 'THU', label: 'Thursday' },
  { value: 'FRI', label: 'Friday' },
  { value: 'SAT', label: 'Saturday' },
  { value: 'SUN', label: 'Sunday' },
] as const;

export interface PeriodSlot {
  period_number: number;
  start_time: string;
  end_time: string;
}

export interface BreakTime {
  id: number;
  school: number;
  name: string;
  start_break: string;
  end_break: string;
  break_number: number;
}

export interface TimeMaster {
  id: number;
  school: number;
  weekday: string;
  weekday_display: string;
  periods: PeriodSlot[] | null;
  break_time: BreakTime[];
  start_time: string;
  end_time: string;
  is_active: boolean;
}

export interface Period {
  id: number;
  school: number;
  period_number: number;
  start_time: string;
  end_time: string;
  is_active: boolean;
}

/** Roles a leave policy applies to: the teacher profile roles (rollover matches them case-insensitively). */
export const LEAVE_POLICY_ROLES = [
  'Teacher',
  'Principal',
  'Clerk',
  'Librarian',
  'Lab Assistant',
  'Admin Staff',
  'Security',
  'Peon',
  'Other',
] as const;

export interface LeavePolicy {
  id: number;
  school: number;
  role: string;
  sick_leave: number;
  casual_leave: number;
  personal_leave: number;
  carry_forward_paid_leave: boolean;
  max_carry_forward: number;
}

export interface RoleTabAccess {
  id: number;
  role: string;
  allowed_tabs: string[];
}

export const setupApi = {
  // ---- academic years (marksheet app)
  /** Active years of one school (the endpoint has no school parameter; rows are filtered here). */
  years: (school: number) =>
    listOrEmpty<AcademicYear>('marksheet/year_retrieveAll/').then((rows) => rows.filter((row) => row.school === school)),
  currentYear: (school: number) => api.post<AcademicYear | null>('marksheet/year_current/', { school }),
  createYear: (payload: { school: number; year_range: string; is_active?: boolean }) =>
    api.post<AcademicYear>('marksheet/year_create/', payload),
  updateYear: (payload: { id: number; year_range?: string; is_active?: boolean }) =>
    api.post<AcademicYear>('marksheet/year_update/', payload),
  /** Soft delete (is_active = false). */
  deleteYear: (id: number) => api.post('marksheet/year_delete/', { id }),
  setCurrentYear: (id: number) => api.post<AcademicYear>('marksheet/year_set_current/', { id }),

  // ---- time master (one row per weekday; periods stored as JSON)
  timeMasters: (school: number) => listOrEmpty<TimeMaster>('school/list/time-master/', { school }).then(ofSchool(school)),
  createTimeMaster: (payload: Omit<TimeMaster, 'id' | 'weekday_display' | 'break_time'>) =>
    api.post<TimeMaster>('school/create/time-master/', payload),
  updateTimeMaster: (payload: Partial<TimeMaster> & { id: number; school: number }) =>
    api.post<TimeMaster>('school/update/time-master/', payload),

  // ---- periods
  periods: (school: number) => listOrEmpty<Period>('school/list/period/', { school }).then(ofSchool(school)),
  createPeriod: (payload: Omit<Period, 'id'>) => api.post<Period>('school/create/period/', payload),
  updatePeriod: (payload: Partial<Period> & { id: number; school: number }) => api.post<Period>('school/update/period/', payload),

  // ---- break times
  breakTimes: (school: number) => listOrEmpty<BreakTime>('school/list/break-time/', { school }).then(ofSchool(school)),
  createBreakTime: (payload: Omit<BreakTime, 'id'>) => api.post<BreakTime>('school/create/break-time/', payload),
  updateBreakTime: (payload: Partial<BreakTime> & { id: number; school: number }) =>
    api.post<BreakTime>('school/update/break-time/', payload),

  // ---- leave policies
  leavePolicies: (school: number) => listOrEmpty<LeavePolicy>('school/leave_policy_retriveAll/', { school }),
  createLeavePolicy: (payload: Omit<LeavePolicy, 'id'>) => api.post<LeavePolicy>('school/leave_policy_create/', payload),
  updateLeavePolicy: (payload: Partial<LeavePolicy> & { id: number }) =>
    api.post<LeavePolicy>('school/leave_policy_update/', payload),

  // ---- role tab access (one record per role)
  roleTabs: async (role: string): Promise<RoleTabAccess | null> => {
    const result = await api.post<RoleTabAccess>('school/role/retrieve/', { role }, { allowError: true });
    if (result.ok) return result.data;
    if (result.status === 404) return null;
    throw new Error(result.message);
  },
  saveRoleTabs: (role: string, allowedTabs: string[]) =>
    api.post<RoleTabAccess>('school/role/save/', { role, allowed_tabs: allowedTabs }),
};
