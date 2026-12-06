/**
 * college app (college/): only departments exist.
 * Department/save/ (super admin) and Department/retriveAll/ work. Department/update/ and
 * Department/retrive/ are declared with a `pk` argument that their URLs don't pass, so they fail
 * on the server and are not used. name and code are unique across all schools.
 */
import { api } from './client';
import { listOrEmpty } from './lists';

export interface Department {
  id: number;
  school: number;
  name: string;
  code: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export const collegeApi = {
  departments: (school: number) => listOrEmpty<Department>('college/Department/retriveAll/', { school }),
  createDepartment: (payload: { school: number; name: string; code: string; description?: string; is_active?: boolean }) =>
    api.post<Department>('college/Department/save/', payload),
};
