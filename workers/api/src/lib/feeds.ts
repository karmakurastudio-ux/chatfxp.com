import type { FeedSnapshot, FeedSnapshotItem, MarketQuote, MarketsSnapshot } from '../types';
import {
  extractXmlTagText,
  extractXmlTagUrl,
  sanitizeFeedItem,
  sanitizeText,
  sanitizeUrl,
} from '../../../shared/textNormalize';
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
    const csv = (await res.text()).slice(0, 4096).trim();
    const lines = csv.split(/\r?\n/);
    if (lines.length < 2) return null;
    const cols = lines[1].split(',');
    const openVal = Number(cols[3]);
    const closeVal = Number(cols[6]);
    if (!Number.isFinite(closeVal) || closeVal <= 0) return null;
    const pct = Number.isFinite(openVal) && openVal > 0 ? Number((((closeVal - openVal) / openVal) * 100).toFixed(2)) : 0;
    return { price: Number(closeVal.toFixed(2)), changePct24h: pct, source: 'stooq_live' };
  } catch {
    return null;
  }
}

function ensureCompleteMarketSnapshot(raw: Partial<MarketsSnapshot> | null | undefined): MarketsSnapshot {
  const fbStocks = getFallbackStocks();
  const fbCrypto = getFallbackCrypto();
  const rawStocks = Array.isArray(raw?.stocks) ? raw!.stocks! : [];
  const rawCrypto = Array.isArray(raw?.crypto) ? raw!.crypto! : [];

  const stocks = fbStocks.map((fb) => {
    const match = rawStocks.find((s) => s.id === fb.id || s.symbol === fb.symbol);
    if (match && Number.isFinite(match.price) && match.price > 0) {
      const pct = Number.isFinite(match.changePct24h) ? match.changePct24h : fb.changePct24h;
      return {
        ...fb,
        ...match,
        changePct24h: pct,
        changePct: typeof match.changePct === 'number' && Number.isFinite(match.changePct) ? match.changePct : pct,
        source: match.source || 'kv_cache',
      };
    }
    return fb;
  });

  const crypto = fbCrypto.map((fb) => {
    const match = rawCrypto.find((c) => c.id === fb.id || c.symbol === fb.symbol);
    if (match && Number.isFinite(match.price) && match.price > 0) {
      const pct = Number.isFinite(match.changePct24h) ? match.changePct24h : fb.changePct24h;
      return {
        ...fb,
        ...match,
        changePct24h: pct,
        changePct: typeof match.changePct === 'number' && Number.isFinite(match.changePct) ? match.changePct : pct,
        source: match.source || 'kv_cache',
      };
    }
    return fb;
  });

  const quotes = [...stocks, ...crypto];
  const rawHeadlines =
    Array.isArray(raw?.headlines) && raw!.headlines!.length > 0 ? raw!.headlines! : getFallbackIlItems().slice(0, 2);
  return {
    updatedAt: typeof raw?.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : new Date().toISOString(),
    quotes,
    items: quotes,
    stocks,
    crypto,
    headlines: rawHeadlines.map((item) => sanitizeFeedItem(item)),
  };
}

