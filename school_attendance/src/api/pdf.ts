/**
 * PDF endpoints (bonafide, TC, marksheet, fee records, stock report, ...) are POST calls that
 * answer with a file. The token is required, so the file is fetched as a Blob and then saved
 * or opened, using the server's filename when it sends one.
 */
import type { AxiosResponse } from 'axios';
import { env } from '@/config/env';
import { tokenStorage } from '@/auth/tokenStorage';
import { endpoint, http, refreshTokens } from './client';
import { ApiError } from './errors';
import { normalizeResponse } from './normalize';

export function filenameFrom(disposition: string | undefined, fallback: string): string {
  if (!disposition) return fallback;
  const utf = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  if (utf) return decodeURIComponent(utf[1]);
  const plain = /filename="?([^";]+)"?/i.exec(disposition);
  return plain ? plain[1] : fallback;
}

function send(url: string, body: unknown): Promise<AxiosResponse<Blob>> {
  const token = tokenStorage.getAccess();
  return http.post<Blob>(endpoint(url), body ?? {}, {
    responseType: 'blob',
    timeout: env.timeoutMs * 3,
    validateStatus: () => true,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

/** Fetches the PDF. Throws ApiError with the server's message when the reply is not a PDF. */
export async function fetchPdf(url: string, body: unknown, fallbackName = 'document.pdf') {
  let response = await send(url, body);
  if (response.status === 401 && tokenStorage.getRefresh() && (await refreshTokens())) {
    response = await send(url, body);
  }
  const type = String(response.headers['content-type'] ?? '');
  if (response.status >= 400 || !type.includes('pdf')) {
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(await response.data.text());
    } catch {
      /* the body is not JSON */
    }
    throw ApiError.fromResult(normalizeResponse(response.status >= 400 ? response.status : 400, parsed));
  }
  const filename = filenameFrom(response.headers['content-disposition'] as string | undefined, fallbackName);
  return { blob: response.data, filename };
}

/** Downloads the PDF, or opens it in a new tab with `open: true`. */
export async function downloadPdf(
  url: string,
  body: unknown,
  { filename = 'document.pdf', open = false }: { filename?: string; open?: boolean } = {},
): Promise<void> {
  const file = await fetchPdf(url, body, filename);
  const href = URL.createObjectURL(file.blob);
  if (open) {
    window.open(href, '_blank', 'noopener');
  } else {
    const link = document.createElement('a');
    link.href = href;
    link.download = file.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
  window.setTimeout(() => URL.revokeObjectURL(href), 60_000);
}

/**
 * Image endpoints (student QR / barcode, school UPI QR) answer with a PNG. Returns an object URL
 * to show in <img>; revoke it with URL.revokeObjectURL when no longer needed.
 */
export async function fetchImageUrl(url: string, body: unknown): Promise<string> {
  let response = await send(url, body);
  if (response.status === 401 && tokenStorage.getRefresh() && (await refreshTokens())) {
    response = await send(url, body);
  }
  const type = String(response.headers['content-type'] ?? '');
  if (response.status >= 400 || !type.startsWith('image/')) {
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(await response.data.text());
    } catch {
      /* the body is not JSON */
    }
    throw ApiError.fromResult(normalizeResponse(response.status >= 400 ? response.status : 400, parsed));
  }
  return URL.createObjectURL(response.data);
}
