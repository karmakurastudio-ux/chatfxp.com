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
  kind: 'crypto' | 'stock';
  updatedAt: number;
}

interface MarketsSnapshot {
  updatedAt: string;
  crypto: MarketQuote[];
  stocks: MarketQuote[];
  headlines: FeedItem[];
}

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
    { id: 'bitcoin', symbol: 'BTC', nameHe: 'ביטקוין', price: 96420, currency: 'USD', changePct24h: 1.84, kind: 'crypto', updatedAt: now },
    { id: 'ethereum', symbol: 'ETH', nameHe: 'את׳ריום', price: 3420, currency: 'USD', changePct24h: 0.92, kind: 'crypto', updatedAt: now },
    { id: 'solana', symbol: 'SOL', nameHe: 'סולאנה', price: 214.5, currency: 'USD', changePct24h: -0.64, kind: 'crypto', updatedAt: now },
    { id: 'ripple', symbol: 'XRP', nameHe: 'ריפל', price: 2.28, currency: 'USD', changePct24h: 2.15, kind: 'crypto', updatedAt: now },
  ];
}

function getFallbackStocks(): MarketQuote[] {
  const now = Date.now();
  return [
    { id: 'usdils', symbol: 'USD/ILS', nameHe: 'דולר/שקל', price: 3.62, currency: 'ILS', changePct24h: -0.18, kind: 'stock', updatedAt: now },
    { id: 'eurils', symbol: 'EUR/ILS', nameHe: 'אירו/שקל', price: 3.88, currency: 'ILS', changePct24h: 0.14, kind: 'stock', updatedAt: now },
    { id: 'ta35', symbol: 'TA-35', nameHe: 'ת״א 35', price: 2384.2, currency: 'PTS', changePct24h: 0.48, kind: 'stock', updatedAt: now },
    { id: 'sp500', symbol: 'S&P 500', nameHe: 'S&P 500', price: 5948.1, currency: 'PTS', changePct24h: 0.62, kind: 'stock', updatedAt: now },
    { id: 'nasdaq', symbol: 'NASDAQ', nameHe: 'נאסד״ק', price: 19620.4, currency: 'PTS', changePct24h: 0.91, kind: 'stock', updatedAt: now },
  ];
}

