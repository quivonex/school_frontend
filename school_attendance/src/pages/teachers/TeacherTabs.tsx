import { BookUser, Percent, Repeat } from 'lucide-react';
import { TabLinks, type TabLink } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';

/** Sub-navigation of the Teachers module (only tabs the role may use). */
export function TeacherTabs() {
  const { can } = usePermissions();
  const tabs: TabLink[] = [{ to: '/teachers', label: 'Teachers', icon: <BookUser className="h-4 w-4" />, end: true }];
  if (can('teacher_profile/year_rollover/')) tabs.push({ to: '/teachers/rollover', label: 'Year rollover', icon: <Repeat className="h-4 w-4" /> });
  if (can('school_brochure/pf_deduction/create/')) tabs.push({ to: '/teachers/deductions', label: 'Salary deductions', icon: <Percent className="h-4 w-4" /> });
  return <TabLinks tabs={tabs} className="mb-5" />;
}
