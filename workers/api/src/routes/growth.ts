import { FOUNDER_EMAIL, extractBearerToken, requireAdminUser, verifyFirebaseIdToken } from '../lib/auth';
import { errorResponse, jsonResponse, readJsonBody } from '../lib/http';

function getClientIp(request: Request): string {
  return (
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'anon'
  );
}

type GrowthEventType =
  | 'visit'
  | 'signup'
  | 'first_post'
  | 'return_d7'
  | 'invite_created'
  | 'invite_opened'
  | 'invite_converted';

type PublicInterestId =
  | 'tech'
  | 'forum'
  | 'nightlife'
  | 'travel'
  | 'news'
  | 'shabbat'
  | 'marketplace'
  | 'memes'
  | 'ask';

const VALID_EVENT_TYPES = new Set<GrowthEventType>([
  'visit',
  'signup',
  'first_post',
  'return_d7',
  'invite_created',
  'invite_opened',
  'invite_converted',
]);

const VALID_SOURCES = new Set(['organic', 'whatsapp', 'invite', 'direct']);

const PUBLIC_INTEREST_IDS = new Set<string>([
  'forum',
  'tech',
  'news',
  'nightlife',
  'travel',
  'shabbat',
  'marketplace',
  'ask',
  'memes',
]);

const FORBIDDEN_PUBLIC_PATH_TOKENS = [
  '/dating',
  '/shlish',
  '/babylee',
  '/girls',
  '/schoolsux',
  '/admin',
  '/governance',
  '/my-data',
  '/settings',
  '/inbox',
  '/profile',
  'subsite=dating',
  'subsite=shlish',
  'subsite=babylee',
  'subsite=girls',
  'subsite=schoolsux',
] as const;

interface PublicDigestThread {
  slug: string;
  sectionTitleHe: string;
  interestIds: PublicInterestId[];
  titleHe: string;
  excerptHe: string;
  lastmodIso: string;
}

const PUBLIC_DIGEST_THREADS: readonly PublicDigestThread[] = [
  {
    slug: 'best-local-ai-pc-build-israel-2026',
    sectionTitleHe: 'סקטור 51 · חומרה ו-AI',
    interestIds: ['tech', 'forum', 'marketplace'],
    titleHe: 'מדריך קהילתי: מפרט מחשב AI לוקאלי משתלם בישראל (RTX 5070 / 5080)',
    excerptHe: 'השוואת זיכרון VRAM, ספקי כוח ומחירי חומרה אמיתיים מול ביצועי Llama ו-Qwen מקומיים.',
    lastmodIso: '2026-12-24',
  },
  {
    slug: 'thailand-after-army-budget-route-2026',
    sectionTitleHe: 'טיולים ושותפים',
    interestIds: ['travel', 'forum'],
    titleHe: 'מסלול תאילנד 3 שבועות לטיול הגדול — עלויות אמיתיות, איים וטיפים מהשטח',
    excerptHe: 'צ׳אנג מאי, קופנגן, בנגקוק וטיסות פנים: איך לתכנן תקציב חכם ולמצוא שותפים לדרך.',
    lastmodIso: '2026-12-24',
  },
  {
    slug: 'tel-aviv-haifa-weekend-rooftops-guide',
    sectionTitleHe: 'חיי לילה והופעות',
    interestIds: ['nightlife', 'forum'],
    titleHe: 'מדריך סופ״ש: רופטופים, ברים ומסיבות חמשוש מומלצות בתל אביב, חיפה וירושלים',
    excerptHe: 'המלצות חיות של הקהילה למקומות עם סאונד מעולה, אווירה טובה ובלי תורים מיותרים.',
    lastmodIso: '2026-12-24',
  },
  {
    slug: 'israel-hitech-hybrid-salary-trends-2026',
    sectionTitleHe: 'ייעוץ וקריירה',
    interestIds: ['ask', 'tech', 'news'],
    titleHe: 'עבודה היברידית וסקר שכר בהייטק הישראלי — מה באמת קורה בשוק השנה?',
    excerptHe: 'שיתוף תובנות מראיונות עבודה, ימי משרד מול בית וטיפים לשיחת שכר מוצלחת.',
    lastmodIso: '2026-12-23',
  },
  {
    slug: 'safe-second-hand-buying-checklist-israel',
    sectionTitleHe: 'יד שנייה וצרכנות',
    interestIds: ['marketplace', 'ask'],
    titleHe: 'צ׳ק-ליסט לקנייה בטוחה ביד שנייה: מחשבים, סמארטפונים ודילים בלי ליפול',
    excerptHe: 'איך בודקים סוללה, אחריות, קבלה והעברת בעלות לפני שמשלמים בביט או מזומן.',
    lastmodIso: '2026-12-22',
  },
  {
    slug: 'best-hebrew-tech-humor-and-ayalon-memes',
    sectionTitleHe: 'הומור ישראלי וממים',
    interestIds: ['memes', 'forum'],
    titleHe: 'הרגעים הכי ישראליים של השבוע: פקקי איילון, וולט בחצות ובאגים ביום חמישי',
    excerptHe: 'אוסף תגובות וממים מקוריים של החבר׳ה מהקהילה שעושים את השבוע קליל יותר.',
    lastmodIso: '2026-12-24',
  },
];

