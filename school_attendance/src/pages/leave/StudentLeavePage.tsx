import { useMemo, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import type { Filters } from '@/api/schools';
import { LEAVE_STATUSES, STUDENT_LEAVE_TYPES, isPending, leaveApi, leaveDays, type StudentLeave } from '@/api/leave';
import { studentsApi, type Student } from '@/api/students';
import { errorMessage } from '@/api/errors';
import { Alert, Button, Combobox, ConfirmDialog, Input, PageHeader, Select, Switch, useToast } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, useClientTable, type Column } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { useAuth, usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useMyTeacherId } from '@/hooks/useAcademics';
import { useClassrooms } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { todayIso } from '../attendance/attendanceCodes';
import { DateRange, LeaveStatusBadge, LeaveTabs } from './LeaveBits';

export function StudentLeavePage() {
  useDocumentTitle('Student leave');
  const { role } = usePermissions();
  return <RequireSchool>{(schoolId) => (role === 'STUDENT' ? <MyStudentLeave schoolId={schoolId} /> : <StudentLeaveRequests schoolId={schoolId} />)}</RequireSchool>;
}

const studentName = (s: Student | undefined) => (s ? s.full_name || [s.first_name, s.middle_name, s.last_name].filter(Boolean).join(' ') : '');

// ---- Student: apply and own applications -------------------------------------------------

function MyStudentLeave({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { user } = useAuth();
  const studentId = user?.profile_id ?? null;
  const list = useAsync(async () => (studentId ? leaveApi.studentOwn(studentId) : []), [studentId]);
  const [applying, setApplying] = useState(false);
  const rows = useMemo(() => (list.data ?? []).slice().sort((a, b) => b.start_date.localeCompare(a.start_date)), [list.data]);
  const table = useClientTable(rows, (r) => `${r.leave_type} ${r.status} ${r.reason}`);
  const columns: Column<StudentLeave>[] = [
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
        description="Leave applications go to your class teacher for approval."
        actions={
          studentId && (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setApplying(true)}>
              Apply for leave
            </Button>
          )
        }
      />
      <LeaveTabs />
      {!studentId && <Alert tone="warning" className="mb-4">Your login is not linked to a student profile.</Alert>}
      <TableCard
        toolbar={<SearchInput value={table.search} onChange={table.setSearch} placeholder="Search type, status or reason" className="w-full sm:w-72" />}
        footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
      >
        <DataTable columns={columns} rows={table.pageRows} rowKey={(r) => r.id} loading={list.loading} error={list.error} onRetry={list.reload} emptyTitle="No leave applications" />
      </TableCard>
      {studentId && (
        <EntityFormModal
          open={applying}
          title="Apply for leave"
          submitLabel="Apply"
          size="md"
          initialValues={{ leave_type: 'Sick', start_date: todayIso(), end_date: todayIso(), reason: '' }}
          fields={(v) => {
            const days = leaveDays(v.start_date, v.end_date);
            return [
              { name: 'leave_type', label: 'Leave type', type: 'select', required: true, options: STUDENT_LEAVE_TYPES.map((t) => ({ value: t, label: t })), wide: true },
              { name: 'start_date', label: 'From', type: 'date', required: true },
              {
                name: 'end_date',
                label: 'To',
                type: 'date',
                required: true,
                hint: days ? `${days} day(s)` : undefined,
                check: (end, all) => (end && all.start_date && end < all.start_date ? 'The end date is before the start date.' : null),
              },
              { name: 'reason', label: 'Reason', type: 'textarea', required: true, wide: true, maxLength: 500 },
            ];
          }}
          onClose={() => setApplying(false)}
          onSubmit={async (v) => {
            await leaveApi.applyStudent({ school_id: schoolId, student: studentId, leave_type: v.leave_type, start_date: v.start_date, end_date: v.end_date, reason: v.reason.trim() });
            toast.success('Leave applied', 'Your class teacher will review it.');
            setApplying(false);
            list.reload();
          }}
        />
      )}
    </>
  );
}

// ---- Staff: applications of the school's students ----------------------------------------

/**
 * The backend approves a student's leave only for the class teacher of the student's classroom
 * (leave_approve checks the `teacher` sent). A teacher sends their own id; an admin sends the
 * class teacher's id. Classrooms without a class teacher cannot be decided here.
 */
