import { Construction } from 'lucide-react';
import { Badge, Card, CardBody, PageHeader } from '@/components/ui';
import { findNavItem } from '@/config/navigation';
import { usePermissions } from '@/auth/useAuth';
import { allowedEndpoints } from '@/auth/permissions';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/** Placeholder for modules of later batches: says when the screen arrives, shows no fake data. */
export function ComingSoonPage({ moduleKey }: { moduleKey: string }) {
  const item = findNavItem(moduleKey);
  const { role } = usePermissions();
  useDocumentTitle(item?.label);
  if (!item) return null;
  const Icon = item.icon;
  const endpoints = (item.anyOf ?? []).flatMap((prefix) => allowedEndpoints(role, prefix));

  return (
    <>
      <PageHeader title={item.label} description={item.description} />
      <Card>
        <CardBody className="flex flex-col items-center py-14 text-center">
          <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
            <Icon className="h-7 w-7" />
            <Construction className="absolute -bottom-1.5 -right-1.5 h-5 w-5 rounded-full bg-white p-0.5 text-amber-500" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-900">This module is coming in batch {item.batch}</h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-500">
            The screens for {item.label.toLowerCase()} are being built next. Your access is already set up.
          </p>
          {endpoints.length > 0 && (
            <Badge tone="primary" className="mt-4">
              Your role can use {endpoints.length} {endpoints.length === 1 ? 'action' : 'actions'} in this module
            </Badge>
          )}
        </CardBody>
      </Card>
    </>
  );
}
