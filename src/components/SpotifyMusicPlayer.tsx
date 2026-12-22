import { useEffect, useMemo, useRef, useState } from 'react';
import { ResilientYouTubeEmbed } from './ResilientYouTubeEmbed';
import {
  ChevronDown,
  ChevronUp,
  Disc3,
  Flame,
  Headphones,
  Link2,
  Loader2,
  Mic,
  Music2,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  RotateCw,
  Send,
  Shuffle,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  getAutoHealReplacement,
  getShuffledTrendingForSubsite,
  type SubsiteTrendingMediaItem,
} from '../data/subsiteMediaCatalog';
import { SUBSITES, type MemberGender, type SubsiteId } from '../types/portal';

export type SpotifyMediaKind = 'show' | 'episode' | 'playlist' | 'track' | 'album' | 'artist';

export interface SpotifySavedItem {
  id: string;
  engine: 'spotify' | 'rss-podcast' | 'youtube-mix';
  kind: SpotifyMediaKind;
  spotifyId: string;
  rssShowKey?: string;
  youtubeId?: string;
  youtubeChannelKey?: string;
  title: string;
  subtitle: string;
  category: 'contextual' | 'standup' | 'djmix' | 'spotify' | 'custom';
  tagHe?: string;
  isLive?: boolean;
  leadCtaHe?: string;
  leadSubsite?: SubsiteId;
}

interface PodcastEpisode {
  id: string;
  title: string;
  audioUrl: string;
  pubDate: string;
  duration: string;
}

interface YoutubeFeedVideo {
  videoId: string;
  title: string;
  published: string;
}

interface SpotifyMusicPlayerProps {
  open: boolean;
  minimized: boolean;
  activeSubsite: SubsiteId;
  gender?: MemberGender;
  detectedCity?: string;
  isIsrael?: boolean;
  hobbies?: readonly string[];
  pets?: readonly string[];
  syncedPlaylistUrls?: readonly string[];
  bottomDockMinimized?: boolean;
  requestedTrack?: { url: string; title?: string; nonce: number } | null;
  onClose: () => void;
  onToggleMinimize: () => void;
  onNavigateSubsite?: (sub: SubsiteId) => void;
  onShareToChat?: (item: { title: string; url: string; kind: SpotifyMediaKind }) => void;
  onSyncCustomPlaylists?: (urls: string[]) => void;
  onActiveTrackChange?: (info: { title: string; subtitle: string; isPlaying: boolean }) => void;
}

const STORAGE_KEY = 'chatfxp-spotify-library-v2';
const ACTIVE_KEY = 'chatfxp-spotify-active-v2';

