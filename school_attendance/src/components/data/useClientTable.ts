import { useMemo, useState } from 'react';
import type { Pagination } from '@/api/types';

/**
 * Search and pagination in the browser, for lists the backend returns in full and that stay
 * small (masters, periods, policies). Large lists use the backend's page / page_size instead.
 */
export function useClientTable<T>(rows: T[] | null | undefined, searchText: (row: T) => string, initialPageSize = 10) {
  const [search, setSearchState] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);

  const filtered = useMemo(() => {
    const list = rows ?? [];
    const q = search.trim().toLowerCase();
    return q ? list.filter((row) => searchText(row).toLowerCase().includes(q)) : list;
    // searchText is expected to be stable in meaning; rows / search drive recalculation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, totalPages);
  const pageRows = filtered.slice((current - 1) * pageSize, current * pageSize);
  const meta: Pagination = { count: filtered.length, page: current, page_size: pageSize, total_pages: totalPages };

  return {
    pageRows,
    /** All rows after search (every page). */
    filtered,
    meta,
    search,
    setSearch: (value: string) => {
      setSearchState(value);
      setPage(1);
    },
    setPage,
    setPageSize: (size: number) => {
      setPageSizeState(size);
      setPage(1);
    },
    total: rows?.length ?? 0,
  };
}
