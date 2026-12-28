/**
 * Live Multi-Source Discovery Feed Aggregator for chatfxp.com
 * Pulls REAL, live, interesting fetched content in parallel from diverse public sources:
 * 1. Israeli Live News & Tech RSS (Ynet, Calcalist, Geektime, Walla Culture, Globes, TimeOut TLV)
 * 2. Hebrew Wikipedia Featured, Most-Read & "On This Day" (Wikimedia official REST API, CORS-safe)
 * 3. Space, Astronomy & Science News (Spaceflight News API v4, CORS-safe, HD photography)
 * 4. Hacker News Live Top Tech & Science Discussions (Firebase official public API, CORS-safe)
 * 5. Global & Israel Reddit Discussions (r/israel, r/todayilearned, r/science — graceful if blocked)
 * 6. Live Trending Markets / Crypto Pulse (CoinGecko Trending API, CORS-safe)
 */

import { fetchResilientRssFeed } from './rssService';
import { readTtlCache, writeTtlCache } from './ttlCache';
import { cleanDisplayText } from '../utils/cleanDisplayText';

export type LiveFeedSourceCategory =
  | 'all'
  | 'israel_news'
  | 'wiki_history'
  | 'tech_hn'
  | 'space_science'
  | 'world_pulse'
  | 'community';

export interface LiveFetchedItem {
  id: string;
  sourceId: 'israel_rss' | 'he_wikipedia' | 'spaceflight' | 'hacker_news' | 'reddit' | 'coingecko';
  sourceLabelHe: string;
  category: Exclude<LiveFeedSourceCategory, 'all' | 'community'>;
  categoryLabelHe: string;
  accentHex: string;
  title: string;
  summary: string;
  url: string;
  imageUrl?: string;
  publishedAt: string;
  isRtl: boolean;
  /** Optional real engagement/metadata badge (e.g. "412 נק׳ · 184 תגובות" or "שנת 1969") */
  metaBadge?: string;
  /** Optional secondary domain/site tag */
  domainLabel?: string;
}

export interface MultiSourceFeedSnapshot {
  items: LiveFetchedItem[];
  loadedSources: string[];
  fetchedAt: number;
}

const CACHE_KEY = 'chatfxp-multisource-live-feed-v1';
const CACHE_TTL_MS = 4 * 60_000;

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 5500): Promise<T | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function cleanText(raw: string, maxLen = 240): string {
  return cleanDisplayText(raw, maxLen);
}

function sanitizeLiveItem(item: LiveFetchedItem): LiveFetchedItem {
  return {
    ...item,
    sourceLabelHe: cleanDisplayText(item.sourceLabelHe),
    categoryLabelHe: cleanDisplayText(item.categoryLabelHe),
    title: cleanDisplayText(item.title, 190),
    summary: cleanDisplayText(item.summary, 240),
    metaBadge: item.metaBadge ? cleanDisplayText(item.metaBadge) : item.metaBadge,
    domainLabel: item.domainLabel ? cleanDisplayText(item.domainLabel) : item.domainLabel,
  };
}

function sanitizeSnapshot(snap: MultiSourceFeedSnapshot): MultiSourceFeedSnapshot {
  return {
    ...snap,
    items: snap.items.map(sanitizeLiveItem).filter((i) => i.title.length > 0),
    loadedSources: snap.loadedSources.map((s) => cleanDisplayText(s)).filter(Boolean),
  };
}

/** 1. Live Israeli News, Economy, Tech & Culture RSS */
async function fetchIsraeliNewsItems(forceRefresh: boolean): Promise<LiveFetchedItem[]> {
  try {
    const articles = await fetchResilientRssFeed(forceRefresh);
    return articles
      .filter((a) => a.isLive && a.title.trim().length > 6)
      .slice(0, 12)
      .map((a) => ({
        id: `rss-${a.id}`,
        sourceId: 'israel_rss' as const,
        sourceLabelHe: a.sourceName || 'חדשות ישראל',
        category: 'israel_news' as const,
        categoryLabelHe: a.topicLabelHe || 'חדשות ישראל',
        accentHex: a.sourceId === 'geektime' ? '#0ea5e9' : a.sourceId === 'calcalist' ? '#10b981' : '#f59e0b',
        title: cleanText(a.title, 180),
        summary: cleanText(a.summary || '', 230),
        url: a.link || 'https://www.ynet.co.il',
        publishedAt: a.publishedAt || new Date().toISOString(),
        isRtl: true,
        domainLabel: extractDomain(a.link || ''),
      }));
  } catch {
    return [];
  }
}

