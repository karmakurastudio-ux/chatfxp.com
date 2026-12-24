interface IngestEnv extends Env {
  CLOUDFLARE_WORKER_SECRET?: string;
}

interface FeedItem {
  id: string;
  title: string;
  link: string;
  source: string;
  category: string;
  publishedAt: string;
  summary: string;
}

interface CoalescedRssSnapshot {
  version: 1;
  updatedAt: string;
  sha256: string;
  il: FeedItem[];
  global: FeedItem[];
}

interface FeedSnapshot {
  region: 'il' | 'global';
  updatedAt: string;
  items: FeedItem[];
}

interface MarketQuote {
  id: string;
  symbol: string;
  nameHe: string;
  price: number;
  currency: 'USD' | 'ILS' | 'PTS';
  changePct24h: number;
  changePct?: number;
  source?: string;
  kind: 'crypto' | 'stock';
  updatedAt: number;
}

interface MarketsSnapshot {
  version: 1;
  updatedAt: string;
  sha256: string;
  crypto: MarketQuote[];
  stocks: MarketQuote[];
  headlines: FeedItem[];
}

interface MemeTopicItem {
  id: string;
  conceptEn: string;
  source: 'reddit_r_memes' | '9gag_rss' | 'curated_fallback';
  link: string;
  fetchedAt: string;
}

interface MemeTopicsSnapshot {
  version: 1;
  updatedAt: string;
  sha256: string;
  topics: MemeTopicItem[];
}

interface DailyBibleQuote {
  verseNikudHe: string;
  citationHe: string;
  parashaHe: string;
  commentaryHe: string;
  themeHe: string;
}

interface CalendarHolidayItem {
  id: string;
  nameHe: string;
  dateIso: string;
  daysUntil: number;
  kind: 'holiday' | 'hamshush' | 'memorial' | 'season';
  vibeHe: string;
}

interface LocalEventItem {
  id: string;
  titleHe: string;
  cityHe: string;
  whenHe: string;
  categoryHe: string;
  vibeHe: string;
}

interface EnrichedCalendarSection {
  todayIso: string;
  dayOfWeekHe: string;
  isHamshush: boolean;
  daysToHamshush: number;
  hamshushStatusHe: string;
  upcomingHolidays: CalendarHolidayItem[];
  majorLocalEvents: LocalEventItem[];
}

interface MediaLinkItem {
  id: string;
  titleHe: string;
  creator: string;
  url: string;
  category: string;
  vibeHe: string;
}

interface MediaUpdatesSection {
  featuredMegamix: {
    titleHe: string;
    station: string;
    url: string;
    vibeHe: string;
  };
  youtubeSets: MediaLinkItem[];
  spotifyPodcasts: MediaLinkItem[];
}

interface DailyPulseSnapshot {
  version: 1;
  dateKey: string;
  updatedAt: string;
  sha256: string;
  bibleQuote: DailyBibleQuote;
  enrichedCalendar: EnrichedCalendarSection;
  mediaUpdates: MediaUpdatesSection;
}

interface AffiliateOffer {
  id: string;
  titleHe: string;
  subtitleHe: string;
  ctaHe: string;
  domain: string;
  destinationCountry?: string;
  semanticTerms: string[];
  slots: string[];
  cooldownHours: number;
  cooldownMinutes?: number;
  url: string;
  badgeHe: string;
  isPartner: true;
  kind?: 'easter_egg' | 'soldier_youth' | 'general';
  microTipHe?: string;
}

// Single coalesced KV keys (reduces KV writes from N keys to <= 2 keys/tick, skipped when SHA-256 unchanged)
const KV_RSS_KEY = 'snapshot:rss:v1';
const KV_MARKETS_KEY = 'snapshot:markets:v1';
const KV_MEME_TOPICS_KEY = 'snapshot:meme_topics:v1';
const KV_DAILY_KEY = 'snapshot:daily:v1';
const KV_AFFILIATES_KEY = 'affiliates:chatfxp-il';
const MAX_XML_BYTES = 262_144; // 256 KB hard cap per RSS feed for < 5ms CPU
const MAX_ITEMS_PER_FEED = 10;

const IL_RSS_SOURCES: ReadonlyArray<{ url: string; source: string; category: string; slug: string }> = [
  { url: 'https://www.ynet.co.il/Integration/StoryRss1854.xml', source: 'ynet מבזקים', category: 'חדשות', slug: 'news' },
  { url: 'https://www.calcalist.co.il/GeneralRSS/0,16335,L-8,00.xml', source: 'כלכליסט', category: 'כלכלה וטק', slug: 'economy' },
  { url: 'https://www.geektime.co.il/feed/', source: 'גיקטיים', category: 'טכנולוגיה', slug: 'tech' },
  { url: 'https://rss.walla.co.il/feed/4', source: 'וואלה! תרבות', category: 'תרבות', slug: 'culture' },
];

const GLOBAL_RSS_SOURCES: ReadonlyArray<{ url: string; source: string; category: string }> = [
  { url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', source: 'BBC Tech', category: 'טכנולוגיה' },
  { url: 'https://feeds.bbci.co.uk/news/business/rss.xml', source: 'BBC Business', category: 'כלכלה עולמית' },
];

const HOROSCOPE_SIGNS = [
  { id: 'aries', nameHe: 'טלה', dates: '21.3 - 19.4', element: 'אש', mood: 'אנרגטי', score: 86, tipHe: 'יום מצוין ליוזמה חדשה ושיחה פתוחה.' },
  { id: 'taurus', nameHe: 'שור', dates: '20.4 - 20.5', element: 'אדמה', mood: 'יציב', score: 82, tipHe: 'השקיעו בפרטים הקטנים ותהנו מפירות ההתמדה.' },
  { id: 'gemini', nameHe: 'תאומים', dates: '21.5 - 20.6', element: 'אוויר', mood: 'סקרן', score: 88, tipHe: 'רעיון יצירתי שמגיע משיחה אקראית יפתח דלתות.' },
  { id: 'cancer', nameHe: 'סרטן', dates: '21.6 - 22.7', element: 'מים', mood: 'אינטואיטיבי', score: 79, tipHe: 'הקשיבו לתחושת הבטן ותנו מקום למשפחה וחברים.' },
  { id: 'leo', nameHe: 'אריה', dates: '23.7 - 22.8', element: 'אש', mood: 'בטוח', score: 91, tipHe: 'הבמה שלכם — שתפו את היצירה שלכם בביטחון.' },
  { id: 'virgo', nameHe: 'בתולה', dates: '23.8 - 22.9', element: 'אדמה', mood: 'ממוקד', score: 84, tipHe: 'סדר קטן ביומן יעשה פלאים לשקט הנפשי.' },
  { id: 'libra', nameHe: 'מאזניים', dates: '23.9 - 22.10', element: 'אוויר', mood: 'מאוזן', score: 85, tipHe: 'שיתוף פעולה הדדי יוביל לתוצאה מוצלחת.' },
  { id: 'scorpio', nameHe: 'עקרב', dates: '23.10 - 21.11', element: 'מים', mood: 'עמוק', score: 83, tipHe: 'צעד שקול ומחושב יחזק את העמדה שלכם.' },
  { id: 'sagittarius', nameHe: 'קשת', dates: '22.11 - 21.12', element: 'אש', mood: 'הרפתקני', score: 90, tipHe: 'תכנון טיול או למידת נושא חדש ירימו את האנרגיה.' },
  { id: 'capricorn', nameHe: 'גדי', dates: '22.12 - 19.1', element: 'אדמה', mood: 'נחוש', score: 87, tipHe: 'היעד קרוב — התמקדו במשימה אחת מרכזית.' },
  { id: 'aquarius', nameHe: 'דלי', dates: '20.1 - 18.2', element: 'אוויר', mood: 'מקורי', score: 89, tipHe: 'חשיבה מחוץ לקופסה תעזור לפתור בעיה ישנה.' },
  { id: 'pisces', nameHe: 'דגים', dates: '19.2 - 20.3', element: 'מים', mood: 'יצירתי', score: 81, tipHe: 'מוזיקה, כתיבה או זמן בטבע יטענו אתכם באנרגיה.' },
] as const;

const LAILA_CITIES = [
  { slug: 'tel-aviv', nameHe: 'תל אביב-יפו', region: 'מרכז', clubsCount: 48, highlight: 'רחבות אפרו-האוס, רופטופים וגלריות סוף שבוע' },
  { slug: 'haifa', nameHe: 'חיפה והצפון', region: 'צפון', clubsCount: 19, highlight: 'העיר התחתית, ברים חיים והפקות אלקטרוניות' },
  { slug: 'jerusalem', nameHe: 'ירושלים', region: 'ירושלים', clubsCount: 22, highlight: 'שוק מחנה יהודה, הופעות חיות וליינים אינטימיים' },
  { slug: 'eilat', nameHe: 'אילת', region: 'דרום', clubsCount: 16, highlight: 'מסיבות חוף, רופטופים ופסטיבלי קיץ' },
  { slug: 'bangkok', nameHe: 'בנגקוק ואיים', region: 'תאילנד', clubsCount: 34, highlight: 'רופטופים בסוקומוויט, פול-מון קופנגן והמלצות ישראלים' },
] as const;

const SCHOOLSUX_CATALOG = [
  { id: 'ss-hist-1', subject: 'היסטוריה', title: 'סיכום מלא לבגרות: העליות הראשונות והיישוב', pages: 12, grade: 'יא׳-יב׳', downloads: 342 },
  { id: 'ss-math-1', subject: 'מתמטיקה', title: 'דף נוסחאות וטיפים לחקירת פונקציות 5 יח״ל', pages: 6, grade: 'יב׳', downloads: 518 },
  { id: 'ss-lit-1', subject: 'ספרות', title: 'יומן קריאה וניתוח דמויות — סיפור פשוט', pages: 9, grade: 'יא׳', downloads: 214 },
  { id: 'ss-cs-1', subject: 'מדעי המחשב', title: 'תמצית מבני נתונים ורקורסיה עם דוגמאות', pages: 8, grade: 'יא׳-יב׳', downloads: 429 },
] as const;

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function readBoundedText(res: Response, maxBytes = MAX_XML_BYTES): Promise<string> {
  if (!res.body) {
    return (await res.text()).slice(0, maxBytes);
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (total < maxBytes) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      const take = Math.min(value.byteLength, maxBytes - total);
      chunks.push(take === value.byteLength ? value : value.subarray(0, take));
      total += take;
    }
  } finally {
    void reader.cancel().catch(() => undefined);
  }
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    combined.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(combined);
}

function decodeXml(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return m ? decodeXml(m[1]) : '';
}

function getFallbackIlItems(): FeedItem[] {
  const nowIso = new Date().toISOString();
  return [
    { id: 'fb-il-1', title: 'סטארט-אפים ישראלים מובילים השבוע בגיוסים בתחומי AI ואבטחת ענן', link: 'https://www.calcalist.co.il', source: 'כלכליסט', category: 'כלכלה וטק', publishedAt: nowIso, summary: 'סקירת הפיתוחים הבולטים בתל אביב ובהרצליה לצד משרות חדשות.' },
    { id: 'fb-il-2', title: 'לוח ההופעות והפסטיבלים החמים של השבוע בתל אביב, חיפה וירושלים', link: 'https://rss.walla.co.il', source: 'וואלה! תרבות', category: 'תרבות', publishedAt: nowIso, summary: 'הופעות חיות, ליינים חדשים ושיתופי פעולה מוסיקליים מומלצים.' },
    { id: 'fb-il-3', title: 'עדכוני שווקים: דריכות בבורסת תל אביב ובמדדי וול סטריט', link: 'https://www.ynet.co.il', source: 'ynet מבזקים', category: 'חדשות', publishedAt: nowIso, summary: 'שער השקל, מניות הטק והמדדים המובילים במוקד המסחר.' },
  ];
}

function getFallbackGlobalItems(): FeedItem[] {
  const nowIso = new Date().toISOString();
  return [
    { id: 'fb-gl-1', title: 'Edge AI inference and open-weight Llama models accelerate global web apps', link: 'https://www.bbc.com/news/technology', source: 'BBC Tech', category: 'טכנולוגיה', publishedAt: nowIso, summary: 'Developers adopt lightweight 8B quantized models for fast streaming apps.' },
    { id: 'fb-gl-2', title: 'Global equity and digital asset markets hold steady ahead of central bank guidance', link: 'https://www.bbc.com/news/business', source: 'BBC Business', category: 'כלכלה עולמית', publishedAt: nowIso, summary: 'Tech indices and major currencies trade in tight ranges.' },
  ];
}

