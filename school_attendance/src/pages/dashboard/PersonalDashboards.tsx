import {
  Bell,
  BookOpen,
  Bus,
  CalendarDays,
  CalendarMinus,
  ClipboardCheck,
  ClipboardList,
  Clock,
  FileText,
  GraduationCap,
  IdCard,
  Library,
  NotebookPen,
  Receipt,
  UserCheck,
  Users,
} from 'lucide-react';
import { academicsApi, type TimetableEntry } from '@/api/academics';
import { attendanceApi } from '@/api/attendance';
import { classroomsApi } from '@/api/classrooms';
import { communicationApi } from '@/api/communication';
import { feesApi } from '@/api/fees';
import { leaveApi, isPending } from '@/api/leave';
import { libraryApi, issueState } from '@/api/library';
import { officeApi } from '@/api/office';
import { teachersApi } from '@/api/teachers';
import { transportApi } from '@/api/transport';
import { Alert, Badge, StatCard } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';
import { useAsync } from '@/hooks/useAsync';
import { useMyStudent, useMyTeacherId } from '@/hooks/useAcademics';
import { formatCurrency, formatDate } from '@/utils/format';
import { thisMonth, todayIso } from '../attendance/attendanceCodes';
import { sumAmounts } from '../fees/feeUtils';
import { COUNT_PAGE, countOf, latest, settle, shown, upcoming, weekdayOf, type Settled } from './dashboardData';
import { ListCard, QuickActions, StatGrid } from './Widgets';

const reason = (s: Settled<unknown> | undefined) => (s && !s.ok ? s.error : undefined);
const periodOf = (e: TimetableEntry) => e.period_detail?.period_number ?? 0;
const timeOf = (e: TimetableEntry) => [e.period_detail?.start_time, e.period_detail?.end_time].filter(Boolean).map((t) => String(t).slice(0, 5)).join('–');

// ---------------------------------------------------------------- teacher