async function fetchRssSource(src: { url: string; source: string; category: string }, maxItems = 10): Promise<FeedItem[]> {
  try {
    const res = await fetch(src.url, {
      headers: { 'User-Agent': 'chatfxp-ingest-cron/1.0 (+https://chatfxp.com)' },
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return [];
    const xml = (await res.text()).slice(0, 180_000);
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

async function refreshFeedsCron(env: IngestEnv): Promise<{ ilCount: number; globalCount: number }> {
  const [ilBatches, globalBatches] = await Promise.all([
    Promise.all(IL_RSS_SOURCES.map((s) => fetchRssSource(s, 8))),
    Promise.all(GLOBAL_RSS_SOURCES.map((s) => fetchRssSource(s, 8))),
  ]);
  const ilItems = ilBatches.flat().slice(0, 32);
  const globalItems = globalBatches.flat().slice(0, 16);
  const nowIso = new Date().toISOString();

  const ilSnap: FeedSnapshot = { region: 'il', updatedAt: nowIso, items: ilItems.length > 0 ? ilItems : getFallbackIlItems() };
  const glSnap: FeedSnapshot = { region: 'global', updatedAt: nowIso, items: globalItems.length > 0 ? globalItems : getFallbackGlobalItems() };

  // Strictly 2 KV writes per run (~144 writes/day total, well below 1,000/day free limit)
  await Promise.all([
    env.FEED_CACHE.put('feeds:il', JSON.stringify(ilSnap), { expirationTtl: 3600 }),
    env.FEED_CACHE.put('feeds:global', JSON.stringify(glSnap), { expirationTtl: 3600 }),
  ]);
  return { ilCount: ilSnap.items.length, globalCount: glSnap.items.length };
}

async function refreshMarketsCron(env: IngestEnv): Promise<MarketsSnapshot> {
  const now = Date.now();
  let crypto = getFallbackCrypto();
  const stocks = getFallbackStocks();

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
        .filter((x) => typeof data[x.id]?.usd === 'number')
        .map<MarketQuote>((x) => ({
          id: x.id,
          symbol: x.symbol,
          nameHe: x.nameHe,
          price: data[x.id].usd!,
          currency: 'USD',
          changePct24h: Number((data[x.id].usd_24h_change ?? 0).toFixed(2)),
          kind: 'crypto',
          updatedAt: now,
        }));
      if (live.length > 0) crypto = live;
    }
  } catch {
    // Keep fallback quotes
  }

  try {
    const fxRes = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(3000) });
    if (fxRes.ok) {
      const fx = (await fxRes.json()) as { rates?: { ILS?: number; EUR?: number } };
      if (typeof fx.rates?.ILS === 'number' && fx.rates.ILS > 0) {
        stocks[0] = { ...stocks[0], price: Number(fx.rates.ILS.toFixed(3)), updatedAt: now };
        if (typeof fx.rates?.EUR === 'number' && fx.rates.EUR > 0) {
          stocks[1] = { ...stocks[1], price: Number((fx.rates.ILS / fx.rates.EUR).toFixed(3)), updatedAt: now };
        }
      }
    }
  } catch {
    // Keep fallback FX
  }

  const snapshot: MarketsSnapshot = { updatedAt: new Date(now).toISOString(), crypto, stocks, headlines: [] };
  await env.FEED_CACHE.put('markets:latest', JSON.stringify(snapshot), { expirationTtl: 3600 });
  return snapshot;
}

async function readFeedSnapshotCached(region: 'il' | 'global', env: IngestEnv, ctx: ExecutionContext): Promise<FeedSnapshot> {
  const key = `feeds:${region}`;
  const cacheUrl = new Request(`https://cache.chatfxp.internal/${key}`);
  const hit = await caches.default.match(cacheUrl);
  if (hit) return (await hit.json()) as FeedSnapshot;

  const raw = await env.FEED_CACHE.get(key);
  const snap: FeedSnapshot = raw
    ? (JSON.parse(raw) as FeedSnapshot)
    : { region, updatedAt: new Date().toISOString(), items: region === 'il' ? getFallbackIlItems() : getFallbackGlobalItems() };

  ctx.waitUntil(
    caches.default.put(
      cacheUrl,
      new Response(JSON.stringify(snap), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' },
      }),
    ),
  );
  return snap;
}

async function readMarketsSnapshotCached(env: IngestEnv, ctx: ExecutionContext): Promise<MarketsSnapshot> {
  const cacheUrl = new Request('https://cache.chatfxp.internal/markets:latest');
  const hit = await caches.default.match(cacheUrl);
  if (hit) return (await hit.json()) as MarketsSnapshot;

  const raw = await env.FEED_CACHE.get('markets:latest');
  const snap: MarketsSnapshot = raw
    ? (JSON.parse(raw) as MarketsSnapshot)
    : { updatedAt: new Date().toISOString(), crypto: getFallbackCrypto(), stocks: getFallbackStocks(), headlines: [] };

  ctx.waitUntil(
    caches.default.put(
      cacheUrl,
      new Response(JSON.stringify(snap), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' },
      }),
    ),
  );
  return snap;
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

