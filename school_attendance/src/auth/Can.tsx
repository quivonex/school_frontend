import type { ReactNode } from 'react';
import { usePermissions } from './useAuth';

/** Renders children only when the current role may call `endpoint` (e.g. a Delete button). */
export function Can({ endpoint, children, fallback = null }: { endpoint: string; children: ReactNode; fallback?: ReactNode }) {
  const { can } = usePermissions();
  return <>{can(endpoint) ? children : fallback}</>;
}
