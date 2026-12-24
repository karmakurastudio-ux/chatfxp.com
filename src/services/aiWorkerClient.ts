import type { PortalPost, SubsiteId } from '../types/portal';

export interface AiDigestBullet {
  id: string;
  headlineHe: string;
  summaryHe: string;
  subsite?: SubsiteId;
  sourceLabelHe?: string;
}

export interface AiDigestResponse {
  ok: boolean;
  subsite: string;
  headlineHe: string;
  bullets: AiDigestBullet[];
  lastUpdated: string;
  source: 'worker' | 'local-fallback';
}

export interface AiComposeRequest {
  mode: 'starter' | 'polish' | 'shorter' | 'title';
  subsite: SubsiteId;
  title?: string;
  body?: string;
  category?: string;
}

export interface AiComposeResponse {
  ok: boolean;
  suggestionTitle?: string;
  suggestionBody: string;
  source: 'worker' | 'local-fallback';
}

export interface AiReplyRequest {
  postTitle: string;
  postBody?: string;
  tone?: 'friendly' | 'concise' | 'thoughtful';
}

export interface AiReplyResponse {
  ok: boolean;
  replies: string[];
  source: 'worker' | 'local-fallback';
}

async function fetchJsonWithTimeout<T>(
  input: string,
  init: RequestInit | undefined,
  timeoutMs: number,
): Promise<T | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(input, { ...init, signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export function buildLocalDigestFallback(
  subsite: SubsiteId,
  posts: PortalPost[],
): AiDigestResponse {
  const matching = (Array.isArray(posts) ? posts : [])
    .filter((p) => (subsite === 'forum' ? true : p?.subsite === subsite))
    .slice(0, 3);

  const bullets: AiDigestBullet[] = matching.map((p, idx) => ({
    id: p?.id || `digest-local-${idx}`,
    headlineHe: (p?.title || 'דיון פעיל בקהילה').slice(0, 90),
    summaryHe: (p?.body || '').replace(/\s+/g, ' ').trim().slice(0, 120) || 'עדכון חם מהקהילה.',
    subsite: p?.subsite,
    sourceLabelHe: p?.category || 'קהילה',
  }));

  return {
    ok: true,
    subsite,
    headlineHe: 'תקציר מהיר מהדיונים החמים',
    bullets,
    lastUpdated: new Date().toISOString(),
    source: 'local-fallback',
  };
}

export async function fetchAiFeedDigest(
  subsite: SubsiteId,
  posts: PortalPost[],
  limit = 4,
): Promise<AiDigestResponse> {
  const remote = await fetchJsonWithTimeout<Partial<AiDigestResponse>>(
    `/api/ai/digest?subsite=${encodeURIComponent(subsite)}&limit=${limit}`,
    { method: 'GET' },
    3500,
  );
  if (remote && Array.isArray(remote.bullets) && remote.bullets.length > 0) {
    return {
      ok: true,
      subsite: typeof remote.subsite === 'string' ? remote.subsite : subsite,
      headlineHe: typeof remote.headlineHe === 'string' && remote.headlineHe.trim()
        ? remote.headlineHe
        : 'תקציר חכם מהפיד',
      bullets: remote.bullets
        .filter((b): b is AiDigestBullet => Boolean(b && typeof b === 'object' && b.headlineHe))
        .slice(0, limit),
      lastUpdated: typeof remote.lastUpdated === 'string' ? remote.lastUpdated : new Date().toISOString(),
      source: 'worker',
    };
  }
  return buildLocalDigestFallback(subsite, posts);
}

export async function requestAiComposeSuggestion(
  req: AiComposeRequest,
): Promise<AiComposeResponse> {
  const remote = await fetchJsonWithTimeout<Partial<AiComposeResponse>>(
    '/api/ai/compose',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    },
    4500,
  );
  if (remote && typeof remote.suggestionBody === 'string' && remote.suggestionBody.trim()) {
    return {
      ok: true,
      suggestionTitle: typeof remote.suggestionTitle === 'string' ? remote.suggestionTitle : undefined,
      suggestionBody: remote.suggestionBody.trim(),
      source: 'worker',
    };
  }

  // Safe local Hebrew fallback until Antigravity deploys the AI Worker
  const cleanTitle = (req.title || '').trim();
  const cleanBody = (req.body || '').trim();
  if (req.mode === 'shorter' && cleanBody) {
    return {
      ok: true,
      suggestionBody: cleanBody.length > 180 ? `${cleanBody.slice(0, 177).trim()}...` : cleanBody,
      source: 'local-fallback',
    };
  }
  if (req.mode === 'polish' && cleanBody) {
    return {
      ok: true,
      suggestionBody: `${cleanBody.replace(/\s+/g, ' ')}\n\nמה דעתכם? אשמח לשמוע מניסיון אישי.`,
      source: 'local-fallback',
    };
  }
  return {
    ok: true,
    suggestionTitle: cleanTitle || `שאלה לקהילה בנושא ${req.category || 'היום'}`,
    suggestionBody:
      cleanBody ||
      `רציתי לשתף ולהתייעץ איתכם לגבי ${req.category || 'הנושא הזה'}.\n\nמה הכי עבד לכם ומה חשוב לדעת לפני שממשיכים?`,
    source: 'local-fallback',
  };
}

export async function requestAiReplySuggestion(
  req: AiReplyRequest,
): Promise<AiReplyResponse> {
  const remote = await fetchJsonWithTimeout<Partial<AiReplyResponse>>(
    '/api/ai/reply',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    },
    4000,
  );
  if (remote && Array.isArray(remote.replies) && remote.replies.length > 0) {
    return {
      ok: true,
      replies: remote.replies.filter((r): r is string => typeof r === 'string' && Boolean(r.trim())).slice(0, 3),
      source: 'worker',
    };
  }
  return {
    ok: true,
    replies: [
      'נקודה מעולה! מסכים לגמרי עם הכיוון.',
      'תודה על השיתוף — יש לי גם ניסיון דומה עם זה.',
      'מעניין מאוד, איך זה התפתח אצלך בהמשך?',
    ],
    source: 'local-fallback',
  };
}
