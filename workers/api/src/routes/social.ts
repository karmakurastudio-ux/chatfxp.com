import type { AuthUser } from '../types';
import {
  buildClearSessionCookie,
  buildSessionCookie,
  getSessionUser,
  hashPassword,
  signSessionToken,
  verifyPassword,
} from '../lib/auth';
import {
  errorResponse,
  jsonResponse,
  readJsonBody,
  verifyTurnstileIfEnabled,
} from '../lib/http';

const VALID_POST_TYPES = new Set(['text', 'image', 'poll', 'music', 'literature', 'video']);
const VALID_REACTIONS = new Set(['like', 'love', 'haha', 'wow', 'applause']);
const VALID_FRIEND_STATUSES = new Set([
  'not_friends',
  'request_sent',
  'request_received',
  'friends',
  'blocked',
]);

const PUBLIC_READ_CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=60, s-maxage=60, stale-while-revalidate=300',
};
const PRIVATE_NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store',
};

const STATIC_HEBREW_FALLBACK_POSTS = [
  {
    id: 'seed-d1-fallback-tlv',
    vertical: 'forum',
    subsite: 'forum',
    category: 'ישראלים בעולם',
    city: 'תל אביב-יפו',
    title: 'עבודה מרחוק מחו״ל מול משרד בתל אביב — מה הסטנדרט אצלכם היום?',
    body: 'שתפו איך אתם משלבים עבודה מרחוק, רילוקיישן או חופשות עבודה בחו״ל עם צוותים בארץ.',
    author_name: 'עומר כהן',
    isSeed: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'seed-d1-fallback-la',
    vertical: 'forum',
    subsite: 'forum',
    category: 'דיור ושותפים',
    city: 'לוס אנג׳לס',
    title: 'דיור, שותפים ואוכל ישראלי בלוס אנג׳לס — שרשור המלצות',
    body: 'הוואלי מול ווסטווד, איפה קונים מוצרים מהארץ ואיך מוצאים שותפים ישראלים ב-LA.',
    author_name: 'אורי גלעד',
    isSeed: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'seed-d1-fallback-th',
    vertical: 'partners',
    subsite: 'partners',
    category: 'תאילנד · טיול אחרי צבא',
    city: 'תאילנד',
    title: 'טיסות לתאילנד ומסלול מומלץ ל-30 יום (בנגקוק → צ׳אנג מאי → קופנגן)',
    body: 'טיפים לטיסות זולות, איים מומלצים ומציאת שותפים לטיול אחרי צבא.',
    author_name: 'הילה עמר',
    isSeed: true,
    created_at: new Date().toISOString(),
  },
] as const;

const STATIC_HEBREW_FALLBACK_EVENTS = [
  {
    id: 'seed-d1-event-1',
    title: 'מפגש ישראלים לסופ״ש (תל אביב · LA · NYC · לונדון · ברלין)',
    city: 'תל אביב-יפו',
    event_date: new Date().toISOString().slice(0, 10),
    category: 'קהילה',
    isSeed: true,
  },
] as const;

const STATIC_HEBREW_FALLBACK_DATING = [
  {
    id: 'seed-dating-il-01',
    display_name: 'נועה לוי',
    city: 'תל אביב-יפו',
    bio: 'מעצבת מוצר, קפה הפוך, שקיעות בחוף גורדון והופעות אינדי.',
    isSeed: true,
  },
  {
    id: 'seed-dating-la-01',
    display_name: 'דנה רוזן',
    city: 'לוס אנג׳לס',
    bio: 'ישראלית ב-LA, הפקות תוכן, וניס ביץ׳ ושקשוקה בשישי.',
    isSeed: true,
  },
  {
    id: 'seed-dating-nyc-01',
    display_name: 'ליאור מנדל',
    city: 'ניו יורק',
    bio: 'מנהל מוצר במנהטן, גר בברוקלין, ג׳אז וריצות בסנטרל פארק.',
    isSeed: true,
  },
  {
    id: 'seed-dating-ldn-01',
    display_name: 'תמר הראל',
    city: 'לונדון',
    bio: 'מעצבת פנים בלונדון, שווקי שורדיץ׳, תיאטרון וכוס תה חם.',
    isSeed: true,
  },
  {
    id: 'seed-dating-th-01',
    display_name: 'הילה עמר',
    city: 'קופנגן, תאילנד',
    bio: 'טיול אחרי צבא בתאילנד — קופנגן, צ׳אנג מאי, צלילות ושייק מנגו.',
    isSeed: true,
  },
] as const;

async function enforceRateLimit(
  request: Request,
  env: Env,
  keys: string[],
  errorMsgHe: string,
): Promise<Response | null> {
  if (!env.USER_LIMITER) return null;
  for (const key of keys) {
    try {
      const res = await env.USER_LIMITER.limit({ key });
      if (!res.success) {
        return jsonResponse(
          request,
          env,
          { ok: false, error: errorMsgHe, retryAfterSec: 60 },
          { status: 429, headers: { 'Retry-After': '60' } },
        );
      }
    } catch {
      // Allow gracefully if local wrangler dev shim is unavailable
    }
  }
  return null;
}

