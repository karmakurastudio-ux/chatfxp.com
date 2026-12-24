/**
 * Cached Live Feeds for Public SSR Pages (/news, /shabbat, /forum)
 *
 * Non-blocking SWR-style TTL cache:
 * - Returns the latest cached live snapshot synchronously so SSR stays sub-millisecond.
 * - Refreshes in the background (15m for RSS news, 6h for Hebcal Shabbat times).
 * - Falls back safely to curated defaults from publicGrowthCatalog.ts on timeout/offline.
 * - NEVER fetches or caches private, dating, girls-only, or teen content.
 */

import {
  PUBLIC_NEWS_ITEMS,
  PUBLIC_WEEKLY_SHABBAT,
  type PublicNewsItem,
  type PublicShabbatCityTime,
} from '../data/publicGrowthCatalog.ts';

export interface PublicLiveSnapshot {
  updatedAtIso: string;
  newsItems: PublicNewsItem[];
  newsSource: 'live_rss' | 'cached_fallback';
  shabbat: {
    parashaHe: string;
    dateLabelHe: string;
    summaryHe: string;
    cities: PublicShabbatCityTime[];
    lastmodIso: string;
    source: 'live_hebcal' | 'cached_fallback';
  };
}

const NEWS_TTL_MS = 15 * 60_000;
const SHABBAT_TTL_MS = 6 * 60 * 60_000;

let cachedSnapshot: PublicLiveSnapshot = {
  updatedAtIso: new Date().toISOString(),
  newsItems: [...PUBLIC_NEWS_ITEMS],
  newsSource: 'cached_fallback',
  shabbat: {
    parashaHe: PUBLIC_WEEKLY_SHABBAT.parashaHe,
    dateLabelHe: PUBLIC_WEEKLY_SHABBAT.dateLabelHe,
    summaryHe: PUBLIC_WEEKLY_SHABBAT.summaryHe,
    cities: [...PUBLIC_WEEKLY_SHABBAT.cities],
    lastmodIso: PUBLIC_WEEKLY_SHABBAT.lastmodIso,
    source: 'cached_fallback',
  },
};

let lastNewsFetchMs = 0;
let lastShabbatFetchMs = 0;
let refreshInFlight = false;

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, '')
    .trim();
}

