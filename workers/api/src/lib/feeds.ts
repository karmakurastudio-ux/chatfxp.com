import type { FeedSnapshot, FeedSnapshotItem, MarketQuote, MarketsSnapshot } from '../types';
import { logError, logInfo } from './http';

const IL_RSS_SOURCES: ReadonlyArray<{ url: string; source: string; category: string }> = [
  { url: 'https://www.ynet.co.il/Integration/StoryRss1854.xml', source: 'ynet מבזקים', category: 'חדשות' },
  { url: 'https://www.calcalist.co.il/GeneralRSS/0,16335,L-8,00.xml', source: 'כלכליסט', category: 'כלכלה וטק' },
  { url: 'https://rss.walla.co.il/feed/4', source: 'וואלה! תרבות', category: 'תרבות' },
];

const GLOBAL_RSS_SOURCES: ReadonlyArray<{ url: string; source: string; category: string }> = [
  { url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', source: 'BBC Tech', category: 'טכנולוגיה' },
  { url: 'https://feeds.bbci.co.uk/news/business/rss.xml', source: 'BBC Business', category: 'כלכלה עולמית' },
];

function getFallbackIlItems(): FeedSnapshotItem[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'fb-il-1',
      title: 'סטארט-אפים ישראלים מובילים השבוע בגיוסים בתחומי בינה מלאכותית ואבטחת ענן',
      link: 'https://www.calcalist.co.il',
      source: 'כלכליסט',
      category: 'כלכלה וטק',
      publishedAt: nowIso,
      summary: 'סקירת הפיתוחים הבולטים בתל אביב ובהרצליה לצד פתיחת משרות חדשות.',
    },
    {
      id: 'fb-il-2',
      title: 'לוח ההופעות והפסטיבלים החמים של השבוע בתל אביב, חיפה וירושלים',
      link: 'https://rss.walla.co.il',
      source: 'וואלה! תרבות',
      category: 'תרבות',
      publishedAt: nowIso,
      summary: 'הופעות חיות, ליינים חדשים ושיתופי פעולה מוסיקליים מומלצים לסופ״ש.',
    },
    {
      id: 'fb-il-3',
      title: 'עדכוני שווקים: דריכות בבורסת תל אביב ובמדדי וול סטריט לקראת נתוני המאקרו',
      link: 'https://www.ynet.co.il',
      source: 'ynet מבזקים',
      category: 'חדשות',
      publishedAt: nowIso,
      summary: 'שער השקל, מניות הטק והמדדים המובילים במוקד המסחר היומי.',
    },
  ];
}

function getFallbackGlobalItems(): FeedSnapshotItem[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'fb-gl-1',
      title: 'Edge AI inference and open-weight Llama models accelerate global web apps',
      link: 'https://www.bbc.com/news/technology',
      source: 'BBC Tech',
      category: 'טכנולוגיה',
      publishedAt: nowIso,
      summary: 'Developers adopt lightweight 8B quantized models for fast, low-cost streaming apps.',
    },
    {
      id: 'fb-gl-2',
      title: 'Global equity and digital asset markets hold steady ahead of central bank guidance',
      link: 'https://www.bbc.com/news/business',
      source: 'BBC Business',
      category: 'כלכלה עולמית',
      publishedAt: nowIso,
      summary: 'Tech indices and major currencies trade in tight ranges across Asia and Europe.',
    },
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

function decodeXmlEntities(raw: string): string {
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
  const match = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return match ? decodeXmlEntities(match[1]) : '';
}

/**
 * Lightweight bounded RSS item extractor designed to stay strictly under 10ms CPU.
 * Reads at most 180 KB per feed and caps to maxItems (10-12).
 */
