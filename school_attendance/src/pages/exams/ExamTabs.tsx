import { CalendarDays, ClipboardList, FileText, PenLine } from 'lucide-react';
import { TabLinks, type TabLink } from '@/components/ui';
import { useAuth, usePermissions } from '@/auth/useAuth';

/** Sub-navigation of Exams & marksheets (students: their exams, exam timetable and marksheet). */
export function ExamTabs() {
  const { can } = usePermissions();
  const { user } = useAuth();
  const tabs: TabLink[] = [{ to: '/exams', label: 'Exams', icon: <ClipboardList className="h-4 w-4" />, end: true }];
  if (can('marksheet/exam_timetable_filter/')) tabs.push({ to: '/exams/timetable', label: 'Exam timetable', icon: <CalendarDays className="h-4 w-4" /> });
  if (can('marksheet/marksheet_update/')) tabs.push({ to: '/exams/marks', label: 'Marks entry', icon: <PenLine className="h-4 w-4" /> });
  if (can('marksheet/get_student_marksheet/'))
    tabs.push({ to: '/exams/marksheets', label: user?.role === 'STUDENT' ? 'My marksheet' : 'Marksheets', icon: <FileText className="h-4 w-4" /> });
  return <TabLinks tabs={tabs} className="mb-5" />;
}
