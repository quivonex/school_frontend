import { useMemo } from 'react';
import { classroomsApi, type Classroom } from '@/api/classrooms';
import { mastersApi } from '@/api/masters';
import { setupApi } from '@/api/setup';
import { teachersApi } from '@/api/teachers';
import type { ComboOption } from '@/components/ui';
import { useAsync } from './useAsync';

const naturalSort = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true });

/** Classrooms of a school with helpers for academic year → standard → division dropdowns. */
export function useClassrooms(schoolId: number | null) {
  const query = useAsync(async () => (schoolId ? classroomsApi.all(schoolId) : []), [schoolId]);
  return useMemo(() => {
    const rows: Classroom[] = query.data ?? [];
    const years = Array.from(new Set(rows.map((c) => c.academic_year).filter(Boolean))).sort().reverse();
    const inYear = (year?: string) => (year ? rows.filter((c) => c.academic_year === year) : rows);
    return {
      ...query,
      rows,
      years,
      yearOptions: years.map((y) => ({ value: y, label: y })),
      standardOptions: (year?: string): ComboOption[] =>
        Array.from(new Set(inYear(year).map((c) => c.standard))).sort(naturalSort).map((s) => ({ value: s, label: s })),
      divisionOptions: (standard: string, year?: string): ComboOption[] =>
        Array.from(new Set(inYear(year).filter((c) => c.standard === standard).map((c) => c.division)))
          .sort(naturalSort)
          .map((d) => ({ value: d, label: d })),
      classroomOptions: (year?: string): ComboOption[] =>
        inYear(year)
          .slice()
          .sort((a, b) => naturalSort(`${a.standard}-${a.division}`, `${b.standard}-${b.division}`))
          .map((c) => ({ value: String(c.id), label: `${c.standard} - ${c.division}`, description: `${c.academic_year}${c.class_teacher_name ? ` · ${c.class_teacher_name}` : ''}` })),
      find: (id: number | null | undefined) => rows.find((c) => c.id === id) ?? null,
    };
  }, [query]);
}

/** Academic years of the school (setup) and the current one. */
export function useAcademicYears(schoolId: number | null) {
  const years = useAsync(async () => (schoolId ? setupApi.years(schoolId) : []), [schoolId]);
  const current = useAsync(async () => (schoolId ? (await setupApi.currentYear(schoolId)).data : null), [schoolId]);
  return {
    years: years.data ?? [],
    current: current.data?.year_range ?? '',
    loading: years.loading || current.loading,
    options: (years.data ?? []).map((y) => ({ value: y.year_range, label: y.year_range, description: y.is_current ? 'Current' : undefined })),
  };
}

/** Caste / religion / category names of the school (student forms store the names). */
export function useSchoolMasterOptions(schoolId: number | null) {
  const query = useAsync(async () => {
    if (!schoolId) return { cast: [], religion: [], category: [] };
    const [cast, religion, category] = await Promise.all([
      mastersApi.schoolMasters('cast', schoolId).catch(() => []),
      mastersApi.schoolMasters('religion', schoolId).catch(() => []),
      mastersApi.schoolMasters('category', schoolId).catch(() => []),
    ]);
    return { cast, religion, category };
  }, [schoolId]);
  const toOptions = (rows: Array<{ name: string }> = [], current?: string): ComboOption[] => {
    const names = rows.map((r) => r.name);
    // Keep a stored value that is no longer in the master list.
    if (current && !names.includes(current)) names.unshift(current);
    return names.map((n) => ({ value: n, label: n }));
  };
  return {
    loading: query.loading,
    caste: (current?: string) => toOptions(query.data?.cast, current),
    religion: (current?: string) => toOptions(query.data?.religion, current),
    category: (current?: string) => toOptions(query.data?.category, current),
  };
}

/** {id, name} of the school's teachers. */
export function useTeacherNames(schoolId: number | null) {
  const query = useAsync(async () => (schoolId ? teachersApi.names(schoolId) : []), [schoolId]);
  return {
    ...query,
    options: (query.data ?? []).map((t) => ({ value: String(t.id), label: t.name || `Teacher #${t.id}` })),
    name: (id: number | null | undefined) => (query.data ?? []).find((t) => t.id === id)?.name ?? '',
  };
}

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((v) => ({ value: v, label: v }));
export const GENDERS = ['Male', 'Female', 'Other'].map((v) => ({ value: v, label: v }));
export const YES_NO = ['No', 'Yes'].map((v) => ({ value: v, label: v }));
