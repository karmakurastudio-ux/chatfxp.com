/**
 * Centralized API client for the in-house Cloudflare Workers + D1 backend.
 * Always calls relative `/api/...` routes on the active origin (`window.location.origin`).
 * Gracefully degrades to safe local/mock fallbacks when the live Cloudflare Worker is not connected.
 */

import { cleanDisplayText } from '../utils/cleanDisplayText';

export interface ApiFeedItem {
  id: string;
  title: string;
  link: string;
  source: string;
  category: string;
  publishedAt: string;
  summary: string;
}

export interface ApiMarketQuote {
  id: string;
  symbol: string;
  nameHe: string;
  price: number;
  currency: 'USD' | 'ILS' | 'PTS';
  changePct24h: number;
  kind: 'crypto' | 'stock';
  updatedAt: number;
}

export interface ApiCalendarEvent {
  id: string;
  title: string;
  description: string;
  city: string;
  country: string;
  event_date: string;
  hebrew_date: string;
  category: string;
}

export interface ApiQuotaSnapshot {
  usageDate: string;
  globalUsed: number;
  globalLimit: number;
  globalRemaining: number;
  userUsed: number;
  userLimit: number;
  userRemaining: number;
  heavyUsed: number;
  heavyLimit: number;
  heavyRemaining: number;
  resetUtc: string;
}

export interface ApiContentTask {
  id: string;
  campaign_title: string;
  title: string;
  vertical: string;
  format: 'post' | 'reel' | 'poll' | 'article' | 'tags';
  due_date: string;
  brief: string;
  assignee_id: string | null;
  assignee_name?: string | null;
  status: 'todo' | 'in_progress' | 'review' | 'done';
  draft_content: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

const SESSION_TOKEN_KEY = 'chatfxp-api-session-token';

export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined' && window.location.origin.startsWith('http')) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return '';
}

export function isApiConfigured(): boolean {
  return true;
}

export function getStoredApiToken(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(SESSION_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredApiToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!token) window.localStorage.removeItem(SESSION_TOKEN_KEY);
    else window.localStorage.setItem(SESSION_TOKEN_KEY, token);
  } catch {
    // ignore
  }
}

export function buildApiHeaders(extra: Record<string, string> = {}, includeDevAdminEmail?: string): HeadersInit {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...extra,
  };
  const token = getStoredApiToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  // Local dev header is strictly ignored by the Worker in production (`ENV === 'production'`)
  if (import.meta.env.DEV && includeDevAdminEmail) {
    headers['X-Dev-Admin-Email'] = includeDevAdminEmail;
    headers['X-Dev-Admin-Role'] = 'admin';
  }
  return headers;
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const incomingHeaders =
    init.headers instanceof Headers
      ? Object.fromEntries(init.headers.entries())
      : Array.isArray(init.headers)
        ? Object.fromEntries(init.headers)
        : (init.headers as Record<string, string> | undefined) || {};
  const extraHeaders: Record<string, string> = { ...incomingHeaders };
  if (init.body && typeof init.body === 'string' && !extraHeaders['Content-Type']) {
    extraHeaders['Content-Type'] = 'application/json';
  }
  return fetch(normalizedPath, {
    ...init,
    credentials: 'include',
    headers: buildApiHeaders(extraHeaders),
  });
}

