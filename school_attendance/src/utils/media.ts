import { env } from '@/config/env';

/**
 * File fields come back as full URLs from views that pass the request to the serializer,
 * and as "/media/..." paths from the others. This turns the second kind into a full URL on
 * the API server (S3 URLs are already absolute).
 */
export function mediaUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const v = value.trim();
  if (/^(https?:|blob:|data:)/i.test(v)) return v;
  try {
    const origin = new URL(env.apiBaseUrl).origin;
    return `${origin}${v.startsWith('/') ? '' : '/'}${v}`;
  } catch {
    return v;
  }
}
