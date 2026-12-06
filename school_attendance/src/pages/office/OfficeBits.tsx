import { Contact, HandHeart, MessageSquareText, Plane, UserCheck } from 'lucide-react';
import { TabLinks, type TabLink } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';

export function OfficeTabs() {
  const { can } = usePermissions();
  const tabs: TabLink[] = [];
  if (can('school/visitor/list/')) tabs.push({ to: '/front-office', label: 'Visitors', icon: <UserCheck className="h-4 w-4" />, end: true });
  if (can('school/tour-list/')) tabs.push({ to: '/front-office/tours', label: 'Staff tours', icon: <Plane className="h-4 w-4" /> });
  if (can('school/donation/list/')) tabs.push({ to: '/front-office/donations', label: 'Donations', icon: <HandHeart className="h-4 w-4" /> });
  if (can('school_brochure/brochure_filter/')) tabs.push({ to: '/admissions/enquiries', label: 'Enquiries', icon: <MessageSquareText className="h-4 w-4" /> });
  if (can('school_help/help_num_retrive/')) tabs.push({ to: '/front-office/contact', label: 'School contact', icon: <Contact className="h-4 w-4" /> });
  return <TabLinks tabs={tabs} className="mb-5" />;
}
