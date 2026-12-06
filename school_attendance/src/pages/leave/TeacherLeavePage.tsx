import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { CalendarMinus, Check, Plus, Settings2, X } from 'lucide-react';
import type { Filters } from '@/api/schools';
import { LEAVE_STATUSES, TEACHER_LEAVE_TYPES, isPending, leaveApi, leaveDays, type TeacherLeave } from '@/api/leave';
import { teachersApi, type Teacher } from '@/api/teachers';
import { errorMessage } from '@/api/errors';
import { Alert, Button, Combobox, ConfirmDialog, Input, PageHeader, Select, StatCard, useToast } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, useClientTable, type Column } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useMyTeacherId } from '@/hooks/useAcademics';
import { useTeacherNames } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { todayIso } from '../attendance/attendanceCodes';
import { DateRange, LeaveStatusBadge, LeaveTabs } from './LeaveBits';

export function TeacherLeavePage() {
  useDocumentTitle('Teacher leave');
  const myTeacherId = useMyTeacherId();
  const { role } = usePermissions();
  // Students only have student leave.
  if (role === 'STUDENT') return <Navigate to="/leave/students" replace />;
  return <RequireSchool>{(schoolId) => (myTeacherId ? <MyLeave schoolId={schoolId} teacherId={myTeacherId} /> : <LeaveRequests schoolId={schoolId} />)}</RequireSchool>;
}

/** Remaining days per leave type, as stored on the teacher profile (the backend deducts on apply). */
function balanceOf(teacher: Teacher | null | undefined, type: string): number | null {
  if (!teacher) return null;
  const value = type === 'Casual' ? teacher.no_casual_leave : type === 'Sick' ? teacher.no_sick_leave : type === 'Paid' ? teacher.no_paid_leave : null;
  return value === null || value === undefined ? null : Number(value);
}

// ---- Teacher: balance, apply, own applications -------------------------------------------

function MyLeave({ schoolId, teacherId }: { schoolId: number; teacherId: number }) {
  const toast = useToast();
  const profile = useAsync(async () => (await teachersApi.get(teacherId)).data, [teacherId]);
  const list = useAsync(() => leaveApi.teacherOwn(teacherId), [teacherId]);
  const [applying, setApplying] = useState(false);
  const rows = useMemo(() => (list.data ?? []).slice().sort((a, b) => b.start_date.localeCompare(a.start_date)), [list.data]);
  const table = useClientTable(rows, (r) => `${r.leave_type} ${r.status} ${r.reason}`);

  const columns: Column<TeacherLeave>[] = [
    { key: 'dates', header: 'Dates', render: (r) => <DateRange start={r.start_date} end={r.end_date} />, sortValue: (r) => r.start_date },
    { key: 'days', header: 'Days', align: 'center', render: (r) => leaveDays(r.start_date, r.end_date) },
    { key: 'leave_type', header: 'Type' },
    { key: 'reason', header: 'Reason', hideOnMobile: true, render: (r) => <span className="line-clamp-2 text-slate-600">{r.reason}</span> },
    { key: 'status', header: 'Status', render: (r) => <LeaveStatusBadge status={r.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="My leave"
        description="Days are taken from your balance when you apply and given back if the leave is rejected."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setApplying(true)}>
            Apply for leave
          </Button>
        }
      />
      <LeaveTabs />
      {profile.error && <Alert tone="warning" className="mb-4">Could not load your leave balance: {profile.error}</Alert>}
      <div className="mb-5 grid grid-cols-3 gap-3">
        {TEACHER_LEAVE_TYPES.map((t, i) => (
          <StatCard key={t} label={`${t} leave left`} value={profile.loading ? '…' : (balanceOf(profile.data, t) ?? '-')} tone={(['indigo', 'amber', 'emerald'] as const)[i]} icon={<CalendarMinus className="h-5 w-5" />} />
        ))}
      </div>
      <TableCard
        toolbar={<SearchInput value={table.search} onChange={table.setSearch} placeholder="Search type, status or reason" className="w-full sm:w-72" />}
        footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
      >
        <DataTable columns={columns} rows={table.pageRows} rowKey={(r) => r.id} loading={list.loading} error={list.error} onRetry={list.reload} emptyTitle="No leave applications" />
      </TableCard>
      <EntityFormModal
        open={applying}
        title="Apply for leave"
        submitLabel="Apply"
        size="md"
        initialValues={{ leave_type: 'Casual', start_date: todayIso(), end_date: todayIso(), reason: '' }}
        fields={(v) => {
          const days = leaveDays(v.start_date, v.end_date);
          const left = balanceOf(profile.data, v.leave_type);
          return [
            { name: 'leave_type', label: 'Leave type', type: 'select', required: true, options: TEACHER_LEAVE_TYPES.map((t) => ({ value: t, label: t })), wide: true, hint: left === null ? undefined : `${left} day(s) left` },
            { name: 'start_date', label: 'From', type: 'date', required: true },
            {
              name: 'end_date',
              label: 'To',
              type: 'date',
              required: true,
              hint: days ? `${days} day(s), Sundays and holidays included (as the server counts them)` : undefined,
              check: (end, all) => (end && all.start_date && end < all.start_date ? 'The end date is before the start date.' : left !== null && days > left ? `Only ${left} ${all.leave_type.toLowerCase()} day(s) left.` : null),
            },
            { name: 'reason', label: 'Reason', type: 'textarea', required: true, wide: true, maxLength: 500 },
          ];
        }}
        onClose={() => setApplying(false)}
        onSubmit={async (v) => {
          await leaveApi.applyTeacher({ school: schoolId, user: teacherId, leave_type: v.leave_type, start_date: v.start_date, end_date: v.end_date, reason: v.reason.trim() });
          toast.success('Leave applied', 'It is waiting for approval.');
          setApplying(false);
          list.reload();
          profile.reload();
        }}
      />
    </>
  );
}

