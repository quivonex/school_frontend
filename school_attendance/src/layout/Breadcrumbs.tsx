import { Link, useMatches } from 'react-router';
import { ChevronRight, House } from 'lucide-react';

/** Route `handle: { crumb: 'Title' }` entries, from the root to the current page. */
export interface RouteHandle {
  crumb?: string;
}

export function useCrumbs() {
  return useMatches()
    .filter((match) => (match.handle as RouteHandle | undefined)?.crumb)
    .map((match) => ({ path: match.pathname, label: (match.handle as RouteHandle).crumb as string }));
}

export function Breadcrumbs() {
  const crumbs = useCrumbs();
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1 text-sm text-slate-500">
        <li>
          <Link to="/" className="flex items-center rounded p-0.5 hover:text-primary-600" aria-label="Dashboard">
            <House className="h-4 w-4" />
          </Link>
        </li>
        {crumbs.map((crumb, index) => (
          <li key={crumb.path} className="flex min-w-0 items-center gap-1">
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300" />
            {index === crumbs.length - 1 ? (
              <span aria-current="page" className="truncate font-medium text-slate-800">
                {crumb.label}
              </span>
            ) : (
              <Link to={crumb.path} className="truncate hover:text-primary-600">
                {crumb.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