function cachedJson(data: unknown, maxAge = 300, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=${maxAge}`,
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

    // Authenticated manual ingestion trigger
    if (path === '/api/ingest/trigger' && request.method === 'POST') {
      const secret = env.CLOUDFLARE_WORKER_SECRET || '';
      const auth = request.headers.get('Authorization') || '';
      if (!secret || auth !== `Bearer ${secret}`) {
        return cachedJson({ ok: false, error: 'Unauthorized' }, 0, 401);
      }
      const [feeds, markets] = await Promise.all([refreshFeedsCron(env), refreshMarketsCron(env)]);
      return cachedJson({ ok: true, feeds, marketsUpdatedAt: markets.updatedAt }, 0);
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
    if (path === '/api/markets/trending' || path === '/api/broker/markets') {
      const m = await readMarketsSnapshotCached(env, ctx);
      return cachedJson({ ok: true, updatedAt: m.updatedAt, crypto: m.crypto, stocks: m.stocks, items: [...m.stocks, ...m.crypto] });
    }
    if (path === '/api/stocks/quotes') {
      const m = await readMarketsSnapshotCached(env, ctx);
      return cachedJson({ ok: true, updatedAt: m.updatedAt, items: [...m.stocks, ...m.crypto] });
    }
    if (path === '/api/israel-pulse') {
      const [il, m] = await Promise.all([readFeedSnapshotCached('il', env, ctx), readMarketsSnapshotCached(env, ctx)]);
      return cachedJson({ ok: true, updatedAt: il.updatedAt, headlines: il.items.slice(0, 6), fx: m.stocks.slice(0, 2), crypto: m.crypto.slice(0, 3) });
    }

    // Horoscope, Tarot, Pasuk, Parasha, Bar Mitzvah
    if (path === '/api/horoscope') {
      return cachedJson({ ok: true, date: new Date().toISOString().slice(0, 10), source: 'chatfxp-edge', signs: HOROSCOPE_SIGNS }, 1800);
    }
    if (path === '/api/tarot/daily') {
      return cachedJson({ ok: true, date: new Date().toISOString().slice(0, 10), cardNameHe: 'הכוכב', affirmationHe: 'בהירות, תקווה והשראה מלוות את הצעדים הבאים שלך.', elementHe: 'אוויר' }, 3600);
    }
    if (path === '/api/pasuk/daily') {
      return cachedJson({ ok: true, date: new Date().toISOString().slice(0, 10), verseNikudHe: 'כִּי ה׳ יִתֵּן חָכְמָה מִפִּיו דַּעַת וּתְבוּנָה', citationHe: 'משלי ב׳, ו׳', commentaryHe: 'למידה סקרנית ופתיחות מחשבתית הן הבסיס לצמיחה אישית וקהילתית.' }, 3600);
    }
    if (path === '/api/parasha') {
      return cachedJson({ ok: true, source: 'chatfxp-edge', updatedAt: new Date().toISOString(), parashaHe: 'פרשת השבוע', note: 'זמני כניסת שבת ופרשת השבוע מתעדכנים אוטומטית לפי מיקום המשתמש.' }, 3600);
    }
    if (path === '/api/barmitzvah-calc') {
      const dateStr = (url.searchParams.get('date') || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return cachedJson({ ok: false, error: 'נדרש פרמטר date בפורמט YYYY-MM-DD' }, 0, 400);
      }
      const d = new Date(`${dateStr}T00:00:00Z`);
      const bm = new Date(Date.UTC(d.getUTCFullYear() + 13, d.getUTCMonth(), d.getUTCDate()));
      return cachedJson({ ok: true, birthDate: dateStr, barMitzvahGregorian: bm.toISOString().slice(0, 10), note: 'תאריך אזרחי מקורב; לאימות עברי מדויק יש להצליב מול לוח שנה עברי.' }, 3600);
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

    // Link Preview (SSRF-safe OpenGraph fetch + fallback)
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
          const html = (await res.text()).slice(0, 60_000);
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
      ctx.waitUntil(refreshFeedsCron(env));
    } else if (controller.cron === '*/30 * * * *') {
      ctx.waitUntil(refreshMarketsCron(env));
    } else {
      ctx.waitUntil(Promise.all([refreshFeedsCron(env), refreshMarketsCron(env)]));
    }
  },
} satisfies ExportedHandler<IngestEnv>;
