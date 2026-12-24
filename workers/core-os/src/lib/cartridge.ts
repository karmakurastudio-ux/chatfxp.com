import type { SiteCartridge } from '../types';

export const DEFAULT_CHATFXP_CARTRIDGE: SiteCartridge = {
  siteId: 'chatfxp.com',
  countryCode: 'IL',
  locale: 'he-IL',
  dir: 'rtl',
  timezone: 'Asia/Jerusalem',
  currency: 'ILS',
  affiliatesKey: 'affiliates:chatfxp-il',
  reactionsKey: 'reactions:he-IL',
  personas: [
    {
      id: 'noa',
      nameHe: 'נועה',
      gender: 'f',
      cityHe: 'תל אביב',
      roleHe: 'הקשבה, חום ושיחות טובות',
      unlockStage: 2,
      inviteReasonHe: 'שמה לב שאנחנו על אותו וייב ורוצה להצטרף לחבר׳ה שלך',
    },
    {
      id: 'maya',
      nameHe: 'מאיה',
      gender: 'f',
      cityHe: 'חיפה',
      roleHe: 'מוזיקה, מגה-מיקס ולילה',
      unlockStage: 3,
      inviteReasonHe: 'אהבה את הטעם שלך במוזיקה ומציעה להחליף המלצות',
    },
    {
      id: 'omer',
      nameHe: 'עומר',
      gender: 'm',
      cityHe: 'רמת גן',
      roleHe: 'טכנולוגיה, רעיונות ושיחות עומק',
      unlockStage: 3,
      inviteReasonHe: 'ראה את התגובה שלך בקהילה ורוצה להמשיך לדבר',
    },
    {
      id: 'daniel',
      nameHe: 'דניאל',
      gender: 'm',
      cityHe: 'ירושלים',
      roleHe: 'טיולים, קפה, ספורט ואיזון יומי',
      unlockStage: 4,
      inviteReasonHe: 'נראה שיש לכם תחומי עניין דומים ורוצה להכיר',
    },
  ],
};

/**
 * Resolves the active site cartridge ID from X-Site-Id (dev/explicit) or Host header.
 * Normalizes `www.` and any `*.chatfxp.com` subdomain to `chatfxp.com`.
 */
export function resolveSiteId(request: Request, env: Env): string {
  const headerOverride = (request.headers.get('X-Site-Id') || '').trim().toLowerCase();
  if (headerOverride && /^[a-z0-9.-]{3,120}$/.test(headerOverride)) {
    return normalizeHostname(headerOverride);
  }
  const url = new URL(request.url);
  const hostHeader = (request.headers.get('Host') || url.hostname || '').split(':')[0].trim().toLowerCase();
  return normalizeHostname(hostHeader || env.DEFAULT_SITE_ID || 'chatfxp.com');
}

function normalizeHostname(raw: string): string {
  const host = raw.replace(/^www\./, '');
  if (!host || host === 'localhost' || host.endsWith('.workers.dev') || host === 'chatfxp.com' || host.endsWith('.chatfxp.com')) {
    return 'chatfxp.com';
  }
  return host;
}

export async function loadSiteCartridge(siteId: string, env: Env): Promise<SiteCartridge> {
  try {
    const raw = await env.SITE_CONFIG.get(`site:${siteId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SiteCartridge>;
      if (parsed && parsed.siteId && Array.isArray(parsed.personas) && parsed.personas.length > 0) {
        return { ...DEFAULT_CHATFXP_CARTRIDGE, ...parsed };
      }
    }
  } catch {
    // Graceful fallback to built-in cartridge
  }
  return { ...DEFAULT_CHATFXP_CARTRIDGE, siteId };
}

export function buildCorsHeaders(request: Request): Headers {
  const headers = new Headers();
  const origin = request.headers.get('Origin') || '';
  if (
    origin &&
    (/^https:\/\/([a-z0-9-]+\.)?chatfxp\.com$/i.test(origin) ||
      /^https?:\/\/localhost(:\d+)?$/i.test(origin) ||
      origin.endsWith('.workers.dev'))
  ) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Access-Control-Allow-Credentials', 'true');
    headers.set('Vary', 'Origin');
  }
  headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Site-Id, X-User-Id, X-Session-Id');
  return headers;
}

export function swrJson(
  request: Request,
  data: unknown,
  opts: { status?: number; noStore?: boolean; maxAge?: number; swr?: number } = {},
): Response {
  const headers = buildCorsHeaders(request);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  if (opts.noStore) {
    headers.set('Cache-Control', 'no-store');
  } else {
    const maxAge = opts.maxAge ?? 300;
    const swr = opts.swr ?? 3600;
    headers.set('Cache-Control', `public, max-age=${maxAge}, stale-while-revalidate=${swr}`);
  }
  return new Response(JSON.stringify(data), {
    status: opts.status ?? 200,
    headers,
  });
}
