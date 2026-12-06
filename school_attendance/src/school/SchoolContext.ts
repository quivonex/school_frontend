import { createContext, useContext } from 'react';
import type { School } from '@/api/schools';

export interface SchoolContextValue {
  /** The school the screens work on: the user's own school, or the super admin's choice. */
  schoolId: number | null;
  school: School | null;
  /** All schools (super admin only; empty for other roles). */
  schools: School[];
  loading: boolean;
  /** Only the super admin can switch. */
  canSwitch: boolean;
  setSchoolId: (id: number | null) => void;
  reloadSchools: () => void;
}

export const SchoolContext = createContext<SchoolContextValue | null>(null);

export function useSchool(): SchoolContextValue {
  const value = useContext(SchoolContext);
  if (!value) throw new Error('useSchool must be used inside <SchoolProvider>.');
  return value;
}
