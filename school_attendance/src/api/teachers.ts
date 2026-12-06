/** school_class_teacher app: teacher profiles, documents, salary, reports, leave, rollover. */
import { api } from './client';
import { first, listOrEmpty } from './lists';
import { downloadPdf } from './pdf';
import type { Filters, PageParams } from './schools';

export type Teacher = Record<string, unknown> & {
  id: number;
  school: number | null;
  first_name: string;
  middel_name: string;
  last_name: string;
  role: string;
  designation: string;
  mobile_number: string;
  teacher_photo: string | null;
  user: number | null;
  username?: string | null;
  is_active: boolean;
  no_sick_leave: number | null;
  no_casual_leave: number | null;
  no_paid_leave: number | null;
};

export interface TeacherDocuments {
  teacher_id: number;
  aadhar_card: string | null;
  degree_certificate: string | null;
  character_certificate: string | null;
  last_six_months_bank_statements: string | null;
  last_three_months_payment_slips: string | null;
}

export interface SalaryDetails {
  id: number;
  teacher: number;
  year: number | null;
  uan_number: string | null;
  esic_number: string | null;
  pf_number: string | null;
  basic_salary: number | null;
  hra: number;
  conveyance_allowance: number;
  special_allowance: number;
  salary_difference: number | null;
}

export type PaymentReport = Record<string, unknown> & { id: number; month: string; net_salary: string; gross_salary: string };

export interface LeaveBalance {
  id: number;
  academic_year: string;
  opening_sick_leave: number;
  opening_casual_leave: number;
  opening_paid_leave: number;
  closing_sick_leave: number | null;
  closing_casual_leave: number | null;
  closing_paid_leave: number | null;
}

/** pf_deductionDetails (school_brochure app): deduction percentages used by salary reports. */
export interface Deductions {
  id: number;
  school: number | null;
  pf: number;
  esic: number;
  mlwf: number;
  prof_tax: number;
}

export interface RolloverSummary {
  class_teachers_copied: number;
  subject_assignments_copied: number;
  leave_reset: number;
  salary_copied: number;
  classes_without_next_year: string[];
  teachers_without_leave_policy: number[];
  teachers_already_rolled_over: number[];
}

export function teacherName(t: { first_name?: unknown; middel_name?: unknown; last_name?: unknown }): string {
  return [t.first_name, t.middel_name, t.last_name].filter(Boolean).join(' ');
}

export const teachersApi = {
  filter: (filters: Filters, params?: PageParams) => api.post<Teacher[]>('teacher_profile/Teacher/filter/', { filters }, { params }),
  /** {id, name} of every teacher of a school (for pickers). */
  names: (school: number) => listOrEmpty<{ id: number; name: string }>('teacher_profile/retrieveAll_teacher_name/', { school }),
  get: (id: number) => api.post<Teacher>('teacher_profile/teacher_retrieve/', { id }),
  /** JSON or multipart. A second Principal in the same school is refused. */
  create: (fields: Record<string, unknown>) => api.upload<Teacher>('teacher_profile/teacher_create/', fields),
  /** Multipart only. */
  update: (fields: Record<string, unknown>) => api.upload<Teacher>('teacher_profile/teacher_update/', fields),
  /** Hard delete (also deletes the login). */
  remove: (id: number) => api.post('teacher_profile/teacher_delete/', { id }),

  documents: async (id: number): Promise<TeacherDocuments | null> => {
    const result = await api.post<TeacherDocuments>('teacher_profile/teacher_document_retrieve/', { teacher_id: id }, { allowError: true });
    if (result.ok) return result.data;
    if (result.status === 404) return null;
    throw new Error(result.message);
  },
  /** PDF only for bank statements and payment slips. */
  uploadDocuments: (id: number, files: Record<string, File>) => api.upload('teacher_profile/teacher_document_upload/', { id, ...files }),

  // ---- salary details (one record per teacher per year; there is no list endpoint)
  createSalary: async (payload: Omit<SalaryDetails, 'id'>) =>
    first<SalaryDetails>((await api.post<SalaryDetails[]>('teacher_profile/teacher_payment/create/', payload)).data),
  getSalary: async (id: number) => first<SalaryDetails>((await api.post<SalaryDetails[]>('teacher_profile/teacher_payment/retrieve/', { id })).data),
  updateSalary: async (payload: Partial<SalaryDetails> & { id: number }) =>
    first<SalaryDetails>((await api.post<SalaryDetails[]>('teacher_profile/teacher_payment/update/', payload)).data),
  deleteSalary: (id: number) => api.post('teacher_profile/teacher_payment/delete/', { id }),
  /** Computes and stores the month's report (attendance + approved leave). month = "YYYY-MM". */
  createReport: (teacher: number, month: string) => api.post<PaymentReport>('teacher_profile/teacher_payment_report/create/', { teacher, month }),
  reportPdf: (teacher: number, month: string) =>
    downloadPdf('teacher_profile/teacher_report/create/', { teacher, month }, { filename: `salary-report-${teacher}-${month}.pdf` }),

  leaveHistory: (id: number) => listOrEmpty<LeaveBalance>('teacher_profile/leave_history/', { teacher_id: id }),
  rollover: (payload: {
    from_year: string;
    to_year: string;
    school?: number;
    copy_class_teachers: boolean;
    copy_subject_assignments: boolean;
    reset_leave: boolean;
    copy_salary: boolean;
  }) => api.post<RolloverSummary>('teacher_profile/year_rollover/', payload),

  // ---- deduction percentages (no list endpoint: create, or open by id)
  createDeductions: async (payload: Omit<Deductions, 'id'>) =>
    first<Deductions>((await api.post<Deductions[]>('school_brochure/pf_deduction/create/', payload)).data),
  getDeductions: async (id: number) => first<Deductions>((await api.post<Deductions[]>('school_brochure/pf_deduction/retrieve/', { id })).data),
  updateDeductions: async (payload: Partial<Deductions> & { id: number }) =>
    first<Deductions>((await api.post<Deductions[]>('school_brochure/pf_deduction/update/', payload)).data),
};
