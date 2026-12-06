import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Pagination as PaginationMeta } from '@/api/types';
import { Button } from '../ui/Button';

export const PAGE_SIZES = [10, 25, 50, 100];

interface PaginationProps {
  meta: PaginationMeta | null;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  disabled?: boolean;
}

/** Works with the backend's opt-in pagination block: {count, page, page_size, total_pages}. */
export function Pagination({ meta, onPageChange, onPageSizeChange, disabled }: PaginationProps) {
  if (!meta || meta.count === 0) return null;
  const from = (meta.page - 1) * meta.page_size + 1;
  const to = Math.min(meta.page * meta.page_size, meta.count);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-600 sm:flex-row">
      <p>
        Showing <span className="font-medium text-slate-900">{from}</span>–<span className="font-medium text-slate-900">{to}</span> of{' '}
        <span className="font-medium text-slate-900">{meta.count}</span>
      </p>
      <div className="flex items-center gap-3">
        {onPageSizeChange && (
          <label className="flex items-center gap-2 text-xs text-slate-500">
            Rows
            <select
              value={meta.page_size}
              disabled={disabled}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-8 rounded-md border border-slate-300 bg-white px-2 text-sm text-slate-700 focus:border-primary-500 focus:outline-none"
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            disabled={disabled || meta.page <= 1}
            onClick={() => onPageChange(meta.page - 1)}
            aria-label="Previous page"
            leftIcon={<ChevronLeft className="h-4 w-4" />}
          >
            <span className="hidden sm:inline">Prev</span>
          </Button>
          <span className="px-2 text-xs text-slate-500">
            Page {meta.page} / {Math.max(1, meta.total_pages)}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={disabled || meta.page >= meta.total_pages}
            onClick={() => onPageChange(meta.page + 1)}
            aria-label="Next page"
            rightIcon={<ChevronRight className="h-4 w-4" />}
          >
            <span className="hidden sm:inline">Next</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
