import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  ListMusic,
  Minus,
  Music2,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
  X,
  Youtube,
} from 'lucide-react';
import { ResilientYouTubeEmbed } from './ResilientYouTubeEmbed';
import { useMediaPlayerContext } from '../contexts/MediaPlayerContext';
import {
  FM_1075_MEGAMIX_ITEM,
  isSafeDirectAudioUrl,
  subscribeExternalLineupPlayback,
  type MegamixLineupItem,
} from '../utils/megamixLineup';
import { emitSocialInteraction } from '../hooks/useMaslowSocialCircle';
import type { MusicMoodCue } from '../hooks/useLivingProfile';
import { sendCoreOsEvent } from '../lib/coreOsClient';
import type { ContextMediaSetting, SubsiteId } from '../types/portal';
import {
  CURATED_PLAYER_STATIONS,
  SPOTIFY_SHELVES,
  SPOTIFY_SHELF_ITEMS,
  YOUTUBE_MEGAMIX_POOL,
  claimMediaFocus,
  getMoodMatchedUpcomingQueue,
  getSubsiteUpcomingQueue,
  parseZeroApiMediaUrl,
  resolveContextMediaForView,
  subscribeDockPlayback,
  subscribeMediaFocus,
  type PlayerQueuePreset,
  type SpotifyShelfId,
  type ZeroApiMediaRef,
} from '../utils/zeroApiMedia';

export type MediaDockMode = 'closed' | 'hidden_playing' | 'minimized' | 'expanded';
export type ActiveMusicSource = 'youtube' | 'fm1075' | 'spotify' | 'somafm';

export interface MediaPlaybackStatus {
  isPlaying: boolean;
  isHidden: boolean;
  mode: MediaDockMode;
  titleHe: string;
  provider: 'spotify' | 'youtube';
}

interface ContextMediaDockProps {
  activeSubsite: SubsiteId;
  activeRoomId: string | null;
  chatOpen: boolean;
  dbSettings: readonly ContextMediaSetting[];
  musicMoodCue?: MusicMoodCue;
  externalRequest?: { url: string; title?: string; nonce: number } | null;
  canManageContextMedia?: boolean;
  onOpenContextMediaEditor?: () => void;
  onModeChange?: (mode: MediaDockMode) => void;
  onPlaybackStatusChange?: (status: MediaPlaybackStatus) => void;
  panelOpen?: boolean;
  onRequestPanelOpen?: (open: boolean) => void;
  openSignalNonce?: number;
  stopSignalNonce?: number;
  togglePlaySignalNonce?: number;
  chromeHidden?: boolean;
}

const DOCK_FOCUS_ID = 'cfxp_persistent_media_dock';
const STORAGE_KEY = 'chatfxp-single-slot-player-v3';

const DEFAULT_SPOTIFY_PRESET = SPOTIFY_SHELF_ITEMS.background[0];

const DEFAULT_SPOTIFY_REF: ZeroApiMediaRef =
  parseZeroApiMediaUrl(
    DEFAULT_SPOTIFY_PRESET.url,
    DEFAULT_SPOTIFY_PRESET.titleHe,
    DEFAULT_SPOTIFY_PRESET.subtitleHe,
  ) || {
    id: 'sp_default_chillout',
    provider: 'spotify',
    mediaKind: 'playlist',
    sourceUrl: DEFAULT_SPOTIFY_PRESET.url,
    embedUrl: DEFAULT_SPOTIFY_PRESET.url.replace('open.spotify.com/', 'open.spotify.com/embed/'),
    titleHe: DEFAULT_SPOTIFY_PRESET.titleHe,
    subtitleHe: DEFAULT_SPOTIFY_PRESET.subtitleHe,
    kindLabelHe: 'פלייליסט · Spotify',
  };

function pickRandomYouTubeMegamix(excludeUrl?: string): ZeroApiMediaRef {
  const candidates = YOUTUBE_MEGAMIX_POOL.filter((item) => item.url !== excludeUrl);
  const pool = candidates.length > 0 ? candidates : YOUTUBE_MEGAMIX_POOL;
  const chosen = pool[Math.floor(Math.random() * pool.length)] || YOUTUBE_MEGAMIX_POOL[0];
  return (
    parseZeroApiMediaUrl(chosen.url, chosen.titleHe, chosen.subtitleHe) || {
      id: 'yt_yj-9VFpM2DQ',
      provider: 'youtube',
      mediaKind: 'video',
      sourceUrl: 'https://www.youtube.com/watch?v=yj-9VFpM2DQ',
      embedUrl: 'https://www.youtube-nocookie.com/embed/yj-9VFpM2DQ?rel=0&modestbranding=1',
      titleHe: 'סט DJ דאנס ואפרו-האוס לייב · מגה-מיקס',
      subtitleHe: 'מגה-מיקס רציף · YouTube',
      kindLabelHe: 'וידאו · YouTube',
    }
  );
}

interface PersistedSingleSlotState {
  activeSource?: ActiveMusicSource;
  spotifyUrl?: string;
  spotifyTitle?: string;
  spotifyShelf?: SpotifyShelfId;
  youtubeUrl?: string;
  youtubeTitle?: string;
  mode?: MediaDockMode;
  volume?: number;
  muted?: boolean;
}

function loadState(): PersistedSingleSlotState {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PersistedSingleSlotState) : {};
  } catch {
    return {};
  }
}

// Strict requested source priority order:
// (1) YouTube Live/Non-Live Megamix -> (2) 107.5 FM Megamix -> (3) Spotify Shelves -> (4) SomaFM Live
const SOURCE_PILLS: Array<{ id: ActiveMusicSource; labelHe: string }> = [
  { id: 'youtube', labelHe: 'YouTube' },
  { id: 'fm1075', labelHe: '107.5 FM' },
  { id: 'spotify', labelHe: 'Spotify' },
  { id: 'somafm', labelHe: 'SomaFM' },
];

/**
 * Single-Slot Persistent Music Player with strict single-owner lock,
 * priority fallback chain (YouTube -> SomaFM), Spotify shelves,
 * non-hijacking subsite upcoming queue, and truthful volume control.
 */
