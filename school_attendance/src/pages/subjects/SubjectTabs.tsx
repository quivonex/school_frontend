import { BookOpen, Link2 } from 'lucide-react';
import { TabLinks, type TabLink } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';

/** Sub-navigation of the Subjects module. */
export function SubjectTabs() {
  const { can } = usePermissions();
  const tabs: TabLink[] = [{ to: '/subjects', label: 'Subjects', icon: <BookOpen className="h-4 w-4" />, end: true }];
  if (can('school_homework/teacher-subject/all/')) tabs.push({ to: '/subjects/assignments', label: 'Teacher assignments', icon: <Link2 className="h-4 w-4" /> });
  return <TabLinks tabs={tabs} className="mb-5" />;
}