const CURATED_AUDIO_ITEMS: SpotifySavedItem[] = [
  // PRIORITIZED 1: HEBREW STANDUP PODCASTS & LIVE CLUB SETS
  {
    id: 'st-keves',
    engine: 'rss-podcast',
    kind: 'show',
    spotifyId: '',
    rssShowKey: 'keves',
    title: 'כבש הכבשים',
    subtitle: 'נועם סלע ודור יתח · פרקים מלאים מאולפני ספיקרס',
    category: 'standup',
  },
  {
    id: 'st-keves-live',
    engine: 'rss-podcast',
    kind: 'show',
    spotifyId: '',
    rssShowKey: 'keves-live',
    title: 'כבש לייב · Keves LIVE',
    subtitle: 'דור יתח, נועם סלע ומתן פרץ · פרקים מלאים בשידור חי',
    category: 'standup',
  },
  {
    id: 'st-shahar-new',
    engine: 'youtube-mix',
    kind: 'track',
    spotifyId: '',
    youtubeId: 'CZZpzX1Cw6U',
    youtubeChannelKey: 'shahar-new',
    title: 'שחר חסון · חדש בלבד',
    subtitle: 'קטעי הסטנדאפ הכי חדשים של שחר חסון בלבד (מתעדכן חי)',
    category: 'standup',
  },
  {
    id: 'st-comedy-bar',
    engine: 'youtube-mix',
    kind: 'track',
    spotifyId: '',
    youtubeId: '1eEQTw3f81U',
    youtubeChannelKey: 'comedy-bar',
    title: 'קומבי בר · Comedy Bar T.V',
    subtitle: 'סטנדאפ חי מהקומדי בר · שחר חסון, דניאל כהן ועוד',
    category: 'standup',
  },
  {
    id: 'st-standup-factory',
    engine: 'youtube-mix',
    kind: 'track',
    spotifyId: '',
    youtubeId: 'kW7hDkZoY70',
    youtubeChannelKey: 'standup-factory',
    title: 'סטנד אפ פקטורי · Standup Factory',
    subtitle: 'הופעות וקטעי סטנדאפ עדכניים ממועדון הסטנדאפ פקטורי',
    category: 'standup',
  },
  {
    id: 'st-dov',
    engine: 'rss-podcast',
    kind: 'show',
    spotifyId: '6bcWODxao3AI48YzWpF6g5',
    rssShowKey: 'dov',
    title: 'לשחרר את הדב',
    subtitle: 'דב נבון ונדב פרישמן · סטנדאפ וטיפול שבועי (פרקים מלאים)',
    category: 'standup',
  },
  {
    id: 'st-yitzhaki',
    engine: 'rss-podcast',
    kind: 'show',
    spotifyId: '',
    rssShowKey: 'yitzhaki',
    title: 'בגג של יצחקי',
    subtitle: 'אסף יצחקי וסטנדאפיסטים אורחים · שיחות לילה (פרקים מלאים)',
    category: 'standup',
  },
  {
    id: 'st-tzach-noam',
    engine: 'rss-podcast',
    kind: 'show',
    spotifyId: '',
    rssShowKey: 'tzach-noam',
    title: 'צח רוקח ונועם אונגר · נו מה עכשיו?',
    subtitle: 'פודקאסט הסטנדאפ של צח רוקח ונועם אונגר (פרקים מלאים)',
    category: 'standup',
  },
  {
    id: 'st-amiram',
    engine: 'rss-podcast',
    kind: 'show',
    spotifyId: '6FMwhXdlY3KTmKalpA0Oj5',
    rssShowKey: 'amiram',
    title: 'אמירם וחברים טובים',
    subtitle: 'אמירם טובים וחברים · הומור וסטנדאפ ישראלי (פרקים מלאים)',
    category: 'standup',
  },
  {
    id: 'st-amiram-spotify',
    engine: 'spotify',
    kind: 'show',
    spotifyId: '6FMwhXdlY3KTmKalpA0Oj5',
    title: 'אמירם וחברים טובים (נגן Spotify)',
    subtitle: 'סטרימינג ישיר מתוך Spotify',
    category: 'standup',
  },

  // PRIORITIZED 2: MIZRAHIT, HOUSE DJ MEGA MIXES & BEATS
  {
    id: 'dj-maxim-megamix',
    engine: 'youtube-mix',
    kind: 'track',
    spotifyId: '',
    youtubeId: 'UbLIF8xuR1s',
    title: 'מקסים · מזרחית והאוס מגה מיקס (DJ Mix)',
    subtitle: 'מזרחית מגה מיקס דאנס והאוס למסיבה ולצ׳אט',
    category: 'djmix',
  },
  {
    id: 'dj-mimofr-beats',
    engine: 'youtube-mix',
    kind: 'track',
    spotifyId: '6z69NxGmRyHCMFhOZ8H1Va',
    youtubeId: '9kmxVkPfgeQ',
    youtubeChannelKey: 'mimofr',
    title: 'mimofr · Wizardcore & Ambient Beats',
    subtitle: 'ביטים ומיקסים חדשים של mimofr (מתעדכן חי)',
    category: 'djmix',
  },
  {
    id: 'dj-mizrahit-house-live',
    engine: 'youtube-mix',
    kind: 'track',
    spotifyId: '',
    youtubeId: 'yj-9VFpM2DQ',
    title: 'לייב סט מזרחית, אפרו האוס וטכנו · DJ SAIREX',
    subtitle: 'מיקס האוס ומזרחית מקפיץ ברצף',
    category: 'djmix',
  },
  {
    id: 'dj-mizrahit-2026',
    engine: 'youtube-mix',
    kind: 'track',
    spotifyId: '',
    youtubeId: 'lkdHOzXEdHc',
    title: 'סט מזרחית 2026 · חפלה מקפיצה',
    subtitle: 'כל להיטי המזרחית במיקס אחד רציף',
    category: 'djmix',
  },
  {
    id: 'dj-lidor-remix',
    engine: 'youtube-mix',
    kind: 'track',
    spotifyId: '',
    youtubeId: 'L1Z3Rc7_jDw',
    title: 'סט רמיקסים מזרחית ולועזית · DJ Lidor',
    subtitle: 'רמיקס קלאב והאוס קיץ 2026',
    category: 'djmix',
  },
  {
    id: 'dj-spotify-dance',
    engine: 'spotify',
    kind: 'playlist',
    spotifyId: '37i9dQZF1DXaXB8fQg7xif',
    title: 'Spotify · Dance Party & Club House',
    subtitle: 'להיטי מועדונים והאוס רשמי ב-Spotify',
    category: 'djmix',
  },
  {
    id: 'dj-spotify-mint',
    engine: 'spotify',
    kind: 'playlist',
    spotifyId: '37i9dQZF1DX4dyzvuaRJ0n',
    title: 'Spotify · mint (House & Electronic)',
    subtitle: 'פלייליסט האוס ואלקטרוני מוביל ב-Spotify',
    category: 'djmix',
  },

  // SPOTIFY ARTISTS, CHILL & GLOBAL PODCASTS
  {
    id: 'mus-mimofr-spotify',
    engine: 'spotify',
    kind: 'artist',
    spotifyId: '6z69NxGmRyHCMFhOZ8H1Va',
    title: 'mimofr (Spotify)',
    subtitle: 'אמן רשמי ב-Spotify · Ambient Trap & Wizardcore',
    category: 'spotify',
  },
  {
    id: 'mus-lofi',
    engine: 'spotify',
    kind: 'playlist',
    spotifyId: '37i9dQZF1DWWQRwui0ExPn',
    title: 'lofi beats',
    subtitle: 'מוזיקת רקע לצ׳אט, למידה וכתיבה',
    category: 'spotify',
  },
  {
    id: 'mus-piano',
    engine: 'spotify',
    kind: 'playlist',
    spotifyId: '37i9dQZF1DX4sWSpwq3LiO',
    title: 'Peaceful Piano',
    subtitle: 'רוגע, שבת ושעות לילה',
    category: 'spotify',
  },
  {
    id: 'pod-lex',
    engine: 'spotify',
    kind: 'show',
    spotifyId: '2MAi0BvDc6GTFvKFPXnkCL',
    title: 'Lex Fridman Podcast',
    subtitle: 'טכנולוגיה, AI, מדע ושיחות עומק',
    category: 'spotify',
  },
  {
    id: 'pod-huberman',
    engine: 'spotify',
    kind: 'show',
    spotifyId: '79CkJF3UJTHFV8Dse3Oy0P',
    title: 'Huberman Lab',
    subtitle: 'מדע, פוקוס, שינה ואימונים',
    category: 'spotify',
  },
];