function getFallbackCrypto(): MarketQuote[] {
  const now = Date.now();
  return [
    { id: 'bitcoin', symbol: 'BTC', nameHe: 'ביטקוין', price: 96420, currency: 'USD', changePct24h: 1.84, changePct: 1.84, source: 'kv_fallback', kind: 'crypto', updatedAt: now },
    { id: 'ethereum', symbol: 'ETH', nameHe: 'את׳ריום', price: 3420, currency: 'USD', changePct24h: 0.92, changePct: 0.92, source: 'kv_fallback', kind: 'crypto', updatedAt: now },
    { id: 'solana', symbol: 'SOL', nameHe: 'סולאנה', price: 214.5, currency: 'USD', changePct24h: -0.64, changePct: -0.64, source: 'kv_fallback', kind: 'crypto', updatedAt: now },
    { id: 'ripple', symbol: 'XRP', nameHe: 'ריפל', price: 2.28, currency: 'USD', changePct24h: 2.15, changePct: 2.15, source: 'kv_fallback', kind: 'crypto', updatedAt: now },
  ];
}

function getFallbackStocks(): MarketQuote[] {
  const now = Date.now();
  return [
    { id: 'ta35', symbol: 'TA-35', nameHe: 'ת״א 35', price: 2384.2, currency: 'PTS', changePct24h: 0.48, changePct: 0.48, source: 'kv_fallback', kind: 'stock', updatedAt: now },
    { id: 'sp500', symbol: 'S&P 500', nameHe: 'S&P 500', price: 5948.1, currency: 'PTS', changePct24h: 0.62, changePct: 0.62, source: 'kv_fallback', kind: 'stock', updatedAt: now },
    { id: 'nasdaq', symbol: 'NASDAQ', nameHe: 'נאסד״ק', price: 19620.4, currency: 'PTS', changePct24h: 0.91, changePct: 0.91, source: 'kv_fallback', kind: 'stock', updatedAt: now },
    { id: 'usdils', symbol: 'USD/ILS', nameHe: 'דולר/שקל', price: 3.62, currency: 'ILS', changePct24h: -0.18, changePct: -0.18, source: 'kv_fallback', kind: 'stock', updatedAt: now },
    { id: 'eurils', symbol: 'EUR/ILS', nameHe: 'אירו/שקל', price: 3.88, currency: 'ILS', changePct24h: 0.14, changePct: 0.14, source: 'kv_fallback', kind: 'stock', updatedAt: now },
  ];
}

const MEME_UNSAFE_RE =
  /\b(nsfw|porn|onlyfans|sex|nude|suicide|kill|murder|nazi|hitler|holocaust|terror|isis|hamas|gaza|israel|palestine|trump|biden|kamala|putin|ukraine|gore|blood|cocaine|meth|heroin|rape|pedoph)\b/i;

const FALLBACK_MEME_TOPICS: readonly string[] = [
  'When Friday afternoon hits and your brain already logged out two hours ago',
  'Fixing one tiny bug at 1 AM and accidentally creating four new ones',
  'Checking your bank balance after ordering delivery three nights in a row',
  'Saying you will sleep early tonight and scrolling until 2:30 AM instead',
  'Sitting in traffic for 45 minutes for a trip that takes 10 minutes on Waze',
];

function cleanMemeConceptTitle(raw: string): string {
  return decodeXml(raw)
    .replace(/\[(?:OC|Meme|Image|Video)\]/gi, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
}

function isSafeMemeConcept(title: string): boolean {
  if (title.length < 8 || title.length > 140) return false;
  if (MEME_UNSAFE_RE.test(title)) return false;
  if (!/[a-zA-Z]{3,}/.test(title)) return false;
  return true;
}

async function fetchMemeTopicFeed(
  feedUrl: string,
  source: MemeTopicItem['source'],
): Promise<MemeTopicItem[]> {
  try {
    const res = await fetch(feedUrl, {
      headers: {
        'User-Agent': 'web:com.chatfxp.meme-ingest:v1.0 (by /u/chatfxp_community; +https://chatfxp.com)',
        Accept: 'application/atom+xml, application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.5',
      },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return [];
    const xml = await readBoundedText(res, MAX_XML_BYTES);
    const out: MemeTopicItem[] = [];
    const seen = new Set<string>();
    const nowIso = new Date().toISOString();

    // Match both Atom <entry> (Reddit .rss) and RSS 2.0 <item> (9gagrss)
    const blockRe = /<(?:entry|item)\b[\s\S]*?<\/(?:entry|item)>/gi;
    let m: RegExpExecArray | null;
    while ((m = blockRe.exec(xml)) !== null && out.length < 8) {
      const block = m[0];
      const rawTitle = extractTag(block, 'title');
      const conceptEn = cleanMemeConceptTitle(rawTitle);
      const normKey = conceptEn.toLowerCase();
      if (!isSafeMemeConcept(conceptEn) || seen.has(normKey)) continue;
      seen.add(normKey);

      const atomHref = block.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1] || '';
      const link = (atomHref || extractTag(block, 'link') || feedUrl).slice(0, 300);
      const slugHash = normKey.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28);
      out.push({
        id: `meme-${source}-${slugHash || out.length}`,
        conceptEn,
        source,
        link,
        fetchedAt: nowIso,
      });
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Fetches top 5 clean, safe trending meme joke concepts from Reddit r/memes RSS
 * (with 9GAG RSS + universal fallback) and writes `snapshot:meme_topics:v1` ONLY when SHA-256 changes.
 */
async function refreshMemeTopicsCron(
  env: IngestEnv,
): Promise<{ count: number; source: string; skippedWrite: boolean; topics: MemeTopicItem[] }> {
  let fetched = await fetchMemeTopicFeed('https://www.reddit.com/r/memes/top/.rss?t=day', 'reddit_r_memes');
  if (fetched.length < 5) {
    const nineGag = await fetchMemeTopicFeed('https://9gagrss.com/feed/', '9gag_rss');
    const seen = new Set(fetched.map((t) => t.conceptEn.toLowerCase()));
    for (const item of nineGag) {
      if (!seen.has(item.conceptEn.toLowerCase())) {
        fetched.push(item);
        seen.add(item.conceptEn.toLowerCase());
      }
      if (fetched.length >= 5) break;
    }
  }

  const nowIso = new Date().toISOString();
  if (fetched.length === 0) {
    // Preserve previous valid KV topics if available before falling back to static universal starters
    const prevRaw = await env.FEED_CACHE.get(KV_MEME_TOPICS_KEY);
    if (prevRaw) {
      try {
        const prev = JSON.parse(prevRaw) as MemeTopicsSnapshot;
        if (Array.isArray(prev.topics) && prev.topics.length > 0) {
          return { count: prev.topics.length, source: 'kv_preserved', skippedWrite: true, topics: prev.topics };
        }
      } catch {
        // Ignore parse errors
      }
    }
    fetched = FALLBACK_MEME_TOPICS.map((conceptEn, idx) => ({
      id: `meme-fallback-${idx + 1}`,
      conceptEn,
      source: 'curated_fallback',
      link: 'https://www.reddit.com/r/memes/top/',
      fetchedAt: nowIso,
    }));
  }

  const top5 = fetched.slice(0, 5);
  const contentHash = await sha256Hex(JSON.stringify(top5.map((t) => t.conceptEn)));
  const existing = await env.FEED_CACHE.getWithMetadata<{ sha256?: string }>(KV_MEME_TOPICS_KEY);
  if (existing.metadata?.sha256 === contentHash && existing.value) {
    return { count: top5.length, source: top5[0]?.source || 'cached', skippedWrite: true, topics: top5 };
  }

  const snapshot: MemeTopicsSnapshot = {
    version: 1,
    updatedAt: nowIso,
    sha256: contentHash,
    topics: top5,
  };

  await env.FEED_CACHE.put(KV_MEME_TOPICS_KEY, JSON.stringify(snapshot), {
    expirationTtl: 86_400,
    metadata: { sha256: contentHash, updatedAt: nowIso },
  });
  return { count: top5.length, source: top5[0]?.source || 'live', skippedWrite: false, topics: top5 };
}

async function fetchYahooChartQuote(
  yahooSymbol: string,
): Promise<{ price: number; changePct24h: number; source: string } | null> {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=1d&range=5d`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; chatfxp-markets/1.0)' },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      chart?: {
        result?: Array<{
          meta?: { regularMarketPrice?: number; chartPreviousClose?: number; previousClose?: number };
        }>;
      };
    };
    const meta = data.chart?.result?.[0]?.meta;
    const price = Number(meta?.regularMarketPrice);
    if (!Number.isFinite(price) || price <= 0) return null;
    const prev = Number(meta?.previousClose ?? meta?.chartPreviousClose ?? price);
    const pct = Number.isFinite(prev) && prev > 0 ? Number((((price - prev) / prev) * 100).toFixed(2)) : 0;
    return { price: Number(price.toFixed(2)), changePct24h: pct, source: 'yahoo_live' };
  } catch {
    return null;
  }
}

async function fetchStooqQuote(
  stooqSymbol: string,
): Promise<{ price: number; changePct24h: number; source: string } | null> {
  try {
    const url = `https://stooq.com/q/l/?s=${encodeURIComponent(stooqSymbol)}&f=sd2t2ohlcv&h&e=csv`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'chatfxp-markets/1.0' },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const csv = (await readBoundedText(res, 4096)).trim();
    const lines = csv.split(/\r?\n/);
    if (lines.length < 2) return null;
    const cols = lines[1].split(',');
    // Symbol,Date,Time,Open,High,Low,Close,Volume
    const openVal = Number(cols[3]);
    const closeVal = Number(cols[6]);
    if (!Number.isFinite(closeVal) || closeVal <= 0) return null;
    const pct = Number.isFinite(openVal) && openVal > 0 ? Number((((closeVal - openVal) / openVal) * 100).toFixed(2)) : 0;
    return { price: Number(closeVal.toFixed(2)), changePct24h: pct, source: 'stooq_live' };
  } catch {
    return null;
  }
}

async function fetchRssSource(src: { url: string; source: string; category: string }, maxItems = MAX_ITEMS_PER_FEED): Promise<FeedItem[]> {
  try {
    const res = await fetch(src.url, {
      headers: { 'User-Agent': 'chatfxp-ingest-cron/1.0 (+https://chatfxp.com)' },
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return [];
    // Hard 256 KB raw byte cap + zero DOM libraries -> < 5 ms CPU
    const xml = await readBoundedText(res, MAX_XML_BYTES);
    const items: FeedItem[] = [];
    const re = /<item\b[\s\S]*?<\/item>/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(xml)) !== null && items.length < maxItems) {
      const block = m[0];
      const title = extractTag(block, 'title').slice(0, 180);
      if (title.length < 4) continue;
      items.push({
        id: `${src.source.slice(0, 6)}-${items.length}-${title.slice(0, 10)}`,
        title,
        link: extractTag(block, 'link').slice(0, 400),
        source: src.source,
        category: src.category,
        publishedAt: extractTag(block, 'pubDate') || new Date().toISOString(),
        summary: extractTag(block, 'description').slice(0, 240),
      });
    }
    return items;
  } catch {
    return [];
  }
}

/**
 * Coalesced RSS Cron: merges IL + Global into ONE KV key (`snapshot:rss:v1`)
 * and skips `KV.put()` completely when the SHA-256 content hash matches KV metadata.
 */
async function refreshFeedsCron(env: IngestEnv): Promise<{ ilCount: number; globalCount: number; skippedWrite: boolean; sha256: string }> {
  const [ilBatches, globalBatches] = await Promise.all([
    Promise.all(IL_RSS_SOURCES.map((s) => fetchRssSource(s, MAX_ITEMS_PER_FEED))),
    Promise.all(GLOBAL_RSS_SOURCES.map((s) => fetchRssSource(s, MAX_ITEMS_PER_FEED))),
  ]);
  const ilItems = ilBatches.flat().slice(0, 40);
  const globalItems = globalBatches.flat().slice(0, 20);
  const finalIl = ilItems.length > 0 ? ilItems : getFallbackIlItems();
  const finalGlobal = globalItems.length > 0 ? globalItems : getFallbackGlobalItems();

  // Hash canonical content (excluding volatile updatedAt)
  const contentHash = await sha256Hex(
    JSON.stringify({
      il: finalIl.map((i) => `${i.title}|${i.link}`),
      global: finalGlobal.map((i) => `${i.title}|${i.link}`),
    }),
  );

  const existing = await env.FEED_CACHE.getWithMetadata<{ sha256?: string }>(KV_RSS_KEY);
  if (existing.metadata?.sha256 === contentHash && existing.value) {
    return { ilCount: finalIl.length, globalCount: finalGlobal.length, skippedWrite: true, sha256: contentHash };
  }

  const nowIso = new Date().toISOString();
  const coalesced: CoalescedRssSnapshot = {
    version: 1,
    updatedAt: nowIso,
    sha256: contentHash,
    il: finalIl,
    global: finalGlobal,
  };

  await env.FEED_CACHE.put(KV_RSS_KEY, JSON.stringify(coalesced), {
    expirationTtl: 7200,
    metadata: { sha256: contentHash, updatedAt: nowIso },
  });
  return { ilCount: finalIl.length, globalCount: finalGlobal.length, skippedWrite: false, sha256: contentHash };
}

/**
 * Coalesced Markets Cron: merges live indices (TA-35, S&P 500, NASDAQ), FX (USD/ILS, EUR/ILS),
 * and Crypto (BTC, ETH, SOL, XRP) into ONE KV key (`snapshot:markets:v1`) with SHA-256 skip
 * and previous-KV preservation so the Stocks tab never renders blank or stale fallbacks on partial timeouts.
 */
async function refreshMarketsCron(env: IngestEnv): Promise<{ snapshot: MarketsSnapshot; skippedWrite: boolean }> {
  const now = Date.now();
  const existing = await env.FEED_CACHE.getWithMetadata<{ sha256?: string }>(KV_MARKETS_KEY);
  let prevSnap: MarketsSnapshot | null = null;
  if (existing.value) {
    try {
      prevSnap = JSON.parse(existing.value) as MarketsSnapshot;
    } catch {
      prevSnap = null;
    }
  }

  const findPrevQuote = (id: string, fallback: MarketQuote): MarketQuote => {
    const found =
      prevSnap?.stocks?.find((q) => q.id === id) ||
      prevSnap?.crypto?.find((q) => q.id === id);
    if (found && Number.isFinite(found.price) && found.price > 0) {
      return { ...fallback, ...found, changePct: found.changePct ?? found.changePct24h };
    }
    return fallback;
  };

  let crypto = getFallbackCrypto().map((c) => findPrevQuote(c.id, c));
  const stocks = getFallbackStocks().map((s) => findPrevQuote(s.id, s));

  // 1. CoinGecko Crypto (BTC, ETH, SOL, XRP)
  const cryptoPromise = (async () => {
    try {
      const res = await fetch(
        'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,ripple&vs_currencies=usd&include_24hr_change=true',
        { headers: { 'User-Agent': 'chatfxp-ingest-cron/1.0' }, signal: AbortSignal.timeout(3500) },
      );
      if (res.ok) {
        const data = (await res.json()) as Record<string, { usd?: number; usd_24h_change?: number }>;
        const map = [
          { id: 'bitcoin', symbol: 'BTC', nameHe: 'ביטקוין' },
          { id: 'ethereum', symbol: 'ETH', nameHe: 'את׳ריום' },
          { id: 'solana', symbol: 'SOL', nameHe: 'סולאנה' },
          { id: 'ripple', symbol: 'XRP', nameHe: 'ריפל' },
        ];
        const live = map
          .filter((x) => typeof data[x.id]?.usd === 'number' && data[x.id].usd! > 0)
          .map<MarketQuote>((x) => {
            const pct = Number((data[x.id].usd_24h_change ?? 0).toFixed(2));
            return {
              id: x.id,
              symbol: x.symbol,
              nameHe: x.nameHe,
              price: data[x.id].usd!,
              currency: 'USD',
              changePct24h: pct,
              changePct: pct,
              source: 'coingecko_live',
              kind: 'crypto',
              updatedAt: now,
            };
          });
        if (live.length >= 2) crypto = live;
      }
    } catch {
      // Keep previous/fallback crypto quotes
    }
  })();

  // 2. Indices (TA-35, S&P 500, NASDAQ) via Yahoo Finance v8 chart with Stooq fallback
  const indicesPromise = (async () => {
    const [taRes, spxRes, ndxRes] = await Promise.all([
      fetchYahooChartQuote('TA35.TA').then((r) => r || fetchYahooChartQuote('^TA35.TA')),
      fetchYahooChartQuote('^GSPC').then((r) => r || fetchStooqQuote('^spx')),
      fetchYahooChartQuote('^IXIC').then((r) => r || fetchStooqQuote('^ndq')),
    ]);
    if (taRes) {
      stocks[0] = { ...stocks[0], price: taRes.price, changePct24h: taRes.changePct24h, changePct: taRes.changePct24h, source: taRes.source, updatedAt: now };
    }
    if (spxRes) {
      stocks[1] = { ...stocks[1], price: spxRes.price, changePct24h: spxRes.changePct24h, changePct: spxRes.changePct24h, source: spxRes.source, updatedAt: now };
    }
    if (ndxRes) {
      stocks[2] = { ...stocks[2], price: ndxRes.price, changePct24h: ndxRes.changePct24h, changePct: ndxRes.changePct24h, source: ndxRes.source, updatedAt: now };
    }
  })();

  // 3. FX (USD/ILS & EUR/ILS) via open.er-api.com with Yahoo FX changePct enrichment
  const fxPromise = (async () => {
    try {
      const [fxRes, usdIlsChart, eurIlsChart] = await Promise.all([
        fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(3000) }).catch(() => null),
        fetchYahooChartQuote('ILS=X'),
        fetchYahooChartQuote('EURILS=X'),
      ]);
      if (usdIlsChart) {
        stocks[3] = { ...stocks[3], price: Number(usdIlsChart.price.toFixed(3)), changePct24h: usdIlsChart.changePct24h, changePct: usdIlsChart.changePct24h, source: usdIlsChart.source, updatedAt: now };
      }
      if (eurIlsChart) {
        stocks[4] = { ...stocks[4], price: Number(eurIlsChart.price.toFixed(3)), changePct24h: eurIlsChart.changePct24h, changePct: eurIlsChart.changePct24h, source: eurIlsChart.source, updatedAt: now };
      }
      if (fxRes && fxRes.ok) {
        const fx = (await fxRes.json()) as { rates?: { ILS?: number; EUR?: number } };
        if (typeof fx.rates?.ILS === 'number' && fx.rates.ILS > 0) {
          if (!usdIlsChart) {
            stocks[3] = { ...stocks[3], price: Number(fx.rates.ILS.toFixed(3)), source: 'er_api_live', updatedAt: now };
          }
          if (!eurIlsChart && typeof fx.rates?.EUR === 'number' && fx.rates.EUR > 0) {
            stocks[4] = { ...stocks[4], price: Number((fx.rates.ILS / fx.rates.EUR).toFixed(3)), source: 'er_api_live', updatedAt: now };
          }
        }
      }
    } catch {
      // Keep previous/fallback FX quotes
    }
  })();

  await Promise.all([cryptoPromise, indicesPromise, fxPromise]);

  const contentHash = await sha256Hex(
    JSON.stringify({
      crypto: crypto.map((c) => `${c.symbol}:${c.price}:${c.changePct24h}`),
      stocks: stocks.map((s) => `${s.symbol}:${s.price}:${s.changePct24h}`),
    }),
  );

  const nowIso = new Date(now).toISOString();
  const snapshot: MarketsSnapshot = { version: 1, updatedAt: nowIso, sha256: contentHash, crypto, stocks, headlines: [] };
  if (existing.metadata?.sha256 === contentHash && prevSnap) {
    return { snapshot: prevSnap, skippedWrite: true };
  }

  await env.FEED_CACHE.put(KV_MARKETS_KEY, JSON.stringify(snapshot), {
    expirationTtl: 14_400,
    metadata: { sha256: contentHash, updatedAt: nowIso },
  });
  return { snapshot, skippedWrite: false };
}

async function readFeedSnapshotCached(region: 'il' | 'global', env: IngestEnv, ctx: ExecutionContext): Promise<FeedSnapshot> {
  const cacheUrl = new Request(`https://cache.chatfxp.internal/${KV_RSS_KEY}:${region}`);
  const hit = await caches.default.match(cacheUrl);
  if (hit) return (await hit.json()) as FeedSnapshot;

  const rawCoalesced = await env.FEED_CACHE.get(KV_RSS_KEY);
  let snap: FeedSnapshot;
  if (rawCoalesced) {
    const parsed = JSON.parse(rawCoalesced) as CoalescedRssSnapshot;
    snap = {
      region,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      items: region === 'global' ? (parsed.global || getFallbackGlobalItems()) : (parsed.il || getFallbackIlItems()),
    };
  } else {
    const legacy = await env.FEED_CACHE.get(`feeds:${region}`);
    snap = legacy
      ? (JSON.parse(legacy) as FeedSnapshot)
      : { region, updatedAt: new Date().toISOString(), items: region === 'il' ? getFallbackIlItems() : getFallbackGlobalItems() };
  }

  ctx.waitUntil(
    caches.default.put(
      cacheUrl,
      new Response(JSON.stringify(snap), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300, stale-while-revalidate=600' },
      }),
    ),
  );
  return snap;
}