function StudentLeaveRequests({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const myTeacherId = useMyTeacherId();
  const canDecide = can('leave_app/leave_approve/');
  const classrooms = useClassrooms(schoolId);
  // Every student of the school (names + classroom); no page params, so the list is complete.
  const students = useAsync(async () => (await studentsApi.filter({ school: schoolId })).data ?? [], [schoolId]);
  const [status, setStatus] = useState('Pending');
  const [classId, setClassId] = useState('');
  const [mine, setMine] = useState(false);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rejecting, setRejecting] = useState<StudentLeave | null>(null);

  // student_lev_create does not store the school, so filter on the student's school.
  const list = useAsync(async () => {
    const filters: Filters = { student__school: schoolId };
    if (status) filters.status = status;
    if (from) filters.end_date__gte = from;
    if (to) filters.start_date__lte = to;
    return (await leaveApi.filterStudent(filters)).data ?? [];
  }, [schoolId, status, from, to]);

  const byId = useMemo(() => new Map((students.data ?? []).map((s) => [s.id, s])), [students.data]);
const myClassIds = useMemo(
  () =>
    new Set(
      classrooms.rows
        .filter(
          (c) =>
            myTeacherId &&
            Number(c.class_teacher) === Number(myTeacherId)
        )
        .map((c) => c.id)
    ),
  [classrooms.rows, myTeacherId]
);
  const classOf = (r: StudentLeave) => {
  const student = byId.get(r.student);

  if (!student) return null;

  // First, find classroom using student's classroom ID.
  if (student.classroom) {
    const classroom = classrooms.find(Number(student.classroom));
    if (classroom) return classroom;
  }

  // Fallback: find classroom using academic details.
  return (
    classrooms.rows.find(
      (c) =>
        c.standard === student.standard &&
        c.division === student.division &&
        c.academic_year === student.academic_year
    ) ?? null
  );
};
  const rows = useMemo(
    () =>
      (list.data ?? [])
        .filter((r) => {
          const room = byId.get(r.student)?.classroom ?? null;
          if (classId && room !== Number(classId)) return false;
          if (myTeacherId && mine && (room === null || !myClassIds.has(room))) return false;
          return true;
        })
        .sort((a, b) => b.start_date.localeCompare(a.start_date)),
    [list.data, byId, classId, myTeacherId, mine, myClassIds],
  );
  const table = useClientTable(rows, (r) => `${studentName(byId.get(r.student))} ${r.leave_type} ${r.reason}`);

  /** Class teacher id to send, or null when this user cannot decide this application. */
  const deciderFor = (r: StudentLeave): number | null => {
    const room = classOf(r);
    if (!room?.class_teacher) return null;
    if (myTeacherId) return room.class_teacher === myTeacherId ? myTeacherId : null;
    return room.class_teacher;
  };

  const decide = async (r: StudentLeave, decision: 'Approved' | 'Rejected') => {
    const teacher = deciderFor(r);
    if (busyId || !teacher) return;
    setBusyId(r.id);
    try {
      await leaveApi.decideStudent(r.id, teacher, decision);
      toast.success(decision === 'Approved' ? 'Leave approved' : 'Leave rejected');
      list.reload();
    } catch (err) {
      toast.error('Could not update the leave', errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const columns: Column<StudentLeave>[] = [
    {
      key: 'student',
      header: 'Student',
      render: (r) => {
        const s = byId.get(r.student);
        return (
          <div>
            <p className="font-medium text-slate-900">{studentName(s) || `Student #${r.student}`}</p>
            {s && <p className="text-xs text-slate-500">{`${s.standard} - ${s.division} · Roll ${s.roll_number || '-'}`}</p>}
          </div>
        );
      },
      sortValue: (r) => studentName(byId.get(r.student)),
    },
    { key: 'dates', header: 'Dates', render: (r) => <DateRange start={r.start_date} end={r.end_date} />, sortValue: (r) => r.start_date },
    { key: 'days', header: 'Days', align: 'center', render: (r) => leaveDays(r.start_date, r.end_date) },
    { key: 'leave_type', header: 'Type' },
    { key: 'reason', header: 'Reason', hideOnMobile: true, render: (r) => <span className="line-clamp-2 text-slate-600">{r.reason}</span> },
    { key: 'status', header: 'Status', render: (r) => <LeaveStatusBadge status={r.status} /> },
  ];

  return (
    <>
      <PageHeader title="Student leave" description="Leave applications of students. The class teacher approves or rejects them." />
      <LeaveTabs />
      {myTeacherId && myClassIds.size === 0 && !classrooms.loading && (
        <Alert tone="info" className="mb-4">
          You are not the class teacher of any class, so you can view applications but not decide them.
        </Alert>
      )}
      <TableCard
        toolbar={
          <>
            <SearchInput value={table.search} onChange={table.setSearch} placeholder="Search student or reason" className="w-full sm:w-52" />
            <Select className="sm:w-36" value={status} onChange={(e) => setStatus(e.target.value)} options={LEAVE_STATUSES.map((s) => ({ value: s, label: s }))} placeholder="Any status" aria-label="Status" />
            <Combobox className="w-full sm:w-36" value={classId} onChange={setClassId} options={classrooms.classroomOptions()} placeholder="Class" clearable loading={classrooms.loading} />
            <div className="flex items-center gap-2">
              <Input type="date" aria-label="From" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
              <span className="text-xs text-slate-400">to</span>
              <Input type="date" aria-label="To" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
            </div>
            {myTeacherId && <Switch label="Only my classes" checked={mine} onChange={setMine} />}
          </>
        }
        footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
      >
        <DataTable
          columns={columns}
          rows={table.pageRows}
          rowKey={(r) => r.id}
          loading={list.loading || students.loading}
          error={list.error ?? students.error}
          onRetry={() => {
            list.reload();
            students.reload();
          }}
          emptyTitle={status === 'Pending' ? 'No pending applications' : 'No leave applications'}
          actions={
            canDecide
              ? (r) => {
                  if (!isPending(r.status)) return null;
                  const decider = deciderFor(r);
                  if (!decider) return <span className="text-xs text-slate-400">{classOf(r)?.class_teacher ? 'Class teacher decides' : 'No class teacher'}</span>;
                  return (
                    <div className="flex gap-1.5">
                      <Button size="sm" variant="outline" leftIcon={<Check className="h-4 w-4" />} loading={busyId === r.id} disabled={busyId !== null} onClick={() => decide(r, 'Approved')}>
                        Approve
                      </Button>
                      <Button size="sm" variant="outline" leftIcon={<X className="h-4 w-4" />} disabled={busyId !== null} onClick={() => setRejecting(r)}>
                        Reject
                      </Button>
                    </div>
                  );
                }
              : undefined
          }
        />
      </TableCard>
      <ConfirmDialog
        open={rejecting !== null}
        title="Reject this leave?"
        message={rejecting ? `The application of ${studentName(byId.get(rejecting.student)) || 'the student'} will be rejected.` : ''}
        confirmLabel="Reject"
        onCancel={() => setRejecting(null)}
        onConfirm={async () => {
          if (rejecting) await decide(rejecting, 'Rejected');
          setRejecting(null);
        }}
      />
    </>
  );
}