/**
 * Lightweight bounded RSS/Atom item extractor designed to stay strictly under 10ms CPU.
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
    const itemRegex = /<(?:item|entry)\b[\s\S]*?<\/(?:item|entry)>/gi;
    let match: RegExpExecArray | null;
    while ((match = itemRegex.exec(xml)) !== null && items.length < maxItems) {
      const block = match[0];
      const title = extractXmlTagText(block, 'title', 180);
      if (title.length < 4) continue;
      const atomHref = block.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1] || '';
      const link = sanitizeUrl(atomHref || extractXmlTagUrl(block, 'link', 400), 400);
      const summary =
        extractXmlTagText(block, 'description', 240) ||
        extractXmlTagText(block, 'summary', 240) ||
        extractXmlTagText(block, 'content', 240);
      const pubDate =
        extractXmlTagText(block, 'pubDate', 80) ||
        extractXmlTagText(block, 'published', 80) ||
        extractXmlTagText(block, 'updated', 80) ||
        new Date().toISOString();
      items.push({
        id: `${src.source.slice(0, 6)}-${items.length}-${title.slice(0, 10)}`,
        title,
        link,
        source: sanitizeText(src.source, 80),
        category: sanitizeText(src.category, 80),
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

  const cgPromise = (async () => {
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
          .filter((m) => typeof data[m.id]?.usd === 'number' && data[m.id].usd! > 0)
          .map<MarketQuote>((m) => {
            const pct = Number((data[m.id].usd_24h_change ?? 0).toFixed(2));
            return {
              id: m.id,
              symbol: m.symbol,
              nameHe: m.nameHe,
              price: data[m.id].usd!,
              currency: 'USD',
              changePct24h: pct,
              changePct: pct,
              source: 'coingecko_live',
              kind: 'crypto',
              updatedAt: now,
            };
          });
        if (live.length >= 2) cryptoQuotes = live;
      }
    } catch (err) {
      logError('coingecko_cron_failed', err);
    }
  })();

  const indicesPromise = (async () => {
    const [taRes, spxRes, ndxRes] = await Promise.all([
      fetchYahooChartQuote('TA35.TA').then((r) => r || fetchYahooChartQuote('^TA35.TA')),
      fetchYahooChartQuote('^GSPC').then((r) => r || fetchStooqQuote('^spx')),
      fetchYahooChartQuote('^IXIC').then((r) => r || fetchStooqQuote('^ndq')),
    ]);
    if (taRes) {
      stockQuotes[0] = { ...stockQuotes[0], price: taRes.price, changePct24h: taRes.changePct24h, changePct: taRes.changePct24h, source: taRes.source, updatedAt: now };
    }
    if (spxRes) {
      stockQuotes[1] = { ...stockQuotes[1], price: spxRes.price, changePct24h: spxRes.changePct24h, changePct: spxRes.changePct24h, source: spxRes.source, updatedAt: now };
    }
    if (ndxRes) {
      stockQuotes[2] = { ...stockQuotes[2], price: ndxRes.price, changePct24h: ndxRes.changePct24h, changePct: ndxRes.changePct24h, source: ndxRes.source, updatedAt: now };
    }
  })();

  const fxPromise = (async () => {
    try {
      const [fxRes, usdIlsChart, eurIlsChart] = await Promise.all([
        fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(3000) }).catch(() => null),
        fetchYahooChartQuote('ILS=X'),
        fetchYahooChartQuote('EURILS=X'),
      ]);
      if (usdIlsChart) {
        stockQuotes[3] = { ...stockQuotes[3], price: Number(usdIlsChart.price.toFixed(3)), changePct24h: usdIlsChart.changePct24h, changePct: usdIlsChart.changePct24h, source: usdIlsChart.source, updatedAt: now };
      }
      if (eurIlsChart) {
        stockQuotes[4] = { ...stockQuotes[4], price: Number(eurIlsChart.price.toFixed(3)), changePct24h: eurIlsChart.changePct24h, changePct: eurIlsChart.changePct24h, source: eurIlsChart.source, updatedAt: now };
      }
      if (fxRes && fxRes.ok) {
        const fx = (await fxRes.json()) as { rates?: { ILS?: number; EUR?: number } };
        const usdIls = fx.rates?.ILS;
        const usdEur = fx.rates?.EUR;
        if (typeof usdIls === 'number' && usdIls > 0) {
          if (!usdIlsChart) {
            stockQuotes[3] = { ...stockQuotes[3], price: Number(usdIls.toFixed(3)), source: 'er_api_live', updatedAt: now };
          }
          if (!eurIlsChart && typeof usdEur === 'number' && usdEur > 0) {
            stockQuotes[4] = { ...stockQuotes[4], price: Number((usdIls / usdEur).toFixed(3)), source: 'er_api_live', updatedAt: now };
          }
        }
      }
    } catch (err) {
      logError('fx_cron_failed', err);
    }
  })();

  const headlinesPromise = fetchRssSource(
    { url: 'https://www.calcalist.co.il/GeneralRSS/0,16335,L-8,00.xml', source: 'כלכליסט שווקים', category: 'שווקים' },
    6,
  );

  const [, , , headlines] = await Promise.all([cgPromise, indicesPromise, fxPromise, headlinesPromise]);

  const snapshot = ensureCompleteMarketSnapshot({
    updatedAt: new Date(now).toISOString(),
    crypto: cryptoQuotes,
    stocks: stockQuotes,
    headlines: headlines.length > 0 ? headlines : getFallbackIlItems().slice(0, 2),
  });

  await env.FEED_CACHE.put('snapshot:markets:v1', JSON.stringify(snapshot), { expirationTtl: 14_400 });
  logInfo('cron_markets_refreshed', { cryptoCount: snapshot.crypto.length, stocksCount: snapshot.stocks.length });
  return snapshot;
}

/**
 * Reads region feed snapshot via Workers Cache API (5-min edge cache) -> coalesced KV (`snapshot:rss:v1`) -> legacy KV -> fallback.
 */