async function readMarketsSnapshotCached(env: IngestEnv, ctx: ExecutionContext): Promise<MarketsSnapshot> {
  const cacheUrl = new Request(`https://cache.chatfxp.internal/${KV_MARKETS_KEY}`);
  const hit = await caches.default.match(cacheUrl);
  if (hit) return (await hit.json()) as MarketsSnapshot;

  const raw = (await env.FEED_CACHE.get(KV_MARKETS_KEY)) || (await env.FEED_CACHE.get('markets:latest'));
  const snap: MarketsSnapshot = raw
    ? (JSON.parse(raw) as MarketsSnapshot)
    : { version: 1, updatedAt: new Date().toISOString(), sha256: '', crypto: getFallbackCrypto(), stocks: getFallbackStocks(), headlines: [] };

  ctx.waitUntil(
    caches.default.put(
      cacheUrl,
      new Response(JSON.stringify(snap), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300, stale-while-revalidate=600' },
      }),
    ),
  );
  return snap;
}

const DAILY_BIBLE_POOL: readonly DailyBibleQuote[] = [
  { verseNikudHe: 'כִּי ה׳ יִתֵּן חָכְמָה מִפִּיו דַּעַת וּתְבוּנָה', citationHe: 'משלי ב׳, ו׳', parashaHe: 'פרשת השבוע', commentaryHe: 'סקרנות פתוחה והקשבה אמיתית פותחות דלתות גם כשנדמה שהדרך חסומה.', themeHe: 'חוכמה ופתיחות' },
  { verseNikudHe: 'חֲזַק וֶאֱמָץ אַל תַּעֲרֹץ וְאַל תֵּחָת', citationHe: 'יהושע א׳, ט׳', parashaHe: 'פרשת השבוע', commentaryHe: 'כוח פנימי נבנה בצעדים קטנים של אומץ — במיוחד לפני משימה חדשה או פרק חדש בחיים.', themeHe: 'אומץ וחוסן' },
  { verseNikudHe: 'הִנֵּה מַה טּוֹב וּמַה נָּעִים שֶׁבֶת אַחִים גַּם יָחַד', citationHe: 'תהילים קל״ג, א׳', parashaHe: 'פרשת השבוע', commentaryHe: 'חיבור טוב בין חבר׳ה, משפחה וקהילה שווה יותר מכל מסך.', themeHe: 'אחדות וחברות' },
  { verseNikudHe: 'לֵב שָׂמֵחַ יֵיטִב גֵּהָה', citationHe: 'משלי י״ז, כ״ב', parashaHe: 'פרשת השבוע', commentaryHe: 'חיוך קטן, הומור טוב ומוזיקה שמרימה את הראש עושים פלאים לגוף ולנפש.', themeHe: 'שמחה ואנרגיה' },
  { verseNikudHe: 'אֵיזֶהוּ חָכָם הַלּוֹמֵד מִכָּל אָדָם', citationHe: 'פרקי אבות ד׳, א׳', parashaHe: 'פרקי אבות', commentaryHe: 'לכל אחד בחדר יש סיפור או טיפ שאפשר ללמוד ממנו משהו מפתיע.', themeHe: 'ענווה ולמידה' },
  { verseNikudHe: 'בְּכָל עֵת אֹהֵב הָרֵעַ וְאָח לְצָרָה יִוָּלֵד', citationHe: 'משלי י״ז, י״ז', parashaHe: 'פרשת השבוע', commentaryHe: 'חברים אמיתיים נמדדים ברגעים הקטנים — הודעה אחת של "מה איתך?" עושה יום שלם.', themeHe: 'חברות אמת' },
  { verseNikudHe: 'טוֹבִים הַשְּׁנַיִם מִן הָאֶחָד', citationHe: 'קהלת ד׳, ט׳', parashaHe: 'קהלת', commentaryHe: 'שותפות טובה בדרך, בלימודים או בטיול הופכת כל אתגר לחוויה.', themeHe: 'שותפות' },
  { verseNikudHe: 'סוּר מֵרָע וַעֲשֵׂה טוֹב בַּקֵּשׁ שָׁלוֹם וְרָדְפֵהוּ', citationHe: 'תהילים ל״ד, ט״ו', parashaHe: 'פרשת השבוע', commentaryHe: 'עדיף להשקיע אנרגיה במשהו בונה מאשר להיגרר לדרמות מיותרות.', themeHe: 'שלום פנימי' },
  { verseNikudHe: 'מַעֲנֶה רַךְ יָשִׁיב חֵמָה', citationHe: 'משלי ט״ו, א׳', parashaHe: 'פרשת השבוע', commentaryHe: 'טון רגוע וכבוד הדדי הופכים גם ויכוח לוהט לשיחה שאפשר ליהנות ממנה.', themeHe: 'שיח מכבד' },
  { verseNikudHe: 'נֵר לְרַגְלִי דְבָרֶךָ וְאוֹר לִנְתִיבָתִי', citationHe: 'תהילים קי״ט, ק״ה', parashaHe: 'פרשת השבוע', commentaryHe: 'לא חייבים לראות את כל השנה קדימה — מספיק לראות את הצעד הנכון להיום.', themeHe: 'בהירות' },
  { verseNikudHe: 'כִּי אָדָם עֵץ הַשָּׂדֶה', citationHe: 'דברים כ׳, י״ט', parashaHe: 'פרשת שופטים', commentaryHe: 'שורשים חזקים, מים טובים וקצת שמש — ככה צומחים לאט ובטוח.', themeHe: 'צמיחה' },
  { verseNikudHe: 'עִזְרוּ אִישׁ אֶת רֵעֵהוּ וּלְאָחִיו יֹאמַר חֲזָק', citationHe: 'ישעיהו מ״א, ו׳', parashaHe: 'הפטרה', commentaryHe: 'מילה טובה בזמן הנכון נותנת דלק לשבוע שלם.', themeHe: 'ערבות הדדית' },
  { verseNikudHe: 'דְּאָגָה בְלֶב אִישׁ יַשְׁחֶנָּה וְדָבָר טוֹב יְשַׂמְּחֶנָּה', citationHe: 'משלי י״ב, כ״ה', parashaHe: 'פרשת השבוע', commentaryHe: 'כשכבד על הלב — לפרוק מול חבר או חברה מוריד חצי מהמשקל.', themeHe: 'שיתוף והקלה' },
  { verseNikudHe: 'וְאָהַבְתָּ לְרֵעֲךָ כָּמוֹךָ', citationHe: 'ויקרא י״ט, י״ח', parashaHe: 'פרשת קדושים', commentaryHe: 'הכלל הכי פשוט והכי עמוק — גם ברשת, גם בחיים.', themeHe: 'אהבת הזולת' },
];

