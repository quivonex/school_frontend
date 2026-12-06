/**
 * Where the tokens live.
 * - Access token: memory only (never written to storage), lost on reload, recovered via refresh.
 * - Refresh token: localStorage when "Keep me signed in" was ticked (VITE_REMEMBER_STORAGE=local),
 *   otherwise sessionStorage (this tab only). The backend returns it in the reply body, so
 *   browser storage is the only option; see BATCH_FE_1.md (security notes).
 */
import { env } from '@/config/env';

const REFRESH_KEY = 'school.refresh_token';
const REMEMBER_KEY = 'school.remember';

let accessToken: string | null = null;

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback; // storage blocked (private mode / strict settings)
  }
}

function storageFor(remember: boolean): Storage {
  return remember && env.rememberStorage === 'local' ? window.localStorage : window.sessionStorage;
}

export const tokenStorage = {
  getAccess(): string | null {
    return accessToken;
  },

  getRefresh(): string | null {
    return safe(
      () => window.sessionStorage.getItem(REFRESH_KEY) ?? window.localStorage.getItem(REFRESH_KEY),
      null,
    );
  },

  isRemembered(): boolean {
    return safe(() => window.localStorage.getItem(REMEMBER_KEY) === '1', false);
  },

  /** Saves a new pair. `remember` defaults to the choice made at login. */
  setTokens(access: string, refresh: string, remember: boolean = tokenStorage.isRemembered()): void {
    accessToken = access;
    safe(() => {
      const target = storageFor(remember);
      // Remove only from the other storage: removing from localStorage would look like a
      // logout to the other tabs (they listen for the key being deleted).
      const other = target === window.localStorage ? window.sessionStorage : window.localStorage;
      other.removeItem(REFRESH_KEY);
      target.setItem(REFRESH_KEY, refresh);
      if (remember) window.localStorage.setItem(REMEMBER_KEY, '1');
      else window.localStorage.removeItem(REMEMBER_KEY);
    }, undefined);
  },

  clear(): void {
    accessToken = null;
    safe(() => {
      window.localStorage.removeItem(REFRESH_KEY);
      window.sessionStorage.removeItem(REFRESH_KEY);
      window.localStorage.removeItem(REMEMBER_KEY);
    }, undefined);
  },

  /** Storage key, so other tabs can react when this tab logs out. */
  refreshKey: REFRESH_KEY,
};
