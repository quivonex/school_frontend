/** Daily_Teacher app (DT/): the daily teacher log with its lecture descriptions (checked against Daily_Teacher/views.py). */
import { api } from './client';
import { downloadPdf } from './pdf';
import type { Filters, PageParams } from './schools';

export interface Lecture {
  id?: number;
  school: number;
  lec_no: number;
  class_name: string | null;
  subject: number;
  is_off: boolean;
  reason: string | null;
  chapter: string | null;
  learning_outcomes: string | null;
  teaching_methods: string | null;
  teaching_aids: string | null;
  teacher_activity: string | null;
  student_activity: string | null;
  assessment: string | null;
  is_active?: boolean;
}

export interface DailyLog {
  id: number;
  school: number;
  date: string;
  teacher: number;
  today_spl: string | null;
  lec_descriptions: Lecture[];
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export const dailyLogApi = {
  /** Django lookups, e.g. {school: 1, teacher: 4, date__gte: '2026-11-01', is_active: true}; server pagination. */
  filter: (filters: Filters, params?: PageParams) => api.post<DailyLog[]>('DT/dailyteacher/filter/', { filters }, { params }),
  get: async (id: number) => (await api.post<DailyLog>('DT/dailyteacher/detail/', { id })).data,
  /** The record of a teacher on a date, or null. */
  byDate: async (teacher: number, date: string) => {
    const res = await api.post<DailyLog>('DT/dailyteacher/retriveByDate/', { teacher_id: teacher, date }, { allowError: true });
    return res.ok ? res.data : null;
  },
  /**
   * Create (no id) or update (id). Lectures with an id are updated, without are created; the
   * record then links exactly the lectures sent.
   */
  save: (payload: { id?: number; school: number; date: string; teacher: number; today_spl: string; lec_descriptions: Lecture[] }) =>
    api.post<DailyLog>('DT/dailyteacher/save/', payload),
  /** Soft delete. */
  remove: (id: number) => api.post('DT/dailyteacher/delete/', { id }),
  pdf: (teacher: number, date: string) =>
    downloadPdf('DT/dailyteacher/retriveByDatePDF/', { teacher_id: teacher, date }, { filename: `teacher_report_${date}.pdf` }),
};
