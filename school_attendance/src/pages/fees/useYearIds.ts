import { useAcademicYears } from '@/hooks/useSchoolData';

/**
 * Academic years with their ids (fee structures and fee records store the AcademicYear id).
 * `options` use the id as value; `nameOf(id)` gives "2026-27".
 */
export function useYearIds(schoolId: number) {
  const y = useAcademicYears(schoolId);
  const currentId = y.years.find((r) => r.is_current)?.id ?? y.years.find((r) => r.year_range === y.current)?.id ?? null;
  return {
    loading: y.loading,
    years: y.years,
    currentId,
    options: y.years
      .slice()
      .sort((a, b) => b.year_range.localeCompare(a.year_range))
      .map((r) => ({ value: String(r.id), label: r.year_range, description: r.is_current ? 'Current' : undefined })),
    nameOf: (id: number | null | undefined) => y.years.find((r) => r.id === id)?.year_range ?? '',
  };
}
