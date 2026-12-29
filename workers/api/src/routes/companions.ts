import { getSessionUser, parseCookieHeader } from '../lib/auth';
import {
  ACTION_METADATA,
  applyCompanionInteraction,
  COMPANION_ACTIONS,
  COMPANION_BY_ID,
  COMPANION_CATALOG_VERSION,
  COMPANION_IDS,
  COMPANION_SPECS,
  COMPANION_XP_PER_LEVEL,
  createDefaultCompanionState,
  DEFAULT_COMPANION_ID,
  loadPersistedCompanionState,
  mergeCompanionStateUpdate,
  normalizeCompanionId,
  renderCompanionAssetSvg,
  savePersistedCompanionState,
  type CompanionInteractionInput,
  type CompanionOwnerScope,
  type CompanionStatePatchInput,
} from '../lib/companions';
import { buildCorsHeaders, errorResponse, jsonResponse, readJsonBody } from '../lib/http';

const CATALOG_CACHE_CONTROL = 'public, max-age=60, stale-while-revalidate=300, must-revalidate';
const ASSET_CACHE_CONTROL = 'public, max-age=300, stale-while-revalidate=3600';
const PRIVATE_NO_STORE = 'no-store, no-cache, must-revalidate, private';
const SESSION_COOKIE_KEY = 'chatfxp_companion_sid';
const SESSION_ID_PATTERN = /^[a-zA-Z0-9_-]{8,80}$/;

function sanitizeGuestSessionId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return SESSION_ID_PATTERN.test(trimmed) ? trimmed : null;
}

async function resolveOwnerScope(
  request: Request,
  url: URL,
  env: Env,
  bodySessionId?: unknown,
): Promise<CompanionOwnerScope | null> {
  const user = await getSessionUser(request, env);
  if (user) {
    return {
      ownerKey: user.id,
      storage: 'd1',
      authenticated: true,
    };
  }

  const cookies = parseCookieHeader(request.headers.get('Cookie'));
  const candidateSession =
    sanitizeGuestSessionId(request.headers.get('X-Session-Id')) ||
    sanitizeGuestSessionId(url.searchParams.get('sessionId')) ||
    sanitizeGuestSessionId(bodySessionId) ||
    sanitizeGuestSessionId(cookies[SESSION_COOKIE_KEY]);

  if (candidateSession) {
    return {
      ownerKey: candidateSession,
      storage: 'kv',
      authenticated: false,
    };
  }

  return null;
}

async function enforceCompanionWriteRateLimit(
  request: Request,
  env: Env,
  rateKey: string,
): Promise<Response | null> {
  if (!env.USER_LIMITER) return null;
  try {
    const res = await env.USER_LIMITER.limit({ key: rateKey });
    if (!res.success) {
      return jsonResponse(
        request,
        env,
        {
          ok: false,
          code: 'RATE_LIMITED',
          error: 'יותר מדי עדכוני חבר מלווה בדקה. נסה שוב בעוד כמה שניות.',
          retryAfterSec: 60,
        },
        {
          status: 429,
          cacheControl: PRIVATE_NO_STORE,
          headers: { 'Retry-After': '60' },
        },
      );
    }
  } catch {
    // Allow gracefully if local wrangler dev rate limiter shim is unavailable
  }
  return null;
}

function buildNotModifiedResponse(request: Request, env: Env, etag: string, cacheControl: string): Response {
  const headers = buildCorsHeaders(request, env);
  headers.set('ETag', etag);
  headers.set('Cache-Control', cacheControl);
  return new Response(null, { status: 304, headers });
}

