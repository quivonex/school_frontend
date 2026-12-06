import { useState } from 'react';
import {
  Bell,
  BookOpen,
  Building2,
  Bus,
  CalendarDays,
  CalendarMinus,
  ClipboardCheck,
  GraduationCap,
  Landmark,
  Receipt,
  ScrollText,
  ShieldAlert,
  UserCheck,
  UserCog,
  Users,
  UserX,
} from 'lucide-react';
import { schoolsApi } from '@/api/schools';
import { studentsApi } from '@/api/students';
import { teachersApi } from '@/api/teachers';
import { staffApi } from '@/api/staff';
import { classroomsApi } from '@/api/classrooms';
import { attendanceApi } from '@/api/attendance';
import { leaveApi } from '@/api/leave';
import { privacyApi } from '@/api/privacy';
import { auditApi } from '@/api/audit';
import { communicationApi } from '@/api/communication';
import { transportApi } from '@/api/transport';
import { libraryApi, issueState } from '@/api/library';
import { Badge, Button, Card, CardHeader, StatCard } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';
import { useAsync } from '@/hooks/useAsync';
import { formatDate, formatDateTime } from '@/utils/format';
import { todayIso } from '../attendance/attendanceCodes';
import { COUNT_PAGE, countOf, latest, settle, shown, upcoming, type Settled } from './dashboardData';
import { ListCard, QuickActions, Section, StatGrid } from './Widgets';

const none = <T,>(): Promise<Settled<T>> => Promise.resolve({ ok: false, error: 'Not available for your role' });
const reason = (s: Settled<unknown> | undefined) => (s && !s.ok ? s.error : undefined);

// ---------------------------------------------------------------- super admin