export async function handleSocialAndAuthRoutes(
  request: Request,
  url: URL,
  env: Env,
): Promise<Response | null> {
  const path = url.pathname;
  const method = request.method;
  const isProd = (env.ENV as string) === 'production';
  const clientIp = (request.headers.get('CF-Connecting-IP') || 'unknown').slice(0, 64);

  // ── 1. Bootstrap endpoint (single lean round-trip) ─────────────────────────
  if (path === '/api/bootstrap' && method === 'GET') {
    const city = (url.searchParams.get('city') || 'תל אביב-יפו').trim().slice(0, 60);
    const country = (url.searchParams.get('country') || 'IL').trim().slice(0, 12);
    const user = await getSessionUser(request, env);

    const [eventsRes, unreadDmRow, pendingReqRow] = await Promise.all([
      env.DB.prepare(
        `SELECT id, title, description, city, country, event_date, hebrew_date, category
         FROM calendar_events
         WHERE event_date >= date('now', '-1 day')
         ORDER BY event_date ASC
         LIMIT 12`,
      ).all(),
      user
        ? env.DB.prepare(
            `SELECT COUNT(*) AS cnt FROM messages WHERE recipient_id = ? AND is_read = 0`,
          )
            .bind(user.id)
            .first<{ cnt: number }>()
        : Promise.resolve({ cnt: 0 }),
      user
        ? env.DB.prepare(
            `SELECT COUNT(*) AS cnt FROM friendships WHERE addressee_id = ? AND status = 'request_sent'`,
          )
            .bind(user.id)
            .first<{ cnt: number }>()
        : Promise.resolve({ cnt: 0 }),
    ]);

    return jsonResponse(request, env, {
      ok: true,
      user,
      requestedLocation: { city, country },
      unread: {
        notifications: 0,
        dms: Number(unreadDmRow?.cnt ?? 0),
        friendRequests: Number(pendingReqRow?.cnt ?? 0),
      },
      events: eventsRes.results || [],
    });
  }

  // ── 2. Community Auth (HMAC cookie + Bearer JWT in D1, zero paid auth) ─────
  if (path === '/api/auth/me' && method === 'GET') {
    const user = await getSessionUser(request, env);
    return jsonResponse(request, env, { ok: true, user });
  }

  if (path === '/api/auth/register' && method === 'POST') {
    const rl = await enforceRateLimit(
      request,
      env,
      [`signup:ip:${clientIp}`],
      'יותר מדי ניסיונות הרשמה בדקה. נסה שוב בעוד דקה.',
    );
    if (rl) return rl;

    const body = await readJsonBody<{
      email?: string;
      password?: string;
      displayName?: string;
      city?: string;
      turnstileToken?: string;
      website?: string;
    }>(request);

    if (typeof body?.website === 'string' && body.website.trim().length > 0) {
      return errorResponse(request, env, 'לא ניתן להשלים את הבקשה כרגע.', 400);
    }

    const turnstile = await verifyTurnstileIfEnabled(request, env, body?.turnstileToken);
    if (!turnstile.ok) {
      return errorResponse(request, env, turnstile.error || 'Turnstile verification failed', 403);
    }

    const email = (body?.email || '').trim().toLowerCase();
    const password = body?.password || '';
    const displayName = (body?.displayName || '').trim().slice(0, 60) || email.split('@')[0];
    const city = (body?.city || 'תל אביב-יפו').trim().slice(0, 60);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
      return errorResponse(request, env, 'נא להזין אימייל תקין וסיסמה באורך 6 תווים לפחות.', 400);
    }

    const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ? LIMIT 1')
      .bind(email)
      .first<{ id: string }>();
    if (existing) {
      return errorResponse(request, env, 'כתובת האימייל כבר רשומה במערכת.', 409);
    }

    const id = `usr-${crypto.randomUUID().slice(0, 12)}`;
    const passwordHash = await hashPassword(password);
    await env.DB.prepare(
      `INSERT INTO users (id, email, display_name, role, city, country, avatar_url, bio, interests_json, password_hash)
       VALUES (?, ?, ?, 'user', ?, 'IL', '', '', '[]', ?)`,
    )
      .bind(id, email, displayName, city, passwordHash)
      .run();

    const token = await signSessionToken({ sub: id, email, role: 'user' }, env);
    const user: AuthUser = {
      id,
      email,
      displayName,
      role: 'user',
      city,
      country: 'IL',
      avatarUrl: '',
      bio: '',
      interests: [],
      authMethod: 'session',
    };
    return jsonResponse(
      request,
      env,
      { ok: true, user, token },
      { status: 201, headers: { 'Set-Cookie': buildSessionCookie(token, isProd) } },
    );
  }

  if (path === '/api/auth/login' && method === 'POST') {
    const rl = await enforceRateLimit(
      request,
      env,
      [`login:ip:${clientIp}`],
      'יותר מדי ניסיונות התחברות בדקה. נסה שוב בעוד דקה.',
    );
    if (rl) return rl;

    const body = await readJsonBody<{ email?: string; password?: string; website?: string }>(request);
    if (typeof body?.website === 'string' && body.website.trim().length > 0) {
      return errorResponse(request, env, 'לא ניתן להשלים את הבקשה כרגע.', 400);
    }
    const email = (body?.email || '').trim().toLowerCase();
    const password = body?.password || '';
    if (!email || !password) {
      return errorResponse(request, env, 'נא להזין אימייל וסיסמה.', 400);
    }

    const row = await env.DB.prepare(
      `SELECT id, email, display_name, role, city, country, avatar_url, bio, interests_json, password_hash
       FROM users WHERE email = ? LIMIT 1`,
    )
      .bind(email)
      .first<{
        id: string;
        email: string;
        display_name: string;
        role: 'user' | 'editor' | 'admin';
        city: string;
        country: string;
        avatar_url: string;
        bio: string;
        interests_json: string;
        password_hash: string;
      }>();

    if (!row || !row.password_hash || !(await verifyPassword(password, row.password_hash))) {
      return errorResponse(request, env, 'אימייל או סיסמה שגויים.', 401);
    }

    const token = await signSessionToken({ sub: row.id, email: row.email, role: row.role }, env);
    return jsonResponse(
      request,
      env,
      {
        ok: true,
        token,
        user: {
          id: row.id,
          email: row.email,
          displayName: row.display_name,
          role: row.role,
          city: row.city,
          country: row.country,
          avatarUrl: row.avatar_url,
          bio: row.bio,
          interests: JSON.parse(row.interests_json || '[]'),
          authMethod: 'session',
        },
      },
      { headers: { 'Set-Cookie': buildSessionCookie(token, isProd) } },
    );
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    return jsonResponse(
      request,
      env,
      { ok: true },
      { headers: { 'Set-Cookie': buildClearSessionCookie(isProd) } },
    );
  }

  // ── 2b. Authenticated User Profile CRUD (Cloudflare D1 users table) ────────
  if (path === '/api/users/me' && method === 'GET') {
    const user = await getSessionUser(request, env);
    if (!user) {
      return errorResponse(request, env, 'נדרשת התחברות לצפייה בפרופיל.', 401);
    }
    return jsonResponse(request, env, {
      ok: true,
      user: {
        id: user.id,
        full_name: user.full_name || user.displayName,
        display_name: user.displayName || user.username || user.full_name || '',
        email: user.email,
        dob: user.dob || '',
        birth_date: user.dob || '',
        username: user.username || user.displayName,
        alt_nickname: user.alt_nickname || '',
        use_alt_nickname_default: Boolean(user.use_alt_nickname_default),
        auth_provider: user.auth_provider || 'email_otp',
        avatar_url: user.avatarUrl || '',
        created_at: user.created_at || new Date().toISOString(),
        updated_at: user.updated_at || new Date().toISOString(),
        is_active: user.is_active !== false,
        onboarding_completed: Boolean(user.onboarding_completed),
        preferred_topics: Array.isArray(user.preferred_topics) ? user.preferred_topics : [],
      },
    });
  }

  if (path === '/api/users/me' && (method === 'PUT' || method === 'PATCH' || method === 'POST')) {
    const user = await getSessionUser(request, env);
    if (!user) {
      return errorResponse(request, env, 'נדרשת התחברות לעדכון הפרופיל.', 401);
    }
    const body = await readJsonBody<{
      full_name?: string;
      fullName?: string;
      display_name?: string;
      displayName?: string;
      dob?: string;
      birth_date?: string;
      birthDate?: string;
      username?: string;
      alt_nickname?: string;
      altNickname?: string;
      use_alt_nickname_default?: boolean;
      useAltNicknameDefault?: boolean;
      auth_provider?: 'google' | 'email_otp';
      avatar_url?: string;
      avatarUrl?: string;
      onboarding_completed?: boolean;
      onboardingCompleted?: boolean;
      preferred_topics?: string[];
      preferredTopics?: string[];
    }>(request);

    const rawFullName = body?.full_name ?? body?.fullName ?? body?.display_name ?? body?.displayName;
    const fullName = (rawFullName ?? user.full_name ?? user.displayName).trim().slice(0, 80);
    const username = (body?.username ?? user.username ?? user.displayName).trim().slice(0, 40);
    const displayName = (
      body?.display_name ??
      body?.displayName ??
      username ??
      fullName ??
      user.displayName
    )
      .trim()
      .slice(0, 80);
    const rawDob = (body?.dob ?? body?.birth_date ?? body?.birthDate ?? user.dob ?? '').trim();
    const dob = /^\d{4}-\d{2}-\d{2}$/.test(rawDob) ? rawDob : user.dob || '';
    const altNickname = (body?.alt_nickname ?? body?.altNickname ?? user.alt_nickname ?? '')
      .trim()
      .slice(0, 40);
    const rawUseAlt = body?.use_alt_nickname_default ?? body?.useAltNicknameDefault;
    const useAltDefault =
      typeof rawUseAlt === 'boolean' ? rawUseAlt : Boolean(user.use_alt_nickname_default);
    const authProvider: 'google' | 'email_otp' =
      body?.auth_provider === 'google' || user.auth_provider === 'google' ? 'google' : 'email_otp';
    const avatarUrl = (body?.avatar_url ?? body?.avatarUrl ?? user.avatarUrl ?? '')
      .trim()
      .slice(0, 500);
    const rawOnboarding = body?.onboarding_completed ?? body?.onboardingCompleted;
    const onboardingCompleted =
      typeof rawOnboarding === 'boolean'
        ? Boolean(user.onboarding_completed) || rawOnboarding
        : Boolean(user.onboarding_completed);
    const rawTopics = body?.preferred_topics ?? body?.preferredTopics;
    const preferredTopics = Array.isArray(rawTopics)
      ? Array.from(
          new Set(
            rawTopics
              .map((t) => String(t ?? '').trim().slice(0, 40))
              .filter((t) => t.length >= 2),
          ),
        ).slice(0, 10)
      : Array.isArray(user.preferred_topics)
        ? user.preferred_topics
        : [];

    await env.DB.prepare(
      `UPDATE users
       SET full_name = ?,
           display_name = ?,
           username = ?,
           dob = ?,
           alt_nickname = ?,
           use_alt_nickname_default = ?,
           auth_provider = ?,
           avatar_url = ?,
           onboarding_completed = ?,
           preferred_topics_json = ?,
           updated_at = datetime('now')
       WHERE id = ?`,
    )
      .bind(
        fullName,
        displayName || username || fullName || user.displayName,
        username,
        dob,
        altNickname,
        useAltDefault ? 1 : 0,
        authProvider,
        avatarUrl,
        onboardingCompleted ? 1 : 0,
        JSON.stringify(preferredTopics),
        user.id,
      )
      .run();

    return jsonResponse(request, env, {
      ok: true,
      user: {
        id: user.id,
        full_name: fullName,
        display_name: displayName || username || fullName || user.displayName,
        email: user.email,
        dob,
        birth_date: dob,
        username,
        alt_nickname: altNickname,
        use_alt_nickname_default: useAltDefault,
        auth_provider: authProvider,
        avatar_url: avatarUrl,
        created_at: user.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
        is_active: true,
        onboarding_completed: onboardingCompleted,
        preferred_topics: preferredTopics,
      },
    });
  }

  if (path === '/api/users/me' && method === 'DELETE') {
    const user = await getSessionUser(request, env);
    if (!user) {
      return errorResponse(request, env, 'נדרשת התחברות למחיקת החשבון.', 401);
    }
    await env.DB.prepare(
      `UPDATE users
       SET is_active = 0,
           full_name = '',
           alt_nickname = '',
           bio = '',
           avatar_url = '',
           updated_at = datetime('now')
       WHERE id = ?`,
    )
      .bind(user.id)
      .run();

    return jsonResponse(
      request,
      env,
      { ok: true, deleted: true },
      { headers: { 'Set-Cookie': buildClearSessionCookie(isProd) } },
    );
  }

  // ── 3. Posts (list, create, delete) ────────────────────────────────────────
  if (path === '/api/posts' && method === 'GET') {
    const vertical = (url.searchParams.get('vertical') || url.searchParams.get('subsite') || '').trim();
    const city = url.searchParams.get('city')?.trim();
    const sort = url.searchParams.get('sort')?.trim() || 'new';
    const before = url.searchParams.get('before')?.trim();
    const limitVal = Math.max(1, Math.min(30, Number(url.searchParams.get('limit')) || 25));
    const offsetVal = Math.max(0, Math.min(300, Number(url.searchParams.get('offset')) || 0));

    const clauses: string[] = [];
    const params: unknown[] = [];
    if (vertical && vertical !== 'all') {
      clauses.push('p.vertical = ?');
      params.push(vertical);
    }
    if (city) {
      clauses.push('p.city = ?');
      params.push(city);
    }
    if (before && /^\d{4}-\d{2}-\d{2}/.test(before)) {
      clauses.push('p.created_at < ?');
      params.push(before);
    }
    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const orderSql =
      sort === 'hot'
        ? 'ORDER BY (p.reactions_count * 2 + p.comments_count * 3) DESC, p.created_at DESC'
        : 'ORDER BY p.created_at DESC';

    try {
      const stmt = env.DB.prepare(
        `SELECT p.*, u.display_name AS author_name, u.avatar_url AS author_avatar, u.city AS author_city
         FROM posts p
         JOIN users u ON u.id = p.author_id
         ${whereSql}
         ${orderSql}
         LIMIT ? OFFSET ?`,
      );
      const { results } = await stmt.bind(...params, limitVal, offsetVal).all<Record<string, unknown>>();
      const posts: Array<Record<string, unknown>> = (results || []).map((row) => ({
        ...row,
        subsite: row.vertical,
        imageUrl: row.media_url || '',
      }));
      const lastPost = posts[posts.length - 1];
      const nextCursor =
        posts.length === limitVal && typeof lastPost?.created_at === 'string'
          ? lastPost.created_at
          : null;
      return jsonResponse(
        request,
        env,
        { ok: true, posts, nextCursor, limit: limitVal, offset: offsetVal },
        { headers: PUBLIC_READ_CACHE_HEADERS },
      );
    } catch {
      return jsonResponse(
        request,
        env,
        { ok: true, fallback: true, isSeed: true, posts: STATIC_HEBREW_FALLBACK_POSTS },
        { headers: PUBLIC_READ_CACHE_HEADERS },
      );
    }
  }

  if (path === '/api/posts' && method === 'POST') {
    const user = await getSessionUser(request, env);
    if (!user) return errorResponse(request, env, 'נדרשת התחברות כדי לפרסם פוסט.', 401);

    const body = await readJsonBody<{
      vertical?: string;
      category?: string;
      city?: string;
      country?: string;
      title?: string;
      body?: string;
      mediaUrl?: string;
      postType?: string;
      pollOptions?: string[];
      turnstileToken?: string;
    }>(request);

    const turnstile = await verifyTurnstileIfEnabled(request, env, body?.turnstileToken);
    if (!turnstile.ok) {
      return errorResponse(request, env, turnstile.error || 'Turnstile verification failed', 403);
    }

    const postBody = (body?.body || '').trim();
    const title = (body?.title || '').trim().slice(0, 180);
    if (!postBody && !title) {
      return errorResponse(request, env, 'נא להזין תוכן לפוסט.', 400);
    }

    const id = `post-${crypto.randomUUID().slice(0, 12)}`;
    const vertical = (body?.vertical || 'forum').trim().slice(0, 32);
    const category = (body?.category || 'כללי').trim().slice(0, 60);
    const city = (body?.city || user.city || 'תל אביב-יפו').trim().slice(0, 60);
    const country = (body?.country || user.country || 'IL').trim().slice(0, 12);
    const mediaUrl = (body?.mediaUrl || '').trim().slice(0, 600);
    const postType = VALID_POST_TYPES.has(body?.postType || '') ? body!.postType! : 'text';
    const pollJson = JSON.stringify(
      Array.isArray(body?.pollOptions) ? body!.pollOptions!.slice(0, 6).map((s) => String(s).slice(0, 80)) : [],
    );

    await env.DB.prepare(
      `INSERT INTO posts (id, author_id, vertical, category, city, country, title, body, media_url, post_type, poll_options_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(id, user.id, vertical, category, city, country, title, postBody.slice(0, 4000), mediaUrl, postType, pollJson)
      .run();

    const created = await env.DB.prepare(
      `SELECT p.*, u.display_name AS author_name, u.avatar_url AS author_avatar
       FROM posts p JOIN users u ON u.id = p.author_id
       WHERE p.id = ? LIMIT 1`,
    )
      .bind(id)
      .first();

    return jsonResponse(request, env, { ok: true, post: created }, { status: 201 });
  }

  const postMatch = path.match(/^\/api\/posts\/([a-zA-Z0-9_-]+)$/);
  if (postMatch && method === 'DELETE') {
    const user = await getSessionUser(request, env);
    if (!user) return errorResponse(request, env, 'נדרשת התחברות.', 401);
    const postId = postMatch[1];
    const existing = await env.DB.prepare('SELECT author_id FROM posts WHERE id = ? LIMIT 1')
      .bind(postId)
      .first<{ author_id: string }>();
    if (!existing) return errorResponse(request, env, 'הפוסט לא נמצא.', 404);
    if (existing.author_id !== user.id && user.role !== 'admin') {
      return errorResponse(request, env, 'אין הרשאה למחוק פוסט זה.', 403);
    }
    await env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(postId).run();
    return jsonResponse(request, env, { ok: true, deletedId: postId });
  }

  // ── 4. Reactions ───────────────────────────────────────────────────────────
  const reactionMatch = path.match(/^\/api\/posts\/([a-zA-Z0-9_-]+)\/reactions$/);
  if (reactionMatch && method === 'POST') {
    const user = await getSessionUser(request, env);
    if (!user) return errorResponse(request, env, 'נדרשת התחברות לריאקציה.', 401);
    const postId = reactionMatch[1];
    const body = await readJsonBody<{ reactionType?: string | null }>(request);
    const reactionType = body?.reactionType;

    if (!reactionType) {
      await env.DB.prepare('DELETE FROM reactions WHERE post_id = ? AND user_id = ?')
        .bind(postId, user.id)
        .run();
    } else if (VALID_REACTIONS.has(reactionType)) {
      const id = `rx-${crypto.randomUUID().slice(0, 10)}`;
      await env.DB.prepare(
        `INSERT INTO reactions (id, post_id, user_id, reaction_type)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(post_id, user_id) DO UPDATE SET reaction_type = excluded.reaction_type`,
      )
        .bind(id, postId, user.id, reactionType)
        .run();
    } else {
      return errorResponse(request, env, 'סוג ריאקציה לא תקין.', 400);
    }

    const cntRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM reactions WHERE post_id = ?')
      .bind(postId)
      .first<{ cnt: number }>();
    const count = Number(cntRow?.cnt ?? 0);
    await env.DB.prepare('UPDATE posts SET reactions_count = ? WHERE id = ?').bind(count, postId).run();
    return jsonResponse(request, env, { ok: true, postId, reactionType: reactionType || null, reactionsCount: count });
  }

  // ── 5. Nested Comments ─────────────────────────────────────────────────────
  const commentsMatch = path.match(/^\/api\/posts\/([a-zA-Z0-9_-]+)\/comments$/);
  if (commentsMatch && method === 'GET') {
    const postId = commentsMatch[1];
    const limitVal = Math.max(1, Math.min(30, Number(url.searchParams.get('limit')) || 30));
    const offsetVal = Math.max(0, Math.min(300, Number(url.searchParams.get('offset')) || 0));
    try {
      const { results } = await env.DB.prepare(
        `SELECT c.*, u.display_name AS author_name, u.avatar_url AS author_avatar
         FROM comments c
         JOIN users u ON u.id = c.author_id
         WHERE c.post_id = ?
         ORDER BY c.created_at ASC
         LIMIT ? OFFSET ?`,
      )
        .bind(postId, limitVal, offsetVal)
        .all();
      return jsonResponse(
        request,
        env,
        { ok: true, comments: results || [], limit: limitVal, offset: offsetVal },
        { headers: PUBLIC_READ_CACHE_HEADERS },
      );
    } catch {
      return jsonResponse(
        request,
        env,
        { ok: true, fallback: true, comments: [] },
        { headers: PUBLIC_READ_CACHE_HEADERS },
      );
    }
  }

  if (commentsMatch && method === 'POST') {
    const user = await getSessionUser(request, env);
    if (!user) return errorResponse(request, env, 'נדרשת התחברות כדי להגיב.', 401);
    const rl = await enforceRateLimit(
      request,
      env,
      [`write:user:${user.id}`],
      'שלחת יותר מדי תגובות בדקה. המתן מספר שניות ונסה שוב.',
    );
    if (rl) return rl;
    const postId = commentsMatch[1];
    const body = await readJsonBody<{ body?: string; parentId?: string | null; isAnonymous?: boolean }>(request);
    const text = (body?.body || '').trim();
    if (!text) return errorResponse(request, env, 'תוכן התגובה ריק.', 400);

    const id = `cmt-${crypto.randomUUID().slice(0, 12)}`;
    await env.DB.prepare(
      `INSERT INTO comments (id, post_id, parent_id, author_id, body, is_anonymous)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
      .bind(id, postId, body?.parentId || null, user.id, text.slice(0, 1200), body?.isAnonymous ? 1 : 0)
      .run();
    await env.DB.prepare('UPDATE posts SET comments_count = comments_count + 1 WHERE id = ?').bind(postId).run();

    const created = await env.DB.prepare(
      `SELECT c.*, u.display_name AS author_name, u.avatar_url AS author_avatar
       FROM comments c JOIN users u ON u.id = c.author_id WHERE c.id = ? LIMIT 1`,
    )
      .bind(id)
      .first();
    return jsonResponse(request, env, { ok: true, comment: created }, { status: 201 });
  }

  // ── 6. Friendships ─────────────────────────────────────────────────────────
  if (path === '/api/friendships' && method === 'GET') {
    const user = await getSessionUser(request, env);
    if (!user) return jsonResponse(request, env, { ok: true, friendships: [] }, { headers: PRIVATE_NO_STORE_HEADERS });
    const limitVal = Math.max(1, Math.min(30, Number(url.searchParams.get('limit')) || 30));
    const offsetVal = Math.max(0, Math.min(300, Number(url.searchParams.get('offset')) || 0));
    const { results } = await env.DB.prepare(
      `SELECT f.*, u1.display_name AS requester_name, u2.display_name AS addressee_name
       FROM friendships f
       JOIN users u1 ON u1.id = f.requester_id
       JOIN users u2 ON u2.id = f.addressee_id
       WHERE f.requester_id = ? OR f.addressee_id = ?
       LIMIT ? OFFSET ?`,
    )
      .bind(user.id, user.id, limitVal, offsetVal)
      .all();
    return jsonResponse(
      request,
      env,
      { ok: true, friendships: results || [] },
      { headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  if (path === '/api/friendships' && (method === 'POST' || method === 'PATCH')) {
    const user = await getSessionUser(request, env);
    if (!user) return errorResponse(request, env, 'נדרשת התחברות.', 401);
    const body = await readJsonBody<{ targetUserId?: string; status?: string }>(request);
    const targetId = (body?.targetUserId || '').trim();
    const status = (body?.status || 'request_sent').trim();
    if (!targetId || targetId === user.id || !VALID_FRIEND_STATUSES.has(status)) {
      return errorResponse(request, env, 'פרטי חברות לא תקינים.', 400);
    }

    const id = [user.id, targetId].sort().join('__');
    await env.DB.prepare(
      `INSERT INTO friendships (id, requester_id, addressee_id, status, updated_at)
       VALUES (?, ?, ?, ?, datetime('now'))
       ON CONFLICT(requester_id, addressee_id) DO UPDATE SET status = excluded.status, updated_at = datetime('now')`,
    )
      .bind(id, user.id, targetId, status)
      .run();
    return jsonResponse(request, env, { ok: true, id, targetUserId: targetId, status }, { headers: PRIVATE_NO_STORE_HEADERS });
  }

  // ── 7. Messages (DM Threads & Vertical Chat Rooms with cursor polling) ─────
  if (path === '/api/messages' && method === 'GET') {
    const threadId = url.searchParams.get('thread_id')?.trim();
    const vertical = url.searchParams.get('vertical')?.trim();
    const since = url.searchParams.get('since')?.trim();

    if (threadId) {
      const stmt = since
        ? env.DB.prepare(
            `SELECT m.*, u.display_name AS sender_name, u.avatar_url AS sender_avatar
             FROM messages m JOIN users u ON u.id = m.sender_id
             WHERE m.thread_id = ? AND m.created_at > ?
             ORDER BY m.created_at ASC LIMIT 30`,
          ).bind(threadId, since)
        : env.DB.prepare(
            `SELECT m.*, u.display_name AS sender_name, u.avatar_url AS sender_avatar
             FROM messages m JOIN users u ON u.id = m.sender_id
             WHERE m.thread_id = ?
             ORDER BY m.created_at ASC LIMIT 30`,
          ).bind(threadId);
      const { results } = await stmt.all();
      return jsonResponse(request, env, { ok: true, messages: results || [] }, { headers: PRIVATE_NO_STORE_HEADERS });
    }

    if (vertical) {
      const stmt = since
        ? env.DB.prepare(
            `SELECT m.*, u.display_name AS sender_name, u.avatar_url AS sender_avatar
             FROM messages m JOIN users u ON u.id = m.sender_id
             WHERE m.vertical = ? AND m.room_type = 'vertical' AND m.created_at > ?
             ORDER BY m.created_at ASC LIMIT 30`,
          ).bind(vertical, since)
        : env.DB.prepare(
            `SELECT m.*, u.display_name AS sender_name, u.avatar_url AS sender_avatar
             FROM messages m JOIN users u ON u.id = m.sender_id
             WHERE m.vertical = ? AND m.room_type = 'vertical'
             ORDER BY m.created_at DESC LIMIT 30`,
          ).bind(vertical);
      const { results } = await stmt.all();
      const ordered = since ? results || [] : (results || []).reverse();
      return jsonResponse(request, env, { ok: true, messages: ordered }, { headers: PRIVATE_NO_STORE_HEADERS });
    }

    return errorResponse(request, env, 'נדרש thread_id או vertical.', 400);
  }

  if (path === '/api/messages' && method === 'POST') {
    const user = await getSessionUser(request, env);
    if (!user) return errorResponse(request, env, 'נדרשת התחברות לשליחת הודעה.', 401);
    const rl = await enforceRateLimit(
      request,
      env,
      [`msg:user:${user.id}`, `msg:ip:${clientIp}`],
      'שלחת יותר מדי הודעות צ׳אט בדקה. המתן מספר שניות ונסה שוב.',
    );
    if (rl) return rl;
    const body = await readJsonBody<{
      threadId?: string;
      roomType?: 'dm' | 'vertical';
      recipientId?: string;
      vertical?: string;
      body?: string;
      mediaUrl?: string;
    }>(request);

    const text = (body?.body || '').trim();
    if (!text) return errorResponse(request, env, 'תוכן ההודעה ריק.', 400);
    const roomType = body?.roomType === 'vertical' ? 'vertical' : 'dm';
    const vertical = (body?.vertical || '').trim().slice(0, 32);
    const threadId =
      (body?.threadId || '').trim() ||
      (roomType === 'vertical' ? `room:${vertical || 'forum'}` : `dm:${[user.id, body?.recipientId || 'community'].sort().join('__')}`);

    const id = `msg-${crypto.randomUUID().slice(0, 12)}`;
    await env.DB.prepare(
      `INSERT INTO messages (id, thread_id, room_type, sender_id, recipient_id, vertical, body, media_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(id, threadId, roomType, user.id, body?.recipientId || null, vertical, text.slice(0, 1500), (body?.mediaUrl || '').slice(0, 500))
      .run();

    const created = await env.DB.prepare(
      `SELECT m.*, u.display_name AS sender_name, u.avatar_url AS sender_avatar
       FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.id = ? LIMIT 1`,
    )
      .bind(id)
      .first();
    return jsonResponse(request, env, { ok: true, message: created }, { status: 201 });
  }

  // ── 8. Profile Update ──────────────────────────────────────────────────────
  if (path === '/api/profile' && method === 'PATCH') {
    const user = await getSessionUser(request, env);
    if (!user) return errorResponse(request, env, 'נדרשת התחברות לעדכון פרופיל.', 401);
    const body = await readJsonBody<{
      displayName?: string;
      city?: string;
      country?: string;
      bio?: string;
      avatarUrl?: string;
      interests?: string[];
    }>(request);
    if (!body) return errorResponse(request, env, 'גוף בקשה לא תקין.', 400);

    const displayName = body.displayName ? body.displayName.trim().slice(0, 60) : user.displayName;
    const city = body.city ? body.city.trim().slice(0, 60) : user.city;
    const country = body.country ? body.country.trim().slice(0, 12) : user.country;
    const bio = body.bio !== undefined ? body.bio.trim().slice(0, 300) : user.bio;
    const avatarUrl = body.avatarUrl !== undefined ? body.avatarUrl.trim().slice(0, 500) : user.avatarUrl;
    const interestsJson = Array.isArray(body.interests)
      ? JSON.stringify(body.interests.slice(0, 15).map((i) => String(i).slice(0, 40)))
      : JSON.stringify(user.interests);

    await env.DB.prepare(
      `UPDATE users SET display_name = ?, city = ?, country = ?, bio = ?, avatar_url = ?, interests_json = ? WHERE id = ?`,
    )
      .bind(displayName, city, country, bio, avatarUrl, interestsJson, user.id)
      .run();

    return jsonResponse(request, env, {
      ok: true,
      user: { ...user, displayName, city, country, bio, avatarUrl, interests: JSON.parse(interestsJson) },
    });
  }

  // ── 9. Global Search (indexed LIKE with strict limits) ─────────────────────
  if (path === '/api/search' && method === 'GET') {
    const q = (url.searchParams.get('q') || '').trim().slice(0, 80);
    if (q.length < 2) {
      return jsonResponse(
        request,
        env,
        { ok: true, posts: [], users: [], events: [] },
        { headers: PUBLIC_READ_CACHE_HEADERS },
      );
    }
    const like = `%${q}%`;
    try {
      const [postsRes, usersRes, eventsRes] = await Promise.all([
        env.DB.prepare(
          `SELECT p.id, p.title, p.body, p.vertical, p.city, p.created_at, u.display_name AS author_name
           FROM posts p JOIN users u ON u.id = p.author_id
           WHERE p.title LIKE ? OR p.body LIKE ? OR p.category LIKE ?
           ORDER BY p.created_at DESC LIMIT 12`,
        )
          .bind(like, like, like)
          .all(),
        env.DB.prepare(
          `SELECT id, display_name, city, avatar_url, bio, role
           FROM users
           WHERE display_name LIKE ? OR city LIKE ?
           ORDER BY created_at DESC LIMIT 8`,
        )
          .bind(like, like)
          .all(),
        env.DB.prepare(
          `SELECT id, title, city, event_date, hebrew_date, category
           FROM calendar_events
           WHERE title LIKE ? OR city LIKE ?
           ORDER BY event_date ASC LIMIT 6`,
        )
          .bind(like, like)
          .all(),
      ]);

      return jsonResponse(
        request,
        env,
        {
          ok: true,
          query: q,
          posts: postsRes.results || [],
          users: usersRes.results || [],
          events: eventsRes.results || [],
        },
        { headers: PUBLIC_READ_CACHE_HEADERS },
      );
    } catch {
      return jsonResponse(
        request,
        env,
        { ok: true, fallback: true, query: q, posts: [], users: [], events: [] },
        { headers: PUBLIC_READ_CACHE_HEADERS },
      );
    }
  }

  // ── 9b. Public Dating Starter Listings (Real-First + Hebrew Seed Fallback) ─
  if (path === '/api/dating/public' && method === 'GET') {
    const city = url.searchParams.get('city')?.trim();
    const limitVal = Math.max(1, Math.min(30, Number(url.searchParams.get('limit')) || 24));
    const offsetVal = Math.max(0, Math.min(300, Number(url.searchParams.get('offset')) || 0));
    try {
      const stmt = city
        ? env.DB.prepare(
            `SELECT id, display_name, city, country, avatar_url, bio, interests_json, created_at
             FROM users
             WHERE is_active != 0 AND city = ?
             ORDER BY created_at DESC
             LIMIT ? OFFSET ?`,
          ).bind(city, limitVal, offsetVal)
        : env.DB.prepare(
            `SELECT id, display_name, city, country, avatar_url, bio, interests_json, created_at
             FROM users
             WHERE is_active != 0
             ORDER BY created_at DESC
             LIMIT ? OFFSET ?`,
          ).bind(limitVal, offsetVal);
      const { results } = await stmt.all<Record<string, unknown>>();
      const realProfiles = results || [];
      const profiles =
        realProfiles.length >= 5
          ? realProfiles
          : [...realProfiles, ...STATIC_HEBREW_FALLBACK_DATING];
      return jsonResponse(
        request,
        env,
        { ok: true, profiles, limit: limitVal, offset: offsetVal },
        { headers: PUBLIC_READ_CACHE_HEADERS },
      );
    } catch {
      return jsonResponse(
        request,
        env,
        { ok: true, fallback: true, isSeed: true, profiles: STATIC_HEBREW_FALLBACK_DATING },
        { headers: PUBLIC_READ_CACHE_HEADERS },
      );
    }
  }

  // ── 10. Calendar Events ────────────────────────────────────────────────────
  if (path === '/api/events' && method === 'GET') {
    const city = url.searchParams.get('city')?.trim();
    const limitVal = Math.max(1, Math.min(30, Number(url.searchParams.get('limit')) || 30));
    const offsetVal = Math.max(0, Math.min(300, Number(url.searchParams.get('offset')) || 0));
    try {
      const stmt = city
        ? env.DB.prepare(
            `SELECT * FROM calendar_events WHERE city = ? ORDER BY event_date ASC LIMIT ? OFFSET ?`,
          ).bind(city, limitVal, offsetVal)
        : env.DB.prepare(`SELECT * FROM calendar_events ORDER BY event_date ASC LIMIT ? OFFSET ?`).bind(
            limitVal,
            offsetVal,
          );
      const { results } = await stmt.all();
      return jsonResponse(
        request,
        env,
        { ok: true, events: results || [], limit: limitVal, offset: offsetVal },
        { headers: PUBLIC_READ_CACHE_HEADERS },
      );
    } catch {
      return jsonResponse(
        request,
        env,
        { ok: true, fallback: true, isSeed: true, events: STATIC_HEBREW_FALLBACK_EVENTS },
        { headers: PUBLIC_READ_CACHE_HEADERS },
      );
    }
  }

  if (path === '/api/events' && method === 'POST') {
    const user = await getSessionUser(request, env);
    if (!user) return errorResponse(request, env, 'נדרשת התחברות ליצירת אירוע.', 401);
    const body = await readJsonBody<{
      title?: string;
      description?: string;
      city?: string;
      country?: string;
      eventDate?: string;
      hebrewDate?: string;
      category?: string;
    }>(request);
    if (!body?.title?.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(body.eventDate || '')) {
      return errorResponse(request, env, 'נא להזין כותרת ותאריך אירוע (YYYY-MM-DD).', 400);
    }
    const id = `evt-${crypto.randomUUID().slice(0, 10)}`;
    await env.DB.prepare(
      `INSERT INTO calendar_events (id, title, description, city, country, event_date, hebrew_date, category, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        body.title.trim().slice(0, 140),
        (body.description || '').trim().slice(0, 500),
        (body.city || user.city || 'תל אביב-יפו').trim().slice(0, 60),
        (body.country || 'IL').trim().slice(0, 12),
        body.eventDate!,
        (body.hebrewDate || '').trim().slice(0, 40),
        (body.category || 'community').trim().slice(0, 32),
        user.id,
      )
      .run();
    const created = await env.DB.prepare('SELECT * FROM calendar_events WHERE id = ? LIMIT 1').bind(id).first();
    return jsonResponse(request, env, { ok: true, event: created }, { status: 201 });
  }

  // ── 9. Auth v3 / OTP / QR / SSO compatibility routes (clean JSON, zero HTML fallback) ──
  if (path === '/api/auth/config' && method === 'GET') {
    return jsonResponse(request, env, {
      ok: true,
      provider: 'google',
      googleSsoEnabled: true,
      otpEnabled: false,
      qrLoginEnabled: true,
      cookieDomain: '.chatfxp.com',
      freeTier: true,
    });
  }

  if (path === '/api/auth/otp/request' && method === 'POST') {
    return errorResponse(
      request,
      env,
      'כניסת OTP במייל אינה פעילה ללא מפתח RESEND_API_KEY — מומלץ להתחבר עם Google.',
      503,
      { fallback: true, useGoogleSso: true },
    );
  }

  if (path === '/api/auth/otp/verify' && method === 'POST') {
    return errorResponse(request, env, 'קוד OTP אינו זמין כרגע. נא להתחבר עם Google.', 503, {
      fallback: true,
      useGoogleSso: true,
    });
  }

  if (path === '/api/auth/v3/session' && method === 'GET') {
    const user = await getSessionUser(request, env);
    return jsonResponse(request, env, { ok: true, authenticated: Boolean(user), user });
  }

  if ((path === '/api/auth/v3/logout' || path === '/api/auth/sso-logout') && method === 'POST') {
    return jsonResponse(
      request,
      env,
      { ok: true, loggedOut: true },
      { headers: { 'Set-Cookie': buildClearSessionCookie(isProd) } },
    );
  }

  if (path === '/api/auth/sso-sync' && method === 'POST') {
    const user = await getSessionUser(request, env);
    return jsonResponse(request, env, { ok: true, synced: Boolean(user), user });
  }

  if (path === '/api/auth/qr/create' && method === 'POST') {
    const sessionId = `qr-${crypto.randomUUID().slice(0, 12)}`;
    const record = { sessionId, status: 'pending', createdAt: new Date().toISOString() };
    await env.FEED_CACHE.put(`qr:${sessionId}`, JSON.stringify(record), { expirationTtl: 300 });
    return jsonResponse(request, env, { ok: true, ...record, expiresInSec: 300 });
  }

  if (path === '/api/auth/qr/scan' && method === 'POST') {
    const body = await readJsonBody<{ sessionId?: string }>(request);
    const sessionId = (body?.sessionId || '').trim();
    const raw = sessionId ? await env.FEED_CACHE.get(`qr:${sessionId}`) : null;
    if (!raw) return errorResponse(request, env, 'קוד QR לא נמצא או פג תוקפו.', 404);
    const next = { ...(JSON.parse(raw) as Record<string, unknown>), status: 'scanned' };
    await env.FEED_CACHE.put(`qr:${sessionId}`, JSON.stringify(next), { expirationTtl: 300 });
    return jsonResponse(request, env, { ok: true, ...next });
  }

  if (path === '/api/auth/qr/status' && method === 'GET') {
    const sessionId = (url.searchParams.get('sessionId') || '').trim();
    const raw = sessionId ? await env.FEED_CACHE.get(`qr:${sessionId}`) : null;
    if (!raw) return errorResponse(request, env, 'קוד QR לא נמצא או פג תוקפו.', 404);
    return jsonResponse(request, env, { ok: true, ...(JSON.parse(raw) as Record<string, unknown>) });
  }

  if (path === '/api/auth/qr/approve' && method === 'POST') {
    const user = await getSessionUser(request, env);
    if (!user) return errorResponse(request, env, 'נדרשת התחברות לאישור QR.', 401);
    const body = await readJsonBody<{ sessionId?: string }>(request);
    const sessionId = (body?.sessionId || '').trim();
    const raw = sessionId ? await env.FEED_CACHE.get(`qr:${sessionId}`) : null;
    if (!raw) return errorResponse(request, env, 'קוד QR לא נמצא או פג תוקפו.', 404);
    const next = { ...(JSON.parse(raw) as Record<string, unknown>), status: 'approved', userId: user.id };
    await env.FEED_CACHE.put(`qr:${sessionId}`, JSON.stringify(next), { expirationTtl: 120 });
    return jsonResponse(request, env, { ok: true, status: 'approved' });
  }

  if (path === '/api/auth/qr/cancel' && method === 'POST') {
    const body = await readJsonBody<{ sessionId?: string }>(request);
    const sessionId = (body?.sessionId || '').trim();
    if (sessionId) await env.FEED_CACHE.delete(`qr:${sessionId}`);
    return jsonResponse(request, env, { ok: true, cancelled: true });
  }

  return null;
}
