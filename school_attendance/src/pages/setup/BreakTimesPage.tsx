import { setupApi, type BreakTime } from '@/api/setup';
import { CrudPage } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { after, wholeNumber } from '@/utils/validators';
import { hhmm, str } from '@/utils/format';

/** school_profile BreakTime: named breaks of the school day (no delete endpoint). */
export function BreakTimesPage() {
  const { can } = usePermissions();
  return (
    <RequireSchool>
      {(schoolId) => (
        <CrudPage<BreakTime>
          title="Break times"
          description="Breaks during the school day, in order."
          noun="break"
          deps={[schoolId]}
          load={() => setupApi.breakTimes(schoolId)}
          rowKey={(b) => b.id}
          sort={(a, b) => a.break_number - b.break_number}
          searchText={(b) => `${b.name} ${b.break_number}`}
          columns={[
            { key: 'break_number', header: '#', sortValue: (b) => b.break_number, className: 'w-16' },
            { key: 'name', header: 'Name', sortValue: (b) => b.name, render: (b) => <span className="font-medium text-slate-900">{b.name}</span> },
            { key: 'time', header: 'Time', render: (b) => `${hhmm(b.start_break)} – ${hhmm(b.end_break)}` },
          ]}
          fields={() => [
            { name: 'name', label: 'Name', required: true, maxLength: 100, placeholder: 'e.g. Lunch break' },
            { name: 'break_number', label: 'Break number', required: true, inputMode: 'numeric', validators: [wholeNumber] },
            { name: 'start_break', label: 'Starts', type: 'time', required: true },
            { name: 'end_break', label: 'Ends', type: 'time', required: true, check: (v, all) => after(() => all.start_break)(v) },
          ]}
          toValues={(b) => ({ name: b?.name ?? '', break_number: str(b?.break_number), start_break: hhmm(b?.start_break), end_break: hhmm(b?.end_break) })}
          create={
            can('school/create/break-time/')
              ? (v) => setupApi.createBreakTime({ school: schoolId, name: v.name.trim(), break_number: Number(v.break_number), start_break: v.start_break, end_break: v.end_break })
              : undefined
          }
          update={
            can('school/update/break-time/')
              ? (row, v) =>
                  setupApi.updateBreakTime({ id: row.id, school: schoolId, name: v.name.trim(), break_number: Number(v.break_number), start_break: v.start_break, end_break: v.end_break })
              : undefined
          }
        />
      )}
    </RequireSchool>
  );
}
