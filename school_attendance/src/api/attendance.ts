/**
 * Attendance: student_attendance (face recognition from a class photo) and teach_atte (teacher
 * check-in / check-out with a selfie). Checked against student_attendance/views.py and
 * teachar_attendance/views.py.
 *
 * The backend keeps no "status" field: a student / teacher is present on a day when the record has
 * both an in-time and an out-time. The month reports return one code per day:
 *   "In: …, Out: …" (present), "A" (absent), "WO" (Sunday), "PH" (paid holiday),
 *   and for teachers also a leave code (SL / CL / PL).
 */
import { api } from './client';
import { listOrEmpty } from './lists';
import type { Filters, PageParams } from './schools';

/** One student or teacher row of a month / date-range report. */
export interface AttendanceReportRow {
  student_id?: number;
  student_name?: string;
  teacher_id?: number;
  teacher_name?: string;
  /** day of month ("1".."31") → code */
  attendance_details: Record<string, string>;
  total_days: number;
  present_days: number;
  absent_days: number;
  weekly_offs?: number;
  total_weekly_offs?: number;
  paid_holidays: number;
  current_days: number;
}

/** Raw student attendance record (student_filter). in_time / out_time are "YYYY-MM-DD HH:MM:SS". */
export interface StudentAttendanceRecord {
  id: number;
  school: number | null;
  student: number;
  in_time: string | null;
  out_time: string | null;
  date: string;
  day: string;
  student_name: string | null;
  class_name: string | null;
  standard: string | null;
  division: string | null;
  roll_number: number | null;
}

export interface ClassDaySummary {
  date: string;
  total_students: number;
  present_count: number;
  absent_count: number;
  students: Array<{ name: string; roll_number: string | number | null; status: 'present' | 'absent' }>;
}

export interface PhotoMarkResult {
  message: string;
  date: string;
  present_students: Array<{ id: number; name: string; roll_number: string | number | null; in_time: string | null; out_time: string | null }>;
}

/** Teacher attendance record. in_time / out_time are "hh:mm:ss AM". */
export interface TeacherAttendanceRecord {
  id: number;
  school: number | null;
  user: number;
  date: string;
  in_time: string | null;
  out_time: string | null;
  location: string | null;
  photo: string | null;
  out_photo: string | null;
}

export type MonthOrRange = { month: string } | { start_date: string; end_date: string };

export const attendanceApi = {
  // ---- Students ---------------------------------------------------------------------------
  /**
   * Upload a class photo: the backend finds the faces, matches them against student photos of the
   * school, and records today's in-time (first photo) or out-time (a later photo, more than a
   * minute after). Multipart, field "group_photo". Only today, at the server's time.
   */
  markByPhoto: async (school: number, photo: File) =>
    (await api.upload<PhotoMarkResult>('student_attendance/mark_attendance/', { school, group_photo: photo })).raw as PhotoMarkResult,
  /** Present / absent per student of a class on a date (present = any record that day). */
  classDay: async (school: number, standard: string, division: string, date: string, academic_year?: string) =>
    (await api.post<ClassDaySummary>('student_attendance/attendance/summary/', { school, standard, division, date, academic_year })).raw as ClassDaySummary,
  /** Month / date-range report of a standard + division (codes per day, present / absent counts). Not for future dates. */
  classReport: (standard: string, division: string, period: MonthOrRange, school?: number, academic_year?: string) =>
    listOrEmpty<AttendanceReportRow>('student_attendance/student_att_by_std_div/', { standard, division, ...period, school, academic_year }),
  /** Month / date-range report of every student of the school. */
  schoolReport: (school: number, period: MonthOrRange) =>
    listOrEmpty<AttendanceReportRow>('student_attendance/student_att_retrive_all/', { school_id: school, ...period }),
  /** Raw records, Django lookups, e.g. {student: 5, date__gte: '2026-11-01'}; server pagination. */
  filterStudentRecords: (filters: Filters, params?: PageParams) =>
    api.post<StudentAttendanceRecord[]>('student_attendance/student_filter/', { filters }, { params }),
  /** A student's own month (the endpoint students may use). */
  studentMonth: (student: number, month: string) =>
    listOrEmpty<{ student_name: string; student_id: number; date: string; in_time: string; out_time: string }>('student_attendance/retrieve_attendance/', {
      student_id: student,
      month,
    }),

  // ---- Teachers ---------------------------------------------------------------------------
  /** Check-in: today only, selfie compared with the teacher's profile photo. Multipart. */
  checkIn: (payload: { school: number; date: string; photo: File; user?: number; location?: string }) =>
    api.upload<TeacherAttendanceRecord>('teach_atte/tech_att_create/', payload),
  /** Check-out: today only, selfie ("out_photo") compared with the profile photo. Multipart. */
  checkOut: (payload: { school: number; date: string; out_photo: File; out_time: string; user?: number }) =>
    api.upload<TeacherAttendanceRecord>('teach_atte/tech_att_update/', payload),
  /** Record of a teacher on a date, or null. */
  teacherDay: async (teacher: number, date: string) => (await api.post<TeacherAttendanceRecord | null>('teach_atte/tech_att_retrive_by_date/', { user: teacher, date })).data ?? null,
  /** A teacher's records for a month (YYYY-MM) or a date range. */
  teacherRecords: (teacher: number, period: { month: string } | { from_date: string; to_date: string }) =>
    listOrEmpty<TeacherAttendanceRecord>('teach_atte/tech_att_retrive_by_month/', { user: teacher, ...period }),
  /** Raw records, Django lookups, e.g. {school: 1, date: '2026-11-29'}; server pagination. */
  filterTeacherRecords: (filters: Filters, params?: PageParams) =>
    api.post<TeacherAttendanceRecord[]>('teach_atte/tech_att_filter/', { filters }, { params }),
  /** Month / date-range report of every active teacher of the school (with leave codes). */
  teacherReport: (school: number, period: MonthOrRange) =>
    listOrEmpty<AttendanceReportRow>('teach_atte/tech_att_retrive_all/', { school_id: school, ...period }),
};
