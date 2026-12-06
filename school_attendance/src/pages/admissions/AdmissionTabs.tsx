import { ClipboardList, CreditCard, Inbox, IndianRupee, LayoutDashboard } from 'lucide-react';
import { TabLinks, type TabLink } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';

/** Sub-navigation of the Admissions module (only the tabs the role may use). */
export function AdmissionTabs() {
  const { can } = usePermissions();
  const tabs: TabLink[] = [{ to: '/admissions', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true }];
  if (can('school_brochure/retrieve_brochure_all/')) tabs.push({ to: '/admissions/enquiries', label: 'Enquiries', icon: <Inbox className="h-4 w-4" /> });
  if (can('student_addmission/admission_retrieve_All/'))
    tabs.push({ to: '/admissions/applications', label: 'Admission forms', icon: <ClipboardList className="h-4 w-4" /> });
  if (can('school_brochure/broucherFee_retrieveAll/')) tabs.push({ to: '/admissions/fees', label: 'Brochure fees', icon: <IndianRupee className="h-4 w-4" /> });
  if (can('school_brochure/payment_retrieveAll/')) tabs.push({ to: '/admissions/payments', label: 'Payments', icon: <CreditCard className="h-4 w-4" /> });
  return <TabLinks tabs={tabs} className="mb-5" />;
}