export function parseSpotifyInput(
  raw: string,
): { kind: SpotifyMediaKind; spotifyId: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const uriMatch = trimmed.match(/^spotify:(show|episode|playlist|track|album|artist):([a-zA-Z0-9]+)$/i);
  if (uriMatch) {
    return {
      kind: uriMatch[1].toLowerCase() as SpotifyMediaKind,
      spotifyId: uriMatch[2],
    };
  }

  const urlMatch = trimmed.match(
    /open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(show|episode|playlist|track|album|artist)\/([a-zA-Z0-9]+)/i,
  );
  if (urlMatch) {
    return {
      kind: urlMatch[1].toLowerCase() as SpotifyMediaKind,
      spotifyId: urlMatch[2],
    };
  }

  return null;
}

function loadCustomLibrary(): SpotifySavedItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SpotifySavedItem =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as SpotifySavedItem).spotifyId === 'string' &&
        typeof (item as SpotifySavedItem).kind === 'string',
    );
  } catch {
    return [];
  }
}

function loadActiveItem(): SpotifySavedItem {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(ACTIVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SpotifySavedItem;
        if (parsed && parsed.id && parsed.engine) return parsed;
      }
    } catch {
      // fall through
    }
  }
  return CURATED_AUDIO_ITEMS[0]; // Default: לשחרר את הדב (Hebrew Standup!)
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function trendingItemToSaved(item: SubsiteTrendingMediaItem): SpotifySavedItem {
  return {
    id: item.id,
    engine: item.engine,
    kind: item.kind,
    spotifyId: item.spotifyId,
    youtubeId: item.youtubeId,
    youtubeChannelKey: item.youtubeChannelKey,
    rssShowKey: item.rssShowKey,
    title: item.title,
    subtitle: item.subtitle,
    category: 'contextual',
    tagHe: item.tagHe,
    isLive: item.isLive,
    leadCtaHe: item.leadCtaHe,
    leadSubsite: item.leadSubsite,
  };
}

