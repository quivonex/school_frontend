/** staff app: non-teaching staff (checked against staff/views.py). */
import { api } from './client';
import { listOrEmpty } from './lists';

export type StaffMember = Record<string, unknown> & {
  id: number;
  school: number | null;
  first_name: string;
  middle_name: string;
  last_name: string;
  role: string;
  designation: string;
  mobile_number: string;
  staff_photo: string | null;
  user: number | null;
  username?: string | null;
  is_active: boolean;
  employment_type: string;
};

export const STAFF_ROLES = ['Clerk', 'Librarian', 'Lab Assistant', 'Admin Staff', 'Security', 'Peon', 'Other'] as const;

export const staffApi = {
  /** No school parameter: admins get their school; the super admin gets all schools (filtered here). */
  list: async (school: number) => (await listOrEmpty<StaffMember>('staff/staff/list/')).filter((s) => s.school === school),
  get: (id: number) => api.post<StaffMember>('staff/staff/get/', { id }),
  create: (fields: Record<string, unknown>) => api.upload<StaffMember>('staff/staff/create/', fields),
  update: (fields: Record<string, unknown>) => api.upload<StaffMember>('staff/staff/update/', fields),
};
