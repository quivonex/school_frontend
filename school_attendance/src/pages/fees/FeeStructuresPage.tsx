import { TriangleAlert } from 'lucide-react';
import { FEE_HEADS, feesApi, headsTotal, amount, type FeeStructure } from '@/api/fees';
import { Alert } from '@/components/ui';
import { CrudPage } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useClassrooms } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrency } from '@/utils/format';
import { FeesTabs } from './FeeBits';
import { useYearIds } from './useYearIds';
import { moneyError } from './feeUtils';

export function FeeStructuresPage() {
  useDocumentTitle('Fee structures');
  return <RequireSchool>{(schoolId) => <Structures schoolId={schoolId} />}</RequireSchool>;
}

/**
 * Fee heads per standard and academic year. The total is set by the backend when the structure is
 * created (Bus is not included) and is not recalculated when it is edited, so a changed structure
 * shows a warning when its stored total no longer matches the heads.
 */
function Structures({ schoolId }: { schoolId: number }) {
  const { can } = usePermissions();
  const years = useYearIds(schoolId);
  const classrooms = useClassrooms(schoolId);
  const standards = classrooms.standardOptions();

  return (
    <CrudPage<FeeStructure>
      title="Fee structures"
      description="Fee heads of each standard for an academic year."
      noun="fee structure"
      deps={[schoolId]}
      load={() => feesApi.structures(schoolId)}
      rowKey={(s) => s.id}
      sort={(a, b) => years.nameOf(b.year).localeCompare(years.nameOf(a.year)) || String(a.standard).localeCompare(String(b.standard), 'en', { numeric: true })}
      searchText={(s) => `${s.standard} ${years.nameOf(s.year)} ${s.remark ?? ''}`}
      intro={
        <>
          <FeesTabs />
          <Alert tone="info" className="mb-4">
            The total is calculated by the server when a structure is created and does not include Bus. Editing a structure does not change its stored total;
            create a new structure if the total must change.
          </Alert>
        </>
      }
      columns={[
        { key: 'standard', header: 'Standard', sortValue: (s) => s.standard, render: (s) => <span className="font-medium text-slate-900">{s.standard ?? '-'}</span> },
        { key: 'year', header: 'Year', render: (s) => years.nameOf(s.year) || '-', sortValue: (s) => years.nameOf(s.year) },
        { key: 'Tution', header: 'Tuition', align: 'right', hideOnMobile: true, render: (s) => formatCurrency(s.Tution) },
        { key: 'bus', header: 'Bus', align: 'right', hideOnMobile: true, render: (s) => formatCurrency(s.bus) },
        {
          key: 'Total_amount',
          header: 'Total (stored)',
          align: 'right',
          sortValue: (s) => amount(s.Total_amount),
          render: (s) => {
            const mismatch = Math.abs(headsTotal(s) - amount(s.Total_amount)) >= 0.01;
            return (
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                {mismatch && (
                  <span title={`The heads add up to ${formatCurrency(headsTotal(s))}; the stored total was not updated after an edit.`}>
                    <TriangleAlert className="h-4 w-4 text-amber-500" />
                  </span>
                )}
                {formatCurrency(s.Total_amount)}
              </span>
            );
          },
        },
        { key: 'remark', header: 'Remark', hideOnMobile: true },
      ]}
      fields={(row) => (values) => [
        { name: 'year', label: 'Academic year', type: 'select', required: true, options: years.options, loading: years.loading },
        {
          name: 'standard',
          label: 'Standard',
          type: 'combobox',
          required: true,
          options: standards.some((o) => o.value === values.standard) || !values.standard ? standards : [{ value: values.standard, label: values.standard }, ...standards],
        },
        ...FEE_HEADS.map((h) => ({
          name: h.key,
          label: `${h.label} (₹)`,
          inputMode: 'decimal' as const,
          check: (v: string) => moneyError(v),
          hint: h.key === 'bus' ? 'Not included in the total' : undefined,
        })),
        {
          name: 'remark',
          label: 'Remark',
          wide: true,
          maxLength: 200,
          hint: row
            ? `Heads add up to ${formatCurrency(headsTotal(values))}; the stored total stays ${formatCurrency(row.Total_amount)}.`
            : `Total saved by the server: ${formatCurrency(headsTotal(values))} (without Bus).`,
        },
      ]}
      toValues={(s) => ({
        year: s?.year ? String(s.year) : years.currentId ? String(years.currentId) : '',
        standard: s?.standard ?? '',
        ...Object.fromEntries(FEE_HEADS.map((h) => [h.key, s?.[h.key] ?? ''])),
        remark: s?.remark ?? '',
      })}
      create={can('feeStucture/fee-structure-create/') ? (v) => feesApi.createStructure({ school: schoolId, ...toPayload(v) }) : undefined}
      update={can('feeStucture/update-fee-structure/') ? (row, v) => feesApi.updateStructure({ id: row.id, school: schoolId, ...toPayload(v) }) : undefined}
    />
  );
}

function toPayload(v: Record<string, string>) {
  return {
    year: Number(v.year),
    standard: v.standard,
    remark: v.remark.trim(),
    ...Object.fromEntries(FEE_HEADS.map((h) => [h.key, v[h.key].trim() || '0'])),
  };
}
