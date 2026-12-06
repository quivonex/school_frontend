import { describe, expect, it } from 'vitest';
import { decodeToken, isExpiring } from './jwt';

function token(payload: object): string {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${b64({ alg: 'HS256' })}.${b64(payload)}.sig`;
}

describe('jwt helpers', () => {
  it('decodes claims', () => {
    expect(decodeToken(token({ role: 'ADMIN', school_id: 4 }))).toMatchObject({ role: 'ADMIN', school_id: 4 });
    expect(decodeToken('garbage')).toBeNull();
  });

  it('detects expiry', () => {
    expect(isExpiring(token({ exp: Math.floor(Date.now() / 1000) + 3600 }))).toBe(false);
    expect(isExpiring(token({ exp: Math.floor(Date.now() / 1000) + 5 }))).toBe(true);
  });
});
