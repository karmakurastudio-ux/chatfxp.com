/**
 * Multi-Domain Cloudflare Edge Worker for chatfxp.com (All 16 Site Domains)
 * Connected via @cloudflare/vite-plugin + wrangler.jsonc native `env.AI` & `routes` (`custom_domain: true`).
 * Supports all *.chatfxp.com subdomains + optional standalone custom domains per site via CUSTOM_DOMAINS_JSON.
 */

interface CloudflareAiBinding {
  run(
    model: string,
    inputs: {
      messages?: { role: 'system' | 'user' | 'assistant'; content: string }[];
      prompt?: string;
      max_tokens?: number;
    },
  ): Promise<{ response?: string }>;
}

interface StaticAssetsBinding {
  fetch(request: Request): Promise<Response>;
}

interface CfProperties {
  colo?: string;
  country?: string;
  city?: string;
  region?: string;
  latitude?: string;
  longitude?: string;
  timezone?: string;
  asn?: number;
  asOrganization?: string;
}

type CfRequest = Request & { cf?: CfProperties };

export interface WorkerEnv {
  AI: CloudflareAiBinding;
  ASSETS?: StaticAssetsBinding;
  AI_MODEL?: string;
  ROOT_DOMAIN?: string;
  CUSTOM_DOMAINS_JSON?: string;
  PORTAL_ORIGIN?: string;
  CLOUDFLARE_WORKER_SECRET?: string;
}

type GifTheme = 'fire' | 'neon' | 'army' | 'pride' | 'pink' | 'ocean' | 'gold' | 'cyber';

interface DomainMeta {
  subsite: string;
  defaultDomain: string;
  titleHe: string;
  descriptionHe: string;
}

const DOMAIN_CATALOG: readonly DomainMeta[] = [
  {
    subsite: 'forum',
    defaultDomain: 'forum.chatfxp.com',
    titleHe: 'פורומים, דיונים וקהילות — forum.chatfxp.com',
    descriptionHe: 'תיכון ובגרויות, צבא ומלש"בים, ויכוחים, מוטוריקה, טכנולוגיה ודיבורים ב-chatfxp.com',
  },
  {
    subsite: 'jobs',
    defaultDomain: 'jobs.chatfxp.com',
    titleHe: 'דרושים, עבודה לנוער, חיילים ו-Wanted — jobs.chatfxp.com',
    descriptionHe: 'לוח דרושים קהילתי לנוער 14-18, חיילים 18-21, הייטק ומודעות Wanted אישיות',
  },
  {
    subsite: 'partners',
    defaultDomain: 'partners.chatfxp.com',
    titleHe: 'שותפים לטיולים בארץ ובחו"ל — partners.chatfxp.com',
    descriptionHe: 'מציאת שותפים לתאילנד, דרום אמריקה, אירופה, אילת וטיולים בארץ',
  },
  {
    subsite: 'nightlife',
    defaultDomain: 'nightlife.chatfxp.com',
    titleHe: 'חיי לילה וגלריות מועדונים — nightlife.chatfxp.com',
    descriptionHe: 'גלריות צלמים ממועדונים ומסיבות בישראל ובתאילנד',
  },
  {
    subsite: 'proud',
    defaultDomain: 'proud.chatfxp.com',
    titleHe: 'גאווה · קהילת הלהט"ב ונוער גאה — proud.chatfxp.com',
    descriptionHe: 'מרחב בטוח, צבעוני ותומך לקהילת הלהט"ב בישראל',
  },
  {
    subsite: 'girls',
    defaultDomain: 'girls.chatfxp.com',
    titleHe: 'בנות בלבד · קהילה סגורה לנשים ונערות — girls.chatfxp.com',
    descriptionHe: 'מרחב פרטי ומאומת לנשים ונערות בלבד',
  },
  {
    subsite: 'marketplace',
    defaultDomain: 'marketplace.chatfxp.com',
    titleHe: 'לוח יד שנייה ודילים לפי GPS — marketplace.chatfxp.com',
    descriptionHe: 'נדל"ן, רכב, אלקטרוניקה ומוצרי יד שנייה בקרבתך',
  },
  {
    subsite: 'dating',
    defaultDomain: 'dating.chatfxp.com',
    titleHe: 'היכרויות וחברים קרובים — dating.chatfxp.com',
    descriptionHe: 'התאמה לפי קרבת GPS, תחומי עניין וצ׳אט ישיר בזמן אמת',
  },
  {
    subsite: 'shlish',
    defaultDomain: 'shlish.chatfxp.com',
    titleHe: 'שליש · היכרויות למגזר הדתי והמסורתי — shlish.chatfxp.com',
    descriptionHe: 'היכרויות רציניות למגזר הדתי-לאומי, התורני והמסורתי',
  },
  {
    subsite: 'babylee',
    defaultDomain: 'babylee.chatfxp.com',
    titleHe: 'בייבילי · הורות משותפת ושותפות למשפחה — babylee.chatfxp.com',
    descriptionHe: 'מציאת שותפים ושותפות להורות משותפת בישראל',
  },
  {
    subsite: 'tips',
    defaultDomain: 'tips.chatfxp.com',
    titleHe: 'טיפים ופרחים — tips.chatfxp.com',
    descriptionHe: 'שאלות קצרות, עצות חכמות ודירוג תורמים עם פרחי קהילה',
  },
  {
    subsite: 'ask',
    defaultDomain: 'ask.chatfxp.com',
    titleHe: 'שאל את הקהילה · ייעוץ אנונימי וסקרים — ask.chatfxp.com',
    descriptionHe: 'דילמות אמיתיות, התייעצות אנונימית וסקרי הצבעה קהילתיים',
  },
  {
    subsite: 'news',
    defaultDomain: 'news.chatfxp.com',
    titleHe: 'חדשות RSS, פרשת השבוע וכלי אבטחה — news.chatfxp.com',
    descriptionHe: 'צהובונים, מוזיקה, כלכלה, טק, פרשת השבוע וסורק אבטחה',
  },
  {
    subsite: 'meme',
    defaultDomain: 'meme.chatfxp.com',
    titleHe: 'מימים והומור בעברית — meme.chatfxp.com',
    descriptionHe: 'הפיד הכי מצחיק ברשת עם הצבעות ויוצר מימים',
  },
  {
    subsite: 'stage',
    defaultDomain: 'stage.chatfxp.com',
    titleHe: 'במה · שירה, ספרות, מילים לשירים ובמה אישית — stage.chatfxp.com',
    descriptionHe: 'במה ליצירות מקוריות, משוב עמיתים, המלצות מהלב ועמוד יוצר אישי עם פסקול',
  },
  {
    subsite: 'schoolsux',
    defaultDomain: 'schoolsux.chatfxp.com',
    titleHe: 'סקולסאקס · סיכומים לבגרות, יומני קריאה ועבודות תלמידים — schoolsux.chatfxp.com',
    descriptionHe: 'מאגר סיכומים לבגרויות, יומני קריאה, כרטיסיות שינון ושיתוף עבודות עצמיות של תלמידים',
  },
  {
    subsite: 'hevre',
    defaultDomain: 'hevre.chatfxp.com',
    titleHe: 'חבר׳ה · חברים מהתיכון, מהאוניברסיטה וממחזורי הצבא — hevre.chatfxp.com',
    descriptionHe: 'מצאו ושמרו חברים מהתיכון, מהמכללה, מהאוניברסיטה ומיחידת השירות לפי מחזור וכיתה',
  },
  {
    subsite: 'mekusharim',
    defaultDomain: 'mekusharim.chatfxp.com',
    titleHe: 'מקושרים · קהל מעריצים, יח״צ, דילים לאוכל ומוצרים — mekusharim.chatfxp.com',
    descriptionHe: 'פלטפורמת קידום למקדמים, מסעדות, מותגים ועמודי מעריצים בהשראת mekusharim.co.il',
  },
  {
    subsite: 'sector51',
    defaultDomain: 'sector51.chatfxp.com',
    titleHe: 'סקטור 51 · חומרה, KSP & Ivory, מחשבי AI לוקאליים ושוק מחירי GPU — sector51.chatfxp.com',
    descriptionHe: 'המלצות מפרטים למחשבי AI לוקאליים, אוזניות, סאונד, כרטיסי מסך והשוואת מוצרים חדשים ב-KSP ו-Ivory',
  },
];

