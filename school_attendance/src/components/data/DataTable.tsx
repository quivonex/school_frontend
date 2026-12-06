import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from '@/utils/cn';
import { EmptyState, ErrorState, Skeleton } from '../ui/States';

export interface Column<T> {
  key: string;
  header: ReactNode;
  /** Cell content; defaults to row[key]. */
  render?: (row: T) => ReactNode;
  /** Value used for client-side sorting of the current page. */
  sortValue?: (row: T) => string | number | null | undefined;
  className?: string;
  /** Hidden in the mobile card view (keep the important columns visible). */
  hideOnMobile?: boolean;
  align?: 'left' | 'right' | 'center';
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: ReactNode;
  emptyAction?: ReactNode;
  onRowClick?: (row: T) => void;
  /** Row actions (buttons), shown in the last column / card footer. */
  actions?: (row: T) => ReactNode;
  caption?: string;
}

const ALIGN = { left: 'text-left', right: 'text-right', center: 'text-center' };

function cellValue<T>(row: T, column: Column<T>): ReactNode {
  if (column.render) return column.render(row);
  const value = (row as Record<string, unknown>)[column.key];
  if (value === null || value === undefined || value === '') return <span className="text-slate-400">-</span>;
  return String(value);
}

/** Table on tablet/desktop, stacked cards on mobile. Loading, error and empty states included. */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  error,
  onRetry,
  emptyTitle = 'No records found',
  emptyDescription,
  emptyAction,
  onRowClick,
  actions,
  caption,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);

  const sorted = useMemo(() => {
    const column = sort && columns.find((c) => c.key === sort.key);
    if (!column?.sortValue || !sort) return rows;
    const get = column.sortValue;
    return [...rows].sort((a, b) => {
      const x = get(a) ?? '';
      const y = get(b) ?? '';
      const result = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'en', { numeric: true });
      return sort.dir === 'asc' ? result : -result;
    });
  }, [rows, sort, columns]);

  const toggleSort = (key: string) =>
    setSort((current) => (current?.key === key ? (current.dir === 'asc' ? { key, dir: 'desc' } : null) : { key, dir: 'asc' }));

  if (error) return <ErrorState message={error} onRetry={onRetry} />;

  if (loading) {
    return (
      <div className="space-y-2 p-4" aria-busy="true">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    );
  }

  if (!rows.length) return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;

  return (
    <>
      {/* Tablet and desktop */}
      <div className="hidden overflow-x-auto scrollbar-thin md:block">
        <table className="min-w-full text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn('whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500', ALIGN[column.align ?? 'left'], column.className)}
                  aria-sort={sort?.key === column.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                >
                  {column.sortValue ? (
                    <button type="button" onClick={() => toggleSort(column.key)} className="inline-flex items-center gap-1 hover:text-slate-800">
                      {column.header}
                      {sort?.key === column.key ? (
                        sort.dir === 'asc' ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />
                      ) : (
                        <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />
                      )}
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              ))}
              {actions && <th scope="col" className="px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sorted.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn('bg-white', onRowClick && 'cursor-pointer hover:bg-primary-50/40')}
              >
                {columns.map((column) => (
                  <td key={column.key} className={cn('px-4 py-2.5 text-slate-700', ALIGN[column.align ?? 'left'], column.className)}>
                    {cellValue(row, column)}
                  </td>
                ))}
                {actions && (
                  <td className="whitespace-nowrap px-4 py-2 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="inline-flex items-center gap-1">{actions(row)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile */}
      <ul className="divide-y divide-slate-100 md:hidden">
        {sorted.map((row) => (
          <li key={rowKey(row)} className="px-4 py-3">
            <div
              role={onRowClick ? 'button' : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              onKeyDown={onRowClick ? (e) => e.key === 'Enter' && onRowClick(row) : undefined}
            >
              <dl className="grid grid-cols-[2fr_3fr] gap-x-3 gap-y-1.5 text-sm">
                {columns
                  .filter((c) => !c.hideOnMobile)
                  .map((column) => (
                    <div key={column.key} className="contents">
                      <dt className="text-xs font-medium text-slate-500">{column.header}</dt>
                      <dd className="min-w-0 break-words text-slate-800">{cellValue(row, column)}</dd>
                    </div>
                  ))}
              </dl>
            </div>
            {actions && <div className="mt-2.5 flex flex-wrap justify-end gap-1">{actions(row)}</div>}
          </li>
        ))}
      </ul>
    </>
  );
}
