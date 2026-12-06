import { useMemo, useState } from 'react';
import { Bus as BusIcon, Users, UserX } from 'lucide-react';
import { transportApi } from '@/api/transport';
import { studentsApi, type Student } from '@/api/students';
import { Badge, Button, Card, Combobox, FormField, Modal, PageHeader, Select, useToast } from '@/components/ui';
import { ConfirmIconButton, DataTable, Pagination, SearchInput, TableCard, useClientTable, type Column } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useClassrooms } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { errorMessage } from '@/api/errors';
import { SummaryCards } from '../attendance/AttendanceBits';
import { TransportTabs } from './TransportBits';
import { useTransport } from './useTransport';

export function StudentTransportPage() {
  useDocumentTitle('Student transport');
  return <RequireSchool>{(schoolId) => <StudentTransport schoolId={schoolId} />}</RequireSchool>;
}

const nameOf = (s: Student) => s.full_name || [s.first_name, s.middle_name, s.last_name].filter(Boolean).join(' ');
const busOf = (s: Student) => (s.bus === null || s.bus === undefined || s.bus === '' ? null : Number(s.bus));

/**
 * Which vehicle each student uses (StudentProfile.bus). The backend has no per-student route,
 * pickup stop or transport fee, so a student's route is the route(s) of their vehicle.
 */
