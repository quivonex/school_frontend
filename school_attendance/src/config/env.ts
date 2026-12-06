/** Runtime configuration from Vite environment variables (see .env.example). */
function trimSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

const rawBase = import.meta.env.VITE_API_BASE_URL as string | undefined;

/**
 * Without VITE_API_BASE_URL: the local backend during development, and the same origin
 * ("/api/v1", e.g. proxied by Nginx) in a production build. No localhost in production.
 */
const fallbackBase = import.meta.env.PROD ? '/api/v1' : 'http://127.0.0.1:8000/api/v1';

export const env = {
  apiBaseUrl: trimSlash(rawBase && rawBase.trim() ? rawBase.trim() : fallbackBase),
  appName: (import.meta.env.VITE_APP_NAME as string | undefined)?.trim() || 'School ERP',
  timeoutMs: Number(import.meta.env.VITE_API_TIMEOUT_MS) || 30000,
  rememberStorage: (import.meta.env.VITE_REMEMBER_STORAGE as string | undefined) === 'session' ? 'session' : 'local',
} as const;