/** 2. Hebrew Wikipedia Official REST API: Featured Article, Most-Read Trending, On This Day */
async function fetchHebrewWikipediaItems(): Promise<LiveFetchedItem[]> {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const url = `https://he.wikipedia.org/api/rest_v1/feed/featured/${yyyy}/${mm}/${dd}`;

  interface WikiArticle {
    titles?: { normalized?: string; display?: string };
    extract?: string;
    description?: string;
    views?: number;
    thumbnail?: { source?: string };
    originalimage?: { source?: string };
    content_urls?: { desktop?: { page?: string } };
  }
  interface WikiFeedResponse {
    tfa?: WikiArticle;
    mostread?: { articles?: WikiArticle[] };
    onthisday?: Array<{
      text?: string;
      year?: number;
      pages?: WikiArticle[];
    }>;
  }

  const data = await fetchJsonWithTimeout<WikiFeedResponse>(url, 5500);
  if (!data) return [];

  const results: LiveFetchedItem[] = [];
  const todayIso = now.toISOString();

  // Featured article of the day
  if (data.tfa?.titles?.normalized && data.tfa.extract) {
    results.push({
      id: `hewiki-tfa-${yyyy}${mm}${dd}`,
      sourceId: 'he_wikipedia',
      sourceLabelHe: 'ויקיפדיה · ערך מומלץ היום',
      category: 'wiki_history',
      categoryLabelHe: 'ויקיפדיה והיסטוריה',
      accentHex: '#6366f1',
      title: cleanText(data.tfa.titles.normalized, 140),
      summary: cleanText(data.tfa.extract, 240),
      url: data.tfa.content_urls?.desktop?.page || 'https://he.wikipedia.org',
      imageUrl: data.tfa.thumbnail?.source || data.tfa.originalimage?.source,
      publishedAt: todayIso,
      isRtl: true,
      metaBadge: 'ערך מומלץ היום',
      domainLabel: 'he.wikipedia.org',
    });
  }

  // Top most-read trending Hebrew Wikipedia topics right now
  const mostRead = (data.mostread?.articles || [])
    .filter((a) => {
      const t = a.titles?.normalized || '';
      return t && !t.includes('עמוד ראשי') && !t.includes('ויקיפדיה:') && !t.includes('מיוחד:') && (a.extract?.length || 0) > 40;
    })
    .slice(0, 4);

  for (let i = 0; i < mostRead.length; i++) {
    const art = mostRead[i];
    const title = art.titles?.normalized || '';
    results.push({
      id: `hewiki-hot-${i}-${title.slice(0, 12)}`,
      sourceId: 'he_wikipedia',
      sourceLabelHe: 'ויקיפדיה · הכי נקרא בישראל',
      category: 'wiki_history',
      categoryLabelHe: 'טרנד ידע',
      accentHex: '#8b5cf6',
      title: cleanText(title, 140),
      summary: cleanText(art.extract || art.description || '', 230),
      url: art.content_urls?.desktop?.page || 'https://he.wikipedia.org',
      imageUrl: art.thumbnail?.source,
      publishedAt: todayIso,
      isRtl: true,
      metaBadge: art.views ? `${art.views.toLocaleString('he-IL')} צפיות היום` : 'נקרא עכשיו',
      domainLabel: 'he.wikipedia.org',
    });
  }

  // "On This Day" historical events in Hebrew
  const onThisDay = (data.onthisday || []).filter((e) => e.text && e.year).slice(0, 3);
  for (let i = 0; i < onThisDay.length; i++) {
    const ev = onThisDay[i];
    const page = ev.pages?.[0];
    results.push({
      id: `hewiki-otd-${ev.year}-${i}`,
      sourceId: 'he_wikipedia',
      sourceLabelHe: 'היום בהיסטוריה · ויקיפדיה',
      category: 'wiki_history',
      categoryLabelHe: 'היום בהיסטוריה',
      accentHex: '#d97706',
      title: `היום בשנת ${ev.year}: ${cleanText(ev.text || '', 150)}`,
      summary: cleanText(page?.extract || ev.text || '', 230),
      url: page?.content_urls?.desktop?.page || 'https://he.wikipedia.org',
      imageUrl: page?.thumbnail?.source,
      publishedAt: todayIso,
      isRtl: true,
      metaBadge: `שנת ${ev.year}`,
      domainLabel: 'he.wikipedia.org',
    });
  }

  return results;
}

