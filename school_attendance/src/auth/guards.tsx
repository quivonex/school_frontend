import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { PageLoader } from '@/components/ui';
import { canSeeItem, findNavItem } from '@/config/navigation';
import type { Role } from '@/config/roles';
import { ForbiddenPage } from '@/pages/errors/ForbiddenPage';
import { useAuth, usePermissions } from './useAuth';
import { useTabAccess } from './TabAccess';

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <PageLoader label="Checking your session..." />
    </div>
  );
}

/** Signed-in pages: waits for the session check, sends guests to /login (and back afterwards). */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <FullScreenLoader />;
  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <>{children}</>;
}

/** Login / password pages: signed-in users go to where they came from (or the dashboard). */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <FullScreenLoader />;
  if (status === 'authenticated') {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from && from !== '/login' ? from : '/'} replace />;
  }
  return <>{children}</>;
}

/** A module route: only for roles that may see the module (same rule as the sidebar). */
export function RequireModule({ moduleKey, children }: { moduleKey: string; children: ReactNode }) {
  const { user } = useAuth();
  const tabs = useTabAccess();
  const item = findNavItem(moduleKey);
  if (!item || !canSeeItem(user?.role, item, tabs)) return <ForbiddenPage />;
  return <>{children}</>;
}

/** Explicit role list for a page. */
export function RequireRole({ roles, children }: { roles: readonly Role[]; children: ReactNode }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) return <ForbiddenPage />;
  return <>{children}</>;
}

/** Page that is only useful with one endpoint (e.g. a create form): checked against the role table. */
export function RequireEndpoint({ url, children }: { url: string; children: ReactNode }) {
  const { can } = usePermissions();
  if (!can(url)) return <ForbiddenPage />;
  return <>{children}</>;
}
