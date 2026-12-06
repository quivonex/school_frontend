import { setupApi } from '@/api/setup';
import { useAsync } from '@/hooks/useAsync';

/** The school's Period, Time Master and Break Time settings (School setup, batch 2). */
export function useSchoolTimes(schoolId: number | null) {
  return useAsync(async () => {
    if (!schoolId) return { periods: [], timeMasters: [], breaks: [] };
    const [periods, timeMasters, breaks] = await Promise.all([
      setupApi.periods(schoolId).catch(() => []),
      setupApi.timeMasters(schoolId).catch(() => []),
      setupApi.breakTimes(schoolId).catch(() => []),
    ]);
    return { periods, timeMasters, breaks };
  }, [schoolId]);
}
