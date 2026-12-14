/** student_profile app (checked against student_profile/views.py and serializers.py). */
import { api } from './client';
import { listOrEmpty } from './lists';
import { downloadPdf } from './pdf';
import type { Filters, PageParams } from './schools';

export type Student = Record<string, unknown> & {
  id: number;
  school: number;
  classroom: number | null;
  first_name: string;
  middle_name: string;
  last_name: string;
  gender: string;
  standard: string;
  division: string;
  roll_number: string;
  academic_year: string;
  parent_full_name: string;
  parent_mobile: string;
  student_photo: string | null;
  qr_code: string | null;
  user: number | null;
  username?: string | null;
  is_active: boolean;
  full_name?: string;
  class_teacher_name?: string;
};

export interface Enrollment {
  id: number;
  academic_year: string;
  classroom: number | null;
  standard: string;
  division: string;
  roll_number: string;
  status: 'STUDYING' | 'PROMOTED' | 'DETAINED' | 'LEFT' | string;
  remarks: string;
  created_at: string;
}

export interface FoodLog {
  id: number;
  school: number;
  students: number[];
  date: string;
}

export interface BonafideEntry {
  id: number;
  school: number;
  student: number;
  reason: string;
  date_taken: string;
}

export interface FormerBonafide {
  id: number;
  school: number;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  register_number: string | null;
  date_of_birth: string;
  last_standard: string;
  division: string | null;
  academic_year: string;
  reason: string;
  cast: string | null;
  created_at: string;
}

export interface PromotionPayload {
  from_classroom: number;
  to_classroom: number;
  detained?: number[];
  detained_to_classroom?: number;
  left?: number[];
  roll_number_type?: 'surname' | 'first_name' | 'mother_first_name';
  remarks?: string;
}

export const ROLL_NUMBER_TYPES = [
  { value: 'surname', label: 'Surname (last name)' },
  { value: 'first_name', label: 'First name' },
  { value: 'mother_first_name', label: "Mother's name" },
];

export function studentName(s: { first_name?: unknown; middle_name?: unknown; last_name?: unknown; full_name?: unknown }): string {
  return (typeof s.full_name === 'string' && s.full_name.trim()) || [s.first_name, s.middle_name, s.last_name].filter(Boolean).join(' ');
}

export const studentsApi = {
  /** Django lookups on StudentProfile; server pagination (page / page_size). */
  filter: (filters: Filters, params?: PageParams) => api.post<Student[]>('student_prof/student_filter/', { filters }, { params }),
  byClass: (school: number, standard: string, division: string, academic_year?: string) =>
    listOrEmpty<Student>('student_prof/get_student_by_std_div/', { school, standard, division, academic_year }),
  /** Full profile + class teacher name and photo URL. */
  get: (id: number, school: number) => api.post<Student>('student_prof/student_retrieve/', { student_id: id, school_id: school }),
  /** Multipart (photo, birth / medical certificate). Requires username + password (login). */
  create: (fields: Record<string, unknown>) => api.upload<Student>('student_prof/student_profile_create/', fields),
  /** Partial update; standard + division (+ academic_year) re-link the classroom. */
  update: (fields: Record<string, unknown>) => api.upload<Student>('student_prof/student_update/', fields),

  generateQr: (id: number) => api.post<{ qr_code_url: string }>('student_prof/generate_student_qr/', { student_id: id }),
  /** Sorts the class and renumbers 001, 002... */
  generateRollNumbers: (payload: { school: number; standard: string; division: string; roll_number_type: string; academic_year?: string }) =>
    api.post<{ roll_numbers: Array<{ student_id: number; roll_number: string }> }>('student_prof/generate-roll-number/', payload),
  promote: (payload: PromotionPayload) =>
    api.post<{ promoted: number[]; detained: number[]; left: number[] }>('student_prof/promote/', payload),
  enrollmentHistory: (id: number) => listOrEmpty<Enrollment>('student_prof/enrollment_history/', { student_id: id }),

  // ---- certificates (PDF)
  bonafidePdf: (id: number, reason: string) => downloadPdf('student_prof/generate-bonafide/', { id, reason }, { filename: `bonafide_${id}.pdf` }),
  transferCertificatePdf: (id: number) => downloadPdf('student_prof/generate-TC/', { id }, { filename: `transfer_certificate_${id}.pdf` }),
  formerBonafidePdf: (payload: Record<string, unknown>) => downloadPdf('student_prof/create-bonafide/', payload, { filename: 'former_bonafide.pdf' }),
  bonafideRegister: (filters: Filters) => api.post<BonafideEntry[]>('student_prof/bonafide_filter/', { filters }),
  formerBonafideRegister: (filters: Filters) => api.post<FormerBonafide[]>('student_prof/former_bonafide_filter/', { filters }),

  // ---- food log (the backend sends a push notification to each student's parents)
  foodLogs: async (school: number) => (await api.post<FoodLog[]>('student_prof/foodlog/login/', { school })).data ?? [],
  createFoodLog: (payload: { school: number; date: string; students: number[] }) => api.post<FoodLog>('student_prof/foodlog/create/', payload),
  updateFoodLog: (payload: { id: number; school: number; date?: string; students: number[] }) =>
    api.post<FoodLog>('student_prof/foodlog/update/', payload),
};