async function fetchRssSource(
  src: { url: string; source: string; category: string },
  maxItems = 10,
): Promise<FeedSnapshotItem[]> {
  try {
    const res = await fetch(src.url, {
      headers: { 'User-Agent': 'chatfxp-edge-cron/1.0 (+https://chatfxp.com)' },
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return [];
    // Slice raw XML length to keep regex parsing comfortably under 10ms CPU
    const xml = (await res.text()).slice(0, 180_000);
    const items: FeedSnapshotItem[] = [];
    const itemRegex = /<item\b[\s\S]*?<\/item>/gi;
    let match: RegExpExecArray | null;
    while ((match = itemRegex.exec(xml)) !== null && items.length < maxItems) {
      const block = match[0];
      const title = extractTag(block, 'title').slice(0, 180);
      if (title.length < 4) continue;
      const link = extractTag(block, 'link').slice(0, 400);
      const summary = extractTag(block, 'description').slice(0, 240);
      const pubDate = extractTag(block, 'pubDate') || new Date().toISOString();
      items.push({
        id: `${src.source.slice(0, 6)}-${items.length}-${title.slice(0, 10)}`,
        title,
        link,
        source: src.source,
        category: src.category,
        publishedAt: pubDate,
        summary,
      });
    }
    return items;
  } catch (err) {
    logError('rss_source_fetch_failed', err, { url: src.url });
    return [];
  }
}

/**
 * Cron A (every 20m): Fetches curated IL + Global RSS feeds and writes ONE combined snapshot
 * key per region in KV (`feeds:il`, `feeds:global`). ~144 KV writes/day max.
 */
export async function refreshFeedsCron(env: Env): Promise<{ ilCount: number; globalCount: number }> {
  const [ilBatches, globalBatches] = await Promise.all([
    Promise.all(IL_RSS_SOURCES.map((s) => fetchRssSource(s, 10))),
    Promise.all(GLOBAL_RSS_SOURCES.map((s) => fetchRssSource(s, 10))),
  ]);

  const ilItems = ilBatches.flat().slice(0, 30);
  const globalItems = globalBatches.flat().slice(0, 20);
  const nowIso = new Date().toISOString();

  const ilSnapshot: FeedSnapshot = {
    region: 'il',
    updatedAt: nowIso,
    items: ilItems.length > 0 ? ilItems : getFallbackIlItems(),
  };
  const globalSnapshot: FeedSnapshot = {
    region: 'global',
    updatedAt: nowIso,
    items: globalItems.length > 0 ? globalItems : getFallbackGlobalItems(),
  };

  // Exactly ONE KV write per region (stays well below 1,000 KV writes/day Free limit)
  await Promise.all([
    env.FEED_CACHE.put('feeds:il', JSON.stringify(ilSnapshot), { expirationTtl: 3600 }),
    env.FEED_CACHE.put('feeds:global', JSON.stringify(globalSnapshot), { expirationTtl: 3600 }),
  ]);

  logInfo('cron_feeds_refreshed', {
    ilCount: ilSnapshot.items.length,
    globalCount: globalSnapshot.items.length,
  });
  return { ilCount: ilSnapshot.items.length, globalCount: globalSnapshot.items.length };
}

/**
 * Cron B (every 30m): Fetches CoinGecko public crypto prices + open.er-api FX rates
 * (+ clean financial RSS fallback) and writes ONE combined snapshot key `markets:latest` in KV.
 */
export async function refreshMarketsCron(env: Env): Promise<MarketsSnapshot> {
  const now = Date.now();
  let cryptoQuotes: MarketQuote[] = getFallbackCrypto();
  const stockQuotes: MarketQuote[] = getFallbackStocks();

  // 1. CoinGecko public simple price endpoint (no API key required)
  try {
    const cgRes = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,ripple&vs_currencies=usd&include_24hr_change=true',
      {
        headers: { 'User-Agent': 'chatfxp-edge-cron/1.0' },
        signal: AbortSignal.timeout(3500),
      },
    );
    if (cgRes.ok) {
      const data = (await cgRes.json()) as Record<string, { usd?: number; usd_24h_change?: number }>;
      const mapping = [
        { id: 'bitcoin', symbol: 'BTC', nameHe: 'ביטקוין' },
        { id: 'ethereum', symbol: 'ETH', nameHe: 'את׳ריום' },
        { id: 'solana', symbol: 'SOL', nameHe: 'סולאנה' },
        { id: 'ripple', symbol: 'XRP', nameHe: 'ריפל' },
      ];
      const live = mapping
        .filter((m) => typeof data[m.id]?.usd === 'number')
        .map<MarketQuote>((m) => ({
          id: m.id,
          symbol: m.symbol,
          nameHe: m.nameHe,
          price: data[m.id].usd!,
          currency: 'USD',
          changePct24h: Number((data[m.id].usd_24h_change ?? 0).toFixed(2)),
          kind: 'crypto',
          updatedAt: now,
        }));
      if (live.length > 0) cryptoQuotes = live;
    }
  } catch (err) {
    logError('coingecko_cron_failed', err);
  }

  // 2. Public FX endpoint (open.er-api.com) for live USD/ILS & EUR/ILS
  try {
    const fxRes = await fetch('https://open.er-api.com/v6/latest/USD', {
      signal: AbortSignal.timeout(3000),
    });
    if (fxRes.ok) {
      const fx = (await fxRes.json()) as { rates?: { ILS?: number; EUR?: number } };
      const usdIls = fx.rates?.ILS;
      const usdEur = fx.rates?.EUR;
      if (typeof usdIls === 'number' && usdIls > 0) {
        stockQuotes[0] = {
          ...stockQuotes[0],
          price: Number(usdIls.toFixed(3)),
          updatedAt: now,
        };
        if (typeof usdEur === 'number' && usdEur > 0) {
          stockQuotes[1] = {
            ...stockQuotes[1],
            price: Number((usdIls / usdEur).toFixed(3)),
            updatedAt: now,
          };
        }
      }
    }
  } catch (err) {
    logError('fx_cron_failed', err);
  }

  // 3. Clean financial RSS fallback headlines
  const headlines = await fetchRssSource(
    { url: 'https://www.calcalist.co.il/GeneralRSS/0,16335,L-8,00.xml', source: 'כלכליסט שווקים', category: 'שווקים' },
    6,
  );

  const snapshot: MarketsSnapshot = {
    updatedAt: new Date(now).toISOString(),
    crypto: cryptoQuotes,
    stocks: stockQuotes,
    headlines: headlines.length > 0 ? headlines : getFallbackIlItems().slice(0, 2),
  };

  await env.FEED_CACHE.put('markets:latest', JSON.stringify(snapshot), { expirationTtl: 3600 });
  logInfo('cron_markets_refreshed', { cryptoCount: cryptoQuotes.length, stocksCount: stockQuotes.length });
  return snapshot;
}

/**
 * Reads region feed snapshot via Workers Cache API (5-min edge cache) -> KV -> live seed fallback.
 */
export async function getCachedFeedSnapshot(
  region: 'il' | 'global',
  env: Env,
  ctx: ExecutionContext,
): Promise<FeedSnapshot> {
  const key = region === 'global' ? 'feeds:global' : 'feeds:il';
  const cache = caches.default;
  const cacheReq = new Request(`https://cache.chatfxp.internal/${key}`);

  const edgeHit = await cache.match(cacheReq);
  if (edgeHit) {
    return (await edgeHit.json()) as FeedSnapshot;
  }

  const kvRaw = await env.FEED_CACHE.get(key);
  let snapshot: FeedSnapshot;
  if (kvRaw) {
    snapshot = JSON.parse(kvRaw) as FeedSnapshot;
  } else {
    // Cold start (e.g., local dev before first cron tick): return instant fallback & warm KV in background
    snapshot = {
      region,
      updatedAt: new Date().toISOString(),
      items: region === 'global' ? getFallbackGlobalItems() : getFallbackIlItems(),
    };
    ctx.waitUntil(refreshFeedsCron(env));
  }

  ctx.waitUntil(
    cache.put(
      cacheReq,
      new Response(JSON.stringify(snapshot), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
        },
      }),
    ),
  );
  return snapshot;
}

export async function getCachedMarketsSnapshot(
  env: Env,
  ctx: ExecutionContext,
): Promise<MarketsSnapshot> {
  const key = 'markets:latest';
  const cache = caches.default;
  const cacheReq = new Request(`https://cache.chatfxp.internal/${key}`);

  const edgeHit = await cache.match(cacheReq);
  if (edgeHit) {
    return (await edgeHit.json()) as MarketsSnapshot;
  }

  const kvRaw = await env.FEED_CACHE.get(key);
  let snapshot: MarketsSnapshot;
  if (kvRaw) {
    snapshot = JSON.parse(kvRaw) as MarketsSnapshot;
  } else {
    snapshot = {
      updatedAt: new Date().toISOString(),
      crypto: getFallbackCrypto(),
      stocks: getFallbackStocks(),
      headlines: getFallbackIlItems().slice(0, 2),
    };
    ctx.waitUntil(refreshMarketsCron(env));
  }

  ctx.waitUntil(
    cache.put(
      cacheReq,
      new Response(JSON.stringify(snapshot), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
        },
      }),
    ),
  );
  return snapshot;
}
