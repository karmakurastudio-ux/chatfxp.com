import type { RssArticle, RssTopicId } from '../types/portal';
import { cleanDisplayText, cleanDisplayUrl } from '../core/text/cleanDisplayText';
import { fetchApiFeeds, isApiConfigured } from './apiClient';
import { readTtlCache, writeTtlCache } from './ttlCache';

const RSS_CACHE_KEY = 'rss-feed-items';
const RSS_TTL_MS = 5 * 60_000;

const PUBLIC_RSS_SOURCES: ReadonlyArray<{
  url: string;
  sourceId: RssArticle['sourceId'];
  sourceName: string;
  topicId: RssTopicId;
  topicLabelHe: string;
}> = [
  {
    url: 'https://www.ynet.co.il/Integration/StoryRss1854.xml',
    sourceId: 'ynet',
    sourceName: 'ynet מבזקים',
    topicId: 'economy',
    topicLabelHe: 'מבזקים',
  },
  {
    url: 'https://www.calcalist.co.il/GeneralRSS/0,16335,L-8,00.xml',
    sourceId: 'calcalist',
    sourceName: 'כלכליסט',
    topicId: 'invest_tech',
    topicLabelHe: 'כלכלה וטק',
  },
  {
    url: 'https://rss.walla.co.il/feed/4',
    sourceId: 'walla',
    sourceName: 'וואלה! תרבות',
    topicId: 'music_celebs',
    topicLabelHe: 'תרבות ובידור',
  },
  {
    url: 'https://www.geektime.co.il/feed/',
    sourceId: 'geektime',
    sourceName: 'גיקטיים',
    topicId: 'invest_tech',
    topicLabelHe: 'הייטק וטכנולוגיה',
  },
  {
    url: 'https://www.globes.co.il/webservice/rss/rssfeeder.asmx/FeederNode?iID=2',
    sourceId: 'globes',
    sourceName: 'גלובס',
    topicId: 'economy',
    topicLabelHe: 'כלכלה ושווקים',
  },
  {
    url: 'https://timeout.co.il/feed/',
    sourceId: 'timeout',
    sourceName: 'Time Out תל אביב',
    topicId: 'music_celebs',
    topicLabelHe: 'תרבות וחיי לילה',
  },
];

export const FALLBACK_RSS_HEADLINES: readonly RssArticle[] = [
  {
    id: 'fb-tech-ai',
    sourceId: 'calcalist',
    sourceName: 'טכנולוגיה בישראל',
    topicId: 'invest_tech',
    topicLabelHe: 'הייטק וטק',
    title: 'סטארט-אפים ישראלים מובילים השבוע בגיוסים בתחומי בינה מלאכותית ואבטחת מידע',
    summary: 'סקירת הפיתוחים הבולטים בתל אביב ובהרצליה, לצד פתיחת משרות חדשות למהנדסים ולצעירים.',
    link: 'https://www.calcalist.co.il',
    publishedAt: new Date().toISOString(),
    categoryHe: 'טכנולוגיה',
    isLive: false,
  },
  {
    id: 'fb-culture-shows',
    sourceId: 'ynet',
    sourceName: 'תרבות ומוזיקה',
    topicId: 'music_celebs',
    topicLabelHe: 'תרבות והופעות',
    title: 'לוח ההופעות והפסטיבלים החמים של השבוע בתל אביב, ירושלים וחיפה',
    summary: 'שיתופי פעולה מפתיעים על הבמה, אלבומים חדשים ואירועי לילה שמומלץ לא לפספס.',
    link: 'https://www.ynet.co.il',
    publishedAt: new Date().toISOString(),
    categoryHe: 'תרבות',
    isLive: false,
  },
  {
    id: 'fb-eco-shekel',
    sourceId: 'calcalist',
    sourceName: 'שווקים וכלכלה',
    topicId: 'economy',
    topicLabelHe: 'כלכלה',
    title: 'עדכוני שווקים: דריכות בבורסת תל אביב ובמדדי וול סטריט לקראת נתוני האינפלציה',
    summary: 'השקל, הנפט והמניות הבולטות במוקד המסחר היומי בישראל ובעולם.',
    link: 'https://www.calcalist.co.il',
    publishedAt: new Date().toISOString(),
    categoryHe: 'כלכלה',
    isLive: false,
  },
  {
    id: 'fb-gossip-pop',
    sourceId: 'walla',
    sourceName: 'בידור ופנאי',
    topicId: 'tabloids',
    topicLabelHe: 'בידור',
    title: 'מאחורי הקלעים של ההשקות הוויראליות והטרנדים הכי מדוברים ברשת השבוע',
    summary: 'כל מה שצעירים מדברים עליו עכשיו בקהילות, בסרטונים הקצרים ובמוזיקה הישראלית.',
    link: 'https://www.walla.co.il',
    publishedAt: new Date().toISOString(),
    categoryHe: 'בידור',
    isLive: false,
  },
];

