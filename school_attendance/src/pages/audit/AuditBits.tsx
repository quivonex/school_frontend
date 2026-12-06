import { ScrollText, UserX } from 'lucide-react';
import { TabLinks, type TabLink } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';

export function AuditTabs() {
  const { can } = usePermissions();
  const tabs: TabLink[] = [];
  if (can('auth/audit-logs/')) tabs.push({ to: '/audit', label: 'Audit log', icon: <ScrollText className="h-4 w-4" />, end: true });
  if (can('auth/data-deletion/requests/')) tabs.push({ to: '/audit/deletion-requests', label: 'Data deletion requests', icon: <UserX className="h-4 w-4" /> });
  return <TabLinks tabs={tabs} className="mb-5" />;
}