export async function handleCompanionRoutes(
  request: Request,
  url: URL,
  env: Env,
): Promise<Response | null> {
  const path = url.pathname;
  const method = request.method;

  if (path !== '/api/companions' && !path.startsWith('/api/companions/')) {
    return null;
  }

  // ── 1. Public Companion Registry / Catalog ─────────────────────────────────
  if ((path === '/api/companions' || path === '/api/companions/catalog') && method === 'GET') {
    const etag = `"companions-catalog-${COMPANION_CATALOG_VERSION}"`;
    if (request.headers.get('If-None-Match') === etag) {
      return buildNotModifiedResponse(request, env, etag, CATALOG_CACHE_CONTROL);
    }
    return jsonResponse(
      request,
      env,
      {
        ok: true,
        version: COMPANION_CATALOG_VERSION,
        defaultCompanionId: DEFAULT_COMPANION_ID,
        xpPerLevel: COMPANION_XP_PER_LEVEL,
        supportedIds: COMPANION_IDS,
        companions: COMPANION_SPECS,
        byId: COMPANION_BY_ID,
        actions: Object.values(ACTION_METADATA),
      },
      {
        cacheControl: CATALOG_CACHE_CONTROL,
        headers: {
          ETag: etag,
          'X-Content-Type-Options': 'nosniff',
        },
      },
    );
  }

  // ── 2. Load User/Session Companion State (never edge-cached) ───────────────
  if (path === '/api/companions/state' && method === 'GET') {
    const scope = await resolveOwnerScope(request, url, env);
    if (!scope) {
      const fallback = createDefaultCompanionState(DEFAULT_COMPANION_ID);
      return jsonResponse(
        request,
        env,
        {
          ok: true,
          authenticated: false,
          persisted: false,
          storage: 'default',
          supportedIds: COMPANION_IDS,
          state: fallback,
        },
        {
          cacheControl: PRIVATE_NO_STORE,
          headers: {
            Pragma: 'no-cache',
            Vary: 'Authorization, Cookie, Origin',
          },
        },
      );
    }

    const loaded = await loadPersistedCompanionState(env, scope);
    return jsonResponse(
      request,
      env,
      {
        ok: true,
        authenticated: scope.authenticated,
        persisted: loaded.existed,
        storage: loaded.storage,
        supportedIds: COMPANION_IDS,
        state: loaded.state,
      },
      {
        cacheControl: PRIVATE_NO_STORE,
        headers: {
          Pragma: 'no-cache',
          Vary: 'Authorization, Cookie, Origin',
        },
      },
    );
  }

  // ── 3. Save / Update User/Session Companion State ──────────────────────────
  if (path === '/api/companions/state' && (method === 'PUT' || method === 'PATCH')) {
    const body = await readJsonBody<CompanionStatePatchInput & { sessionId?: unknown }>(request);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return errorResponse(request, env, 'גוף בקשה לא תקין (נדרש JSON).', 400, {
        code: 'INVALID_JSON_BODY',
      });
    }

    const scope = await resolveOwnerScope(request, url, env, body.sessionId);
    if (!scope) {
      return jsonResponse(
        request,
        env,
        {
          ok: false,
          code: 'AUTH_OR_SESSION_REQUIRED',
          error: 'נדרשת התחברות או מזהה סשן תקין (X-Session-Id) כדי לשמור את מצב החבר המלווה.',
        },
        { status: 401, cacheControl: PRIVATE_NO_STORE },
      );
    }

    const rl = await enforceCompanionWriteRateLimit(request, env, `companion_state:${scope.ownerKey}`);
    if (rl) return rl;

    const loaded = await loadPersistedCompanionState(env, scope);
    const merged = mergeCompanionStateUpdate(loaded.state, body);
    if (!merged.ok) {
      return jsonResponse(
        request,
        env,
        {
          ok: false,
          code: merged.code,
          error: merged.error,
          supportedIds: COMPANION_IDS,
        },
        { status: 400, cacheControl: PRIVATE_NO_STORE },
      );
    }

    const saved = await savePersistedCompanionState(env, scope, merged.state);
    return jsonResponse(
      request,
      env,
      {
        ok: true,
        authenticated: scope.authenticated,
        persisted: saved.persisted,
        storage: saved.storage,
        switchedCompanion: merged.switchedCompanion,
        supportedIds: COMPANION_IDS,
        state: merged.state,
      },
      {
        cacheControl: PRIVATE_NO_STORE,
        headers: {
          Pragma: 'no-cache',
          Vary: 'Authorization, Cookie, Origin',
        },
      },
    );
  }

  // ── 4. Companion Interactions: ליטוף (pet), זרוק כדור (throw_ball), זרוק מנגו (throw_mango) ─
  if (path === '/api/companions/interact' && method === 'POST') {
    const body = await readJsonBody<CompanionInteractionInput & { sessionId?: unknown }>(request);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return errorResponse(request, env, 'גוף בקשה לא תקין (נדרש JSON).', 400, {
        code: 'INVALID_JSON_BODY',
      });
    }

    const scope = await resolveOwnerScope(request, url, env, body.sessionId);
    if (!scope) {
      return jsonResponse(
        request,
        env,
        {
          ok: false,
          code: 'AUTH_OR_SESSION_REQUIRED',
          error: 'נדרשת התחברות או מזהה סשן תקין (X-Session-Id) כדי לשחק עם החבר המלווה.',
        },
        { status: 401, cacheControl: PRIVATE_NO_STORE },
      );
    }

    const rl = await enforceCompanionWriteRateLimit(request, env, `companion_interact:${scope.ownerKey}`);
    if (rl) return rl;

    const loaded = await loadPersistedCompanionState(env, scope);
    const result = applyCompanionInteraction(loaded.state, body);
    if (!result.ok) {
      return jsonResponse(
        request,
        env,
        {
          ok: false,
          code: result.code,
          error: result.error,
          supportedIds: COMPANION_IDS,
          supportedActions: COMPANION_ACTIONS,
        },
        { status: 400, cacheControl: PRIVATE_NO_STORE },
      );
    }

    const saved = await savePersistedCompanionState(env, scope, result.state);
    return jsonResponse(
      request,
      env,
      {
        ok: true,
        authenticated: scope.authenticated,
        persisted: saved.persisted,
        storage: saved.storage,
        interaction: result.interaction,
        state: result.state,
      },
      {
        cacheControl: PRIVATE_NO_STORE,
        headers: {
          Pragma: 'no-cache',
          Vary: 'Authorization, Cookie, Origin',
        },
      },
    );
  }

  // ── 5. Canonical Companion SVG Asset Endpoint (zero 404s for all 10 IDs) ───
  const assetMatch = path.match(/^\/api\/companions\/([^/]+)\/asset\.svg$/i);
  if (assetMatch && (method === 'GET' || method === 'HEAD')) {
    const id = normalizeCompanionId(decodeURIComponent(assetMatch[1]));
    if (!id) {
      return jsonResponse(
        request,
        env,
        {
          ok: false,
          code: 'COMPANION_NOT_FOUND',
          error: 'נכס חבר מלווה לא נמצא.',
          supportedIds: COMPANION_IDS,
        },
        { status: 404, cacheControl: PRIVATE_NO_STORE },
      );
    }
    const spec = COMPANION_BY_ID[id];
    const etag = `"companion-svg-${spec.id}-${COMPANION_CATALOG_VERSION}"`;
    if (request.headers.get('If-None-Match') === etag) {
      return buildNotModifiedResponse(request, env, etag, ASSET_CACHE_CONTROL);
    }
    const svg = renderCompanionAssetSvg(spec);
    const headers = buildCorsHeaders(request, env);
    headers.set('Content-Type', 'image/svg+xml; charset=utf-8');
    headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Cache-Control', ASSET_CACHE_CONTROL);
    headers.set('ETag', etag);
    return new Response(method === 'HEAD' ? null : svg, { status: 200, headers });
  }

  // ── 6. Single Companion Metadata Lookup: GET /api/companions/:id ───────────
  const singleMatch = path.match(/^\/api\/companions\/([^/]+)$/);
  if (singleMatch && method === 'GET') {
    const rawSegment = decodeURIComponent(singleMatch[1]);
    const id = normalizeCompanionId(rawSegment);
    if (!id) {
      return jsonResponse(
        request,
        env,
        {
          ok: false,
          code: 'COMPANION_NOT_FOUND',
          error: `חבר מלווה '${rawSegment}' לא נמצא.`,
          supportedIds: COMPANION_IDS,
        },
        { status: 404, cacheControl: PRIVATE_NO_STORE },
      );
    }
    const spec = COMPANION_BY_ID[id];
    const etag = `"companion-meta-${spec.id}-${COMPANION_CATALOG_VERSION}"`;
    if (request.headers.get('If-None-Match') === etag) {
      return buildNotModifiedResponse(request, env, etag, CATALOG_CACHE_CONTROL);
    }
    return jsonResponse(
      request,
      env,
      {
        ok: true,
        version: COMPANION_CATALOG_VERSION,
        xpPerLevel: COMPANION_XP_PER_LEVEL,
        companion: spec,
        actions: Object.values(ACTION_METADATA),
      },
      {
        cacheControl: CATALOG_CACHE_CONTROL,
        headers: {
          ETag: etag,
          'X-Content-Type-Options': 'nosniff',
        },
      },
    );
  }

  return jsonResponse(
    request,
    env,
    {
      ok: false,
      code: 'METHOD_OR_ROUTE_NOT_ALLOWED',
      error: `הבקשה ${method} ${path} אינה נתמכת בנתיב החברים המלווים.`,
    },
    { status: 405, cacheControl: PRIVATE_NO_STORE },
  );
}