const ISRAEL_UPCOMING_HOLIDAYS: readonly { id: string; nameHe: string; dateIso: string; kind: CalendarHolidayItem['kind']; vibeHe: string }[] = [
  { id: 'il-tu-bishvat-2027', nameHe: 'ט״ו בשבט', dateIso: '2027-01-23', kind: 'holiday', vibeHe: 'נטיעות, פירות יבשים וטיולי טבע בצפון ובמרכז' },
  { id: 'il-purim-2027', nameHe: 'פורים ומסיבות הרחוב', dateIso: '2027-03-23', kind: 'holiday', vibeHe: 'תחפושות, רייבים, עדלאידע ומסיבות עד הבוקר' },
  { id: 'il-pesach-2027', nameHe: 'פסח וחול המועד', dateIso: '2027-04-22', kind: 'holiday', vibeHe: 'חופשה גדולה, טיולים בארץ וטיסות אביב' },
  { id: 'il-atzmaut-2027', nameHe: 'יום העצמאות', dateIso: '2027-05-12', kind: 'holiday', vibeHe: 'במות פתוחות, על האש עם החבר׳ה ומסיבות חוף' },
  { id: 'il-lag-baomer-2027', nameHe: 'ל״ג בעומר', dateIso: '2027-05-25', kind: 'holiday', vibeHe: 'מדורות, גיטרות ולילה פתוח בחוץ' },
  { id: 'il-shavuot-2027', nameHe: 'שבועות', dateIso: '2027-06-11', kind: 'holiday', vibeHe: 'לבן, גבינות, פסטיבלי קיץ ומסיבות טבע' },
];

const MAJOR_LOCAL_EVENTS: readonly LocalEventItem[] = [
  { id: 'ev-tlv-sunset', titleHe: 'ליין שקיעה ורופטופ אפרו-האוס', cityHe: 'תל אביב-יפו', whenHe: 'חמישי · 21:30', categoryHe: 'חיי לילה', vibeHe: 'חמשוש חם, רחבה פתוחה ואווירה טובה' },
  { id: 'ev-haifa-downtown', titleHe: 'הופעות אינדי ובירות בעיר התחתית', cityHe: 'חיפה', whenHe: 'שישי צהריים · 13:00', categoryHe: 'מוזיקה ותרבות', vibeHe: 'שישי קליל עם החבר׳ה מהצפון' },
  { id: 'ev-jlm-shuk', titleHe: 'לילה פתוח ומוזיקה חיה בשוק מחנה יהודה', cityHe: 'ירושלים', whenHe: 'חמישי · 22:00', categoryHe: 'בילוי ואוכל', vibeHe: 'ברים קטנים, אוכל רחוב ואנרגיה ירושלמית' },
  { id: 'ev-eilat-beach', titleHe: 'מסיבת חוף וסט שקיעה דרומי', cityHe: 'אילת', whenHe: 'שישי · 16:30', categoryHe: 'חופים ומסיבות', vibeHe: 'שמש, ים וסטים של DJ עד השקיעה' },
];

const DAILY_MEDIA_UPDATES: MediaUpdatesSection = {
  featuredMegamix: {
    titleHe: 'מגה-מיקס השבוע · רדיו 107.5 FM',
    station: 'רדיו חיפה 107.5 FM',
    url: 'https://1075.fm/shows/1342/episode/193431',
    vibeHe: 'הסט השבועי שמרים את החמשוש, הנסיעה מהבסיס והחימום ליציאה',
  },
  youtubeSets: [
    { id: 'yt-set-1', titleHe: 'סט אפרו-האוס ושקיעה תל אביבי (לייב)', creator: 'TLV Sunset Sessions', url: 'https://www.youtube.com/results?search_query=tel+aviv+afro+house+dj+set+2026', category: 'DJ Set', vibeHe: 'מושלם לחימום חמישי בערב' },
    { id: 'yt-set-2', titleHe: 'מגה-מיקס להיטי ישראל ומסיבות 2026', creator: 'Israel Club Megamix', url: 'https://www.youtube.com/results?search_query=%D7%9E%D7%92%D7%94+%D7%9E%D7%99%D7%A7%D7%A1+%D7%99%D7%A9%D7%A8%D7%90%D7%9C%D7%99+dj', category: 'Megamix', vibeHe: 'רצף מזרחית-פופ-דאנס בלי הפסקה' },
    { id: 'yt-set-3', titleHe: 'סט טראנס מלודי וטכנו ללילה פתוח', creator: 'Desert Groove IL', url: 'https://www.youtube.com/results?search_query=israeli+melodic+techno+live+set', category: 'Electronic', vibeHe: 'אנרגיה גבוהה לנסיעות לילה או אימון' },
  ],
  spotifyPodcasts: [
    { id: 'sp-pod-1', titleHe: 'פודקאסט סטנדאפ וצחוקים ישראלי לנסיעה', creator: 'Spotify IL Comedy', url: 'https://open.spotify.com/search/%D7%A4%D7%95%D7%93%D7%A7%D7%90%D7%A1%D7%98%20%D7%A1%D7%98%D7%A0%D7%93%D7%90%D7%A4', category: 'Podcast', vibeHe: 'מעביר את הדרך הביתה בכיף' },
    { id: 'sp-pod-2', titleHe: 'פלייליסט צ׳ילאאוט וים ישראלי', creator: 'Spotify IL Chill', url: 'https://open.spotify.com/search/%D7%A6%D7%99%D7%9C%D7%90%D7%90%D7%95%D7%98%20%D7%99%D7%A9%D7%A8%D7%90%D7%9C%D7%99', category: 'Playlist', vibeHe: 'רגוע לקפה של בוקר או לימודים' },
    { id: 'sp-pod-3', titleHe: 'להיטי חמשוש ומסיבות ישראל', creator: 'Spotify IL Party', url: 'https://open.spotify.com/search/%D7%9E%D7%A1%D7%99%D7%91%D7%94%20%D7%99%D7%A9%D7%A8%D7%90%D7%9C%D7%99%D7%AA', category: 'DJ Mix', vibeHe: 'פסקול יציאה מהירה עם החבר׳ה' },
  ],
};