async function fetchSingleRssHeadline(
  url: string,
  sourceHe: string,
  topicId: 'tech' | 'news' | 'forum',
  topicLabelHe: string,
): Promise<PublicNewsItem | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'chatfxp-public-reader/1.0' },
    });
    if (!res.ok) return null;
    const xml = await res.text();
    const itemMatch = xml.match(/<item[\s>]([\s\S]*?)<\/item>/i);
    if (!itemMatch) return null;
    const block = itemMatch[1];
    const titleRaw = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '';
    const linkRaw = block.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1] ?? '';
    const descRaw = block.match(/<description[^>]*>([\s\S]*?)<\/description>/i)?.[1] ?? '';
    const titleHe = decodeXmlEntities(titleRaw).slice(0, 140);
    const link = decodeXmlEntities(linkRaw);
    const summaryHe = decodeXmlEntities(descRaw).slice(0, 180) || titleHe;
    if (!titleHe || !/^https:\/\//i.test(link)) return null;
    return {
      id: `live-${topicId}-${sourceHe}`,
      topicId,
      topicLabelHe,
      sourceHe,
      titleHe,
      summaryHe,
      externalUrl: link,
      publishedIso: new Date().toISOString().slice(0, 10),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function refreshLiveNews(): Promise<void> {
  const feeds: Array<{ url: string; sourceHe: string; topicId: 'tech' | 'news' | 'forum'; topicLabelHe: string }> = [
    { url: 'https://www.geektime.co.il/feed/', sourceHe: 'גיקטיים', topicId: 'tech', topicLabelHe: 'טכנולוגיה והייטק' },
    { url: 'https://www.calcalist.co.il/GeneralRSS/0,16335,L-8,00.xml', sourceHe: 'כלכליסט', topicId: 'news', topicLabelHe: 'כלכלה וצרכנות' },
    { url: 'https://timeout.co.il/feed/', sourceHe: 'Time Out תל אביב', topicId: 'forum', topicLabelHe: 'תרבות וחיי לילה' },
    { url: 'https://www.kan.org.il/rss/news', sourceHe: 'כאן חדשות', topicId: 'news', topicLabelHe: 'חדשות כלליות' },
  ];

  const results = await Promise.all(
    feeds.map((f) => fetchSingleRssHeadline(f.url, f.sourceHe, f.topicId, f.topicLabelHe)),
  );
  const fresh = results.filter((x): x is PublicNewsItem => x !== null);
  if (fresh.length >= 2) {
    cachedSnapshot = {
      ...cachedSnapshot,
      updatedAtIso: new Date().toISOString(),
      newsItems: fresh,
      newsSource: 'live_rss',
    };
  }
  lastNewsFetchMs = Date.now();
}

async function fetchCityShabbatTimes(
  cityHe: string,
  geonameid: number,
): Promise<{ city: PublicShabbatCityTime; parashaHe?: string; dateLabelHe?: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const url = `https://www.hebcal.com/shabbat?cfg=json&geonameid=${geonameid}&M=on`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      items?: Array<{ category?: string; title?: string; hebrew?: string; date?: string }>;
    };
    const items = Array.isArray(data.items) ? data.items : [];
    const candleItem = items.find((i) => i.category === 'candles');
    const havdalahItem = items.find((i) => i.category === 'havdalah');
    const parashaItem = items.find((i) => i.category === 'parashat');
    const extractTime = (iso?: string) => {
      if (!iso) return null;
      const m = iso.match(/T(\d{2}:\d{2})/);
      return m ? m[1] : null;
    };
    const candleLighting = extractTime(candleItem?.date);
    const havdalah = extractTime(havdalahItem?.date);
    if (!candleLighting || !havdalah) return null;
    return {
      city: { cityHe, candleLighting, havdalah },
      parashaHe: parashaItem?.hebrew ? `פרשת השבוע — ${parashaItem.hebrew.replace(/^פרשת\s+/, '')}` : undefined,
      dateLabelHe: candleItem?.date ? `שבת קודש · ${candleItem.date.slice(0, 10)}` : undefined,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function refreshLiveShabbat(): Promise<void> {
  const targets = [
    { cityHe: 'תל אביב-יפו', geonameid: 293397 },
    { cityHe: 'ירושלים', geonameid: 281184 },
    { cityHe: 'חיפה', geonameid: 294801 },
    { cityHe: 'באר שבע', geonameid: 295530 },
    { cityHe: 'אילת', geonameid: 295277 },
  ];
  const results = await Promise.all(targets.map((t) => fetchCityShabbatTimes(t.cityHe, t.geonameid)));
  const valid = results.filter((x): x is NonNullable<typeof x> => x !== null);
  if (valid.length >= 3) {
    const firstMeta = valid.find((v) => v.parashaHe);
    cachedSnapshot = {
      ...cachedSnapshot,
      updatedAtIso: new Date().toISOString(),
      shabbat: {
        ...cachedSnapshot.shabbat,
        parashaHe: firstMeta?.parashaHe || cachedSnapshot.shabbat.parashaHe,
        dateLabelHe: firstMeta?.dateLabelHe || cachedSnapshot.shabbat.dateLabelHe,
        cities: valid.map((v) => v.city),
        lastmodIso: new Date().toISOString().slice(0, 10),
        source: 'live_hebcal',
      },
    };
  }
  lastShabbatFetchMs = Date.now();
}

export function getPublicLiveSnapshotSync(): PublicLiveSnapshot {
  const now = Date.now();
  const needsNews = now - lastNewsFetchMs > NEWS_TTL_MS;
  const needsShabbat = now - lastShabbatFetchMs > SHABBAT_TTL_MS;

  if ((needsNews || needsShabbat) && !refreshInFlight) {
    refreshInFlight = true;
    void Promise.all([
      needsNews ? refreshLiveNews() : Promise.resolve(),
      needsShabbat ? refreshLiveShabbat() : Promise.resolve(),
    ]).finally(() => {
      refreshInFlight = false;
    });
  }

  return cachedSnapshot;
}

export function serializeSnapshotForHtml(snapshot: PublicLiveSnapshot): string {
  return JSON.stringify(snapshot).replace(/</g, '\\u003c');
}
