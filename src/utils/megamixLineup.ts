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

export interface LastPlayedMixRecord {
  kind: 'zero_api' | 'external_lineup' | 'radio';
  id: string;
  titleHe: string;
  subtitleHe: string;
  url?: string;
  radioId?: string;
  category?: Exclude<PlayerStationCategoryId, 'favorites'>;
}

export const FM_1075_SHOW_INDEX_URL = 'https://1075.fm/shows/%D7%9E%D7%92%D7%94-%D7%9E%D7%99%D7%A7%D7%A1';
export const FM_1075_DEFAULT_EPISODE_ID = '191823';
export const FM_1075_EPISODE_URL = 'https://1075.fm/shows/1342/episode/191823';

export interface Fm1075MegamixEpisode {
  id: string;
  episodeId: string;
  titleHe: string;
  djOrScheduleHe: string;
  dateHe?: string;
  durationHe?: string;
  audioUrl: string;
  pageUrl: string;
}

export function buildProxiedStreamUrl(audioUrl: string): string {
  const clean = audioUrl.trim();
  if (!clean) return '';
  if (clean.startsWith('/api/media/stream?')) return clean;
  return `/api/media/stream?url=${encodeURIComponent(clean)}`;
}

export const FALLBACK_FM_1075_MEGAMIXES: readonly Fm1075MegamixEpisode[] = [
  {
    id: 'fm1075-ep-191823',
    episodeId: '191823',
    titleHe: 'מגה-מיקס סופ״ש · פרק #191823',
    djOrScheduleHe: 'רדיו חיפה 107.5 FM · סט דאנס ומסיבות',
    dateHe: 'שידור מומלץ',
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
];

let cachedFmMegamixes: { episodes: Fm1075MegamixEpisode[]; fetchedAt: number } | null = null;
const FM_MEGAMIXES_TTL_MS = 10 * 60 * 1000;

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
  };
}

/**
 * Fetches playable 107.5 FM Megamix episodes from `GET /api/media/megamixes`,
 * keeping episode `191823` as the featured default when present.
 */
export async function fetchFm1075Megamixes(): Promise<Fm1075MegamixEpisode[]> {
  if (cachedFmMegamixes && Date.now() - cachedFmMegamixes.fetchedAt < FM_MEGAMIXES_TTL_MS) {
    return cachedFmMegamixes.episodes;
  }
  const fallback = [...FALLBACK_FM_1075_MEGAMIXES];
  if (typeof window === 'undefined') return fallback;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4500);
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
        // Put default episode 191823 first if present while keeping all other episodes in order
        const defIdx = sanitized.findIndex(
          (ep) => ep.episodeId === FM_1075_DEFAULT_EPISODE_ID || ep.pageUrl.includes(FM_1075_DEFAULT_EPISODE_ID),
        );
        const ordered =
          defIdx > 0
            ? [sanitized[defIdx], ...sanitized.slice(0, defIdx), ...sanitized.slice(defIdx + 1)]
            : sanitized;
        cachedFmMegamixes = { episodes: ordered, fetchedAt: Date.now() };
        return ordered;
      }
    }
  } catch {
    window.clearTimeout(timer);
  }

  cachedFmMegamixes = { episodes: fallback, fetchedAt: Date.now() };
  return fallback;
}

export function episodeToLineupItem(ep: Fm1075MegamixEpisode): MegamixLineupItem {
  return {
    id: ep.id,
    source: '1075fm',
    sourceLabelHe: '107.5 FM',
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
