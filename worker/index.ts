/**
 * Multi-Domain Cloudflare Edge Router for chatfxp.com (4-Worker Architecture)
 *
 * Service Bindings (zero public-hop latency):
 *  - API_SERVICE     -> chatfxp-api     (Auth, D1 social CRUD, Zero Trust Admin AI)
 *  - SEO_SERVICE     -> chatfxp-seo     (robots.txt, sitemaps, rss.xml, llms*.txt, ai.txt)
 *  - INGEST_SERVICE  -> chatfxp-ingest  (RSS/markets crons, broker, horoscope, link-preview, catalogs)
 *  - CONTENT_SERVICE -> chatfxp-content (Persona-feed cron, Hebrew AI helpers)
 */

import { EMBEDDED_INDEX_HTML } from './embeddedHtml';

interface CfHtmlElement {
  setInnerContent(content: string, options?: { html?: boolean }): void;
  setAttribute(name: string, value: string): void;
  append(content: string, options?: { html?: boolean }): void;
}
interface CfHtmlRewriter {
  on(selector: string, handlers: { element: (el: CfHtmlElement) => void }): CfHtmlRewriter;
  transform(response: Response): Response;
}
declare const HTMLRewriter: new () => CfHtmlRewriter;
type EdgeCacheStorage = CacheStorage & { default: Cache };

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

