import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { Card, CardHeader, EmptyState } from '@/components/ui';

/** A card with a short list and a link to the full screen. */
export function ListCard<T>({
  title,
  icon,
  rows,
  loading,
  error,
  empty,
  to,
  linkLabel = 'Open',
  render,
  rowKey,
}: {
  title: string;
  icon: ReactNode;
  rows: T[];
  loading?: boolean;
  error?: string | null;
  empty: string;
  to?: string;
  linkLabel?: string;
  render: (row: T) => ReactNode;
  rowKey: (row: T) => string | number;
}) {
  return (
    <Card className="flex min-w-0 flex-col">
      <CardHeader
        icon={icon}
        title={title}
        actions={
          to && (
            <Link to={to} className="inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:underline">
              {linkLabel} <ArrowRight className="h-4 w-4" />
            </Link>
          )
        }
      />
      {loading ? (
        <p className="px-5 py-4 text-sm text-slate-500">Loading…</p>
      ) : error ? (
        <p className="px-5 py-4 text-sm text-slate-500">Not available: {error}</p>
      ) : rows.length === 0 ? (
        <EmptyState title={empty} className="py-6" />
      ) : (
        <ul className="divide-y divide-slate-100">
          {rows.map((r) => (
            <li key={rowKey(r)} className="px-5 py-3 text-sm">
              {render(r)}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Responsive grid for stat cards. */
export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>;
}

/** Section heading inside the dashboard. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h2>
      {children}
    </section>
  );
}

/** Quick action buttons (links). */
export function QuickActions({ actions }: { actions: Array<{ to: string; label: string; icon: ReactNode }> }) {
  if (actions.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((a) => (
        <Link
          key={a.to + a.label}
          to={a.to}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:border-primary-200 hover:text-primary-700"
        >
          {a.icon}
          {a.label}
        </Link>
      ))}
    </div>
  );
}