function stripHtml(input: string): string {
  return cleanDisplayText(input);
}

function sanitizeArticle(a: RssArticle): RssArticle {
  return {
    ...a,
    title: cleanDisplayText(a.title, 200),
    summary: cleanDisplayText(a.summary, 260),
    sourceName: cleanDisplayText(a.sourceName, 80),
    topicLabelHe: cleanDisplayText(a.topicLabelHe, 60),
    categoryHe: cleanDisplayText(a.categoryHe, 60),
    link: cleanDisplayUrl(a.link),
  };
}

async function fetchWithTimeout(url: string, timeoutMs = 5000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchViaRss2Json(src: (typeof PUBLIC_RSS_SOURCES)[number]): Promise<RssArticle[]> {
  const api = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(src.url)}`;
  const res = await fetchWithTimeout(api, 5200);
  if (!res.ok) return [];
  const data = (await res.json()) as {
    status?: string;
    items?: Array<{
      title?: string;
      link?: string;
      pubDate?: string;
      description?: string;
    }>;
  };
  if (data.status !== 'ok' || !Array.isArray(data.items)) return [];
  return data.items.slice(0, 8).map((item, i) => ({
    id: `r2j-${src.sourceId}-${i}-${(item.title || '').slice(0, 12)}`,
    sourceId: src.sourceId,
    sourceName: src.sourceName,
    topicId: src.topicId,
    topicLabelHe: src.topicLabelHe,
    title: stripHtml(item.title || ''),
    summary: stripHtml(item.description || '').slice(0, 260),
    link: cleanDisplayUrl(item.link || ''),
    publishedAt: item.pubDate || new Date().toISOString(),
    categoryHe: src.topicLabelHe,
    isLive: true,
  })).filter((a) => a.title.length > 4);
}

async function fetchViaAllOriginsXml(src: (typeof PUBLIC_RSS_SOURCES)[number]): Promise<RssArticle[]> {
  const proxy = `https://api.allorigins.win/raw?url=${encodeURIComponent(src.url)}`;
  const res = await fetchWithTimeout(proxy, 5500);
  if (!res.ok) return [];
  const xmlText = await res.text();
  if (!xmlText || typeof DOMParser === 'undefined') return [];
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  const nodes = Array.from(doc.querySelectorAll('item')).slice(0, 8);
  return nodes
    .map((node, i) => {
      const title = stripHtml(node.querySelector('title')?.textContent || '');
      const link = cleanDisplayUrl(node.querySelector('link')?.textContent || '');
      const summary = stripHtml(node.querySelector('description')?.textContent || '').slice(0, 260);
      const publishedAt = (node.querySelector('pubDate')?.textContent || '').trim() || new Date().toISOString();
      return {
        id: `ao-${src.sourceId}-${i}-${title.slice(0, 12)}`,
        sourceId: src.sourceId,
        sourceName: src.sourceName,
        topicId: src.topicId,
        topicLabelHe: src.topicLabelHe,
        title,
        summary,
        link,
        publishedAt,
        categoryHe: src.topicLabelHe,
        isLive: true,
      };
    })
    .filter((a) => a.title.length > 4);
}

function mapCategoryToTopicId(category: string, source: string): RssTopicId {
  const text = `${category} ${source}`.toLowerCase();
  if (text.includes('תרבות') || text.includes('מוזיקה') || text.includes('בידור')) return 'music_celebs';
  if (text.includes('טק') || text.includes('טכנולוג') || text.includes('כלכליסט') || text.includes('tech')) return 'invest_tech';
  return 'economy';
}