/** Platform overview. Totals cover every school (the super admin's queries are not school-scoped). */
export function SuperAdminDashboard() {
  const today = todayIso();
  const data = useAsync(async () => {
    const [trusts, schools, admins, teachers, students, reporting, deletion, callsToday, deniedToday, recent] = await Promise.all([
      settle(schoolsApi.listTrusts()),
      settle(schoolsApi.allSchools()),
      settle(schoolsApi.filterAdmins({}, COUNT_PAGE).then(countOf)),
      settle(teachersApi.filter({ is_active: true }, COUNT_PAGE).then(countOf)),
      settle(studentsApi.filter({ is_active: true }, COUNT_PAGE).then(countOf)),
      settle(communicationApi.reportingRequests()),
      settle(privacyApi.deletionRequests('pending')),
      settle(auditApi.list({ date_from: today, date_to: today, ...COUNT_PAGE }).then(countOf)),
      settle(auditApi.list({ date_from: today, date_to: today, status_code: '403', ...COUNT_PAGE }).then(countOf)),
      settle(auditApi.list({ page: 1, page_size: 6 }).then((r) => r.data ?? [])),
    ]);
    return { trusts, schools, admins, teachers, students, reporting, deletion, callsToday, deniedToday, recent };
  }, [today]);
  const d = data.data;
  const schools = d?.schools.ok ? d.schools.value : [];
  const pendingReporting = d?.reporting.ok ? d.reporting.value.filter((r) => r.status === 'Pending') : [];

  return (
    <div className="space-y-6">
      <QuickActions
        actions={[
          { to: '/platform/trusts', label: 'Trusts', icon: <Landmark className="h-4 w-4" /> },
          { to: '/platform/schools/new', label: 'New school', icon: <Building2 className="h-4 w-4" /> },
          { to: '/platform/admins', label: 'School admins', icon: <UserCog className="h-4 w-4" /> },
          { to: '/audit', label: 'Audit log', icon: <ScrollText className="h-4 w-4" /> },
        ]}
      />
      <Section title="Platform">
        <StatGrid>
          <StatCard label="Trusts" value={shown(d?.trusts, (v) => v.length)} icon={<Landmark className="h-5 w-5" />} hint={reason(d?.trusts)} to="/platform/trusts" />
          <StatCard
            label="Schools"
            value={shown(d?.schools, (v) => v.length)}
            icon={<Building2 className="h-5 w-5" />}
            tone="sky"
            hint={d?.schools.ok ? `${schools.filter((s) => s.is_active).length} active` : reason(d?.schools)}
            to="/platform/schools"
          />
          <StatCard label="School admins" value={shown(d?.admins)} icon={<UserCog className="h-5 w-5" />} tone="violet" hint={reason(d?.admins)} to="/platform/school-admins" />
          <StatCard label="Active teachers · students" value={`${shown(d?.teachers)} · ${shown(d?.students)}`} icon={<Users className="h-5 w-5" />} tone="emerald" hint="All schools" />
        </StatGrid>
      </Section>
      <Section title="Needs attention">
        <StatGrid>
          <StatCard label="Reporting requests" value={shown(d?.reporting, () => pendingReporting.length)} icon={<UserCheck className="h-5 w-5" />} tone="amber" hint="Pending" to="/communication/reporting" />
          <StatCard label="Data deletion requests" value={shown(d?.deletion, (v) => v.length)} icon={<UserX className="h-5 w-5" />} tone="rose" hint="Pending" to="/audit/deletion-requests" />
          <StatCard label="API calls today" value={shown(d?.callsToday)} icon={<ScrollText className="h-5 w-5" />} tone="indigo" hint="Audit log" to="/audit" />
          <StatCard label="Refused today (403)" value={shown(d?.deniedToday)} icon={<ShieldAlert className="h-5 w-5" />} tone="rose" hint="Permission denied" to="/audit" />
        </StatGrid>
      </Section>
      <div className="grid gap-5 lg:grid-cols-2">
        <ListCard
          title="Recent activity"
          icon={<ScrollText className="h-5 w-5" />}
          rows={d?.recent.ok ? d.recent.value : []}
          loading={data.loading}
          error={reason(d?.recent)}
          empty="No activity yet"
          to="/audit"
          rowKey={(e) => e.id}
          render={(e) => (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="min-w-0 truncate font-medium text-slate-900">
                  {e.username || 'Anonymous'} <span className="font-mono text-xs text-slate-500">{e.method}</span>
                </p>
                <p className="min-w-0 truncate font-mono text-xs text-slate-500">{e.path}</p>
              </div>
              <div className="shrink-0 text-right">
                <Badge tone={e.status_code < 400 ? 'success' : e.status_code < 500 ? 'warning' : 'danger'}>{e.status_code}</Badge>
                <p className="mt-0.5 text-xs text-slate-400">{formatDateTime(e.created_at)}</p>
              </div>
            </div>
          )}
        />
        <SchoolWise schools={schools.map((s) => ({ id: s.id, name: s.school_name, active: s.is_active }))} />
      </div>
    </div>
  );
}

