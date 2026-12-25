import type { PlayerStationCategoryId } from './zeroApiMedia';

export type ExternalShowSource = '1075fm' | 'mixcloud' | 'soundcloud' | 'external_radio';

export interface MegamixLineupItem {
  id: string;
  source: ExternalShowSource;
  sourceLabelHe: string;
  titleHe: string;
  djOrScheduleHe: string;
  externalUrl: string;
  /** Official embed URL only when permitted (Mixcloud/SoundCloud widget); null renders a sleek external show card. */
  embedUrl: string | null;
  /** Optional legal direct MP3/audio stream URL for native <audio> deck playback inside the mixer. */
  audioUrl?: string;
  category: Exclude<PlayerStationCategoryId, 'favorites'>;
  fallbackRadioId?: string;
}

export function isSafeDirectAudioUrl(raw?: string | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isDirectPlayableMediaUrl(raw?: string | null): boolean {
  if (!isSafeDirectAudioUrl(raw)) return false;
  const url = raw!.trim().toLowerCase();
  return (
    /\.(mp3|m4a|aac|ogg|wav|m3u8)(\?|$)/i.test(url) ||
    /livecdn\.biz|cybercdn\.live|icecast|streamguys|omnycontent|spreaker|audioboom|buzzsprout|cloudfront\.net\/.+\.(mp3|m4a)/i.test(
      url,
    )
  );
}

export interface LastPlayedMixRecord {
  kind: 'zero_api' | 'external_lineup' | 'radio';
  id: string;
  titleHe: string;
  subtitleHe: string;
  url?: string;
  radioId?: string;
  category?: Exclude<PlayerStationCategoryId, 'favorites'>;
}

export const FM_1075_SHOW_INDEX_URL =
  'https://1075.fm/shows/%D7%9E%D7%92%D7%94-%D7%9E%D7%99%D7%A7%D7%A1';
export const FM_1075_DEFAULT_EPISODE_ID = '191823';
export const FM_1075_EPISODE_URL = 'https://1075.fm/shows/1342/episode/191823';
export const FM_1075_LIVE_STREAM_URL = 'https://cdn.cybercdn.live/Haifa/Live/icecast.audio';
export const FM_1075_LIVE_STREAM_BACKUP_URL = 'https://1075.livecdn.biz/radiohaifa';

export interface Fm1075MegamixEpisode {
  id: string;
  episodeId: string;
  titleHe: string;
  djOrScheduleHe: string;
  dateHe?: string;
  durationHe?: string;
  audioUrl: string;
  pageUrl: string;
  isLiveStream?: boolean;
  isNew?: boolean;
  discoveredAt?: number;
}

export interface Fm1075SyncResult {
  episodes: Fm1075MegamixEpisode[];
  newlyAddedCount: number;
  lastSyncedAt: number;
  source: 'api' | 'live_scrape' | 'cache';
}

export function buildProxiedStreamUrl(audioUrl: string): string {
  const clean = audioUrl.trim();
  if (!clean) return '';
  if (clean.startsWith('/api/media/stream?')) return clean;
  return `/api/media/stream?url=${encodeURIComponent(clean)}`;
}

export const FM_1075_LIVE_RADIO_EPISODE: Fm1075MegamixEpisode = {
  id: 'fm1075-live-haifa',
  episodeId: 'live-1075',
  titleHe: 'רדיו חיפה 107.5 FM · שידור חי 24/7',
  djOrScheduleHe: 'שידור רדיו חי ישיר · מוזיקה, מגה-מיקס ודאנס',
  dateHe: 'שידור חי',
  durationHe: 'LIVE',
  audioUrl: FM_1075_LIVE_STREAM_URL,
  pageUrl: FM_1075_SHOW_INDEX_URL,
  isLiveStream: true,
};

export const FALLBACK_FM_1075_MEGAMIXES: readonly Fm1075MegamixEpisode[] = [
  FM_1075_LIVE_RADIO_EPISODE,
  {
    id: 'fm1075-ep-191823',
    episodeId: '191823',
    titleHe: 'מגה-מיקס סופ״ש · פרק #191823',
    djOrScheduleHe: 'רדיו חיפה 107.5 FM · סט דאנס ומסיבות',
    dateHe: 'סט מומלץ',
    durationHe: '58:00',
    audioUrl: 'https://1075.fm/shows/1342/episode/191823',
    pageUrl: FM_1075_EPISODE_URL,
  },
  {
    id: 'fm1075-ep-193431',
    episodeId: '193431',
    titleHe: 'מגה-מיקס לילה · פרק #193431',
    djOrScheduleHe: 'רדיו חיפה 107.5 FM · רמיקסים ודאנס',
    dateHe: 'סופ״ש',
    durationHe: '56:00',
    audioUrl: 'https://1075.fm/shows/1342/episode/193431',
    pageUrl: 'https://1075.fm/shows/1342/episode/193431',
  },
  {
    id: 'fm1075-ep-192910',
    episodeId: '192910',
    titleHe: 'מגה-מיקס קלאב והאוס · פרק #192910',
    djOrScheduleHe: 'רדיו חיפה 107.5 FM · סטים מלאים',
    dateHe: 'ארכיון 107.5',
    durationHe: '59:00',
    audioUrl: 'https://1075.fm/shows/1342/episode/192910',
    pageUrl: 'https://1075.fm/shows/1342/episode/192910',
  },
  {
    id: 'fm1075-ep-190412',
    episodeId: '190412',
    titleHe: 'מגה-מיקס להיטים ברצף · פרק #190412',
    djOrScheduleHe: 'רדיו חיפה 107.5 FM · דאנס והיפ-הופ',
    dateHe: 'ארכיון 107.5',
    durationHe: '57:00',
    audioUrl: 'https://1075.fm/shows/1342/episode/190412',
    pageUrl: 'https://1075.fm/shows/1342/episode/190412',
  },
];

const FM_STORAGE_KEY = 'chatfxp-fm1075-megamixes-v2';
const FM_MEGAMIXES_TTL_MS = 15 * 60 * 1000;

interface StoredFm1075Catalog {
  episodes: Fm1075MegamixEpisode[];
  lastSyncedAt: number;
}

let cachedFmMegamixes: StoredFm1075Catalog | null = null;

function loadStoredCatalog(): StoredFm1075Catalog | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(FM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredFm1075Catalog>;
    if (!Array.isArray(parsed.episodes) || parsed.episodes.length === 0) return null;
    const clean = parsed.episodes
      .map((ep, i) => sanitizeFmEpisode(ep, i))
      .filter((ep): ep is Fm1075MegamixEpisode => ep !== null);
    if (clean.length === 0) return null;
    return {
      episodes: ensureLiveStreamFirst(clean),
      lastSyncedAt: typeof parsed.lastSyncedAt === 'number' ? parsed.lastSyncedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

function saveStoredCatalog(catalog: StoredFm1075Catalog): void {
  cachedFmMegamixes = catalog;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FM_STORAGE_KEY, JSON.stringify(catalog));
  } catch {
    // ignore quota
  }
}

function ensureLiveStreamFirst(list: Fm1075MegamixEpisode[]): Fm1075MegamixEpisode[] {
  const seen = new Set<string>();
  const deduped: Fm1075MegamixEpisode[] = [];
  for (const ep of list) {
    const key = ep.episodeId || ep.id;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(ep);
  }
  const hasLive = deduped.some((e) => e.isLiveStream || e.episodeId === 'live-1075');
  return hasLive ? deduped : [FM_1075_LIVE_RADIO_EPISODE, ...deduped];
}

function mergeEpisodeLists(
  incoming: Fm1075MegamixEpisode[],
  existing: Fm1075MegamixEpisode[],
): { merged: Fm1075MegamixEpisode[]; newlyAddedCount: number } {
  const existingMap = new Map<string, Fm1075MegamixEpisode>();
  for (const ep of existing) {
    existingMap.set(ep.episodeId, ep);
  }

  let newlyAddedCount = 0;
  const now = Date.now();
  const nextEpisodes: Fm1075MegamixEpisode[] = [];
  const seen = new Set<string>();

  for (const rawEp of incoming) {
    const key = rawEp.episodeId;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const prev = existingMap.get(key);
    if (!prev && !rawEp.isLiveStream) {
      newlyAddedCount += 1;
      nextEpisodes.push({
        ...rawEp,
        isNew: true,
        discoveredAt: now,
      });
    } else if (prev) {
      // Preserve previously resolved direct MP3 audioUrl if incoming only has page URL
      const bestAudioUrl = isDirectPlayableMediaUrl(rawEp.audioUrl)
        ? rawEp.audioUrl
        : isDirectPlayableMediaUrl(prev.audioUrl)
          ? prev.audioUrl
          : rawEp.audioUrl || prev.audioUrl;
      nextEpisodes.push({
        ...prev,
        ...rawEp,
        audioUrl: bestAudioUrl,
        isNew: prev.isNew && prev.discoveredAt ? now - prev.discoveredAt < 48 * 3600 * 1000 : false,
      });
    } else {
      nextEpisodes.push(rawEp);
    }
  }

  for (const ep of existing) {
    if (!seen.has(ep.episodeId)) {
      seen.add(ep.episodeId);
      nextEpisodes.push(ep);
    }
  }

  return {
    merged: ensureLiveStreamFirst(nextEpisodes).slice(0, 40),
    newlyAddedCount,
  };
}

function sanitizeFmEpisode(raw: unknown, idx: number): Fm1075MegamixEpisode | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const audioUrl =
    typeof obj.audioUrl === 'string'
      ? obj.audioUrl.trim()
      : typeof obj.streamUrl === 'string'
        ? obj.streamUrl.trim()
        : typeof obj.mp3Url === 'string'
          ? obj.mp3Url.trim()
          : typeof obj.url === 'string'
            ? obj.url.trim()
            : '';
  const pageUrl =
    typeof obj.pageUrl === 'string' && obj.pageUrl.trim()
      ? obj.pageUrl.trim()
      : typeof obj.episodeUrl === 'string' && obj.episodeUrl.trim()
        ? obj.episodeUrl.trim()
        : FM_1075_SHOW_INDEX_URL;

  const rawEpId =
    typeof obj.episodeId === 'string' || typeof obj.episodeId === 'number'
      ? String(obj.episodeId).trim()
      : typeof obj.id === 'string' || typeof obj.id === 'number'
        ? String(obj.id).trim()
        : '';
  const matchFromUrl = `${pageUrl} ${audioUrl}`.match(/episode\/(\d+)/i);
  const episodeId = rawEpId.replace(/[^a-zA-Z0-9_-]/g, '') || matchFromUrl?.[1] || `ep-${idx + 1}`;

  const titleHe =
    typeof obj.titleHe === 'string' && obj.titleHe.trim()
      ? obj.titleHe.trim().slice(0, 110)
      : typeof obj.title === 'string' && obj.title.trim()
        ? obj.title.trim().slice(0, 110)
        : `מגה-מיקס 107.5 FM · פרק #${episodeId}`;

  const dateHe =
    typeof obj.dateHe === 'string' && obj.dateHe.trim()
      ? obj.dateHe.trim().slice(0, 40)
      : typeof obj.publishedAt === 'string' && obj.publishedAt.trim()
        ? obj.publishedAt.trim().slice(0, 40)
        : typeof obj.date === 'string' && obj.date.trim()
          ? obj.date.trim().slice(0, 40)
          : undefined;

  const durationHe =
    typeof obj.durationHe === 'string' && obj.durationHe.trim()
      ? obj.durationHe.trim().slice(0, 24)
      : typeof obj.duration === 'string' && obj.duration.trim()
        ? obj.duration.trim().slice(0, 24)
        : undefined;

  const djOrScheduleHe =
    typeof obj.djOrScheduleHe === 'string' && obj.djOrScheduleHe.trim()
      ? obj.djOrScheduleHe.trim().slice(0, 80)
      : typeof obj.subtitle === 'string' && obj.subtitle.trim()
        ? obj.subtitle.trim().slice(0, 80)
        : dateHe
          ? `107.5 FM · ${dateHe}`
          : 'רדיו חיפה 107.5 FM · מגה-מיקס';

  if (!audioUrl && !pageUrl) return null;

  return {
    id: `fm1075-${episodeId}`,
    episodeId,
    titleHe,
    djOrScheduleHe,
    dateHe,
    durationHe,
    audioUrl: audioUrl || pageUrl,
    pageUrl,
    isLiveStream: Boolean(obj.isLiveStream) || episodeId === 'live-1075',
    isNew: Boolean(obj.isNew),
    discoveredAt: typeof obj.discoveredAt === 'number' ? obj.discoveredAt : undefined,
  };
}

