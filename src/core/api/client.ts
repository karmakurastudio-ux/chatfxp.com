/**
 * Typed HTTP client wrapper preserving all Cloudflare Worker `/api/*` contracts.
 * Delegates to `src/services/apiClient.ts` so auth headers, cookies, and session tokens stay unified.
 */
import {
  apiFetch,
  buildApiHeaders,
  getApiBaseUrl,
  getStoredApiToken,
  isApiConfigured,
  setStoredApiToken,
} from '../../services/apiClient';

export {
  apiFetch,
  buildApiHeaders,
  getApiBaseUrl,
  getStoredApiToken,
  isApiConfigured,
  setStoredApiToken,
};

export interface JsonResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
}

export async function getJson<T>(path: string, timeoutMs = 5500): Promise<JsonResult<T>> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await apiFetch(path, { method: 'GET', signal: controller.signal });
    const data = (await res.json().catch(() => null)) as T | null;
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function postJson<T>(
  path: string,
  body: unknown,
  timeoutMs = 7000,
): Promise<JsonResult<T>> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await apiFetch(path, {
      method: 'POST',
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = (await res.json().catch(() => null)) as T | null;
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  } finally {
    window.clearTimeout(timer);
  }
}
