import type {
  ContextMediaKind,
  ContextMediaProvider,
  ContextMediaSetting,
  SubsiteId,
} from '../types/portal';
import { sendCoreOsEvent } from '../lib/coreOsClient';

export interface ZeroApiMediaRef {
  id: string;
  provider: ContextMediaProvider;
  mediaKind: ContextMediaKind;
  sourceUrl: string;
  embedUrl: string;
  thumbnailUrl?: string;
  titleHe: string;
  subtitleHe: string;
  kindLabelHe: string;
  isShort?: boolean;
}

const SPOTIFY_KIND_LABELS: Record<'track' | 'album' | 'playlist' | 'episode' | 'show' | 'artist', string> = {
  track: 'שיר · Spotify',
  album: 'אלבום · Spotify',
  playlist: 'פלייליסט · Spotify',
  episode: 'פרק פודקאסט · Spotify',
  show: 'פודקאסט · Spotify',
  artist: 'אמן · Spotify',
};

const YOUTUBE_KIND_LABELS: Record<'video' | 'short' | 'live' | 'playlist', string> = {
  video: 'וידאו · YouTube',
  short: 'Shorts · YouTube',
  live: 'שידור חי · YouTube',
  playlist: 'פלייליסט · YouTube',
};

const SPOTIFY_SINGLE_URL_RE =
  /^(?:https?:\/\/)?(?:open|play)\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:embed\/)?(track|album|playlist|episode|show|artist)\/([a-zA-Z0-9]{22})(?:[/?#].*)?$/i;

const SPOTIFY_URI_RE = /^spotify:(track|album|playlist|episode|show|artist):([a-zA-Z0-9]{22})$/i;

const SPOTIFY_INLINE_RE =
  /(?:https?:\/\/(?:open|play)\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:embed\/)?(track|album|playlist|episode|show|artist)\/([a-zA-Z0-9]{22})(?:[^\s<>"']*)|spotify:(track|album|playlist|episode|show|artist):([a-zA-Z0-9]{22}))/gi;

const YOUTUBE_INLINE_RE =
  /(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch\?[^\s<>"']*v=([a-zA-Z0-9_-]{11})[^\s<>"']*|shorts\/([a-zA-Z0-9_-]{11})(?:[^\s<>"']*)|live\/([a-zA-Z0-9_-]{11})(?:[^\s<>"']*)|embed\/([a-zA-Z0-9_-]{11})(?:[^\s<>"']*)|playlist\?[^\s<>"']*list=([a-zA-Z0-9_-]{10,64})[^\s<>"']*)|youtu\.be\/([a-zA-Z0-9_-]{11})(?:[^\s<>"']*))/gi;

function extractListParam(urlChunk: string): string | null {
  const m = urlChunk.match(/[?&]list=([a-zA-Z0-9_-]{10,64})/i);
  return m ? m[1] : null;
}

/**
 * Parses a single Spotify or YouTube URL (track, album, playlist, episode, show,
 * video, Shorts, livestream, or playlist) into a zero-API embed specification.
 * Uses only official Spotify Embeds and privacy-enhanced youtube-nocookie.com embeds.
 */
export function parseZeroApiMediaUrl(
  rawInput: string,
  customTitleHe?: string,
  customSubtitleHe?: string,
): ZeroApiMediaRef | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 500) return null;

  // 1. Spotify URL or URI
  const spMatch = trimmed.match(SPOTIFY_SINGLE_URL_RE) || trimmed.match(SPOTIFY_URI_RE);
  if (spMatch) {
    const kind = spMatch[1].toLowerCase() as 'track' | 'album' | 'playlist' | 'episode' | 'show' | 'artist';
    const id = spMatch[2];
    const kindLabelHe = SPOTIFY_KIND_LABELS[kind];
    return {
      id: `sp_${kind}_${id}`,
      provider: 'spotify',
      mediaKind: kind,
      sourceUrl: `https://open.spotify.com/${kind}/${id}`,
      embedUrl: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`,
      titleHe: customTitleHe?.trim() || kindLabelHe,
      subtitleHe: customSubtitleHe?.trim() || 'הטמעת Spotify רשמית',
      kindLabelHe,
    };
  }

  // 2. YouTube URL (video, Shorts, live, embed, youtu.be, or playlist)
  const ytRe = new RegExp(YOUTUBE_INLINE_RE.source, 'i');
  const ytMatch = trimmed.match(ytRe);
  if (ytMatch) {
    const fullMatched = ytMatch[0];
    const watchId = ytMatch[1];
    const shortsId = ytMatch[2];
    const liveId = ytMatch[3];
    const embedId = ytMatch[4];
    const playlistOnlyId = ytMatch[5];
    const shortUrlId = ytMatch[6];
    const videoId = watchId || shortsId || liveId || embedId || shortUrlId;
    const listParam = playlistOnlyId || extractListParam(fullMatched);

    if (playlistOnlyId && !videoId) {
      const kindLabelHe = YOUTUBE_KIND_LABELS.playlist;
      return {
        id: `yt_pl_${playlistOnlyId}`,
        provider: 'youtube',
        mediaKind: 'playlist',
        sourceUrl: `https://www.youtube.com/playlist?list=${playlistOnlyId}`,
        embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${playlistOnlyId}&rel=0&modestbranding=1`,
        titleHe: customTitleHe?.trim() || kindLabelHe,
        subtitleHe: customSubtitleHe?.trim() || 'פלייליסט YouTube מוטמע (ללא מעקב)',
        kindLabelHe,
      };
    }

    if (videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      const mediaKind: 'video' | 'short' | 'live' = shortsId
        ? 'short'
        : liveId
          ? 'live'
          : 'video';
      const kindLabelHe = YOUTUBE_KIND_LABELS[mediaKind];
      const listQuery = listParam ? `&list=${listParam}` : '';
      return {
        id: `yt_${videoId}`,
        provider: 'youtube',
        mediaKind,
        sourceUrl: shortsId
          ? `https://www.youtube.com/shorts/${videoId}`
          : liveId
            ? `https://www.youtube.com/live/${videoId}`
            : `https://www.youtube.com/watch?v=${videoId}${listQuery}`,
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1${listQuery}`,
        thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        titleHe: customTitleHe?.trim() || kindLabelHe,
        subtitleHe: customSubtitleHe?.trim() || 'נגן YouTube מוגן פרטיות',
        kindLabelHe,
        isShort: mediaKind === 'short',
      };
    }
  }

  return null;
}

/**
 * Extracts all pasted Spotify links (tracks, albums, playlists, episodes, shows) from text.
 */
export function extractSpotifyRefs(text: string, maxItems = 2): ZeroApiMediaRef[] {
  if (!text) return [];
  const seen = new Set<string>();
  const refs: ZeroApiMediaRef[] = [];
  const re = new RegExp(SPOTIFY_INLINE_RE.source, 'gi');
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const kind = (m[1] || m[3] || '').toLowerCase() as
      | 'track'
      | 'album'
      | 'playlist'
      | 'episode'
      | 'show';
    const id = m[2] || m[4] || '';
    if (!kind || !id) continue;
    const key = `sp_${kind}_${id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const kindLabelHe = SPOTIFY_KIND_LABELS[kind];
    refs.push({
      id: key,
      provider: 'spotify',
      mediaKind: kind,
      sourceUrl: `https://open.spotify.com/${kind}/${id}`,
      embedUrl: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`,
      titleHe: kindLabelHe,
      subtitleHe: 'לחץ לניגון או פתח בנגן הצף',
      kindLabelHe,
    });
    if (refs.length >= maxItems) break;
  }
  return refs;
}

/**
 * Extracts all pasted YouTube links (videos, Shorts, livestreams, playlists) from text.
 */
export function extractYouTubeMediaRefs(text: string, maxItems = 2): ZeroApiMediaRef[] {
  if (!text) return [];
  const seen = new Set<string>();
  const refs: ZeroApiMediaRef[] = [];
  const re = new RegExp(YOUTUBE_INLINE_RE.source, 'gi');
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const parsed = parseZeroApiMediaUrl(m[0]);
    if (!parsed || parsed.provider !== 'youtube' || seen.has(parsed.id)) continue;
    seen.add(parsed.id);
    refs.push(parsed);
    if (refs.length >= maxItems) break;
  }
  return refs;
}

// ============================================================================
// Single Global Audio-Focus Coordinator (Prevents Dual Spotify + YouTube Overlap)
// ============================================================================

const FOCUS_EVENT = 'cfxp:media-focus';
const DOCK_PLAY_EVENT = 'cfxp:dock-play';

export type MediaFocusProvider = ContextMediaProvider | 'radio1075' | 'somafm' | 'ambient' | 'none';

export interface MediaFocusDetail {
  ownerId: string;
  provider: MediaFocusProvider;
}

let currentFocusOwner = '';
let currentFocusProvider: MediaFocusProvider = 'none';

export function claimMediaFocus(ownerId: string, provider: MediaFocusProvider): void {
  currentFocusOwner = ownerId;
  currentFocusProvider = provider;
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<MediaFocusDetail>(FOCUS_EVENT, {
      detail: { ownerId, provider },
    }),
  );
}

export function getCurrentMediaFocusOwner(): string {
  return currentFocusOwner;
}

export function getCurrentMediaFocusProvider(): MediaFocusProvider {
  return currentFocusProvider;
}

export function subscribeMediaFocus(listener: (detail: MediaFocusDetail) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (ev: Event) => {
    const ce = ev as CustomEvent<MediaFocusDetail>;
    if (ce.detail) listener(ce.detail);
  };
  window.addEventListener(FOCUS_EVENT, handler);
  return () => window.removeEventListener(FOCUS_EVENT, handler);
}

export function requestDockPlayback(ref: ZeroApiMediaRef, contextLabelHe?: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<{ ref: ZeroApiMediaRef; contextLabelHe?: string }>(DOCK_PLAY_EVENT, {
      detail: { ref, contextLabelHe },
    }),
  );
}

export function subscribeDockPlayback(
  listener: (payload: { ref: ZeroApiMediaRef; contextLabelHe?: string }) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (ev: Event) => {
    const ce = ev as CustomEvent<{ ref: ZeroApiMediaRef; contextLabelHe?: string }>;
    if (ce.detail?.ref) listener(ce.detail);
  };
  window.addEventListener(DOCK_PLAY_EVENT, handler);
  return () => window.removeEventListener(DOCK_PLAY_EVENT, handler);
}

const TOPIC_FROM_MEDIA_EVENT = 'cfxp:topic-from-media';

export interface TopicFromMediaDetail {
  url: string;
  titleHe: string;
  provider: ContextMediaProvider;
}

/**
 * 1-tap "Start Topic from Video/Song" event — opens the Adaptive Composer
 * pre-filled with the active YouTube or Spotify link from anywhere in the portal.
 */
export function requestTopicFromMedia(ref: ZeroApiMediaRef): void {
  if (typeof window === 'undefined') return;
  void sendCoreOsEvent('track_shared', {
    titleHe: ref.titleHe,
    url: ref.sourceUrl,
    provider: ref.provider,
  });
  window.dispatchEvent(
    new CustomEvent<TopicFromMediaDetail>(TOPIC_FROM_MEDIA_EVENT, {
      detail: {
        url: ref.sourceUrl,
        titleHe: ref.titleHe,
        provider: ref.provider,
      },
    }),
  );
}

export function subscribeTopicFromMedia(
  listener: (detail: TopicFromMediaDetail) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (ev: Event) => {
    const ce = ev as CustomEvent<TopicFromMediaDetail>;
    if (ce.detail?.url) listener(ce.detail);
  };
  window.addEventListener(TOPIC_FROM_MEDIA_EVENT, handler);
  return () => window.removeEventListener(TOPIC_FROM_MEDIA_EVENT, handler);
}

// ============================================================================
// Curated Zero-API Context Defaults (Overridden Live by Firestore contextMedia)
// ============================================================================

export function makeSectionContextKey(subsite: SubsiteId): string {
  return `section_${subsite}`;
}

export function makeRoomContextKey(roomId: string): string {
  const clean = roomId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 56);
  return `room_${clean}`;
}

export interface ContextMediaBundle {
  primary: ZeroApiMediaRef;
  alternate: ZeroApiMediaRef;
  contextLabelHe: string;
  fromDatabase?: boolean;
}

const DEFAULT_SECTION_CUES: Partial<
  Record<
    SubsiteId,
    {
      contextLabelHe: string;
      primaryUrl: string;
      primaryTitleHe: string;
      primarySubtitleHe: string;
      alternateUrl: string;
      alternateTitleHe: string;
      alternateSubtitleHe: string;
    }
  >
> = {
  forum: {
    contextLabelHe: 'קהילות ופורומים',
    primaryUrl: 'https://www.youtube.com/watch?v=CZZpzX1Cw6U',
    primaryTitleHe: 'סטנדאפ ודיונים חמים · שחר חסון',
    primarySubtitleHe: 'וידאו קהילתי מוכן לניגון בלחיצה',
    alternateUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX9sIqqvKsjG8',
    alternateTitleHe: 'פלייליסט פוקוס וקהילה · Spotify',
    alternateSubtitleHe: 'מוזיקת רקע שקטה לגלישה בפורומים',
  },
  dating: {
    contextLabelHe: 'היכרויות ולייף סטייל',
    primaryUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4WYpdgoIcn6',
    primaryTitleHe: 'מיקס לאונג׳ ודייט ערב · Spotify',
    primarySubtitleHe: 'צלילי צ׳יל אקוסטי להיכרויות ושיחות',
    alternateUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    alternateTitleHe: 'שידור לאונג׳ וצ׳יל חי · YouTube',
    alternateSubtitleHe: 'אווירת ערב רגועה ברקע',
  },
  stage: {
    contextLabelHe: 'ספרות וכתיבה · במה חדשה',
    primaryUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO',
    primaryTitleHe: 'פסנתר שקט לקריאה וכתיבה · Spotify',
    primarySubtitleHe: 'אווירה ספרותית נקייה ללא הסחות',
    alternateUrl: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
    alternateTitleHe: 'סשן קריאה אמביינט · YouTube',
    alternateSubtitleHe: 'צלילי רקע עדינים לחדר הקריאה',
  },
  marketplace: {
    contextLabelHe: 'לוח ויד שנייה',
    primaryUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX0XUsuxWHRQd',
    primaryTitleHe: 'וייב קליל לסיבוב בלוח · Spotify',
    primarySubtitleHe: 'מוזיקה נעימה בזמן חיפוש מציאות',
    alternateUrl: 'https://www.youtube.com/watch?v=UbLIF8xuR1s',
    alternateTitleHe: 'סט קצבי ברקע · YouTube',
    alternateSubtitleHe: 'אנרגיה טובה לגלישה בלוח',
  },
  nightlife: {
    contextLabelHe: 'חיי לילה ומועדונים',
    primaryUrl: 'https://open.spotify.com/playlist/37i9dQZF1DXaXB8fQg7xif',
    primaryTitleHe: 'קלאב האוס וחימום ליציאה · Spotify',
    primarySubtitleHe: 'מיקס ערב מוכן לניגון בלחיצה',
    alternateUrl: 'https://www.youtube.com/watch?v=yj-9VFpM2DQ',
    alternateTitleHe: 'סט לייב אפרו-האוס ולילה · YouTube',
    alternateSubtitleHe: 'וידאו DJ לייב לחיי לילה',
  },
  schoolsux: {
    contextLabelHe: 'לימודים וסיכומים',
    primaryUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX8NTLI2TtZa6',
    primaryTitleHe: 'מוזיקת ריכוז ולמידה · Spotify',
    primarySubtitleHe: 'ביטים אינסטרומנטליים ללמידה שקטה',
    alternateUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    alternateTitleHe: 'Lofi Study Stream · YouTube',
    alternateSubtitleHe: 'שידור ריכוז חי ללא מילים',
  },
  sector51: {
    contextLabelHe: 'טכנולוגיה וחומרה',
    primaryUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX5trt9iNuKvX',
    primaryTitleHe: 'סינת׳ וקוד · Spotify',
    primarySubtitleHe: 'מוזיקה אלקטרונית נקייה לגיימינג וחומרה',
    alternateUrl: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
    alternateTitleHe: 'Synthwave Live · YouTube',
    alternateSubtitleHe: 'שידור אלקטרוני לחומרה וקוד',
  },
};

const FALLBACK_CUE = {
  contextLabelHe: 'chatfxp.com',
  primaryUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4WYpdgoIcn6',
  primaryTitleHe: 'מיקס רגוע לגלישה · Spotify',
  primarySubtitleHe: 'מוכן לניגון בלחיצה אחת',
  alternateUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
  alternateTitleHe: 'שידור מוזיקה חי · YouTube',
  alternateSubtitleHe: 'נגן וידאו קומפקטי ברקע',
};

export function resolveContextMediaForView(params: {
  subsite: SubsiteId;
  activeRoomId?: string | null;
  chatOpen?: boolean;
  dbSettings: readonly ContextMediaSetting[];
}): ContextMediaBundle {
  const { subsite, activeRoomId, chatOpen, dbSettings } = params;
  const activeSettings = dbSettings.filter((s) => s.isActive);

  // 1. If chat is open and the specific room has a DB override, prefer room cue
  const roomKey = activeRoomId ? makeRoomContextKey(activeRoomId) : '';
  const roomOverride =
    chatOpen && roomKey
      ? activeSettings.find((s) => s.contextKey === roomKey || (s.scopeType === 'room' && s.targetId === activeRoomId))
      : undefined;

  // 2. Otherwise check section DB override
  const sectionKey = makeSectionContextKey(subsite);
  const sectionOverride = activeSettings.find(
    (s) => s.contextKey === sectionKey || (s.scopeType === 'section' && s.targetId === subsite),
  );

  const preset = DEFAULT_SECTION_CUES[subsite] || FALLBACK_CUE;
  const fallbackPrimary =
    parseZeroApiMediaUrl(preset.primaryUrl, preset.primaryTitleHe, preset.primarySubtitleHe) ||
    parseZeroApiMediaUrl(FALLBACK_CUE.primaryUrl, FALLBACK_CUE.primaryTitleHe, FALLBACK_CUE.primarySubtitleHe)!;
  const fallbackAlternate =
    parseZeroApiMediaUrl(preset.alternateUrl, preset.alternateTitleHe, preset.alternateSubtitleHe) ||
    parseZeroApiMediaUrl(FALLBACK_CUE.alternateUrl, FALLBACK_CUE.alternateTitleHe, FALLBACK_CUE.alternateSubtitleHe)!;

  const chosenOverride = roomOverride || sectionOverride;
  if (chosenOverride) {
    const parsedDb = parseZeroApiMediaUrl(
      chosenOverride.sourceUrl,
      chosenOverride.titleHe,
      chosenOverride.subtitleHe,
    );
    if (parsedDb) {
      const alt =
        parsedDb.provider === 'spotify'
          ? fallbackPrimary.provider === 'youtube'
            ? fallbackPrimary
            : fallbackAlternate
          : fallbackPrimary.provider === 'spotify'
            ? fallbackPrimary
            : fallbackAlternate;
      return {
        primary: parsedDb,
        alternate: alt,
        contextLabelHe: roomOverride ? `חדר צ׳אט · ${preset.contextLabelHe}` : preset.contextLabelHe,
        fromDatabase: true,
      };
    }
  }

  return {
    primary: fallbackPrimary,
    alternate: fallbackAlternate,
    contextLabelHe: preset.contextLabelHe,
    fromDatabase: false,
  };
}

// ============================================================================
// Enriched Self-Fulfilling Station Library (Zero-API: Youth 10-20, Party,
// Dance Megamixes, Viral Trending, Standup, Standup Podcasts & Background Chill)
// ============================================================================

export type PlayerStationCategoryId =
  | 'party_megamix'
  | 'viral_youth'
  | 'standup_comedy'
  | 'standup_podcasts'
  | 'chill_bg'
  | 'favorites';

export interface PlayerStationCategory {
  id: PlayerStationCategoryId;
  labelHe: string;
}

export interface CuratedPlayerStation {
  id: string;
  category: Exclude<PlayerStationCategoryId, 'favorites'>;
  titleHe: string;
  subtitleHe: string;
  vibeHe: string;
  url: string;
}

export const PLAYER_STATION_CATEGORIES: readonly PlayerStationCategory[] = [
  { id: 'party_megamix', labelHe: 'מסיבה ומגה-מיקס' },
  { id: 'viral_youth', labelHe: 'ויראלי 10–20' },
  { id: 'standup_comedy', labelHe: 'סטנדאפ חם' },
  { id: 'standup_podcasts', labelHe: 'פודקאסט וצחוקים' },
  { id: 'chill_bg', labelHe: 'רקע לגלישה' },
  { id: 'favorites', labelHe: 'שמורים' },
] as const;

export const CURATED_PLAYER_STATIONS: readonly CuratedPlayerStation[] = [
  // 1. Party, Dance & Nonstop Megamixes for Background Browsing
  {
    id: 'st-dance-megamix-club',
    category: 'party_megamix',
    titleHe: 'מגה-מיקס דאנס ומסיבה ללא הפסקה',
    subtitleHe: 'קלאב האוס, רמיקסים וביטים חמים לרקע',
    vibeHe: '128 BPM · מסיבה',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DXaXB8fQg7xif',
  },
  {
    id: 'st-party-edm-live',
    category: 'party_megamix',
    titleHe: 'סט DJ דאנס ואפרו-האוס לייב',
    subtitleHe: 'מגה-מיקס רציף לגלישה ואנרגיה גבוהה',
    vibeHe: 'YouTube Mix · לייב',
    url: 'https://www.youtube.com/watch?v=yj-9VFpM2DQ',
  },
  {
    id: 'st-party-pop-remix',
    category: 'party_megamix',
    titleHe: 'להיטי מסיבה ודאנס פופ 24/7',
    subtitleHe: 'קצב מהיר למסיבות בית, רכב וגלישה',
    vibeHe: 'Party Hits · Spotify',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DX0BcQWzuB7ZO',
  },
  {
    id: 'st-party-summer-hits',
    category: 'party_megamix',
    titleHe: 'מגה-מיקס קיץ, חוף ורייב צעיר',
    subtitleHe: 'רמיקסים מקפיצים ברצף בלי לעצור',
    vibeHe: 'Nonstop · YouTube',
    url: 'https://www.youtube.com/watch?v=UbLIF8xuR1s',
  },

  // 2. Youth 10-20 Viral, Hot, Funny & Trending
  {
    id: 'st-youth-viral-hits',
    category: 'viral_youth',
    titleHe: 'ויראלי וחם עכשיו · טרנדים 10–20',
    subtitleHe: 'הלהיטים שמתפוצצים בטיקטוק וברשת',
    vibeHe: 'Trending · Spotify',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M',
  },
  {
    id: 'st-youth-hype-gaming',
    category: 'viral_youth',
    titleHe: 'הייפ, גיימינג ואנרגיה מטורפת',
    subtitleHe: 'ביטים חזקים, פופ-ראפ ופלייליסט נוער',
    vibeHe: 'Hype · Spotify',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DX0XUsuxWHRQd',
  },
  {
    id: 'st-youth-synth-gaming',
    category: 'viral_youth',
    titleHe: 'רדיו גיימינג וסינת׳ לייב 24/7',
    subtitleHe: 'זורם ברקע בזמן משחקים, צ׳אט ודיונים',
    vibeHe: '24/7 Live · YouTube',
    url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
  },
  {
    id: 'st-youth-pop-fun',
    category: 'viral_youth',
    titleHe: 'פופ כיפי, מצב רוח טוב ושירים מדבקים',
    subtitleHe: 'אווירה קלילה ומרימה לכל שעה ביום',
    vibeHe: 'Feel Good · Spotify',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DX3rxVfibe1L0',
  },

  // 3. Hot Standup Comedy
  {
    id: 'st-standup-shahar',
    category: 'standup_comedy',
    titleHe: 'שחר חסון · סטנדאפ קורע מצחוק',
    subtitleHe: 'קטעי אלתור, קהל וסטנדאפ ישראלי חם',
    vibeHe: 'סטנדאפ · YouTube',
    url: 'https://www.youtube.com/watch?v=CZZpzX1Cw6U',
  },
  {
    id: 'st-standup-adir',
    category: 'standup_comedy',
    titleHe: 'אדיר מילר · רגעי סטנדאפ ויראליים',
    subtitleHe: 'צחוקים מהבמה להאזנה ברקע',
    vibeHe: 'קומדיה · YouTube',
    url: 'https://www.youtube.com/watch?v=1eEQTw3f81U',
  },
  {
    id: 'st-standup-comedy-hits',
    category: 'standup_comedy',
    titleHe: 'מרתון סטנדאפ וקומדיה ברצף',
    subtitleHe: 'מבחר קטעי סטנדאפ מצחיקים לניגון שקט ברקע',
    vibeHe: 'סטנדאפ · Spotify',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DX2m1mQ8w9E0C',
  },

  // 4. Standup & Funny Podcasts (Great for Hidden Background Listening!)
  {
    id: 'st-podcast-comedy-club',
    category: 'standup_podcasts',
    titleHe: 'פודקאסט סטנדאפ ושיחות מצחיקות',
    subtitleHe: 'קומיקאים מדברים שטויות וסיפורים הזויים ברקע',
    vibeHe: 'פודקאסט · Spotify',
    url: 'https://open.spotify.com/show/4rOoJ6Egrf8K2IrywzwOMk',
  },
  {
    id: 'st-podcast-funny-stories',
    category: 'standup_podcasts',
    titleHe: 'שיחות לילה, צחוקים וסטנדאפיסטים',
    subtitleHe: 'פרקים מלאים להאזנה תוך כדי גלישה בפורומים',
    vibeHe: 'שיחות וקומדיה · Spotify',
    url: 'https://open.spotify.com/show/2MAi0BvDc6GTFvKFPXnkCL',
  },
  {
    id: 'st-podcast-yt-comedy',
    category: 'standup_podcasts',
    titleHe: 'פודקאסט קומדיה וסטנדאפ · YouTube',
    subtitleHe: 'פאנל צחוקים ודיונים קלילים ברקע',
    vibeHe: 'YouTube Talk',
    url: 'https://www.youtube.com/watch?v=CZZpzX1Cw6U',
  },

  // 5. Chill & Background Browsing
  {
    id: 'st-chill-lofi-247',
    category: 'chill_bg',
    titleHe: 'רדיו Lofi 24/7 לגלישה ולימודים',
    subtitleHe: 'זורם בשקט מוחלט ברקע בלי להפריע לקריאה',
    vibeHe: '24/7 · YouTube',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
  },
  {
    id: 'st-chill-acoustic-vibe',
    category: 'chill_bg',
    titleHe: 'צ׳יל, אקוסטי ולאונג׳ רגוע',
    subtitleHe: 'פסקול קליל לקריאה, צ׳אט וכתיבה',
    vibeHe: 'Chill · Spotify',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DX4WYpdgoIcn6',
  },
  {
    id: 'st-chill-piano-read',
    category: 'chill_bg',
    titleHe: 'פסנתר רך לקריאה וריכוז',
    subtitleHe: 'ללא מילים, אידיאלי לבמה וספרות',
    vibeHe: 'Focus · Spotify',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO',
  },
] as const;

const PLAYER_FAVS_STORAGE_KEY = 'chatfxp-player-favs-v1';

export interface SavedFavoriteStation {
  id: string;
  titleHe: string;
  url: string;
  provider: ContextMediaProvider;
}

export function loadSavedFavoriteStations(): SavedFavoriteStation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PLAYER_FAVS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedFavoriteStation =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as SavedFavoriteStation).id === 'string' &&
        typeof (item as SavedFavoriteStation).url === 'string' &&
        typeof (item as SavedFavoriteStation).titleHe === 'string',
    );
  } catch {
    return [];
  }
}

export function saveFavoriteStations(list: SavedFavoriteStation[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PLAYER_FAVS_STORAGE_KEY, JSON.stringify(list.slice(0, 24)));
  } catch {
    // ignore
  }
}

// ============================================================================
// Source Priority Helpers: YouTube Megamix Pool, Spotify Shelves & Subsite Queues
// ============================================================================

export type SpotifyShelfId = 'background' | 'standup' | 'megamix';

export interface SpotifyShelfMeta {
  id: SpotifyShelfId;
  labelHe: string;
}

export const SPOTIFY_SHELVES: readonly SpotifyShelfMeta[] = [
  { id: 'background', labelHe: 'רקע' },
  { id: 'standup', labelHe: 'סטנדאפ ופודקאסטים' },
  { id: 'megamix', labelHe: 'מגה-מיקס' },
] as const;

export interface PlayerQueuePreset {
  id: string;
  titleHe: string;
  subtitleHe: string;
  url: string;
  contextBadgeHe?: string;
}

export const YOUTUBE_MEGAMIX_POOL: readonly PlayerQueuePreset[] = [
  {
    id: 'yt-mix-sairex',
    titleHe: 'סט DJ דאנס ואפרו-האוס לייב · מגה-מיקס',
    subtitleHe: 'מגה-מיקס רציף · YouTube',
    url: 'https://www.youtube.com/watch?v=yj-9VFpM2DQ',
  },
  {
    id: 'yt-mix-summer',
    titleHe: 'מגה-מיקס קיץ, חוף ורייב צעיר',
    subtitleHe: 'רמיקסים ברצף · YouTube',
    url: 'https://www.youtube.com/watch?v=UbLIF8xuR1s',
  },
  {
    id: 'yt-mix-synth-live',
    titleHe: 'שידור סינת׳ וגיימינג לייב 24/7',
    subtitleHe: '24/7 Live · YouTube',
    url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
  },
  {
    id: 'yt-mix-lofi-live',
    titleHe: 'רדיו Lofi וצ׳יל חי 24/7',
    subtitleHe: 'רקע רציף · YouTube',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
  },
  {
    id: 'yt-mix-lidor',
    titleHe: 'סט רמיקסים מזרחית ולועזית · DJ Lidor',
    subtitleHe: 'קלאב והאוס · YouTube',
    url: 'https://www.youtube.com/watch?v=L1Z3Rc7_jDw',
  },
  {
    id: 'yt-mix-mizrahit',
    titleHe: 'סט מזרחית ודאנס מקפיץ',
    subtitleHe: 'מיקס רציף · YouTube',
    url: 'https://www.youtube.com/watch?v=lkdHOzXEdHc',
  },
] as const;

export const SPOTIFY_SHELF_ITEMS: Record<SpotifyShelfId, readonly PlayerQueuePreset[]> = {
  background: [
    {
      id: 'sp-bg-chill-lounge',
      titleHe: 'צ׳יל, אקוסטי ולאונג׳ רגוע',
      subtitleHe: 'פסקול נקי לגלישה ושיחה · Spotify',
      url: 'https://open.spotify.com/playlist/37i9dQZF1DX4WYpdgoIcn6',
    },
    {
      id: 'sp-bg-peaceful-piano',
      titleHe: 'פסנתר שקט לקריאה ורוגע',
      subtitleHe: 'אינסטרומנטלי רך · Spotify',
      url: 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO',
    },
    {
      id: 'sp-bg-lofi-beats',
      titleHe: 'lofi beats · ריכוז וגלישה',
      subtitleHe: 'ביטים שקטים ברקע · Spotify',
      url: 'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn',
    },
    {
      id: 'sp-bg-study-focus',
      titleHe: 'מוזיקת ריכוז ולמידה',
      subtitleHe: 'אינסטרומנטלי נקי · Spotify',
      url: 'https://open.spotify.com/playlist/37i9dQZF1DX8NTLI2TtZa6',
    },
  ],
  standup: [
    {
      id: 'sp-st-amiram',
      titleHe: 'אמירם וחברים טובים',
      subtitleHe: 'פודקאסט סטנדאפ והומור ישראלי · Spotify',
      url: 'https://open.spotify.com/show/6FMwhXdlY3KTmKalpA0Oj5',
    },
    {
      id: 'sp-st-comedy-hits',
      titleHe: 'מרתון סטנדאפ וקומדיה',
      subtitleHe: 'קטעי סטנדאפ להאזנה ברקע · Spotify',
      url: 'https://open.spotify.com/playlist/37i9dQZF1DX2m1mQ8w9E0C',
    },
    {
      id: 'sp-st-comedy-club',
      titleHe: 'פודקאסט סטנדאפ ושיחות מצחיקות',
      subtitleHe: 'פרקים מלאים להאזנה · Spotify',
      url: 'https://open.spotify.com/show/4rOoJ6Egrf8K2IrywzwOMk',
    },
    {
      id: 'sp-st-lex',
      titleHe: 'Lex Fridman Podcast · שיחות עומק',
      subtitleHe: 'טכנולוגיה, רעיונות ושיחות ארוכות · Spotify',
      url: 'https://open.spotify.com/show/2MAi0BvDc6GTFvKFPXnkCL',
    },
  ],
  megamix: [
    {
      id: 'sp-mix-dance-club',
      titleHe: 'Dance Party & Club House',
      subtitleHe: 'קלאב האוס וביטים למסיבה · Spotify',
      url: 'https://open.spotify.com/playlist/37i9dQZF1DXaXB8fQg7xif',
    },
    {
      id: 'sp-mix-party-pop',
      titleHe: 'להיטי מסיבה ודאנס פופ 24/7',
      subtitleHe: 'אנרגיה גבוהה ברצף · Spotify',
      url: 'https://open.spotify.com/playlist/37i9dQZF1DX0BcQWzuB7ZO',
    },
    {
      id: 'sp-mix-mint',
      titleHe: 'mint · House & Electronic',
      subtitleHe: 'פלייליסט אלקטרוני מוביל · Spotify',
      url: 'https://open.spotify.com/playlist/37i9dQZF1DX4dyzvuaRJ0n',
    },
    {
      id: 'sp-mix-viral',
      titleHe: 'ויראלי וחם עכשיו · טרנדים',
      subtitleHe: 'הלהיטים המובילים · Spotify',
      url: 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M',
    },
  ],
};

/**
 * Context-matched UPCOMING QUEUE builder per subsite.
 * Never interrupts the currently playing track — callers enqueue these as upcoming items only.
 */
export function getSubsiteUpcomingQueue(subsite: SubsiteId): PlayerQueuePreset[] {
  if (subsite === 'proud') {
    return [
      {
        id: 'q-proud-offer-2026',
        titleHe: 'Offer Nissim · This Is Pride 2026',
        subtitleHe: 'סט גאווה רשמי · YouTube',
        url: 'https://www.youtube.com/watch?v=ePrhPpw0Eyo',
        contextBadgeHe: 'מותאם לגאווה',
      },
      {
        id: 'q-proud-lady-gaga',
        titleHe: 'Lady Gaga · להיטי פופ וגאווה',
        subtitleHe: 'אמן רשמי · Spotify',
        url: 'https://open.spotify.com/artist/1HY2Jd0NmPvamShAr6KMpc',
        contextBadgeHe: 'מותאם לגאווה',
      },
      {
        id: 'q-proud-madonna',
        titleHe: 'Madonna · קלאסיקות דאנס ורמיקסים',
        subtitleHe: 'אמן רשמי · Spotify',
        url: 'https://open.spotify.com/artist/6tbjWDEIzxoDsBA1FuhfPW',
        contextBadgeHe: 'מותאם לגאווה',
      },
      {
        id: 'q-proud-peter-rauhofer-club',
        titleHe: 'Peter Rauhofer & Club Classics',
        subtitleHe: 'האוס ורמיקסים למועדונים · Spotify',
        url: 'https://open.spotify.com/playlist/37i9dQZF1DXaXB8fQg7xif',
        contextBadgeHe: 'מותאם לגאווה',
      },
      {
        id: 'q-proud-offer-set',
        titleHe: 'Offer Nissim · Tel Aviv Pride Set',
        subtitleHe: 'סט הופעה חיה · YouTube',
        url: 'https://www.youtube.com/watch?v=RXNLWHhu_Ow',
        contextBadgeHe: 'מותאם לגאווה',
      },
    ];
  }

  if (subsite === 'shlish') {
    return [
      {
        id: 'q-shlish-piano',
        titleHe: 'פסנתר שקט ורוגע לשבת ולימוד',
        subtitleHe: 'אינסטרומנטלי עדין ומכבד · Spotify',
        url: 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO',
        contextBadgeHe: 'מותאם לשליש דתיים',
      },
      {
        id: 'q-shlish-ambient',
        titleHe: 'אמביינט וריכוז לשיחות עומק',
        subtitleHe: 'מוזיקת רקע שקטה · Spotify',
        url: 'https://open.spotify.com/playlist/37i9dQZF1DX8NTLI2TtZa6',
        contextBadgeHe: 'מותאם לשליש דתיים',
      },
      {
        id: 'q-shlish-lofi-calm',
        titleHe: 'רקע שקט ונקי לגלישה 24/7',
        subtitleHe: 'שידור רציף ללא מילים · YouTube',
        url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
        contextBadgeHe: 'מותאם לשליש דתיים',
      },
      {
        id: 'q-shlish-deep-talk',
        titleHe: 'שיחות עומק והשראה · פודקאסט',
        subtitleHe: 'תוכן מדובר ומכבד · Spotify',
        url: 'https://open.spotify.com/show/2MAi0BvDc6GTFvKFPXnkCL',
        contextBadgeHe: 'מותאם לשליש דתיים',
      },
    ];
  }

  if (subsite === 'dating') {
    return [
      {
        id: 'q-dating-romantic',
        titleHe: 'פלייליסט לדייט ערב ואווירה רומנטית',
        subtitleHe: 'מצב רוח רגוע ונעים · Spotify',
        url: 'https://open.spotify.com/playlist/3nNOdnXiQh1gOLscCcd8O3',
        contextBadgeHe: 'מותאם להיכרויות',
      },
      {
        id: 'q-dating-lounge',
        titleHe: 'לאונג׳, צ׳יל אקוסטי ושיחות ערב',
        subtitleHe: 'מושלם להיכרות ראשונה · Spotify',
        url: 'https://open.spotify.com/playlist/37i9dQZF1DX4WYpdgoIcn6',
        contextBadgeHe: 'מותאם להיכרויות',
      },
      {
        id: 'q-dating-feelgood',
        titleHe: 'פופ כיפי ומצב רוח טוב לדייט',
        subtitleHe: 'אנרגיה חיובית וקלילה · Spotify',
        url: 'https://open.spotify.com/playlist/37i9dQZF1DX3rxVfibe1L0',
        contextBadgeHe: 'מותאם להיכרויות',
      },
      {
        id: 'q-dating-live-chill',
        titleHe: 'שידור לאונג׳ וצ׳יל חי · YouTube',
        subtitleHe: 'רקע נעים לשיחה · YouTube',
        url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
        contextBadgeHe: 'מותאם להיכרויות',
      },
    ];
  }

  return [];
}

/**
 * Mood & Energy-Matched UPCOMING QUEUE builder — never interrupts currently playing audio.
 * Shifts upcoming playlists organically based on the user's current energy & sentiment
 * (e.g., calming ambient if stressed or awake late, upbeat celebration for milestones).
 */
export function getMoodMatchedUpcomingQueue(
  moodCue: 'calm_winddown' | 'uplift_focus' | 'celebration' | 'steady_flow',
): PlayerQueuePreset[] {
  switch (moodCue) {
    case 'calm_winddown':
      return [
        {
          id: 'q-mood-calm-piano',
          titleHe: 'פסנתר שקט להורדת דופק ושינה טובה',
          subtitleHe: 'אינסטרומנטלי רך ומרגיע · Spotify',
          url: 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO',
          contextBadgeHe: 'הרגעה ומנוחה',
        },
        {
          id: 'q-mood-calm-lofi',
          titleHe: 'צלילי ערב רגועים 24/7',
          subtitleHe: 'רקע שקט ללא מילים · YouTube',
          url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
          contextBadgeHe: 'הרגעה ומנוחה',
        },
        {
          id: 'q-mood-calm-acoustic',
          titleHe: 'צ׳יל אקוסטי ונשימה עמוקה',
          subtitleHe: 'אווירה נעימה לסוף יום · Spotify',
          url: 'https://open.spotify.com/playlist/37i9dQZF1DX4WYpdgoIcn6',
          contextBadgeHe: 'הרגעה ומנוחה',
        },
      ];

    case 'uplift_focus':
      return [
        {
          id: 'q-mood-uplift-feelgood',
          titleHe: 'בוסט מצב רוח ואנרגיה חיובית',
          subtitleHe: 'קצב נעים שירים את האנרגיה · Spotify',
          url: 'https://open.spotify.com/playlist/37i9dQZF1DX3rxVfibe1L0',
          contextBadgeHe: 'רענון ואנרגיה',
        },
        {
          id: 'q-mood-uplift-synth',
          titleHe: 'ביט נקי לפוקוס והליכה',
          subtitleHe: 'שידור רציף · YouTube',
          url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
          contextBadgeHe: 'רענון ואנרגיה',
        },
        {
          id: 'q-mood-uplift-lofi',
          titleHe: 'lofi beats · חזרה לקצב',
          subtitleHe: 'ביטים בהירים · Spotify',
          url: 'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn',
          contextBadgeHe: 'רענון ואנרגיה',
        },
      ];

    case 'celebration':
      return [
        {
          id: 'q-mood-celeb-1075',
          titleHe: '107.5 FM מגה-מיקס חגיגי',
          subtitleHe: 'מרימים אנרגיה · 107.5 FM',
          url: 'https://1075.fm/shows/1342/episode/193431',
          contextBadgeHe: 'אנרגיה גבוהה',
        },
        {
          id: 'q-mood-celeb-dj',
          titleHe: 'סט DJ דאנס ואפרו-האוס לייב',
          subtitleHe: 'מגה-מיקס שמח · YouTube',
          url: 'https://www.youtube.com/watch?v=yj-9VFpM2DQ',
          contextBadgeHe: 'אנרגיה גבוהה',
        },
        {
          id: 'q-mood-celeb-party',
          titleHe: 'להיטי מסיבה ואנרגיה גבוהה 24/7',
          subtitleHe: 'פופ ודאנס מרים · Spotify',
          url: 'https://open.spotify.com/playlist/37i9dQZF1DX0BcQWzuB7ZO',
          contextBadgeHe: 'אנרגיה גבוהה',
        },
      ];

    default:
      return [];
  }
}