const GIF_THEMES: Record<GifTheme, { c1: string; c2: string; c3: string; accent: string; badge: string }> = {
  fire: { c1: '#F97316', c2: '#EF4444', c3: '#F59E0B', accent: '#FEF08A', badge: '🔥 HOT' },
  neon: { c1: '#7C3AED', c2: '#DB2777', c3: '#2563EB', accent: '#F5D0FE', badge: '🪩 VIBE' },
  army: { c1: '#14532D', c2: '#15803D', c3: '#4D7C0F', accent: '#BBF7D0', badge: '🪖 IDF' },
  pride: { c1: '#E40303', c2: '#FF8C00', c3: '#732982', accent: '#FEF9C3', badge: '🏳️‍🌈 PRIDE' },
  pink: { c1: '#EC4899', c2: '#F43F5E', c3: '#D946EF', accent: '#FCE7F3', badge: '💖 SLAY' },
  ocean: { c1: '#0284C7', c2: '#0D9488', c3: '#2563EB', accent: '#CCFBF1', badge: '🏝️ CHILL' },
  gold: { c1: '#D97706', c2: '#CA8A04', c3: '#EA580C', accent: '#FEF3C7', badge: '😂 LOL' },
  cyber: { c1: '#0F172A', c2: '#1D4ED8', c3: '#06B6D4', accent: '#A5F3FC', badge: '⚡ CF AI' },
};

