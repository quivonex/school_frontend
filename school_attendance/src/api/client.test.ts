import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';
import { api, http, setSessionExpiredHandler } from './client';
import { tokenStorage } from '@/auth/tokenStorage';
import { ApiError } from './errors';

/**
 * Exercises the client against a fake transport (axios adapter). This tests the client's own
 * logic only: token header, refresh-once-and-retry, session expiry, error normalization.
 */
type Reply = { status: number; data: unknown };
let replies: Array<(config: InternalAxiosRequestConfig) => Reply>;
let seen: InternalAxiosRequestConfig[];

const adapter: AxiosAdapter = async (config) => {
  seen.push(config);
  const next = replies.shift();
  if (!next) throw new Error(`Unexpected request ${config.url}`);
  const { status, data } = next(config);
  return { data, status, statusText: String(status), headers: {}, config };
};

beforeEach(() => {
  replies = [];
  seen = [];
  http.defaults.adapter = adapter;
  tokenStorage.clear();
});

afterEach(() => setSessionExpiredHandler(null));

describe('api client', () => {
  it('sends the bearer token and returns the normalized result', async () => {
    tokenStorage.setTokens('access-1', 'refresh-1', false);
    replies.push(() => ({ status: 200, data: { status: 'success', msg: 'ok', data: { id: 1 } } }));
    const result = await api.get<{ id: number }>('/auth/me/');
    expect(result.data.id).toBe(1);
    expect(seen[0].url).toBe('auth/me/');
    expect(String(seen[0].headers?.Authorization)).toBe('Bearer access-1');
  });

  it('refreshes once on 401 and retries with the new token', async () => {
    tokenStorage.setTokens('old', 'refresh-1', false);
    replies.push(() => ({ status: 401, data: { detail: 'Token expired' } }));
    replies.push((config) => {
      expect(JSON.parse(String(config.data))).toEqual({ refresh_token: 'refresh-1' });
      return { status: 200, data: { status: 'success', data: { access_token: 'new', refresh_token: 'refresh-2' } } };
    });
    replies.push(() => ({ status: 200, data: { status: 'success', data: 'done' } }));
    const result = await api.post('student_prof/student_retrieve/', { student_id: 1 });
    expect(result.data).toBe('done');
    expect(String(seen[2].headers?.Authorization)).toBe('Bearer new');
    expect(tokenStorage.getRefresh()).toBe('refresh-2');
  });

  it('ends the session when the refresh fails', async () => {
    const expired = vi.fn();
    setSessionExpiredHandler(expired);
    tokenStorage.setTokens('old', 'refresh-1', false);
    replies.push(() => ({ status: 401, data: { detail: 'Token expired' } }));
    replies.push(() => ({ status: 401, data: { status: 'error', msg: 'Invalid or expired refresh token.' } }));
    await expect(api.get('auth/me/')).rejects.toBeInstanceOf(ApiError);
    expect(expired).toHaveBeenCalledOnce();
    expect(tokenStorage.getRefresh()).toBeNull();
  });

  it('shares one refresh between parallel requests', async () => {
    tokenStorage.setTokens('old', 'refresh-1', false);
    let refreshCalls = 0;
    const handler = (config: InternalAxiosRequestConfig): Reply => {
      if (config.url === 'auth/token/refresh/') {
        refreshCalls++;
        return { status: 200, data: { status: 'success', data: { access_token: 'new', refresh_token: 'refresh-2' } } };
      }
      const auth = String(config.headers?.Authorization);
      return auth === 'Bearer new' ? { status: 200, data: { status: 'success', data: 'ok' } } : { status: 401, data: {} };
    };
    replies = Array.from({ length: 6 }, () => handler);
    await Promise.all([api.get('a/'), api.get('b/')]);
    expect(refreshCalls).toBe(1);
  });

  it('throws ApiError with field errors on validation failures', async () => {
    replies.push(() => ({ status: 400, data: { status: 'error', msg: 'Validation failed.', error: { old_password: ['Old password is incorrect.'] } } }));
    try {
      await api.post('auth/change-password/', {});
      throw new Error('should fail');
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect((error as ApiError).fieldErrors).toEqual({ old_password: 'Old password is incorrect.' });
    }
  });

  it('does not send a token for anonymous calls', async () => {
    tokenStorage.setTokens('access-1', 'refresh-1', false);
    replies.push(() => ({ status: 200, data: { status: 'success', msg: 'sent' } }));
    await api.post('auth/password/forgot/', { username: 'x' }, { anonymous: true });
    expect(seen[0].headers?.Authorization).toBeUndefined();
  });
});