const DEFAULT_AFFILIATES_CATALOG: readonly AffiliateOffer[] = [
  // Everyday Easter eggs
  {
    id: 'sunscreen-il',
    titleHe: 'קרם הגנה קליל SPF50 בלי תחושה שומנית',
    subtitleHe: 'חובה לים, לשטח ולטיולים בארץ — נספג בשניות',
    ctaHe: 'לדיל קרם הגנה',
    domain: 'easter_egg',
    semanticTerms: ['שמש', 'ים', 'חוף', 'קרם הגנה', 'שטח', 'בסיס', 'אילת', 'קיץ'],
    slots: ['deals', 'digest'],
    cooldownHours: 24,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/sunscreen-il',
    badgeHe: 'טיפ מהחבר׳ה',
    isPartner: true,
    kind: 'easter_egg',
    microTipHe: 'טיפ קטן לשמש הישראלית: קרם הגנה קליל SPF50 שלא משאיר סימן לבן — מציל גם בים וגם בשטח.',
  },
  {
    id: 'chocolate-il',
    titleHe: 'מארז שוקולד מובחר ופינוקים לשישי',
    subtitleHe: 'שוקולד בלגי ומארזי נשנוש לחבר׳ה או מתנה קטנה לחמשוש',
    ctaHe: 'לפינוק המתוק',
    domain: 'easter_egg',
    semanticTerms: ['שוקולד', 'מתוק', 'פינוק', 'שישי', 'מתנה', 'נשנוש'],
    slots: ['deals', 'digest'],
    cooldownHours: 24,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/chocolate-il',
    badgeHe: 'טיפ מהחבר׳ה',
    isPartner: true,
    kind: 'easter_egg',
    microTipHe: 'רגע של אמת: קוביית שוקולד מריר טובה ליד הקפה של אחה״צ מסדרת את המצב רוח בשנייה.',
  },
  {
    id: 'coffee-il',
    titleHe: 'פולי קפה וקפסולות טריות לבוקר חד',
    subtitleHe: 'קלייה מקומית וטעמי אספרסו חזקים לבוקר של עבודה, לימודים או בסיס',
    ctaHe: 'להטבת הקפה',
    domain: 'easter_egg',
    semanticTerms: ['קפה', 'אספרסו', 'קפאין', 'בוקר', 'עייף', 'לימודים'],
    slots: ['deals', 'digest'],
    cooldownHours: 24,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/coffee-il',
    badgeHe: 'טיפ מהחבר׳ה',
    isPartner: true,
    kind: 'easter_egg',
    microTipHe: 'בוקר טוב לחדר — מי שעדיין לא שתה קפה נורמלי היום, זה המבצע שהחבר׳ה פה הכי אוהבים על קלייה טרייה.',
  },
  // High-value soldier / youth intent
  {
    id: 'flights-thailand',
    titleHe: 'טיסות אחרי צבא לתאילנד (בנגקוק, צ׳אנג מאי והאיים)',
    subtitleHe: 'השוואת טיסות נוחות, כבודה ומחירי עונה לטיול הגדול',
    ctaHe: 'לבדיקת טיסות לתאילנד',
    domain: 'travel_destination',
    destinationCountry: 'thailand',
    semanticTerms: ['תאילנד', 'בנגקוק', 'קופנגן', 'טיול אחרי צבא', 'שחרור', 'טיסה'],
    slots: ['passport', 'deals'],
    cooldownHours: 24,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/flights-thailand',
    badgeHe: 'דיל טיול גדול',
    isPartner: true,
    kind: 'soldier_youth',
    microTipHe: 'מתכננים טיול אחרי צבא לתאילנד? שווה לבדוק חלונות טיסה 5–7 שבועות מראש — הפערים במחיר מטורפים.',
  },
  {
    id: 'flights-south-america',
    titleHe: 'טיסות ומסלולים לדרום אמריקה (ארגנטינה, פרו, ברזיל)',
    subtitleHe: 'כרטיסים גמישים למוצ׳ילרים ומשוחררים טריים',
    ctaHe: 'לטיסות דרום אמריקה',
    domain: 'travel_destination',
    destinationCountry: 'latam',
    semanticTerms: ['דרום אמריקה', 'ארגנטינה', 'פרו', 'ברזיל', 'קולומביה', 'מוצילר', 'טיול אחרי צבא'],
    slots: ['passport', 'deals'],
    cooldownHours: 24,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/flights-south-america',
    badgeHe: 'דיל טיול גדול',
    isPartner: true,
    kind: 'soldier_youth',
    microTipHe: 'למי שמכוון לדרום אמריקה אחרי השחרור: כרטיס גמיש עם עצירת ביניים חכמה חוסך מאות דולרים.',
  },
  {
    id: 'flights-europe',
    titleHe: 'טיסות סופ״ש וחמשוש לאירופה (אתונה, בודפשט, ברצלונה)',
    subtitleHe: 'קפיצה קצרה לחו״ל ברגילה או בסופ״ש ארוך',
    ctaHe: 'לטיסות אירופה',
    domain: 'travel_destination',
    destinationCountry: 'europe',
    semanticTerms: ['אירופה', 'אתונה', 'בודפשט', 'ברצלונה', 'רגילה', 'חמשוש', 'טיסה'],
    slots: ['passport', 'deals'],
    cooldownHours: 24,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/flights-europe',
    badgeHe: 'קפיצת רגילה',
    isPartner: true,
    kind: 'soldier_youth',
    microTipHe: 'יש רגילה באופק? טיסות חמישי–ראשון לאתונה או בודפשט יוצאות לפעמים זול יותר מסופ״ש בארץ.',
  },
  {
    id: 'travel-insurance-il',
    titleHe: 'ביטוח נסיעות לחו״ל לטיול גדול, ספורט אתגרי ואקסטרים',
    subtitleHe: 'כיסוי רפואי, כבודה, סמארטפון וטרקים בהפעלה מהירה מהנייד',
    ctaHe: 'לביטוח נסיעות',
    domain: 'travel_insurance',
    semanticTerms: ['ביטוח נסיעות', 'ביטוח', 'חו״ל', 'טרק', 'טיול', 'טיסה'],
    slots: ['passport', 'deals', 'digest'],
    cooldownHours: 24,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/travel-insurance-il',
    badgeHe: 'חובה לפני טיסה',
    isPartner: true,
    kind: 'soldier_youth',
    microTipHe: 'אל תשכחו לסגור ביטוח נסיעות לפני העלייה למטוס — במיוחד אם מתכננים אופנועים באיים או טרקים.',
  },
  {
    id: 'party-tickets-il',
    titleHe: 'כרטיסים למסיבות חמשוש, ליינים ופסטיבלים בישראל',
    subtitleHe: 'רשימות כניסה מוזלות למסיבות בתל אביב, חיפה, ירושלים ואילת',
    ctaHe: 'לכרטיסי מסיבות',
    domain: 'nightlife_tickets',
    semanticTerms: ['מסיבה', 'מסיבות', 'חמשוש', 'פסטיבל', 'ליין', 'מועדון', 'כרטיסים'],
    slots: ['deals', 'digest'],
    cooldownHours: 18,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/party-tickets-il',
    badgeHe: 'חמשוש חם',
    isPartner: true,
    kind: 'soldier_youth',
    microTipHe: 'יוצאים חמשוש? כרטיס מוקדם חוסך גם עמידה בתור וגם חצי ממחיר הכניסה בדלת.',
  },
  {
    id: 'vpn-il',
    titleHe: 'VPN מהיר ל-Wi-Fi בהוסטלים, טיסות וסטרימינג ישראלי מחו״ל',
    subtitleHe: 'שומר על פרטיות ברשתות ציבוריות ופותח תכנים מישראל בכל מדינה',
    ctaHe: 'להטבת VPN',
    domain: 'privacy_tech',
    semanticTerms: ['vpn', 'פרטיות', 'wifi', 'הוסטל', 'חו״ל', 'סטרימינג'],
    slots: ['deals', 'passport', 'digest'],
    cooldownHours: 36,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/vpn-il',
    badgeHe: 'הטבת גלישה',
    isPartner: true,
    kind: 'soldier_youth',
    microTipHe: 'טסים לחו״ל או מתחברים ל-Wi-Fi ציבורי? VPN קליל שומר על האפליקציות והבנק בטוחים.',
  },
  {
    id: 'iherb-il',
    titleHe: 'ויטמינים, מגנזיום, חלבון וטיפוח ב-iHerb עם משלוח לישראל',
    subtitleHe: 'חוסך עשרות אחוזים על תוספי כושר, שינה וטיפוח יומיומי',
    ctaHe: 'להטבת iHerb',
    domain: 'self_care_affirmation',
    semanticTerms: ['iherb', 'ויטמינים', 'מגנזיום', 'חלבון', 'כושר', 'טיפוח', 'אימון'],
    slots: ['deals', 'digest'],
    cooldownHours: 36,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/iherb-il',
    badgeHe: 'הטבת iHerb',
    isPartner: true,
    kind: 'soldier_youth',
    microTipHe: 'טיפ מהחבר׳ה של חדר הכושר: להזמין מגנזיום וויטמינים ב-iHerb יוצא חצי מחיר מהפארם בארץ.',
  },
  // Legacy Core OS offer IDs (preserved for 100% compatibility with chatfxp-core-os)
  { id: 'cat-travel-thailand', titleHe: 'דיל טיסות ומלונות לתאילנד (בנגקוק, צ׳אנג מאי ואיים)', subtitleHe: 'השוואת טיסות נוחות, כבודה ומלונות מדורגים גבוה', ctaHe: 'לבדיקת טיסות לתאילנד', domain: 'travel_destination', destinationCountry: 'thailand', semanticTerms: ['תאילנד', 'בנגקוק', 'פוקט', 'קופנגן', 'טיול', 'טיסה'], slots: ['passport', 'deals'], cooldownHours: 24, cooldownMinutes: 18, url: 'https://example.com/aff/travel-thailand', badgeHe: 'המלצה · שותף', isPartner: true, kind: 'general' },
  { id: 'cat-travel-europe', titleHe: 'חבילות סופ״ש וטיסות ישירות לאירופה', subtitleHe: 'אתונה, ברצלונה, רומא ולונדון עם ביטול גמיש', ctaHe: 'לדילי אירופה', domain: 'travel_destination', destinationCountry: 'europe', semanticTerms: ['אירופה', 'יוון', 'אתונה', 'ברצלונה', 'רומא', 'לונדון'], slots: ['passport', 'deals'], cooldownHours: 24, cooldownMinutes: 18, url: 'https://example.com/aff/travel-europe', badgeHe: 'המלצה · שותף', isPartner: true, kind: 'general' },
  { id: 'cat-travel-japan', titleHe: 'מסלולי יפן, טיסות לטוקיו ו-eSIM מהיר', subtitleHe: 'השוואת טיסות, רכבת שינקנסן וגלישה ללא החלפת סים', ctaHe: 'להמלצות יפן', domain: 'travel_destination', destinationCountry: 'japan', semanticTerms: ['יפן', 'טוקיו', 'קיוטו', 'אוסקה', 'אסיה'], slots: ['passport', 'deals'], cooldownHours: 24, cooldownMinutes: 18, url: 'https://example.com/aff/travel-japan', badgeHe: 'המלצה · שותף', isPartner: true, kind: 'general' },
  { id: 'cat-travel-usa', titleHe: 'טיסות לארה״ב, ניו יורק והחוף המערבי', subtitleHe: 'דילים לטיסות ישירות, השכרת רכב ומלונות מומלצים', ctaHe: 'לטיסות ארה״ב', domain: 'travel_destination', destinationCountry: 'usa', semanticTerms: ['ארהב', 'ניו יורק', 'מיאמי', 'לוס אנגלס'], slots: ['passport', 'deals'], cooldownHours: 24, cooldownMinutes: 18, url: 'https://example.com/aff/travel-usa', badgeHe: 'המלצה · שותף', isPartner: true, kind: 'general' },
  { id: 'cat-travel-latam', titleHe: 'כרטיסים ומסלולים לדרום ומרכז אמריקה', subtitleHe: 'מקסיקו, קוסטה ריקה, ארגנטינה וברזיל למטיילים', ctaHe: 'למסלולי דרום אמריקה', domain: 'travel_destination', destinationCountry: 'latam', semanticTerms: ['דרום אמריקה', 'מקסיקו', 'ברזיל', 'ארגנטינה', 'פרו'], slots: ['passport', 'deals'], cooldownHours: 24, cooldownMinutes: 18, url: 'https://example.com/aff/travel-latam', badgeHe: 'המלצה · שותף', isPartner: true, kind: 'general' },
  { id: 'cat-travel-israel', titleHe: 'חופשות בארץ — אילת, ים המלח וצימרים בצפון', subtitleHe: 'מבצעי סופ״ש, ספא וטיולי טבע ברחבי ישראל', ctaHe: 'לדילים בארץ', domain: 'travel_destination', destinationCountry: 'israel', semanticTerms: ['אילת', 'ים המלח', 'צימר', 'צפון', 'ישראל'], slots: ['passport', 'deals'], cooldownHours: 24, cooldownMinutes: 18, url: 'https://example.com/aff/travel-israel', badgeHe: 'המלצה · שותף', isPartner: true, kind: 'general' },
  { id: 'cat-privacy-vpn', titleHe: 'VPN מהיר ומאובטח לגלישה פרטית בחו״ל ובארץ', subtitleHe: 'שמירה על פרטיות ברשתות Wi-Fi ציבוריות וצפייה חלקה', ctaHe: 'להטבת ה-VPN', domain: 'privacy_tech', semanticTerms: ['vpn', 'פרטיות', 'אבטחה', 'wifi'], slots: ['deals', 'digest', 'passport'], cooldownHours: 36, cooldownMinutes: 18, url: 'https://example.com/aff/vpn-privacy-deal', badgeHe: 'המלצה · שותף', isPartner: true, kind: 'general' },
  { id: 'cat-selfcare-affirmation', titleHe: 'שגרת טיפוח, ויטמינים ורווחה אישית ב-iHerb', subtitleHe: 'מוצרי טיפוח נקיים, סרומים ותוספים טבעיים בהנחה', ctaHe: 'להטבת iHerb', domain: 'self_care_affirmation', semanticTerms: ['טיפוח', 'עור', 'ויטמינים', 'iherb'], slots: ['deals', 'digest'], cooldownHours: 36, cooldownMinutes: 18, url: 'https://example.com/aff/iherb-selfcare-routine', badgeHe: 'המלצה · שותף', isPartner: true, kind: 'general' },
  { id: 'cat-fitness-recovery', titleHe: 'ציוד כושר ביתי, מגנזיום ותוספי התאוששות', subtitleHe: 'מגנזיום, חלבון איכותי ואביזרי אימון מומלצים לשגרה פעילה', ctaHe: 'לדילי הכושר', domain: 'fitness_recovery', semanticTerms: ['אימון', 'חדר כושר', 'כושר', 'מגנזיום', 'חלבון'], slots: ['deals', 'digest'], cooldownHours: 36, cooldownMinutes: 18, url: 'https://example.com/aff/fitness-recovery-gear', badgeHe: 'המלצה · שותף', isPartner: true, kind: 'general' },
  { id: 'cat-sleep-calm', titleHe: 'ערכת שינה רגועה, תה צמחים ומגנזיום לערב', subtitleHe: 'עוזרים להוריד הילוך אחרי יום עמוס ולהירדם בשקט', ctaHe: 'לערכת השינה', domain: 'sleep_calm', semanticTerms: ['שינה', 'עייף', 'לילה', 'מנוחה'], slots: ['deals', 'digest'], cooldownHours: 36, cooldownMinutes: 18, url: 'https://example.com/aff/sleep-calm-bundle', badgeHe: 'המלצה · שותף', isPartner: true, kind: 'general' },
  { id: 'cat-tech-gaming', titleHe: 'ציוד גיימינג, אוזניות ומסכים בהנחת קהילה', subtitleHe: 'אוזניות אלחוטיות, מקלדות מכניות ומסכי 144Hz מומלצים', ctaHe: 'לדילי הטק והגיימינג', domain: 'career_desk', semanticTerms: ['גיימינג', 'כרטיס מסך', 'לפטופ', 'אוזניות', 'מחשב'], slots: ['deals', 'digest'], cooldownHours: 36, cooldownMinutes: 18, url: 'https://example.com/aff/tech-gaming-deals', badgeHe: 'המלצה · שותף', isPartner: true, kind: 'general' },
];