function parseCustomDomains(env: WorkerEnv): Record<string, string> {
  if (!env.CUSTOM_DOMAINS_JSON) return {};
  try {
    const parsed = JSON.parse(env.CUSTOM_DOMAINS_JSON) as Record<string, unknown>;
    const clean: Record<string, string> = {};
    for (const [host, sub] of Object.entries(parsed)) {
      if (typeof host === 'string' && typeof sub === 'string') {
        clean[host.trim().toLowerCase().replace(/^www\./, '')] = sub.trim().toLowerCase();
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function resolveDomainMeta(hostname: string, env: WorkerEnv): DomainMeta {
  const host = hostname.trim().toLowerCase().replace(/^www\./, '');
  const customMap = parseCustomDomains(env);

  // 1. Custom domain override match
  if (customMap[host]) {
    const found = DOMAIN_CATALOG.find((d) => d.subsite === customMap[host]);
    if (found) return found;
  }

  // 2. Exact match against default subdomains
  const exact = DOMAIN_CATALOG.find((d) => d.defaultDomain === host);
  if (exact) return exact;

  // 3. Subdomain prefix match (e.g., nightlife.chatfxp.com or nightlife.custom.com)
  const firstLabel = host.split('.')[0];
  const prefix = DOMAIN_CATALOG.find((d) => d.subsite === firstLabel);
  if (prefix) return prefix;

  return DOMAIN_CATALOG[0];
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function stripXml(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractXmlTag(block: string, tagName: string): string {
  const regex = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(regex);
  return match ? stripXml(match[1]) : '';
}

function buildCardUrl(params: {
  title: string;
  caption: string;
  emoji: string;
  theme: GifTheme;
  tag?: string;
}): string {
  const qs = new URLSearchParams({
    t: params.title.slice(0, 32),
    c: params.caption.slice(0, 48),
    e: params.emoji.slice(0, 8),
    th: params.theme,
  });
  if (params.tag) qs.set('tag', params.tag.slice(0, 16));
  return `/api/gifs/card?${qs.toString()}`;
}

function renderGifCardSvg(url: URL): Response {
  const rawTitle = (url.searchParams.get('t') || 'chatfxp GIF').trim().slice(0, 32);
  const rawCaption = (url.searchParams.get('c') || 'תגובה חיה מהקהילה').trim().slice(0, 48);
  const rawEmoji = (url.searchParams.get('e') || '🔥').trim().slice(0, 8);
  const rawTheme = (url.searchParams.get('th') || 'cyber').trim();
  const rawTag = (url.searchParams.get('tag') || '').trim().slice(0, 16);

  const themeKey: GifTheme = rawTheme in GIF_THEMES ? (rawTheme as GifTheme) : 'cyber';
  const palette = GIF_THEMES[themeKey];

  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" width="320" height="180" role="img">',
    '<defs>',
    '  <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">',
    `    <stop offset="0%" stop-color="${palette.c1}"/>`,
    `    <stop offset="52%" stop-color="${palette.c2}"/>`,
    `    <stop offset="100%" stop-color="${palette.c3}"/>`,
    '  </linearGradient>',
    '  <style>',
    '    @keyframes bob { 0%,100% { transform: translateY(0px) rotate(-4deg) scale(1); } 50% { transform: translateY(-9px) rotate(5deg) scale(1.09); } }',
    '    @keyframes shimmer { 0% { transform: translateX(-140px); opacity: 0; } 45% { opacity: 0.22; } 100% { transform: translateX(360px); opacity: 0; } }',
    '    .em { animation: bob 1.55s ease-in-out infinite; transform-origin: 258px 92px; }',
    '    .shine { animation: shimmer 2.8s ease-in-out infinite; }',
    '  </style>',
    '</defs>',
    '<rect width="320" height="180" rx="18" fill="url(#bg)"/>',
    '<rect class="shine" x="0" y="-20" width="76" height="220" transform="skewX(-22)" fill="#FFFFFF"/>',
    '<rect x="14" y="14" width="84" height="24" rx="8" fill="#000000" fill-opacity="0.32"/>',
    `<text x="56" y="30" text-anchor="middle" fill="${palette.accent}" font-family="system-ui, sans-serif" font-size="11" font-weight="700">${escapeXml(rawTag || palette.badge)}</text>`,
    `<text class="em" x="258" y="106" text-anchor="middle" font-size="56">${escapeXml(rawEmoji)}</text>`,
    `<text x="202" y="88" text-anchor="end" direction="rtl" fill="#FFFFFF" font-family="system-ui, Heebo, sans-serif" font-size="24" font-weight="800">${escapeXml(rawTitle)}</text>`,
    `<text x="202" y="118" text-anchor="end" direction="rtl" fill="${palette.accent}" font-family="system-ui, Heebo, sans-serif" font-size="14" font-weight="600">${escapeXml(rawCaption)}</text>`,
    '<text x="16" y="164" fill="#FFFFFF" fill-opacity="0.72" font-family="monospace" font-size="10">chatfxp.com · Workers AI</text>',
    '</svg>',
  ].join('');

  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}

function mapCityToIsraelCity(rawCity?: string): string {
  if (!rawCity) return 'תל אביב-יפו';
  const c = rawCity.toLowerCase();
  if (c.includes('jerusalem')) return 'ירושלים';
  if (c.includes('haifa')) return 'חיפה';
  if (c.includes('beer') || c.includes('be\'er')) return 'באר שבע';
  if (c.includes('eilat')) return 'אילת';
  if (c.includes('rishon')) return 'ראשון לציון';
  if (c.includes('petah')) return 'פתח תקווה';
  if (c.includes('ashdod')) return 'אשדוד';
  if (c.includes('netanya')) return 'נתניה';
  if (c.includes('herzliya')) return 'הרצליה';
  return 'תל אביב-יפו';
}

export default {
  async fetch(request: CfRequest, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const model = env.AI_MODEL || '@cf/meta/llama-3.1-8b-instruct';
    const rootDomain = env.ROOT_DOMAIN || 'chatfxp.com';
    const matched = resolveDomainMeta(url.hostname, env);
    const cf = request.cf || {};

    // 1. Direct Workers AI & Edge status
    if (url.pathname === '/api/cloudflare/status') {
      return Response.json({
        connected: Boolean(env.AI),
        mode: env.AI ? 'native-plugin-binding' : 'self-wired-ready',
        model,
        gifProvider: 'cloudflare-worker',
        workerHost: url.hostname,
        matchedSubsite: matched.subsite,
        edgeColo: cf.colo || null,
        edgeCountry: cf.country || null,
        hasWorkerSecret: Boolean(env.CLOUDFLARE_WORKER_SECRET),
        hasDirectRest: false,
        hasKlipy: false,
      });
    }

    // 2. Multi-Domain Cloudflare Routing Table & Edge Diagnostics
    if (url.pathname === '/api/cloudflare/domains') {
      const customMap = parseCustomDomains(env);
      const customBySubsite: Record<string, string> = {};
      for (const [domain, sub] of Object.entries(customMap)) {
        customBySubsite[sub] = domain;
      }

      return Response.json({
        ok: true,
        isCloudflareEdge: true,
        currentHost: url.hostname,
        matchedSubsite: matched.subsite,
        rootDomain,
        edgeColo: cf.colo || null,
        edgeCountry: cf.country || null,
        domains: DOMAIN_CATALOG.map((item) => ({
          subsite: item.subsite,
          domain: customBySubsite[item.subsite] || item.defaultDomain,
          defaultDomain: item.defaultDomain,
          titleHe: item.titleHe,
          active: item.subsite === matched.subsite,
        })),
      });
    }

    // 3. Edge Visitor Geo / Network info powered by Cloudflare request.cf (Israel + worldwide roaming)
    if (url.pathname === '/api/network/me') {
      const country = (cf.country || 'IL').toUpperCase();
      const isIsrael = country === 'IL';
      const isRoaming = !isIsrael;
      let countryName = isIsrael ? 'ישראל' : country;
      try {
        const dn = new Intl.DisplayNames(['he-IL'], { type: 'region' });
        countryName = dn.of(country) || countryName;
      } catch {
        // Keep fallback
      }
      const resolvedCity = isIsrael
        ? mapCityToIsraelCity(cf.city)
        : (cf.city || cf.region || countryName);
      const lat = cf.latitude ? Number(cf.latitude) : null;
      const lng = cf.longitude ? Number(cf.longitude) : null;

      return Response.json({
        ip: request.headers.get('CF-Connecting-IP') || 'Edge',
        city: resolvedCity,
        country,
        countryName,
        lat: Number.isFinite(lat) ? lat : null,
        lng: Number.isFinite(lng) ? lng : null,
        isIsrael,
        isRoaming,
        timezone: cf.timezone || (isIsrael ? 'Asia/Jerusalem' : 'UTC'),
        geoSource: 'cloudflare-edge',
        isp: cf.asOrganization || 'Cloudflare Edge Network',
        colo: cf.colo || 'TLV',
        deviceType: /Mobile|Android|iPhone/i.test(request.headers.get('User-Agent') || '')
          ? 'מובייל'
          : 'דסקטופ',
      });
    }

    // 3b. Global GPS reverse-geocoding endpoint at Cloudflare Edge
    if (url.pathname === '/api/geo/reverse') {
      const lat = Number(url.searchParams.get('lat'));
      const lng = Number(url.searchParams.get('lng'));
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        return Response.json({ error: 'קואורדינטות GPS לא תקינות.' }, { status: 400 });
      }
      const inIsraelBounds = lat >= 29.45 && lat <= 33.38 && lng >= 34.18 && lng <= 35.92;
      try {
        const geoResp = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(String(lat))}&longitude=${encodeURIComponent(String(lng))}&localityLanguage=he`,
          { signal: AbortSignal.timeout(3000) },
        );
        if (geoResp.ok) {
          const data = (await geoResp.json()) as {
            city?: string;
            locality?: string;
            principalSubdivision?: string;
            countryCode?: string;
            countryName?: string;
          };
          const country = (data.countryCode || (inIsraelBounds ? 'IL' : '')).toUpperCase();
          const isIsrael = country === 'IL' || (!country && inIsraelBounds);
          const rawCity = (data.city || data.locality || data.principalSubdivision || '').trim();
          let countryName = isIsrael ? 'ישראל' : data.countryName || country || 'בחו״ל';
          try {
            if (country) {
              const dn = new Intl.DisplayNames(['he-IL'], { type: 'region' });
              countryName = dn.of(country) || countryName;
            }
          } catch {
            // Keep fallback
          }
          return Response.json({
            ok: true,
            city: isIsrael ? (rawCity || mapCityToIsraelCity(rawCity)) : (rawCity || countryName),
            country: country || (isIsrael ? 'IL' : 'INTL'),
            countryName,
            lat,
            lng,
            isIsrael,
            isRoaming: !isIsrael,
            source: 'gps',
          });
        }
      } catch {
        // Fallback below
      }
      return Response.json({
        ok: true,
        city: inIsraelBounds ? 'ישראל (GPS)' : `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`,
        country: inIsraelBounds ? 'IL' : 'INTL',
        countryName: inIsraelBounds ? 'ישראל' : 'בחו״ל',
        lat,
        lng,
        isIsrael: inIsraelBounds,
        isRoaming: !inIsraelBounds,
        source: 'gps',
      });
    }

    // 4. Multi-Domain Sitemap (with Google Image Sitemap) & Robots directly at Cloudflare Edge
    if (url.pathname === '/robots.txt') {
      const body = [
        'User-agent: *',
        'Allow: /',
        'Allow: /images/',
        'Disallow: /api/',
        '',
        'User-agent: Googlebot',
        'Allow: /',
        '',
        'User-agent: Googlebot-Image',
        'Allow: /',
        'Allow: /images/',
        '',
        `Sitemap: https://${url.hostname}/sitemap.xml`,
      ].join('\n');
      return new Response(body, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }

    if (url.pathname === '/sitemap.xml') {
      const customMap = parseCustomDomains(env);
      const customBySubsite: Record<string, string> = {};
      for (const [domain, sub] of Object.entries(customMap)) customBySubsite[sub] = domain;
      const nowIso = new Date().toISOString().split('T')[0];
      const baseImgHost = `https://${rootDomain}`;
      const edgeImages: Record<string, { path: string; title: string; caption: string }> = {
        forum: {
          path: '/images/portal_hero_tech.jpg',
          title: 'פורום הקהילות הישראלי — chatfxp.com',
          caption: 'דיונים חמים בתיכון, צבא, מוטוריקה, טכנולוגיה וקהילה בישראל',
        },
        marketplace: {
          path: '/images/market_apartment_tlv.jpg',
          title: 'לוח נדל"ן ויד שנייה — marketplace.chatfxp.com',
          caption: 'דירות, רכבים, מחשבים ודילים בקהילת chatfxp.com',
        },
        nightlife: {
          path: '/images/nightlife_tlv_club.jpg',
          title: 'חיי לילה ומועדונים — nightlife.chatfxp.com',
          caption: 'גלריות צילום מהפקות ומועדונים בישראל ובתאילנד',
        },
        partners: {
          path: '/images/partners_thailand_beach.jpg',
          title: 'שותפים לטיולים — partners.chatfxp.com',
          caption: 'מציאת שותפים לטיול הגדול בתאילנד, דרום אמריקה ואירופה',
        },
        proud: {
          path: '/images/proud_telaviv_pride.jpg',
          title: 'קהילת הגאווה — proud.chatfxp.com',
          caption: 'אירועי גאווה, מוזיקה וקהילת להט"ב בישראל',
        },
        meme: {
          path: '/images/meme_cat_coder.jpg',
          title: 'מימים והומור ישראלי — meme.chatfxp.com',
          caption: 'מימים בעברית על הייטק, גיימינג ויומיום בישראל',
        },
      };

      const renderEdgeImage = (subsiteKey: string) => {
        const img = edgeImages[subsiteKey] || edgeImages.forum;
        return `<image:image><image:loc>${escapeXml(`${baseImgHost}${img.path}`)}</image:loc><image:title>${escapeXml(img.title)}</image:title><image:caption>${escapeXml(img.caption)}</image:caption></image:image>`;
      };

      const urlEntries = [
        `  <url><loc>${escapeXml(`https://${rootDomain}/`)}</loc><lastmod>${nowIso}</lastmod><changefreq>hourly</changefreq><priority>1.0</priority>${Object.keys(edgeImages).map(renderEdgeImage).join('')}</url>`,
        ...DOMAIN_CATALOG.map((d) => {
          const loc = `https://${customBySubsite[d.subsite] || d.defaultDomain}/`;
          return `  <url><loc>${escapeXml(loc)}</loc><lastmod>${nowIso}</lastmod><changefreq>hourly</changefreq><priority>0.9</priority>${renderEdgeImage(d.subsite)}</url>`;
        }),
      ];

      const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
        ...urlEntries,
        '</urlset>',
      ].join('\n');
      return new Response(xml, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }

    // 5. Keyless YouTube Atom Feed & Resolver at Edge
    if (url.pathname === '/api/youtube/feed') {
      const channelId = (url.searchParams.get('channelId') || '').trim();
      if (!/^UC[a-zA-Z0-9_-]{22}$/.test(channelId)) {
        return Response.json({ ok: false, error: 'מזהה ערוץ YouTube לא תקין.' }, { status: 400 });
      }
      const ytRes = await fetch(
        `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
        { headers: { 'User-Agent': 'chatfxp-edge-feed/1.0' } },
      );
      if (!ytRes.ok) {
        return Response.json({ ok: false, error: `HTTP ${ytRes.status}` }, { status: 502 });
      }
      const xml = await ytRes.text();
      const channelTitle = extractXmlTag(xml, 'title') || 'ערוץ YouTube';
      const blocks = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
      const items = [];
      for (const block of blocks.slice(0, 8)) {
        const videoId = extractXmlTag(block, 'yt:videoId');
        const title = extractXmlTag(block, 'title');
        if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId) || !title) continue;
        items.push({
          videoId,
          title: title.slice(0, 160),
          channelId,
          channelTitle: (extractXmlTag(block, 'name') || channelTitle).slice(0, 80),
          publishedAt: extractXmlTag(block, 'published') || new Date().toISOString(),
          watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
          thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        });
      }
      return Response.json({ ok: true, channelId, channelTitle, items });
    }

    if (url.pathname === '/api/youtube/resolve') {
      const rawInput = (url.searchParams.get('input') || '').trim().slice(0, 240);
      if (!rawInput) return Response.json({ ok: false, error: 'הזן קישור או @handle.' }, { status: 400 });
      if (/^UC[a-zA-Z0-9_-]{22}$/.test(rawInput)) {
        return Response.json({ ok: true, channelId: rawInput, channelTitle: rawInput });
      }
      let targetUrl: URL;
      try {
        targetUrl = rawInput.startsWith('@')
          ? new URL(`https://www.youtube.com/${rawInput}`)
          : new URL(rawInput.startsWith('http') ? rawInput : `https://${rawInput}`);
      } catch {
        return Response.json({ ok: false, error: 'קישור YouTube לא תקין.' }, { status: 400 });
      }
      const allowed = new Set(['www.youtube.com', 'youtube.com', 'm.youtube.com', 'youtu.be']);
      if (targetUrl.protocol !== 'https:' || !allowed.has(targetUrl.hostname.toLowerCase())) {
        return Response.json({ ok: false, error: 'מותרים קישורי YouTube בלבד.' }, { status: 400 });
      }
      const ytRes = await fetch(targetUrl.toString(), {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; chatfxp-edge/1.0)' },
      });
      if (!ytRes.ok) return Response.json({ ok: false, error: 'הערוץ לא נמצא.' }, { status: 404 });
      const html = await ytRes.text();
      const idMatch =
        html.match(/<meta\s+itemprop="channelId"\s+content="(UC[a-zA-Z0-9_-]{22})"/i) ||
        html.match(/"externalId":"(UC[a-zA-Z0-9_-]{22})"/) ||
        html.match(/"channelId":"(UC[a-zA-Z0-9_-]{22})"/);
      if (!idMatch) return Response.json({ ok: false, error: 'לא זוהה מזהה ערוץ.' }, { status: 404 });
      const titleMatch = html.match(/<meta\s+property="og:title"\s+content="([^"]{1,120})"/i);
      const channelTitle = titleMatch ? stripXml(titleMatch[1]).replace(/\s*-\s*YouTube$/i, '').trim() : idMatch[1];
      return Response.json({ ok: true, channelId: idMatch[1], channelTitle });
    }

    // 6. Self-wired animated reaction SVG card
    if (url.pathname === '/api/gifs/card') {
      return renderGifCardSvg(url);
    }

    // 7. Direct Workers AI inference via env.AI.run (supports optional CLOUDFLARE_WORKER_SECRET bearer guard on /ai)
    if ((url.pathname === '/api/cloudflare/ai' || url.pathname === '/ai') && request.method === 'POST') {
      if (url.pathname === '/ai' && env.CLOUDFLARE_WORKER_SECRET) {
        const authHeader = request.headers.get('Authorization') || '';
        if (authHeader !== `Bearer ${env.CLOUDFLARE_WORKER_SECRET}`) {
          return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
        }
      }
      const startedAt = Date.now();
      const body = (await request.json().catch(() => ({}))) as {
        mode?: string;
        prompt?: string;
        subsite?: string;
      };
      const mode = body.mode === 'ping' ? 'ping' : 'gif-caption';
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 240) : '';

      if (!env.AI) {
        return Response.json({ ok: false, error: 'Missing [ai] binding in wrangler.jsonc' }, { status: 500 });
      }

      const systemPrompt =
        mode === 'ping'
          ? 'Reply in Hebrew in 6 words max confirming native Cloudflare Workers AI binding is online.'
          : 'אתה יוצר תגובות GIF שנונות בעברית לקהילת נוער, תיכון וצבא בישראל (chatfxp.com). החזר JSON בלבד: {"title":"עד 4 מילים","caption":"עד 6 מילים","emoji":"אימוג׳י אחד","theme":"fire|neon|army|pride|pink|ocean|gold|cyber"}';

      const aiRes = await env.AI.run(model, {
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt || 'תגובה מצחיקה לקהילה בעברית' },
        ],
        max_tokens: mode === 'ping' ? 40 : 120,
      });

      const rawResponse = aiRes?.response as unknown;
      const rawReply =
        rawResponse && typeof rawResponse === 'object'
          ? JSON.stringify(rawResponse)
          : String(rawResponse || '').trim();
      let title = prompt.slice(0, 26) || 'מחובר ישירות!';
      let caption = 'נוצר ב-Cloudflare Workers AI';
      let emoji = '⚡';
      let theme: GifTheme = 'cyber';

      const jsonMatch = rawReply.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[0]) as {
            title?: string;
            caption?: string;
            emoji?: string;
            theme?: string;
          };
          if (parsed.title) title = String(parsed.title).slice(0, 32);
          if (parsed.caption) caption = String(parsed.caption).slice(0, 48);
          if (parsed.emoji) emoji = String(parsed.emoji).slice(0, 8);
          if (parsed.theme && parsed.theme in GIF_THEMES) theme = parsed.theme as GifTheme;
        } catch {
          // keep clean defaults
        }
      }

      const cardUrl = buildCardUrl({ title, caption, emoji, theme, tag: 'CF AI ⚡' });
      return Response.json({
        ok: true,
        connected: true,
        provider: 'cloudflare-native-binding',
        model,
        latencyMs: Date.now() - startedAt,
        reply: `${title} · ${caption}`,
        gifCard: {
          id: `cf-native-${Date.now().toString(36)}`,
          title: `${title} — ${caption}`,
          previewUrl: cardUrl,
          gifUrl: cardUrl,
          source: 'cloudflare-ai',
        },
      });
    }

    // 8. Direct self-wired GIF search at Cloudflare Edge
    if (url.pathname === '/api/gifs' || url.pathname === '/gifs') {
      const q = (url.searchParams.get('q') || '').trim().slice(0, 80);
      const baseTitle = q || 'אששש!';
      const items = (
        [
          { caption: 'תגובה חיה מהענן', emoji: '🔥', theme: 'fire' as GifTheme, tag: 'EDGE GIF' },
          { caption: 'מת מצחוק עכשיו 😂', emoji: '🤣', theme: 'gold' as GifTheme, tag: 'LOL' },
          { caption: 'עד מתי?! 🪖', emoji: '🪖', theme: 'army' as GifTheme, tag: 'IDF' },
          { caption: 'וייב של רחבה 🪩', emoji: '🪩', theme: 'neon' as GifTheme, tag: 'VIBE' },
        ]
      ).map((v, idx) => {
        const cardUrl = buildCardUrl({ title: baseTitle, ...v });
        return {
          id: `cf-edge-${idx}`,
          title: `${baseTitle} — ${v.caption}`,
          previewUrl: cardUrl,
          gifUrl: cardUrl,
          source: 'cloudflare-worker',
        };
      });
      return Response.json({ provider: 'cloudflare-worker', live: true, query: q, items });
    }

    // 8B. Live AI-Worker Persona Feed Table + Cloudflare Cron Endpoint (Free-Tier Safe)
    if (url.pathname === '/api/feed/ai-workers' && request.method === 'GET') {
      ensureWorkerFeedSeeded();
      const subsiteFilter = (url.searchParams.get('subsite') || '').trim().toLowerCase();
      const limitParam = Math.min(40, Math.max(1, Number(url.searchParams.get('limit')) || 20));
      const items = (subsiteFilter
        ? WORKER_AI_FEED_BUFFER.filter((p) => p.subsite === subsiteFilter)
        : WORKER_AI_FEED_BUFFER
      ).slice(0, limitParam);
      return Response.json({
        ok: true,
        source: 'cloudflare-worker-cron',
        count: items.length,
        posts: items,
      });
    }

    if (url.pathname === '/api/cron/persona-feed' && request.method === 'POST') {
      if (env.CLOUDFLARE_WORKER_SECRET) {
        const authHeader = request.headers.get('Authorization') || '';
        if (authHeader !== `Bearer ${env.CLOUDFLARE_WORKER_SECRET}`) {
          return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
        }
      }
      const body = (await request.json().catch(() => ({}))) as {
        count?: number;
        subsite?: string;
        useAi?: boolean;
      };
      const count = Math.min(3, Math.max(1, Number(body.count) || 1));
      const created = await runPersonaFeedCronBatch(env, {
        count,
        preferredSubsite: typeof body.subsite === 'string' ? body.subsite : undefined,
        useAi: body.useAi !== false,
      });
      return Response.json({
        ok: true,
        written: created.length,
        totalInFeed: WORKER_AI_FEED_BUFFER.length,
        posts: created,
        freeTierBudget: { cronSchedule: '0 */2 * * *', maxPostsPerRun: 3, maxAiTokens: 150 },
      });
    }

    // 9. Optional reverse-proxy mode if PORTAL_ORIGIN is configured
    if (env.PORTAL_ORIGIN) {
      const origin = new URL(url.pathname + url.search, env.PORTAL_ORIGIN);
      if (url.pathname === '/' && !origin.searchParams.has('subsite')) {
        origin.searchParams.set('subsite', matched.subsite);
      }
      const headers = new Headers(request.headers);
      headers.set('X-ChatFXP-Subsite', matched.subsite);
      headers.set('X-ChatFXP-Domain', url.hostname);
      headers.set('X-Forwarded-Host', url.hostname);
      return fetch(origin.toString(), { method: request.method, headers });
    }

    // 10. Serve bundled Vite SPA with per-domain <title>, canonical URL, and X-ChatFXP-Subsite headers
    if (env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);
      const contentType = assetRes.headers.get('Content-Type') || '';
      if (contentType.includes('text/html')) {
        let html = await assetRes.text();
        const safeTitle = escapeXml(matched.titleHe);
        const safeDesc = escapeXml(matched.descriptionHe);
        const canonical = `https://${escapeXml(url.hostname)}${escapeXml(url.pathname)}`;
        html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
        html = html.replace(
          '</head>',
          `  <meta name="chatfxp-subsite" content="${escapeXml(matched.subsite)}" />\n` +
            `  <meta name="description" content="${safeDesc}" />\n` +
            `  <link rel="canonical" href="${canonical}" />\n` +
            '</head>',
        );
        const nextHeaders = new Headers(assetRes.headers);
        nextHeaders.set('X-ChatFXP-Subsite', matched.subsite);
        nextHeaders.set('X-ChatFXP-Domain', url.hostname);
        return new Response(html, { status: assetRes.status, headers: nextHeaders });
      }
      return assetRes;
    }

    return Response.json({
      ok: true,
      service: 'chatfxp-cloudflare-multi-domain-worker',
      domain: url.hostname,
      subsite: matched.subsite,
      hasAiBinding: Boolean(env.AI),
    });
  },

  async scheduled(
    controller: { scheduledTime?: number; cron?: string },
    env: WorkerEnv,
    ctx: { waitUntil: (promise: Promise<unknown>) => void },
  ): Promise<void> {
    ctx.waitUntil(
      runPersonaFeedCronBatch(env, {
        count: 2,
        useAi: true,
        scheduledTimeMs: controller.scheduledTime || Date.now(),
      }),
    );
  },
};

