import { useContext } from 'react';
import { AuthContext, type AuthContextValue } from './AuthContext';
import { canAny, canCall } from './permissions';

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>.');
  return value;
}

/** Permission helpers bound to the current user's role. */
export function usePermissions() {
  const { user } = useAuth();
  const role = user?.role ?? null;
  return {
    role,
    can: (url: string) => canCall(role, url),
    canAny: (prefixes: readonly string[]) => canAny(role, prefixes),
  };
}