/** Students and teachers per school, loaded on request (two count calls per school). */
function SchoolWise({ schools }: { schools: Array<{ id: number; name: string; active: boolean }> }) {
  const [rows, setRows] = useState<Record<number, { students: Settled<number>; teachers: Settled<number> }>>({});
  const [busy, setBusy] = useState(false);
  const load = async () => {
    if (busy) return;
    setBusy(true);
    const out: typeof rows = {};
    let next = 0;
    const worker = async () => {
      while (next < schools.length) {
        const s = schools[next++];
        const [students, teachers] = await Promise.all([
          settle(studentsApi.filter({ school: s.id, is_active: true }, COUNT_PAGE).then(countOf)),
          settle(teachersApi.filter({ school: s.id, is_active: true }, COUNT_PAGE).then(countOf)),
        ]);
        out[s.id] = { students, teachers };
        setRows({ ...out });
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    setBusy(false);
  };
  return (
    <Card>
      <CardHeader
        icon={<Building2 className="h-5 w-5" />}
        title="School-wise statistics"
        actions={
          <Button size="sm" variant="outline" loading={busy} disabled={schools.length === 0} onClick={load}>
            {Object.keys(rows).length ? 'Refresh' : 'Load counts'}
          </Button>
        }
      />
      {schools.length === 0 ? (
        <p className="px-5 py-4 text-sm text-slate-500">No schools.</p>
      ) : (
        <div className="max-h-80 overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="sticky top-0 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-2">School</th>
                <th className="px-4 py-2 text-right">Students</th>
                <th className="px-4 py-2 text-right">Teachers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {schools.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-2">
                    <span className="font-medium text-slate-900">{s.name}</span>
                    {!s.active && <span className="ml-2 text-xs text-slate-400">inactive</span>}
                  </td>
                  <td className="px-4 py-2 text-right">{rows[s.id] ? shown(rows[s.id].students) : '·'}</td>
                  <td className="px-4 py-2 text-right">{rows[s.id] ? shown(rows[s.id].teachers) : '·'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------- school admin

/** One school's overview. Every call is limited to the admin's school by the backend too. */
export function SchoolAdminDashboard({ schoolId }: { schoolId: number }) {
  const { can } = usePermissions();
  const today = todayIso();
  const data = useAsync(async () => {
    const [students, teachers, staff, classrooms, studentAtt, teacherAtt, teacherLeave, studentLeave, events, notices, buses, onBus, books, issues, deletion] = await Promise.all([
      settle(studentsApi.filter({ school: schoolId, is_active: true }, COUNT_PAGE).then(countOf)),
      settle(teachersApi.filter({ school: schoolId, is_active: true }, COUNT_PAGE).then(countOf)),
      settle(staffApi.list(schoolId).then((r) => r.length)),
      settle(classroomsApi.all(schoolId)),
      settle(attendanceApi.filterStudentRecords({ school: schoolId, date: today }).then((r) => r.data ?? [])),
      settle(attendanceApi.filterTeacherRecords({ school: schoolId, date: today }).then((r) => r.data ?? [])),
      settle(leaveApi.filterTeacher({ school: schoolId, status: 'Pending' }, COUNT_PAGE).then(countOf)),
      settle(leaveApi.filterStudent({ student__school: schoolId, status: 'Pending' }, COUNT_PAGE).then(countOf)),
      settle(classroomsApi.events(schoolId)),
      settle(communicationApi.notices(schoolId)),
      can('school_bus/bus_retrieveAll_by_school/') ? settle(transportApi.buses(schoolId)) : none<Awaited<ReturnType<typeof transportApi.buses>>>(),
      settle(studentsApi.filter({ school: schoolId, is_active: true, bus__isnull: false }, COUNT_PAGE).then(countOf)),
      can('library/book/get-by-school/') ? settle(libraryApi.books(schoolId)) : none<Awaited<ReturnType<typeof libraryApi.books>>>(),
      can('library/issue/get-by-school/') ? settle(libraryApi.issues(schoolId)) : none<Awaited<ReturnType<typeof libraryApi.issues>>>(),
      can('auth/data-deletion/requests/') ? settle(privacyApi.deletionRequests('pending')) : none<Awaited<ReturnType<typeof privacyApi.deletionRequests>>>(),
    ]);
    return { students, teachers, staff, classrooms, studentAtt, teacherAtt, teacherLeave, studentLeave, events, notices, buses, onBus, books, issues, deletion };
  }, [schoolId, today]);
  const d = data.data;
  const rooms = d?.classrooms.ok ? d.classrooms.value : [];
  const standards = new Set(rooms.map((c) => c.standard)).size;
  const att = d?.studentAtt.ok ? d.studentAtt.value : [];
  const tAtt = d?.teacherAtt.ok ? d.teacherAtt.value : [];
  const openIssues = d?.issues.ok ? d.issues.value.filter((i) => !i.return_date) : [];
  const overdue = openIssues.filter((i) => issueState(i, today) === 'overdue').length;
  const leaveTotal = d?.teacherLeave.ok && d.studentLeave.ok ? d.teacherLeave.value + d.studentLeave.value : null;

  return (
    <div className="space-y-6">
      <QuickActions
        actions={[
          { to: '/students/new', label: 'New student', icon: <GraduationCap className="h-4 w-4" /> },
          { to: '/attendance/students', label: 'Attendance', icon: <ClipboardCheck className="h-4 w-4" /> },
          { to: '/leave', label: 'Leave requests', icon: <CalendarMinus className="h-4 w-4" /> },
          { to: '/fees', label: 'Fees', icon: <Receipt className="h-4 w-4" /> },
          { to: '/communication', label: 'Notices', icon: <Bell className="h-4 w-4" /> },
        ]}
      />
      <Section title="School">
        <StatGrid>
          <StatCard label="Students" value={shown(d?.students)} icon={<GraduationCap className="h-5 w-5" />} hint={reason(d?.students) ?? 'Active'} to="/students" />
          <StatCard label="Teachers" value={shown(d?.teachers)} icon={<Users className="h-5 w-5" />} tone="sky" hint={reason(d?.teachers) ?? 'Active'} to="/teachers" />
          <StatCard label="Staff" value={shown(d?.staff)} icon={<UserCog className="h-5 w-5" />} tone="violet" hint={reason(d?.staff)} to="/staff" />
          <StatCard
            label="Classrooms"
            value={shown(d?.classrooms, () => rooms.length)}
            icon={<Building2 className="h-5 w-5" />}
            tone="emerald"
            hint={d?.classrooms.ok ? `${standards} standard(s)` : reason(d?.classrooms)}
            to="/classrooms"
          />
        </StatGrid>
      </Section>
      <Section title="Today">
        <StatGrid>
          <StatCard
            label="Student attendance"
            value={shown(d?.studentAtt, () => att.length)}
            icon={<ClipboardCheck className="h-5 w-5" />}
            tone="emerald"
            hint={d?.studentAtt.ok ? `${att.filter((r) => r.in_time && r.out_time).length} with in and out` : reason(d?.studentAtt)}
            to="/attendance/students"
          />
          <StatCard
            label="Teachers checked in"
            value={shown(d?.teacherAtt, () => tAtt.length)}
            icon={<UserCheck className="h-5 w-5" />}
            tone="sky"
            hint={d?.teacherAtt.ok ? `${tAtt.filter((r) => r.out_time).length} checked out` : reason(d?.teacherAtt)}
            to="/attendance/teachers/daily"
          />
          <StatCard
            label="Pending leave"
            value={leaveTotal ?? shown(d?.teacherLeave)}
            icon={<CalendarMinus className="h-5 w-5" />}
            tone="amber"
            hint={d?.teacherLeave.ok && d.studentLeave.ok ? `${d.teacherLeave.value} teacher · ${d.studentLeave.value} student` : reason(d?.teacherLeave) ?? reason(d?.studentLeave)}
            to="/leave"
          />
          <StatCard label="Deletion requests" value={shown(d?.deletion, (v) => v.length)} icon={<UserX className="h-5 w-5" />} tone="rose" hint="Pending" to="/audit/deletion-requests" />
        </StatGrid>
      </Section>
      <Section title="Operations">
        <StatGrid>
          <StatCard label="Vehicles" value={shown(d?.buses, (v) => v.length)} icon={<Bus className="h-5 w-5" />} tone="indigo" hint={d?.onBus.ok ? `${d.onBus.value} student(s) use school transport` : reason(d?.onBus)} to="/transport" />
          <StatCard
            label="Library"
            value={shown(d?.books, (v) => `${v.reduce((n, b) => n + b.available_copies, 0)} / ${v.reduce((n, b) => n + b.total_copies, 0)}`)}
            icon={<BookOpen className="h-5 w-5" />}
            tone="violet"
            hint="Copies available / total"
            to="/library"
          />
          <StatCard
            label="Books out"
            value={shown(d?.issues, () => openIssues.length)}
            icon={<BookOpen className="h-5 w-5" />}
            tone={overdue ? 'rose' : 'emerald'}
            hint={d?.issues.ok ? `${overdue} overdue` : reason(d?.issues)}
            to="/library/issues"
          />
          <StatCard label="Fees" value="Report" icon={<Receipt className="h-5 w-5" />} tone="amber" hint="Collected and pending per class" to="/fees/report" />
        </StatGrid>
      </Section>
      <div className="grid gap-5 lg:grid-cols-2">
        <ListCard
          title="Upcoming events"
          icon={<CalendarDays className="h-5 w-5" />}
          rows={d?.events.ok ? upcoming(d.events.value, (e) => e.event_date, today) : []}
          loading={data.loading}
          error={reason(d?.events)}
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
        <ListCard
          title="Recent notices"
          icon={<Bell className="h-5 w-5" />}
          rows={d?.notices.ok ? latest(d.notices.value.filter((n) => n.is_active), (n) => n.created_at) : []}
          loading={data.loading}
          error={reason(d?.notices)}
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
      </div>
    </div>
  );
}
