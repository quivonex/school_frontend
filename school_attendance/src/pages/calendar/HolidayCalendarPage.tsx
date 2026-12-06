import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, PartyPopper, Pencil, Plus, Trash2 } from 'lucide-react';
import { leaveApi, type Holiday } from '@/api/leave';
import { classroomsApi, type SchoolEvent } from '@/api/classrooms';
import { errorMessage } from '@/api/errors';
import { Badge, Button, Card, CardBody, CardHeader, ConfirmDialog, EmptyState, IconButton, PageHeader, Select, useToast } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, useClientTable, type Column } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';
import { thisMonth, todayIso } from '../attendance/attendanceCodes';
import { LeaveTabs } from '../leave/LeaveBits';
import { MONTH_NAMES, holidayEnd, holidayLength, holidaysInMonth, holidaysOn, monthNameOf, monthWeeks, shiftMonth } from './calendarUtils';

export function HolidayCalendarPage() {
  useDocumentTitle('Holiday calendar');
  return <RequireSchool>{(schoolId) => <Calendar schoolId={schoolId} />}</RequireSchool>;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * School holidays (school_leave_cal) in a month view together with school events
 * (event_retrieveAll). Paid holidays are not counted as working days in the attendance reports.
 */
function Calendar({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const canCreate = can('school_leave_cal/create/');
  const canUpdate = can('school_leave_cal/update/');
  const canDelete = can('school_leave_cal/soft_delete/');
  const holidays = useAsync(() => leaveApi.holidays(schoolId), [schoolId]);
  const events = useAsync(async () => (can('school_class/event_retrieveAll/') ? classroomsApi.events(schoolId) : []), [schoolId]);
  const [month, setMonth] = useState(thisMonth());
  const [editing, setEditing] = useState<Holiday | 'new' | null>(null);
  const [newFrom, setNewFrom] = useState(todayIso());
  const [deleting, setDeleting] = useState<Holiday | null>(null);
  const [kind, setKind] = useState('');
  const [when, setWhen] = useState('upcoming');
  const today = todayIso();

  const all = useMemo(() => (holidays.data ?? []).filter((h) => h.from_date).sort((a, b) => String(a.from_date).localeCompare(String(b.from_date))), [holidays.data]);
  const eventList: SchoolEvent[] = events.data ?? [];
  const weeks = monthWeeks(month);
  const [y, m] = month.split('-').map(Number);
  const inMonth = holidaysInMonth(month, all);
  const monthEvents = eventList.filter((e) => e.event_date?.startsWith(month));

  const upcoming = useMemo(() => {
    const items = [
      ...all.filter((h) => holidayEnd(h) >= today).map((h) => ({ key: `h${h.id}`, date: String(h.from_date), title: h.festival, kind: 'holiday' as const, holiday: h })),
      ...eventList.filter((e) => e.event_date >= today).map((e) => ({ key: `e${e.event_id}`, date: e.event_date, title: e.event_name, kind: 'event' as const, holiday: null })),
    ];
    return items.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8);
  }, [all, eventList, today]);

  const listed = all.filter((h) => (kind === 'paid' ? h.paid_holiday : kind === 'unpaid' ? !h.paid_holiday : true)).filter((h) => (when === 'upcoming' ? holidayEnd(h) >= today : when === 'past' ? holidayEnd(h) < today : true));
  const table = useClientTable(listed, (h) => `${h.festival} ${h.month} ${h.from_date}`, 10);
  const current = editing && editing !== 'new' ? editing : null;

  const columns: Column<Holiday>[] = [
    { key: 'festival', header: 'Holiday', render: (h) => <span className="font-medium text-slate-900">{h.festival}</span>, sortValue: (h) => h.festival },
    {
      key: 'dates',
      header: 'Dates',
      render: (h) => (
        <span className="whitespace-nowrap">
          {formatDate(h.from_date)}
          {h.to_date && h.to_date !== h.from_date ? ` – ${formatDate(h.to_date)}` : ''}
        </span>
      ),
      sortValue: (h) => h.from_date,
    },
    { key: 'days', header: 'Days', align: 'center', render: (h) => holidayLength(h) },
    { key: 'paid', header: 'Type', render: (h) => (h.paid_holiday ? <Badge tone="success">Paid holiday</Badge> : <Badge>Unpaid</Badge>) },
  ];

  return (
    <>
      <PageHeader
        title="Holiday calendar"
        description="School holidays and events. Paid holidays are not counted as working days in attendance reports."
        actions={
          canCreate && (
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setNewFrom(today);
                setEditing('new');
              }}
            >
              Add holiday
            </Button>
          )
        }
      />
      <LeaveTabs />
      <div className="mb-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            icon={<CalendarDays className="h-5 w-5" />}
            title={`${MONTH_NAMES[m - 1]} ${y}`}
            description={`${inMonth.length} holiday(s) · ${monthEvents.length} event(s)`}
            actions={
              <div className="flex items-center gap-1">
                <IconButton label="Previous month" icon={<ChevronLeft className="h-4 w-4" />} onClick={() => setMonth(shiftMonth(month, -1))} />
                <Button size="sm" variant="outline" onClick={() => setMonth(thisMonth())}>
                  Today
                </Button>
                <IconButton label="Next month" icon={<ChevronRight className="h-4 w-4" />} onClick={() => setMonth(shiftMonth(month, 1))} />
              </div>
            }
          />
          <CardBody>
            {holidays.error && <p className="mb-3 text-sm text-red-600">Could not load holidays: {holidays.error}</p>}
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500">
              {WEEKDAYS.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {weeks.flat().map((date, i) => {
                if (!date) return <div key={`x${i}`} className="min-h-16 rounded-lg bg-slate-50/50 sm:min-h-20" />;
                const hs = holidaysOn(date, all);
                const es = eventList.filter((e) => e.event_date === date);
                const sunday = i % 7 === 6;
                const clickable = canCreate && hs.length === 0;
                return (
                  <button
                    key={date}
                    type="button"
                    disabled={!clickable}
                    onClick={() => {
                      setNewFrom(date);
                      setEditing('new');
                    }}
                    title={[...hs.map((h) => `${h.festival}${h.paid_holiday ? ' (paid)' : ''}`), ...es.map((e) => `Event: ${e.event_name}`)].join('\n') || undefined}
                    className={cn(
                      'flex min-h-16 flex-col items-stretch gap-0.5 rounded-lg border p-1 text-left sm:min-h-20',
                      hs.length ? 'border-rose-200 bg-rose-50' : sunday ? 'border-slate-100 bg-slate-50' : 'border-slate-100 bg-white',
                      clickable && 'hover:border-primary-300',
                      date === today && 'ring-2 ring-primary-500',
                    )}
                  >
                    <span className={cn('text-xs font-semibold', hs.length || sunday ? 'text-rose-700' : 'text-slate-700')}>{Number(date.slice(8))}</span>
                    {hs.slice(0, 2).map((h) => (
                      <span key={h.id} className={cn('truncate rounded px-1 text-[10px] font-medium', h.paid_holiday ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800')}>
                        {h.festival}
                      </span>
                    ))}
                    {es.slice(0, 2).map((e) => (
                      <span key={e.event_id} className="truncate rounded bg-sky-100 px-1 text-[10px] font-medium text-sky-800">
                        {e.event_name}
                      </span>
                    ))}
                    {hs.length + es.length > 4 && <span className="text-[10px] text-slate-500">+{hs.length + es.length - 4}</span>}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-rose-100 ring-1 ring-rose-200" /> Paid holiday
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-amber-100 ring-1 ring-amber-200" /> Unpaid holiday
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-sky-100 ring-1 ring-sky-200" /> Event
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-slate-50 ring-1 ring-slate-200" /> Sunday
              </span>
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardHeader icon={<PartyPopper className="h-5 w-5" />} title="Coming up" />
          {upcoming.length === 0 ? (
            <EmptyState title="Nothing coming up" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {upcoming.map((u) => (
                <li key={u.key} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{u.title}</p>
                    <p className="text-xs text-slate-500">
                      {formatDate(u.date)}
                      {u.holiday && holidayLength(u.holiday) > 1 ? ` · ${holidayLength(u.holiday)} days` : ''}
                    </p>
                  </div>
                  {u.kind === 'holiday' ? <Badge tone={u.holiday?.paid_holiday ? 'success' : 'neutral'}>{u.holiday?.paid_holiday ? 'Paid holiday' : 'Holiday'}</Badge> : <Badge tone="info">Event</Badge>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <TableCard
        toolbar={
          <>
            <SearchInput value={table.search} onChange={table.setSearch} placeholder="Search holidays" className="w-full sm:w-60" />
            <Select
              className="sm:w-36"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              options={[
                { value: 'paid', label: 'Paid' },
                { value: 'unpaid', label: 'Unpaid' },
              ]}
              placeholder="Any type"
              aria-label="Type"
            />
            <Select
              className="sm:w-36"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              options={[
                { value: 'upcoming', label: 'Upcoming' },
                { value: 'past', label: 'Past' },
              ]}
              placeholder="All dates"
              aria-label="When"
            />
          </>
        }
        footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
      >
        <DataTable
          columns={columns}
          rows={table.pageRows}
          rowKey={(h) => h.id}
          loading={holidays.loading}
          error={holidays.error}
          onRetry={holidays.reload}
          emptyTitle="No holidays"
          actions={
            canUpdate || canDelete
              ? (h) => (
                  <div className="flex gap-1">
                    {canUpdate && (
                      <IconButton label="Edit" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditing(h)} />
                    )}
                    {canDelete && (
                      <IconButton label="Delete" tone="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDeleting(h)} />
                    )}
                  </div>
                )
              : undefined
          }
        />
      </TableCard>

      <EntityFormModal
        open={editing !== null}
        title={current ? 'Edit holiday' : 'Add holiday'}
        size="md"
        initialValues={{
          festival: current?.festival ?? '',
          from_date: current?.from_date ?? newFrom,
          to_date: current?.to_date ?? current?.from_date ?? newFrom,
          paid_holiday: String(current?.paid_holiday ?? true),
        }}
        fields={[
          { name: 'festival', label: 'Holiday / festival', required: true, wide: true, maxLength: 100 },
          { name: 'from_date', label: 'From', type: 'date', required: true },
          { name: 'to_date', label: 'To', type: 'date', required: true, check: (to, v) => (to && v.from_date && to < v.from_date ? 'The end date is before the start date.' : null) },
          { name: 'paid_holiday', label: 'Paid holiday (not a working day in attendance reports)', type: 'checkbox', wide: true },
        ]}
        onClose={() => setEditing(null)}
        onSubmit={async (v) => {
          const payload = { school_id: schoolId, festival: v.festival.trim(), from_date: v.from_date, to_date: v.to_date, month: monthNameOf(v.from_date), paid_holiday: v.paid_holiday === 'true' };
          if (current) {
            await leaveApi.updateHoliday({ id: current.id, ...payload });
            toast.success('Holiday updated');
          } else {
            await leaveApi.createHoliday(payload);
            toast.success('Holiday added');
          }
          setEditing(null);
          setMonth(v.from_date.slice(0, 7));
          holidays.reload();
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="Delete this holiday?"
        message={deleting ? `${deleting.festival} (${formatDate(deleting.from_date)}) will be removed from the calendar.` : ''}
        confirmLabel="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await leaveApi.deleteHoliday(deleting.id);
            toast.success('Holiday deleted');
            holidays.reload();
          } catch (err) {
            toast.error('Could not delete the holiday', errorMessage(err));
          }
          setDeleting(null);
        }}
      />
    </>
  );
}
