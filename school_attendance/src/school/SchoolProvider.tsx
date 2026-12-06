import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { schoolsApi, type School } from '@/api/schools';
import { useAuth } from '@/auth/useAuth';
import { canCall } from '@/auth/permissions';
import { SchoolContext, type SchoolContextValue } from './SchoolContext';

const STORAGE_KEY = 'school.selected_school';

function readStored(): number | null {
  try {
    const value = Number(window.localStorage.getItem(STORAGE_KEY));
    return Number.isInteger(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

/**
 * Which school the screens work on.
 * - SUPERADMIN: picks a school (remembered in this browser); the backend lets them see all.
 * - Everyone else: always their own school (user.school). The backend scopes their data too,
 *   so a different id would be refused anyway.
 */
export function SchoolProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPERADMIN';
  const [selected, setSelected] = useState<number | null>(() => readStored());
  const [schools, setSchools] = useState<School[]>([]);
  const [school, setSchool] = useState<School | null>(null);
  const [loading, setLoading] = useState(false);
  const [tick, setTick] = useState(0);

  const schoolId = isSuperAdmin ? selected : (user?.school ?? null);

  // Super admin: the list of schools for the switcher.
  useEffect(() => {
    if (!isSuperAdmin) {
      setSchools([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    schoolsApi
      .allSchools()
      .then((rows) => {
        if (cancelled) return;
        setSchools(rows);
        // Forget a stored school that no longer exists.
        setSelected((current) => (current && !rows.some((s) => s.id === current) ? null : current));
      })
      .catch(() => !cancelled && setSchools([]))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [isSuperAdmin, tick]);

  // Details of the current school (only for roles allowed to read it).
  useEffect(() => {
    if (!schoolId || !user) {
      setSchool(null);
      return;
    }
    const fromList = schools.find((s) => s.id === schoolId);
    if (fromList) {
      setSchool(fromList);
      return;
    }
    if (!canCall(user.role, 'school/school_retrive/')) {
      setSchool(null);
      return;
    }
    let cancelled = false;
    schoolsApi
      .getSchool(schoolId)
      .then((row) => !cancelled && setSchool(row ?? null))
      .catch(() => !cancelled && setSchool(null));
    return () => {
      cancelled = true;
    };
  }, [schoolId, schools, user, tick]);

  const setSchoolId = useCallback((id: number | null) => {
    setSelected(id);
    try {
      if (id) window.localStorage.setItem(STORAGE_KEY, String(id));
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* preference only */
    }
  }, []);

  const value = useMemo<SchoolContextValue>(
    () => ({
      schoolId,
      school,
      schools,
      loading,
      canSwitch: isSuperAdmin,
      setSchoolId,
      reloadSchools: () => setTick((t) => t + 1),
    }),
    [schoolId, school, schools, loading, isSuperAdmin, setSchoolId],
  );

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>;
}