async function fetchTextViaCorsProxies(targetUrl: string, timeoutMs = 6500): Promise<string | null> {
  const proxyUrls = [
    `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`,
    `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(targetUrl)}`,
  ];

  for (const proxyUrl of proxyUrls) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(proxyUrl, {
        method: 'GET',
        signal: controller.signal,
      });
      window.clearTimeout(timer);
      if (res.ok) {
        const text = await res.text();
        if (text && text.length > 200) return text;
      }
    } catch {
      window.clearTimeout(timer);
    }
  }
  return null;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts direct playable audio URLs (.mp3 / .m4a / .aac / omny / cdn stream) from raw HTML/JSON.
 */
function extractPlayableAudioUrlFromHtml(html: string): string | null {
  const unescaped = html.replace(/\\\//g, '/');
  const directPatterns = [
    /https?:\/\/[^\s"'<>\\]+?\.(?:mp3|m4a|aac)(?:\?[^\s"'<>\\]*)?/gi,
    /https?:\/\/[^\s"'<>\\]*(?:omnycontent|spreaker|audioboom|buzzsprout|livecdn|cybercdn|1075\.fm\/[^\s"'<>\\]*audio)[^\s"'<>\\]*/gi,
  ];
  for (const pattern of directPatterns) {
    const matches = unescaped.match(pattern);
    if (matches) {
      for (const candidate of matches) {
        const clean = candidate.replace(/["'\\),;]+$/, '');
        if (isSafeDirectAudioUrl(clean) && !/jingle|intro|promo|beep/i.test(clean)) {
          return clean;
        }
      }
    }
  }
  return null;
}

/**
 * Parses the live 1075.fm Megamix show index HTML (`https://1075.fm/shows/%D7%9E%D7%92%D7%94-%D7%9E%D7%99%D7%A7%D7%A1`)
 * to discover new playable episodes automatically.
 */
function parse1075ShowIndexHtml(html: string): Fm1075MegamixEpisode[] {
  const unescaped = html.replace(/\\\//g, '/');
  const discovered: Fm1075MegamixEpisode[] = [];
  const seenIds = new Set<string>();

  // 1. Scan all /shows/<showId>/episode/<episodeId> links and surrounding markup for titles, dates, durations & mp3s
  const epRegex = /(?:https?:\/\/(?:www\.)?1075\.fm)?(\/shows\/[^/"'\s<>]+\/episode\/(\d+))/gi;
  let match: RegExpExecArray | null;
  while ((match = epRegex.exec(unescaped)) !== null) {
    const path = match[1];
    const epId = match[2];
    if (!epId || seenIds.has(epId)) continue;
    seenIds.add(epId);

    const start = Math.max(0, match.index - 450);
    const end = Math.min(unescaped.length, match.index + 950);
    const snippet = unescaped.slice(start, end);

    const mp3InSnippet = extractPlayableAudioUrlFromHtml(snippet);
    const dateMatch = snippet.match(/(\d{1,2}[./-]\d{1,2}[./-]\d{2,4})/);
    const durationMatch = snippet.match(/\b(\d{1,2}:\d{2}(?::\d{2})?)\b/);

    // Extract clean Hebrew title from nearby heading, aria-label, title attr, or anchor text
    const titleMatch =
      snippet.match(/<h[1-5][^>]*>([^<]{4,100})<\/h[1-5]>/i) ||
      snippet.match(/title=["']([^"']{4,100})["']/i) ||
      snippet.match(/aria-label=["']([^"']{4,100})["']/i) ||
      snippet.match(/>([^<]*מגה[\s-]*מיקס[^<]{0,70})</i);

    const rawTitle = titleMatch ? decodeHtmlEntities(titleMatch[1]) : '';
    const titleHe =
      rawTitle && rawTitle.length >= 4 && !/^https?:/i.test(rawTitle)
        ? rawTitle
        : dateMatch
          ? `מגה-מיקס 107.5 FM · ${dateMatch[1]}`
          : `מגה-מיקס 107.5 FM · פרק #${epId}`;

    const pageUrl = `https://1075.fm${path}`;
    discovered.push({
      id: `fm1075-${epId}`,
      episodeId: epId,
      titleHe,
      djOrScheduleHe: dateMatch
        ? `רדיו חיפה 107.5 FM · ${dateMatch[1]}`
        : 'רדיו חיפה 107.5 FM · מגה-מיקס',
      dateHe: dateMatch?.[1] || '107.5 FM',
      durationHe: durationMatch?.[1] || '58:00',
      audioUrl: mp3InSnippet || pageUrl,
      pageUrl,
    });

    if (discovered.length >= 24) break;
  }

  // 2. Also scan standalone direct .mp3 links on the show page if embedded outside episode links
  const mp3Regex = /https?:\/\/[^\s"'<>\\]+?\.(?:mp3|m4a)(?:\?[^\s"'<>\\]*)?/gi;
  let mp3Match: RegExpExecArray | null;
  let mp3Idx = 0;
  while ((mp3Match = mp3Regex.exec(unescaped)) !== null && discovered.length < 28) {
    const url = mp3Match[0].replace(/["'\\),;]+$/, '');
    if (!isSafeDirectAudioUrl(url) || /jingle|intro|promo|beep/i.test(url)) continue;
    if (discovered.some((ep) => ep.audioUrl === url)) continue;
    mp3Idx += 1;
    const idFromFile = url.match(/(\d{4,9})/)?.[1] || `mp3-${mp3Idx}`;
    if (seenIds.has(idFromFile)) continue;
    seenIds.add(idFromFile);
    discovered.push({
      id: `fm1075-${idFromFile}`,
      episodeId: idFromFile,
      titleHe: `מגה-מיקס 107.5 FM · סט מלא #${idFromFile}`,
      djOrScheduleHe: 'רדיו חיפה 107.5 FM · האזנה ישירה',
      dateHe: 'סונכרן מ-1075.fm',
      durationHe: '58:00',
      audioUrl: url,
      pageUrl: FM_1075_SHOW_INDEX_URL,
    });
  }

  return discovered;
}

/**
 * Resolves the direct playable .mp3 / audio stream URL for a 107.5 FM episode page on demand,
 * caching the resolved stream URL in localStorage so subsequent plays start immediately.
 */
export async function resolveFm1075EpisodeAudioUrl(
  episode: Fm1075MegamixEpisode,
): Promise<string | null> {
  if (isDirectPlayableMediaUrl(episode.audioUrl)) {
    return episode.audioUrl;
  }
  if (typeof window === 'undefined') return null;

  // Try scraping the specific episode page via CORS-safe public proxy
  const html = await fetchTextViaCorsProxies(episode.pageUrl, 6000);
  if (!html) return null;

  const directUrl = extractPlayableAudioUrlFromHtml(html);
  if (directUrl) {
    // Persist resolved audio URL in cached catalog
    const stored = cachedFmMegamixes || loadStoredCatalog();
    if (stored) {
      const updated = stored.episodes.map((ep) =>
        ep.episodeId === episode.episodeId ? { ...ep, audioUrl: directUrl } : ep,
      );
      saveStoredCatalog({ episodes: updated, lastSyncedAt: stored.lastSyncedAt });
    }
    return directUrl;
  }

  return null;
}

/**
 * Fetches & auto-syncs playable 107.5 FM Megamix episodes from:
 * 1) `GET /api/media/megamixes` (if backend worker is live)
 * 2) Direct live auto-discovery from `https://1075.fm/shows/%D7%9E%D7%92%D7%94-%D7%9E%D7%99%D7%A7%D7%A1`
 * Automatically merges & persists newly discovered episodes in localStorage!
 */
export async function syncFm1075Megamixes(options?: {
  forceRefresh?: boolean;
}): Promise<Fm1075SyncResult> {
  const force = Boolean(options?.forceRefresh);
  const stored = cachedFmMegamixes || loadStoredCatalog();
  const baseEpisodes = stored?.episodes || [...FALLBACK_FM_1075_MEGAMIXES];

  if (
    !force &&
    stored &&
    Date.now() - stored.lastSyncedAt < FM_MEGAMIXES_TTL_MS &&
    stored.episodes.length > 0
  ) {
    return {
      episodes: stored.episodes,
      newlyAddedCount: 0,
      lastSyncedAt: stored.lastSyncedAt,
      source: 'cache',
    };
  }

  if (typeof window === 'undefined') {
    return {
      episodes: baseEpisodes,
      newlyAddedCount: 0,
      lastSyncedAt: Date.now(),
      source: 'cache',
    };
  }

  // Tier 1: Backend API if available
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3800);
  try {
    const res = await fetch('/api/media/megamixes', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const payload = (await res.json()) as unknown;
      const list = Array.isArray(payload)
        ? payload
        : payload && typeof payload === 'object'
          ? Array.isArray((payload as { episodes?: unknown[] }).episodes)
            ? (payload as { episodes: unknown[] }).episodes
            : Array.isArray((payload as { items?: unknown[] }).items)
              ? (payload as { items: unknown[] }).items
              : []
          : [];
      const sanitized = list
        .map((item, idx) => sanitizeFmEpisode(item, idx))
        .filter((item): item is Fm1075MegamixEpisode => item !== null);
      if (sanitized.length > 0) {
        const { merged, newlyAddedCount } = mergeEpisodeLists(sanitized, baseEpisodes);
        const now = Date.now();
        saveStoredCatalog({ episodes: merged, lastSyncedAt: now });
        return { episodes: merged, newlyAddedCount, lastSyncedAt: now, source: 'api' };
      }
    }
  } catch {
    window.clearTimeout(timer);
  }

  // Tier 2: Direct live scrape of https://1075.fm/shows/%D7%9E%D7%92%D7%94-%D7%9E%D7%99%D7%A7%D7%A1
  try {
    const html = await fetchTextViaCorsProxies(FM_1075_SHOW_INDEX_URL, 6500);
    if (html) {
      const scraped = parse1075ShowIndexHtml(html);
      if (scraped.length > 0) {
        const { merged, newlyAddedCount } = mergeEpisodeLists(scraped, baseEpisodes);
        const now = Date.now();
        saveStoredCatalog({ episodes: merged, lastSyncedAt: now });
        return { episodes: merged, newlyAddedCount, lastSyncedAt: now, source: 'live_scrape' };
      }
    }
  } catch {
    // fallback gracefully
  }

  const fallbackMerged = ensureLiveStreamFirst(baseEpisodes);
  const now = Date.now();
  saveStoredCatalog({ episodes: fallbackMerged, lastSyncedAt: now });
  return {
    episodes: fallbackMerged,
    newlyAddedCount: 0,
    lastSyncedAt: now,
    source: 'cache',
  };
}

/** Backward-compatible helper */
export async function fetchFm1075Megamixes(): Promise<Fm1075MegamixEpisode[]> {
  const result = await syncFm1075Megamixes();
  return result.episodes;
}

/**
 * Adds a 107.5 FM episode URL or direct .mp3 URL directly into the saved Megamix list.
 */
export async function addFm1075EpisodeFromUrl(rawUrl: string): Promise<{
  episode: Fm1075MegamixEpisode | null;
  episodes: Fm1075MegamixEpisode[];
}> {
  const trimmed = rawUrl.trim();
  const stored = cachedFmMegamixes || loadStoredCatalog();
  const current = stored?.episodes || [...FALLBACK_FM_1075_MEGAMIXES];
  if (!isSafeDirectAudioUrl(trimmed)) {
    return { episode: null, episodes: current };
  }

  const epMatch = trimmed.match(/episode\/(\d+)/i);
  const episodeId = epMatch?.[1] || `custom-${Date.now().toString().slice(-6)}`;
  const isDirect = isDirectPlayableMediaUrl(trimmed);

  const newEp: Fm1075MegamixEpisode = {
    id: `fm1075-${episodeId}`,
    episodeId,
    titleHe: epMatch
      ? `מגה-מיקס 107.5 FM · פרק #${epMatch[1]}`
      : 'סט מגה-מיקס חדש · 107.5 FM',
    djOrScheduleHe: 'נוסף ידנית · האזנה ישירה',
    dateHe: 'חדש!',
    durationHe: '58:00',
    audioUrl: trimmed,
    pageUrl: trimmed,
    isNew: true,
    discoveredAt: Date.now(),
  };

  if (!isDirect && /1075\.fm/i.test(trimmed)) {
    const resolved = await resolveFm1075EpisodeAudioUrl(newEp);
    if (resolved) newEp.audioUrl = resolved;
  }

  const { merged } = mergeEpisodeLists([newEp], current);
  saveStoredCatalog({ episodes: merged, lastSyncedAt: Date.now() });
  return { episode: newEp, episodes: merged };
}

export function episodeToLineupItem(ep: Fm1075MegamixEpisode): MegamixLineupItem {
  return {
    id: ep.id,
    source: '1075fm',
    sourceLabelHe: ep.isLiveStream ? '107.5 FM חי' : '107.5 FM',
    titleHe: ep.titleHe,
    djOrScheduleHe: ep.djOrScheduleHe,
    externalUrl: ep.pageUrl,
    embedUrl: null,
    audioUrl: ep.audioUrl,
    category: 'party_megamix',
    fallbackRadioId: 'radio-beat-blender',
  };
}

export const FM_1075_MEGAMIX_ITEM: MegamixLineupItem = episodeToLineupItem(
  FALLBACK_FM_1075_MEGAMIXES[0],
);

export const EXTERNAL_MEGAMIX_LINEUP: readonly MegamixLineupItem[] = [
  FM_1075_MEGAMIX_ITEM,
  {
    id: 'ext-radio-beat-blender',
    source: 'external_radio',
    sourceLabelHe: 'SomaFM · חי',
    titleHe: 'ביט בלנדר · דאנס ואלקטרוני רציף',
    djOrScheduleHe: 'רדיו לייב 24/7 · זרם אודיו יציב',
    externalUrl: 'https://somafm.com/beatblender/',
    embedUrl: null,
    category: 'party_megamix',
    fallbackRadioId: 'radio-beat-blender',
  },
  {
    id: 'ext-radio-groove-salad',
    source: 'external_radio',
    sourceLabelHe: 'SomaFM · חי',
    titleHe: 'גרוב סלט · צ׳יל ואלקטרוני רך',
    djOrScheduleHe: 'רדיו לייב 24/7 · גיבוי שקט לגלישה',
    externalUrl: 'https://somafm.com/groovesalad/',
    embedUrl: null,
    category: 'chill_bg',
    fallbackRadioId: 'radio-groove-salad',
  },
] as const;

/**
 * Safely parses official embeddable Mixcloud, SoundCloud, or 107.5 FM external lineup links.
 */
export function parseOfficialExternalEmbedUrl(rawInput: string): MegamixLineupItem | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 600) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;

  const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();

  // 1. 107.5 FM episode link (playable via native player + stream proxy fallback)
  if (host === '1075.fm' || host.endsWith('.1075.fm')) {
    if (
      trimmed === FM_1075_EPISODE_URL ||
      parsed.pathname.includes(`/episode/${FM_1075_DEFAULT_EPISODE_ID}`)
    ) {
      return FM_1075_MEGAMIX_ITEM;
    }
    const epMatch = parsed.pathname.match(/\/shows\/([^/]+)\/episode\/(\d+)/i);
    return {
      id: `ext-1075fm-${epMatch ? epMatch[2] : Date.now()}`,
      source: '1075fm',
      sourceLabelHe: '107.5 FM',
      titleHe: epMatch ? `מגה-מיקס 107.5 FM · פרק #${epMatch[2]}` : 'תוכנית מגה-מיקס · 107.5 FM',
      djOrScheduleHe: 'רדיו חיפה 107.5 FM · האזנה ישירה',
      externalUrl: parsed.toString(),
      audioUrl: parsed.toString(),
      embedUrl: null,
      category: 'party_megamix',
      fallbackRadioId: 'radio-beat-blender',
    };
  }

  // 2. Mixcloud official widget embed
  if (host === 'mixcloud.com' || host.endsWith('.mixcloud.com')) {
    const feedPath = parsed.pathname.startsWith('/') ? parsed.pathname : `/${parsed.pathname}`;
    if (feedPath.length < 4) return null;
    const widgetUrl = `https://player-widget.mixcloud.com/widget/iframe/?hide_cover=1&mini=1&light=0&feed=${encodeURIComponent(feedPath)}`;
    return {
      id: `ext-mixcloud-${feedPath.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48)}`,
      source: 'mixcloud',
      sourceLabelHe: 'Mixcloud',
      titleHe: decodeURIComponent(feedPath.split('/').filter(Boolean).pop() || 'Mixcloud Mix').replace(/[-_]+/g, ' '),
      djOrScheduleHe: 'סט DJ רשמי · Mixcloud Embed',
      externalUrl: parsed.toString(),
      embedUrl: widgetUrl,
      category: 'party_megamix',
      fallbackRadioId: 'radio-beat-blender',
    };
  }

  // 3. SoundCloud official widget embed
  if (host === 'soundcloud.com' || host.endsWith('.soundcloud.com')) {
    if (parsed.pathname.length < 4) return null;
    const widgetUrl = `https://w.soundcloud.com/player/?url=${encodeURIComponent(parsed.toString())}&color=%230f5e43&auto_play=true&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false`;
    return {
      id: `ext-soundcloud-${parsed.pathname.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48)}`,
      source: 'soundcloud',
      sourceLabelHe: 'SoundCloud',
      titleHe: decodeURIComponent(parsed.pathname.split('/').filter(Boolean).pop() || 'SoundCloud Track').replace(/[-_]+/g, ' '),
      djOrScheduleHe: 'סט / רצועה רשמית · SoundCloud Embed',
      externalUrl: parsed.toString(),
      embedUrl: widgetUrl,
      category: 'party_megamix',
      fallbackRadioId: 'radio-beat-blender',
    };
  }

  return null;
}

const EXTERNAL_LINEUP_EVENT = 'cfxp:dock-external-lineup';

export function requestExternalLineupPlayback(item: MegamixLineupItem): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<{ item: MegamixLineupItem }>(EXTERNAL_LINEUP_EVENT, {
      detail: { item },
    }),
  );
}

export function subscribeExternalLineupPlayback(
  listener: (item: MegamixLineupItem) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (ev: Event) => {
    const ce = ev as CustomEvent<{ item: MegamixLineupItem }>;
    if (ce.detail?.item) listener(ce.detail.item);
  };
  window.addEventListener(EXTERNAL_LINEUP_EVENT, handler);
  return () => window.removeEventListener(EXTERNAL_LINEUP_EVENT, handler);
}

const VIBE_LOCK_STORAGE_KEY = 'chatfxp-player-vibe-lock-v1';
const LAST_WORKING_MIX_KEY = 'chatfxp-player-last-working-v1';

export function loadVibeLock(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(VIBE_LOCK_STORAGE_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

export function saveVibeLock(locked: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VIBE_LOCK_STORAGE_KEY, locked ? '1' : '0');
  } catch {
    // ignore
  }
}

export function loadLastWorkingMix(): LastPlayedMixRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_WORKING_MIX_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastPlayedMixRecord>;
    if (!parsed || typeof parsed.id !== 'string' || typeof parsed.titleHe !== 'string') {
      return null;
    }
    return {
      kind:
        parsed.kind === 'external_lineup' || parsed.kind === 'radio' ? parsed.kind : 'zero_api',
      id: parsed.id,
      titleHe: parsed.titleHe,
      subtitleHe: typeof parsed.subtitleHe === 'string' ? parsed.subtitleHe : '',
      url: typeof parsed.url === 'string' ? parsed.url : undefined,
      radioId: typeof parsed.radioId === 'string' ? parsed.radioId : undefined,
      category: parsed.category,
    };
  } catch {
    return null;
  }
}

export function saveLastWorkingMix(record: LastPlayedMixRecord): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LAST_WORKING_MIX_KEY, JSON.stringify(record));
  } catch {
    // ignore
  }
}