export function SpotifyMusicPlayer({
  open,
  minimized,
  activeSubsite,
  gender = 'unspecified',
  detectedCity = '',
  isIsrael = true,
  hobbies = [],
  pets = [],
  syncedPlaylistUrls = [],
  bottomDockMinimized = false,
  requestedTrack,
  onClose,
  onToggleMinimize,
  onNavigateSubsite,
  onShareToChat,
  onSyncCustomPlaylists,
  onActiveTrackChange,
}: SpotifyMusicPlayerProps) {
  const [activeItem, setActiveItem] = useState<SpotifySavedItem>(loadActiveItem);
  const [customItems, setCustomItems] = useState<SpotifySavedItem[]>(loadCustomLibrary);
  const [libraryTab, setLibraryTab] = useState<'contextual' | 'standup' | 'djmix' | 'spotify' | 'custom'>('contextual');
  const [shuffleNonce, setShuffleNonce] = useState<number>(0);
  const [justShuffledHint, setJustShuffledHint] = useState<boolean>(false);
  const [liveHebrewVideos, setLiveHebrewVideos] = useState<SpotifySavedItem[]>([]);
  const [unhealthyIds, setUnhealthyIds] = useState<Set<string>>(() => new Set());
  const [autoHealNote, setAutoHealNote] = useState<string | null>(null);
  const healAttemptsRef = useRef<number>(0);
  const healNoteTimerRef = useRef<number | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [inputError, setInputError] = useState('');

  const activeSubsiteLabel = useMemo(
    () => SUBSITES.find((s) => s.id === activeSubsite)?.shortLabelHe || 'פורום',
    [activeSubsite],
  );

  const hobbiesKey = hobbies.join(',');
  const petsKey = pets.join(',');
  const unhealthyKey = Array.from(unhealthyIds).sort().join(',');

  const contextualBundle = useMemo(
    () =>
      getShuffledTrendingForSubsite(activeSubsite, shuffleNonce, {
        gender,
        city: detectedCity,
        isIsrael,
        hobbies,
        pets,
        unhealthyIds,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeSubsite, shuffleNonce, gender, detectedCity, isIsrael, hobbiesKey, petsKey, unhealthyKey],
  );

  // Merge playlists synced from user's Google Account Firestore DB into local library
  const syncedUrlsKey = syncedPlaylistUrls.join('|');
  useEffect(() => {
    if (!syncedUrlsKey) return;
    const kindLabelHe: Record<SpotifyMediaKind, string> = {
      show: 'פודקאסט שמור',
      episode: 'פרק שמור',
      playlist: 'פלייליסט שמור (Google)',
      track: 'שיר שמור',
      album: 'אלבום שמור',
      artist: 'אמן שמור',
    };
    setCustomItems((prev) => {
      const existingIds = new Set(prev.map((i) => i.id));
      const additions: SpotifySavedItem[] = [];
      for (const rawUrl of syncedPlaylistUrls) {
        const parsed = parseSpotifyInput(rawUrl);
        if (!parsed) continue;
        const id = `custom-${parsed.kind}-${parsed.spotifyId}`;
        if (existingIds.has(id)) continue;
        existingIds.add(id);
        additions.push({
          id,
          engine: 'spotify',
          kind: parsed.kind,
          spotifyId: parsed.spotifyId,
          title: kindLabelHe[parsed.kind],
          subtitle: 'מסונכרן מחשבון Google שלך',
          category: 'custom',
        });
      }
      if (additions.length === 0) return prev;
      return [...additions, ...prev].slice(0, 20);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncedUrlsKey]);

  const triggerAutoHeal = (failedId: string, reasonHe: string) => {
    if (healAttemptsRef.current >= 3) return;
    healAttemptsRef.current += 1;
    const nextUnhealthy = new Set(unhealthyIds);
    nextUnhealthy.add(failedId);
    setUnhealthyIds(nextUnhealthy);

    const replacement = getAutoHealReplacement(
      failedId,
      activeSubsite,
      nextUnhealthy,
      {
        gender,
        city: detectedCity,
        isIsrael,
        hobbies,
        pets,
      },
      shuffleNonce + healAttemptsRef.current,
    );

    const nextSaved = trendingItemToSaved(replacement);
    setActiveItem(nextSaved);
    setAutoHealNote(`${reasonHe} · הוחלף אוטומטית ל-${nextSaved.title}`);
    if (healNoteTimerRef.current) window.clearTimeout(healNoteTimerRef.current);
    healNoteTimerRef.current = window.setTimeout(() => setAutoHealNote(null), 4800);
  };

  useEffect(() => {
    return () => {
      if (healNoteTimerRef.current) window.clearTimeout(healNoteTimerRef.current);
    };
  }, []);

  // Fetch live Hebrew trending YouTube videos matched to subsite when open
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch(`/api/audio/trending-hebrew?subsite=${encodeURIComponent(activeSubsite)}`)
      .then((r) => r.json())
      .then(
        (json: {
          ok?: boolean;
          videos?: Array<{
            videoId: string;
            title: string;
            channelTitle: string;
            tagHe: string;
          }>;
        }) => {
          if (cancelled || !json.ok || !Array.isArray(json.videos)) return;
          setLiveHebrewVideos(
            json.videos.slice(0, 4).map((v) => ({
              id: `live-yt-${v.videoId}`,
              engine: 'youtube-mix' as const,
              kind: 'track' as const,
              spotifyId: '',
              youtubeId: v.videoId,
              title: v.title,
              subtitle: `${v.channelTitle} · וידאו חם בעברית עכשיו`,
              category: 'contextual' as const,
              tagHe: v.tagHe,
            })),
          );
        },
      )
      .catch(() => {
        // Keep curated Hebrew contextual catalog
      });
    return () => {
      cancelled = true;
    };
  }, [open, activeSubsite]);

  const contextualItems: SpotifySavedItem[] = useMemo(() => {
    const baseItems: SpotifySavedItem[] = contextualBundle.items.map((item) => ({
      id: item.id,
      engine: item.engine,
      kind: item.kind,
      spotifyId: item.spotifyId,
      youtubeId: item.youtubeId,
      youtubeChannelKey: item.youtubeChannelKey,
      rssShowKey: item.rssShowKey,
      title: item.title,
      subtitle: item.subtitle,
      category: 'contextual' as const,
      tagHe: item.tagHe,
      isLive: item.isLive,
      leadCtaHe: item.leadCtaHe,
      leadSubsite: item.leadSubsite,
    }));
    const seenYt = new Set(baseItems.map((b) => b.youtubeId).filter(Boolean));
    const uniqueLive = liveHebrewVideos.filter((v) => v.youtubeId && !seenYt.has(v.youtubeId));
    // Interleave top curated contextual item first, then fresh live Hebrew trending YouTube videos
    if (uniqueLive.length === 0) return baseItems;
    return [baseItems[0], ...uniqueLive.slice(0, 2), ...baseItems.slice(1)].filter(
      (x): x is SpotifySavedItem => Boolean(x),
    );
  }, [contextualBundle.items, liveHebrewVideos]);

  const topContextualItem = contextualItems[0] || null;

  // Whenever the user switches subsite, gently pop the contextual recommendation strip
  useEffect(() => {
    setJustShuffledHint(true);
    const id = window.setTimeout(() => setJustShuffledHint(false), 3200);
    return () => window.clearTimeout(id);
  }, [activeSubsite]);

  const handleShuffleTrending = () => {
    healAttemptsRef.current = 0;
    const nextNonce = shuffleNonce + 1;
    setShuffleNonce(nextNonce);
    const nextBundle = getShuffledTrendingForSubsite(activeSubsite, nextNonce, {
      gender,
      city: detectedCity,
      isIsrael,
      hobbies,
      pets,
      unhealthyIds,
    });
    const nextTop = nextBundle.topPick;
    if (nextTop) {
      setActiveItem(trendingItemToSaved(nextTop));
    }
    setLibraryTab('contextual');
    setJustShuffledHint(true);
    window.setTimeout(() => setJustShuffledHint(false), 2600);
  };

  // Direct HTML5 Audio Engine for Full-Length Hebrew Standup Podcast RSS
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [episodes, setEpisodes] = useState<PodcastEpisode[]>([]);
  const [activeEpisodeIdx, setActiveEpisodeIdx] = useState(0);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [episodesError, setEpisodesError] = useState('');
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);

  // Live YouTube Channel Feed Videos (Shahar Hasson New Only, Comedy Bar, Standup Factory, mimofr)
  const [ytVideos, setYtVideos] = useState<YoutubeFeedVideo[]>([]);
  const [activeYtIdx, setActiveYtIdx] = useState(0);

  // Handle external Spotify soundtrack launch (e.g., from stage.chatfxp.com)
  useEffect(() => {
    if (!requestedTrack?.url) return;
    const parsed = parseSpotifyInput(requestedTrack.url);
    if (!parsed) return;
    const item: SpotifySavedItem = {
      id: `stage-${parsed.kind}-${parsed.spotifyId}`,
      engine: 'spotify',
      kind: parsed.kind,
      spotifyId: parsed.spotifyId,
      title: requestedTrack.title?.trim() || 'פסקול במה (Spotify)',
      subtitle: 'פסקול יוצר מ-stage.chatfxp.com',
      category: 'custom',
    };
    setActiveItem(item);
  }, [requestedTrack?.nonce, requestedTrack?.url, requestedTrack?.title]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ACTIVE_KEY, JSON.stringify(activeItem));
    } catch {
      // ignore
    }
  }, [activeItem]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(customItems));
    } catch {
      // ignore
    }
  }, [customItems]);

  // Load live RSS episodes whenever an rss-podcast item is active
  useEffect(() => {
    if (!open || activeItem.engine !== 'rss-podcast' || !activeItem.rssShowKey) return;
    let cancelled = false;
    setLoadingEpisodes(true);
    setEpisodesError('');
    setEpisodes([]);
    setActiveEpisodeIdx(0);
    setIsPlayingAudio(false);
    setAudioCurrentTime(0);
    setAudioDuration(0);

    fetch(`/api/audio/podcast-episodes?show=${encodeURIComponent(activeItem.rssShowKey)}`)
      .then((r) => r.json())
      .then((json: { ok?: boolean; episodes?: PodcastEpisode[] }) => {
        if (cancelled) return;
        if (json.ok && Array.isArray(json.episodes) && json.episodes.length > 0) {
          healAttemptsRef.current = 0;
          setEpisodes(json.episodes);
        } else {
          setEpisodesError('הפודקאסט לא זמין כרגע — מעביר לתוכן חם זמין...');
          triggerAutoHeal(activeItem.id, 'פיד פודקאסט לא זמין');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEpisodesError('שגיאת רשת — מעביר לסטרים פעיל...');
          triggerAutoHeal(activeItem.id, 'תקלת חיבור בפודקאסט');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingEpisodes(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeItem.engine, activeItem.rssShowKey, activeItem.id]);

  // Load live latest YouTube channel videos when a channel-backed standup/beats item is active
  useEffect(() => {
    if (!open || activeItem.engine !== 'youtube-mix' || !activeItem.youtubeChannelKey) {
      setYtVideos((prev) => (prev.length === 0 ? prev : []));
      setActiveYtIdx((prev) => (prev === 0 ? prev : 0));
      return;
    }
    let cancelled = false;
    setYtVideos((prev) => (prev.length === 0 ? prev : []));
    setActiveYtIdx((prev) => (prev === 0 ? prev : 0));

    fetch(`/api/audio/youtube-feed?channel=${encodeURIComponent(activeItem.youtubeChannelKey)}`)
      .then((r) => r.json())
      .then((json: { ok?: boolean; videos?: YoutubeFeedVideo[] }) => {
        if (cancelled) return;
        if (json.ok && Array.isArray(json.videos) && json.videos.length > 0) {
          healAttemptsRef.current = 0;
          setYtVideos(json.videos);
        } else if (!activeItem.youtubeId) {
          triggerAutoHeal(activeItem.id, 'ערוץ הווידאו לא זמין כרגע');
        }
      })
      .catch(() => {
        if (!cancelled && !activeItem.youtubeId) {
          triggerAutoHeal(activeItem.id, 'ערוץ הווידאו לא זמין כרגע');
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeItem.engine, activeItem.youtubeChannelKey, activeItem.id]);

  // Zero-admin background health verifier for Spotify & standalone YouTube embeds
  useEffect(() => {
    if (!open) return;
    if (activeItem.engine === 'rss-podcast') return;
    if (activeItem.engine === 'youtube-mix' && activeItem.youtubeChannelKey) return;

    const targetId = activeItem.engine === 'spotify' ? activeItem.spotifyId : activeItem.youtubeId;
    if (!targetId) {
      triggerAutoHeal(activeItem.id, 'קישור מדיה חסר');
      return;
    }

    let cancelled = false;
    const params = new URLSearchParams({
      engine: activeItem.engine,
      kind: activeItem.kind,
      id: targetId,
    });
    fetch(`/api/audio/verify-media?${params.toString()}`)
      .then((r) => r.json())
      .then((json: { ok?: boolean; healthy?: boolean }) => {
        if (cancelled) return;
        if (json.ok && json.healthy === false) {
          triggerAutoHeal(
            activeItem.id,
            activeItem.engine === 'spotify' ? 'התוכן לא זמין ב-Spotify' : 'הסרטון לא זמין יותר',
          );
        } else if (json.ok && json.healthy === true) {
          healAttemptsRef.current = 0;
        }
      })
      .catch(() => {
        // Keep current embed if verifier is unreachable
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeItem.id, activeItem.engine, activeItem.kind, activeItem.spotifyId, activeItem.youtubeId, activeItem.youtubeChannelKey]);

  const onActiveTrackChangeRef = useRef(onActiveTrackChange);
  onActiveTrackChangeRef.current = onActiveTrackChange;
  const lastTrackSigRef = useRef<string>('');

  // Keep OS taskbar synced with current track title & active state even when minimized invisibly
  useEffect(() => {
    const notify = onActiveTrackChangeRef.current;
    if (!notify) return;
    const epTitle = episodes[activeEpisodeIdx]?.title;
    const displayTitle =
      activeItem.engine === 'rss-podcast' && epTitle
        ? `${activeItem.title} · ${epTitle}`
        : activeItem.title;
    const isPlaying = open && (activeItem.engine === 'rss-podcast' ? isPlayingAudio : true);
    const sig = `${displayTitle}|${activeItem.subtitle}|${isPlaying}`;
    if (lastTrackSigRef.current === sig) return;
    lastTrackSigRef.current = sig;
    notify({
      title: displayTitle,
      subtitle: activeItem.subtitle,
      isPlaying,
    });
  }, [
    open,
    activeItem.title,
    activeItem.subtitle,
    activeItem.engine,
    episodes,
    activeEpisodeIdx,
    isPlayingAudio,
  ]);

  if (!open) return null;

  const activeEpisode = episodes[activeEpisodeIdx] || null;
  const activeYtVideo = ytVideos[activeYtIdx] || null;
  const resolvedYoutubeId = activeYtVideo?.videoId || activeItem.youtubeId || '';
  const spotifyEmbedUrl =
    activeItem.spotifyId
      ? `https://open.spotify.com/embed/${activeItem.kind}/${activeItem.spotifyId}?utm_source=generator&theme=0`
      : '';
  const youtubeEmbedUrl =
    resolvedYoutubeId
      ? `https://www.youtube.com/embed/${encodeURIComponent(resolvedYoutubeId)}?rel=0&modestbranding=1`
      : '';

  const canonicalShareUrl =
    activeItem.engine === 'youtube-mix' && resolvedYoutubeId
      ? `https://www.youtube.com/watch?v=${resolvedYoutubeId}`
      : activeItem.spotifyId
        ? `https://open.spotify.com/${activeItem.kind}/${activeItem.spotifyId}`
        : activeEpisode?.audioUrl || 'https://chatfxp.com';

  const toggleDirectAudioPlay = async () => {
    const el = audioRef.current;
    if (!el || !activeEpisode) return;
    if (el.paused) {
      try {
        await el.play();
        setIsPlayingAudio(true);
      } catch {
        setIsPlayingAudio(false);
      }
    } else {
      el.pause();
      setIsPlayingAudio(false);
    }
  };

  const seekAudioBy = (deltaSec: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Math.min(el.duration || 99999, el.currentTime + deltaSec));
  };

  const handleAddSpotifyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setInputError('');
    const parsed = parseSpotifyInput(urlInput);
    if (!parsed) {
      setInputError('הדבק קישור תקין מ-Spotify (פודקאסט, פרק, פלייליסט או שיר)');
      return;
    }

    const kindLabelHe: Record<SpotifyMediaKind, string> = {
      show: 'פודקאסט Spotify',
      episode: 'פרק פודקאסט',
      playlist: 'פלייליסט Spotify',
      track: 'שיר Spotify',
      album: 'אלבום Spotify',
      artist: 'אמן Spotify',
    };

    const newItem: SpotifySavedItem = {
      id: `custom-${parsed.kind}-${parsed.spotifyId}`,
      engine: 'spotify',
      kind: parsed.kind,
      spotifyId: parsed.spotifyId,
      title: customTitle.trim() || kindLabelHe[parsed.kind],
      subtitle: 'נשמר מהקישור שלך',
      category: 'custom',
    };

    setCustomItems((prev) => {
      const next = [newItem, ...prev.filter((i) => i.id !== newItem.id)].slice(0, 20);
      if (onSyncCustomPlaylists) {
        onSyncCustomPlaylists(
          next
            .filter((i) => i.spotifyId)
            .map((i) => `https://open.spotify.com/${i.kind}/${i.spotifyId}`),
        );
      }
      return next;
    });
    healAttemptsRef.current = 0;
    setActiveItem(newItem);
    setUrlInput('');
    setCustomTitle('');
    setLibraryTab('custom');
  };

  const removeCustomItem = (id: string) => {
    setCustomItems((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (onSyncCustomPlaylists) {
        onSyncCustomPlaylists(
          next
            .filter((i) => i.spotifyId)
            .map((i) => `https://open.spotify.com/${i.kind}/${i.spotifyId}`),
        );
      }
      return next;
    });
  };

  const visibleList =
    libraryTab === 'contextual'
      ? contextualItems
      : libraryTab === 'custom'
        ? customItems
        : CURATED_AUDIO_ITEMS.filter((item) => item.category === libraryTab);

  return (
    <aside
      aria-label="נגן Spotify, סטנדאפ ומיקסים מתמשך"
      aria-hidden={minimized}
      className={
        minimized
          ? 'fixed left-0 bottom-0 w-px h-px -translate-x-full opacity-0 pointer-events-none overflow-hidden'
          : `fixed z-40 left-2.5 sm:left-4 transition-all duration-200 ${
              bottomDockMinimized ? 'bottom-[4.25rem] lg:bottom-4' : 'bottom-[4.25rem] lg:bottom-12'
            } w-[calc(100vw-1.25rem)] max-w-[400px]`
      }
    >
      <div className="bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border border-slate-200 dark:border-slate-700/90 rounded-2xl shadow-xl overflow-hidden flex flex-col">
        {/* Ultra-Slim Top Control Strip */}
        <div className="px-2.5 py-1.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/90 dark:bg-slate-900/90">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-5 h-5 rounded-md bg-[#1DB954] text-white flex items-center justify-center shrink-0">
              {activeItem.engine === 'youtube-mix' ? (
                <Disc3 className="w-3 h-3" />
              ) : (
                <Headphones className="w-3 h-3" />
              )}
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeItem.title}
              </div>
              {!minimized && (
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {activeItem.engine === 'rss-podcast'
                    ? 'סטנדאפ עברית · האזנה מלאה ברקע גם במצב ממוזער'
                    : activeItem.engine === 'youtube-mix'
                      ? 'DJ Mega Mix · ממשיך לנגן ברקע'
                      : 'Spotify · ממשיך לנגן ברקע בזמן צ׳אט'}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={handleShuffleTrending}
              title={`ערבב והקפץ את הטרנד הכי חם ל${activeSubsiteLabel}`}
              aria-label={`ערבב טרנדים ל${activeSubsiteLabel}`}
              className={`h-6 w-6 rounded-md flex items-center justify-center transition-colors ${
                justShuffledHint
                  ? 'tab-pop-hint bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                  : 'text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              <Shuffle className="w-3 h-3" />
            </button>
            {!minimized && onShareToChat && (
              <button
                type="button"
                onClick={() =>
                  onShareToChat({
                    title: activeEpisode ? `${activeItem.title} — ${activeEpisode.title}` : activeItem.title,
                    url: canonicalShareUrl,
                    kind: activeItem.kind,
                  })
                }
                title="שתף לצ׳אט מה מתנגן עכשיו"
                className="h-6 px-2 rounded-md text-[10px] font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                <Send className="w-3 h-3" />
                <span className="hidden sm:inline">לצ׳אט</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMinimize}
              aria-label={minimized ? 'הרחב ספריית סטנדאפ, DJ ו-Spotify' : 'מזער לשורת המשימות'}
              title={minimized ? 'הרחב ספרייה' : 'מזער לשורת המשימות (מנגן ברקע בלי להפריע)'}
              className="h-6 px-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 inline-flex items-center gap-1 text-[10px] font-medium transition-colors"
            >
              {minimized ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {!minimized && <span className="hidden sm:inline">לשורת המשימות</span>}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="סגור נגן"
              className="h-6 w-6 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Minimized 1-Click Subsite Hot Recommendation Strip */}
        {minimized && topContextualItem && activeItem.id !== topContextualItem.id && (
          <button
            type="button"
            onClick={() => setActiveItem(topContextualItem)}
            title={`נגן עכשיו את הבחירה הכי חמה עבור ${activeSubsiteLabel}`}
            className={`px-2.5 py-1 border-b border-slate-100 dark:border-slate-800 bg-amber-50/75 dark:bg-amber-950/30 hover:bg-amber-100/80 dark:hover:bg-amber-950/50 flex items-center justify-between gap-2 text-right transition-colors ${
              justShuffledHint ? 'tab-pop-hint' : ''
            }`}
          >
            <span className="inline-flex items-center gap-1.5 min-w-0 text-[10px] font-medium text-amber-800 dark:text-amber-300">
              <Flame className="w-3 h-3 shrink-0 text-amber-500" />
              <span className="truncate">
                חם ב{activeSubsiteLabel}: {topContextualItem.title}
              </span>
            </span>
            <Play className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0 fill-current" />
          </button>
        )}

        {/* Auto-Heal Notice when a broken/missing stream auto-switched to a verified live pick */}
        {!minimized && autoHealNote && (
          <div className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/50 border-b border-emerald-200/80 dark:border-emerald-800/60 text-[10px] font-medium text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span className="truncate">{autoHealNote}</span>
          </div>
        )}

        {/* ALWAYS-MOUNTED ENGINE — Compact when minimized so audio NEVER stops! */}
        {activeItem.engine === 'rss-podcast' ? (
          <div className="px-3 py-2 bg-[#121212] text-white space-y-1.5">
            <audio
              ref={audioRef}
              key={activeEpisode?.audioUrl || 'empty'}
              src={activeEpisode?.audioUrl || undefined}
              preload="metadata"
              onPlay={() => setIsPlayingAudio(true)}
              onPause={() => setIsPlayingAudio(false)}
              onTimeUpdate={(e) => setAudioCurrentTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => setAudioDuration(e.currentTarget.duration || 0)}
              onEnded={() => setIsPlayingAudio(false)}
              onError={() => {
                setIsPlayingAudio(false);
                triggerAutoHeal(activeItem.id, 'שידור האודיו לא הגיב');
              }}
            />

            {loadingEpisodes ? (
              <div className="py-2 flex items-center justify-center gap-2 text-[11px] text-slate-300">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1DB954]" />
                <span>טוען פרקים אחרונים של {activeItem.title}...</span>
              </div>
            ) : episodesError ? (
              <div className="py-1.5 text-[11px] text-rose-300 text-center">{episodesError}</div>
            ) : activeEpisode ? (
              <>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void toggleDirectAudioPlay()}
                    aria-label={isPlayingAudio ? 'השהה' : 'נגן פרק'}
                    className="w-8 h-8 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-slate-950 flex items-center justify-center shrink-0 transition-transform active:scale-95"
                  >
                    {isPlayingAudio ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current mr-[-1px]" />}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-medium text-white truncate" title={activeEpisode.title}>
                      {activeEpisode.title}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                        {formatClock(audioCurrentTime)}
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(1, Math.floor(audioDuration))}
                        value={Math.floor(audioCurrentTime)}
                        onChange={(e) => {
                          const next = Number(e.target.value);
                          if (audioRef.current) audioRef.current.currentTime = next;
                          setAudioCurrentTime(next);
                        }}
                        aria-label="התקדמות בפרק"
                        className="flex-1 h-1 accent-[#1DB954] cursor-pointer"
                      />
                      <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                        {audioDuration > 0 ? formatClock(audioDuration) : activeEpisode.duration || '--:--'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => seekAudioBy(-15)}
                      title="אחורה 15 שניות"
                      className="p-1 rounded text-slate-300 hover:text-white hover:bg-white/10"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => seekAudioBy(15)}
                      title="קדימה 15 שניות"
                      className="p-1 rounded text-slate-300 hover:text-white hover:bg-white/10"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {!minimized && episodes.length > 1 && (
                  <select
                    value={activeEpisodeIdx}
                    onChange={(e) => {
                      setActiveEpisodeIdx(Number(e.target.value));
                      setIsPlayingAudio(false);
                      setAudioCurrentTime(0);
                    }}
                    aria-label="בחר פרק"
                    className="w-full h-7 px-2 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-200"
                  >
                    {episodes.map((ep, idx) => (
                      <option key={ep.id} value={idx}>
                        {ep.title}
                      </option>
                    ))}
                  </select>
                )}
              </>
            ) : null}
          </div>
        ) : activeItem.engine === 'youtube-mix' && youtubeEmbedUrl ? (
          <div className="p-1.5 bg-[#0f0f0f] space-y-1.5">
            <ResilientYouTubeEmbed
              videoId={resolvedYoutubeId}
              channelKey={activeItem.youtubeChannelKey}
              category={activeItem.youtubeChannelKey === 'kan11-live' || activeItem.youtubeChannelKey === 'n12-news' ? 'news' : 'music'}
              title={`Stream - ${activeYtVideo?.title || activeItem.title}`}
              className="rounded-xl overflow-hidden w-full"
              iframeClassName={`w-full border-0 block ${minimized ? 'h-[76px]' : 'h-[156px]'}`}
            />
            {!minimized && ytVideos.length > 1 && (
              <select
                value={activeYtIdx}
                onChange={(e) => setActiveYtIdx(Number(e.target.value))}
                aria-label="בחר קטע אחרון מהערוץ"
                className="w-full h-7 px-2 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-200"
              >
                {ytVideos.map((vid, idx) => (
                  <option key={vid.videoId} value={idx}>
                    {vid.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        ) : (
          /* Official Spotify Embed — switches seamlessly to compact 80px bar when minimized! */
          <div className="p-1.5 bg-[#121212]">
            <iframe
              key={spotifyEmbedUrl}
              title={`Spotify Player - ${activeItem.title}`}
              src={spotifyEmbedUrl}
              width="100%"
              height={minimized ? 80 : 152}
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="rounded-xl border-0 block"
            />
          </div>
        )}

        {/* Expandable Prioritized Library (Standup HE -> DJ Mixes -> Spotify -> Saved) */}
        {!minimized && (
          <div className="p-3 space-y-2.5 max-h-[255px] overflow-y-auto">
            {/* Paste any Spotify URL */}
            <form onSubmit={handleAddSpotifyUrl} className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1 min-w-0">
                  <Link2 className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    dir="ltr"
                    value={urlInput}
                    onChange={(e) => {
                      setUrlInput(e.target.value);
                      if (inputError) setInputError('');
                    }}
                    placeholder="הדבק קישור Spotify (פודקאסט, פלייליסט או שיר)..."
                    className="w-full h-8 pr-8 pl-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                  />
                </div>
                <button
                  type="submit"
                  className="h-8 px-2.5 rounded-lg bg-[#1DB954] hover:bg-[#1aa34a] text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  נגן
                </button>
              </div>
              {urlInput.trim().length > 0 && (
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="שם לשמירה בספרייה האישית..."
                  className="w-full h-7 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-800 dark:text-slate-200"
                />
              )}
              {inputError && (
                <div className="text-[11px] text-rose-600 dark:text-rose-400">{inputError}</div>
              )}
            </form>

            {/* Prioritized Category Tabs (Contextual Tab-Matched -> Standup -> DJ -> Spotify -> Saved) */}
            <div className="grid grid-cols-5 gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900">
              {(
                [
                  { id: 'contextual', label: activeSubsiteLabel, icon: Flame },
                  { id: 'standup', label: 'סטנדאפ', icon: Mic },
                  { id: 'djmix', label: 'DJ', icon: Disc3 },
                  { id: 'spotify', label: 'Spotify', icon: Music2 },
                  { id: 'custom', label: `${customItems.length}`, icon: Headphones },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const isCtx = t.id === 'contextual';
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setLibraryTab(t.id)}
                    title={isCtx ? `חם עכשיו בהתאמה ל${activeSubsiteLabel}` : t.label}
                    className={`py-1 px-1 rounded-md text-[10px] font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                      libraryTab === t.id
                        ? isCtx
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span className="truncate hidden sm:inline">{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Contextual Banner + Age/Location Smart Context + Shuffle Trigger */}
            {libraryTab === 'contextual' && (
              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {contextualBundle.headlineHe}
                    </span>
                  </div>
                  <div className="text-[10px] text-amber-800/85 dark:text-amber-300/85 truncate mt-0.5">
                    {contextualBundle.contextReasonHe}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleShuffleTrending}
                  title="ערבב והקפץ את הבחירה הכי חמה לרגע זה"
                  className="h-6 px-2 rounded-md bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-[10px] font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-100/70 inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors"
                >
                  <Shuffle className="w-3 h-3" />
                  <span>ערבב</span>
                </button>
              </div>
            )}

            {/* Items List */}
            {visibleList.length === 0 ? (
              <div className="text-center py-4 text-xs text-slate-500 dark:text-slate-400">
                הדבק למעלה כל קישור מ-Spotify כדי לשמור ולהאזין גם במצב ממוזער.
              </div>
            ) : (
              <div className="space-y-1">
                {visibleList.map((item, idx) => {
                  const isSelected = activeItem.id === item.id;
                  const isFloatedTop = libraryTab === 'contextual' && idx === 0;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border transition-colors ${
                        isSelected
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70'
                          : isFloatedTop
                            ? 'bg-amber-50/40 dark:bg-amber-950/15 border-amber-200/80 dark:border-amber-800/60 hover:border-amber-400'
                            : 'bg-white dark:bg-slate-900/50 border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          healAttemptsRef.current = 0;
                          setActiveItem(item);
                        }}
                        className="flex-1 min-w-0 text-right"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          {item.isLive && (
                            <span
                              title="שידור חי"
                              className="inline-flex items-center gap-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400 shrink-0"
                            >
                              <Radio className="w-3 h-3" />
                              LIVE
                            </span>
                          )}
                          {isFloatedTop && !item.isLive && (
                            <Flame className="w-3 h-3 text-amber-500 shrink-0" />
                          )}
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {item.title}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {item.subtitle}
                        </div>
                      </button>

                      {item.leadCtaHe && item.leadSubsite && onNavigateSubsite && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigateSubsite(item.leadSubsite!);
                            onToggleMinimize();
                          }}
                          className="h-6 px-2 rounded-md bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-[10px] font-semibold text-blue-700 dark:text-blue-300 whitespace-nowrap shrink-0 transition-colors"
                        >
                          {item.leadCtaHe}
                        </button>
                      )}

                      {item.category === 'custom' && (
                        <button
                          type="button"
                          onClick={() => removeCustomItem(item.id)}
                          aria-label="הסר מהספרייה"
                          className="p-1 text-slate-400 hover:text-rose-500 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
