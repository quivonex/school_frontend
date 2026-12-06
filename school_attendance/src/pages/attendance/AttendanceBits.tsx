import type { ReactNode } from 'react';
import { CalendarDays, CalendarRange, History, UserCheck } from 'lucide-react';
import { StatCard, TabLinks, type TabLink } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';
import type { AttendanceReportRow } from '@/api/attendance';
import { cn } from '@/utils/cn';
import { KIND_CLASS, parseCode, percentage } from './attendanceCodes';

export function StudentAttendanceTabs() {
  const { can } = usePermissions();
  const tabs: TabLink[] = [];
  if (can('student_attendance/student_filter/')) tabs.push({ to: '/attendance/students', label: 'Daily', icon: <CalendarDays className="h-4 w-4" />, end: true });
  if (can('student_attendance/student_att_by_std_div/')) {
    tabs.push({ to: '/attendance/students/report', label: 'Monthly report', icon: <CalendarRange className="h-4 w-4" /> });
    tabs.push({ to: '/attendance/students/history', label: 'Student history', icon: <History className="h-4 w-4" /> });
  }
  return <TabLinks tabs={tabs} className="mb-5" />;
}

export function TeacherAttendanceTabs() {
  const { can, role } = usePermissions();
  const tabs: TabLink[] = [];
  if (role === 'TEACHER' || role === 'ADMIN' || role === 'SUPERADMIN')
    tabs.push({ to: '/attendance/teachers', label: role === 'TEACHER' ? 'My attendance' : 'Check in / out', icon: <UserCheck className="h-4 w-4" />, end: true });
  if (can('teach_atte/tech_att_filter/') && role !== 'TEACHER') tabs.push({ to: '/attendance/teachers/daily', label: 'Daily', icon: <CalendarDays className="h-4 w-4" /> });
  if (can('teach_atte/tech_att_retrive_all/') && role !== 'TEACHER')
    tabs.push({ to: '/attendance/teachers/report', label: 'Monthly report', icon: <CalendarRange className="h-4 w-4" /> });
  if (can('teach_atte/tech_att_retrive_by_month/')) tabs.push({ to: '/attendance/teachers/history', label: 'History', icon: <History className="h-4 w-4" /> });
  return <TabLinks tabs={tabs} className="mb-5" />;
}

export function SummaryCards({ items }: { items: Array<{ label: string; value: ReactNode; tone?: 'emerald' | 'amber' | 'sky' | 'rose'; icon: ReactNode; hint?: string }> }) {
  return (
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((i) => (
        <StatCard key={i.label} label={i.label} value={i.value} tone={i.tone} icon={i.icon} hint={i.hint} />
      ))}
    </div>
  );
}

/** One day code as a small coloured chip (title shows the times / meaning). */
export function DayChip({ code }: { code: string | undefined }) {
  const d = parseCode(code);
  const title = d.kind === 'present' ? `Present · in ${d.inTime} · out ${d.outTime}` : d.label;
  return (
    <span title={title} className={cn('inline-flex h-6 min-w-6 items-center justify-center rounded-md px-1 text-[11px] font-semibold ring-1 ring-inset', KIND_CLASS[d.kind])}>
      {d.short || '·'}
    </span>
  );
}

export function PercentBadge({ row }: { row: AttendanceReportRow }) {
  const p = percentage(row);
  if (p === null) return <span className="text-slate-400">-</span>;
  return <span className={cn('font-semibold', p >= 75 ? 'text-emerald-700' : p >= 60 ? 'text-amber-700' : 'text-red-700')}>{p}%</span>;
}

export function Legend({ teacher = false }: { teacher?: boolean }) {
  const items: Array<[string, string]> = [
    ['In: x, Out: y', 'Present (in and out)'],
    ['A', 'Absent'],
    ['WO', 'Sunday'],
    ['PH', 'Holiday'],
    ...(teacher ? ([['SL', 'Leave (SL / CL / PL)']] as Array<[string, string]>) : []),
  ];
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
      {items.map(([code, label]) => (
        <span key={label} className="flex items-center gap-1.5">
          <DayChip code={code} /> {label}
        </span>
      ))}
    </div>
  );
}
