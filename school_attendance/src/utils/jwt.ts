/** Reads the payload of a JWT without verifying it (the server verifies). */
export interface TokenClaims {
  exp?: number;
  user_id?: number;
  role?: string;
  school_id?: number | null;
  profile_id?: number | null;
  username?: string;
}

export function decodeToken(token: string | null | undefined): TokenClaims | null {
  if (!token) return null;
  const part = token.split('.')[1];
  if (!part) return null;
  try {
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = decodeURIComponent(
      Array.from(atob(padded), (c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''),
    );
    return JSON.parse(json) as TokenClaims;
  } catch {
    return null;
  }
}

/** True when the token expires within `marginSeconds` (or has no readable expiry). */
export function isExpiring(token: string | null | undefined, marginSeconds = 30): boolean {
  const exp = decodeToken(token)?.exp;
  if (!exp) return true;
  return exp * 1000 - Date.now() < marginSeconds * 1000;
}
