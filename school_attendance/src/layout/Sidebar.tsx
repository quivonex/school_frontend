import { NavLink } from 'react-router';
import { ChevronsLeft, ChevronsRight, GraduationCap, X } from 'lucide-react';
import { env } from '@/config/env';
import { CURRENT_BATCH, navigationFor } from '@/config/navigation';
import { useTabAccess } from '@/auth/TabAccess';
import { useAuth } from '@/auth/useAuth';
import { useSchool } from '@/school/SchoolContext';
import { cn } from '@/utils/cn';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

/** Grouped navigation. Desktop: full or icon-only. Mobile: slide-in drawer. */
export function Sidebar({ collapsed, onToggleCollapsed, mobileOpen, onCloseMobile }: SidebarProps) {
  const { user } = useAuth();
  const tabs = useTabAccess();
  const { school } = useSchool();
  const groups = navigationFor(user?.role, tabs);

  const content = (compact: boolean) => (
    <div className="flex h-full flex-col">
      <div className={cn('flex h-14 shrink-0 items-center gap-2.5 border-b border-slate-200/80 px-4', compact && 'justify-center px-0')}>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary-600 to-violet-600 text-white shadow-sm">
          <GraduationCap className="h-4.5 w-4.5" />
        </span>
        {!compact && (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{env.appName}</p>
            <p className="truncate text-xs text-slate-500">{school?.school_name ?? user?.school_name ?? (user?.role === 'SUPERADMIN' ? 'All schools' : '')}</p>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 scrollbar-thin" aria-label="Main navigation">
        {groups.map((group) => (
          <div key={group.key} className="mb-4 last:mb-0">
            {compact ? (
              <div className="mx-auto mb-1.5 h-px w-6 bg-slate-200 first:hidden" aria-hidden />
            ) : (
              <p className="mb-1 px-2.5 text-[0.7rem] font-semibold uppercase tracking-wider text-slate-400">{group.label}</p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.key}>
                    <NavLink
                      to={item.path}
                      end={item.path === '/'}
                      onClick={onCloseMobile}
                      title={compact ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                          compact && 'justify-center px-0',
                          isActive
                            ? 'bg-primary-50 text-primary-700'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon className={cn('h-4.5 w-4.5 shrink-0', isActive ? 'text-primary-600' : 'text-slate-400 group-hover:text-slate-600')} />
                          {!compact && <span className="truncate">{item.label}</span>}
                          {!compact && item.batch > CURRENT_BATCH && (
                            <span className="ml-auto rounded bg-slate-100 px-1.5 py-px text-[0.65rem] font-medium text-slate-400">soon</span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden border-r border-slate-200 bg-white transition-[width] duration-200 lg:block',
          collapsed ? 'w-16' : 'w-64',
        )}
      >
        {content(collapsed)}
        <button
          type="button"
          onClick={onToggleCollapsed}
          className="absolute -right-3 top-[4.25rem] flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm hover:text-primary-600"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronsRight className="h-3.5 w-3.5" /> : <ChevronsLeft className="h-3.5 w-3.5" />}
        </button>
      </aside>

      {/* Mobile and tablet */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 bg-slate-900/40" onClick={onCloseMobile} aria-hidden />
          <aside className="relative h-full w-72 max-w-[85vw] bg-white shadow-xl">
            <button
              type="button"
              onClick={onCloseMobile}
              className="absolute right-2 top-3 rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            {content(false)}
          </aside>
        </div>
      )}
    </>
  );
}
