import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { setupApi, WEEKDAYS, type PeriodSlot, type TimeMaster } from '@/api/setup';
import { Alert, Badge, Button, IconButton, Input } from '@/components/ui';
import { CrudPage } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { after } from '@/utils/validators';
import { bool, hhmm, str } from '@/utils/format';

const DAY_ORDER: Record<string, number> = Object.fromEntries(WEEKDAYS.map((d, i) => [d.value, i]));

/**
 * Time master: one entry per weekday with the day's start / end and its periods (JSON list of
 * {period_number, start_time, end_time}). Break times are shown but cannot be linked here: the
 * backend serializer makes `break_time` read-only.
 */
export function TimeMasterPage() {
  const { can } = usePermissions();
  const [slots, setSlots] = useState<PeriodSlot[]>([]);
  const [slotError, setSlotError] = useState<string | null>(null);

  const validSlots = (): PeriodSlot[] => {
    for (const slot of slots) {
      if (!slot.start_time || !slot.end_time) throw formError('Every period needs a start and end time.');
      if (slot.end_time <= slot.start_time) throw formError(`Period ${slot.period_number}: the end must be after the start.`);
    }
    return slots.map((s, i) => ({ period_number: i + 1, start_time: s.start_time, end_time: s.end_time }));
  };
  const formError = (message: string) => {
    setSlotError(message);
    return new Error(message);
  };

  const editor = (
    <div className="space-y-2 rounded-lg border border-slate-200 p-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-700">Periods of the day</p>
        <Button
          size="sm"
          variant="secondary"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setSlots((list) => [...list, { period_number: list.length + 1, start_time: list.at(-1)?.end_time ?? '', end_time: '' }])}
        >
          Add period
        </Button>
      </div>
      {slotError && <p className="text-xs text-red-600">{slotError}</p>}
      {slots.length === 0 && <p className="text-xs text-slate-500">No periods yet. Add them in order.</p>}
      {slots.map((slot, index) => (
        <div key={index} className="flex items-center gap-2">
          <span className="w-16 shrink-0 text-xs font-medium text-slate-500">Period {index + 1}</span>
          <Input
            type="time"
            aria-label={`Period ${index + 1} start`}
            value={slot.start_time}
            onChange={(e) => {
              setSlotError(null);
              setSlots((list) => list.map((s, i) => (i === index ? { ...s, start_time: e.target.value } : s)));
            }}
          />
          <Input
            type="time"
            aria-label={`Period ${index + 1} end`}
            value={slot.end_time}
            onChange={(e) => {
              setSlotError(null);
              setSlots((list) => list.map((s, i) => (i === index ? { ...s, end_time: e.target.value } : s)));
            }}
          />
          <IconButton label={`Remove period ${index + 1}`} tone="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setSlots((list) => list.filter((_, i) => i !== index))} />
        </div>
      ))}
    </div>
  );

  return (
    <RequireSchool>
      {(schoolId) => (
        <CrudPage<TimeMaster>
          title="Time master"
          description="School day timings and periods for each weekday."
          noun="weekday timing"
          deps={[schoolId]}
          load={() => setupApi.timeMasters(schoolId)}
          rowKey={(t) => t.id}
          sort={(a, b) => (DAY_ORDER[a.weekday] ?? 9) - (DAY_ORDER[b.weekday] ?? 9)}
          searchText={(t) => `${t.weekday} ${t.weekday_display}`}
          formSize="xl"
          intro={
            <Alert tone="info" className="mb-4">
              Add one entry per weekday. Breaks are managed on the Break times page; the backend does not allow linking them to a weekday from here.
            </Alert>
          }
          columns={[
            { key: 'weekday', header: 'Day', sortValue: (t) => DAY_ORDER[t.weekday] ?? 9, render: (t) => <span className="font-medium text-slate-900">{t.weekday_display || t.weekday}</span> },
            { key: 'time', header: 'School hours', render: (t) => `${hhmm(t.start_time)} – ${hhmm(t.end_time)}` },
            { key: 'periods', header: 'Periods', align: 'center', render: (t) => t.periods?.length ?? 0 },
            { key: 'breaks', header: 'Breaks', hideOnMobile: true, render: (t) => (t.break_time?.length ? t.break_time.map((b) => b.name).join(', ') : '-') },
            { key: 'is_active', header: 'Status', render: (t) => <Badge tone={t.is_active ? 'success' : 'neutral'}>{t.is_active ? 'Active' : 'Inactive'}</Badge> },
          ]}
          fields={() => [
            { name: 'weekday', label: 'Weekday', type: 'select', required: true, options: WEEKDAYS.map((d) => ({ value: d.value, label: d.label })) },
            { name: 'is_active', label: 'Active', type: 'checkbox' },
            { name: 'start_time', label: 'Day starts', type: 'time', required: true },
            { name: 'end_time', label: 'Day ends', type: 'time', required: true, check: (v, all) => after(() => all.start_time)(v) },
          ]}
          toValues={(t) => ({ weekday: t?.weekday ?? '', start_time: hhmm(t?.start_time), end_time: hhmm(t?.end_time), is_active: t ? str(t.is_active) : 'true' })}
          onOpenForm={(t) => {
            // Load the row's periods into the editor each time the form opens.
            setSlotError(null);
            setSlots((t?.periods ?? []).map((p) => ({ period_number: p.period_number, start_time: hhmm(p.start_time), end_time: hhmm(p.end_time) })));
          }}
          formChildren={editor}
          create={
            can('school/create/time-master/')
              ? async (v) =>
                  setupApi.createTimeMaster({ school: schoolId, weekday: v.weekday, start_time: v.start_time, end_time: v.end_time, is_active: bool(v.is_active), periods: validSlots() })
              : undefined
          }
          update={
            can('school/update/time-master/')
              ? async (row, v) =>
                  setupApi.updateTimeMaster({ id: row.id, school: schoolId, weekday: v.weekday, start_time: v.start_time, end_time: v.end_time, is_active: bool(v.is_active), periods: validSlots() })
              : undefined
          }
        />
      )}
    </RequireSchool>
  );
}