interface ServiceBinding {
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

interface KvNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

export interface WorkerEnv {
  AI: CloudflareAiBinding;
  FEED_CACHE?: KvNamespaceLike;
  YOUTUBE_API_KEY?: string;
  ASSETS?: StaticAssetsBinding;
  API_SERVICE?: ServiceBinding;
  SEO_SERVICE?: ServiceBinding;
  INGEST_SERVICE?: ServiceBinding;
  CONTENT_SERVICE?: ServiceBinding;
  CORE_OS_SERVICE?: ServiceBinding;
  AI_MODEL?: string;
  ROOT_DOMAIN?: string;
  CUSTOM_DOMAINS_JSON?: string;
  PORTAL_ORIGIN?: string;
  CLOUDFLARE_WORKER_SECRET?: string;
  ASSET_ORIGIN_BASE?: string;
  ASSET_FALLBACK_BASE?: string;
}

type GifTheme = 'fire' | 'neon' | 'army' | 'pride' | 'pink' | 'ocean' | 'gold' | 'cyber';

interface DomainMeta {
  subsite: string;
  defaultDomain: string;
  titleHe: string;
  descriptionHe: string;
  imagePath: string;
}

const DOMAIN_CATALOG: readonly DomainMeta[] = [
  { subsite: 'portal', defaultDomain: 'chatfxp.com', titleHe: 'chatfxp.com — פורטל קהילות חברתי מונע AI בעברית | פורומים, שאלות ותשובות, במה יוצרת וצ׳אט חי', descriptionHe: 'chatfxp.com הוא פורטל חברתי ישראלי בעברית מונע AI, בהשראת תרבות הקהילות הקלאסית של fxp.co.il, stage.co.il, askp.co.il, stips.co.il ו-fresh.co.il — פורומים פעילים, שאלות ותשובות, במה יוצרת, קהילות מקומיות וצ׳אט חי בזמן אמת.', imagePath: '/images/portal_hero_tech.jpg' },
  { subsite: 'forum', defaultDomain: 'forum.chatfxp.com', titleHe: 'פורומים, דיונים וקהילות — forum.chatfxp.com', descriptionHe: 'תיכון ובגרויות, צבא ומלש"בים, ויכוחים, מוטוריקה, טכנולוגיה ודיבורים ב-chatfxp.com', imagePath: '/images/portal_hero_tech.jpg' },
  { subsite: 'jobs', defaultDomain: 'jobs.chatfxp.com', titleHe: 'דרושים, עבודה לנוער, חיילים ו-Wanted — jobs.chatfxp.com', descriptionHe: 'לוח דרושים קהילתי לנוער 14-18, חיילים 18-21, הייטק ומודעות Wanted אישיות', imagePath: '/images/portal_hero_tech.jpg' },
  { subsite: 'partners', defaultDomain: 'partners.chatfxp.com', titleHe: 'שותפים לטיולים בארץ ובחו"ל — partners.chatfxp.com', descriptionHe: 'מציאת שותפים לתאילנד, דרום אמריקה, אירופה, אילת וטיולים בארץ', imagePath: '/images/partners_thailand_beach.jpg' },
  { subsite: 'nightlife', defaultDomain: 'nightlife.chatfxp.com', titleHe: 'חיי לילה וגלריות מועדונים — nightlife.chatfxp.com', descriptionHe: 'גלריות צלמים ממועדונים ומסיבות בישראל ובתאילנד', imagePath: '/images/nightlife_tlv_club.jpg' },
  { subsite: 'proud', defaultDomain: 'proud.chatfxp.com', titleHe: 'גאווה · קהילת הלהט"ב ונוער גאה — proud.chatfxp.com', descriptionHe: 'מרחב בטוח, צבעוני ותומך לקהילת הלהט"ב בישראל', imagePath: '/images/proud_telaviv_pride.jpg' },
  { subsite: 'girls', defaultDomain: 'girls.chatfxp.com', titleHe: 'בנות בלבד · קהילה סגורה לנשים ונערות — girls.chatfxp.com', descriptionHe: 'מרחב פרטי ומאומת לנשים ונערות בלבד', imagePath: '/images/portal_hero_tech.jpg' },
  { subsite: 'marketplace', defaultDomain: 'marketplace.chatfxp.com', titleHe: 'לוח יד שנייה ודילים לפי GPS — marketplace.chatfxp.com', descriptionHe: 'נדל"ן, רכב, אלקטרוניקה ומוצרי יד שנייה בקרבתך', imagePath: '/images/market_apartment_tlv.jpg' },
  { subsite: 'dating', defaultDomain: 'dating.chatfxp.com', titleHe: 'היכרויות וחברים קרובים — dating.chatfxp.com', descriptionHe: 'התאמה לפי קרבת GPS, תחומי עניין וצ׳אט ישיר בזמן אמת', imagePath: '/images/portal_hero_tech.jpg' },
  { subsite: 'shlish', defaultDomain: 'shlish.chatfxp.com', titleHe: 'שליש · היכרויות למגזר הדתי והמסורתי — shlish.chatfxp.com', descriptionHe: 'היכרויות רציניות למגזר הדתי-לאומי, התורני והמסורתי', imagePath: '/images/portal_hero_tech.jpg' },
  { subsite: 'babylee', defaultDomain: 'babylee.chatfxp.com', titleHe: 'בייבילי · הורות משותפת ושותפות למשפחה — babylee.chatfxp.com', descriptionHe: 'מציאת שותפים ושותפות להורות משותפת בישראל', imagePath: '/images/portal_hero_tech.jpg' },
  { subsite: 'tips', defaultDomain: 'tips.chatfxp.com', titleHe: 'טיפים ופרחים — tips.chatfxp.com', descriptionHe: 'שאלות קצרות, עצות חכמות ודירוג תורמים עם פרחי קהילה', imagePath: '/images/portal_hero_tech.jpg' },
  { subsite: 'ask', defaultDomain: 'ask.chatfxp.com', titleHe: 'שאל את הקהילה · ייעוץ אנונימי וסקרים — ask.chatfxp.com', descriptionHe: 'דילמות אמיתיות, התייעצות אנונימית וסקרי הצבעה קהילתיים', imagePath: '/images/portal_hero_tech.jpg' },
  { subsite: 'news', defaultDomain: 'news.chatfxp.com', titleHe: 'חדשות RSS, פרשת השבוע וכלי אבטחה — news.chatfxp.com', descriptionHe: 'צהובונים, מוזיקה, כלכלה, טק, פרשת השבוע וסורק אבטחה', imagePath: '/images/portal_hero_tech.jpg' },
  { subsite: 'meme', defaultDomain: 'meme.chatfxp.com', titleHe: 'מימים והומור בעברית — meme.chatfxp.com', descriptionHe: 'הפיד הכי מצחיק ברשת עם הצבעות ויוצר מימים', imagePath: '/images/meme_cat_coder.jpg' },
  { subsite: 'stage', defaultDomain: 'stage.chatfxp.com', titleHe: 'במה · שירה, ספרות, מילים לשירים ובמה אישית — stage.chatfxp.com', descriptionHe: 'במה ליצירות מקוריות, משוב עמיתים, המלצות מהלב ועמוד יוצר אישי עם פסקול', imagePath: '/images/portal_hero_tech.jpg' },
  { subsite: 'schoolsux', defaultDomain: 'schoolsux.chatfxp.com', titleHe: 'סקולסאקס · סיכומים לבגרות, יומני קריאה ועבודות תלמידים — schoolsux.chatfxp.com', descriptionHe: 'מאגר סיכומים לבגרויות, יומני קריאה, כרטיסיות שינון ושיתוף עבודות עצמיות של תלמידים', imagePath: '/images/portal_hero_tech.jpg' },
  { subsite: 'hevre', defaultDomain: 'hevre.chatfxp.com', titleHe: 'חבר׳ה · חברים מהתיכון, מהאוניברסיטה וממחזורי הצבא — hevre.chatfxp.com', descriptionHe: 'מצאו ושמרו חברים מהתיכון, מהמכללה, מהאוניברסיטה ומיחידת השירות לפי מחזור וכיתה', imagePath: '/images/portal_hero_tech.jpg' },
  { subsite: 'mekusharim', defaultDomain: 'mekusharim.chatfxp.com', titleHe: 'מקושרים · קהל מעריצים, יח״צ, דילים לאוכל ומוצרים — mekusharim.chatfxp.com', descriptionHe: 'פלטפורמת קידום למקדמים, מסעדות, מותגים ועמודי מעריצים בהשראת mekusharim.co.il', imagePath: '/images/portal_hero_tech.jpg' },
  { subsite: 'sector51', defaultDomain: 'sector51.chatfxp.com', titleHe: 'סקטור 51 · חומרה, KSP & Ivory, מחשבי AI לוקאליים ושוק מחירי GPU — sector51.chatfxp.com', descriptionHe: 'המלצות מפרטים למחשבי AI לוקאליים, אוזניות, סאונד, כרטיסי מסך והשוואת מוצרים חדשים ב-KSP ו-Ivory', imagePath: '/images/portal_hero_tech.jpg' },
];

const SEO_PATHS = new Set([
  '/robots.txt',
  '/sitemap.xml',
  '/sitemap-forums.xml',
  '/sitemap-articles.xml',
  '/sitemap-media.xml',
  '/rss.xml',
  '/llms.txt',
  '/.well-known/llms.txt',
  '/llms-full.txt',
  '/ai.txt',
]);

function isSeoPublicRoute(path: string): boolean {
  return (
    SEO_PATHS.has(path) ||
    path === '/topics' ||
    path === '/topics/' ||
    path.startsWith('/topic/') ||
    path.startsWith('/category/')
  );
}

const GIF_THEMES: Record<GifTheme, { c1: string; c2: string; c3: string; accent: string; badge: string }> = {
  fire: { c1: '#F97316', c2: '#EF4444', c3: '#F59E0B', accent: '#FEF08A', badge: 'HOT' },
  neon: { c1: '#7C3AED', c2: '#DB2777', c3: '#2563EB', accent: '#F5D0FE', badge: 'VIBE' },
  army: { c1: '#14532D', c2: '#15803D', c3: '#4D7C0F', accent: '#BBF7D0', badge: 'IDF' },
  pride: { c1: '#E40303', c2: '#FF8C00', c3: '#732982', accent: '#FEF9C3', badge: 'PRIDE' },
  pink: { c1: '#EC4899', c2: '#F43F5E', c3: '#D946EF', accent: '#FCE7F3', badge: 'SLAY' },
  ocean: { c1: '#0284C7', c2: '#0D9488', c3: '#2563EB', accent: '#CCFBF1', badge: 'CHILL' },
  gold: { c1: '#D97706', c2: '#CA8A04', c3: '#EA580C', accent: '#FEF3C7', badge: 'LOL' },
  cyber: { c1: '#0F172A', c2: '#1D4ED8', c3: '#06B6D4', accent: '#A5F3FC', badge: 'CF AI' },
};

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function stripXml(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function extractXmlTag(block: string, tagName: string): string {
  const match = block.match(new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i'));
  return match ? stripXml(match[1]) : '';
}

export type TrendingMediaCategory = 'comedy' | 'podcast' | 'finance';

export interface TrendingMediaItem {
  id: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  publishedAt: string;
  category: TrendingMediaCategory;
  url: string;
}

interface TrendingMediaSnapshot {
  ok: true;
  updatedAt: string;
  source: 'youtube_api_v3' | 'youtube_rss' | 'kv_cache' | 'static_fallback';
  items: TrendingMediaItem[];
}

const TRENDING_MEDIA_KV_KEY = 'snapshot:trending_media:v1';
const TRENDING_MEDIA_TTL_SEC = 21_600; // 6 hours

const TRENDING_YOUTUBE_CHANNELS: ReadonlyArray<{
  channelId: string;
  handle: string;
  channelTitleHe: string;
  category: TrendingMediaCategory;
  hebrewOnly?: boolean;
}> = [
  // Comedy & Standup
  { channelId: 'UCVbCUgpl_9DA0iUsS_rkIbQ', handle: '@Comedy_Bar', channelTitleHe: 'קומדי בר T.V', category: 'comedy' },
  { channelId: 'UCkUoCQS3XwTAXy-9s7InvdQ', handle: '@StandupFactoryIL', channelTitleHe: 'סטנדאפ פקטורי', category: 'comedy' },
  { channelId: 'UC30s-r--GBhiHGokot0tG0Q', handle: '@KevesLive', channelTitleHe: 'הכבש לייב', category: 'comedy' },
  { channelId: 'UCk7dj7zWjej9rb1ys_lar2g', handle: '@AssafItzhaki', channelTitleHe: 'בגג של יצחקי · אסף יצחקי', category: 'comedy' },
  { channelId: 'UC1ZFNoIIiaRob5DowjgLqjA', handle: '@RoastBattleIL', channelTitleHe: 'מלחמת אחים · סטנדאפ', category: 'comedy' },
  { channelId: 'UCehJyui5EEB-CEgpWMx9YGQ', handle: '@IsraelStandUp', channelTitleHe: 'סטנדאפ ישראלי · Israel Stand Up', category: 'comedy' },
  { channelId: 'UC-9wDB8k1WRfMKnHk3XW4Qw', handle: '@YohaySponder', channelTitleHe: 'יוחאי ספונדר', category: 'comedy', hebrewOnly: false },
  // Non-political Hebrew Podcasts
  { channelId: 'UCZnbi_mQMKwH6YpWTPu7rCQ', handle: '@Geekonomy', channelTitleHe: 'גיקונומי · פודקאסט', category: 'podcast' },
  { channelId: 'UCOcY4XChwkRarNb8sXCFmIA', handle: '@OsimHistoria', channelTitleHe: 'עושים היסטוריה · פודקאסט', category: 'podcast' },
  // Finance & Money (Non-political)
  { channelId: 'UCcR7W8VR-l4xZdX3dco1SDg', handle: '@YedaShaveKessef', channelTitleHe: 'ידע שווה כסף · השקעות', category: 'finance' },
  { channelId: 'UCcP1ZcMoqfFevuNZvxEURpg', handle: '@HatovHaraVehatshua', channelTitleHe: 'הטוב, הרע והתשואה', category: 'finance' },
  { channelId: 'UCSxjNbPriyBh9RNl_QNSAtw', handle: '@MichaStocks', channelTitleHe: 'מיכה סטוקס · שוק ההון', category: 'finance' },
];

const POLITICAL_FILTER_RE =
  /(נתניהו|ביבי|לפיד|גנץ|בן גביר|סמוטריץ|כנסת|קואליצי|אופוזיצי|בחירות|קפלן|מפלגת|בג"ץ|בג״ץ)/i;

const STATIC_TRENDING_MEDIA_FALLBACK: readonly TrendingMediaItem[] = [
  {
    id: '311E6lnMNKA',
    title: 'שחר חסון וליאור דובדבני — קטעי סטנדאפ ואלתורים מהבמה בקומדי בר',
    channelTitle: 'קומדי בר T.V',
    thumbnail: 'https://i.ytimg.com/vi/311E6lnMNKA/hqdefault.jpg',
    publishedAt: '2026-12-26T18:00:00Z',
    category: 'comedy',
    url: 'https://www.youtube.com/watch?v=311E6lnMNKA',
  },
  {
    id: 'H4cJjM_Wq_U',
    title: 'כשאתה מנסה להסביר להורים מה אתה עושה בהייטק — סטנדאפ ישראלי קורע',
    channelTitle: 'קומדי בר T.V',
    thumbnail: 'https://i.ytimg.com/vi/H4cJjM_Wq_U/hqdefault.jpg',
    publishedAt: '2026-12-25T20:00:00Z',
    category: 'comedy',
    url: 'https://www.youtube.com/watch?v=H4cJjM_Wq_U',
  },
  {
    id: 'CZZpzX1Cw6U',
    title: 'שחר חסון — אלתורים עם הקהל בשורה הראשונה ורגעים שאי אפשר לעצור מצחוק',
    channelTitle: 'סטנדאפ פקטורי',
    thumbnail: 'https://i.ytimg.com/vi/CZZpzX1Cw6U/hqdefault.jpg',
    publishedAt: '2026-12-24T19:30:00Z',
    category: 'comedy',
    url: 'https://www.youtube.com/watch?v=CZZpzX1Cw6U',
  },
  {
    id: '1eEQTw3f81U',
    title: 'זוגיות, וואטסאפ משפחתי ומה שקורה בטיסות של ישראלים — ספיישל סטנדאפ',
    channelTitle: 'הכבש לייב',
    thumbnail: 'https://i.ytimg.com/vi/1eEQTw3f81U/hqdefault.jpg',
    publishedAt: '2026-12-23T21:00:00Z',
    category: 'comedy',
    url: 'https://www.youtube.com/watch?v=1eEQTw3f81U',
  },
  {
    id: 'AvCASVlbHzs',
    title: 'שיחות עומק, תרבות, טכנולוגיה והסיפורים הכי מפתיעים של השבוע בפודקאסט',
    channelTitle: 'גיקונומי · פודקאסט',
    thumbnail: 'https://i.ytimg.com/vi/AvCASVlbHzs/hqdefault.jpg',
    publishedAt: '2026-12-26T10:00:00Z',
    category: 'podcast',
    url: 'https://www.youtube.com/watch?v=AvCASVlbHzs',
  },
  {
    id: 'cNAwpVva6gU',
    title: 'איך לבנות תיק השקעות חכם לטווח ארוך ולהימנע מטעויות מס שקטות',
    channelTitle: 'ידע שווה כסף · השקעות',
    thumbnail: 'https://i.ytimg.com/vi/cNAwpVva6gU/hqdefault.jpg',
    publishedAt: '2026-12-25T14:00:00Z',
    category: 'finance',
    url: 'https://www.youtube.com/watch?v=cNAwpVva6gU',
  },
];

async function fetchChannelViaYouTubeApiV3(
  ch: (typeof TRENDING_YOUTUBE_CHANNELS)[number],
  apiKey: string,
): Promise<TrendingMediaItem[]> {
  try {
    const uploadsPlaylistId = `UU${ch.channelId.slice(2)}`;
    const apiUrl =
      `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet` +
      `&playlistId=${encodeURIComponent(uploadsPlaylistId)}&maxResults=3&key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(apiUrl, { signal: AbortSignal.timeout(3500) });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      items?: Array<{
        snippet?: {
          title?: string;
          channelTitle?: string;
          publishedAt?: string;
          resourceId?: { videoId?: string };
          thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
        };
      }>;
    };
    const out: TrendingMediaItem[] = [];
    for (const entry of data.items || []) {
      const sn = entry.snippet;
      const vid = (sn?.resourceId?.videoId || '').trim();
      if (!/^[a-zA-Z0-9_-]{11}$/.test(vid)) continue;
      const cleanTitle = stripXml(sn?.title || '').slice(0, 160);
      if (cleanTitle.length < 4 || cleanTitle === 'Private video' || cleanTitle === 'Deleted video') continue;
      if (POLITICAL_FILTER_RE.test(cleanTitle)) continue;
      if (ch.hebrewOnly !== false && !/[\u0590-\u05FF]/.test(cleanTitle)) continue;
      out.push({
        id: vid,
        title: cleanTitle,
        channelTitle: stripXml(sn?.channelTitle || ch.channelTitleHe).slice(0, 80) || ch.channelTitleHe,
        thumbnail:
          sn?.thumbnails?.high?.url ||
          sn?.thumbnails?.medium?.url ||
          `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
        publishedAt: sn?.publishedAt || new Date().toISOString(),
        category: ch.category,
        url: `https://www.youtube.com/watch?v=${vid}`,
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchChannelViaYouTubeRss(
  ch: (typeof TRENDING_YOUTUBE_CHANNELS)[number],
): Promise<TrendingMediaItem[]> {
  try {
    const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(ch.channelId)}`;
    const res = await fetch(feedUrl, {
      headers: {
        'User-Agent': 'chatfxp-trending-media/1.0 (+https://chatfxp.com)',
        Accept: 'application/atom+xml, application/xml, text/xml',
      },
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return [];
    const xml = (await res.text()).slice(0, 180_000);
    const entries = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
    const out: TrendingMediaItem[] = [];
    for (const block of entries.slice(0, 3)) {
      const vid = extractXmlTag(block, 'yt:videoId');
      if (!/^[a-zA-Z0-9_-]{11}$/.test(vid)) continue;
      const cleanTitle = extractXmlTag(block, 'title').slice(0, 160);
      if (cleanTitle.length < 4 || POLITICAL_FILTER_RE.test(cleanTitle)) continue;
      if (ch.hebrewOnly !== false && !/[\u0590-\u05FF]/.test(cleanTitle)) continue;
      const author = extractXmlTag(block, 'name').slice(0, 80) || ch.channelTitleHe;
      const publishedAt = extractXmlTag(block, 'published') || new Date().toISOString();
      const mediaThumb = block.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i)?.[1];
      out.push({
        id: vid,
        title: cleanTitle,
        channelTitle: ch.channelTitleHe || author,
        thumbnail: mediaThumb || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
        publishedAt,
        category: ch.category,
        url: `https://www.youtube.com/watch?v=${vid}`,
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function handleTrendingMediaRequest(
  url: URL,
  env: WorkerEnv,
  ctx?: { waitUntil(promise: Promise<unknown>): void },
): Promise<Response> {
  const categoryFilter = (url.searchParams.get('category') || 'all').trim().toLowerCase();
  const responseHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=21600',
  };

  const filterByCategory = (items: readonly TrendingMediaItem[]) =>
    categoryFilter === 'comedy' || categoryFilter === 'podcast' || categoryFilter === 'finance'
      ? items.filter((item) => item.category === categoryFilter)
      : [...items];

  // 1. Check KV 6-hour snapshot first (zero external API / RSS fan-out on warm KV)
  if (env.FEED_CACHE) {
    try {
      const cachedRaw = await env.FEED_CACHE.get(TRENDING_MEDIA_KV_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as Partial<TrendingMediaSnapshot>;
        if (Array.isArray(parsed.items) && parsed.items.length > 0) {
          const ageMs = parsed.updatedAt ? Date.now() - new Date(parsed.updatedAt).getTime() : 0;
          if (!Number.isFinite(ageMs) || ageMs < TRENDING_MEDIA_TTL_SEC * 1000) {
            return new Response(
              JSON.stringify({
                ok: true,
                updatedAt: parsed.updatedAt || new Date().toISOString(),
                source: 'kv_cache',
                items: filterByCategory(parsed.items),
              }),
              { status: 200, headers: responseHeaders },
            );
          }
        }
      }
    } catch {
      // Proceed to live fetch
    }
  }

  // 2. Fetch fresh videos via YouTube Data API v3 (playlistItems = 1 unit/channel) if YOUTUBE_API_KEY is set,
  //    falling back per-channel to zero-quota public YouTube Atom RSS feeds
  const apiKey = (env.YOUTUBE_API_KEY || '').trim();
  let usedApiV3 = false;
  const perChannelLists = await Promise.all(
    TRENDING_YOUTUBE_CHANNELS.map(async (ch) => {
      if (apiKey) {
        const apiItems = await fetchChannelViaYouTubeApiV3(ch, apiKey);
        if (apiItems.length > 0) {
          usedApiV3 = true;
          return apiItems;
        }
      }
      return fetchChannelViaYouTubeRss(ch);
    }),
  );

  const seenIds = new Set<string>();
  const merged: TrendingMediaItem[] = [];
  for (const list of perChannelLists) {
    for (const item of list) {
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        merged.push(item);
      }
    }
  }

  // Sort newest first while ensuring balanced representation if fallback needed
  merged.sort((a, b) => (new Date(b.publishedAt).getTime() || 0) - (new Date(a.publishedAt).getTime() || 0));

  if (merged.length < 4) {
    for (const fb of STATIC_TRENDING_MEDIA_FALLBACK) {
      if (!seenIds.has(fb.id)) {
        seenIds.add(fb.id);
        merged.push(fb);
      }
    }
  }

  const finalItems = merged.slice(0, 24);
  const snapshot: TrendingMediaSnapshot = {
    ok: true,
    updatedAt: new Date().toISOString(),
    source: usedApiV3 ? 'youtube_api_v3' : merged.length > STATIC_TRENDING_MEDIA_FALLBACK.length ? 'youtube_rss' : 'static_fallback',
    items: finalItems,
  };

  if (env.FEED_CACHE && finalItems.length > 0) {
    const kvPut = env.FEED_CACHE.put(TRENDING_MEDIA_KV_KEY, JSON.stringify(snapshot), {
      expirationTtl: TRENDING_MEDIA_TTL_SEC,
    }).catch(() => undefined);
    if (ctx) ctx.waitUntil(kvPut);
    else await kvPut;
  }

  return new Response(
    JSON.stringify({
      ...snapshot,
      items: filterByCategory(finalItems),
    }),
    { status: 200, headers: responseHeaders },
  );
}

function resolveDomainMeta(hostname: string): DomainMeta {
  const host = hostname.trim().toLowerCase().replace(/^www\./, '');
  if (host === 'chatfxp.com' || host === 'localhost' || host.endsWith('.workers.dev')) return DOMAIN_CATALOG[0];
  return DOMAIN_CATALOG.find((d) => d.defaultDomain === host)
    || DOMAIN_CATALOG.find((d) => d.subsite === host.split('.')[0])
    || DOMAIN_CATALOG[0];
}

function isApiServiceRoute(path: string): boolean {
  return (
    path === '/api/health' ||
    path === '/api/feeds' ||
    path === '/api/markets' ||
    path === '/api/location/context' ||
    path === '/api/cloudflare/ai' ||
    path === '/api/bootstrap' ||
    path === '/api/users/me' ||
    path === '/api/profile' ||
    path === '/api/search' ||
    path === '/api/friendships' ||
    path === '/api/messages' ||
    path === '/api/events' ||
    path === '/api/dating/public' ||
    path === '/api/nightlife/tonight' ||
    path === '/api/digest/weekly' ||
    path === '/api/digest/unsubscribe' ||
    path === '/api/invites' ||
    path.startsWith('/api/invites/') ||
    path.startsWith('/api/growth/') ||
    path.startsWith('/api/auth/') ||
    path === '/api/posts' ||
    path.startsWith('/api/posts/') ||
    path.startsWith('/api/admin/')
  );
}

function isIngestServiceRoute(path: string): boolean {
  return (
    path === '/api/media/reels' ||
    path === '/api/media/megamixes' ||
    path === '/api/media/stream' ||
    path === '/api/daily-pulse' ||
    path === '/api/micro-drops' ||
    /^\/go\/[^/]+\/?$/.test(path) ||
    path === '/api/rss' ||
    path.startsWith('/api/rss/') ||
    path === '/api/israel-pulse' ||
    path === '/api/markets/trending' ||
    path === '/api/stocks/quotes' ||
    path === '/api/horoscope' ||
    path === '/api/geek-live' ||
    path === '/api/barmitzvah-calc' ||
    path === '/api/parasha' ||
    path === '/api/pasuk/daily' ||
    path === '/api/tarot/daily' ||
    path === '/api/link-preview' ||
    path === '/api/youtube/safe-resolve' ||
    path.startsWith('/api/broker/') ||
    (path.startsWith('/api/nightlife/') && path !== '/api/nightlife/tonight') ||
    path.startsWith('/api/schoolsux/') ||
    path.startsWith('/api/audio/') ||
    path.startsWith('/api/ingest/')
  );
}

function isContentServiceRoute(path: string): boolean {
  return (
    path.startsWith('/api/feed/ai-workers') ||
    path === '/api/cron/persona-feed' ||
    path === '/api/cron/meme-remix' ||
    path.startsWith('/api/ai/')
  );
}

function isCoreOsRoute(path: string): boolean {
  return (
    /^\/go\/[^/]+\/[^/]+\/?$/.test(path) ||
    path.startsWith('/api/core/') ||
    path.startsWith('/api/site/') ||
    path.startsWith('/api/tools/') ||
    path.startsWith('/api/data/') ||
    (path.startsWith('/api/media/') && path !== '/api/media/reels' && path !== '/api/media/megamixes' && path !== '/api/media/stream') ||
    (path.startsWith('/api/digest/') && path !== '/api/digest/weekly' && path !== '/api/digest/unsubscribe') ||
    path === '/api/living-profile' ||
    path === '/api/social-state' ||
    path.startsWith('/api/social-state/') ||
    path === '/api/groups' ||
    path.startsWith('/api/groups/') ||
    path.startsWith('/api/affiliates/') ||
    path.startsWith('/api/workflows/') ||
    path === '/api/ai/digest' ||
    path === '/api/ai/compose' ||
    path === '/api/ai/reply'
  );
}

function buildCardUrl(params: { title: string; caption: string; emoji: string; theme: GifTheme; tag?: string }): string {
  const qs = new URLSearchParams({ t: params.title.slice(0, 32), c: params.caption.slice(0, 48), e: params.emoji.slice(0, 8), th: params.theme });
  if (params.tag) qs.set('tag', params.tag.slice(0, 16));
  return `/api/gifs/card?${qs.toString()}`;
}

function renderGifCardSvg(url: URL): Response {
  const title = (url.searchParams.get('t') || 'chatfxp GIF').trim().slice(0, 32);
  const caption = (url.searchParams.get('c') || 'תגובה חיה מהקהילה').trim().slice(0, 48);
  const emoji = (url.searchParams.get('e') || '🔥').trim().slice(0, 8);
  const rawTheme = (url.searchParams.get('th') || 'cyber').trim();
  const palette = GIF_THEMES[rawTheme in GIF_THEMES ? (rawTheme as GifTheme) : 'cyber'];
  const tag = (url.searchParams.get('tag') || palette.badge).trim().slice(0, 16);
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" width="320" height="180" role="img">',
    `<defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${palette.c1}"/><stop offset="52%" stop-color="${palette.c2}"/><stop offset="100%" stop-color="${palette.c3}"/></linearGradient></defs>`,
    '<rect width="320" height="180" rx="18" fill="url(#bg)"/>',
    '<rect x="14" y="14" width="84" height="24" rx="8" fill="#000" fill-opacity="0.32"/>',
    `<text x="56" y="30" text-anchor="middle" fill="${palette.accent}" font-family="system-ui, sans-serif" font-size="11" font-weight="700">${escapeXml(tag)}</text>`,
    `<text x="258" y="106" text-anchor="middle" font-size="56">${escapeXml(emoji)}</text>`,
    `<text x="202" y="88" text-anchor="end" direction="rtl" fill="#FFF" font-family="system-ui, Heebo, sans-serif" font-size="24" font-weight="800">${escapeXml(title)}</text>`,
    `<text x="202" y="118" text-anchor="end" direction="rtl" fill="${palette.accent}" font-family="system-ui, Heebo, sans-serif" font-size="14" font-weight="600">${escapeXml(caption)}</text>`,
    '</svg>',
  ].join('');
  return new Response(svg, {
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; sandbox", 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=86400' },
  });
}

function mapCityToIsraelCity(rawCity?: string): string {
  const c = (rawCity || '').toLowerCase();
  if (c.includes('jerusalem')) return 'ירושלים';
  if (c.includes('haifa')) return 'חיפה';
  if (c.includes('beer')) return 'באר שבע';
  if (c.includes('eilat')) return 'אילת';
  if (c.includes('rishon')) return 'ראשון לציון';
  if (c.includes('petah')) return 'פתח תקווה';
  if (c.includes('ashdod')) return 'אשדוד';
  if (c.includes('netanya')) return 'נתניה';
  if (c.includes('herzliya')) return 'הרצליה';
  return 'תל אביב-יפו';
}

function mimeTypeForPath(pathname: string): string {
  if (pathname.endsWith('.js') || pathname.endsWith('.mjs')) return 'application/javascript; charset=utf-8';
  if (pathname.endsWith('.css')) return 'text/css; charset=utf-8';
  if (pathname.endsWith('.svg')) return 'image/svg+xml';
  if (pathname.endsWith('.png')) return 'image/png';
  if (pathname.endsWith('.jpg') || pathname.endsWith('.jpeg')) return 'image/jpeg';
  if (pathname.endsWith('.webp')) return 'image/webp';
  if (pathname.endsWith('.ico')) return 'image/x-icon';
  if (pathname.endsWith('.webmanifest')) return 'application/manifest+json; charset=utf-8';
  if (pathname.endsWith('.json')) return 'application/json; charset=utf-8';
  if (pathname.endsWith('.html')) return 'text/html; charset=utf-8';
  return 'application/octet-stream';
}

const NOINDEX_SUBSITES = new Set(['dating', 'shlish', 'babylee', 'girls', 'schoolsux']);

function isNoindexRequest(url: URL, meta: DomainMeta): boolean {
  const path = url.pathname.toLowerCase();
  const subParam = (url.searchParams.get('subsite') || '').trim().toLowerCase();
  if (NOINDEX_SUBSITES.has(meta.subsite) || NOINDEX_SUBSITES.has(subParam)) return true;
  if (url.searchParams.has('q')) return true;
  return (
    path.startsWith('/admin') ||
    path.startsWith('/governance') ||
    path.startsWith('/my-data') ||
    path.startsWith('/settings') ||
    path.startsWith('/inbox') ||
    path.startsWith('/profile') ||
    path.startsWith('/dating') ||
    path.startsWith('/shlish') ||
    path.startsWith('/babylee') ||
    path.startsWith('/girls') ||
    path.startsWith('/schoolsux') ||
    path === '/_portal-archive-index' ||
    path.startsWith('/_portal-archive-index/') ||
    path === '/internal-crawler-trap' ||
    path.startsWith('/internal-crawler-trap/')
  );
}

function applyHtmlRewriter(response: Response, url: URL, rootDomain: string, meta: DomainMeta): Response {
  const canonical = `https://${url.hostname}${url.pathname === '/' ? '/' : url.pathname}`;
  const ogImage = `https://${rootDomain}${meta.imagePath}`;
  const noindex = isNoindexRequest(url, meta);
  const robotsValue = noindex
    ? 'noindex, nofollow, noarchive'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  const breadcrumbJson = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'chatfxp.com', item: `https://${rootDomain}/` },
      ...(meta.subsite !== 'portal' ? [{ '@type': 'ListItem', position: 2, name: meta.titleHe, item: canonical }] : []),
    ],
  });

