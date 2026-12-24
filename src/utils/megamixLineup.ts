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

export const FM_1075_EPISODE_URL = 'https://1075.fm/shows/1342/episode/193431';

export const FM_1075_MEGAMIX_ITEM: MegamixLineupItem = {
  id: 'ext-1075fm-1342-193431',
  source: '1075fm',
  sourceLabelHe: '107.5 FM',
  titleHe: 'מגה-מיקס סופ״ש · רדיו חיפה 107.5',
  djOrScheduleHe: 'תוכנית #1342 · פרק 193431 · שידור מיוחד',
  externalUrl: FM_1075_EPISODE_URL,
  // 1075.fm does not expose a guaranteed public iframe embed policy or static CORS MP3 URL;
  // leave audioUrl omitted so the mixer cleanly displays the legal pop-out card or SomaFM live lane.
  embedUrl: null,
  category: 'party_megamix',
  fallbackRadioId: 'radio-beat-blender',
};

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
 * Never scrapes, downloads, or proxies copyrighted audio streams.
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

  // 1. 107.5 FM episode link (clean show card + pop-out button)
  if (host === '1075.fm' || host.endsWith('.1075.fm')) {
    if (trimmed === FM_1075_EPISODE_URL || parsed.pathname.includes('/shows/1342/episode/193431')) {
      return FM_1075_MEGAMIX_ITEM;
    }
    const epMatch = parsed.pathname.match(/\/shows\/(\d+)\/episode\/(\d+)/i);
    return {
      id: `ext-1075fm-${epMatch ? `${epMatch[1]}-${epMatch[2]}` : Date.now()}`,
      source: '1075fm',
      sourceLabelHe: '107.5 FM',
      titleHe: epMatch ? `שידור מיוחד · פרק #${epMatch[2]}` : 'תוכנית מגה-מיקס · 107.5 FM',
      djOrScheduleHe: epMatch ? `תוכנית #${epMatch[1]} · רדיו חיפה` : 'שידור חיצוני · פתיחה בטאב חדש',
      externalUrl: parsed.toString(),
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