function getIsraelDateParts(now = new Date()): { dateKey: string; dow: number; dayOfYear: number; dayOfWeekHe: string } {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jerusalem',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  });
  const parts = fmt.formatToParts(now);
  const year = Number(parts.find((p) => p.type === 'year')?.value || now.getUTCFullYear());
  const month = Number(parts.find((p) => p.type === 'month')?.value || now.getUTCMonth() + 1);
  const day = Number(parts.find((p) => p.type === 'day')?.value || now.getUTCDate());
  const wdStr = parts.find((p) => p.type === 'weekday')?.value || 'Thu';
  const dowMap: Record<string, { idx: number; he: string }> = {
    Sun: { idx: 0, he: 'יום ראשון' },
    Mon: { idx: 1, he: 'יום שני' },
    Tue: { idx: 2, he: 'יום שלישי' },
    Wed: { idx: 3, he: 'יום רביעי' },
    Thu: { idx: 4, he: 'יום חמישי' },
    Fri: { idx: 5, he: 'יום שישי' },
    Sat: { idx: 6, he: 'שבת' },
  };
  const wd = dowMap[wdStr] || { idx: now.getUTCDay(), he: 'יום חמישי' };
  const utcDay = Date.UTC(year, month - 1, day);
  const startOfYear = Date.UTC(year, 0, 1);
  const dayOfYear = Math.max(0, Math.floor((utcDay - startOfYear) / 86_400_000));
  const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { dateKey, dow: wd.idx, dayOfYear, dayOfWeekHe: wd.he };
}

function buildDailyPulseContent(now = new Date()): Omit<DailyPulseSnapshot, 'updatedAt' | 'sha256'> {
  const { dateKey, dow, dayOfYear, dayOfWeekHe } = getIsraelDateParts(now);
  const bibleQuote = DAILY_BIBLE_POOL[dayOfYear % DAILY_BIBLE_POOL.length];

  const isHamshush = dow === 4 || dow === 5 || dow === 6;
  const daysToHamshush = isHamshush ? 0 : (4 - dow + 7) % 7;
  const hamshushStatusHe = isHamshush
    ? 'החמשוש כבר כאן! זמן למסיבות, חברים, חופים ומנוחה אמיתית.'
    : daysToHamshush === 1
      ? 'מחר חמשוש! עוד פוש קטן ויוצאים לסופ״ש.'
      : `עוד ${daysToHamshush} ימים לחמשוש — מחזיקים חזק עד חמישי.`;

  const todayMs = Date.parse(`${dateKey}T00:00:00Z`);
  const nextThuMs = todayMs + daysToHamshush * 86_400_000;
  const nextThuIso = new Date(nextThuMs).toISOString().slice(0, 10);

  const upcomingHolidays: CalendarHolidayItem[] = [
    {
      id: `hamshush-${nextThuIso}`,
      nameHe: isHamshush ? 'חמשוש פעיל (חמישי–שבת)' : 'החמשוש הקרוב',
      dateIso: nextThuIso,
      daysUntil: daysToHamshush,
      kind: 'hamshush',
      vibeHe: 'יציאות, מסיבות, חברים מהבסיס והתיכון וסטים של 107.5 FM',
    },
    ...ISRAEL_UPCOMING_HOLIDAYS
      .map((h) => {
        const diff = Math.ceil((Date.parse(`${h.dateIso}T00:00:00Z`) - todayMs) / 86_400_000);
        return { ...h, daysUntil: diff };
      })
      .filter((h) => h.daysUntil >= 0)
      .slice(0, 4),
  ];

  return {
    version: 1,
    dateKey,
    bibleQuote,
    enrichedCalendar: {
      todayIso: dateKey,
      dayOfWeekHe,
      isHamshush,
      daysToHamshush,
      hamshushStatusHe,
      upcomingHolidays,
      majorLocalEvents: [...MAJOR_LOCAL_EVENTS],
    },
    mediaUpdates: DAILY_MEDIA_UPDATES,
  };
}

/**
 * Coalesced Daily Snapshot (`snapshot:daily:v1`):
 * Combines bibleQuote + enrichedCalendar + mediaUpdates into ONE KV key,
 * skipping `KV.put()` when SHA-256 metadata matches (zero extra KV writes during the day).
 */
async function refreshDailySnapshotCron(env: IngestEnv): Promise<{ snapshot: DailyPulseSnapshot; skippedWrite: boolean }> {
  const core = buildDailyPulseContent(new Date());
  const contentHash = await sha256Hex(JSON.stringify(core));
  const existing = await env.FEED_CACHE.getWithMetadata<{ sha256?: string }>(KV_DAILY_KEY);
  if (existing.metadata?.sha256 === contentHash && existing.value) {
    return { snapshot: JSON.parse(existing.value) as DailyPulseSnapshot, skippedWrite: true };
  }
  const nowIso = new Date().toISOString();
  const snapshot: DailyPulseSnapshot = { ...core, updatedAt: nowIso, sha256: contentHash };
  await env.FEED_CACHE.put(KV_DAILY_KEY, JSON.stringify(snapshot), {
    expirationTtl: 86400 * 2,
    metadata: { sha256: contentHash, dateKey: core.dateKey, updatedAt: nowIso },
  });
  return { snapshot, skippedWrite: false };
}

async function readDailySnapshotCached(env: IngestEnv, ctx: ExecutionContext): Promise<DailyPulseSnapshot> {
  const cacheUrl = new Request(`https://cache.chatfxp.internal/${KV_DAILY_KEY}`);
  const hit = await caches.default.match(cacheUrl);
  if (hit) return (await hit.json()) as DailyPulseSnapshot;

  const raw = await env.FEED_CACHE.get(KV_DAILY_KEY);
  let snap: DailyPulseSnapshot;
  if (raw) {
    snap = JSON.parse(raw) as DailyPulseSnapshot;
  } else {
    const built = buildDailyPulseContent(new Date());
    const sha = await sha256Hex(JSON.stringify(built));
    snap = { ...built, updatedAt: new Date().toISOString(), sha256: sha };
  }

  ctx.waitUntil(
    caches.default.put(
      cacheUrl,
      new Response(JSON.stringify(snap), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' },
      }),
    ),
  );
  return snap;
}

async function loadAffiliatesCached(env: IngestEnv, ctx: ExecutionContext): Promise<AffiliateOffer[]> {
  const cacheUrl = new Request(`https://cache.chatfxp.internal/${KV_AFFILIATES_KEY}`);
  const hit = await caches.default.match(cacheUrl);
  if (hit) return (await hit.json()) as AffiliateOffer[];

  let offers: AffiliateOffer[] = [...DEFAULT_AFFILIATES_CATALOG];
  try {
    const kv = env.AFFILIATES || env.FEED_CACHE;
    const raw = await kv.get(KV_AFFILIATES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AffiliateOffer[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        offers = parsed.map((o) => ({ ...o, isPartner: true as const }));
      }
    }
  } catch {
    // Fallback to built-in catalog
  }

  ctx.waitUntil(
    caches.default.put(
      cacheUrl,
      new Response(JSON.stringify(offers), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' },
      }),
    ),
  );
  return offers;
}

