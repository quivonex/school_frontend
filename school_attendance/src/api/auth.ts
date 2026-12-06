/** accounts app: /auth/* (verified against accounts/views.py and accounts/serializers.py). */
import type { Role } from '@/config/roles';
import { api } from './client';
import type { LoginData, TokenPair, User } from './types';

export interface LoginPayload {
  username: string;
  password: string;
  /** Optional: only accounts of this role may log in (LoginSerializer.role). */
  role?: Role;
}

/** Username or e-mail (students: the parent's e-mail on the profile). */
export type AccountLookup = { username: string; email?: never } | { email: string; username?: never };

export const authApi = {
  /** POST auth/login/ -> {access_token, refresh_token, user}. 401 invalid, 403 disabled, 429 locked. */
  login: (payload: LoginPayload) => api.post<LoginData>('auth/login/', payload, { anonymous: true, skipRefresh: true }),

  /** GET auth/me/ -> UserSerializer */
  me: () => api.get<User>('auth/me/'),

  /** POST auth/logout/ {refresh_token}: blacklists the refresh token. */
  logout: (refreshToken: string) =>
    api.post('auth/logout/', { refresh_token: refreshToken }, { skipRefresh: true, allowError: true }),

  /** POST auth/logout-all/: revokes every token of this user on every device. */
  logoutAll: () => api.post('auth/logout-all/'),

  /** POST auth/change-password/ {old_password, new_password} -> new token pair. */
  changePassword: (oldPassword: string, newPassword: string) =>
    api.post<TokenPair>('auth/change-password/', { old_password: oldPassword, new_password: newPassword }),

  /** POST auth/password/forgot/ {username | email}: same generic answer whether or not the account exists. */
  forgotPassword: (lookup: AccountLookup) =>
    api.post('auth/password/forgot/', lookup, { anonymous: true, skipRefresh: true }),

  /** POST auth/password/reset/ {username | email, otp, new_password}: revokes all tokens on success. */
  resetPassword: (lookup: AccountLookup, otp: string, newPassword: string) =>
    api.post('auth/password/reset/', { ...lookup, otp, new_password: newPassword }, { anonymous: true, skipRefresh: true }),
};