export function getCachedRssArticles(): RssArticle[] {
  const cached = readTtlCache<RssArticle[]>(RSS_CACHE_KEY);
  const raw = cached?.value?.length ? cached.value : [...FALLBACK_RSS_HEADLINES];
  return raw.map(sanitizeArticle);
}

/**
 * Resilient CORS-safe RSS pipeline:
 * 1) Cloudflare Free-Tier Worker `/api/feeds?region=il|global` (edge Cache API + KV snapshot)
 * 2) Same-origin `/api/rss` fallback (when running with local Express server)
 * 3) TTL localStorage cache / clean fallback headlines (zero noisy CORS errors)
 */
export async function fetchResilientRssFeed(
  forceRefresh = false,
  region: 'il' | 'global' = 'il',
): Promise<RssArticle[]> {
  const cacheKey = region === 'global' ? `${RSS_CACHE_KEY}:global` : RSS_CACHE_KEY;
  const cached = readTtlCache<RssArticle[]>(cacheKey);
  if (cached && !cached.isStale && cached.value.length > 0 && !forceRefresh) {
    return cached.value.map(sanitizeArticle);
  }

  // Tier 1: Cloudflare Worker /api/feeds edge-cached proxy
  if (isApiConfigured()) {
    try {
      const apiItems = await fetchApiFeeds(region);
      if (apiItems && apiItems.length > 0) {
        const mapped: RssArticle[] = apiItems.map((item) =>
          sanitizeArticle({
            id: item.id,
            sourceId: item.source.includes('כלכליסט') ? 'calcalist' : item.source.includes('וואלה') ? 'walla' : 'ynet',
            sourceName: item.source,
            topicId: mapCategoryToTopicId(item.category, item.source),
            topicLabelHe: item.category || (region === 'global' ? 'Global News' : 'חדשות'),
            title: item.title,
            summary: item.summary,
            link: item.link,
            publishedAt: item.publishedAt,
            categoryHe: item.category || (region === 'global' ? 'Global News' : 'חדשות'),
            isLive: true,
          }),
        );
        writeTtlCache(cacheKey, mapped, RSS_TTL_MS);
        return mapped;
      }
    } catch {
      // Fall through cleanly
    }
  }

  // Tier 2: Same-origin server aggregator (if present)
  try {
    const res = await fetchWithTimeout('/api/rss?source=all&topic=all', 3500);
    if (res.ok) {
      const data = (await res.json()) as { items?: RssArticle[] };
      if (Array.isArray(data.items) && data.items.length >= 3) {
        const clean = data.items.filter((a) => a?.title?.trim()).map(sanitizeArticle);
        writeTtlCache(cacheKey, clean, RSS_TTL_MS);
        return clean;
      }
    }
  } catch {
    // Fall through to live public CORS RSS tier
  }

  // Tier 3: Live public Israeli RSS feeds via CORS-safe rss2json / allorigins XML
  try {
    const settled = await Promise.allSettled(
      PUBLIC_RSS_SOURCES.map(async (src) => {
        try {
          const viaJson = await fetchViaRss2Json(src);
          if (viaJson.length > 0) return viaJson;
        } catch {
          // try XML fallback below
        }
        try {
          return await fetchViaAllOriginsXml(src);
        } catch {
          return [] as RssArticle[];
        }
      }),
    );

    const liveItems: RssArticle[] = [];
    const seenTitles = new Set<string>();
    for (const result of settled) {
      if (result.status !== 'fulfilled') continue;
      for (const art of result.value) {
        const key = art.title.trim().toLowerCase();
        if (!key || seenTitles.has(key)) continue;
        seenTitles.add(key);
        liveItems.push(art);
      }
    }

    if (liveItems.length >= 3) {
      // Interleave across sources so the ticker & feed mix ynet, calcalist, geektime, walla, globes, timeout
      liveItems.sort((a, b) => {
        const ta = Date.parse(a.publishedAt) || 0;
        const tb = Date.parse(b.publishedAt) || 0;
        return tb - ta;
      });
      writeTtlCache(RSS_CACHE_KEY, liveItems, RSS_TTL_MS);
      return liveItems;
    }
  } catch {
    // Graceful fallback below
  }

  return cached?.value?.length ? cached.value : [...FALLBACK_RSS_HEADLINES];
}

