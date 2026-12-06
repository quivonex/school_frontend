import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { setupApi } from '@/api/setup';
import { NAV_ITEMS } from '@/config/navigation';
import { useAuth } from './useAuth';

/**
 * Role tab access (school/role/retrieve/). Admins can limit which modules a role sees.
 * Applied to the web menu only when the stored list contains at least one web module key;
 * otherwise (no record, or tab names used by the mobile apps) the backend role table alone decides.
 * SUPERADMIN and ADMIN are never limited, so an admin cannot lock themselves out.
 */
const TabAccessContext = createContext<string[] | null>(null);

const WEB_KEYS = new Set(NAV_ITEMS.map((item) => item.key));

export function TabAccessProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [tabs, setTabs] = useState<string[] | null>(null);

  useEffect(() => {
    setTabs(null);
    if (!user || user.role === 'SUPERADMIN' || user.role === 'ADMIN') return;
    let cancelled = false;
    setupApi
      .roleTabs(user.role)
      .then((record) => {
        if (cancelled || !record) return;
        const list = Array.isArray(record.allowed_tabs) ? record.allowed_tabs.map(String) : [];
        setTabs(list.some((key) => WEB_KEYS.has(key)) ? list : null);
      })
      .catch(() => {
        /* no limit when the setting cannot be read */
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  return <TabAccessContext.Provider value={tabs}>{children}</TabAccessContext.Provider>;
}

/** null = no tab limit; otherwise the module keys the role may see. */
export function useTabAccess(): string[] | null {
  return useContext(TabAccessContext);
}