  let sawRobotsMeta = false;
  const transformed = new HTMLRewriter()
    .on('title', { element(el) { el.setInnerContent(meta.titleHe); } })
    .on('meta[name="description"]', { element(el) { el.setAttribute('content', meta.descriptionHe); } })
    .on('meta[name="robots"]', {
      element(el) {
        sawRobotsMeta = true;
        el.setAttribute('content', robotsValue);
      },
    })
    .on('meta[name="googlebot"]', {
      element(el) {
        el.setAttribute('content', robotsValue);
      },
    })
    .on('link[rel="canonical"]', { element(el) { el.setAttribute('href', canonical); } })
    .on('meta[property="og:title"]', { element(el) { el.setAttribute('content', meta.titleHe); } })
    .on('meta[property="og:description"]', { element(el) { el.setAttribute('content', meta.descriptionHe); } })
    .on('meta[property="og:url"]', { element(el) { el.setAttribute('content', canonical); } })
    .on('meta[property="og:image"]', { element(el) { el.setAttribute('content', ogImage); } })
    .on('meta[name="twitter:title"]', { element(el) { el.setAttribute('content', meta.titleHe); } })
    .on('meta[name="twitter:description"]', { element(el) { el.setAttribute('content', meta.descriptionHe); } })
    .on('meta[name="twitter:image"]', { element(el) { el.setAttribute('content', ogImage); } })
    .on('head', {
      element(el) {
        if (!sawRobotsMeta && noindex) {
          el.append(`<meta name="robots" content="${robotsValue}" /><meta name="googlebot" content="${robotsValue}" />`, { html: true });
        }
        el.append(`<meta name="chatfxp-subsite" content="${escapeXml(meta.subsite)}" />`, { html: true });
        if (!noindex) {
          el.append(`<script type="application/ld+json">${breadcrumbJson}</script>`, { html: true });
        }
      },
    })
    .on('body', {
      element(el) {
        if (!noindex) {
          const noscriptHtml =
            `<noscript><main dir="rtl" lang="he" style="max-width:760px;margin:2rem auto;padding:1.25rem;font-family:system-ui,Heebo,sans-serif;line-height:1.6">` +
            `<h1>${escapeXml(meta.titleHe)}</h1>` +
            `<p>${escapeXml(meta.descriptionHe)}</p>` +
            `<nav aria-label="ניווט ראשי ב-chatfxp">` +
            `<a href="https://${rootDomain}/topics">אינדקס דיונים</a> · ` +
            `<a href="https://${rootDomain}/forum">פורומים וקהילות</a> · ` +
            `<a href="https://${rootDomain}/news">חדשות וכלכלה</a> · ` +
            `<a href="https://${rootDomain}/nightlife">חיי לילה והופעות</a> · ` +
            `<a href="https://${rootDomain}/travel">טיולים ושותפים</a> · ` +
            `<a href="https://${rootDomain}/shabbat">פרשת השבוע וזמני שבת</a> · ` +
            `<a href="https://${rootDomain}/sitemap.xml">מפת אתר</a>` +
            `</nav></main></noscript>`;
          el.append(noscriptHtml, { html: true });
        }
      },
    })
    .transform(response);