function isSafePublicGrowthPath(rawPath: string | null | undefined): boolean {
  if (!rawPath || typeof rawPath !== 'string') return false;
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return false;
  if (trimmed.includes('\\') || trimmed.includes('..') || trimmed.length > 220) return false;

  const lower = trimmed.toLowerCase();
  const pathOnly = lower.split('?')[0].split('#')[0];

  for (const forbidden of FORBIDDEN_PUBLIC_PATH_TOKENS) {
    if (pathOnly === forbidden || pathOnly.startsWith(`${forbidden}/`) || lower.includes(forbidden)) {
      return false;
    }
  }

  if (
    pathOnly === '/' ||
    pathOnly === '/forum' ||
    pathOnly === '/news' ||
    pathOnly === '/nightlife' ||
    pathOnly === '/travel' ||
    pathOnly === '/shabbat'
  ) {
    return true;
  }

  if (pathOnly.startsWith('/threads/')) {
    const slug = pathOnly.slice('/threads/'.length);
    return /^[a-z0-9-]{3,120}$/.test(slug);
  }

  return false;
}

function sanitizePublicGrowthPath(rawPath: string | null | undefined): string {
  return isSafePublicGrowthPath(rawPath) ? rawPath!.trim() : '/';
}

function buildWeeklyDigestItems(interests: readonly PublicInterestId[]) {
  const selected = new Set(interests);
  const rankedThreads =
    interests.length === 0
      ? [...PUBLIC_DIGEST_THREADS].slice(0, 3)
      : [...PUBLIC_DIGEST_THREADS]
          .sort((a, b) => {
            const scoreA = a.interestIds.reduce((sum, id) => sum + (selected.has(id) ? 1 : 0), 0);
            const scoreB = b.interestIds.reduce((sum, id) => sum + (selected.has(id) ? 1 : 0), 0);
            if (scoreB !== scoreA) return scoreB - scoreA;
            return b.lastmodIso.localeCompare(a.lastmodIso);
          })
          .slice(0, 3);

  const wantNews = interests.length === 0 || interests.includes('news') || interests.includes('tech');
  const wantNightlife = interests.length === 0 || interests.includes('nightlife');
  const wantTravel = interests.length === 0 || interests.includes('travel');
  const wantShabbat = interests.length === 0 || interests.includes('shabbat');

  return {
    titleHe: 'הסיכום השבועי שלך מ-chatfxp',
    subtitleHe: 'עדכון שבועי אחד בלבד לפי תחומי העניין שבחרת — בלי תוכן פרטי, בלי היכרויות ובלי ספאם.',
    threads: rankedThreads.map((t) => ({
      titleHe: t.titleHe,
      excerptHe: t.excerptHe,
      href: `/threads/${t.slug}`,
      sectionTitleHe: t.sectionTitleHe,
    })),
    highlights: [
      ...(wantTravel ? [{ titleHe: 'מדריך טיולים ושותפים: תאילנד, אירופה ודרום אמריקה', href: '/travel', tagHe: 'טיולים' }] : []),
      ...(wantNightlife ? [{ titleHe: 'מסיבות חמשוש, רופטופים וברים מומלצים לסופ״ש', href: '/nightlife', tagHe: 'חיי לילה' }] : []),
      ...(wantNews ? [{ titleHe: 'מבזקי טכנולוגיה, כלכלה ושווקים חיים מישראל', href: '/news', tagHe: 'חדשות' }] : []),
      ...(wantShabbat ? [{ titleHe: 'פרשת השבוע וזמני הדלקת נרות שבת בכל הארץ', href: '/shabbat', tagHe: 'שבת' }] : []),
    ].slice(0, 4),
  };
}