interface WorkerAiFeedPost {
  id: string;
  subsite: 'forum' | 'proud' | 'nightlife' | 'partners' | 'jobs' | 'stage' | 'ask' | 'tips' | 'meme' | 'sector51';
  category: string;
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  author_type: 'ai_worker';
  source: 'ai_worker_cron';
  city: string;
  tags: string[];
  price: number;
  imageUrl: string;
  isAnonymous: boolean;
  pollOptions: string[];
  likesCount: number;
  commentsCount: number;
  isPublic: true;
  createdAt: string;
}

const WORKER_PERSONA_TEMPLATES: ReadonlyArray<{
  authorId: string;
  authorName: string;
  subsite: WorkerAiFeedPost['subsite'];
  category: string;
  city: string;
  tags: string[];
  title: string;
  body: string;
}> = [
  {
    authorId: 'sim-u01',
    authorName: 'תמר גולן',
    subsite: 'proud',
    category: 'אירועי גאווה ומסיבות',
    city: 'תל אביב-יפו',
    tags: ['גאווה', 'תל אביב', 'מפגש קהילה'],
    title: 'ערב פתוח ומוזיקה חיה בגן מאיר — מי מצטרף/ת מהפורטל?',
    body: 'מתארגנת קבוצה חמה ונעימה של חברי chatfxp לשבת אחה״צ עם קפה קר, פלייליסט קייצי והיכרות רגועה בלי לחץ. כתבו בתגובות אם אתם בעניין!',
  },
  {
    authorId: 'sim-u02',
    authorName: 'עידו ברק',
    subsite: 'forum',
    category: 'טכנולוגיה וגיימינג',
    city: 'רמת גן',
    tags: ['NVDA ו-AI', 'גיימינג', 'הייטק'],
    title: 'בדיקת ביצועים אמיתית: האם שווה לשדרג כרטיס מסך עכשיו או לחכות?',
    body: 'הרצתי השוואה על מחירים בארץ מול הזמנה מחו״ל. למי שמשחק ב-1440p ומשתמש גם בכלי AI מקומיים — מה הסטאפ הכי משתלם שמצאתם השבוע?',
  },
  {
    authorId: 'sim-u03',
    authorName: 'נועה לוי',
    subsite: 'partners',
    category: 'תאילנד והמזרח',
    city: 'חיפה',
    tags: ['טיסות לתאילנד', 'נוודות דיגיטלית', 'קופנגן'],
    title: 'מחפשת שותפים ל-3 שבועות צ׳אנג מאי + קופנגן בחודש הבא',
    body: 'משלבת עבודה מרחוק בבקרים וטיולי חופים, אוכל רחוב וצלילות אחה״צ. מי שכבר שם או סוגר טיסה — דברו איתי!',
  },
  {
    authorId: 'sim-u04',
    authorName: 'אורי מזרחי',
    subsite: 'nightlife',
    category: 'ישראל · תל אביב והמרכז',
    city: 'תל אביב-יפו',
    tags: ['הופעות הקיץ', 'חיי לילה', 'אפרו-האוס'],
    title: 'המלצה על גג עם סט שקיעה ורחבה פתוחה בחמישי בערב',
    body: 'מצאנו מקום בלי תור מטורף ועם סאונד נקי בטירוף. מי שרוצה להצטרף לחבר׳ה מהקהילה ב-22:00 שישאיר הודעה.',
  },
  {
    authorId: 'sim-u05',
    authorName: 'שירה כהן',
    subsite: 'jobs',
    category: 'משרה · חיילים וצעירים 18-21',
    city: 'ירושלים',
    tags: ['עבודה', 'חיילים משוחררים', 'ירושלים'],
    title: '[מגייס] צוות תוכן ותמיכה דיגיטלית היברידי — שכר שקוף וגמיש',
    body: 'מתאים לסטודנטים ומשוחררים טריים, הכשרה מלאה על חשבון החברה, 3–4 משמרות בשבוע מהבית או מהמשרד במרכז העיר.',
  },
  {
    authorId: 'sim-u06',
    authorName: 'דניאל אשכנזי',
    subsite: 'sector51',
    category: 'רכב חשמלי EV וטעינה',
    city: 'הרצליה',
    tags: ['רכב חשמלי EV', 'חדשות אחרונות', 'אנרגיה'],
    title: 'מפת עמדות טעינה מהירות בדרך לאילת — עדכון שטח מהסופ״ש',
    body: 'ירדתי דרומה עם עצירה אחת בלבד של 18 דקות בערבה. הנה העמדות שהיו פנויות ועבדו בקצב מלא בלי תקלות.',
  },
  {
    authorId: 'sim-u07',
    authorName: 'מאיה פרץ',
    subsite: 'proud',
    category: 'ייעוץ ותמיכה אנונימית',
    city: 'חיפה',
    tags: ['גאווה', 'תמיכה', 'חיפה'],
    title: 'פינת פרגון שבועית: איזה רגע קטן עשה לכם טוב בלב השבוע?',
    body: 'מזמינה את כולם לשתף ניצחון קטן, שיחה טובה או שיר שהרים את המצב רוח. תמיד כיף לראות כמה תמיכה יש כאן בקהילה.',
  },
  {
    authorId: 'sim-u08',
    authorName: 'יונתן שגב',
    subsite: 'ask',
    category: 'שאלות ודילמות',
    city: 'באר שבע',
    tags: ['שאלה', 'סטודנטים', 'קריירה'],
    title: 'מעבר לדירה עם שותפים מול מגורים לבד בשנה ב׳ — מה הייתם בוחרים?',
    body: 'מתלבט בין לחסוך 1,600 ₪ בחודש עם שותפים נחמדים לבין שקט מוחלט לתקופת מבחנים. אשמח לניסיון אמיתי שלכם.',
  },
];

