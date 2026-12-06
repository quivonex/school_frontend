import type { ReactNode } from 'react';
import { Card } from '../ui/Card';

/** Card holding a toolbar (search, filters, actions), a table and its pagination. */
export function TableCard({ toolbar, children, footer }: { toolbar?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <Card className="overflow-hidden">
      {toolbar && <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3">{toolbar}</div>}
      {children}
      {footer}
    </Card>
  );
}