export function TeacherDashboard({ schoolId }: { schoolId: number }) {
  const teacherId = useMyTeacherId();
  const today = todayIso();
  const day = weekdayOf();
  const data = useAsync(async () => {
    if (!teacherId) return null;
    const [profile, assignments, subjects, classrooms, timetable, attendance, myLeave, homework, notices, events] = await Promise.all([
      settle(teachersApi.get(teacherId).then((r) => r.data)),
      settle(academicsApi.assignments(schoolId)),
      settle(academicsApi.subjects(schoolId)),
      settle(classroomsApi.all(schoolId)),
      settle(academicsApi.timetableOfTeacher(teacherId)),
      settle(attendanceApi.teacherDay(teacherId, today)),
      settle(leaveApi.teacherOwn(teacherId)),
      settle(academicsApi.filterHomework({ teacher: teacherId, due_date__gte: today }, COUNT_PAGE).then(countOf)),
      settle(communicationApi.myNotices({ teacher_id: teacherId })),
      settle(classroomsApi.events(schoolId)),
    ]);
    return { profile, assignments, subjects, classrooms, timetable, attendance, myLeave, homework, notices, events };
  }, [teacherId, schoolId, today]);
  const d = data.data;
  if (!teacherId) return <Alert tone="warning">Your login is not linked to a teacher profile.</Alert>;

  const mine = d?.assignments.ok ? d.assignments.value.filter((a) => a.teacher === teacherId && a.is_active !== false) : [];
  const rooms = d?.classrooms.ok ? d.classrooms.value : [];
  const roomName = (id: number) => {
    const r = rooms.find((c) => c.id === id);
    return r ? `${r.standard} - ${r.division}` : `Class #${id}`;
  };
  const subjectName = (id: number) => (d?.subjects.ok ? d.subjects.value.find((s) => s.id === id)?.name : undefined) ?? `Subject #${id}`;
  const classTeacherOf = rooms.filter((c) => c.class_teacher === teacherId);
  const todayLessons = d?.timetable.ok ? d.timetable.value.filter((e) => e.day === day).sort((a, b) => periodOf(a) - periodOf(b)) : [];
  const p = d?.profile.ok ? d.profile.value : null;
  const att = d?.attendance.ok ? d.attendance.value : null;
  const pendingLeave = d?.myLeave.ok ? d.myLeave.value.filter((l) => isPending(l.status)).length : null;

  return (
    <div className="space-y-6">
      <QuickActions
        actions={[
          { to: '/attendance/teachers', label: att?.in_time ? 'My attendance' : 'Check in', icon: <UserCheck className="h-4 w-4" /> },
          { to: '/attendance/students', label: 'Class attendance', icon: <ClipboardCheck className="h-4 w-4" /> },
          { to: '/homework', label: 'Homework', icon: <NotebookPen className="h-4 w-4" /> },
          { to: '/exams/marks', label: 'Marks entry', icon: <FileText className="h-4 w-4" /> },
          { to: '/leave', label: 'Apply for leave', icon: <CalendarMinus className="h-4 w-4" /> },
          { to: '/daily-log', label: 'Daily log', icon: <ClipboardList className="h-4 w-4" /> },
        ]}
      />
      <StatGrid>
        <StatCard
          label="Today's attendance"
          value={!d ? '…' : !d.attendance.ok ? '–' : !att?.in_time ? 'Not checked in' : att.out_time ? 'Present' : 'Checked in'}
          icon={<UserCheck className="h-5 w-5" />}
          tone={att?.in_time ? 'emerald' : 'amber'}
          hint={att?.in_time ? `In ${att.in_time}${att.out_time ? ` · Out ${att.out_time}` : ''}` : reason(d?.attendance)}
          to="/attendance/teachers"
        />
        <StatCard
          label="Classes · subjects"
          value={shown(d?.assignments, () => `${new Set(mine.map((a) => a.classroom)).size} · ${new Set(mine.map((a) => a.subject)).size}`)}
          icon={<Users className="h-5 w-5" />}
          tone="sky"
          hint={classTeacherOf.length ? `Class teacher of ${classTeacherOf.map((c) => `${c.standard}-${c.division}`).join(', ')}` : 'Not a class teacher'}
          to="/subjects/assignments"
        />
        <StatCard
          label="Leave balance"
          value={p ? `${p.no_casual_leave ?? 0} · ${p.no_sick_leave ?? 0} · ${p.no_paid_leave ?? 0}` : shown(d?.profile)}
          icon={<CalendarMinus className="h-5 w-5" />}
          tone="violet"
          hint={`Casual · sick · paid${pendingLeave ? ` · ${pendingLeave} pending` : ''}`}
          to="/leave"
        />
        <StatCard label="Homework still due" value={shown(d?.homework)} icon={<NotebookPen className="h-5 w-5" />} tone="indigo" hint="Given by you" to="/homework" />
      </StatGrid>
      <div className="grid gap-5 lg:grid-cols-3">
        <ListCard
          title={`Today's timetable · ${day}`}
          icon={<Clock className="h-5 w-5" />}
          rows={todayLessons}
          loading={data.loading}
          error={reason(d?.timetable)}
          empty="No lessons today"
          to="/timetable"
          rowKey={(e) => e.id}
          render={(e) => {
            const a = mine.find((x) => x.id === e.teacher_subject);
            return (
              <div className="flex justify-between gap-3">
                <span>
                  <span className="font-medium text-slate-900">P{periodOf(e)}</span> {a ? `${subjectName(a.subject)} · ${roomName(a.classroom)}` : roomName(e.classroom)}
                </span>
                <span className="shrink-0 text-slate-500">{timeOf(e)}</span>
              </div>
            );
          }}
        />
        <NoticeList state={d?.notices} loading={data.loading} />
        <EventList state={d?.events} loading={data.loading} today={today} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- student

export function StudentDashboard({ schoolId }: { schoolId: number }) {
  const me = useMyStudent();
  const s = me.data;
  const today = todayIso();
  const day = weekdayOf();
  const busId = s?.bus === null || s?.bus === undefined || s?.bus === '' ? null : Number(s?.bus);
  const data = useAsync(async () => {
    if (!s) return null;
    const [attendance, homework, timetable, fees, notices, holidays, bus] = await Promise.all([
      settle(attendanceApi.studentMonth(s.id, thisMonth())),
      settle(academicsApi.homeworkOfClass(schoolId, s.standard, s.division)),
      settle(academicsApi.timetableOfClassForApp(s.standard, s.division)),
      settle(feesApi.studentFees(schoolId, s.id)),
      settle(communicationApi.myNotices({ student_id: s.id })),
      settle(leaveApi.holidays(schoolId)),
      busId ? settle(transportApi.getBus(busId)) : Promise.resolve(null),
    ]);
    return { attendance, homework, timetable, fees, notices, holidays, bus };
  }, [s?.id, schoolId, busId]);
  const d = data.data;
  if (me.loading) return <p className="text-sm text-slate-500">Loading…</p>;
  if (!s) return <Alert tone="warning">{me.error ?? 'Your login is not linked to a student profile.'}</Alert>;

  const due = d?.homework.ok ? upcoming(d.homework.value, (h) => h.due_date, today, 50) : [];
  const lessons = d?.timetable.ok ? d.timetable.value.filter((e) => e.day === day).sort((a, b) => periodOf(a) - periodOf(b)) : [];
  const fees = d?.fees.ok ? d.fees.value : [];
  const daysPresent = d?.attendance.ok ? d.attendance.value.filter((r) => r.in_time && r.out_time).length : null;

  return (
    <div className="space-y-6">
      <QuickActions
        actions={[
          { to: '/attendance/students', label: 'My attendance', icon: <ClipboardCheck className="h-4 w-4" /> },
          { to: '/exams/marksheets', label: 'Results & marksheets', icon: <FileText className="h-4 w-4" /> },
          { to: '/fees', label: 'My fees', icon: <Receipt className="h-4 w-4" /> },
          { to: '/leave/students', label: 'Apply for leave', icon: <CalendarMinus className="h-4 w-4" /> },
          { to: '/library', label: 'Library', icon: <Library className="h-4 w-4" /> },
        ]}
      />
      <StatGrid>
        <StatCard
          label="Class"
          value={`${s.standard} - ${s.division}`}
          icon={<GraduationCap className="h-5 w-5" />}
          hint={s.roll_number ? `Roll ${s.roll_number}` : undefined}
          to="/profile"
        />
        <StatCard
          label="Present this month"
          value={daysPresent ?? shown(d?.attendance)}
          icon={<ClipboardCheck className="h-5 w-5" />}
          tone="emerald"
          hint={d && !d.attendance.ok ? 'Month view not available; open My attendance' : 'Days with in and out time'}
          to="/attendance/students"
        />
        <StatCard
          label="Fees pending"
          value={shown(d?.fees, () => formatCurrency(sumAmounts(fees.map((f) => f.pending_fee))))}
          icon={<Receipt className="h-5 w-5" />}
          tone="amber"
          hint={d?.fees.ok ? `${formatCurrency(sumAmounts(fees.map((f) => f.paying_amount)))} paid` : reason(d?.fees)}
          to="/fees"
        />
        <StatCard
          label="Transport"
          value={busId ? (d?.bus && d.bus.ok ? d.bus.value?.bus_number ?? `#${busId}` : '…') : 'None'}
          icon={<Bus className="h-5 w-5" />}
          tone="sky"
          hint={busId ? 'Route and last position' : 'Not using school transport'}
          to="/transport"
        />
      </StatGrid>
      <div className="grid gap-5 lg:grid-cols-3">
        <ListCard
          title={`Today's timetable · ${day}`}
          icon={<Clock className="h-5 w-5" />}
          rows={lessons}
          loading={data.loading}
          error={reason(d?.timetable)}
          empty="No lessons today"
          to="/timetable"
          rowKey={(e) => e.id}
          render={(e) => (
            <div className="flex justify-between gap-3">
              <span>
                <span className="font-medium text-slate-900">P{periodOf(e)}</span> {typeof e.teacher_subject === 'string' ? e.teacher_subject : ''}
              </span>
              <span className="shrink-0 text-slate-500">{timeOf(e)}</span>
            </div>
          )}
        />
        <ListCard
          title="Homework due"
          icon={<NotebookPen className="h-5 w-5" />}
          rows={due.slice(0, 5)}
          loading={data.loading}
          error={reason(d?.homework)}
          empty="Nothing due"
          to="/homework"
          rowKey={(h) => h.id}
          render={(h) => (
            <div className="flex justify-between gap-3">
              <span className="min-w-0 truncate text-slate-900">{h.subject_name ?? 'Homework'}: {h.homework_description}</span>
              <Badge tone={h.due_date === today ? 'warning' : 'neutral'}>{h.due_date === today ? 'Today' : formatDate(h.due_date)}</Badge>
            </div>
          )}
        />
        <NoticeList state={d?.notices} loading={data.loading} />
        <ListCard
          title="Coming holidays"
          icon={<CalendarDays className="h-5 w-5" />}
          rows={d?.holidays.ok ? upcoming(d.holidays.value, (h) => h.to_date || h.from_date, today, 4) : []}
          loading={data.loading}
          error={reason(d?.holidays)}
          empty="No holidays coming"
          to="/calendar"
          rowKey={(h) => h.id}
          render={(h) => (
            <div className="flex justify-between gap-3">
              <span className="font-medium text-slate-900">{h.festival}</span>
              <span className="shrink-0 text-slate-500">{formatDate(h.from_date)}</span>
            </div>
          )}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- staff

/**
 * Staff (clerk, librarian, security, kitchen). The backend has no staff attendance, staff leave
 * or responsibilities; staff see their operational modules instead.
 */
export function StaffDashboard({ schoolId }: { schoolId: number }) {
  const { can } = usePermissions();
  const today = todayIso();
  const data = useAsync(async () => {
    const [visitors, issues, notices, events] = await Promise.all([
      can('school/visitor/list/') ? settle(officeApi.visitors(schoolId)) : Promise.resolve(null),
      can('library/issue/get-by-school/') ? settle(libraryApi.issues(schoolId)) : Promise.resolve(null),
      settle(communicationApi.notices(schoolId)),
      settle(classroomsApi.events(schoolId)),
    ]);
    return { visitors, issues, notices, events };
  }, [schoolId]);
  const d = data.data;
  const todays = d?.visitors?.ok ? d.visitors.value.filter((v) => v.visit_date === today) : [];
  const open = d?.issues?.ok ? d.issues.value.filter((i) => !i.return_date) : [];

  return (
    <div className="space-y-6">
      <QuickActions
        actions={[
          { to: '/front-office', label: 'Visitors', icon: <IdCard className="h-4 w-4" /> },
          { to: '/library/issues', label: 'Issue books', icon: <BookOpen className="h-4 w-4" /> },
          { to: '/inventory', label: 'Stock', icon: <ClipboardList className="h-4 w-4" /> },
          { to: '/communication', label: 'Notices', icon: <Bell className="h-4 w-4" /> },
        ]}
      />
      <StatGrid>
        <StatCard label="Visitors today" value={d?.visitors ? shown(d.visitors, () => todays.length) : '–'} icon={<IdCard className="h-5 w-5" />} hint={`${todays.filter((v) => !v.time_out).length} still inside`} to="/front-office" />
        <StatCard label="Books out" value={d?.issues ? shown(d.issues, () => open.length) : '–'} icon={<BookOpen className="h-5 w-5" />} tone="violet" hint={`${open.filter((i) => issueState(i, today) === 'overdue').length} overdue`} to="/library/issues" />
        <StatCard label="Notices" value={shown(d?.notices, (v) => v.filter((n) => n.is_active).length)} icon={<Bell className="h-5 w-5" />} tone="sky" to="/communication" />
        <StatCard label="Upcoming events" value={shown(d?.events, (v) => upcoming(v, (e) => e.event_date, today, 99).length)} icon={<CalendarDays className="h-5 w-5" />} tone="emerald" to="/events" />
      </StatGrid>
      <Alert tone="info">The backend has no staff attendance, staff leave or duty roster yet, so those are not shown.</Alert>
      <div className="grid gap-5 lg:grid-cols-2">
        <NoticeList state={d?.notices} loading={data.loading} />
        <EventList state={d?.events} loading={data.loading} today={today} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- driver

export function DriverDashboard({ driverId }: { driverId: number | null }) {
  const today = todayIso();
  const data = useAsync(async () => {
    if (!driverId) return null;
    const [buses, attendance] = await Promise.all([settle(transportApi.driverBuses(driverId)), settle(transportApi.attendanceDay(driverId, today))]);
    return { buses, attendance };
  }, [driverId, today]);
  const d = data.data;
  if (!driverId) return <Alert tone="warning">Your login is not linked to a driver profile.</Alert>;
  const att = d?.attendance.ok ? d.attendance.value : null;
  const buses = d?.buses.ok ? d.buses.value : [];
  return (
    <div className="space-y-6">
      <QuickActions actions={[{ to: '/transport', label: 'Open driver portal', icon: <Bus className="h-4 w-4" /> }]} />
      <StatGrid>
        <StatCard
          label="Today's attendance"
          value={!d ? '…' : !d.attendance.ok ? '–' : !att?.in_time ? 'Not checked in' : att.out_time ? 'Present' : 'Checked in'}
          icon={<UserCheck className="h-5 w-5" />}
          tone={att?.in_time ? 'emerald' : 'amber'}
          to="/transport"
        />
        <StatCard label="My vehicles" value={shown(d?.buses, (v) => v.length)} icon={<Bus className="h-5 w-5" />} tone="sky" hint={buses.map((b) => b.bus_number).join(', ') || undefined} to="/transport" />
        <StatCard label="Routes" value={shown(d?.buses, (v) => v.filter((b) => b.route_id).length)} icon={<Bus className="h-5 w-5" />} tone="violet" hint={buses.map((b) => b.route_name).filter(Boolean).join(', ') || undefined} to="/transport" />
      </StatGrid>
      <Alert tone="info">Student lists and notices for drivers are not available in the backend yet.</Alert>
    </div>
  );
}

// ---------------------------------------------------------------- shared lists

function NoticeList({ state, loading }: { state: Settled<Array<{ id: number; title: string; created_at: string; is_active: boolean }>> | undefined; loading: boolean }) {
  return (
    <ListCard
      title="Notices"
      icon={<Bell className="h-5 w-5" />}
      rows={state?.ok ? latest(state.value.filter((n) => n.is_active), (n) => n.created_at) : []}
      loading={loading}
      error={reason(state)}
      empty="No notices"
      to="/communication"
      rowKey={(n) => n.id}
      render={(n) => (
        <div className="flex justify-between gap-3">
          <span className="min-w-0 truncate font-medium text-slate-900">{n.title}</span>
          <span className="shrink-0 text-slate-500">{formatDate(n.created_at)}</span>
        </div>
      )}
    />
  );
}

function EventList({ state, loading, today }: { state: Settled<Array<{ event_id: number; event_name: string; event_date: string }>> | undefined; loading: boolean; today: string }) {
  return (
    <ListCard
      title="Upcoming events"
      icon={<CalendarDays className="h-5 w-5" />}
      rows={state?.ok ? upcoming(state.value, (e) => e.event_date, today) : []}
      loading={loading}
      error={reason(state)}
      empty="No upcoming events"
      to="/events"
      rowKey={(e) => e.event_id}
      render={(e) => (
        <div className="flex justify-between gap-3">
          <span className="font-medium text-slate-900">{e.event_name}</span>
          <span className="shrink-0 text-slate-500">{formatDate(e.event_date)}</span>
        </div>
      )}
    />
  );
}