export function ContextMediaDock({
  activeSubsite,
  activeRoomId,
  chatOpen,
  dbSettings,
  musicMoodCue = 'steady_flow',
  externalRequest,
  onModeChange,
  onPlaybackStatusChange,
  panelOpen,
  onRequestPanelOpen,
  openSignalNonce = 0,
  stopSignalNonce = 0,
  togglePlaySignalNonce = 0,
  chromeHidden = false,
}: ContextMediaDockProps) {
  const {
    queue: radioQueue,
    isPlaying: radioIsPlaying,
    currentTrack: radioTrack,
    volume: radioVolume,
    muted: radioMuted,
    pause: pauseRadio,
    selectTrack: selectRadioTrack,
    setVolume: setRadioVolume,
    toggleMute: toggleRadioMute,
  } = useMediaPlayerContext();

  const contextBundle = useMemo(
    () =>
      resolveContextMediaForView({
        subsite: activeSubsite,
        activeRoomId,
        chatOpen,
        dbSettings,
      }),
    [activeSubsite, activeRoomId, chatOpen, dbSettings],
  );

  const [saved] = useState<PersistedSingleSlotState>(loadState);

  // Source priority default: (1) YouTube Live/Non-Live Megamix
  const [activeSource, setActiveSource] = useState<ActiveMusicSource>(() => {
    if (
      saved.activeSource === 'youtube' ||
      saved.activeSource === 'fm1075' ||
      saved.activeSource === 'spotify' ||
      saved.activeSource === 'somafm'
    ) {
      return saved.activeSource;
    }
    return 'youtube';
  });

  const [spotifyShelf, setSpotifyShelf] = useState<SpotifyShelfId>(() => {
    if (
      saved.spotifyShelf === 'background' ||
      saved.spotifyShelf === 'standup' ||
      saved.spotifyShelf === 'megamix'
    ) {
      return saved.spotifyShelf;
    }
    return 'background';
  });

  const [spotifyRef, setSpotifyRef] = useState<ZeroApiMediaRef>(() => {
    if (saved.spotifyUrl) {
      const parsed = parseZeroApiMediaUrl(saved.spotifyUrl, saved.spotifyTitle);
      if (parsed && parsed.provider === 'spotify') return parsed;
    }
    return DEFAULT_SPOTIFY_REF;
  });

  // Auto-pick a random valid YouTube megamix when no previous track is saved
  const [youtubeRef, setYoutubeRef] = useState<ZeroApiMediaRef>(() => {
    if (saved.youtubeUrl) {
      const parsed = parseZeroApiMediaUrl(saved.youtubeUrl, saved.youtubeTitle);
      if (parsed && parsed.provider === 'youtube') return parsed;
    }
    return pickRandomYouTubeMegamix();
  });

  const [fm1075Item, setFm1075Item] = useState<MegamixLineupItem>(FM_1075_MEGAMIX_ITEM);
  const [directAudioFailedId, setDirectAudioFailedId] = useState<string | null>(null);
  const [directAudioPlaying, setDirectAudioPlaying] = useState(false);

  const [mode, setMode] = useState<MediaDockMode>(() =>
    saved.mode === 'closed' ? 'closed' : 'hidden_playing',
  );
  const [isPlayingIntent, setIsPlayingIntent] = useState<boolean>(
    () => saved.mode !== 'closed',
  );
  const [isMuted, setIsMuted] = useState<boolean>(() => Boolean(saved.muted ?? radioMuted));
  const [masterVolume, setMasterVolume] = useState<number>(() => {
    if (typeof saved.volume === 'number' && Number.isFinite(saved.volume)) {
      return Math.max(0, Math.min(1, saved.volume));
    }
    return typeof radioVolume === 'number' && Number.isFinite(radioVolume) ? radioVolume : 0.75;
  });

  // Track whether the active YouTube iframe confirmed JS API handshake for real volume/mute commands
  const [ytApiReady, setYtApiReady] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Upcoming Queue (populated softly by subsite + mood/energy cue — never hijacks current track!)
  const [upcomingQueue, setUpcomingQueue] = useState<PlayerQueuePreset[]>([]);
  const lastQueuedSubsiteRef = useRef<SubsiteId | null>(null);
  const lastQueuedMoodRef = useRef<MusicMoodCue | null>(null);

  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const directAudioRef = useRef<HTMLAudioElement | null>(null);
  const consecutiveYtFailuresRef = useRef(0);
  const noticeTimerRef = useRef<number | null>(null);
  const directTimeoutRef = useRef<number | null>(null);

  const showNotice = useCallback((msg: string, ms = 4200) => {
    setStatusNotice(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setStatusNotice(null), ms);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
      if (directTimeoutRef.current) window.clearTimeout(directTimeoutRef.current);
    };
  }, []);

  // Reset YouTube API ready flag whenever the active YouTube video changes or unmounts
  useEffect(() => {
    setYtApiReady(false);
  }, [activeSource, youtubeRef.id]);

  // Listen for genuine YouTube IFrame API readiness messages (no fake volume control if blocked)
  useEffect(() => {
    if (activeSource !== 'youtube') return;
    const onMessage = (event: MessageEvent) => {
      if (
        typeof event.origin === 'string' &&
        !event.origin.includes('youtube.com') &&
        !event.origin.includes('youtube-nocookie.com')
      ) {
        return;
      }
      if (!event.data) return;
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (
          data &&
          (data.event === 'onReady' ||
            data.event === 'infoDelivery' ||
            data.event === 'initialDelivery')
        ) {
          setYtApiReady(true);
        }
      } catch {
        // ignore non-JSON messages
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [activeSource]);

  const stopDirectAudio = useCallback(() => {
    if (directTimeoutRef.current) {
      window.clearTimeout(directTimeoutRef.current);
      directTimeoutRef.current = null;
    }
    const el = directAudioRef.current;
    if (el) {
      try {
        el.pause();
        el.removeAttribute('src');
      } catch {
        // ignore
      }
    }
    setDirectAudioPlaying(false);
  }, []);

  const postYtCommand = useCallback((func: string, args: unknown[] = []) => {
    try {
      ytIframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*',
      );
    } catch {
      // ignore cross-origin restriction
    }
  }, []);

  // Sync SomaFM context mute state accurately with master mute when somafm is active
  useEffect(() => {
    if (activeSource === 'somafm' && radioMuted !== isMuted) {
      toggleRadioMute();
    }
  }, [activeSource, isMuted, radioMuted, toggleRadioMute]);

  // Persist lightweight state
  useEffect(() => {
    try {
      const payload: PersistedSingleSlotState = {
        activeSource,
        spotifyUrl: spotifyRef.sourceUrl,
        spotifyTitle: spotifyRef.titleHe,
        spotifyShelf,
        youtubeUrl: youtubeRef.sourceUrl,
        youtubeTitle: youtubeRef.titleHe,
        mode: mode === 'expanded' ? 'hidden_playing' : mode,
        volume: masterVolume,
        muted: isMuted,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [activeSource, spotifyRef, spotifyShelf, youtubeRef, mode, masterVolume, isMuted]);

  const activeCurrentUrl =
    activeSource === 'youtube'
      ? youtubeRef.sourceUrl
      : activeSource === 'spotify'
        ? spotifyRef.sourceUrl
        : activeSource === 'fm1075'
          ? fm1075Item.externalUrl
          : radioTrack.streamUrl;

  // Subsite Context Queue (NO mid-track hijack! Only appends/prepends into upcomingQueue)
  useEffect(() => {
    if (lastQueuedSubsiteRef.current === activeSubsite) return;
    lastQueuedSubsiteRef.current = activeSubsite;
    const contextualItems = getSubsiteUpcomingQueue(activeSubsite);
    if (contextualItems.length === 0) return;

    setUpcomingQueue((prev) => {
      const filteredContext = contextualItems.filter((item) => item.url !== activeCurrentUrl);
      const contextUrls = new Set(filteredContext.map((item) => item.url));
      const remainingPrev = prev.filter(
        (item) => !contextUrls.has(item.url) && item.url !== activeCurrentUrl,
      );
      return [...filteredContext, ...remainingPrev].slice(0, 12);
    });
  }, [activeSubsite, activeCurrentUrl]);

  // Mood-Matched Upcoming Queue (NO mid-track hijack! Pushes energy/mood-matched sets strictly behind current audio)
  useEffect(() => {
    if (lastQueuedMoodRef.current === musicMoodCue) return;
    lastQueuedMoodRef.current = musicMoodCue;
    const moodItems = getMoodMatchedUpcomingQueue(musicMoodCue);
    if (moodItems.length === 0) return;

    setUpcomingQueue((prev) => {
      const filteredMood = moodItems.filter((item) => item.url !== activeCurrentUrl);
      const moodUrls = new Set(filteredMood.map((item) => item.url));
      const remainingPrev = prev.filter(
        (item) => !moodUrls.has(item.url) && item.url !== activeCurrentUrl,
      );
      return [...filteredMood, ...remainingPrev].slice(0, 12);
    });
  }, [musicMoodCue, activeCurrentUrl]);

  // Single-source switch helper: strictly stops all other engines cleanly before switching
  const switchSource = useCallback(
    (next: ActiveMusicSource, keepExpanded = true, somafmTrackIdOverride?: string) => {
      consecutiveYtFailuresRef.current = 0;
      if (next !== 'youtube') {
        postYtCommand('pauseVideo');
        postYtCommand('stopVideo');
        setYtApiReady(false);
      }
      if (next !== 'somafm') {
        pauseRadio();
      }
      if (next !== 'fm1075') {
        stopDirectAudio();
      }

      setActiveSource(next);
      setDirectAudioFailedId(null);

      if (next === 'somafm') {
        claimMediaFocus(DOCK_FOCUS_ID, 'somafm');
        setRadioVolume(masterVolume);
        setIsPlayingIntent(true);
        selectRadioTrack(somafmTrackIdOverride || radioTrack.id || 'radio-beat-blender', true);
      } else if (next === 'fm1075') {
        claimMediaFocus(DOCK_FOCUS_ID, 'radio1075');
        setIsPlayingIntent(isSafeDirectAudioUrl(fm1075Item.audioUrl));
      } else {
        claimMediaFocus(DOCK_FOCUS_ID, next);
        setIsPlayingIntent(true);
      }

      if (keepExpanded) {
        setMode('expanded');
        onRequestPanelOpen?.(true);
      } else if (mode === 'closed') {
        setMode('hidden_playing');
      }
    },
    [
      postYtCommand,
      pauseRadio,
      stopDirectAudio,
      setRadioVolume,
      masterVolume,
      selectRadioTrack,
      radioTrack.id,
      fm1075Item.audioUrl,
      onRequestPanelOpen,
      mode,
    ],
  );

  const playPreset = useCallback(
    (preset: PlayerQueuePreset, keepExpanded = true) => {
      if (preset.url.includes('1075.fm')) {
        setFm1075Item(FM_1075_MEGAMIX_ITEM);
        setDirectAudioFailedId(null);
        switchSource('fm1075', keepExpanded);
        setUpcomingQueue((prev) => prev.filter((item) => item.url !== preset.url));
        emitSocialInteraction({ kind: 'music', topic: preset.titleHe });
        return;
      }
      const parsed = parseZeroApiMediaUrl(preset.url, preset.titleHe, preset.subtitleHe);
      if (!parsed) return;
      if (parsed.provider === 'youtube') {
        setYoutubeRef(parsed);
        switchSource('youtube', keepExpanded);
      } else {
        setSpotifyRef(parsed);
        switchSource('spotify', keepExpanded);
      }
      setUpcomingQueue((prev) => prev.filter((item) => item.url !== preset.url));
      emitSocialInteraction({ kind: 'music', topic: preset.titleHe });
      void sendCoreOsEvent('track_shared', {
        titleHe: preset.titleHe,
        url: preset.url,
        provider: parsed.provider,
      });
    },
    [switchSource],
  );

  // Native <audio> direct MP3 attempt only for fm1075 when legal audioUrl is present
  const fmHasValidDirectAudio =
    activeSource === 'fm1075' &&
    isSafeDirectAudioUrl(fm1075Item.audioUrl) &&
    directAudioFailedId !== fm1075Item.id;

  useEffect(() => {
    const el = directAudioRef.current;
    if (!fmHasValidDirectAudio || !fm1075Item.audioUrl || !el) {
      if (el) {
        try {
          el.pause();
        } catch {
          // ignore
        }
      }
      setDirectAudioPlaying(false);
      return;
    }
    el.muted = isMuted;
    el.volume = isMuted ? 0 : Math.max(0, Math.min(1, masterVolume));
    if (el.src !== fm1075Item.audioUrl) {
      el.src = fm1075Item.audioUrl;
    }
    if (directTimeoutRef.current) window.clearTimeout(directTimeoutRef.current);
    directTimeoutRef.current = window.setTimeout(() => {
      if (el.paused && el.readyState < 2) {
        setDirectAudioFailedId(fm1075Item.id);
        setDirectAudioPlaying(false);
        showNotice('הזרם הישיר לא זמין — מוצג כרטיס 107.5 FM לפתיחה בטאב חדש');
      }
    }, 6000);
    const p = el.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        setDirectAudioFailedId(fm1075Item.id);
        setDirectAudioPlaying(false);
        showNotice('הזרם הישיר נחסם בדפדפן — מוצג כרטיס 107.5 FM לפתיחה בטאב חדש');
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fmHasValidDirectAudio, fm1075Item.id, fm1075Item.audioUrl]);

  // Keep native <audio> element synced with real volume & mute
  useEffect(() => {
    const el = directAudioRef.current;
    if (!el) return;
    el.muted = isMuted;
    el.volume = isMuted ? 0 : Math.max(0, Math.min(1, masterVolume));
  }, [isMuted, masterVolume]);

  // Apply real YouTube volume once handshake confirms API is ready
  useEffect(() => {
    if (activeSource === 'youtube' && ytApiReady) {
      if (isMuted || masterVolume === 0) {
        postYtCommand('mute');
      } else {
        postYtCommand('unMute');
        postYtCommand('setVolume', [Math.round(masterVolume * 100)]);
      }
    }
  }, [activeSource, ytApiReady, isMuted, masterVolume, postYtCommand]);

  // YouTube auto-skip fallback (max 3 consecutive failures -> SomaFM live audio)
  const handleYouTubeError = useCallback(
    (reason: 'error' | 'blocked' | 'timeout') => {
      const nextCount = consecutiveYtFailuresRef.current + 1;
      consecutiveYtFailuresRef.current = nextCount;
      if (nextCount >= 3) {
        showNotice('3 מיקסים לא זמינים ברצף — עברנו אוטומטית לרדיו SomaFM יציב', 6000);
        switchSource('somafm', mode === 'expanded');
        return;
      }
      const nextRef = pickRandomYouTubeMegamix(youtubeRef.sourceUrl);
      showNotice(
        reason === 'timeout'
          ? 'הרצועה מתעכבת — מדלג למיקס הבא...'
          : 'הרצועה לא זמינה — מדלג למיקס הבא...',
        3200,
      );
      setYoutubeRef(nextRef);
      setIsPlayingIntent(true);
    },
    [youtubeRef.sourceUrl, showNotice, switchSource, mode],
  );

  // Unified NEXT handler: advances through upcomingQueue first, then active source rotation
  const handleNext = useCallback(() => {
    if (upcomingQueue.length > 0) {
      const [nextQueued, ...rest] = upcomingQueue;
      setUpcomingQueue(rest);
      if (nextQueued.url.includes('1075.fm')) {
        setFm1075Item(FM_1075_MEGAMIX_ITEM);
        setDirectAudioFailedId(null);
        switchSource('fm1075', mode === 'expanded');
        return;
      }
      const parsed = parseZeroApiMediaUrl(nextQueued.url, nextQueued.titleHe, nextQueued.subtitleHe);
      if (parsed) {
        if (parsed.provider === 'youtube') {
          setYoutubeRef(parsed);
          switchSource('youtube', mode === 'expanded');
        } else {
          setSpotifyRef(parsed);
          switchSource('spotify', mode === 'expanded');
        }
        return;
      }
    }

    if (activeSource === 'youtube') {
      consecutiveYtFailuresRef.current = 0;
      setYoutubeRef(pickRandomYouTubeMegamix(youtubeRef.sourceUrl));
      setIsPlayingIntent(true);
      return;
    }

    if (activeSource === 'spotify') {
      const shelfList = SPOTIFY_SHELF_ITEMS[spotifyShelf];
      const currentIdx = shelfList.findIndex((item) => item.url === spotifyRef.sourceUrl);
      const nextItem = shelfList[(currentIdx + 1) % shelfList.length] || shelfList[0];
      const parsed = parseZeroApiMediaUrl(nextItem.url, nextItem.titleHe, nextItem.subtitleHe);
      if (parsed) {
        setSpotifyRef(parsed);
        setIsPlayingIntent(true);
      }
      return;
    }

    if (activeSource === 'somafm') {
      const currentIdx = radioQueue.findIndex((t) => t.id === radioTrack.id);
      const nextTrack = radioQueue[(currentIdx + 1) % radioQueue.length] || radioQueue[0];
      claimMediaFocus(DOCK_FOCUS_ID, 'somafm');
      selectRadioTrack(nextTrack.id, true);
      setIsPlayingIntent(true);
      return;
    }

    // fm1075 has single episode card — advancing moves to SomaFM live stream
    switchSource('somafm', mode === 'expanded');
  }, [
    upcomingQueue,
    activeSource,
    youtubeRef.sourceUrl,
    spotifyShelf,
    spotifyRef.sourceUrl,
    radioQueue,
    radioTrack.id,
    selectRadioTrack,
    switchSource,
    mode,
  ]);

  const activeTitleHe =
    activeSource === 'somafm'
      ? radioTrack.titleHe
      : activeSource === 'fm1075'
        ? fm1075Item.titleHe
        : activeSource === 'youtube'
          ? youtubeRef.titleHe
          : spotifyRef.titleHe;

  const effectiveIsPlaying =
    mode !== 'closed' &&
    (activeSource === 'somafm'
      ? radioIsPlaying
      : activeSource === 'fm1075'
        ? directAudioPlaying
        : isPlayingIntent);

  // Determine truthful volume-control capability for the currently active engine
  const volumeControlMode: 'live_native' | 'live_yt_api' | 'external_spotify' | 'external_yt' | 'external_fm1075' =
    activeSource === 'somafm' || (activeSource === 'fm1075' && fmHasValidDirectAudio)
      ? 'live_native'
      : activeSource === 'youtube'
        ? ytApiReady
          ? 'live_yt_api'
          : 'external_yt'
        : activeSource === 'spotify'
          ? 'external_spotify'
          : 'external_fm1075';

  const canControlVolume = volumeControlMode === 'live_native' || volumeControlMode === 'live_yt_api';

  const externalVolumeLabelHe =
    volumeControlMode === 'external_spotify'
      ? 'עוצמה מנוהלת בתוך נגן Spotify'
      : volumeControlMode === 'external_yt'
        ? 'עוצמה מנוהלת בתוך נגן YouTube'
        : 'עוצמה מנוהלת בחלון 107.5 FM';

  // Notify parent bottom bar status
  useEffect(() => {
    onModeChange?.(mode);
  }, [mode, onModeChange]);

  useEffect(() => {
    onPlaybackStatusChange?.({
      isPlaying: effectiveIsPlaying,
      isHidden: mode === 'hidden_playing',
      mode,
      titleHe: activeTitleHe,
      provider: activeSource === 'youtube' ? 'youtube' : 'spotify',
    });
  }, [effectiveIsPlaying, mode, activeTitleHe, activeSource, onPlaybackStatusChange]);

  // Sync external panelOpen
  useEffect(() => {
    if (typeof panelOpen !== 'boolean') return;
    if (panelOpen) {
      setMode('expanded');
    } else {
      setMode((prev) => {
        if (prev !== 'expanded') return prev;
        return effectiveIsPlaying ? 'hidden_playing' : 'closed';
      });
    }
  }, [panelOpen, effectiveIsPlaying]);

  useEffect(() => {
    if (openSignalNonce <= 0) return;
    if (mode === 'expanded') {
      setMode(effectiveIsPlaying ? 'hidden_playing' : 'closed');
      onRequestPanelOpen?.(false);
    } else {
      setMode('expanded');
      onRequestPanelOpen?.(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSignalNonce]);

  const handleTogglePlayPause = useCallback(() => {
    if (effectiveIsPlaying) {
      postYtCommand('pauseVideo');
      pauseRadio();
      stopDirectAudio();
      setIsPlayingIntent(false);
      claimMediaFocus('', 'none');
      return;
    }
    if (activeSource === 'somafm') {
      claimMediaFocus(DOCK_FOCUS_ID, 'somafm');
      selectRadioTrack(radioTrack.id || 'radio-beat-blender', true);
      setIsPlayingIntent(true);
    } else if (activeSource === 'fm1075') {
      claimMediaFocus(DOCK_FOCUS_ID, 'radio1075');
      if (fmHasValidDirectAudio && directAudioRef.current) {
        void directAudioRef.current.play().catch(() => {
          setDirectAudioFailedId(fm1075Item.id);
        });
      } else {
        showNotice('לשידור 107.5 FM — לחץ "פתח ב-107.5 FM" או עבור ל-SomaFM');
        setMode('expanded');
        onRequestPanelOpen?.(true);
      }
    } else {
      claimMediaFocus(DOCK_FOCUS_ID, activeSource);
      setIsPlayingIntent(true);
      postYtCommand('playVideo');
    }
    if (mode === 'closed') setMode('hidden_playing');
  }, [
    effectiveIsPlaying,
    activeSource,
    fmHasValidDirectAudio,
    fm1075Item.id,
    postYtCommand,
    pauseRadio,
    stopDirectAudio,
    selectRadioTrack,
    radioTrack.id,
    mode,
    onRequestPanelOpen,
    showNotice,
  ]);

  useEffect(() => {
    if (togglePlaySignalNonce <= 0) return;
    handleTogglePlayPause();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [togglePlaySignalNonce]);

  useEffect(() => {
    if (stopSignalNonce <= 0) return;
    postYtCommand('pauseVideo');
    postYtCommand('stopVideo');
    pauseRadio();
    stopDirectAudio();
    setIsPlayingIntent(false);
    claimMediaFocus('', 'none');
    setMode('closed');
    onRequestPanelOpen?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopSignalNonce]);

  // Listen to external requests (posts, reels, Nightlife DJ cards)
  useEffect(() => {
    if (!externalRequest?.url) return;
    const parsed = parseZeroApiMediaUrl(externalRequest.url, externalRequest.title);
    if (!parsed) return;
    if (parsed.provider === 'youtube') {
      setYoutubeRef(parsed);
      switchSource('youtube', true);
    } else {
      setSpotifyRef(parsed);
      switchSource('spotify', true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalRequest?.nonce]);

  useEffect(() => {
    return subscribeDockPlayback(({ ref }) => {
      if (ref.provider === 'youtube') {
        setYoutubeRef(ref);
        switchSource('youtube', false);
      } else {
        setSpotifyRef(ref);
        switchSource('spotify', false);
      }
    });
  }, [switchSource]);

  useEffect(() => {
    return subscribeExternalLineupPlayback((item) => {
      if (item.source === 'external_radio' && item.fallbackRadioId) {
        switchSource('somafm', true, item.fallbackRadioId);
        return;
      }
      setFm1075Item(item);
      setDirectAudioFailedId(null);
      switchSource('fm1075', true);
    });
  }, [switchSource]);

  useEffect(() => {
    return subscribeMediaFocus((detail) => {
      if (detail.ownerId !== DOCK_FOCUS_ID && detail.provider !== 'none') {
        postYtCommand('pauseVideo');
        postYtCommand('stopVideo');
        if (detail.provider !== 'somafm') {
          pauseRadio();
        }
        stopDirectAudio();
        setIsPlayingIntent(false);
        // Unmount inactive dock embed (required so Spotify iframes stop audio completely)
        setMode('closed');
        onRequestPanelOpen?.(false);
      }
    });
  }, [postYtCommand, pauseRadio, stopDirectAudio, onRequestPanelOpen]);

  const handleToggleMute = () => {
    if (!canControlVolume) return;
    setIsMuted((prev) => {
      const next = !prev;
      if (activeSource === 'somafm' && radioMuted !== next) toggleRadioMute();
      if (activeSource === 'youtube' && ytApiReady) {
        postYtCommand(next ? 'mute' : 'unMute');
      }
      if (activeSource === 'fm1075' && directAudioRef.current) {
        directAudioRef.current.muted = next;
        directAudioRef.current.volume = next ? 0 : masterVolume;
      }
      return next;
    });
  };

  const handleVolumeChange = (vol: number) => {
    if (!canControlVolume) return;
    const clamped = Math.max(0, Math.min(1, vol));
    setMasterVolume(clamped);
    setRadioVolume(clamped);
    if (clamped === 0) {
      setIsMuted(true);
      if (activeSource === 'youtube' && ytApiReady) postYtCommand('mute');
    } else {
      if (isMuted) {
        setIsMuted(false);
        if (activeSource === 'youtube' && ytApiReady) postYtCommand('unMute');
      }
      if (activeSource === 'youtube' && ytApiReady) {
        postYtCommand('setVolume', [Math.round(clamped * 100)]);
      }
    }
    if (activeSource === 'fm1075' && directAudioRef.current) {
      directAudioRef.current.muted = clamped === 0;
      directAudioRef.current.volume = clamped;
    }
  };

  const handleMinimize = () => {
    onRequestPanelOpen?.(false);
    setMode(effectiveIsPlaying ? 'hidden_playing' : 'closed');
  };

  const handleClose = () => {
    postYtCommand('pauseVideo');
    postYtCommand('stopVideo');
    pauseRadio();
    stopDirectAudio();
    setIsPlayingIntent(false);
    claimMediaFocus('', 'none');
    setMode('closed');
    onRequestPanelOpen?.(false);
  };

  const isExpanded = mode === 'expanded';
  const isSlotMounted = mode !== 'closed';
  const expandedBottomClass = chromeHidden ? 'bottom-3' : 'bottom-[80px] md:bottom-[44px]';

  const activeSpotifyShelfItems = SPOTIFY_SHELF_ITEMS[spotifyShelf];
  const ytPickStations = useMemo(
    () =>
      YOUTUBE_MEGAMIX_POOL.length > 0
        ? YOUTUBE_MEGAMIX_POOL
        : CURATED_PLAYER_STATIONS.filter((s) => s.url.includes('youtube.com')).slice(0, 6),
    [],
  );

  const ytIframeSrc = useMemo(() => {
    const sep = youtubeRef.embedUrl.includes('?') ? '&' : '?';
    return `${youtubeRef.embedUrl}${sep}${isPlayingIntent ? 'autoplay=1&' : ''}enablejsapi=1&playsinline=1`;
  }, [youtubeRef.embedUrl, isPlayingIntent]);

  const displayedVolumePct = isMuted ? 0 : Math.round(masterVolume * 100);

  return (
    <>
      {/* Hidden native <audio> deck ONLY for direct legal MP3 URLs on activeSource === 'fm1075' */}
      {fmHasValidDirectAudio && (
        <audio
          ref={directAudioRef}
          preload="none"
          onPlaying={() => {
            if (directTimeoutRef.current) window.clearTimeout(directTimeoutRef.current);
            setDirectAudioPlaying(true);
          }}
          onPause={() => setDirectAudioPlaying(false)}
          onEnded={() => {
            setDirectAudioPlaying(false);
            handleNext();
          }}
          onError={() => {
            setDirectAudioFailedId(fm1075Item.id);
            setDirectAudioPlaying(false);
            showNotice('הזרם הישיר נכשל — מוצג כרטיס 107.5 FM לפתיחה בטאב חדש');
          }}
          className="hidden"
        />
      )}

      {isExpanded && (
        <div
          aria-hidden="true"
          onClick={handleMinimize}
          className="fixed inset-0 z-30 bg-slate-950/25 backdrop-blur-[1px]"
        />
      )}

      {isSlotMounted && (
        <section
          dir="rtl"
          aria-label="נגן מוזיקה מאוחד"
          aria-hidden={!isExpanded}
          className={
            isExpanded
              ? `fixed ${expandedBottomClass} inset-x-2.5 sm:inset-x-auto sm:left-4 z-40 sm:w-[440px] max-h-[78dvh] flex flex-col rounded-2xl bg-white/98 dark:bg-[#091814]/98 backdrop-blur-xl border border-[#d6ddd3] dark:border-[#1f3b31] shadow-2xl overflow-hidden`
              : 'fixed -left-[9999px] -top-[9999px] w-[360px] h-[200px] opacity-0 pointer-events-none overflow-hidden'
          }
        >
          {/* ONE UNIFIED CONTROL STRIP (Title, Play/Pause, Next, Mute, Minimize, Close) */}
          {isExpanded && (
            <div className="px-3.5 py-2.5 border-b border-[#e2e5dc] dark:border-[#1c352c] space-y-2 shrink-0 bg-white dark:bg-[#091814]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg theme-accent-btn flex items-center justify-center shrink-0">
                    {activeSource === 'youtube' ? (
                      <Youtube className="w-3.5 h-3.5" />
                    ) : activeSource === 'spotify' ? (
                      <Music2 className="w-3.5 h-3.5" />
                    ) : (
                      <Radio className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    {activeTitleHe}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleTogglePlayPause}
                    aria-label={effectiveIsPlaying ? 'השהה ניגון' : 'הפעל ניגון'}
                    title={effectiveIsPlaying ? 'השהה' : 'הפעל'}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                      effectiveIsPlaying
                        ? 'bg-[#0f5e43] text-white'
                        : 'bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {effectiveIsPlaying ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="הבא"
                    title={upcomingQueue.length > 0 ? `הבא בתור: ${upcomingQueue[0].titleHe}` : 'רצועה הבאה'}
                    className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200 hover:text-[#0f5e43] flex items-center justify-center transition-colors"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    disabled={!canControlVolume}
                    aria-label={
                      !canControlVolume
                        ? externalVolumeLabelHe
                        : isMuted
                          ? 'בטל השתקה'
                          : 'השתק'
                    }
                    title={!canControlVolume ? externalVolumeLabelHe : isMuted ? 'בטל השתקה' : 'השתק'}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                      !canControlVolume
                        ? 'bg-slate-100/60 dark:bg-[#132922]/50 text-slate-400 cursor-not-allowed'
                        : 'bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {isMuted && canControlVolume ? (
                      <VolumeX className="w-3.5 h-3.5 text-amber-600" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleMinimize}
                    aria-label="מזער נגן"
                    title="מזער והמשך ברקע"
                    className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200 flex items-center justify-center"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="עצור וסגור נגן"
                    title="עצור וסגור"
                    className="w-8 h-8 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Source Priority Selector Pills: YouTube -> 107.5 FM -> Spotify -> SomaFM */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {SOURCE_PILLS.map((pill) => {
                  const active = activeSource === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => switchSource(pill.id, true)}
                      aria-pressed={active}
                      className={`h-7 px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[#0f5e43] text-white'
                          : 'bg-slate-100 dark:bg-[#132922] text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                      }`}
                    >
                      {pill.labelHe}
                    </button>
                  );
                })}
              </div>

              {/* Truthful Volume Control: Live slider for native audio / verified YouTube API, disabled indicator for cross-origin embeds */}
              {canControlVolume ? (
                <div className="flex items-center gap-1.5 text-[10px] text-slate-600 dark:text-slate-300">
                  <button
                    type="button"
                    onClick={() => handleVolumeChange(masterVolume - 0.1)}
                    aria-label="הנמך עוצמה"
                    className="w-5 h-5 rounded bg-slate-100 dark:bg-[#132922] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center justify-center shrink-0"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : masterVolume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    aria-label="עוצמת שמע"
                    className="flex-1 h-1.5 accent-[#0f5e43] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => handleVolumeChange(masterVolume + 0.1)}
                    aria-label="הגבר עוצמה"
                    className="w-5 h-5 rounded bg-slate-100 dark:bg-[#132922] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center justify-center shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                  <span className="font-mono tabular-nums w-8 text-left font-semibold">
                    {displayedVolumePct}%
                  </span>
                </div>
              ) : (
                <div
                  role="note"
                  className="px-2.5 py-1 rounded-lg bg-slate-100/90 dark:bg-[#11241e] border border-[#e2e5dc] dark:border-[#1c352c] text-[10.5px] font-medium text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Volume2 className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="truncate">{externalVolumeLabelHe}</span>
                  </span>
                  <span className="text-[10px] font-bold text-slate-400 shrink-0">חיצוני</span>
                </div>
              )}
            </div>
          )}

          {/* Transient single-line fallback notice */}
          {isExpanded && statusNotice && (
            <div
              role="status"
              aria-live="polite"
              className="px-3.5 py-1.5 bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200/80 dark:border-amber-800/60 text-[11px] font-semibold text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2 shrink-0"
            >
              <span className="truncate">{statusNotice}</span>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                aria-label="סגור הודעה"
                className="shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* EXACTLY ONE RENDERED PLAYER AREA (mutually exclusive — previous embed fully unmounts on switch!) */}
          <div className="bg-slate-950 shrink-0">
            {activeSource === 'spotify' && (
              <iframe
                key={`spotify:${spotifyRef.sourceUrl}`}
                src={spotifyRef.embedUrl}
                title={spotifyRef.titleHe}
                width="100%"
                height={152}
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                className="block w-full border-0"
              />
            )}

            {activeSource === 'youtube' && (
              <div key={`youtube:${youtubeRef.id}`} className="aspect-video w-full bg-black">
                {youtubeRef.id.startsWith('yt_') && youtubeRef.id.length === 14 ? (
                  <ResilientYouTubeEmbed
                    iframeRef={ytIframeRef}
                    videoId={youtubeRef.id.slice(3)}
                    category="music"
                    title={youtubeRef.titleHe}
                    autoplay={isPlayingIntent}
                    muted={isMuted}
                    enableJsApi
                    onPlayerStateChange={(state) => {
                      setYtApiReady(true);
                      if (state === 1) {
                        consecutiveYtFailuresRef.current = 0;
                        setIsPlayingIntent(true);
                      } else if (state === 2) {
                        setIsPlayingIntent(false);
                      } else if (state === 0) {
                        handleNext();
                      }
                    }}
                    onPlaybackError={handleYouTubeError}
                    className="w-full h-full"
                    iframeClassName="w-full h-full border-0"
                  />
                ) : (
                  <iframe
                    ref={ytIframeRef}
                    src={ytIframeSrc}
                    title={youtubeRef.titleHe}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    onError={() => handleYouTubeError('error')}
                    className="w-full h-full border-0"
                  />
                )}
              </div>
            )}

            {activeSource === 'fm1075' && (
              <div
                key={`fm1075:${fm1075Item.id}`}
                className="px-4 py-5 bg-gradient-to-l from-[#10253a] via-[#0c1e24] to-[#0a1915] text-white space-y-3"
              >
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/35 text-[10px] font-bold text-amber-200">
                    <Radio className="w-3 h-3" />
                    <span>{fm1075Item.sourceLabelHe}</span>
                  </span>
                  <div className="text-sm font-extrabold leading-snug">{fm1075Item.titleHe}</div>
                  <div className="text-[11px] text-slate-300">{fm1075Item.djOrScheduleHe}</div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <a
                    href={fm1075Item.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[34px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#071a13] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>פתח ב-107.5 FM</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => switchSource('somafm', true)}
                    className="min-h-[34px] px-3 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Radio className="w-3.5 h-3.5 text-emerald-300" />
                    <span>רדיו חי SomaFM</span>
                  </button>
                </div>
              </div>
            )}

            {activeSource === 'somafm' && (
              <div
                key={`somafm:${radioTrack.id}`}
                className="px-4 py-4 bg-gradient-to-l from-[#0b2a1f] via-[#0d1e19] to-[#091814] text-white flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/35 flex items-center justify-center shrink-0">
                    <Radio className="w-4 h-4 text-emerald-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{radioTrack.titleHe}</div>
                    <div className="text-[11px] text-emerald-200/80 truncate">
                      SomaFM חי · {radioTrack.genreHe}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => switchSource('youtube', true)}
                  className="h-8 px-2.5 rounded-lg bg-white/12 hover:bg-white/20 text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>YouTube</span>
                </button>
              </div>
            )}
          </div>

          {/* Scrollable drawer body: Spotify Shelves / YouTube Mixes + Non-Hijacking Upcoming Queue */}
          {isExpanded && (
            <div className="p-2.5 space-y-2.5 overflow-y-auto max-h-[240px] bg-[#fbfaf6] dark:bg-[#071310]">
              {/* Spotify shelves: Background / Standup Podcasts / Megamix */}
              {activeSource === 'spotify' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1">
                    {SPOTIFY_SHELVES.map((shelf) => (
                      <button
                        key={shelf.id}
                        type="button"
                        onClick={() => setSpotifyShelf(shelf.id)}
                        aria-pressed={spotifyShelf === shelf.id}
                        className={`h-6 px-2.5 rounded-lg text-[10.5px] font-bold transition-colors ${
                          spotifyShelf === shelf.id
                            ? 'bg-[#0f5e43] text-white'
                            : 'bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {shelf.labelHe}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-1">
                    {activeSpotifyShelfItems.map((st) => {
                      const isCurrent = spotifyRef.sourceUrl === st.url;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => playPreset(st, true)}
                          className={`w-full px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-right transition-colors ${
                            isCurrent
                              ? 'theme-accent-btn border-transparent'
                              : 'bg-white dark:bg-[#0d1e19] border-[#e2e5dc] dark:border-[#1c352c] text-slate-900 dark:text-slate-100 hover:border-[#0f5e43]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{st.titleHe}</div>
                            <div className="text-[10px] opacity-75 truncate">{st.subtitleHe}</div>
                          </div>
                          <Play className="w-3 h-3 shrink-0 opacity-75" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* YouTube quick megamix picks */}
              {activeSource === 'youtube' && (
                <div className="space-y-1">
                  {ytPickStations.map((st) => {
                    const isCurrent = youtubeRef.sourceUrl === st.url;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          consecutiveYtFailuresRef.current = 0;
                          playPreset(st, true);
                        }}
                        className={`w-full px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-right transition-colors ${
                          isCurrent
                            ? 'theme-accent-btn border-transparent'
                            : 'bg-white dark:bg-[#0d1e19] border-[#e2e5dc] dark:border-[#1c352c] text-slate-900 dark:text-slate-100 hover:border-[#0f5e43]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{st.titleHe}</div>
                          <div className="text-[10px] opacity-75 truncate">{st.subtitleHe}</div>
                        </div>
                        <Play className="w-3 h-3 shrink-0 opacity-75" />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Context-Matched Upcoming Queue (never hijacks current track!) */}
              {upcomingQueue.length > 0 && (
                <div className="pt-2 border-t border-[#e2e5dc] dark:border-[#1c352c] space-y-1">
                  <div className="px-1 flex items-center justify-between text-[10.5px] font-bold text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <ListMusic className="w-3 h-3 text-[#0f5e43] dark:text-emerald-400" />
                      <span>בתור הבא ({upcomingQueue.length})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setUpcomingQueue([])}
                      className="text-[10px] font-semibold text-slate-400 hover:text-rose-500"
                    >
                      נקה תור
                    </button>
                  </div>
                  {upcomingQueue.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className="px-2 py-1.5 rounded-xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => playPreset(item, true)}
                        className="min-w-0 flex-1 text-right"
                      >
                        <div className="text-[11px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {item.titleHe}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {item.contextBadgeHe ? `${item.contextBadgeHe} · ` : ''}
                          {item.subtitleHe}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setUpcomingQueue((prev) => prev.filter((q) => q.id !== item.id))
                        }
                        aria-label={`הסר מהתור: ${item.titleHe}`}
                        className="w-6 h-6 rounded-lg text-slate-400 hover:text-rose-500 flex items-center justify-center shrink-0"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Offer current hub's soundtrack as an optional queue/play button */}
              {contextBundle?.primary &&
                contextBundle.primary.sourceUrl !== activeCurrentUrl &&
                !upcomingQueue.some((q) => q.url === contextBundle.primary.sourceUrl) && (
                  <button
                    type="button"
                    onClick={() =>
                      setUpcomingQueue((prev) => [
                        {
                          id: `ctx-${contextBundle.primary.id}`,
                          titleHe: contextBundle.primary.titleHe,
                          subtitleHe: contextBundle.primary.subtitleHe,
                          url: contextBundle.primary.sourceUrl,
                          contextBadgeHe: contextBundle.contextLabelHe,
                        },
                        ...prev,
                      ])
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl text-[11px] text-[#0f5e43] dark:text-emerald-300 font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-right truncate"
                  >
                    + הוסף לתור: {contextBundle.primary.titleHe}
                  </button>
                )}
            </div>
          )}
        </section>
      )}
    </>
  );
}
