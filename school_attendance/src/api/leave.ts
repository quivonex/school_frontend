/**
 * leave_app: teacher and student leave applications (teachar_student_leave_app/views.py) and
 * school_leave_cal: the holiday calendar (school_leave_calendar/views.py).
 *
 * Teacher leave: the days are deducted from the teacher's balance (no_casual_leave /
 * no_sick_leave / no_paid_leave on the teacher profile) when the application is made; an admin
 * approves, or rejects (the days are given back). Statuses: Pending, Approved, Rejected.
 * Student leave: approved or rejected by the class teacher. No attachments, no cancellation.
 */
import { api } from './client';
import { listOrEmpty } from './lists';
import type { Filters, PageParams } from './schools';

export const TEACHER_LEAVE_TYPES = ['Casual', 'Sick', 'Paid'] as const;
export const STUDENT_LEAVE_TYPES = ['Casual', 'Sick'] as const;
export const LEAVE_STATUSES = ['Pending', 'Approved', 'Rejected'] as const;
export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

export interface TeacherLeave {
  id: number;
  user: number;
  leave_type: (typeof TEACHER_LEAVE_TYPES)[number];
  start_date: string;
  end_date: string;
  reason: string;
  status: LeaveStatus;
  school: number | null;
}

export interface StudentLeave {
  id: number;
  student: number;
  leave_type: (typeof STUDENT_LEAVE_TYPES)[number];
  start_date: string;
  end_date: string;
  reason: string;
  status: LeaveStatus;
  school: number | null;
}

export interface Holiday {
  id: number;
  school_id: number;
  month: string;
  from_date: string | null;
  to_date: string | null;
  festival: string;
  paid_holiday: boolean;
}

export const leaveApi = {
  // ---- Teacher leave ----------------------------------------------------------------------
  /** Days are deducted at once; refused when the balance is too small. A teacher applies for themselves. */
  applyTeacher: (payload: { school: number; user: number; leave_type: string; start_date: string; end_date: string; reason: string }) =>
    api.post<TeacherLeave>('leave_app/create/', payload),
  /** Django lookups, e.g. {school: 1, status: 'Pending', start_date__gte: ...}; server pagination. */
  filterTeacher: (filters: Filters, params?: PageParams) => api.post<TeacherLeave[]>('leave_app/teacher_leave_filter/', { filters }, { params }),
  /** A teacher's own applications. */
  teacherOwn: (teacher: number) => listOrEmpty<TeacherLeave>('leave_app/retrieve/', { user_id: teacher }),
  /** Admin: approve, or reject (gives the days back). */
  decideTeacher: (leaveId: number, action: 'approve' | 'reject') => api.post('leave_app/leave_approval/', { leave_id: leaveId, action }),

  // ---- Student leave ----------------------------------------------------------------------
  /** A student applies for themselves; goes to the class teacher. */
  applyStudent: (payload: { school_id: number; student: number; leave_type: string; start_date: string; end_date: string; reason: string }) =>
    api.post<StudentLeave>('leave_app/student_lev_create/', payload),
  /** A student's applications (reply: {leave_requests: [...]}). */
  studentOwn: async (student: number) => {
    const res = await api.post<unknown>('leave_app/leave_retrieve_student/', { student });
    return ((res.raw as { leave_requests?: StudentLeave[] }).leave_requests ?? []) as StudentLeave[];
  },
  /** Django lookups (staff), e.g. {student__school: 1, status: 'Pending'}; server pagination. */
  filterStudent: (filters: Filters, params?: PageParams) => api.post<StudentLeave[]>('leave_app/student_leave_filter/', { filters }, { params }),
  /**
   * Approve / reject a student's leave. The backend accepts it only when `teacher` is the class
   * teacher of the student's classroom (a teacher always sends their own id).
   */
  decideStudent: (leaveId: number, teacher: number, status: 'Approved' | 'Rejected') =>
    api.post('leave_app/leave_approve/', { id: leaveId, teacher, status }),

  // ---- Holiday calendar -------------------------------------------------------------------
  holidays: (school: number) => listOrEmpty<Holiday>('school_leave_cal/retrieve_all/', { school_id: school }),
  createHoliday: (payload: Omit<Holiday, 'id'>) => api.post<Holiday>('school_leave_cal/create/', payload),
  updateHoliday: (payload: Partial<Holiday> & { id: number; school_id: number }) => api.post<Holiday>('school_leave_cal/update/', payload),
  /** Soft delete. */
  deleteHoliday: (id: number) => api.post('school_leave_cal/soft_delete/', { id }),
};

/** Inclusive number of calendar days, as the backend counts them; 0 when the range is invalid. */
export function leaveDays(start: string, end: string): number {
  if (!start || !end || end < start) return 0;
  const ms = new Date(`${end}T00:00:00Z`).getTime() - new Date(`${start}T00:00:00Z`).getTime();
  return Math.round(ms / 86_400_000) + 1;
}

/** Status check that ignores case (the backend has used both "Pending" and "pending"). */
export const isPending = (status: string) => /^pending$/i.test(status);
