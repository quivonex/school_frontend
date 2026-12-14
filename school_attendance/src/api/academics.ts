/**
 * school_homework app: subjects, teacher-subject assignments, homework and the class timetable
 * (checked against school_homework/views.py, serializers.py and models.py).
 */
import { api } from './client';
import { first, listOrEmpty } from './lists';
import type { Filters, PageParams } from './schools';

export interface Subject {
  id: number;
  school: number;
  name: string;
  code: string;
  description: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

/** TeacherSubjectDetails: a teacher teaches a subject in a classroom (academic year comes from the classroom). */
export interface TeacherSubject {
  id: number;
  school: number;
  teacher: number;
  subject: number;
  classroom: number;
  academic_year: string;
  is_active: boolean;
  flag: boolean;
}

export interface Homework {
  id: number;
  school: number | null;
  subject: number;
  subject_name?: string;
  classroom: number;
  teacher: number;
  assigned_date: string;
  due_date: string;
  homework_description: string;
  created_at?: string;
  updated_at?: string;
}

/** period_detail of a timetable entry: the same shape as a Time Master period slot. */
export interface PeriodDetail {
  period_number: number;
  start_time?: string;
  end_time?: string;
}

/** TimetableEntry (studentNew_timetable): one subject-teacher in one period of one day for a classroom. */
export interface TimetableEntry {
  id: number;
  classroom: number;
  /** TeacherSubjectDetails id (timetable/list/), or the subject name as text (timetable/list/App/). */
  teacher_subject: number | string | null;
  day: string;
  period_detail: PeriodDetail | null;
  is_active: boolean;
  flag: boolean;
}

export const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export type WeekDay = (typeof WEEK_DAYS)[number];
/** Time Master weekday codes (school_profile) → timetable day names. */
export const WEEKDAY_CODES: Record<string, WeekDay> = { MON: 'Monday', TUE: 'Tuesday', WED: 'Wednesday', THU: 'Thursday', FRI: 'Friday', SAT: 'Saturday', SUN: 'Sunday' };

export const academicsApi = {
  // ---- Subjects -------------------------------------------------------------------------
  /** All subjects of a school (active and inactive). */
  subjects: (school: number) => listOrEmpty<Subject>('school_homework/subject_retrieveAll/', { school_id: school }),
  /** Django lookups, e.g. {school: 1, name__icontains: 'math'}; server pagination. */
  filterSubjects: (filters: Filters, params?: PageParams) => api.post<Subject[]>('school_homework/subject_filter/', { filters }, { params }),
  getSubject: async (id: number) => (await api.post<Subject>('school_homework/subject_retrieve/', { id })).data,
  createSubject: (payload: Omit<Subject, 'id'>) => api.post<Subject>('school_homework/subject_create/', payload),
  updateSubject: (payload: Partial<Subject> & { id: number }) => api.post<Subject>('school_homework/subject_update/', payload),
  /** Soft delete: is_active = false. */
  deleteSubject: (id: number) => api.post('school_homework/subject_delete/', { id }),

  // ---- Teacher-subject assignments ------------------------------------------------------
  /** Active assignments of the school. */
  assignments: (school: number) => listOrEmpty<TeacherSubject>('school_homework/teacher-subject/all/', { school }),
  /** Active assignments of one classroom (the view needs a non-empty "id" but does not use it). */
  assignmentsOfClass: (classroom: number) =>
    listOrEmpty<TeacherSubject>('school_homework/teacher-subject/retrieve_class/', { id: classroom, classroom }),
  createAssignment: async (payload: { school: number; teacher: number; subject: number; classroom: number }) =>
    first<TeacherSubject>((await api.post<TeacherSubject[]>('school_homework/teacher-subject/create/', payload)).data),
  /** teacher, subject and classroom are always required by the view. */
  updateAssignment: (payload: { id: number; school: number; teacher: number; subject: number; classroom: number; is_active?: boolean }) =>
    api.post<TeacherSubject>('school_homework/teacher-subject/update/', payload),

  // ---- Homework -------------------------------------------------------------------------
  /**
   * Django lookups; server pagination. Homework made by homework_create has no school, so filter
   * by `classroom__school` rather than `school`.
   */
  filterHomework: (filters: Filters, params?: PageParams) => api.post<Homework[]>('school_homework/homework_filter/', { filters }, { params }),
  getHomework: async (id: number) => (await api.post<Homework>('school_homework/homework_retrieve_id/', { id })).data,
  /** Classroom is found from standard + division (+ academic year). */
  createHomework: (payload: {
    school: number;
    teacher: number;
    subject: number;
    standard: string;
    division: string;
    academic_year: string;
    assigned_date: string;
    due_date: string;
    homework_description: string;
  }) => api.post<Homework>('school_homework/homework_create/', payload),
  updateHomework: (payload: Partial<Homework> & { id: number }) => api.post<Homework>('school_homework/homework_update/', payload),
  /** Homework of a standard + division (the endpoint students may use). */
  homeworkOfClass: (school: number, standard: string, division: string) =>
    listOrEmpty<Homework>('school_homework/homework_retrieve_classroom_id/', { school, standard, division }),

  // ---- Class timetable ------------------------------------------------------------------
  /**
   * Entries of every classroom with this standard + division (the view does not filter by school
   * or year): callers keep only the entries of their classroom id.
   */
  timetableOfClass: (standard: string, division: string, school?: number, academic_year?: string) =>
    listOrEmpty<TimetableEntry>('school_homework/timetable/list/', { standard, division, school, academic_year }),
  /** Same, for students: teacher_subject is the subject name as text. */
  timetableOfClassForApp: (standard: string, division: string, school?: number, academic_year?: string) =>
    listOrEmpty<TimetableEntry>('school_homework/timetable/list/App/', { standard, division, school, academic_year }),
  timetableOfTeacher: (teacher: number) => listOrEmpty<TimetableEntry>('school_homework/timetable/retrive_teacher/', { teacher_id: teacher }),
  /** Refused by the view when the period is already set for that day, or (model) when the assignment is already used that day. */
  createTimetableEntry: (payload: { classroom: number; teacher_subject: number; day: string; period_detail: PeriodDetail }) =>
    api.post<TimetableEntry>('school_homework/timetable/create/', payload),
  updateTimetableEntry: (payload: { id: number; teacher_subject?: number; period_detail?: PeriodDetail; day?: string }) =>
    api.post<TimetableEntry>('school_homework/timetable/update/', payload),
};
