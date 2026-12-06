import { BarChart3, ListChecks, Receipt } from 'lucide-react';
import { Badge, TabLinks, type TabLink } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';

export function FeesTabs() {
  const { can } = usePermissions();
  const tabs: TabLink[] = [];
  if (can('feeStucture/fee-history/')) tabs.push({ to: '/fees', label: 'Student fees', icon: <Receipt className="h-4 w-4" />, end: true });
  if (can('feeStucture/fee-structure-retrieve-all/')) tabs.push({ to: '/fees/structures', label: 'Fee structures', icon: <ListChecks className="h-4 w-4" /> });
  if (can('feeStucture/fee-record/retrieve-all/')) tabs.push({ to: '/fees/report', label: 'Collection report', icon: <BarChart3 className="h-4 w-4" /> });
  return <TabLinks tabs={tabs} className="mb-5" />;
}

export function FeeStatusBadge({ status }: { status: string | null | undefined }) {
  return status === 'complete' ? <Badge tone="success">Paid</Badge> : <Badge tone="warning">Pending</Badge>;
}