/** 3. Spaceflight, NASA, Astronomy & Science News API v4 (Real HD photography) */
async function fetchSpaceScienceItems(): Promise<LiveFetchedItem[]> {
  interface SpaceApiResponse {
    results?: Array<{
      id: number;
      title: string;
      url: string;
      image_url?: string;
      news_site?: string;
      summary?: string;
      published_at?: string;
    }>;
  }

  const data = await fetchJsonWithTimeout<SpaceApiResponse>(
    'https://api.spaceflightnewsapi.net/v4/articles/?limit=7',
    5500,
  );
  if (!data?.results?.length) return [];

  return data.results
    .filter((a) => a.title && a.url)
    .map((a) => ({
      id: `space-${a.id}`,
      sourceId: 'spaceflight' as const,
      sourceLabelHe: `חלל ומדע · ${a.news_site || 'SpaceNews'}`,
      category: 'space_science' as const,
      categoryLabelHe: 'חלל ומדע',
      accentHex: '#06b6d4',
      title: cleanText(a.title, 180),
      summary: cleanText(a.summary || '', 230),
      url: a.url,
      imageUrl: a.image_url || undefined,
      publishedAt: a.published_at || new Date().toISOString(),
      isRtl: false,
      metaBadge: a.news_site || 'Space & Science',
      domainLabel: extractDomain(a.url),
    }));
}

/** 4. Hacker News Official Public API (Top live tech, AI, startup & science discussions) */
async function fetchHackerNewsItems(): Promise<LiveFetchedItem[]> {
  const topIds = await fetchJsonWithTimeout<number[]>(
    'https://hacker-news.firebaseio.com/v0/topstories.json',
    4500,
  );
  if (!Array.isArray(topIds) || topIds.length === 0) return [];

  interface HnItem {
    id: number;
    title?: string;
    url?: string;
    score?: number;
    descendants?: number;
    time?: number;
    by?: string;
  }

  const slice = topIds.slice(0, 8);
  const settled = await Promise.allSettled(
    slice.map((id) =>
      fetchJsonWithTimeout<HnItem>(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, 4000),
    ),
  );

  const items: LiveFetchedItem[] = [];
  for (const res of settled) {
    if (res.status !== 'fulfilled' || !res.value) continue;
    const item = res.value;
    if (!item.title) continue;
    const link = item.url || `https://news.ycombinator.com/item?id=${item.id}`;
    const dom = extractDomain(link);
    items.push({
      id: `hn-${item.id}`,
      sourceId: 'hacker_news',
      sourceLabelHe: 'Hacker News · טק עולמי',
      category: 'tech_hn',
      categoryLabelHe: 'טכנולוגיה והייטק',
      accentHex: '#f97316',
      title: cleanText(item.title, 180),
      summary: `דיון חם בקהילת הטכנולוגיה העולמית${dom ? ` מתוך ${dom}` : ''} · מאת ${item.by || 'מפתח'}`,
      url: link,
      publishedAt: item.time ? new Date(item.time * 1000).toISOString() : new Date().toISOString(),
      isRtl: false,
      metaBadge: `${item.score ?? 0} הצבעות · ${item.descendants ?? 0} תגובות`,
      domainLabel: dom || 'news.ycombinator.com',
    });
  }
  return items;
}

