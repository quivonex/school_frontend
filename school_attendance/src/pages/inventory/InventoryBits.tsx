import { Boxes, ClipboardList, PackageOpen } from 'lucide-react';
import { TabLinks, type TabLink } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';

export function InventoryTabs() {
  const { can } = usePermissions();
  const tabs: TabLink[] = [{ to: '/inventory', label: 'Stock', icon: <Boxes className="h-4 w-4" />, end: true }];
  tabs.push({ to: '/inventory/items', label: 'Items', icon: <PackageOpen className="h-4 w-4" /> });
  if (can('item/item_used_data/')) tabs.push({ to: '/inventory/usage', label: 'Usage', icon: <ClipboardList className="h-4 w-4" /> });
  return <TabLinks tabs={tabs} className="mb-5" />;
}