  const headers = new Headers(transformed.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('X-ChatFXP-Subsite', meta.subsite);
  headers.set('X-ChatFXP-Domain', url.hostname);
  if (noindex) {
    headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  }
  return new Response(transformed.body, { status: transformed.status, headers });
}

interface EdgeCachePolicy {
  maxAge: number;
  swr: number;
}

function isPrivateOrAuthRoute(path: string, request: Request): boolean {
  if (
    path.startsWith('/__/auth/') ||
    path.startsWith('/__/firebase/') ||
    path === '/api/users/me' ||
    path.startsWith('/api/auth/') ||
    path.startsWith('/api/admin/') ||
    path === '/api/friendships' ||
    path === '/api/messages' ||
    path === '/api/profile' ||
    path === '/api/bootstrap' ||
    path === '/api/growth/stats' ||
    path.startsWith('/api/seo/gsc/') ||
    path.startsWith('/api/seo/auto/') ||
    path === '/api/living-profile' ||
    path === '/api/social-state' ||
    path.startsWith('/api/social-state/')
  ) {
    return true;
  }
  return Boolean(request.headers.get('Authorization'));
}

function getPublicEdgeCachePolicy(path: string, method: string, request: Request): EdgeCachePolicy | null {
  if (method !== 'GET') return null;
  if (isPrivateOrAuthRoute(path, request)) return null;
  if (isSeoPublicRoute(path)) return { maxAge: 300, swr: 900 };
  if (
    path === '/api/posts' ||
    /^\/api\/posts\/[^/]+\/comments$/.test(path) ||
    path === '/api/events' ||
    path === '/api/dating/public' ||
    path === '/api/digest/latest' ||
    path === '/api/digest/weekly' ||
    path === '/api/search' ||
    path === '/api/posts/stats' ||
    /^\/api\/posts\/[^/]+\/stats$/.test(path)
  ) {
    return { maxAge: 60, swr: 300 };
  }
  if (path === '/api/trending-media') return { maxAge: 3600, swr: 21600 };
  if (path === '/api/media/megamixes') return { maxAge: 1800, swr: 7200 };
  if (path === '/api/media/reels') return { maxAge: 300, swr: 1800 };
  if (path === '/api/nightlife/tonight') return { maxAge: 300, swr: 1800 };
  if (path === '/api/location/context') return { maxAge: 300, swr: 900 };
  if (path === '/api/daily-pulse' || path === '/api/micro-drops') return { maxAge: 300, swr: 3600 };
  if (path === '/api/link-preview') return { maxAge: 1800, swr: 3600 };
  if (path === '/api/feed/ai-workers') return { maxAge: 180, swr: 600 };
  if (
    path === '/api/feeds' ||
    path === '/api/israel-pulse' ||
    path === '/api/markets' ||
    path === '/api/markets/trending' ||
    path === '/api/stocks/quotes' ||
    path === '/api/rss' ||
    path.startsWith('/api/rss/') ||
    path === '/api/horoscope' ||
    path === '/api/cloudflare/domains'
  ) {
    return { maxAge: 300, swr: 600 };
  }
  return null;
}

function buildStaticHebrewApiFallback(path: string): Response | null {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=60, s-maxage=60, stale-while-revalidate=300',
    'X-Fallback': 'static-hebrew-seed',
  };
  if (path === '/api/posts') {
    return new Response(
      JSON.stringify({
        ok: true,
        fallback: true,
        isSeed: true,
        posts: [
          {
            id: 'seed-edge-tlv-1',
            vertical: 'forum',
            subsite: 'forum',
            category: 'ישראלים בעולם',
            city: 'תל אביב-יפו',
            title: 'ישראלים בעולם: תל אביב, לוס אנג׳לס, ניו יורק, לונדון, ברלין ותאילנד',
            body: 'קהילת chatfxp פתוחה לישראלים בכל העולם — דיור, אוכל ישראלי, הייטק, טיול אחרי צבא וחמשוש.',
            author_name: 'קהילת chatfxp',
            isSeed: true,
            created_at: new Date().toISOString(),
          },
          {
            id: 'seed-edge-la-2',
            vertical: 'forum',
            subsite: 'forum',
            category: 'דיור ושותפים',
            city: 'לוס אנג׳לס',
            title: 'דיור, שותפים ואוכל ישראלי בלוס אנג׳לס — שרשור המלצות',
            body: 'מתלבטים בין הוואלי לווסטווד? שתפו טיפים על שכונות, חומוס טוב וחברים חדשים ב-LA.',
            author_name: 'אורי גלעד',
            isSeed: true,
            created_at: new Date().toISOString(),
          },
        ],
      }),
      { status: 200, headers },
    );
  }
  if (/^\/api\/posts\/[^/]+\/comments$/.test(path)) {
    return new Response(JSON.stringify({ ok: true, fallback: true, isSeed: true, comments: [] }), {
      status: 200,
      headers,
    });
  }
  if (path === '/api/events') {
    return new Response(
      JSON.stringify({
        ok: true,
        fallback: true,
        isSeed: true,
        events: [
          {
            id: 'seed-event-global-1',
            title: 'מפגש ישראלים גלובלי לסופ״ש (תל אביב / LA / NYC / לונדון / ברלין)',
            city: 'תל אביב-יפו',
            event_date: new Date().toISOString().slice(0, 10),
            category: 'קהילה',
            isSeed: true,
          },
        ],
      }),
      { status: 200, headers },
    );
  }
  if (path === '/api/dating/public') {
    return new Response(
      JSON.stringify({
        ok: true,
        fallback: true,
        isSeed: true,
        profiles: [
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
        ],
      }),
      { status: 200, headers },
    );
  }
  if (path === '/api/digest/latest' || path === '/api/digest/weekly') {
    return new Response(
      JSON.stringify({
        ok: true,
        fallback: true,
        isSeed: true,
        titleHe: 'תקציר הקהילה היומי של ישראלים בעולם',
        items: [],
      }),
      { status: 200, headers },
    );
  }
  return null;
}

