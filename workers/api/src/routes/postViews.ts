import { errorResponse, jsonResponse } from '../lib/http';

const VIEW_DEDUPE_TTL_SEC = 600; // 1 counted view per IP+postId per 10 minutes
const STATS_CACHE_CONTROL = 'public, max-age=60, stale-while-revalidate=300';
const MAX_BATCH_IDS = 50;

interface CountryViewRow {
  post_id?: string;
  country_code: string;
  view_count: number;
}

export interface CountryStat {
  code: string;
  views: number;
  pct: number;
}

export interface PostViewStats {
  postId: string;
  totalViews: number;
  countries: CountryStat[];
}

function isValidPostId(raw: string): boolean {
  return /^[a-zA-Z0-9_.:-]{1,120}$/.test(raw);
}

function resolveCountryCode(request: Request): string {
  const cfCountry = (request as Request & { cf?: { country?: string } }).cf?.country;
  const raw = String(cfCountry || request.headers.get('CF-IPCountry') || 'IL')
    .trim()
    .toUpperCase();
  return /^[A-Z]{2}$/.test(raw) ? raw : 'IL';
}

function formatPostStats(postId: string, rows: CountryViewRow[]): PostViewStats {
  const sorted = [...rows].sort((a, b) => Number(b.view_count) - Number(a.view_count));
  const totalViews = sorted.reduce((acc, r) => acc + Number(r.view_count || 0), 0);
  const countries: CountryStat[] = sorted.map((r) => {
    const views = Number(r.view_count || 0);
    return {
      code: r.country_code,
      views,
      pct: totalViews > 0 ? Math.round((views / totalViews) * 100) : 0,
    };
  });
  return { postId, totalViews, countries };
}

export async function handlePostViewRoutes(
  request: Request,
  url: URL,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response | null> {
  const path = url.pathname;
  const method = request.method;

  // ── 1. Batch Read Stats: GET /api/posts/stats?ids=a,b,c ───────────────────
  if (path === '/api/posts/stats' && method === 'GET') {
    const rawIds = (url.searchParams.get('ids') || '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => isValidPostId(s));
    const uniqueIds = Array.from(new Set(rawIds)).slice(0, MAX_BATCH_IDS);
    if (uniqueIds.length === 0) {
      return errorResponse(request, env, 'נדרש פרמטר ids תקין (עד 50 מזהים).', 400);
    }

    const sortedKey = [...uniqueIds].sort().join(',');
    const cacheKey = new Request(`https://stats-cache.chatfxp.internal/batch?ids=${encodeURIComponent(sortedKey)}`);
    const cached = await caches.default.match(cacheKey);
    if (cached) {
      return cached;
    }

    const placeholders = uniqueIds.map(() => '?').join(', ');
    const { results } = await env.DB.prepare(
      `SELECT post_id, country_code, view_count
       FROM post_country_views
       WHERE post_id IN (${placeholders})
       ORDER BY post_id ASC, view_count DESC`,
    )
      .bind(...uniqueIds)
      .all<CountryViewRow>();

    const grouped = new Map<string, CountryViewRow[]>();
    for (const row of results || []) {
      const pid = String(row.post_id || '');
      if (!pid) continue;
      const list = grouped.get(pid) || [];
      list.push(row);
      grouped.set(pid, list);
    }

    const statsById: Record<string, PostViewStats> = {};
    const items: PostViewStats[] = [];
    for (const id of uniqueIds) {
      const stat = formatPostStats(id, grouped.get(id) || []);
      statsById[id] = stat;
      items.push(stat);
    }

    const resp = jsonResponse(
      request,
      env,
      { ok: true, stats: statsById, items },
      { cacheControl: STATS_CACHE_CONTROL },
    );
    ctx.waitUntil(caches.default.put(cacheKey, resp.clone()).catch(() => undefined));
    return resp;
  }

  // ── 2. Track View: POST /api/posts/:id/view ───────────────────────────────
  const viewMatch = path.match(/^\/api\/posts\/([^/]+)\/view$/);
  if (viewMatch && method === 'POST') {
    const postId = decodeURIComponent(viewMatch[1]).trim();
    if (!isValidPostId(postId)) {
      return errorResponse(request, env, 'מזהה פוסט לא תקין.', 400);
    }

    const country = resolveCountryCode(request);
    const clientIp = (request.headers.get('CF-Connecting-IP') || 'anon').slice(0, 64);
    const dedupeKey = new Request(
      `https://view-dedupe.chatfxp.internal/${encodeURIComponent(postId)}/${encodeURIComponent(clientIp)}`,
    );

    const alreadyCounted = await caches.default.match(dedupeKey);
    if (alreadyCounted) {
      return jsonResponse(
        request,
        env,
        { ok: true, postId, country, deduped: true },
        { cacheControl: 'no-store' },
      );
    }

    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO post_country_views (post_id, country_code, view_count, updated_at)
       VALUES (?, ?, 1, ?)
       ON CONFLICT(post_id, country_code) DO UPDATE SET
         view_count = view_count + 1,
         updated_at = excluded.updated_at`,
    )
      .bind(postId, country, nowIso)
      .run();

    ctx.waitUntil(
      caches.default
        .put(
          dedupeKey,
          new Response('1', {
            headers: { 'Cache-Control': `public, max-age=${VIEW_DEDUPE_TTL_SEC}` },
          }),
        )
        .catch(() => undefined),
    );

    return jsonResponse(request, env, { ok: true, postId, country }, { cacheControl: 'no-store' });
  }

  // ── 3. Single Post Stats: GET /api/posts/:id/stats ────────────────────────
  const statsMatch = path.match(/^\/api\/posts\/([^/]+)\/stats$/);
  if (statsMatch && method === 'GET') {
    const postId = decodeURIComponent(statsMatch[1]).trim();
    if (!isValidPostId(postId)) {
      return errorResponse(request, env, 'מזהה פוסט לא תקין.', 400);
    }

    const cacheKey = new Request(`https://stats-cache.chatfxp.internal/post/${encodeURIComponent(postId)}`);
    const cached = await caches.default.match(cacheKey);
    if (cached) {
      return cached;
    }

    const { results } = await env.DB.prepare(
      `SELECT country_code, view_count
       FROM post_country_views
       WHERE post_id = ?
       ORDER BY view_count DESC
       LIMIT 50`,
    )
      .bind(postId)
      .all<CountryViewRow>();

    const formatted = formatPostStats(postId, results || []);
    const resp = jsonResponse(
      request,
      env,
      { ok: true, ...formatted },
      { cacheControl: STATS_CACHE_CONTROL },
    );
    ctx.waitUntil(caches.default.put(cacheKey, resp.clone()).catch(() => undefined));
    return resp;
  }

  return null;
}
