import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { authApi, type LoginPayload } from '@/api/auth';
import { refreshTokens, setSessionExpiredHandler } from '@/api/client';
import type { TokenPair, User } from '@/api/types';
import { AuthContext, type AuthContextValue, type AuthStatus } from './AuthContext';
import { tokenStorage } from './tokenStorage';

/**
 * Session lifecycle:
 *  - start: a stored refresh token -> refresh -> GET auth/me/; otherwise anonymous
 *  - login: POST auth/login/, keep tokens, user from the reply
 *  - logout: POST auth/logout/ (blacklists the refresh token), clear local state
 *  - a failed refresh anywhere -> signed out with "session expired"
 *  - logging out in one tab signs out the other tabs (storage event)
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [signOutReason, setSignOutReason] = useState<string | null>(null);
  const started = useRef(false);

  const signOutLocally = useCallback((reason: string | null) => {
    tokenStorage.clear();
    setUser(null);
    setStatus('anonymous');
    setSignOutReason(reason);
  }, []);

  const reloadUser = useCallback(async () => {
    const result = await authApi.me();
    setUser(result.data);
    setStatus('authenticated');
  }, []);

  // Restore the session once on start.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      if (!tokenStorage.getRefresh()) {
        setStatus('anonymous');
        return;
      }
      try {
        if (!(await refreshTokens())) throw new Error('refresh failed');
        await reloadUser();
      } catch {
        signOutLocally(null);
      }
    })();
  }, [reloadUser, signOutLocally]);

  // Any request whose refresh fails ends the session.
  useEffect(() => {
    setSessionExpiredHandler(() => signOutLocally('Your session has expired. Please log in again.'));
    return () => setSessionExpiredHandler(null);
  }, [signOutLocally]);

  // Another tab logged out (refresh token removed from localStorage).
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === tokenStorage.refreshKey && event.newValue === null && status === 'authenticated') {
        signOutLocally('You were signed out in another tab.');
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [signOutLocally, status]);

  const login = useCallback(async (payload: LoginPayload, remember: boolean) => {
    const result = await authApi.login(payload);
    tokenStorage.setTokens(result.data.access_token, result.data.refresh_token, remember);
    setUser(result.data.user);
    setStatus('authenticated');
    setSignOutReason(null);
    return result.data.user;
  }, []);

  const logout = useCallback(async () => {
    const refresh = tokenStorage.getRefresh();
    if (refresh) {
      try {
        await authApi.logout(refresh);
      } catch {
        /* signing out locally is enough when the server is unreachable */
      }
    }
    signOutLocally(null);
  }, [signOutLocally]);

  const logoutAll = useCallback(async () => {
    await authApi.logoutAll();
    signOutLocally('You were signed out from all devices.');
  }, [signOutLocally]);

  const replaceTokens = useCallback(
    async (tokens: TokenPair) => {
      tokenStorage.setTokens(tokens.access_token, tokens.refresh_token);
      await reloadUser();
    },
    [reloadUser],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      signOutReason,
      login,
      logout,
      logoutAll,
      replaceTokens,
      reloadUser,
      clearSignOutReason: () => setSignOutReason(null),
    }),
    [status, user, signOutReason, login, logout, logoutAll, replaceTokens, reloadUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
