import { schoolsApi, type Trust, type TrustSummary } from '@/api/schools';
import { useAsync } from './useAsync';

/**
 * Trusts for the trust list and the School form dropdown.
 * The list comes from school/trust_list/ (every active trust, including trusts that no school
 * uses yet). Full details (logos, trustee, contact) are then read with trust_retrive; if one
 * cannot be read, its list row is still shown. Extra ids (a trust just created) are included too.
 */
export function useTrusts(extraIds: number[] = []) {
  return useAsync(async () => {
    const [summaries, schools] = await Promise.all([schoolsApi.listTrusts(), schoolsApi.allSchools()]);
    const byId = new Map<number, TrustSummary>(summaries.map((t) => [t.id, t]));
    for (const id of extraIds) if (!byId.has(id)) byId.set(id, { id, name: '', registration_number: '' });
    const results = await Promise.allSettled(Array.from(byId.keys()).map((id) => schoolsApi.getTrust(id)));
    const trusts: Trust[] = Array.from(byId.values()).map((summary, i) => {
      const result = results[i];
      if (result.status === 'fulfilled' && result.value.data) return result.value.data;
      return summaryAsTrust(summary);
    });
    const schoolCount = (trustId: number) => schools.filter((s) => s.trust === trustId).length;
    return { trusts: trusts.filter((t) => t.name).sort((a, b) => a.name.localeCompare(b.name)), schoolCount };
  }, [extraIds.join(',')]);
}

/** A list row shown when the trust's details cannot be read. */
function summaryAsTrust(t: TrustSummary): Trust {
  return { id: t.id, name: t.name, registration_number: t.registration_number } as Trust;
}