function randomHex4Bytes(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function handleGrowthRoutes(
  request: Request,
  url: URL,
  env: Env,
): Promise<Response | null> {
  const path = url.pathname;
  const method = request.method;
  const clientIp = getClientIp(request);

  // 1. POST /api/growth/event
  if (path === '/api/growth/event' && method === 'POST') {
    const body = (await readJsonBody<Record<string, unknown>>(request)) || {};
    const eventType = typeof body.eventType === 'string' ? (body.eventType as GrowthEventType) : null;
    if (!eventType || !VALID_EVENT_TYPES.has(eventType)) {
      return errorResponse(request, env, 'Invalid eventType.', 400);
    }

    try {
      const rl = await env.USER_LIMITER.limit({ key: `growth:evt:${clientIp}` });
      if (!rl.success) {
        return errorResponse(request, env, 'Too many events.', 429);
      }
    } catch {
      // Non-fatal if limiter is unavailable in local dev
    }

    const sessionRaw = typeof body.sessionKey === 'string' ? body.sessionKey.trim() : 'anon';
    const sessionKey = /^[a-zA-Z0-9_-]{4,48}$/.test(sessionRaw) ? sessionRaw : 'anon';
    const landingPath = sanitizePublicGrowthPath(typeof body.landingPath === 'string' ? body.landingPath : '/');
    const sourceBucket =
      typeof body.sourceBucket === 'string' && VALID_SOURCES.has(body.sourceBucket) ? body.sourceBucket : 'direct';
    const deviceClass = body.deviceClass === 'mobile' ? 'mobile' : 'desktop';
    const inviteCode =
      typeof body.inviteCode === 'string' && /^inv_[a-zA-Z0-9]{4,24}$/.test(body.inviteCode) ? body.inviteCode : '';

    const nowIso = new Date().toISOString();
    const dayKey = nowIso.slice(0, 10);

    await env.DB.prepare(
      `INSERT INTO growth_events (event_type, session_key, landing_path, source_bucket, device_class, invite_code, day_key, at_iso)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(eventType, sessionKey, landingPath, sourceBucket, deviceClass, inviteCode, dayKey, nowIso)
      .run();

    return jsonResponse(request, env, { ok: true });
  }

  // 2. POST /api/invites
  if (path === '/api/invites' && method === 'POST') {
    const body = (await readJsonBody<Record<string, unknown>>(request)) || {};
    const rawTarget = typeof body.targetPath === 'string' ? body.targetPath.trim() : '';
    if (!isSafePublicGrowthPath(rawTarget)) {
      return errorResponse(request, env, 'Invalid or restricted invite target path.', 400);
    }

    try {
      const rl = await env.USER_LIMITER.limit({ key: `growth:inv:${clientIp}` });
      if (!rl.success) {
        return errorResponse(request, env, 'Too many invites created.', 429);
      }
    } catch {
      // Non-fatal
    }

    const code = `inv_${randomHex4Bytes()}`;
    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO growth_invites (code, target_path, created_at_iso, opens_count, signups_count)
       VALUES (?, ?, ?, 0, 0)`,
    )
      .bind(code, rawTarget, nowIso)
      .run();

    return jsonResponse(
      request,
      env,
      {
        ok: true,
        code,
        targetPath: rawTarget,
        url: `${rawTarget}${rawTarget.includes('?') ? '&' : '?'}inv=${code}`,
      },
      { status: 201 },
    );
  }

  // 3. POST /api/invites/:code/convert
  const convertMatch = path.match(/^\/api\/invites\/([^/]+)\/convert$/);
  if (convertMatch && method === 'POST') {
    const code = decodeURIComponent(convertMatch[1]).trim();
    if (!/^inv_[a-zA-Z0-9]{4,24}$/.test(code)) {
      return errorResponse(request, env, 'Invalid invite code.', 400);
    }
    const existing = await env.DB.prepare(
      'SELECT code, signups_count FROM growth_invites WHERE code = ? LIMIT 1',
    )
      .bind(code)
      .first<{ code: string; signups_count: number }>();
    if (!existing) {
      return errorResponse(request, env, 'Invite not found.', 404);
    }
    const nextSignups = Number(existing.signups_count || 0) + 1;
    await env.DB.prepare('UPDATE growth_invites SET signups_count = ? WHERE code = ?')
      .bind(nextSignups, code)
      .run();

    return jsonResponse(request, env, { ok: true, code, signupsCount: nextSignups });
  }

  // 4. GET /api/invites/:code
  const inviteMatch = path.match(/^\/api\/invites\/([^/]+)$/);
  if (inviteMatch && method === 'GET') {
    const code = decodeURIComponent(inviteMatch[1]).trim();
    if (!/^inv_[a-zA-Z0-9]{4,24}$/.test(code)) {
      return errorResponse(request, env, 'Invalid invite code.', 400);
    }
    const existing = await env.DB.prepare(
      'SELECT code, target_path, opens_count FROM growth_invites WHERE code = ? LIMIT 1',
    )
      .bind(code)
      .first<{ code: string; target_path: string; opens_count: number }>();
    if (!existing || !isSafePublicGrowthPath(existing.target_path)) {
      return errorResponse(request, env, 'Invite not found.', 404);
    }
    const nextOpens = Number(existing.opens_count || 0) + 1;
    await env.DB.prepare('UPDATE growth_invites SET opens_count = ? WHERE code = ?')
      .bind(nextOpens, code)
      .run();

    return jsonResponse(request, env, {
      ok: true,
      code: existing.code,
      targetPath: existing.target_path,
      opensCount: nextOpens,
    });
  }

  // 5. GET /api/digest/weekly
  if (path === '/api/digest/weekly' && method === 'GET') {
    const rawInterests = url.searchParams.get('interests') || '';
    const interests = rawInterests
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter((s): s is PublicInterestId => PUBLIC_INTEREST_IDS.has(s))
      .slice(0, 3);

    const digest = buildWeeklyDigestItems(interests);
    return jsonResponse(
      request,
      env,
      {
        ok: true,
        frequency: 'weekly',
        interests,
        ...digest,
      },
      { cacheControl: 'public, max-age=300, stale-while-revalidate=1800' },
    );
  }

  // 6. POST /api/digest/unsubscribe
  if (path === '/api/digest/unsubscribe' && method === 'POST') {
    await env.DB.prepare(
      `INSERT INTO growth_meta (key, int_value, updated_at)
       VALUES ('digest_unsubscribed_count', 1, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET int_value = int_value + 1, updated_at = datetime('now')`,
    ).run();

    return jsonResponse(request, env, {
      ok: true,
      messageHe: 'הוסרת בהצלחה מהסיכום השבועי. אפשר להפעיל מחדש בכל עת בהגדרות.',
    });
  }

  // 7. GET /api/growth/stats (Founder / Admin guarded via Firebase RS256 Bearer or Zero Trust / D1 admin)
  if (path === '/api/growth/stats' && method === 'GET') {
    const bearer = extractBearerToken(request);
    if (bearer) {
      const fb = await verifyFirebaseIdToken(bearer);
      if (fb) {
        const isFounderOrAdmin =
          (fb.emailVerified && fb.email === FOUNDER_EMAIL) || fb.role === 'founder' || fb.role === 'admin';
        if (!isFounderOrAdmin) {
          return errorResponse(request, env, 'אין הרשאת מנהל לצפייה בנתוני צמיחה.', 403);
        }
      } else {
        const admin = await requireAdminUser(request, env);
        if (!admin) {
          return errorResponse(request, env, 'נדרשת התחברות מנהל מאומתת.', 401);
        }
      }
    } else {
      const admin = await requireAdminUser(request, env);
      if (!admin) {
        return errorResponse(request, env, 'נדרשת התחברות מנהל מאומתת.', 401);
      }
    }

    const [typeRows, sourceRows, deviceRows, topPathRows, dailyRows, inviteAgg, unsubRow] = await Promise.all([
      env.DB.prepare('SELECT event_type, COUNT(*) AS cnt FROM growth_events GROUP BY event_type').all<{
        event_type: string;
        cnt: number;
      }>(),
      env.DB.prepare(
        "SELECT source_bucket, COUNT(*) AS cnt FROM growth_events WHERE event_type = 'visit' GROUP BY source_bucket",
      ).all<{ source_bucket: string; cnt: number }>(),
      env.DB.prepare(
        "SELECT device_class, COUNT(*) AS cnt FROM growth_events WHERE event_type = 'visit' GROUP BY device_class",
      ).all<{ device_class: string; cnt: number }>(),
      env.DB.prepare(
        "SELECT landing_path, COUNT(*) AS cnt FROM growth_events WHERE event_type = 'visit' GROUP BY landing_path ORDER BY cnt DESC LIMIT 8",
      ).all<{ landing_path: string; cnt: number }>(),
      env.DB.prepare(
        `SELECT day_key AS day,
                SUM(CASE WHEN event_type = 'visit' THEN 1 ELSE 0 END) AS visits,
                SUM(CASE WHEN event_type = 'signup' THEN 1 ELSE 0 END) AS signups,
                SUM(CASE WHEN event_type = 'invite_converted' THEN 1 ELSE 0 END) AS invites
         FROM growth_events
         GROUP BY day_key
         ORDER BY day_key DESC
         LIMIT 14`,
      ).all<{ day: string; visits: number; signups: number; invites: number }>(),
      env.DB.prepare(
        'SELECT COUNT(*) AS total_invites, COALESCE(SUM(opens_count), 0) AS total_opens, COALESCE(SUM(signups_count), 0) AS total_signups FROM growth_invites',
      ).first<{ total_invites: number; total_opens: number; total_signups: number }>(),
      env.DB.prepare("SELECT int_value FROM growth_meta WHERE key = 'digest_unsubscribed_count' LIMIT 1").first<{
        int_value: number;
      }>(),
    ]);

    const counts: Record<GrowthEventType, number> = {
      visit: 0,
      signup: 0,
      first_post: 0,
      return_d7: 0,
      invite_created: 0,
      invite_opened: 0,
      invite_converted: 0,
    };
    for (const r of typeRows.results || []) {
      if (VALID_EVENT_TYPES.has(r.event_type as GrowthEventType)) {
        counts[r.event_type as GrowthEventType] = Number(r.cnt || 0);
      }
    }

    const bySource: Record<string, number> = { organic: 0, whatsapp: 0, invite: 0, direct: 0 };
    for (const r of sourceRows.results || []) {
      bySource[r.source_bucket] = Number(r.cnt || 0);
    }

    const byDevice: Record<string, number> = { mobile: 0, desktop: 0 };
    for (const r of deviceRows.results || []) {
      byDevice[r.device_class] = Number(r.cnt || 0);
    }

    const topPages = (topPathRows.results || []).map((r) => ({
      path: r.landing_path,
      visits: Number(r.cnt || 0),
    }));

    const daily = (dailyRows.results || []).map((r) => ({
      day: r.day,
      visits: Number(r.visits || 0),
      signups: Number(r.signups || 0),
      invites: Number(r.invites || 0),
    }));

    return jsonResponse(request, env, {
      ok: true,
      totals: {
        visits: counts.visit,
        signups: counts.signup,
        firstPosts: counts.first_post,
        returnsDay7: counts.return_d7,
        invitesCreated: Math.max(counts.invite_created, Number(inviteAgg?.total_invites || 0)),
        invitesOpened: Math.max(counts.invite_opened, Number(inviteAgg?.total_opens || 0)),
        invitesConverted: Math.max(counts.invite_converted, Number(inviteAgg?.total_signups || 0)),
        unsubscribedCount: Number(unsubRow?.int_value || 0),
      },
      bySource,
      byDevice,
      topPages,
      daily,
    });
  }

  return null;
}
