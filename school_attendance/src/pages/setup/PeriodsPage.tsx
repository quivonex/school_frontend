import { setupApi, type Period } from '@/api/setup';
import { Badge } from '@/components/ui';
import { CrudPage } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { after, wholeNumber } from '@/utils/validators';
import { bool, hhmm, str } from '@/utils/format';

/** school_profile Period: numbered periods with times. No delete endpoint: deactivate instead. */
export function PeriodsPage() {
  const { can } = usePermissions();
  return (
    <RequireSchool>
      {(schoolId) => (
        <CrudPage<Period>
          title="Periods"
          description="Numbered teaching periods of the school day."
          noun="period"
          deps={[schoolId]}
          load={() => setupApi.periods(schoolId)}
          rowKey={(p) => p.id}
          sort={(a, b) => a.period_number - b.period_number}
          searchText={(p) => `period ${p.period_number} ${p.start_time} ${p.end_time}`}
          columns={[
            { key: 'period_number', header: 'Period', sortValue: (p) => p.period_number, render: (p) => <span className="font-medium">Period {p.period_number}</span> },
            { key: 'time', header: 'Time', render: (p) => `${hhmm(p.start_time)} – ${hhmm(p.end_time)}` },
            { key: 'is_active', header: 'Status', render: (p) => <Badge tone={p.is_active ? 'success' : 'neutral'}>{p.is_active ? 'Active' : 'Inactive'}</Badge> },
          ]}
          fields={() => [
            { name: 'period_number', label: 'Period number', required: true, inputMode: 'numeric', validators: [wholeNumber] },
            { name: 'is_active', label: 'Active', type: 'checkbox' },
            { name: 'start_time', label: 'Starts', type: 'time', required: true },
            { name: 'end_time', label: 'Ends', type: 'time', required: true, check: (v, all) => after(() => all.start_time)(v) },
          ]}
          toValues={(p) => ({
            period_number: str(p?.period_number),
            start_time: hhmm(p?.start_time),
            end_time: hhmm(p?.end_time),
            is_active: p ? str(p.is_active) : 'true',
          })}
          create={
            can('school/create/period/')
              ? (v) =>
                  setupApi.createPeriod({ school: schoolId, period_number: Number(v.period_number), start_time: v.start_time, end_time: v.end_time, is_active: bool(v.is_active) })
              : undefined
          }
          update={
            can('school/update/period/')
              ? (row, v) =>
                  setupApi.updatePeriod({ id: row.id, school: schoolId, period_number: Number(v.period_number), start_time: v.start_time, end_time: v.end_time, is_active: bool(v.is_active) })
              : undefined
          }
        />
      )}
    </RequireSchool>
  );
}