function withPrivateNoStore(res: Response): Response {
  const headers = new Headers(res.headers);
  headers.set('Cache-Control', 'private, no-store');
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

function buildNormalizedCacheRequest(url: URL, cf?: CfProperties): Request {
  const sorted = new URLSearchParams();
  const keys = Array.from(url.searchParams.keys()).sort();
  for (const k of keys) {
    for (const v of url.searchParams.getAll(k)) sorted.append(k, v);
  }
  if (url.pathname === '/api/nightlife/tonight' && !url.searchParams.has('city') && !url.searchParams.has('lat')) {
    const geo = `${(cf?.country || 'IL').toUpperCase()}:${(cf?.city || 'default').toLowerCase()}`;
    sorted.set('__cf_geo', geo);
  }
  if (url.pathname === '/api/location/context') {
    const hasCityAndCoords = Boolean(cf?.city && cf?.latitude && cf?.longitude);
    const geo = hasCityAndCoords
      ? `${(cf?.country || 'IL').toUpperCase()}:${String(cf?.city).toLowerCase()}:${Number(cf?.latitude).toFixed(1)},${Number(cf?.longitude).toFixed(1)}`
      : `${(cf?.country || 'IL').toUpperCase()}:country`;
    sorted.set('__cf_geo', geo);
  }
  const qs = sorted.toString();
  const normalizedUrl = `${url.origin}${url.pathname}${qs ? `?${qs}` : ''}`;
  return new Request(normalizedUrl, { method: 'GET' });
}

interface CfExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

export default {
  async fetch(request: CfRequest, env: WorkerEnv, ctx?: CfExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const rootDomain = env.ROOT_DOMAIN || 'chatfxp.com';
    const meta = resolveDomainMeta(url.hostname);
    const cf = request.cf || {};
    const isPrivate = isPrivateOrAuthRoute(path, request);

    // 0. Edge Cache (caches.default) in front of all public read endpoints to protect Worker/KV/D1 budgets
    const cachePolicy = getPublicEdgeCachePolicy(path, request.method, request);
    const edgeCache = (caches as EdgeCacheStorage).default;
    const cacheKey = cachePolicy ? buildNormalizedCacheRequest(url, cf) : null;
    if (cachePolicy && cacheKey) {
      const hit = await edgeCache.match(cacheKey);
      if (hit) {
        const hitHeaders = new Headers(hit.headers);
        hitHeaders.set('X-Edge-Cache', 'HIT');
        return new Response(hit.body, { status: hit.status, headers: hitHeaders });
      }
    }

    const finalizePublicResponse = (res: Response): Response => {
      if (isPrivate) return withPrivateNoStore(res);
      if (!cachePolicy || !cacheKey || res.status !== 200) return res;
      const headers = new Headers(res.headers);
      if (!headers.has('Cache-Control') || headers.get('Cache-Control')?.includes('no-store')) {
        headers.set(
          'Cache-Control',
          `public, max-age=${cachePolicy.maxAge}, s-maxage=${cachePolicy.maxAge}, stale-while-revalidate=${cachePolicy.swr}`,
        );
      }
      headers.set('X-Edge-Cache', 'MISS');
      const wrapped = new Response(res.body, { status: res.status, headers });
      const putPromise = edgeCache.put(cacheKey, wrapped.clone()).catch(() => undefined);
      if (ctx) ctx.waitUntil(putPromise);
      return wrapped;
    };

    // 0. Firebase Auth reverse-proxy (/__/auth/* and /__/firebase/* -> rosy-bonbon-bvc14.firebaseapp.com)
    // Strictly private, no-store so OAuth handlers/tokens are never cached across users at the edge.
    if (path.startsWith('/__/auth/') || path.startsWith('/__/firebase/')) {
      const upstreamUrl = new URL(
        `${url.pathname}${url.search}`,
        'https://rosy-bonbon-bvc14.firebaseapp.com',
      );
      const forwardHeaders = new Headers(request.headers);
      forwardHeaders.delete('host');
      forwardHeaders.set('X-Forwarded-Host', url.host);
      forwardHeaders.set('X-Forwarded-Proto', 'https');

      const init: RequestInit = {
        method: request.method,
        headers: forwardHeaders,
        redirect: 'manual',
      };
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        init.body = request.body;
      }

      const upstreamRes = await fetch(upstreamUrl.toString(), init);
      const resHeaders = new Headers(upstreamRes.headers);
      resHeaders.set('Cache-Control', 'private, no-store');
      return new Response(upstreamRes.body, {
        status: upstreamRes.status,
        statusText: upstreamRes.statusText,
        headers: resHeaders,
      });
    }

    // 0b. Consolidate www.chatfxp.com -> chatfxp.com (301) for SEO canonicalization
    // Keep /__/auth/*, /__/firebase/* (handled above) and /api/* working on www without redirecting POSTs/CORS.
    if (
      url.hostname.toLowerCase() === `www.${rootDomain.toLowerCase()}` &&
      !path.startsWith('/api/') &&
      (request.method === 'GET' || request.method === 'HEAD')
    ) {
      const canonicalUrl = new URL(url.toString());
      canonicalUrl.hostname = rootDomain;
      return Response.redirect(canonicalUrl.toString(), 301);
    }

    // 1. Authenticated GSC & Autonomous SEO Loop admin routes -> direct chatfxp-seo Service Binding (never edge-cached)
    if ((path.startsWith('/api/seo/gsc/') || path.startsWith('/api/seo/auto/')) && env.SEO_SERVICE) {
      return withPrivateNoStore(await env.SEO_SERVICE.fetch(request));
    }

    // 1a. SEO, Public HTML Previews (/topics, /topic/*, /category/*) & AI Directory files -> dedicated chatfxp-seo Service Binding
    if (isSeoPublicRoute(path) && env.SEO_SERVICE) {
      const seoUrl = new URL(url.toString());
      if (SEO_PATHS.has(path) && !seoUrl.searchParams.has('host')) {
        seoUrl.searchParams.set('host', url.hostname);
      }
      return finalizePublicResponse(await env.SEO_SERVICE.fetch(new Request(seoUrl.toString(), request)));
    }

    // 1b. Service-Binding dispatch to chatfxp-core-os (Durable Object UserWorldActor, Workflows, Tools, Data, /go/*)
    if (isCoreOsRoute(path) && env.CORE_OS_SERVICE) {
      try {
        const res = await env.CORE_OS_SERVICE.fetch(request);
        if (res.status >= 500 && request.method === 'GET') {
          const fallback = buildStaticHebrewApiFallback(path);
          if (fallback) return finalizePublicResponse(fallback);
        }
        return isPrivate ? withPrivateNoStore(res) : finalizePublicResponse(res);
      } catch {
        const fallback = request.method === 'GET' ? buildStaticHebrewApiFallback(path) : null;
        if (fallback) return finalizePublicResponse(fallback);
        return Response.json({ ok: false, error: 'שירות זמנית לא זמין.' }, { status: 503 });
      }
    }

    // 2. Service-Binding dispatch to chatfxp-api (Auth, D1 CRUD, Admin Zero Trust AI, Geo Nightlife & Location Context)
    if (isApiServiceRoute(path) && env.API_SERVICE) {
      try {
        let upstreamRes: Response;
        if (path === '/api/nightlife/tonight' || path === '/api/location/context') {
          const h = new Headers(request.headers);
          if (cf.city) h.set('X-CF-City', String(cf.city));
          if (cf.country) h.set('X-CF-Country', String(cf.country));
          if (cf.latitude) h.set('X-CF-Lat', String(cf.latitude));
          if (cf.longitude) h.set('X-CF-Lng', String(cf.longitude));
          if (cf.timezone) h.set('X-CF-Timezone', String(cf.timezone));
          upstreamRes = await env.API_SERVICE.fetch(new Request(request, { headers: h }));
        } else {
          upstreamRes = await env.API_SERVICE.fetch(request);
        }
        if (upstreamRes.status >= 500 && request.method === 'GET') {
          const fallback = buildStaticHebrewApiFallback(path);
          if (fallback) return finalizePublicResponse(fallback);
        }
        return isPrivate ? withPrivateNoStore(upstreamRes) : finalizePublicResponse(upstreamRes);
      } catch {
        const fallback = request.method === 'GET' ? buildStaticHebrewApiFallback(path) : null;
        if (fallback) return finalizePublicResponse(fallback);
        return Response.json({ ok: false, error: 'השרת עמוס זמנית, נסה שוב בעוד רגע.' }, { status: 503 });
      }
    }

    // 3. Service-Binding dispatch to chatfxp-ingest (RSS, Markets, Broker, Horoscope, Catalogs)
    if (isIngestServiceRoute(path) && env.INGEST_SERVICE) {
      return finalizePublicResponse(await env.INGEST_SERVICE.fetch(request));
    }

    // 4. Service-Binding dispatch to chatfxp-content (Persona-feed cron, Hebrew AI helpers, /api/ai/persona-reply)
    if (isContentServiceRoute(path) && env.CONTENT_SERVICE) {
      return finalizePublicResponse(await env.CONTENT_SERVICE.fetch(request));
    }

    // 5. Direct edge utility endpoints
    if (path === '/api/cloudflare/status') {
      return Response.json({
        connected: Boolean(env.AI),
        mode: '5-worker-core-os-bindings',
        model: env.AI_MODEL || '@cf/meta/llama-3.1-8b-instruct-fp8-fast',
        workerHost: url.hostname,
        matchedSubsite: meta.subsite,
        edgeColo: cf.colo || null,
        edgeCountry: cf.country || null,
        services: {
          api: Boolean(env.API_SERVICE),
          seo: Boolean(env.SEO_SERVICE),
          ingest: Boolean(env.INGEST_SERVICE),
          content: Boolean(env.CONTENT_SERVICE),
          coreOs: Boolean(env.CORE_OS_SERVICE),
        },
        r2Enabled: false,
      }, { headers: { 'Cache-Control': 'no-store' } });
    }

    if (path === '/api/cloudflare/domains') {
      return Response.json({
        ok: true,
        isCloudflareEdge: true,
        currentHost: url.hostname,
        matchedSubsite: meta.subsite,
        rootDomain,
        edgeColo: cf.colo || null,
        edgeCountry: cf.country || null,
        domains: DOMAIN_CATALOG.map((item) => ({
          subsite: item.subsite,
          domain: item.defaultDomain,
          defaultDomain: item.defaultDomain,
          titleHe: item.titleHe,
          active: item.subsite === meta.subsite,
        })),
      }, { headers: { 'Cache-Control': 'public, max-age=300' } });
    }

    if (path === '/api/network/me') {
      const country = (cf.country || 'IL').toUpperCase();
      const isIsrael = country === 'IL';
      const resolvedCity = isIsrael ? mapCityToIsraelCity(cf.city) : (cf.city || cf.region || country);
      return Response.json({
        ip: request.headers.get('CF-Connecting-IP') || 'Edge',
        city: resolvedCity,
        country,
        countryName: isIsrael ? 'ישראל' : country,
        lat: cf.latitude ? Number(cf.latitude) : null,
        lng: cf.longitude ? Number(cf.longitude) : null,
        isIsrael,
        isRoaming: !isIsrael,
        timezone: cf.timezone || (isIsrael ? 'Asia/Jerusalem' : 'UTC'),
        geoSource: 'cloudflare-edge',
        isp: cf.asOrganization || 'Cloudflare Edge Network',
        colo: cf.colo || 'TLV',
      });
    }

    if (path === '/api/geo/reverse') {
      const lat = Number(url.searchParams.get('lat'));
      const lng = Number(url.searchParams.get('lng'));
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        return Response.json({ ok: false, error: 'קואורדינטות GPS לא תקינות.' }, { status: 400 });
      }
      const inIsrael = lat >= 29.45 && lat <= 33.38 && lng >= 34.18 && lng <= 35.92;
      return Response.json({
        ok: true,
        city: inIsrael ? 'ישראל (GPS)' : `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`,
        country: inIsrael ? 'IL' : 'INTL',
        countryName: inIsrael ? 'ישראל' : 'בחו״ל',
        lat,
        lng,
        isIsrael: inIsrael,
        isRoaming: !inIsrael,
        source: 'gps',
      });
    }

    if (path === '/api/trending-media' && request.method === 'GET') {
      return finalizePublicResponse(await handleTrendingMediaRequest(url, env, ctx));
    }

    if (path === '/api/youtube/feed') {
      const channelId = (url.searchParams.get('channelId') || '').trim();
      if (!/^UC[a-zA-Z0-9_-]{22}$/.test(channelId)) {
        return Response.json({ ok: false, error: 'מזהה ערוץ YouTube לא תקין.' }, { status: 400 });
      }
      const ytRes = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`, { signal: AbortSignal.timeout(4000) });
      if (!ytRes.ok) return Response.json({ ok: false, error: `HTTP ${ytRes.status}` }, { status: 502 });
      const xml = await ytRes.text();
      const blocks = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
      const items = blocks.slice(0, 8).map((b) => ({
        videoId: extractXmlTag(b, 'yt:videoId'),
        title: extractXmlTag(b, 'title').slice(0, 160),
        channelId,
        publishedAt: extractXmlTag(b, 'published') || new Date().toISOString(),
      })).filter((x) => /^[a-zA-Z0-9_-]{11}$/.test(x.videoId));
      return Response.json({ ok: true, channelId, items }, { headers: { 'Cache-Control': 'public, max-age=600' } });
    }

    if (path === '/api/youtube/resolve') {
      const raw = (url.searchParams.get('input') || '').trim().slice(0, 240);
      if (/^UC[a-zA-Z0-9_-]{22}$/.test(raw)) return Response.json({ ok: true, channelId: raw, channelTitle: raw });
      return Response.json({ ok: false, error: 'הזן מזהה ערוץ UC תקין.' }, { status: 400 });
    }

    if (path === '/api/gifs/card') return renderGifCardSvg(url);

    if (path === '/api/gifs' || path === '/gifs') {
      const q = (url.searchParams.get('q') || 'אששש!').trim().slice(0, 80);
      const items = [
        { caption: 'תגובה חיה מהענן', emoji: '🔥', theme: 'fire' as GifTheme, tag: 'EDGE' },
        { caption: 'מת מצחוק עכשיו 😂', emoji: '🤣', theme: 'gold' as GifTheme, tag: 'LOL' },
        { caption: 'וייב של רחבה 🪩', emoji: '🪩', theme: 'neon' as GifTheme, tag: 'VIBE' },
      ].map((v, i) => {
        const u = buildCardUrl({ title: q, ...v });
        return { id: `cf-edge-${i}`, title: `${q} — ${v.caption}`, previewUrl: u, gifUrl: u, source: 'cloudflare-worker' };
      });
      return Response.json({ ok: true, provider: 'cloudflare-worker', items });
    }

    if ((path === '/api/cloudflare/ai' || path === '/ai') && request.method === 'POST') {
      const secret = env.CLOUDFLARE_WORKER_SECRET || '';
      if (!secret || request.headers.get('Authorization') !== `Bearer ${secret}`) {
        return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
      }
      if (!env.AI) return Response.json({ ok: false, error: 'Missing AI binding' }, { status: 500 });
      const started = Date.now();
      const body = (await request.json().catch(() => ({}))) as { prompt?: string; mode?: string };
      const model = env.AI_MODEL || '@cf/meta/llama-3.1-8b-instruct-fp8-fast';
      const prompt = String(body.prompt || 'תגובה מצחיקה לקהילה בעברית').slice(0, 240);
      const aiRes = await env.AI.run(model, { messages: [{ role: 'user', content: prompt }], max_tokens: body.mode === 'ping' ? 40 : 120 });
      const reply = String(aiRes?.response || '').trim() || 'מחובר ישירות ל-Workers AI';
      const u = buildCardUrl({ title: prompt.slice(0, 24), caption: reply.slice(0, 42), emoji: '⚡', theme: 'cyber', tag: 'CF AI' });
      return Response.json({ ok: true, connected: true, model, latencyMs: Date.now() - started, reply, gifCard: { id: `cf-ai-${Date.now()}`, title: reply, previewUrl: u, gifUrl: u, source: 'cloudflare-ai' } });
    }

    // 6. Graceful structured JSON fallbacks (R2 not enabled / Push optional / Security / Moderation)
    if (path === '/api/upload') {
      return Response.json({
        ok: false,
        fallback: true,
        r2Enabled: false,
        error: 'Cloudflare R2 is not enabled on this account; use local preview upload fallback.',
      }, { status: 501 });
    }

    if (path === '/api/security/scan' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as { url?: string };
      const target = String(body.url || '').trim();
      const safe = /^https:\/\//i.test(target) && !/localhost|127\.0\.0\.1/i.test(target);
      return Response.json({ ok: true, url: target, verdict: safe ? 'clean' : 'caution', source: 'edge-heuristic', vtEnabled: false });
    }

    if (path === '/api/moderation/enforcements') {
      return Response.json({ ok: true, enforcements: [] });
    }
    if (path === '/api/moderation/reports' || path.startsWith('/api/moderation/reports/')) {
      return Response.json({ ok: true, reports: [], fallback: true });
    }

    if (path.startsWith('/api/push/')) {
      return Response.json({ ok: true, pushEnabled: false, inAppDefault: true, fallback: true });
    }

    // NEVER return SPA HTML for any unmatched /api/* route
    if (path.startsWith('/api/')) {
      return Response.json({ ok: false, error: `API endpoint not found: ${path}` }, { status: 404 });
    }

    // 7. Serve static assets via env.ASSETS or pinned CDN origin, injecting per-subsite SEO via HTMLRewriter
    if (env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);
      if ((assetRes.headers.get('Content-Type') || '').includes('text/html')) {
        return applyHtmlRewriter(assetRes, url, rootDomain, meta);
      }
      return assetRes;
    }

    // Serve /index.html directly from EMBEDDED_INDEX_HTML with no-cache so Workbox & SPA never mismatch
    if (path === '/index.html') {
      const htmlRes = new Response(EMBEDDED_INDEX_HTML, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache, must-revalidate' },
      });
      return applyHtmlRewriter(htmlRes, url, rootDomain, meta);
    }

    // Static asset proxy mode when deployed via inline Worker upload without env.ASSETS
    if (env.ASSET_ORIGIN_BASE && path !== '/' && /\.[a-z0-9]{2,8}$/i.test(path)) {
      const originBase = env.ASSET_ORIGIN_BASE.replace(/\/+$/, '');
      const buildTag = originBase.split('/').pop() || 'v1';
      const primary = `${originBase}${path}`;
      const fallback = env.ASSET_FALLBACK_BASE ? `${env.ASSET_FALLBACK_BASE.replace(/\/+$/, '')}${path}` : '';
      const isNoCachePwaFile =
        path === '/sw.js' ||
        path === '/registerSW.js' ||
        path === '/push-sw.js' ||
        path === '/manifest.webmanifest';
      const isHashedAsset = path.startsWith('/assets/') || /^\/workbox-[a-z0-9_-]+\.js$/i.test(path);
      const cacheKey = new Request(`${url.origin}${path}?__av=${encodeURIComponent(buildTag)}`, { method: 'GET' });
      const edgeCache = (caches as EdgeCacheStorage).default;
      const cached = await edgeCache.match(cacheKey);
      if (cached) {
        if (!isNoCachePwaFile) return cached;
        const h = new Headers(cached.headers);
        h.set('Cache-Control', 'no-cache, no-store, must-revalidate');
        return new Response(cached.body, { status: cached.status, headers: h });
      }
      let res = await fetch(primary).catch(() => null);
      if ((!res || !res.ok) && fallback) res = await fetch(fallback).catch(() => null);
      if (res && res.ok) {
        const mime = mimeTypeForPath(path);
        const headers = new Headers(res.headers);
        headers.set('Content-Type', mime);
        headers.set(
          'Cache-Control',
          isHashedAsset ? 'public, max-age=31536000, immutable' : isNoCachePwaFile ? 'public, max-age=300' : 'public, max-age=3600',
        );
        const cacheable = new Response(res.body, { status: 200, headers });
        const putPromise = edgeCache.put(cacheKey, cacheable.clone()).catch(() => undefined);
        if (ctx) ctx.waitUntil(putPromise);
        else await putPromise;
        if (isNoCachePwaFile) {
          const clientHeaders = new Headers(headers);
          clientHeaders.set('Cache-Control', 'no-cache, no-store, must-revalidate');
          return new Response(cacheable.body, { status: 200, headers: clientHeaders });
        }
        return cacheable;
      }
      // NEVER return SPA HTML (200 text/html) for missing static assets (.js, .css, images, etc.)
      return new Response('Asset not found', {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }

    // SPA HTML fallback with HTMLRewriter SEO injection (always revalidate so fresh chunk hashes load)
    const isHoneypotPath =
      path === '/_portal-archive-index' ||
      path.startsWith('/_portal-archive-index/') ||
      path === '/internal-crawler-trap' ||
      path.startsWith('/internal-crawler-trap/');
    const spaHeaders: Record<string, string> = {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache, must-revalidate',
    };
    if (isHoneypotPath) {
      spaHeaders['X-Robots-Tag'] = 'noindex, nofollow';
    }
    const htmlRes = new Response(EMBEDDED_INDEX_HTML, {
      status: 200,
      headers: spaHeaders,
    });
    return applyHtmlRewriter(htmlRes, url, rootDomain, meta);
  },
};