async function handleOfferRedirect(
  request: Request,
  env: IngestEnv,
  ctx: ExecutionContext,
  offerId: string,
): Promise<Response> {
  const url = new URL(request.url);
  const slot = (url.searchParams.get('slot') || 'micro_drop').slice(0, 32);
  const offers = await loadAffiliatesCached(env, ctx);
  const offer = offers.find((o) => o.id === offerId);
  if (!offer) {
    return cachedJson({ ok: false, error: 'Offer not found', offerId }, 0, 404);
  }

  const target = isSafeExternalUrl(offer.url);
  if (!target) {
    return cachedJson({ ok: false, error: 'Invalid offer target URL' }, 0, 500);
  }

  const cfCountry = ((request as Request & { cf?: { country?: string } }).cf?.country || 'IL').slice(0, 8);
  let refDomain = '';
  try {
    const ref = request.headers.get('Referer');
    if (ref) refDomain = new URL(ref).hostname.slice(0, 80);
  } catch {
    refDomain = '';
  }

  // Strictly anonymous click logging to D1 (zero PII, zero IP, zero userId)
  ctx.waitUntil(
    env.DB.prepare(
      `INSERT INTO partner_clicks (id, site_id, offer_id, slot, country, referrer_domain)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
      .bind(`clk-${crypto.randomUUID().slice(0, 12)}`, 'chatfxp.com', offer.id, slot, cfCountry, refDomain)
      .run()
      .catch(() => undefined),
  );

  return new Response(null, {
    status: 302,
    headers: {
      Location: target.toString(),
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

interface MegamixEpisode {
  id: string;
  title: string;
  date: string;
  pageUrl: string;
  audioUrl: string;
  streamUrl: string;
  duration?: string;
  featured?: boolean;
}

interface MegamixSnapshot {
  version: 1;
  featuredId: string;
  updatedAt: string;
  sha256: string;
  episodes: MegamixEpisode[];
}

const KV_MEGAMIXES_KEY = 'snapshot:megamixes:v1';
const FEATURED_MEGAMIX_ID = '191823';
const MEGAMIX_SHOW_URL = 'https://1075.fm/shows/%D7%9E%D7%92%D7%94-%D7%9E%D7%99%D7%A7%D7%A1';
const MEGAMIX_FEATURED_URL = 'https://1075.fm/shows/1342/episode/191823';
const MEGAMIX_FALLBACK_AUDIO = 'https://podcast.go77.link/haifa1075/megamix/170425full.mp3';

function isAllowlistedAudioHost(hostname: string): boolean {
  const h = hostname.trim().toLowerCase();
  return (
    h === '1075.fm' ||
    h.endsWith('.1075.fm') ||
    h === 'podcast.go77.link' ||
    h.endsWith('.go77.link') ||
    h === 'radiohaifa.co.il' ||
    h.endsWith('.radiohaifa.co.il')
  );
}

function isSafeExternalUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const h = parsed.hostname.toLowerCase();
    if (!h || h === 'localhost' || h.endsWith('.local') || /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || h === '[::1]') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseAllowlistedMediaUrl(raw: string): URL | null {
  const parsed = isSafeExternalUrl(raw);
  if (!parsed) return null;
  return isAllowlistedAudioHost(parsed.hostname) ? parsed : null;
}

function extractNextRscText(html: string): string {
  const parts: string[] = [];
  const re = /self\.__next_f\.push\(\[1,"((?:\\.|[^"\\])*)"\]\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    try {
      parts.push(JSON.parse(`"${m[1]}"`) as string);
    } catch {
      // Skip malformed chunk
    }
  }
  return parts.join('\n');
}

function makeMegamixEntry(ep: {
  id: string;
  title: string;
  date: string;
  audioUrl: string;
  duration?: string;
  featured?: boolean;
}): MegamixEpisode {
  return {
    id: ep.id,
    title: ep.title,
    date: ep.date,
    pageUrl: `https://1075.fm/shows/1342/episode/${encodeURIComponent(ep.id)}`,
    audioUrl: ep.audioUrl,
    streamUrl: `/api/media/stream?url=${encodeURIComponent(ep.audioUrl)}`,
    ...(ep.duration ? { duration: ep.duration } : {}),
    ...(ep.featured ? { featured: true } : {}),
  };
}

function extractMegamixEpisodes(featuredHtml: string, showHtml: string): MegamixEpisode[] {
  const featuredRsc = extractNextRscText(featuredHtml);
  const showRsc = extractNextRscText(showHtml);
  const byId = new Map<string, MegamixEpisode>();

  // 1. Extract featured episode 191823 from JSON-LD AudioObject or audio URLs
  const featuredCorpus = `${featuredRsc}\n${featuredHtml}`;
  const audioObjMatch = featuredCorpus.match(/"contentUrl"\s*:\s*"(https?:\/\/[^"]+?\.(?:mp3|m3u8|aac|m4a)(?:\?[^"]*)?)"/i)
    || featuredCorpus.match(/(https?:\/\/podcast\.go77\.link\/[^\s"'<>\\]+?\.(?:mp3|m3u8))/i);
  const featuredAudio = audioObjMatch?.[1] && parseAllowlistedMediaUrl(audioObjMatch[1])
    ? audioObjMatch[1]
    : MEGAMIX_FALLBACK_AUDIO;
  const featuredTitleMatch = featuredHtml.match(/<title[^>]*>([^<]{2,160})<\/title>/i);
  const featuredDateMatch = featuredCorpus.match(/"(?:uploadDate|datePublished)"\s*:\s*"(\d{4}-\d{2}-\d{2})/i);
  const featuredTitle = featuredTitleMatch?.[1]
    ? decodeXml(featuredTitleMatch[1]).replace(/\s*\|\s*107\.5\s*FM\s*$/i, '').trim()
    : 'מגה מיקס · פרק 191823 (107.5 FM)';
  byId.set(
    FEATURED_MEGAMIX_ID,
    makeMegamixEntry({
      id: FEATURED_MEGAMIX_ID,
      title: featuredTitle || 'מגה מיקס · פרק 191823 (107.5 FM)',
      date: featuredDateMatch?.[1] || '2025-04-17',
      audioUrl: featuredAudio,
      duration: '00:22:20',
      featured: true,
    }),
  );

  // 2. Extract all episodes from Next.js RSC payload on show index (and featured page)
  const combinedRsc = `${showRsc}\n${featuredRsc}`;
  const epRe = /"databaseId"\s*:\s*(\d+)\s*,\s*"uri"\s*:\s*"([^"]+)"\s*,\s*"title"\s*:\s*"((?:\\.|[^"\\])*)"[\s\S]{0,220}?"date"\s*:\s*"([^"]+)"[\s\S]{0,260}?"episodeAudio"\s*:\s*"(https?:\/\/[^"]+?\.(?:mp3|m3u8|aac|m4a)(?:\?[^"]*)?)"(?:[\s\S]{0,120}?"durationAudio"\s*:\s*"([^"]*)")?/gi;
  let m: RegExpExecArray | null;
  while ((m = epRe.exec(combinedRsc)) !== null && byId.size < 60) {
    const id = String(m[1]).trim();
    const audioUrl = m[5].trim();
    if (!id || !parseAllowlistedMediaUrl(audioUrl)) continue;
    if (byId.has(id)) continue;
    let title = `מגה מיקס · פרק ${id}`;
    try {
      title = JSON.parse(`"${m[3]}"`) as string;
    } catch {
      title = m[3];
    }
    const date = (m[4] || '').slice(0, 10);
    const duration = m[6] || undefined;
    byId.set(
      id,
      makeMegamixEntry({
        id,
        title: title.trim() || `מגה מיקס · פרק ${id}`,
        date,
        audioUrl,
        duration,
        featured: id === FEATURED_MEGAMIX_ID,
      }),
    );
  }

  const featured = byId.get(FEATURED_MEGAMIX_ID)!;
  const rest = Array.from(byId.values())
    .filter((e) => e.id !== FEATURED_MEGAMIX_ID)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return [featured, ...rest];
}

async function fetchMegamixHtml(url: string): Promise<string> {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'he-IL,he;q=0.9,en;q=0.8',
      },
      signal: AbortSignal.timeout(5500),
    });
    if (!res.ok) return '';
    return await readBoundedText(res, 300_000);
  } catch {
    return '';
  }
}

async function getMegamixesSnapshot(env: IngestEnv, ctx: ExecutionContext): Promise<MegamixSnapshot> {
  const cacheUrl = new Request(`https://cache.chatfxp.internal/${KV_MEGAMIXES_KEY}`);
  const hit = await caches.default.match(cacheUrl);
  if (hit) return (await hit.json()) as MegamixSnapshot;

  const kvRaw = await env.FEED_CACHE.get(KV_MEGAMIXES_KEY);
  if (kvRaw) {
    const parsed = JSON.parse(kvRaw) as MegamixSnapshot;
    if (Array.isArray(parsed.episodes) && parsed.episodes.length > 0) {
      ctx.waitUntil(
        caches.default.put(
          cacheUrl,
          new Response(kvRaw, {
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'public, max-age=1800, stale-while-revalidate=7200',
            },
          }),
        ),
      );
      return parsed;
    }
  }

  const [featuredHtml, showHtml] = await Promise.all([
    fetchMegamixHtml(MEGAMIX_FEATURED_URL),
    fetchMegamixHtml(MEGAMIX_SHOW_URL),
  ]);
  const episodes = extractMegamixEpisodes(featuredHtml, showHtml);
  const contentHash = await sha256Hex(JSON.stringify(episodes.map((e) => `${e.id}|${e.audioUrl}`)));
  const nowIso = new Date().toISOString();
  const snap: MegamixSnapshot = {
    version: 1,
    featuredId: FEATURED_MEGAMIX_ID,
    updatedAt: nowIso,
    sha256: contentHash,
    episodes,
  };

  ctx.waitUntil(
    (async () => {
      const existing = await env.FEED_CACHE.getWithMetadata<{ sha256?: string }>(KV_MEGAMIXES_KEY);
      if (existing.metadata?.sha256 !== contentHash || !existing.value) {
        await env.FEED_CACHE.put(KV_MEGAMIXES_KEY, JSON.stringify(snap), {
          expirationTtl: 7200,
          metadata: { sha256: contentHash, updatedAt: nowIso },
        });
      }
      await caches.default.put(
        cacheUrl,
        new Response(JSON.stringify(snap), {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=1800, stale-while-revalidate=7200',
          },
        }),
      );
    })().catch(() => undefined),
  );

  return snap;
}

