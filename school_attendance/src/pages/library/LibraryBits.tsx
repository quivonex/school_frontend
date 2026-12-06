import { BarChart3, BookOpen, ArrowLeftRight, Tags } from 'lucide-react';
import { Badge, TabLinks, type TabLink } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';
import type { IssueState } from '@/api/library';

export function LibraryTabs() {
  const { can } = usePermissions();
  const tabs: TabLink[] = [{ to: '/library', label: 'Books', icon: <BookOpen className="h-4 w-4" />, end: true }];
  if (can('library/issue/get-by-school/')) tabs.push({ to: '/library/issues', label: 'Issue & return', icon: <ArrowLeftRight className="h-4 w-4" /> });
  if (can('library/issue/get-by-school/')) tabs.push({ to: '/library/reports', label: 'Reports', icon: <BarChart3 className="h-4 w-4" /> });
  if (can('library/category/get-by-school/')) tabs.push({ to: '/library/categories', label: 'Categories', icon: <Tags className="h-4 w-4" /> });
  return tabs.length > 1 ? <TabLinks tabs={tabs} className="mb-5" /> : null;
}

export function IssueStateBadge({ state, days }: { state: IssueState; days?: number }) {
  if (state === 'returned') return <Badge tone="success">Returned</Badge>;
  if (state === 'overdue') return <Badge tone="danger">Overdue{days ? ` · ${days} d` : ''}</Badge>;
  return <Badge tone="warning">Issued</Badge>;
}

export function AvailabilityBadge({ available, total }: { available: number; total: number }) {
  return <Badge tone={available <= 0 ? 'danger' : available < Math.max(2, total / 4) ? 'warning' : 'success'}>{available <= 0 ? 'Not available' : `${available} of ${total} available`}</Badge>;
}
