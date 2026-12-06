import { CalendarDays, GraduationCap, UserRound } from 'lucide-react';
import type { LeaveStatus } from '@/api/leave';
import { Badge, TabLinks, type TabLink } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';
import { formatDate } from '@/utils/format';

/** Tabs of the leave section; each one only when the role can call its endpoint. */
export function LeaveTabs() {
  const { can, role } = usePermissions();
  const tabs: TabLink[] = [];
  if (can('leave_app/teacher_leave_filter/') || can('leave_app/create/'))
    tabs.push({ to: '/leave', label: role === 'TEACHER' ? 'My leave' : 'Teacher leave', icon: <UserRound className="h-4 w-4" />, end: true });
  if (can('leave_app/student_leave_filter/') || can('leave_app/student_lev_create/'))
    tabs.push({ to: '/leave/students', label: role === 'STUDENT' ? 'My leave' : 'Student leave', icon: <GraduationCap className="h-4 w-4" /> });
  if (can('school_leave_cal/retrieve_all/')) tabs.push({ to: '/calendar', label: 'Holiday calendar', icon: <CalendarDays className="h-4 w-4" /> });
  return <TabLinks tabs={tabs} className="mb-5" />;
}

export function LeaveStatusBadge({ status }: { status: LeaveStatus | string }) {
  const s = String(status);
  const tone = /^approved$/i.test(s) ? 'success' : /^rejected$/i.test(s) ? 'danger' : /^pending$/i.test(s) ? 'warning' : 'neutral';
  return <Badge tone={tone}>{s || '-'}</Badge>;
}

export function DateRange({ start, end }: { start: string; end: string }) {
  return (
    <span className="whitespace-nowrap">
      {formatDate(start)}
      {end && end !== start ? ` – ${formatDate(end)}` : ''}
    </span>
  );
}
