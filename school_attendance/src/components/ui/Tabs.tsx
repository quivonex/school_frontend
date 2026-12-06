import { NavLink } from 'react-router';
import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface TabLink {
  to: string;
  label: string;
  icon?: ReactNode;
  end?: boolean;
}

/** Route-based tabs (each tab is a URL, so it can be bookmarked and refreshed). */
export function TabLinks({ tabs, className }: { tabs: TabLink[]; className?: string }) {
  return (
    <nav className={cn('-mb-px flex gap-1 overflow-x-auto border-b border-slate-200 scrollbar-thin', className)} aria-label="Tabs">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            cn(
              'flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium',
              isActive ? 'border-primary-600 text-primary-700' : 'border-transparent text-slate-500 hover:text-slate-800',
            )
          }
        >
          {tab.icon}
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