async function fetchJsonWithTimeout<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = 5500,
): Promise<{ ok: boolean; status: number; data: T | null; headers: Headers }> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(normalizedPath, {
      ...init,
      credentials: 'include',
      signal: init.signal || controller.signal,
    });
    const data = (await res.json().catch(() => null)) as T | null;
    return { ok: res.ok, status: res.status, data, headers: res.headers };
  } catch {
    return { ok: false, status: 0, data: null, headers: new Headers() };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchApiFeeds(region: 'il' | 'global' = 'il'): Promise<ApiFeedItem[] | null> {
  const res = await fetchJsonWithTimeout<{ ok?: boolean; items?: ApiFeedItem[] }>(
    `/api/feeds?region=${region}`,
    { method: 'GET' },
    4500,
  );
  if (res.ok && Array.isArray(res.data?.items) && res.data.items.length > 0) {
    return res.data.items.map((item) => ({
      ...item,
      title: cleanDisplayText(item.title),
      summary: cleanDisplayText(item.summary),
      source: cleanDisplayText(item.source),
      category: cleanDisplayText(item.category),
    }));
  }
  return null;
}

export async function fetchApiMarkets(): Promise<{
  crypto: ApiMarketQuote[];
  stocks: ApiMarketQuote[];
} | null> {
  const res = await fetchJsonWithTimeout<{
    ok?: boolean;
    crypto?: ApiMarketQuote[];
    stocks?: ApiMarketQuote[];
  }>('/api/markets', { method: 'GET' }, 4500);
  if (res.ok && res.data && (res.data.crypto?.length || res.data.stocks?.length)) {
    return {
      crypto: res.data.crypto || [],
      stocks: res.data.stocks || [],
    };
  }
  return null;
}

export async function fetchApiBootstrap(city: string, country = 'IL'): Promise<{
  events: ApiCalendarEvent[];
  unread: { notifications: number; dms: number; friendRequests: number };
} | null> {
  const qs = new URLSearchParams({ city, country });
  const res = await fetchJsonWithTimeout<{
    ok?: boolean;
    events?: ApiCalendarEvent[];
    unread?: { notifications: number; dms: number; friendRequests: number };
  }>(`/api/bootstrap?${qs.toString()}`, {
    method: 'GET',
    headers: buildApiHeaders(),
  });
  if (res.ok && res.data) {
    return {
      events: res.data.events || [],
      unread: res.data.unread || { notifications: 0, dms: 0, friendRequests: 0 },
    };
  }
  return null;
}

export async function fetchApiEvents(city?: string): Promise<ApiCalendarEvent[] | null> {
  const qs = city ? `?city=${encodeURIComponent(city)}` : '';
  const res = await fetchJsonWithTimeout<{ ok?: boolean; events?: ApiCalendarEvent[] }>(
    `/api/events${qs}`,
    { method: 'GET' },
  );
  if (res.ok && Array.isArray(res.data?.events)) {
    return res.data.events;
  }
  return null;
}

export async function sendApiMessage(payload: {
  threadId?: string;
  roomType?: 'dm' | 'vertical';
  recipientId?: string;
  vertical?: string;
  body: string;
}): Promise<boolean> {
  if (!getStoredApiToken()) return false;
  const res = await fetchJsonWithTimeout<{ ok?: boolean }>('/api/messages', {
    method: 'POST',
    headers: buildApiHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  return res.ok;
}

export async function syncApiReaction(postId: string, reactionType: string | null): Promise<boolean> {
  if (!getStoredApiToken()) return false;
  const res = await fetchJsonWithTimeout<{ ok?: boolean }>(
    `/api/posts/${encodeURIComponent(postId)}/reactions`,
    {
      method: 'POST',
      headers: buildApiHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ reactionType }),
    },
  );
  return res.ok;
}

export async function syncApiFriendship(targetUserId: string, status: string): Promise<boolean> {
  if (!getStoredApiToken()) return false;
  const res = await fetchJsonWithTimeout<{ ok?: boolean }>('/api/friendships', {
    method: 'POST',
    headers: buildApiHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ targetUserId, status }),
  });
  return res.ok;
}

// ── 50-User Admin AI Task Planner & Generator API Calls ──────────────────────

export async function fetchAdminAiQuota(devEmail?: string): Promise<{
  ok: boolean;
  status: number;
  quota?: ApiQuotaSnapshot;
  error?: string;
}> {
  const res = await fetchJsonWithTimeout<{
    ok?: boolean;
    quota?: ApiQuotaSnapshot;
    error?: string;
  }>('/api/admin/ai/quota', {
    method: 'GET',
    headers: buildApiHeaders({}, devEmail),
  });
  return {
    ok: res.ok,
    status: res.status,
    quota: res.data?.quota,
    error: res.data?.error,
  };
}

export async function fetchAdminTasks(devEmail?: string): Promise<{
  ok: boolean;
  tasks: ApiContentTask[];
  error?: string;
}> {
  const res = await fetchJsonWithTimeout<{
    ok?: boolean;
    tasks?: ApiContentTask[];
    error?: string;
  }>('/api/admin/tasks', {
    method: 'GET',
    headers: buildApiHeaders({}, devEmail),
  });
  return {
    ok: res.ok,
    tasks: res.data?.tasks || [],
    error: res.data?.error,
  };
}

export async function createAdminTask(
  payload: {
    campaignTitle: string;
    title: string;
    vertical: string;
    format: ApiContentTask['format'];
    dueDate: string;
    brief: string;
  },
  devEmail?: string,
): Promise<{ ok: boolean; task?: ApiContentTask; error?: string }> {
  const res = await fetchJsonWithTimeout<{ ok?: boolean; task?: ApiContentTask; error?: string }>(
    '/api/admin/tasks',
    {
      method: 'POST',
      headers: buildApiHeaders({ 'Content-Type': 'application/json' }, devEmail),
      body: JSON.stringify(payload),
    },
  );
  return { ok: res.ok, task: res.data?.task, error: res.data?.error };
}