// ---- Admin / staff: every teacher's applications -----------------------------------------

function LeaveRequests({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const navigate = useNavigate();
  const { can } = usePermissions();
  const canDecide = can('leave_app/leave_approval/');
  const teachers = useTeacherNames(schoolId);
  const [status, setStatus] = useState('Pending');
  const [teacher, setTeacher] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rejecting, setRejecting] = useState<TeacherLeave | null>(null);

  // Every matching row (no page params), so the counts below cover the full result.
  const list = useAsync(async () => {
    const filters: Filters = { school: schoolId };
    if (status) filters.status = status;
    if (teacher) filters.user = Number(teacher);
    if (from) filters.end_date__gte = from;
    if (to) filters.start_date__lte = to;
    return (await leaveApi.filterTeacher(filters)).data ?? [];
  }, [schoolId, status, teacher, from, to]);
  const rows = useMemo(() => (list.data ?? []).slice().sort((a, b) => b.start_date.localeCompare(a.start_date)), [list.data]);
  const table = useClientTable(rows, (r) => `${teachers.name(r.user)} ${r.leave_type} ${r.reason}`);

  const decide = async (row: TeacherLeave, action: 'approve' | 'reject') => {
    if (busyId) return;
    setBusyId(row.id);
    try {
      await leaveApi.decideTeacher(row.id, action);
      toast.success(action === 'approve' ? 'Leave approved' : 'Leave rejected', action === 'reject' ? 'The days were given back to the teacher.' : undefined);
      list.reload();
    } catch (err) {
      toast.error('Could not update the leave', errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const columns: Column<TeacherLeave>[] = [
    { key: 'teacher', header: 'Teacher', render: (r) => <span className="font-medium text-slate-900">{teachers.name(r.user) || `Teacher #${r.user}`}</span>, sortValue: (r) => teachers.name(r.user) },
    { key: 'dates', header: 'Dates', render: (r) => <DateRange start={r.start_date} end={r.end_date} />, sortValue: (r) => r.start_date },
    { key: 'days', header: 'Days', align: 'center', render: (r) => leaveDays(r.start_date, r.end_date) },
    { key: 'leave_type', header: 'Type' },
    { key: 'reason', header: 'Reason', hideOnMobile: true, render: (r) => <span className="line-clamp-2 text-slate-600">{r.reason}</span> },
    { key: 'status', header: 'Status', render: (r) => <LeaveStatusBadge status={r.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Teacher leave"
        description="Leave applications of the teachers. Rejecting gives the days back to the teacher's balance."
        actions={
          can('school/leave_policy_retriveAll/') && (
            <Button variant="outline" leftIcon={<Settings2 className="h-4 w-4" />} onClick={() => navigate('/setup/leave-policies')}>
              Leave policies
            </Button>
          )
        }
      />
      <LeaveTabs />
      <TableCard
        toolbar={
          <>
            <SearchInput value={table.search} onChange={table.setSearch} placeholder="Search" className="w-full sm:w-52" />
            <Select
              className="sm:w-36"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={LEAVE_STATUSES.map((s) => ({ value: s, label: s }))}
              placeholder="Any status"
              aria-label="Status"
            />
            <Combobox className="w-full sm:w-48" value={teacher} onChange={setTeacher} options={teachers.options} placeholder="Teacher" clearable loading={teachers.loading} />
            <div className="flex items-center gap-2">
              <Input type="date" aria-label="From" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
              <span className="text-xs text-slate-400">to</span>
              <Input type="date" aria-label="To" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
            </div>
          </>
        }
        footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
      >
        <DataTable
          columns={columns}
          rows={table.pageRows}
          rowKey={(r) => r.id}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          emptyTitle={status === 'Pending' ? 'No pending applications' : 'No leave applications'}
          actions={
            canDecide
              ? (r) =>
                  isPending(r.status) && (
                    <div className="flex gap-1.5">
                      <Button size="sm" variant="outline" leftIcon={<Check className="h-4 w-4" />} loading={busyId === r.id} disabled={busyId !== null} onClick={() => decide(r, 'approve')}>
                        Approve
                      </Button>
                      <Button size="sm" variant="outline" leftIcon={<X className="h-4 w-4" />} disabled={busyId !== null} onClick={() => setRejecting(r)}>
                        Reject
                      </Button>
                    </div>
                  )
              : undefined
          }
        />
      </TableCard>
      <ConfirmDialog
        open={rejecting !== null}
        title="Reject this leave?"
        message={rejecting ? `${teachers.name(rejecting.user) || 'The teacher'} gets ${leaveDays(rejecting.start_date, rejecting.end_date)} ${rejecting.leave_type.toLowerCase()} day(s) back.` : ''}
        confirmLabel="Reject"
        onCancel={() => setRejecting(null)}
        onConfirm={async () => {
          if (rejecting) await decide(rejecting, 'reject');
          setRejecting(null);
        }}
      />
    </>
  );
}
