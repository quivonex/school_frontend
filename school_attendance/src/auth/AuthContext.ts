import { createContext } from 'react';
import type { LoginPayload } from '@/api/auth';
import type { TokenPair, User } from '@/api/types';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  /** Why the user was signed out (shown on the login page), cleared after display. */
  signOutReason: string | null;
  login: (payload: LoginPayload, remember: boolean) => Promise<User>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  /** Stores a new token pair (e.g. after a password change) and reloads the user. */
  replaceTokens: (tokens: TokenPair) => Promise<void>;
  reloadUser: () => Promise<void>;
  clearSignOutReason: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
