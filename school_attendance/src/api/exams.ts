/**
 * marksheet app: exams, exam subjects, exam timetable, marks entry and the student marksheet PDF
 * (checked against marksheet/views.py, serializers.py and models.py).
 */
import { api } from './client';
import { listOrEmpty } from './lists';
import { downloadPdf } from './pdf';
import type { Classroom } from './classrooms';
import type { Filters } from './schools';

export interface Exam {
  id: number;
  school: number | null;
  name: string;
  /** AcademicYear id */
  year: number | null;
  start_date: string;
  end_date: string;
  is_active: boolean;
  flag?: boolean;
}

/** ExamSubject: a paper of an exam for one classroom, covering one or more subjects (e.g. "Theory", 80 marks). */
export interface ExamSubject {
  id: number;
  school: number | null;
  exam: number;
  exam_type: string | null;
  subjects: number[];
  /** Nested classroom (retrieve / retrieveAll) or the classroom id (create / update replies). */
  classroom: Classroom | number | null;
  name: string;
  total_marks: number;
  is_active: boolean;
}

/** Exam timetable row (marksheet.Timetable). */
export interface ExamTimetableRow {
  id: number;
  school: number | null;
  exam: number;
  subject: number | null;
  exam_subject: number | null;
  standard: string | null;
  exam_date: string | null;
  start_time: string | null;
  end_time: string | null;
  start_date?: string | null;
  end_date?: string | null;
  total_marks: number;
  is_active: boolean;
}

export interface MarksEntry {
  id: number;
  school: number | null;
  student: number;
  exam_subject: number;
  marks_obtained: number;
  subject: number;
  is_active: boolean;
}

export interface MarksTable {
  student_data: Array<{ id: number; first_name: string; middle_name?: string | null; last_name: string; roll_number: string | null; [key: string]: unknown }>;
  exam_subject_data: Array<Omit<ExamSubject, 'classroom'> & { classroom: number | null }>;
  marks_entries_data: Array<{ student_id: number; student_name: string; marks: MarksEntry[] }>;
}

export interface MarksPayload {
  student_id: number;
  subjects: Array<{ exam_subject_id: number; subject_id: number; marks_obtained: number }>;
}

export const classroomIdOf = (c: ExamSubject['classroom']) => (c === null ? null : typeof c === 'number' ? c : c.id);

export const examsApi = {
  // ---- Exams ----------------------------------------------------------------------------
  /** Active exams of the school. */
  exams: (school: number) => listOrEmpty<Exam>('marksheet/exam_retrieveAll/', { school_id: school }),
  getExam: async (id: number) => (await api.post<Exam>('marksheet/exam_retrieve/', { id })).data,
  createExam: (payload: { school: number; name: string; year: number; start_date: string; end_date: string }) =>
    api.post<Exam>('marksheet/exam_create/', payload),
  /** There is no delete endpoint: is_active = false hides an exam from the lists. */
  updateExam: (payload: Partial<Exam> & { id: number }) => api.post<Exam>('marksheet/exam_update/', payload),

  // ---- Exam subjects --------------------------------------------------------------------
  /** Active exam subjects of the school (all exams). */
  examSubjects: (school: number) => listOrEmpty<ExamSubject>('marksheet/examsub_retrieveAll/', { school_id: school }),
  /** Classroom is found from standard + division in the exam's academic year. */
  createExamSubject: (payload: {
    school: number;
    exam: number;
    standard: string;
    division: string;
    subjects: number[];
    name: string;
    exam_type?: string;
    total_marks: number;
  }) => api.post<ExamSubject>('marksheet/examsub_create/', payload),
  /** The view fails without a "subjects" list, so it is always sent. */
  updateExamSubject: (payload: {
    id: number;
    school: number;
    exam: number;
    standard: string;
    division: string;
    subjects: number[];
    name: string;
    exam_type?: string;
    total_marks: number;
  }) => api.post<ExamSubject>('marksheet/examsub_update/', payload),
  /** Soft delete. */
  deleteExamSubject: (id: number) => api.post('marksheet/examsub_delete/', { id }),

  // ---- Exam timetable -------------------------------------------------------------------
  /** Django lookups, e.g. {exam: 3, standard: '5', is_active: true}. */
  filterTimetable: (filters: Filters) => listOrEmpty<ExamTimetableRow>('marksheet/exam_timetable_filter/', { filters }),
  /** exam_date is unique across the whole table (model): the backend refuses a second paper on the same date. */
  createTimetable: (payload: {
    school: number;
    exam: number;
    exam_subject: number;
    subject: number;
    standard: string;
    exam_date: string;
    start_time: string;
    end_time: string;
    total_marks: number;
  }) => api.post<ExamTimetableRow>('marksheet/timetable_create/', payload),
  updateTimetable: (payload: Partial<ExamTimetableRow> & { id: number; school: number; exam: number }) =>
    api.post<ExamTimetableRow>('marksheet/timetable_update/', payload),

  // ---- Marks ----------------------------------------------------------------------------
  /** Students of the class, the exam subjects of this exam + class + subject, and each student's marks in the subject. */
  marksTable: async (payload: { school: number; standard: string; division: string; exam: number; subject: number }) =>
    (
      await api.post<MarksTable>('marksheet/marksheet_retrieveAll/', {
        school: payload.school,
        standard: payload.standard,
        division: payload.division,
        Term_Exam: payload.exam,
        Subject: payload.subject,
      })
    ).data,
  /** Create or update marks. Teachers: only as class teacher or subject teacher (checked by the backend). */
  saveMarks: (exam: number, marks: MarksPayload[]) => api.post('marksheet/marksheet_update/', { exam_id: exam, marks_data: marks }),
  marksheetPdf: (student: number, exam: number) =>
    downloadPdf('marksheet/get_student_marksheet/', { student_id: student, exam }, { filename: `marksheet_${student}_${exam}.pdf` }),
};