/** 5. Reddit Live Hot Posts (r/todayilearned & r/science — graceful fallback if blocked) */
async function fetchRedditItems(): Promise<LiveFetchedItem[]> {
  interface RedditListing {
    data?: {
      children?: Array<{
        data?: {
          id: string;
          title: string;
          selftext?: string;
          subreddit: string;
          permalink: string;
          url?: string;
          score?: number;
          num_comments?: number;
          created_utc?: number;
          thumbnail?: string;
          stickied?: boolean;
          over_18?: boolean;
        };
      }>;
    };
  }

  const feeds = [
    { sub: 'todayilearned', labelHe: 'Reddit · היום למדתי (TIL)', accent: '#3b82f6' },
    { sub: 'science', labelHe: 'Reddit · מדע ומחקרים', accent: '#10b981' },
  ];

  const settled = await Promise.allSettled(
    feeds.map(async (f) => {
      const json = await fetchJsonWithTimeout<RedditListing>(
        `https://www.reddit.com/r/${f.sub}/hot.json?limit=5`,
        4500,
      );
      const children = json?.data?.children || [];
      return children
        .map((c) => c.data)
        .filter((d): d is NonNullable<typeof d> => Boolean(d && !d.stickied && !d.over_18 && d.title))
        .slice(0, 3)
        .map((d) => {
          const thumb =
            d.thumbnail && d.thumbnail.startsWith('http') && !d.thumbnail.includes('self')
              ? d.thumbnail
              : undefined;
          return {
            id: `reddit-${d.id}`,
            sourceId: 'reddit' as const,
            sourceLabelHe: f.labelHe,
            category: 'world_pulse' as const,
            categoryLabelHe: 'מהעולם',
            accentHex: f.accent,
            title: cleanText(d.title.replace(/^TIL\s+(that\s+)?/i, ''), 190),
            summary: cleanText(d.selftext || `דיון חי ב-r/${d.subreddit}`, 220),
            url: `https://www.reddit.com${d.permalink}`,
            imageUrl: thumb,
            publishedAt: d.created_utc
              ? new Date(d.created_utc * 1000).toISOString()
              : new Date().toISOString(),
            isRtl: false,
            metaBadge: `${(d.score ?? 0).toLocaleString()} ↑ · ${d.num_comments ?? 0} תגובות`,
            domainLabel: `reddit.com/r/${d.subreddit}`,
          };
        });
    }),
  );

  const out: LiveFetchedItem[] = [];
  for (const r of settled) {
    if (r.status === 'fulfilled' && Array.isArray(r.value)) out.push(...r.value);
  }
  return out;
}

/** 6. CoinGecko Live Trending Crypto / Market Movers */
async function fetchTrendingMarketsItem(): Promise<LiveFetchedItem[]> {
  interface CgTrending {
    coins?: Array<{
      item?: {
        id: string;
        name: string;
        symbol: string;
        market_cap_rank?: number;
        large?: string;
        data?: {
          price?: number;
          price_change_percentage_24h?: { usd?: number };
        };
      };
    }>;
  }

  const data = await fetchJsonWithTimeout<CgTrending>(
    'https://api.coingecko.com/api/v3/search/trending',
    4500,
  );
  if (!data?.coins?.length) return [];

  const topCoins = data.coins.slice(0, 4).map((c) => c.item).filter(Boolean);
  if (topCoins.length === 0) return [];

  const summaryParts = topCoins.map((c) => {
    const pct = c?.data?.price_change_percentage_24h?.usd;
    const pctStr = typeof pct === 'number' ? ` (${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%)` : '';
    return `${c?.name} (${c?.symbol})${pctStr}`;
  });

  return [
    {
      id: `cg-trending-${new Date().toISOString().slice(0, 13)}`,
      sourceId: 'coingecko',
      sourceLabelHe: 'שווקים וקריפטו · הכי מחופשים עכשיו',
      category: 'world_pulse',
      categoryLabelHe: 'שווקים חמים',
      accentHex: '#14b8a6',
      title: `המטבעות והנכסים הכי חמים ב-24 השעות האחרונות: ${topCoins.map((c) => c?.symbol).join(' · ')}`,
      summary: `במוקד החיפושים העולמי כרגע: ${summaryParts.join(' • ')}`,
      url: 'https://www.coingecko.com/en/highlights/trending-crypto',
      imageUrl: topCoins[0]?.large,
      publishedAt: new Date().toISOString(),
      isRtl: true,
      metaBadge: 'עדכון שוק חי',
      domainLabel: 'coingecko.com',
    },
  ];
}