async function handleMegamixStreamProxy(request: Request, url: URL): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        'Access-Control-Allow-Headers': 'Range, If-Range',
        'Access-Control-Max-Age': '86400',
      },
    });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return cachedJson({ ok: false, error: 'Method not allowed' }, 0, 405);
  }

  const rawTarget = (url.searchParams.get('url') || '').trim();
  if (!rawTarget) {
    return cachedJson({ ok: false, error: 'Missing url parameter' }, 0, 400);
  }
  const target = parseAllowlistedMediaUrl(rawTarget);
  if (!target) {
    return new Response(JSON.stringify({ ok: false, error: 'Audio host not allowlisted' }), {
      status: 403,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  const forwardHeaders = new Headers({
    'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36',
    Accept: '*/*',
  });
  const rangeHeader = request.headers.get('Range');
  if (rangeHeader) forwardHeaders.set('Range', rangeHeader);
  const ifRange = request.headers.get('If-Range');
  if (ifRange) forwardHeaders.set('If-Range', ifRange);

  const upstream = await fetch(target.toString(), {
    method: request.method,
    headers: forwardHeaders,
    redirect: 'follow',
  });

  if (upstream.url && !parseAllowlistedMediaUrl(upstream.url)) {
    return new Response(JSON.stringify({ ok: false, error: 'Redirect target not allowlisted' }), {
      status: 403,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  const respHeaders = new Headers();
  respHeaders.set('Content-Type', upstream.headers.get('Content-Type') || 'audio/mpeg');
  const passthrough = ['Content-Length', 'Content-Range', 'ETag', 'Last-Modified'];
  for (const h of passthrough) {
    const v = upstream.headers.get(h);
    if (v) respHeaders.set(h, v);
  }
  respHeaders.set('Accept-Ranges', upstream.headers.get('Accept-Ranges') || 'bytes');
  respHeaders.set('Cache-Control', 'public, max-age=3600');
  respHeaders.set('Access-Control-Allow-Origin', '*');
  respHeaders.set('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges');

  return new Response(request.method === 'HEAD' ? null : upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: respHeaders,
  });
}

function cachedJson(data: unknown, maxAge = 300, status = 200, swr?: number): Response {
  const cc = maxAge > 0 ? `public, max-age=${maxAge}, stale-while-revalidate=${swr ?? maxAge * 2}` : 'no-store';
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cc,
    },
  });
}

export default {
  async fetch(request: Request, env: IngestEnv, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/health' || path === '/api/health') {
      return cachedJson({ ok: true, service: 'chatfxp-ingest', ts: new Date().toISOString() }, 0);
    }

    // 107.5 FM Megamix Episode Extractor: GET /api/media/megamixes
    if (path === '/api/media/megamixes' && request.method === 'GET') {
      const snap = await getMegamixesSnapshot(env, ctx);
      return new Response(
        JSON.stringify({
          ok: true,
          featuredId: snap.featuredId,
          count: snap.episodes.length,
          updatedAt: snap.updatedAt,
          episodes: snap.episodes,
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=1800, stale-while-revalidate=7200',
            'Access-Control-Allow-Origin': '*',
          },
        },
      );
    }

    // CORS-Safe Audio Stream Proxy (Range-capable): GET/HEAD/OPTIONS /api/media/stream?url=...
    if (path === '/api/media/stream') {
      return handleMegamixStreamProxy(request, url);
    }

    // Hidden Easter-Egg & Affiliate 302 Router: GET /go/:offerId
    const goSingleMatch = path.match(/^\/go\/([^/]+)\/?$/);
    if (goSingleMatch && request.method === 'GET') {
      return handleOfferRedirect(request, env, ctx, decodeURIComponent(goSingleMatch[1]));
    }

    // Daily Coalesced Pulse: bibleQuote + enrichedCalendar + mediaUpdates (Edge Cached 5m / SWR 1h)
    if (path === '/api/daily-pulse' && request.method === 'GET') {
      const snap = await readDailySnapshotCached(env, ctx);
      return cachedJson({ ok: true, ...snap }, 300, 200, 3600);
    }

    // Natural Hebrew Micro-Drops / Easter Eggs linked to /go/:offerId (Edge Cached 5m / SWR 1h)
    if (path === '/api/micro-drops' && request.method === 'GET') {
      const reqCount = Math.min(5, Math.max(3, Number(url.searchParams.get('count')) || 5));
      const kindFilter = (url.searchParams.get('kind') || 'all').toLowerCase();
      const offers = await loadAffiliatesCached(env, ctx);
      const featured = offers.filter((o) => {
        if (kindFilter === 'easter_egg') return o.kind === 'easter_egg';
        if (kindFilter === 'soldier_youth') return o.kind === 'soldier_youth';
        return o.kind === 'easter_egg' || o.kind === 'soldier_youth';
      });
      const pool = featured.length > 0 ? featured : offers;
      const eggs = pool.filter((o) => o.kind === 'easter_egg');
      const youth = pool.filter((o) => o.kind === 'soldier_youth');
      const hourSlot = Math.floor(Date.now() / 3_600_000);
      const pick = <T,>(arr: T[], n: number, offset: number): T[] => {
        if (arr.length === 0 || n <= 0) return [];
        const out: T[] = [];
        for (let i = 0; i < Math.min(n, arr.length); i++) {
          out.push(arr[(offset + i) % arr.length]);
        }
        return out;
      };
      const selected = kindFilter === 'all' && eggs.length > 0 && youth.length > 0
        ? [...pick(eggs, Math.min(2, reqCount), hourSlot), ...pick(youth, Math.max(1, reqCount - 2), hourSlot)]
        : pick(pool, reqCount, hourSlot);

      const drops = selected.slice(0, reqCount).map((o) => ({
        id: `drop-${o.id}`,
        offerId: o.id,
        kind: o.kind || 'general',
        badgeHe: o.badgeHe || 'טיפ מהחבר׳ה',
        titleHe: o.titleHe,
        tipHe: o.microTipHe || o.subtitleHe,
        ctaHe: o.ctaHe,
        goUrl: `/go/${encodeURIComponent(o.id)}?slot=micro_drop`,
        isPartner: true as const,
      }));
      return cachedJson({ ok: true, updatedAt: new Date().toISOString(), count: drops.length, drops }, 300, 200, 3600);
    }

    // Authenticated manual ingestion trigger
    if (path === '/api/ingest/trigger' && request.method === 'POST') {
      const secret = env.CLOUDFLARE_WORKER_SECRET || '';
      const auth = request.headers.get('Authorization') || '';
      if (!secret || auth !== `Bearer ${secret}`) {
        return cachedJson({ ok: false, error: 'Unauthorized' }, 0, 401);
      }
      const [feeds, markets, daily, memeTopics] = await Promise.all([
        refreshFeedsCron(env),
        refreshMarketsCron(env),
        refreshDailySnapshotCron(env),
        refreshMemeTopicsCron(env),
      ]);
      // Purge edge cache for markets so fresh quotes are immediately visible
      await caches.default.delete(new Request(`https://cache.chatfxp.internal/${KV_MARKETS_KEY}`)).catch(() => false);
      return cachedJson({
        ok: true,
        feeds,
        marketsSkippedWrite: markets.skippedWrite,
        marketsUpdatedAt: markets.snapshot.updatedAt,
        dailySkippedWrite: daily.skippedWrite,
        dailyDateKey: daily.snapshot.dateKey,
        memeTopics: {
          count: memeTopics.count,
          source: memeTopics.source,
          skippedWrite: memeTopics.skippedWrite,
          topics: memeTopics.topics,
        },
      }, 0);
    }

    if (path === '/api/ingest/meme-topics' && request.method === 'GET') {
      const raw = await env.FEED_CACHE.get(KV_MEME_TOPICS_KEY);
      if (raw) {
        return cachedJson({ ok: true, ...(JSON.parse(raw) as MemeTopicsSnapshot) }, 600);
      }
      const fresh = await refreshMemeTopicsCron(env);
      return cachedJson({ ok: true, version: 1, updatedAt: new Date().toISOString(), topics: fresh.topics }, 600);
    }

    // RSS endpoints
    if (path === '/api/rss/live-sources') {
      const snap = await readFeedSnapshotCached('il', env, ctx);
      return cachedJson({ ok: true, source: 'worker_rss', updatedAt: snap.updatedAt, sources: IL_RSS_SOURCES, items: snap.items });
    }
    if (path === '/api/rss/vertical-sparks') {
      const snap = await readFeedSnapshotCached('il', env, ctx);
      return cachedJson({ ok: true, updatedAt: snap.updatedAt, sparks: snap.items.slice(0, 8) });
    }
    if (path === '/api/rss' || path.startsWith('/api/rss/')) {
      const slug = path === '/api/rss' ? (url.searchParams.get('topic') || '').toLowerCase() : path.slice('/api/rss/'.length).toLowerCase();
      const snap = await readFeedSnapshotCached(slug === 'global' ? 'global' : 'il', env, ctx);
      const filtered = slug && slug !== 'all' && slug !== 'global' && slug !== 'news'
        ? snap.items.filter((i) => i.category.includes(slug === 'tech' ? 'טכנו' : slug === 'economy' ? 'כלכל' : slug === 'culture' ? 'תרבות' : ''))
        : snap.items;
      return cachedJson({ ok: true, slug: slug || 'all', source: 'worker_rss', updatedAt: snap.updatedAt, items: filtered.length > 0 ? filtered : snap.items });
    }

    // Markets & Pulse
    if (path === '/api/markets/trending' || path === '/api/broker/markets' || path === '/api/stocks/quotes') {
      const m = await readMarketsSnapshotCached(env, ctx);
      const stocks = (m.stocks?.length ? m.stocks : getFallbackStocks()).map((q) => ({
        ...q,
        changePct: typeof q.changePct === 'number' ? q.changePct : q.changePct24h,
        source: q.source || 'kv_cache',
      }));
      const crypto = (m.crypto?.length ? m.crypto : getFallbackCrypto()).map((q) => ({
        ...q,
        changePct: typeof q.changePct === 'number' ? q.changePct : q.changePct24h,
        source: q.source || 'kv_cache',
      }));
      const quotes = [...stocks, ...crypto];
      return cachedJson({ ok: true, updatedAt: m.updatedAt, quotes, items: quotes, stocks, crypto }, 300, 200, 1800);
    }
    if (path === '/api/israel-pulse') {
      const [il, m] = await Promise.all([readFeedSnapshotCached('il', env, ctx), readMarketsSnapshotCached(env, ctx)]);
      const fxOnly = m.stocks.filter((s) => s.currency === 'ILS');
      return cachedJson({ ok: true, updatedAt: il.updatedAt, headlines: il.items.slice(0, 6), fx: fxOnly.length ? fxOnly : m.stocks.slice(0, 2), crypto: m.crypto.slice(0, 3) });
    }

    // Horoscope, Tarot, Pasuk, Parasha, Bar Mitzvah
    if (path === '/api/horoscope') {
      return cachedJson({ ok: true, date: new Date().toISOString().slice(0, 10), source: 'chatfxp-edge', signs: HOROSCOPE_SIGNS }, 1800);
    }
    if (path === '/api/tarot/daily') {
      return cachedJson({ ok: true, date: new Date().toISOString().slice(0, 10), cardNameHe: 'הכוכב', affirmationHe: 'בהירות, תקווה והשראה מלוות את הצעדים הבאים שלך.', elementHe: 'אוויר' }, 3600);
    }
    if (path === '/api/pasuk/daily') {
      const daily = await readDailySnapshotCached(env, ctx);
      return cachedJson({ ok: true, date: daily.dateKey, ...daily.bibleQuote }, 3600);
    }
    if (path === '/api/parasha') {
      return cachedJson({ ok: true, source: 'chatfxp-edge', updatedAt: new Date().toISOString(), parashaHe: 'פרשת השבוע', note: 'זמני כניסת שבת ופרשת השבוע מתעדכנים אוטומטית לפי מיקום המשתמש.' }, 3600);
    }
    if (path === '/api/barmitzvah-calc') {
      const dateStr = (url.searchParams.get('date') || url.searchParams.get('dob') || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return cachedJson({ ok: false, error: 'נדרש פרמטר date בפורמט YYYY-MM-DD' }, 0, 400);
      }
      const d = new Date(`${dateStr}T00:00:00Z`);
      const bm = new Date(Date.UTC(d.getUTCFullYear() + 13, d.getUTCMonth(), d.getUTCDate()));
      return cachedJson({ ok: true, birthDate: dateStr, gregorianDob: dateStr, barMitzvahGregorian: bm.toISOString().slice(0, 10), barMitzvahGregorianDateHe: bm.toISOString().slice(0, 10), live: true, note: 'תאריך אזרחי מקורב; לאימות עברי מדויק יש להצליב מול לוח שנה עברי.' }, 3600);
    }

    // Geek & Broker
    if (path === '/api/geek-live') {
      return cachedJson({
        ok: true,
        rocketsLive: true,
        launches: [
          { name: 'Starship / Falcon 9 Mission Window', provider: 'SpaceX', windowUtc: new Date(Date.now() + 3 * 86400_000).toISOString(), pad: 'Cape Canaveral' },
        ],
        source: 'chatfxp-edge-cache',
      }, 900);
    }
    if (path === '/api/broker/live' || path === '/api/broker/trends' || path === '/api/broker/forecast') {
      const [il, m] = await Promise.all([readFeedSnapshotCached('il', env, ctx), readMarketsSnapshotCached(env, ctx)]);
      return cachedJson({ ok: true, endpoint: path, updatedAt: il.updatedAt, trends: il.items.slice(0, 8), markets: m.stocks });
    }
    if (path === '/api/broker/dating-quiz-bio' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as { name?: string; vibe?: string; interests?: string[] };
      const vibe = String(body.vibe || 'ספונטני ואמיתי').slice(0, 40);
      const interests = Array.isArray(body.interests) ? body.interests.slice(0, 3).join(', ') : 'מוזיקה, קפה וטיולים';
      return cachedJson({ ok: true, bio: `חובב/ת ${interests}, בווייב ${vibe}. מחפש/ת חיבור אמיתי, שיחה טובה והרבה צחוק.`, source: 'edge-template' }, 0);
    }

    // Link Preview (SSRF-safe OpenGraph fetch + Edge Cache)
    if (path === '/api/link-preview') {
      const rawUrl = request.method === 'POST'
        ? String(((await request.json().catch(() => ({}))) as { url?: string }).url || '')
        : (url.searchParams.get('url') || '');
      const parsed = isSafeExternalUrl(rawUrl);
      if (!parsed) return cachedJson({ ok: false, error: 'כתובת URL לא תקינה או אסורה.' }, 0, 400);

      const cacheReq = new Request(`https://cache.chatfxp.internal/og:${encodeURIComponent(parsed.toString())}`);
      const hit = await caches.default.match(cacheReq);
      if (hit) return hit;

      const domain = parsed.hostname.replace(/^www\./i, '');
      let title = domain;
      let description = `קישור משותף מתוך ${domain}`;
      let imageUrl = '';
      try {
        const res = await fetch(parsed.toString(), {
          headers: { 'User-Agent': 'chatfxp-link-preview/1.0' },
          signal: AbortSignal.timeout(3000),
          redirect: 'manual',
        });
        if (res.ok && (res.headers.get('content-type') || '').includes('text/html')) {
          const html = await readBoundedText(res, 65_536);
          const ogTitle = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']{1,160})["']/i)
            || html.match(/<title[^>]*>([^<]{1,160})<\/title>/i);
          const ogDesc = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']{1,240})["']/i)
            || html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{1,240})["']/i);
          const ogImg = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']{1,400})["']/i);
          if (ogTitle?.[1]) title = decodeXml(ogTitle[1]);
          if (ogDesc?.[1]) description = decodeXml(ogDesc[1]);
          if (ogImg?.[1] && isSafeExternalUrl(ogImg[1])) imageUrl = ogImg[1];
        }
      } catch {
        // Return clean domain fallback
      }
      const resp = cachedJson({ ok: true, url: parsed.toString(), domain, siteName: domain, title, description, imageUrl, source: 'edge' }, 1800);
      ctx.waitUntil(caches.default.put(cacheReq, resp.clone()));
      return resp;
    }

    // Subsite catalogs & audio
    if (path === '/api/nightlife/laila-cities') {
      return cachedJson({ ok: true, cities: LAILA_CITIES }, 1800);
    }
    if (path.startsWith('/api/nightlife/laila-city/')) {
      const slug = path.slice('/api/nightlife/laila-city/'.length).toLowerCase();
      const city = LAILA_CITIES.find((c) => c.slug === slug);
      if (!city) return cachedJson({ ok: false, error: 'עיר לא נמצאה' }, 0, 404);
      return cachedJson({ ok: true, city }, 1800);
    }
    if (path === '/api/schoolsux/catalog') {
      return cachedJson({ ok: true, items: SCHOOLSUX_CATALOG }, 1800);
    }
    if (path.startsWith('/api/schoolsux/item/')) {
      const id = path.slice('/api/schoolsux/item/'.length);
      const item = SCHOOLSUX_CATALOG.find((x) => x.id === id);
      if (!item) return cachedJson({ ok: false, error: 'פריט לא נמצא' }, 0, 404);
      return cachedJson({ ok: true, item }, 1800);
    }
    if (path === '/api/audio/trending-hebrew' || path === '/api/audio/podcast-episodes' || path === '/api/audio/youtube-feed') {
      return cachedJson({ ok: true, source: 'chatfxp-edge', items: [] }, 600);
    }
    if (path === '/api/audio/verify-media') {
      const mediaUrl = url.searchParams.get('url') || '';
      const valid = Boolean(isSafeExternalUrl(mediaUrl));
      return cachedJson({ ok: valid, safe: valid, url: mediaUrl }, 300, valid ? 200 : 400);
    }
    if (path === '/api/youtube/safe-resolve') {
      const input = (url.searchParams.get('url') || url.searchParams.get('input') || '').trim();
      const m = input.match(/(?:v=|youtu\.be\/|shorts\/)([a-zA-Z0-9_-]{11})/);
      if (!m) return cachedJson({ ok: false, error: 'לא זוהה מזהה סרטון YouTube' }, 0, 400);
      return cachedJson({ ok: true, videoId: m[1], embedUrl: `https://www.youtube-nocookie.com/embed/${m[1]}` }, 1800);
    }

    return cachedJson({ ok: false, error: `Unknown ingest route: ${path}` }, 0, 404);
  },

  async scheduled(controller: ScheduledController, env: IngestEnv, ctx: ExecutionContext): Promise<void> {
    if (controller.cron === '*/20 * * * *') {
      ctx.waitUntil(Promise.all([refreshFeedsCron(env), refreshMemeTopicsCron(env)]));
    } else if (controller.cron === '*/30 * * * *') {
      ctx.waitUntil(Promise.all([refreshMarketsCron(env), refreshDailySnapshotCron(env)]));
    } else {
      ctx.waitUntil(Promise.all([refreshFeedsCron(env), refreshMarketsCron(env), refreshDailySnapshotCron(env), refreshMemeTopicsCron(env)]));
    }
  },
} satisfies ExportedHandler<IngestEnv>;