export async function patchAdminTask(
  taskId: string,
  patch: Partial<{
    title: string;
    status: ApiContentTask['status'];
    brief: string;
    draftContent: string;
    dueDate: string;
    vertical: string;
    format: ApiContentTask['format'];
  }>,
  devEmail?: string,
): Promise<{ ok: boolean; task?: ApiContentTask; error?: string }> {
  const res = await fetchJsonWithTimeout<{ ok?: boolean; task?: ApiContentTask; error?: string }>(
    `/api/admin/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'PATCH',
      headers: buildApiHeaders({ 'Content-Type': 'application/json' }, devEmail),
      body: JSON.stringify(patch),
    },
  );
  return { ok: res.ok, task: res.data?.task, error: res.data?.error };
}

export async function deleteAdminTask(taskId: string, devEmail?: string): Promise<boolean> {
  const res = await fetchJsonWithTimeout<{ ok?: boolean }>(
    `/api/admin/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'DELETE',
      headers: buildApiHeaders({}, devEmail),
    },
  );
  return res.ok;
}

export async function planAdminTasksWithAi(
  payload: {
    goal: string;
    vertical: string;
    taskCount: number;
    mode: 'fast' | 'quality';
    autoSave: boolean;
    simulate429?: boolean;
  },
  devEmail?: string,
): Promise<{
  ok: boolean;
  status: number;
  modelUsed?: string;
  downgradedFromQuality?: boolean;
  savedTasks?: ApiContentTask[];
  quota?: ApiQuotaSnapshot;
  error?: string;
  fallbackHintHe?: string;
}> {
  const res = await fetchJsonWithTimeout<{
    ok?: boolean;
    modelUsed?: string;
    downgradedFromQuality?: boolean;
    savedTasks?: ApiContentTask[];
    quota?: ApiQuotaSnapshot;
    error?: string;
    fallbackHintHe?: string;
  }>(
    '/api/admin/ai/plan',
    {
      method: 'POST',
      headers: buildApiHeaders({ 'Content-Type': 'application/json' }, devEmail),
      body: JSON.stringify(payload),
    },
    18_000,
  );
  return {
    ok: res.ok,
    status: res.status,
    modelUsed: res.data?.modelUsed,
    downgradedFromQuality: res.data?.downgradedFromQuality,
    savedTasks: res.data?.savedTasks,
    quota: res.data?.quota,
    error: res.data?.error || (!res.ok ? 'לא ניתן להתחבר לשרת ה-AI כרגע.' : undefined),
    fallbackHintHe: res.data?.fallbackHintHe,
  };
}

export async function streamAdminDraftWithAi(
  payload: {
    taskId?: string;
    title: string;
    brief: string;
    vertical: string;
    format: ApiContentTask['format'];
    maxTokens?: number;
    simulate429?: boolean;
  },
  callbacks: {
    signal: AbortSignal;
    devEmail?: string;
    onToken: (token: string) => void;
    onMeta?: (meta: { model?: string; quota?: ApiQuotaSnapshot }) => void;
    onDone?: () => void;
  },
): Promise<{ ok: boolean; status: number; error?: string; fallbackHintHe?: string; quota?: ApiQuotaSnapshot }> {
  try {
    const res = await fetch('/api/admin/ai/generate', {
      method: 'POST',
      credentials: 'include',
      headers: buildApiHeaders({ 'Content-Type': 'application/json' }, callbacks.devEmail),
      body: JSON.stringify(payload),
      signal: callbacks.signal,
    });

    if (!res.ok) {
      const errJson = (await res.json().catch(() => ({}))) as {
        error?: string;
        fallbackHintHe?: string;
        quota?: ApiQuotaSnapshot;
      };
      return {
        ok: false,
        status: res.status,
        error: errJson.error || `שגיאת שרת (${res.status})`,
        fallbackHintHe: errJson.fallbackHintHe,
        quota: errJson.quota,
      };
    }

    const reader = res.body?.getReader();
    if (!reader) {
      return { ok: false, status: 500, error: 'הזרם מהשרת אינו זמין.' };
    }

    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const raw = trimmed.slice(5).trim();
        if (raw === '[DONE]') {
          callbacks.onDone?.();
          continue;
        }
        try {
          const evt = JSON.parse(raw) as {
            type?: string;
            token?: string;
            model?: string;
            quota?: ApiQuotaSnapshot;
          };
          if (evt.type === 'meta') {
            callbacks.onMeta?.({ model: evt.model, quota: evt.quota });
          } else if (evt.type === 'token' && typeof evt.token === 'string') {
            callbacks.onToken(evt.token);
          }
        } catch {
          // ignore malformed SSE chunk
        }
      }
    }
    callbacks.onDone?.();
    return { ok: true, status: 200 };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: true, status: 200 };
    }
    return {
      ok: false,
      status: 0,
      error: 'החיבור לשרת הזרמת ה-AI נקטע.',
    };
  }
}