/** Round-robin interleave buckets so the feed constantly stays varied & interesting */
function interleaveBuckets(buckets: LiveFetchedItem[][]): LiveFetchedItem[] {
  const nonEmpty = buckets.filter((b) => b.length > 0);
  const result: LiveFetchedItem[] = [];
  const seenIds = new Set<string>();
  let round = 0;
  let added = true;
  while (added) {
    added = false;
    for (const bucket of nonEmpty) {
      const item = bucket[round];
      if (item && !seenIds.has(item.id)) {
        seenIds.add(item.id);
        result.push(item);
        added = true;
      }
    }
    round += 1;
  }
  return result;
}

export function getCachedMultiSourceFeed(): MultiSourceFeedSnapshot | null {
  const cached = readTtlCache<MultiSourceFeedSnapshot>(CACHE_KEY);
  return cached?.value?.items?.length ? sanitizeSnapshot(cached.value) : null;
}

export async function fetchMultiSourceLiveFeed(forceRefresh = false): Promise<MultiSourceFeedSnapshot> {
  const cached = readTtlCache<MultiSourceFeedSnapshot>(CACHE_KEY);
  if (cached && !cached.isStale && !forceRefresh && cached.value.items.length > 0) {
    return sanitizeSnapshot(cached.value);
  }

  const [israelRes, wikiRes, spaceRes, hnRes, redditRes, marketsRes] = await Promise.allSettled([
    fetchIsraeliNewsItems(forceRefresh),
    fetchHebrewWikipediaItems(),
    fetchSpaceScienceItems(),
    fetchHackerNewsItems(),
    fetchRedditItems(),
    fetchTrendingMarketsItem(),
  ]);

  const israel = israelRes.status === 'fulfilled' && Array.isArray(israelRes.value) ? israelRes.value : [];
  const wiki = wikiRes.status === 'fulfilled' && Array.isArray(wikiRes.value) ? wikiRes.value : [];
  const space = spaceRes.status === 'fulfilled' && Array.isArray(spaceRes.value) ? spaceRes.value : [];
  const hn = hnRes.status === 'fulfilled' && Array.isArray(hnRes.value) ? hnRes.value : [];
  const reddit = redditRes.status === 'fulfilled' && Array.isArray(redditRes.value) ? redditRes.value : [];
  const markets = marketsRes.status === 'fulfilled' && Array.isArray(marketsRes.value) ? marketsRes.value : [];

  const loadedSources: string[] = [];
  if (israel.length > 0) loadedSources.push('חדשות ישראל');
  if (wiki.length > 0) loadedSources.push('ויקיפדיה עברית');
  if (space.length > 0) loadedSources.push('חלל ומדע');
  if (hn.length > 0) loadedSources.push('Hacker News');
  if (reddit.length > 0) loadedSources.push('Reddit');
  if (markets.length > 0) loadedSources.push('שווקים חיים');

  const items = interleaveBuckets([israel, wiki, space, hn, reddit, markets]);

  const snapshot: MultiSourceFeedSnapshot = {
    items,
    loadedSources,
    fetchedAt: Date.now(),
  };

  if (items.length > 0) {
    writeTtlCache(CACHE_KEY, snapshot, CACHE_TTL_MS);
  }

  return snapshot;
}