const WORKER_AI_FEED_BUFFER: WorkerAiFeedPost[] = [];

function hasValidHebrewText(value: string): boolean {
  return /[\u0590-\u05FF]{2,}/.test(value);
}

function ensureWorkerFeedSeeded(): void {
  if (WORKER_AI_FEED_BUFFER.length > 0) return;
  const now = Date.now();
  WORKER_PERSONA_TEMPLATES.forEach((tpl, idx) => {
    WORKER_AI_FEED_BUFFER.push({
      id: `cf-worker-seed-${idx + 1}`,
      subsite: tpl.subsite,
      category: tpl.category,
      title: tpl.title,
      body: tpl.body,
      authorId: tpl.authorId,
      authorName: tpl.authorName,
      authorAvatar: '',
      author_type: 'ai_worker',
      source: 'ai_worker_cron',
      city: tpl.city,
      tags: tpl.tags,
      price: 0,
      imageUrl: '',
      isAnonymous: false,
      pollOptions: [],
      likesCount: 9 + ((idx * 5) % 24),
      commentsCount: 2 + (idx % 6),
      isPublic: true,
      createdAt: new Date(now - (idx + 1) * 18 * 60_000).toISOString(),
    });
  });
}

async function runPersonaFeedCronBatch(
  env: WorkerEnv,
  opts: { count: number; preferredSubsite?: string; useAi: boolean; scheduledTimeMs?: number },
): Promise<WorkerAiFeedPost[]> {
  ensureWorkerFeedSeeded();
  const baseMs = opts.scheduledTimeMs || Date.now();
  const pool = opts.preferredSubsite
    ? WORKER_PERSONA_TEMPLATES.filter((t) => t.subsite === opts.preferredSubsite)
    : WORKER_PERSONA_TEMPLATES;
  const effectivePool = pool.length > 0 ? pool : WORKER_PERSONA_TEMPLATES;
  const created: WorkerAiFeedPost[] = [];

  for (let i = 0; i < opts.count; i++) {
    const slot = Math.floor(baseMs / 60_000 + i) % effectivePool.length;
    const tpl = effectivePool[slot];
    let title = tpl.title;
    let body = tpl.body;

    if (opts.useAi && env.AI) {
      try {
        const model = env.AI_MODEL || '@cf/meta/llama-3.1-8b-instruct';
        const aiRes = await env.AI.run(model, {
          messages: [
            {
              role: 'system',
              content:
                'כתוב פוסט קהילתי קצר וטבעי בעברית (RTL) לפורטל chatfxp.com. החזר JSON בלבד: {"title":"כותרת עד 12 מילים","body":"2 משפטים ידידותיים עם שאלה לקהילה"}',
            },
            {
              role: 'user',
              content: `מתחם: ${tpl.subsite}, קטגוריה: ${tpl.category}, עיר: ${tpl.city}, תגיות: ${tpl.tags.join(', ')}`,
            },
          ],
          max_tokens: 150,
        });
        const raw = typeof aiRes?.response === 'string' ? aiRes.response : '';
        const match = raw.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]) as { title?: string; body?: string };
          if (parsed.title && hasValidHebrewText(parsed.title) && parsed.title.trim().length <= 130) {
            title = parsed.title.trim();
          }
          if (parsed.body && hasValidHebrewText(parsed.body) && parsed.body.trim().length <= 600) {
            body = parsed.body.trim();
          }
        }
      } catch {
        // Free-tier resilient fallback to curated Hebrew template
      }
    }

    const post: WorkerAiFeedPost = {
      id: `cf-cron-${baseMs.toString(36)}-${i}`,
      subsite: tpl.subsite,
      category: tpl.category,
      title,
      body,
      authorId: tpl.authorId,
      authorName: tpl.authorName,
      authorAvatar: '',
      author_type: 'ai_worker',
      source: 'ai_worker_cron',
      city: tpl.city,
      tags: tpl.tags,
      price: 0,
      imageUrl: '',
      isAnonymous: false,
      pollOptions: [],
      likesCount: 3 + (i % 5),
      commentsCount: 0,
      isPublic: true,
      createdAt: new Date(baseMs - i * 1000).toISOString(),
    };

    WORKER_AI_FEED_BUFFER.unshift(post);
    if (WORKER_AI_FEED_BUFFER.length > 50) {
      WORKER_AI_FEED_BUFFER.length = 50;
    }
    created.push(post);
  }

  // Optional forwarding to portal origin feed table if PORTAL_ORIGIN is configured
  if (env.PORTAL_ORIGIN && created.length > 0) {
    try {
      const ingestUrl = new URL('/api/feed/ai-workers/ingest', env.PORTAL_ORIGIN);
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (env.CLOUDFLARE_WORKER_SECRET) {
        headers.Authorization = `Bearer ${env.CLOUDFLARE_WORKER_SECRET}`;
      }
      await fetch(ingestUrl.toString(), {
        method: 'POST',
        headers,
        body: JSON.stringify({ posts: created }),
      });
    } catch {
      // Keep worker buffer authoritative if origin is sleeping
    }
  }

  return created;
}

