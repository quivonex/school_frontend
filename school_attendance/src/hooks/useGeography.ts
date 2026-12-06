import { useMemo } from 'react';
import { mastersApi } from '@/api/masters';
import { useAsync } from './useAsync';

/**
 * State / district / taluka lists for dependent dropdowns (public list endpoints).
 * `activeOnly` hides inactive rows (pickers); master screens show every row.
 */
export function useGeography(activeOnly = true) {
  const states = useAsync(() => (activeOnly ? mastersApi.activeStates() : mastersApi.states()), [activeOnly]);
  const districts = useAsync(() => (activeOnly ? mastersApi.activeDistricts() : mastersApi.districts()), [activeOnly]);
  const talukas = useAsync(() => (activeOnly ? mastersApi.activeTalukas() : mastersApi.talukas()), [activeOnly]);

  return useMemo(
    () => ({
      states: states.data ?? [],
      districts: districts.data ?? [],
      talukas: talukas.data ?? [],
      loading: states.loading || districts.loading || talukas.loading,
      error: states.error || districts.error || talukas.error,
      reload: () => {
        states.reload();
        districts.reload();
        talukas.reload();
      },
      stateOptions: (states.data ?? []).map((s) => ({ value: String(s.id), label: s.state_name, description: s.state_code })),
      /** Districts of one state only. */
      districtOptions: (stateId: string) =>
        (districts.data ?? []).filter((d) => String(d.state) === stateId).map((d) => ({ value: String(d.id), label: d.district_name })),
      /** Talukas of one district only. */
      talukaOptions: (districtId: string) =>
        (talukas.data ?? []).filter((t) => String(t.district) === districtId).map((t) => ({ value: String(t.id), label: t.taluka_name })),
      stateName: (id: number | null | undefined) => (states.data ?? []).find((s) => s.id === id)?.state_name ?? '',
      districtName: (id: number | null | undefined) => (districts.data ?? []).find((d) => d.id === id)?.district_name ?? '',
      talukaName: (id: number | null | undefined) => (talukas.data ?? []).find((t) => t.id === id)?.taluka_name ?? '',
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [states.data, districts.data, talukas.data, states.loading, districts.loading, talukas.loading, states.error, districts.error, talukas.error],
  );
}
