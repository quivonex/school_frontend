/**
 * school_profile app: trusts, schools, school admins (checked against school_profile/views.py,
 * serializers.py and access_policy.py).
 */
import { api } from './client';
import { first, listOrEmpty } from './lists';

/** Row of school/trust_list/. */
export interface TrustSummary {
  id: number;
  name: string;
  registration_number: string;
}

export interface Trust {
  id: number;
  name: string;
  registration_number: string;
  slogan: string | null;
  trust_logo: string | null;
  trust_logo2: string | null;
  established_date: string;
  trustee_name: string;
  address: string;
  latitude: string | null;
  longitude: string | null;
  contact_email: string;
  website: string | null;
  phone_number: string | null;
  is_active: boolean;
  flag: boolean;
  created_at: string;
  updated_at: string;
}

export const SCHOOL_TYPES = ['Private', 'Public', 'Government', 'Semi-Government', 'Other'] as const;

export interface School {
  id: number;
  school_name: string;
  school_logo: string | null;
  school_logo_url?: string | null;
  slogan: string | null;
  register_number: string;
  email_id: string;
  contact_number: string;
  address: string | null;
  pin_code: string;
  location_id?: number | null;
  location?: number | null;
  locality?: string | null;
  country?: string | null;
  state_name?: string | null;
  district_name?: string | null;
  taluka_name?: string | null;
  grant_certificate: string | null;
  grant_certificate_url?: string | null;
  trust_description: string | null;
  telephone_number: string | null;
  latitude: string | null;
  longitude: string | null;
  allowed_area: number | null;
  affilation_number: string;
  school_index_number: string;
  trust_name: string;
  trust: number | null;
  state: number | null;
  district: number | null;
  taluka: number | null;
  school_establish_year: number;
  principle_name: string;
  board_name: string | null;
  upi_id: string | null;
  school_type: (typeof SCHOOL_TYPES)[number];
  school_grade: string | null;
  website: string | null;
  school_start_time: string | null;
  school_end_time: string | null;
  is_active: boolean;
  flag: boolean;
  created_at: string | null;
  updated_at: string | null;
}

/** AdminProfile = accounts.User with role ADMIN (AdminProfileSerializer). */
export interface SchoolAdmin {
  id: number;
  school: number;
  first_name: string;
  last_name: string;
  username: string;
  email: string;
}

/** Django lookups accepted by the *_filter endpoints, e.g. {"school_name__icontains": "green"}. */
export type Filters = Record<string, string | number | boolean>;

export interface PageParams {
  page?: number;
  page_size?: number;
}

export const schoolsApi = {
  // ---- trusts: create / update super admin; retrieve staff read.
  /** POST school/trust_list/ {}: active trusts as {id, name, registration_number}. */
  listTrusts: async () => (await api.post<TrustSummary[]>('school/trust_list/', {})).data ?? [],
  createTrust: (fields: Record<string, unknown>) => api.upload<Trust>('school/trust_create/', fields),
  updateTrust: (fields: Record<string, unknown>) => api.upload<Trust>('school/trust_update/', fields),
  getTrust: (id: number) => api.post<Trust>('school/trust_retrive/', { id }),

  // ---- schools
  /** POST school/school_filter/ {filters}: public; server pagination with page / page_size. */
  filterSchools: (filters: Filters = {}, params?: PageParams) =>
    api.post<School[]>('school/school_filter/', { filters }, { params }),
  /** Every school (used by pickers). */
  allSchools: async () => (await api.post<School[]>('school/school_filter/', { filters: {} })).data ?? [],
  getSchool: async (id: number) => first<School>((await api.post<School[]>('school/school_retrive/', { id })).data),
  /** Super admin only. Multipart (logo / certificate files). Reply data is a one-item list. */
  createSchool: async (fields: Record<string, unknown>) =>
    first<School>((await api.upload<School[]>('school/school_create/', fields)).data),
  /** Admins (own school). The view only accepts multipart / form data. */
  updateSchool: async (fields: Record<string, unknown>) =>
    first<School>((await api.upload<School[]>('school/school_update/', fields)).data),

  // ---- school admins
  /** POST school/adm_filter/ {filters}: ADMIN / SUPERADMIN (admins only get their own school's rows). */
  filterAdmins: (filters: Filters = {}, params?: PageParams) =>
    api.post<SchoolAdmin[]>('school/adm_filter/', { filters }, { params }),
  /** Super admin only: creates the ADMIN login. Password: 8+ characters with letters and numbers. */
  createAdmin: (payload: Omit<SchoolAdmin, 'id'> & { password: string }) =>
    api.post<SchoolAdmin>('school/adm_profile/', payload),
  /** Super admin: any admin. Admin: only their own account. Password is optional. */
  updateAdmin: (payload: Partial<SchoolAdmin> & { id: number; password?: string }) =>
    api.post<SchoolAdmin>('school/adm_update/', payload),
  getAdmin: async (id: number, schoolId: number) =>
    first<SchoolAdmin>((await api.post<SchoolAdmin[]>('school/adm_profile_retrive/', { id, school_id: schoolId })).data),
};

export { listOrEmpty };