function StudentTransport({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const canEdit = can('student_prof/student_update/');
  const t = useTransport(schoolId);
  const classrooms = useClassrooms(schoolId);
  const students = useAsync(async () => (await studentsApi.filter({ school: schoolId, is_active: true })).data ?? [], [schoolId]);
  const [busFilter, setBusFilter] = useState('');
  const [classId, setClassId] = useState('');
  const [assigning, setAssigning] = useState<Student | null>(null);
  const [pick, setPick] = useState('');
  const [busy, setBusy] = useState(false);

  const all = students.data ?? [];
  const counts = useMemo(() => {
    const m = new Map<number, number>();
    for (const s of all) {
      const b = busOf(s);
      if (b) m.set(b, (m.get(b) ?? 0) + 1);
    }
    return m;
  }, [all]);
  const rows = useMemo(
    () =>
      all
        .filter((s) => (busFilter === 'none' ? !busOf(s) : busFilter ? busOf(s) === Number(busFilter) : true))
        .filter((s) => (classId ? s.classroom === Number(classId) : true))
        .sort((a, b) => `${a.standard}-${a.division}-${a.roll_number}`.localeCompare(`${b.standard}-${b.division}-${b.roll_number}`, 'en', { numeric: true })),
    [all, busFilter, classId],
  );
  const table = useClientTable(rows, (s) => `${nameOf(s)} ${s.roll_number} ${s.standard}-${s.division}`, 25);
  const assigned = all.filter((s) => busOf(s)).length;

  const save = async (student: Student, bus: number | null) => {
    setBusy(true);
    try {
      await transportApi.setStudentBus(student.id, bus);
      toast.success(bus ? 'Vehicle assigned' : 'Transport removed');
      setAssigning(null);
      students.reload();
    } catch (err) {
      toast.error('Could not save', errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<Student>[] = [
    { key: 'name', header: 'Student', sortValue: (s) => nameOf(s), render: (s) => <span className="font-medium text-slate-900">{nameOf(s)}</span> },
    { key: 'class', header: 'Class', render: (s) => `${s.standard} - ${s.division}`, sortValue: (s) => `${s.standard}-${s.division}` },
    { key: 'roll_number', header: 'Roll' },
    { key: 'bus', header: 'Vehicle', render: (s) => (busOf(s) ? <Badge tone="primary">{t.busLabel(busOf(s))}</Badge> : <span className="text-slate-400">Not assigned</span>) },
    { key: 'route', header: 'Route(s)', hideOnMobile: true, render: (s) => (busOf(s) ? t.routesOf(busOf(s) as number).map((r) => r.route_name).join(', ') || '-' : '-') },
  ];

  const target = t.buses.find((b) => b.id === Number(pick));
  const full = target ? (counts.get(target.id) ?? 0) - (assigning && busOf(assigning) === target.id ? 1 : 0) >= target.capacity : false;

  return (
    <>
      <PageHeader title="Student transport" description="Assign students to a school vehicle. The route list comes from the vehicle's routes." />
      <TransportTabs />
      <SummaryCards
        items={[
          { label: 'Active students', value: all.length, icon: <Users className="h-5 w-5" /> },
          { label: 'Using transport', value: assigned, tone: 'emerald', icon: <BusIcon className="h-5 w-5" /> },
          { label: 'No transport', value: all.length - assigned, tone: 'amber', icon: <UserX className="h-5 w-5" /> },
          { label: 'Seats in fleet', value: t.buses.reduce((n, b) => n + b.capacity, 0), tone: 'sky', icon: <BusIcon className="h-5 w-5" /> },
        ]}
      />
      <TableCard
        toolbar={
          <>
            <SearchInput value={table.search} onChange={table.setSearch} placeholder="Search student" className="w-full sm:w-60" />
            <Select
              className="sm:w-48"
              value={busFilter}
              onChange={(e) => setBusFilter(e.target.value)}
              options={[{ value: 'none', label: 'No transport' }, ...t.buses.map((b) => ({ value: String(b.id), label: `${b.bus_number} (${counts.get(b.id) ?? 0}/${b.capacity})` }))]}
              placeholder="All vehicles"
              aria-label="Vehicle"
            />
            <Combobox className="w-full sm:w-40" value={classId} onChange={setClassId} options={classrooms.classroomOptions()} placeholder="Class" clearable loading={classrooms.loading} />
          </>
        }
        footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
      >
        <DataTable
          columns={columns}
          rows={table.pageRows}
          rowKey={(s) => s.id}
          loading={students.loading || t.loading}
          error={students.error ?? t.error}
          onRetry={() => {
            students.reload();
            t.reload();
          }}
          emptyTitle="No students"
          actions={
            canEdit
              ? (s) => (
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setPick(busOf(s) ? String(busOf(s)) : '');
                        setAssigning(s);
                      }}
                    >
                      {busOf(s) ? 'Change' : 'Assign'}
                    </Button>
                    {busOf(s) && (
                      <ConfirmIconButton
                        label="Remove transport"
                        icon={<UserX className="h-4 w-4" />}
                        title="Remove transport?"
                        message={`${nameOf(s)} will no longer be linked to ${t.busLabel(busOf(s))}.`}
                        confirmLabel="Remove"
                        success="Transport removed"
                        action={() => transportApi.setStudentBus(s.id, null)}
                        onDone={students.reload}
                      />
                    )}
                  </div>
                )
              : undefined
          }
        />
      </TableCard>
      <Modal
        open={assigning !== null}
        onClose={() => !busy && setAssigning(null)}
        busy={busy}
        title="Assign vehicle"
        description={assigning ? `${nameOf(assigning)} · ${assigning.standard} - ${assigning.division}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setAssigning(null)} disabled={busy}>
              Cancel
            </Button>
            <Button loading={busy} disabled={!pick || full} onClick={() => assigning && save(assigning, Number(pick))}>
              Save
            </Button>
          </>
        }
      >
        <Card className="border-0 shadow-none">
          <FormField label="Vehicle" error={full ? 'This vehicle is full (all seats are assigned).' : undefined}>
            <Combobox
              value={pick}
              onChange={setPick}
              options={t.buses.map((b) => ({
                value: String(b.id),
                label: b.bus_number,
                description: `${counts.get(b.id) ?? 0} of ${b.capacity} seats · ${t.routesOf(b.id).map((r) => r.route_name).join(', ') || 'no route'}`,
              }))}
              invalid={full}
            />
          </FormField>
        </Card>
      </Modal>
    </>
  );
}