export async function getCachedFeedSnapshot(
  region: 'il' | 'global',
  env: Env,
  ctx: ExecutionContext,
): Promise<FeedSnapshot> {
  const cache = caches.default;
  const cacheReq = new Request(`https://cache.chatfxp.internal/snapshot:rss:v1:${region}`);

  const edgeHit = await cache.match(cacheReq);
  if (edgeHit) {
    return (await edgeHit.json()) as FeedSnapshot;
  }

  let snapshot: FeedSnapshot;
  const coalescedRaw = await env.FEED_CACHE.get('snapshot:rss:v1');
  if (coalescedRaw) {
    const parsed = JSON.parse(coalescedRaw) as { updatedAt?: string; il?: FeedSnapshotItem[]; global?: FeedSnapshotItem[] };
    const rawItems = region === 'global' ? (parsed.global || getFallbackGlobalItems()) : (parsed.il || getFallbackIlItems());
    snapshot = {
      region,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      items: rawItems.map((item) => sanitizeFeedItem(item)),
    };
  } else {
    const legacyRaw = await env.FEED_CACHE.get(region === 'global' ? 'feeds:global' : 'feeds:il');
    if (legacyRaw) {
      const parsedLegacy = JSON.parse(legacyRaw) as FeedSnapshot;
      snapshot = {
        ...parsedLegacy,
        items: Array.isArray(parsedLegacy.items) ? parsedLegacy.items.map((item) => sanitizeFeedItem(item)) : [],
      };
    } else {
      snapshot = {
        region,
        updatedAt: new Date().toISOString(),
        items: region === 'global' ? getFallbackGlobalItems() : getFallbackIlItems(),
      };
      ctx.waitUntil(refreshFeedsCron(env));
    }
  }

  ctx.waitUntil(
    cache.put(
      cacheReq,
      new Response(JSON.stringify(snapshot), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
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
  const cache = caches.default;
  const cacheReq = new Request('https://cache.chatfxp.internal/snapshot:markets:v2');

  const edgeHit = await cache.match(cacheReq);
  if (edgeHit) {
    return ensureCompleteMarketSnapshot((await edgeHit.json()) as MarketsSnapshot);
  }

  const kvRaw = (await env.FEED_CACHE.get('snapshot:markets:v1')) || (await env.FEED_CACHE.get('markets:latest'));
  let snapshot: MarketsSnapshot;
  if (kvRaw) {
    let parsed: Partial<MarketsSnapshot> | null = null;
    try {
      parsed = JSON.parse(kvRaw) as Partial<MarketsSnapshot>;
    } catch {
      parsed = null;
    }
    snapshot = ensureCompleteMarketSnapshot(parsed);
  } else {
    snapshot = await refreshMarketsCron(env);
  }

  ctx.waitUntil(
    cache.put(
      cacheReq,
      new Response(JSON.stringify(snapshot), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=300, stale-while-revalidate=1800',
        },
      }),
    ),
  );
  return snapshot;
}
