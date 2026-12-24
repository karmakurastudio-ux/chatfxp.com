import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Disc3,
  ExternalLink,
  Headphones,
  Heart,
  History,
  Link2,
  Lock,
  Maximize2,
  MessageSquarePlus,
  Minimize2,
  MoreHorizontal,
  Music2,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Unlock,
  Volume2,
  VolumeX,
  X,
  Youtube,
} from 'lucide-react';
import { ResilientYouTubeEmbed } from './ResilientYouTubeEmbed';
import { useMediaPlayerContext } from '../contexts/MediaPlayerContext';
import {
  EXTERNAL_MEGAMIX_LINEUP,
  loadLastWorkingMix,
  loadVibeLock,
  parseOfficialExternalEmbedUrl,
  saveLastWorkingMix,
  saveVibeLock,
  subscribeExternalLineupPlayback,
  type LastPlayedMixRecord,
  type MegamixLineupItem,
} from '../utils/megamixLineup';
import type { ContextMediaSetting, SubsiteId } from '../types/portal';
import {
  CURATED_PLAYER_STATIONS,
  PLAYER_STATION_CATEGORIES,
  claimMediaFocus,
  loadSavedFavoriteStations,
  parseZeroApiMediaUrl,
  requestTopicFromMedia,
  resolveContextMediaForView,
  saveFavoriteStations,
  subscribeDockPlayback,
  subscribeMediaFocus,
  type PlayerStationCategoryId,
  type SavedFavoriteStation,
  type ZeroApiMediaRef,
} from '../utils/zeroApiMedia';

export type MediaDockMode = 'closed' | 'hidden_playing' | 'minimized' | 'expanded';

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
const MEGAMIX_STORAGE_KEY = 'chatfxp-megamix-state-v1';

// Default nonstop YouTube Megamix so autoplay works immediately in minimized mode
const DEFAULT_MEGAMIX_STATION =
  CURATED_PLAYER_STATIONS.find((s) => s.id === 'st-party-edm-live') ||
  CURATED_PLAYER_STATIONS[1] ||
  CURATED_PLAYER_STATIONS[0];

const DEFAULT_MEGAMIX_REF: ZeroApiMediaRef =
  parseZeroApiMediaUrl(
    DEFAULT_MEGAMIX_STATION.url,
    DEFAULT_MEGAMIX_STATION.titleHe,
    DEFAULT_MEGAMIX_STATION.subtitleHe,
  ) || {
    id: 'yt_yj-9VFpM2DQ',
    provider: 'youtube',
    mediaKind: 'video',
    sourceUrl: 'https://www.youtube.com/watch?v=yj-9VFpM2DQ',
    embedUrl: 'https://www.youtube-nocookie.com/embed/yj-9VFpM2DQ?rel=0&modestbranding=1',
    titleHe: 'סט DJ דאנס ואפרו-האוס לייב · מגה-מיקס',
    subtitleHe: 'מגה-מיקס רציף לגלישה ואנרגיה גבוהה',
    kindLabelHe: 'וידאו · YouTube',
  };

interface PersistedMegamixState {
  url?: string;
  titleHe?: string;
  subtitleHe?: string;
  contextLabelHe?: string;
  autoplayEnabled?: boolean;
  mode?: MediaDockMode;
}

function loadPersistedMegamixState(): PersistedMegamixState {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(MEGAMIX_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PersistedMegamixState) : {};
  } catch {
    return {};
  }
}

/**
 * Persistent Zero-API Megamix, Music, Standup & Podcast Dock.
 * - Defaults to Nonstop Megamix Autoplay in sleek Minimized Bar mode so music is always visible and flowing.
 * - Supports Minimized Bar (always visible slim strip), Expanded Station Sheet, and Hidden Background listening
 *   WITHOUT unmounting or interrupting the active YouTube/Spotify iframe.
 */
export function ContextMediaDock({
  activeSubsite,
  activeRoomId,
  chatOpen,
  dbSettings,
  externalRequest,
  canManageContextMedia = false,
  onOpenContextMediaEditor,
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

  const [savedState] = useState<PersistedMegamixState>(() => loadPersistedMegamixState());

  // Start with persisted station OR default nonstop Megamix
  const [activeMedia, setActiveMedia] = useState<ZeroApiMediaRef>(() => {
    if (savedState.url) {
      const parsed = parseZeroApiMediaUrl(savedState.url, savedState.titleHe, savedState.subtitleHe);
      if (parsed) return parsed;
    }
    return DEFAULT_MEGAMIX_REF;
  });
  const [activeContextLabel, setActiveContextLabel] = useState<string>(
    () => savedState.contextLabelHe || 'מגה-מיקס אוטומטי · לייב',
  );

  // Default to hidden_playing so NO floating card overlaps the bottom-left of the feed content.
  // Users control playback via the embedded bottom-bar mini-player and click to open the floating popover.
  const [mode, setMode] = useState<MediaDockMode>(() => {
    if (savedState.mode === 'closed') {
      return 'closed';
    }
    return 'hidden_playing';
  });
  const [hasUserActivated, setHasUserActivated] = useState<boolean>(
    () => savedState.autoplayEnabled !== false && savedState.mode !== 'closed',
  );
  const [ytPlayTrigger, setYtPlayTrigger] = useState<boolean>(
    () => savedState.autoplayEnabled !== false && savedState.mode !== 'closed',
  );
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [spotifyTall, setSpotifyTall] = useState<boolean>(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // Station browser state
  const [activeCategory, setActiveCategory] = useState<PlayerStationCategoryId>('party_megamix');
  const [favorites, setFavorites] = useState<SavedFavoriteStation[]>(() =>
    loadSavedFavoriteStations(),
  );
  const [pasteBarOpen, setPasteBarOpen] = useState<boolean>(false);
  const [pasteUrl, setPasteUrl] = useState<string>('');
  const [pasteError, setPasteError] = useState<string>('');
  const [showStationsDrawer, setShowStationsDrawer] = useState<boolean>(true);
  const [showMixerDecks, setShowMixerDecks] = useState<boolean>(false);
  const [overflowMenuOpen, setOverflowMenuOpen] = useState<boolean>(false);
  const [masterVolume, setMasterVolume] = useState<number>(() =>
    typeof radioVolume === 'number' && Number.isFinite(radioVolume) ? radioVolume : 0.8,
  );

  // Unified megamix lineup slot (107.5 FM show card, Mixcloud/SoundCloud official embeds, SomaFM live radio)
  const [activeExternalItem, setActiveExternalItem] = useState<MegamixLineupItem | null>(null);

  // Fallback chain state (3 consecutive errors -> collapse video & switch to steady SomaFM radio)
  const [skipNotice, setSkipNotice] = useState<string | null>(null);
  const [videoCollapsedToRadio, setVideoCollapsedToRadio] = useState<boolean>(false);
  const consecutiveFailuresRef = useRef<number>(0);
  const skipNoticeTimerRef = useRef<number | null>(null);
  const currentWorkingRef = useRef<LastPlayedMixRecord | null>(null);

  // Playability add-ons: vibe-lock toggle & last-played working mix history pill
  const [vibeLocked, setVibeLocked] = useState<boolean>(loadVibeLock);
  const [lastWorkingMix, setLastWorkingMix] = useState<LastPlayedMixRecord | null>(
    loadLastWorkingMix,
  );
  const [previousWorkingMix, setPreviousWorkingMix] = useState<LastPlayedMixRecord | null>(
    loadLastWorkingMix,
  );

  const showTransientSkipNotice = useCallback((message: string, durationMs = 4200) => {
    setSkipNotice(message);
    if (skipNoticeTimerRef.current) window.clearTimeout(skipNoticeTimerRef.current);
    skipNoticeTimerRef.current = window.setTimeout(() => setSkipNotice(null), durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (skipNoticeTimerRef.current) window.clearTimeout(skipNoticeTimerRef.current);
    };
  }, []);

  const recordWorkingMix = useCallback((record: LastPlayedMixRecord) => {
    const prev = currentWorkingRef.current;
    if (prev && prev.id !== record.id) {
      setPreviousWorkingMix(prev);
      setLastWorkingMix(prev);
      saveLastWorkingMix(prev);
    } else if (!prev) {
      setLastWorkingMix((existing) => (existing && existing.id !== record.id ? existing : record));
      saveLastWorkingMix(record);
    }
    currentWorkingRef.current = record;
  }, []);

  const handleToggleVibeLock = () => {
    setVibeLocked((prev) => {
      const next = !prev;
      saveVibeLock(next);
      showTransientSkipNotice(
        next ? 'נעילת וייב פעילה — דילוגים נשארים במוד הנוכחי' : 'נעילת וייב בוטלה — דילוג חופשי',
        2600,
      );
      return next;
    });
  };

  // Persist user's music bar state & chosen megamix
  useEffect(() => {
    try {
      const payload: PersistedMegamixState = {
        url: activeMedia.sourceUrl,
        titleHe: activeMedia.titleHe,
        subtitleHe: activeMedia.subtitleHe,
        contextLabelHe: activeContextLabel,
        autoplayEnabled: hasUserActivated,
        mode: mode === 'expanded' ? 'hidden_playing' : mode,
      };
      window.localStorage.setItem(MEGAMIX_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [activeMedia, activeContextLabel, hasUserActivated, mode]);

  const userPausedRef = useRef<boolean>(false);

  // Send postMessage command to YouTube iframe
  const postYtCommand = (func: string, args: unknown[] = []) => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*',
      );
    } catch {
      // ignore cross-origin restrictions
    }
  };

  // Sync YouTube IFrame API onStateChange (1 = playing, 2 = paused, 0 = ended)
  const handleYtPlayerStateChange = (ytState: number) => {
    if (ytState === 2 || ytState === 0) {
      // User clicked Pause inside video overlay OR video ended -> STOP playback, never auto-resume
      userPausedRef.current = true;
      setHasUserActivated(false);
      setYtPlayTrigger(false);
      claimMediaFocus('', 'none');
    } else if (ytState === 1) {
      userPausedRef.current = false;
      consecutiveFailuresRef.current = 0;
      setVideoCollapsedToRadio(false);
      if (radioIsPlaying) pauseRadio();
      setHasUserActivated(true);
      setYtPlayTrigger(true);
      claimMediaFocus(DOCK_FOCUS_ID, 'youtube');
      recordWorkingMix({
        kind: 'zero_api',
        id: activeMedia.id,
        titleHe: activeMedia.titleHe,
        subtitleHe: activeContextLabel,
        url: activeMedia.sourceUrl,
        category: activeCategory === 'favorites' ? 'party_megamix' : activeCategory,
      });
    }
  };

  // Sync radio <audio> play -> pause YouTube so only one stream plays at a time
  useEffect(() => {
    if (radioIsPlaying && hasUserActivated && activeMedia.provider === 'youtube') {
      postYtCommand('pauseVideo');
      setHasUserActivated(false);
      setYtPlayTrigger(false);
    }
  }, [radioIsPlaying, hasUserActivated, activeMedia.provider]);

  useEffect(() => {
    onModeChange?.(mode);
  }, [mode, onModeChange]);

  const effectiveIsPlaying = (hasUserActivated && mode !== 'closed') || radioIsPlaying;

  useEffect(() => {
    onPlaybackStatusChange?.({
      isPlaying: effectiveIsPlaying,
      isHidden: mode === 'hidden_playing',
      mode,
      titleHe: radioIsPlaying
        ? radioTrack.titleHe
        : activeExternalItem
          ? `${activeExternalItem.titleHe} · ${activeExternalItem.sourceLabelHe}`
          : activeMedia.titleHe,
      provider: activeMedia.provider,
    });
  }, [
    effectiveIsPlaying,
    mode,
    radioIsPlaying,
    radioTrack.titleHe,
    activeExternalItem,
    activeMedia.titleHe,
    activeMedia.provider,
    onPlaybackStatusChange,
  ]);

  // Sync external Single-Active-Floating-Window state (panelOpen)
  useEffect(() => {
    if (typeof panelOpen !== 'boolean') return;
    if (panelOpen) {
      setMode('expanded');
    } else {
      setMode((prev) => {
        if (prev !== 'expanded') return prev;
        // Never auto-resume if user paused; keep running in background only if currently playing
        return hasUserActivated || radioIsPlaying ? 'hidden_playing' : 'closed';
      });
    }
  }, [panelOpen, hasUserActivated, radioIsPlaying]);

  // Header/Bottom music icon toggle: opens/closes the floating sheet above the bar without auto-resuming paused audio
  useEffect(() => {
    if (openSignalNonce <= 0) return;
    if (mode === 'expanded') {
      setMode(hasUserActivated || radioIsPlaying ? 'hidden_playing' : 'closed');
      onRequestPanelOpen?.(false);
    } else {
      setMode('expanded');
      onRequestPanelOpen?.(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSignalNonce]);

  // Bottom-bar unified Play/Pause button trigger
  useEffect(() => {
    if (togglePlaySignalNonce <= 0) return;
    if (effectiveIsPlaying) {
      userPausedRef.current = true;
      postYtCommand('pauseVideo');
      pauseRadio();
      setHasUserActivated(false);
      setYtPlayTrigger(false);
      claimMediaFocus('', 'none');
    } else {
      userPausedRef.current = false;
      claimMediaFocus(DOCK_FOCUS_ID, activeMedia.provider);
      setHasUserActivated(true);
      setYtPlayTrigger(activeMedia.provider === 'youtube');
      if (mode === 'closed') {
        setMode('hidden_playing');
      } else {
        postYtCommand('playVideo');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [togglePlaySignalNonce]);

  // External stop signal
  useEffect(() => {
    if (stopSignalNonce <= 0) return;
    userPausedRef.current = true;
    postYtCommand('pauseVideo');
    postYtCommand('stopVideo');
    pauseRadio();
    setHasUserActivated(false);
    setYtPlayTrigger(false);
    claimMediaFocus('', 'none');
    setMode('closed');
    onRequestPanelOpen?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopSignalNonce]);

  // Respond to external track/video URL requests
  useEffect(() => {
    if (!externalRequest?.url) return;
    const parsed = parseZeroApiMediaUrl(externalRequest.url, externalRequest.title);
    if (!parsed) return;
    userPausedRef.current = false;
    claimMediaFocus(DOCK_FOCUS_ID, parsed.provider);
    setActiveExternalItem(null);
    setVideoCollapsedToRadio(false);
    setActiveMedia(parsed);
    setActiveContextLabel(contextBundle.contextLabelHe);
    setHasUserActivated(true);
    setYtPlayTrigger(parsed.provider === 'youtube');
    setMode('expanded');
    onRequestPanelOpen?.(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalRequest?.nonce]);

  // Listen for "Play in Dock" events from inline posts, stories, Nightlife DJ cards & chat
  useEffect(() => {
    return subscribeDockPlayback(({ ref, contextLabelHe }) => {
      userPausedRef.current = false;
      consecutiveFailuresRef.current = 0;
      setActiveExternalItem(null);
      setVideoCollapsedToRadio(false);
      claimMediaFocus(DOCK_FOCUS_ID, ref.provider);
      setActiveMedia(ref);
      setActiveContextLabel(contextLabelHe || contextBundle.contextLabelHe);
      setHasUserActivated(true);
      setYtPlayTrigger(ref.provider === 'youtube');
      setMode('hidden_playing');
    });
  }, [contextBundle.contextLabelHe]);

  // Listen for external radio/megamix lineup requests (e.g., 107.5 FM card in NightlifeSubsite)
  useEffect(() => {
    return subscribeExternalLineupPlayback((item) => {
      userPausedRef.current = false;
      consecutiveFailuresRef.current = 0;
      if (item.source === 'external_radio' && item.fallbackRadioId) {
        setActiveExternalItem(item);
        setVideoCollapsedToRadio(true);
        setHasUserActivated(false);
        setYtPlayTrigger(false);
        selectRadioTrack(item.fallbackRadioId, true);
        setMode('expanded');
        onRequestPanelOpen?.(true);
        recordWorkingMix({
          kind: 'radio',
          id: item.id,
          titleHe: item.titleHe,
          subtitleHe: item.sourceLabelHe,
          radioId: item.fallbackRadioId,
          category: item.category,
        });
        return;
      }
      if (radioIsPlaying) pauseRadio();
      setVideoCollapsedToRadio(false);
      setActiveExternalItem(item);
      setActiveContextLabel(`${item.sourceLabelHe} · ${item.djOrScheduleHe}`);
      setHasUserActivated(Boolean(item.embedUrl));
      setYtPlayTrigger(false);
      setMode('expanded');
      onRequestPanelOpen?.(true);
      recordWorkingMix({
        kind: 'external_lineup',
        id: item.id,
        titleHe: item.titleHe,
        subtitleHe: item.sourceLabelHe,
        url: item.externalUrl,
        category: item.category,
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pauseRadio, radioIsPlaying, selectRadioTrack, recordWorkingMix]);

  // Single audio-focus guard: if user plays an inline embed in the feed, pause dock playback cleanly
  useEffect(() => {
    return subscribeMediaFocus((detail) => {
      if (detail.ownerId !== DOCK_FOCUS_ID && detail.provider !== 'none') {
        setHasUserActivated(false);
        setYtPlayTrigger(false);
        setMode((prev) => (prev === 'closed' ? 'closed' : 'minimized'));
      }
    });
  }, []);

  const activateMedia = (
    ref: ZeroApiMediaRef,
    labelHe: string,
    targetMode: MediaDockMode = 'minimized',
  ) => {
    setActiveExternalItem(null);
    setVideoCollapsedToRadio(false);
    claimMediaFocus(DOCK_FOCUS_ID, ref.provider);
    setActiveMedia(ref);
    setActiveContextLabel(labelHe);
    setHasUserActivated(true);
    setYtPlayTrigger(ref.provider === 'youtube');
    setIsMuted(false);
    setMode(targetMode);
  };

  const handleActivateExternalItem = (item: MegamixLineupItem) => {
    userPausedRef.current = false;
    consecutiveFailuresRef.current = 0;
    if (item.source === 'external_radio' && item.fallbackRadioId) {
      setActiveExternalItem(item);
      setVideoCollapsedToRadio(true);
      setHasUserActivated(false);
      setYtPlayTrigger(false);
      postYtCommand('pauseVideo');
      selectRadioTrack(item.fallbackRadioId, true);
      setMode('expanded');
      recordWorkingMix({
        kind: 'radio',
        id: item.id,
        titleHe: item.titleHe,
        subtitleHe: item.sourceLabelHe,
        radioId: item.fallbackRadioId,
        category: item.category,
      });
      return;
    }
    if (radioIsPlaying) pauseRadio();
    setVideoCollapsedToRadio(false);
    setActiveExternalItem(item);
    setActiveContextLabel(`${item.sourceLabelHe} · ${item.djOrScheduleHe}`);
    setHasUserActivated(Boolean(item.embedUrl));
    setYtPlayTrigger(false);
    setMode('expanded');
    recordWorkingMix({
      kind: 'external_lineup',
      id: item.id,
      titleHe: item.titleHe,
      subtitleHe: item.sourceLabelHe,
      url: item.externalUrl,
      category: item.category,
    });
  };

  const handlePlayStation = (
    url: string,
    titleHe: string,
    subtitleHe: string,
    vibeHe: string,
    keepCurrentVisibility = false,
  ) => {
    const parsed = parseZeroApiMediaUrl(url, titleHe, subtitleHe);
    if (!parsed) return;
    consecutiveFailuresRef.current = 0;
    const nextMode: MediaDockMode = keepCurrentVisibility
      ? mode === 'closed'
        ? 'minimized'
        : mode
      : 'expanded';
    activateMedia(parsed, vibeHe, nextMode);
  };

  const pickNextStationInPool = (preferYouTubeOnly = false) => {
    const lockedCat =
      vibeLocked && activeCategory !== 'favorites' ? activeCategory : null;
    let pool = CURATED_PLAYER_STATIONS.filter((st) => st.url !== activeMedia.sourceUrl);
    if (lockedCat) {
      const sameVibe = pool.filter((st) => st.category === lockedCat);
      if (sameVibe.length > 0) pool = sameVibe;
    }
    if (preferYouTubeOnly) {
      const ytOnly = pool.filter((st) => st.url.includes('youtube.com'));
      if (ytOnly.length > 0) pool = ytOnly;
    }
    return pool[Math.floor(Math.random() * pool.length)] || DEFAULT_MEGAMIX_STATION;
  };

  const handleShuffleMegamix = (keepCurrentVisibility = true) => {
    consecutiveFailuresRef.current = 0;
    const chosen = pickNextStationInPool(false);
    handlePlayStation(
      chosen.url,
      chosen.titleHe,
      chosen.subtitleHe,
      chosen.vibeHe,
      keepCurrentVisibility,
    );
  };

  // Fallback chain handler: 1-2 failures silently skip; 3rd collapses video & starts SomaFM live radio
  const handleMediaPlaybackFailure = (reason: 'error' | 'blocked' | 'timeout') => {
    const nextFailCount = consecutiveFailuresRef.current + 1;
    consecutiveFailuresRef.current = nextFailCount;

    if (nextFailCount >= 3) {
      const fallbackRadioId =
        activeCategory === 'chill_bg' || activeCategory === 'standup_podcasts'
          ? 'radio-groove-salad'
          : 'radio-beat-blender';
      postYtCommand('pauseVideo');
      setHasUserActivated(false);
      setYtPlayTrigger(false);
      setVideoCollapsedToRadio(true);
      setActiveExternalItem(
        EXTERNAL_MEGAMIX_LINEUP.find((it) => it.fallbackRadioId === fallbackRadioId) ||
          EXTERNAL_MEGAMIX_LINEUP[1],
      );
      selectRadioTrack(fallbackRadioId, true);
      showTransientSkipNotice(
        '3 רצועות לא זמינות ברצף — עברנו לרדיו חי יציב (SomaFM)',
        6500,
      );
      return;
    }

    const chosen = pickNextStationInPool(false);
    showTransientSkipNotice(
      reason === 'timeout'
        ? 'הרצועה מתעכבת — מדלג למיקס הבא...'
        : 'הרצועה לא זמינה — מדלג למיקס הבא...',
      3600,
    );
    const parsed = parseZeroApiMediaUrl(chosen.url, chosen.titleHe, chosen.subtitleHe);
    if (parsed) {
      setActiveExternalItem(null);
      setVideoCollapsedToRadio(false);
      claimMediaFocus(DOCK_FOCUS_ID, parsed.provider);
      setActiveMedia(parsed);
      setActiveContextLabel(chosen.vibeHe);
      setHasUserActivated(true);
      setYtPlayTrigger(parsed.provider === 'youtube');
    }
  };

  const handleRestorePreviousMix = () => {
    const target = previousWorkingMix || lastWorkingMix;
    if (!target) return;
    consecutiveFailuresRef.current = 0;
    if (target.kind === 'radio' && target.radioId) {
      setVideoCollapsedToRadio(true);
      setHasUserActivated(false);
      setYtPlayTrigger(false);
      selectRadioTrack(target.radioId, true);
      setMode('expanded');
      return;
    }
    if (target.kind === 'external_lineup' && target.url) {
      const ext = parseOfficialExternalEmbedUrl(target.url);
      if (ext) {
        handleActivateExternalItem(ext);
        return;
      }
    }
    if (target.url) {
      handlePlayStation(target.url, target.titleHe, target.subtitleHe, 'מיקס קודם', false);
    }
  };

  const handleTogglePlayPause = () => {
    if (effectiveIsPlaying) {
      userPausedRef.current = true;
      postYtCommand('pauseVideo');
      pauseRadio();
      setHasUserActivated(false);
      setYtPlayTrigger(false);
      claimMediaFocus('', 'none');
    } else {
      userPausedRef.current = false;
      claimMediaFocus(DOCK_FOCUS_ID, activeMedia.provider);
      setHasUserActivated(true);
      setYtPlayTrigger(activeMedia.provider === 'youtube');
      postYtCommand('playVideo');
      if (mode === 'closed') setMode('minimized');
    }
  };

  const isDeckRadioActive = videoCollapsedToRadio || activeExternalItem?.source === 'external_radio';
  const isDeckSpotifyActive = !isDeckRadioActive && !activeExternalItem && activeMedia.provider === 'spotify';
  const isDeckYoutubeActive = !isDeckRadioActive && !activeExternalItem && activeMedia.provider === 'youtube';
  const isDeckExternalShowActive = !isDeckRadioActive && Boolean(activeExternalItem);

  const activeDeckBadge = isDeckRadioActive
    ? 'Deck C · SomaFM'
    : isDeckExternalShowActive
      ? `Deck C · ${activeExternalItem?.sourceLabelHe || 'רדיו'}`
      : isDeckSpotifyActive
        ? 'Deck A · Spotify'
        : 'Deck B · YouTube';

  const spotifyFallbackStation = useMemo(
    () =>
      CURATED_PLAYER_STATIONS.find((st) => st.url.includes('open.spotify.com')) ||
      CURATED_PLAYER_STATIONS[0],
    [],
  );

  const handleFocusDeck = (deck: 'spotify' | 'youtube' | 'radio') => {
    consecutiveFailuresRef.current = 0;
    setOverflowMenuOpen(false);
    if (deck === 'radio') {
      postYtCommand('pauseVideo');
      setHasUserActivated(false);
      setYtPlayTrigger(false);
      setVideoCollapsedToRadio(true);
      setActiveExternalItem(
        EXTERNAL_MEGAMIX_LINEUP.find((it) => it.source === 'external_radio') || null,
      );
      selectRadioTrack(radioTrack.id || 'radio-beat-blender', true);
      setMode('expanded');
      return;
    }
    if (deck === 'spotify') {
      if (radioIsPlaying) pauseRadio();
      postYtCommand('pauseVideo');
      if (activeMedia.provider === 'spotify' && !activeExternalItem && !videoCollapsedToRadio) {
        setHasUserActivated(true);
        setMode('expanded');
        return;
      }
      handlePlayStation(
        spotifyFallbackStation.url,
        spotifyFallbackStation.titleHe,
        spotifyFallbackStation.subtitleHe,
        spotifyFallbackStation.vibeHe,
        false,
      );
      return;
    }
    // Deck B: YouTube / Megamix
    if (radioIsPlaying) pauseRadio();
    if (activeMedia.provider === 'youtube' && !activeExternalItem && !videoCollapsedToRadio) {
      setHasUserActivated(true);
      setYtPlayTrigger(true);
      setMode('expanded');
      return;
    }
    handlePlayStation(
      DEFAULT_MEGAMIX_STATION.url,
      DEFAULT_MEGAMIX_STATION.titleHe,
      DEFAULT_MEGAMIX_STATION.subtitleHe,
      DEFAULT_MEGAMIX_STATION.vibeHe,
      false,
    );
  };

  const handleToggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      if (activeMedia.provider === 'youtube') {
        postYtCommand(next ? 'mute' : 'unMute');
      }
      if (isDeckRadioActive && radioMuted !== next) {
        toggleRadioMute();
      }
      return next;
    });
  };

  const handleMasterVolumeChange = (nextVol: number) => {
    const clamped = Math.max(0, Math.min(1, nextVol));
    setMasterVolume(clamped);
    setRadioVolume(clamped);
    if (clamped === 0) {
      setIsMuted(true);
      postYtCommand('mute');
    } else {
      if (isMuted) {
        setIsMuted(false);
        postYtCommand('unMute');
      }
      postYtCommand('setVolume', [Math.round(clamped * 100)]);
    }
  };

  // ONLY Minimize ("מזער") keeps playback running in the background (never auto-resumes if paused!)
  const handleMinimizeKeepPlaying = () => {
    onRequestPanelOpen?.(false);
    if (effectiveIsPlaying) {
      setMode('hidden_playing');
    } else {
      setMode('closed');
    }
  };

  // Close ("X") or Stop forces BOTH YouTube & <audio> playback to STOP and never auto-resumes
  const handleStopAndClose = () => {
    userPausedRef.current = true;
    postYtCommand('pauseVideo');
    postYtCommand('stopVideo');
    pauseRadio();
    setHasUserActivated(false);
    setYtPlayTrigger(false);
    claimMediaFocus('', 'none');
    setMode('closed');
    onRequestPanelOpen?.(false);
  };

  const isCurrentFavorite = favorites.some((f) => f.url === activeMedia.sourceUrl);

  const handleToggleFavorite = () => {
    let next: SavedFavoriteStation[];
    if (isCurrentFavorite) {
      next = favorites.filter((f) => f.url !== activeMedia.sourceUrl);
    } else {
      next = [
        {
          id: activeMedia.id,
          titleHe: activeMedia.titleHe,
          url: activeMedia.sourceUrl,
          provider: activeMedia.provider,
        },
        ...favorites,
      ].slice(0, 24);
    }
    setFavorites(next);
    saveFavoriteStations(next);
  };

  const handlePasteSubmit = () => {
    const external = parseOfficialExternalEmbedUrl(pasteUrl);
    if (external) {
      setPasteError('');
      setPasteUrl('');
      setPasteBarOpen(false);
      handleActivateExternalItem(external);
      return;
    }
    const parsed = parseZeroApiMediaUrl(pasteUrl);
    if (!parsed) {
      setPasteError('הדבק קישור תקין של Spotify, YouTube, SoundCloud, Mixcloud או 107.5 FM');
      return;
    }
    setPasteError('');
    setPasteUrl('');
    setPasteBarOpen(false);
    activateMedia(parsed, 'קישור מותאם אישית', 'expanded');
  };

  const hasNewContextCueAvailable =
    hasUserActivated && activeMedia.id !== contextBundle.primary.id;

  // Build privacy-enhanced YouTube embed URL with enablejsapi=1 & autoplay=1 for minimized Megamix playback
  const iframeSrc = useMemo(() => {
    if (activeMedia.provider !== 'youtube') return activeMedia.embedUrl;
    const sep = activeMedia.embedUrl.includes('?') ? '&' : '?';
    const autoParam = ytPlayTrigger ? 'autoplay=1&' : '';
    return `${activeMedia.embedUrl}${sep}${autoParam}enablejsapi=1&playsinline=1`;
  }, [activeMedia.embedUrl, activeMedia.provider, ytPlayTrigger]);

  const isAudioMounted = hasUserActivated && mode !== 'closed';
  const isExpanded = mode === 'expanded';
  const expandedBottomClass = chromeHidden ? 'bottom-3' : 'bottom-[80px] md:bottom-[44px]';

  const visibleStations = useMemo(() => {
    if (activeCategory === 'favorites') return [];
    return CURATED_PLAYER_STATIONS.filter((s) => s.category === activeCategory);
  }, [activeCategory]);

  return (
    <>
      {/* Subtle tap-outside backdrop when expanded */}
      {isExpanded && (
        <div
          aria-hidden="true"
          onClick={handleMinimizeKeepPlaying}
          className="fixed inset-0 z-30 bg-slate-950/25 backdrop-blur-[1px]"
        />
      )}

      {/*
        PERSISTENT AUDIO ENGINE & EXPANDED SHEET:
        Stays mounted across expanded / minimized / hidden_playing so Megamix audio never drops!
      */}
      {(isExpanded || isAudioMounted) && (
        <section
          aria-label="נגן מוזיקה, מגה-מיקס, וידאו וסטנדאפ"
          aria-hidden={!isExpanded}
          className={
            isExpanded
              ? `fixed ${expandedBottomClass} inset-x-2.5 sm:inset-x-auto sm:left-4 z-40 sm:w-[460px] md:w-[490px] max-h-[78dvh] flex flex-col rounded-2xl bg-white/98 dark:bg-[#091814]/98 backdrop-blur-xl border border-[#d6ddd3] dark:border-[#1f3b31] shadow-2xl overflow-hidden transition-opacity duration-150`
              : 'fixed -left-[9999px] -top-[9999px] w-[360px] h-[200px] opacity-0 pointer-events-none overflow-hidden'
          }
        >
          {/* SINGLE MASTER TRANSPORT BAR (zero duplicate transports) */}
          {isExpanded && (
            <div className="px-3.5 py-2.5 border-b border-[#e2e5dc] dark:border-[#1c352c] flex flex-col gap-2 shrink-0 bg-white dark:bg-[#091814]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl theme-accent-btn flex items-center justify-center shrink-0">
                    {isDeckRadioActive || isDeckExternalShowActive ? (
                      <Radio className="w-4 h-4" />
                    ) : isDeckYoutubeActive ? (
                      <Youtube className="w-4 h-4" />
                    ) : (
                      <Music2 className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/12 text-[#0f5e43] dark:text-emerald-300 text-[10px] font-extrabold whitespace-nowrap shrink-0">
                        {activeDeckBadge}
                      </span>
                      <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {videoCollapsedToRadio
                          ? radioTrack.titleHe
                          : activeExternalItem
                            ? activeExternalItem.titleHe
                            : activeMedia.titleHe}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {/* Single Master Play / Pause */}
                  <button
                    type="button"
                    onClick={handleTogglePlayPause}
                    title={effectiveIsPlaying ? 'השהה ניגון' : 'הפעל ניגון'}
                    aria-label={effectiveIsPlaying ? 'השהה ניגון' : 'הפעל ניגון'}
                    className={`min-h-[34px] min-w-[34px] rounded-xl flex items-center justify-center transition-colors ${
                      effectiveIsPlaying
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-[#0f5e43] dark:text-emerald-300 hover:bg-emerald-100'
                        : 'bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {effectiveIsPlaying ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current" />
                    )}
                  </button>

                  {/* Master Mute */}
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    title={isMuted ? 'בטל השתקה' : 'השתק'}
                    aria-label={isMuted ? 'בטל השתקה' : 'השתק'}
                    className={`min-h-[34px] min-w-[34px] rounded-xl flex items-center justify-center transition-colors ${
                      isMuted
                        ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                        : 'bg-slate-100 dark:bg-[#132922] text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {isMuted ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {/* Mixer Decks Toggle */}
                  <button
                    type="button"
                    onClick={() => setShowMixerDecks((v) => !v)}
                    aria-expanded={showMixerDecks}
                    className={`min-h-[34px] px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                      showMixerDecks
                        ? 'bg-[#0f5e43] text-white'
                        : 'bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                    }`}
                  >
                    <Disc3 className="w-3.5 h-3.5" />
                    <span>מיקסר</span>
                  </button>

                  {/* Minimize to slim bottom bar */}
                  <button
                    type="button"
                    onClick={handleMinimizeKeepPlaying}
                    title="מזער והמשך להאזין ברקע"
                    aria-label="מזער נגן"
                    className="min-h-[34px] min-w-[34px] rounded-xl bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200 hover:bg-slate-200 flex items-center justify-center transition-colors"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>

                  {/* Close (X) stops playback completely */}
                  <button
                    type="button"
                    onClick={handleStopAndClose}
                    title="עצור ניגון וסגור נגן"
                    aria-label="עצור ניגון וסגור"
                    className="min-h-[34px] min-w-[34px] rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Compact Master Volume Rail */}
              <div className="flex items-center gap-2 text-[10.5px] text-slate-500 dark:text-slate-400">
                <span className="shrink-0 font-medium">עוצמה</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : masterVolume}
                  onChange={(e) => handleMasterVolumeChange(Number(e.target.value))}
                  aria-label="עוצמת שמע ראשית"
                  className="flex-1 h-1 accent-[#0f5e43] cursor-pointer"
                />
                <span className="font-mono tabular-nums w-8 text-left shrink-0">
                  {Math.round((isMuted ? 0 : masterVolume) * 100)}%
                </span>
              </div>

              {/* Collapsible DJ Source Mixer Deck Lanes (single active focus — zero overlapping audio) */}
              {showMixerDecks && (
                <div className="pt-1.5 border-t border-[#ebf0ea] dark:border-[#183027] space-y-1.5">
                  {[
                    {
                      id: 'spotify' as const,
                      label: 'Deck A · Spotify',
                      title:
                        isDeckSpotifyActive
                          ? activeMedia.titleHe
                          : spotifyFallbackStation.titleHe,
                      active: isDeckSpotifyActive,
                      icon: Music2,
                    },
                    {
                      id: 'youtube' as const,
                      label: 'Deck B · YouTube / מגה-מיקס',
                      title:
                        isDeckYoutubeActive
                          ? activeMedia.titleHe
                          : DEFAULT_MEGAMIX_STATION.titleHe,
                      active: isDeckYoutubeActive,
                      icon: Youtube,
                    },
                    {
                      id: 'radio' as const,
                      label: 'Deck C · רדיו / SomaFM + 107.5 FM',
                      title: isDeckExternalShowActive
                        ? `${activeExternalItem?.titleHe || '107.5 FM'}`
                        : radioTrack.titleHe,
                      active: isDeckRadioActive || isDeckExternalShowActive,
                      icon: Radio,
                    },
                  ].map((lane) => {
                    const LaneIcon = lane.icon;
                    return (
                      <div
                        key={lane.id}
                        className={`px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                          lane.active
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-[#0f5e43]/40 dark:border-emerald-700/60'
                            : 'bg-[#f8faf7] dark:bg-[#0d1e19] border-[#e2e5dc] dark:border-[#1c352c]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <LaneIcon
                            className={`w-3.5 h-3.5 shrink-0 ${
                              lane.active
                                ? 'text-[#0f5e43] dark:text-emerald-300'
                                : 'text-slate-400'
                            }`}
                          />
                          <div className="min-w-0">
                            <div className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400">
                              {lane.label}
                            </div>
                            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {lane.title}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleFocusDeck(lane.id)}
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                            lane.active
                              ? 'bg-[#0f5e43] text-white'
                              : 'bg-white dark:bg-[#132922] border border-[#dce4dc] dark:border-[#214135] text-slate-700 dark:text-slate-200 hover:border-[#0f5e43]'
                          }`}
                        >
                          {lane.active ? 'פעיל' : 'החלף'}
                        </button>
                      </div>
                    );
                  })}
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 px-1">
                    מצב מיקוד יחיד — החלפת דק משתיקה את המקור הקודם למניעת חפיפת שמע.
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Subtle one-line fallback / skip status toast */}
          {isExpanded && skipNotice && (
            <div
              role="status"
              aria-live="polite"
              className="px-3.5 py-1.5 bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200/80 dark:border-amber-800/60 text-[11px] font-semibold text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2 shrink-0"
            >
              <span className="truncate">{skipNotice}</span>
              <button
                type="button"
                onClick={() => setSkipNotice(null)}
                aria-label="סגור הודעה"
                className="text-amber-700 dark:text-amber-300 hover:opacity-75 shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* STABLE PERSISTENT EMBED SLOT — Supports YouTube, Spotify, Official Mixcloud/SoundCloud, 107.5 FM Show Card, & SomaFM Radio Collapse */}
          <div className="bg-slate-950 shrink-0">
            {videoCollapsedToRadio ? (
              <div className="px-3.5 py-3 bg-gradient-to-l from-[#0b2a1f] via-[#0d1e19] to-[#091814] text-white flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/35 flex items-center justify-center shrink-0">
                    <Radio className="w-4 h-4 text-emerald-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {radioTrack.titleHe}
                    </div>
                    <div className="text-[11px] text-emerald-200/85 truncate">
                      רדיו חי יציב · SomaFM ({radioTrack.genreHe})
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    consecutiveFailuresRef.current = 0;
                    setVideoCollapsedToRadio(false);
                    setActiveExternalItem(null);
                    pauseRadio();
                    handleShuffleMegamix(false);
                  }}
                  className="min-h-[32px] px-2.5 rounded-lg bg-white/12 hover:bg-white/20 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>נסה וידאו שוב</span>
                </button>
              </div>
            ) : activeExternalItem ? (
              activeExternalItem.embedUrl ? (
                <iframe
                  key={activeExternalItem.id}
                  src={activeExternalItem.embedUrl}
                  title={activeExternalItem.titleHe}
                  width="100%"
                  height={activeExternalItem.source === 'soundcloud' ? 140 : 120}
                  allow="autoplay"
                  className="block w-full border-0"
                />
              ) : (
                <div className="px-4 py-4 bg-gradient-to-l from-[#10253a] via-[#0c1e24] to-[#0a1915] text-white space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/35 text-[10px] font-bold text-amber-200">
                        <Radio className="w-3 h-3" />
                        <span>{activeExternalItem.sourceLabelHe}</span>
                      </span>
                      <div className="text-sm font-extrabold text-white leading-snug">
                        {activeExternalItem.titleHe}
                      </div>
                      <div className="text-[11px] text-slate-300 leading-snug">
                        {activeExternalItem.djOrScheduleHe}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <a
                      href={activeExternalItem.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[34px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#071a13] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>פתח שידור ב-{activeExternalItem.sourceLabelHe}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setVideoCollapsedToRadio(true);
                        selectRadioTrack(activeExternalItem.fallbackRadioId || 'radio-beat-blender', true);
                      }}
                      className="min-h-[34px] px-3 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Radio className="w-3.5 h-3.5 text-emerald-300" />
                      <span>רדיו חי ברקע (SomaFM)</span>
                    </button>
                  </div>
                </div>
              )
            ) : activeMedia.provider === 'youtube' ? (
              <div className="aspect-video w-full bg-black">
                {activeMedia.id.startsWith('yt_') && activeMedia.id.length === 14 ? (
                  <ResilientYouTubeEmbed
                    iframeRef={iframeRef}
                    videoId={activeMedia.id.slice(3)}
                    category={activeSubsite === 'news' ? 'news' : activeSubsite === 'meme' ? 'comedy' : activeSubsite === 'sector51' ? 'tech' : 'music'}
                    title={activeMedia.titleHe}
                    autoplay={ytPlayTrigger}
                    muted={isMuted}
                    enableJsApi
                    onPlayerStateChange={handleYtPlayerStateChange}
                    onPlaybackError={handleMediaPlaybackFailure}
                    className="w-full h-full"
                    iframeClassName="w-full h-full border-0"
                  />
                ) : (
                  <iframe
                    ref={iframeRef}
                    key={activeMedia.id}
                    src={iframeSrc}
                    title={activeMedia.titleHe}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    onError={() => handleMediaPlaybackFailure('error')}
                    className="w-full h-full border-0"
                  />
                )}
              </div>
            ) : (
              <iframe
                key={iframeSrc}
                src={iframeSrc}
                title={activeMedia.titleHe}
                width="100%"
                height={spotifyTall && isExpanded ? 320 : 152}
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                className="block w-full border-0"
              />
            )}
          </div>

          {/* Enriched Controls & Curated Self-Fulfilling Station Browser (only when expanded) */}
          {isExpanded && (
            <div className="flex-1 min-h-0 flex flex-col bg-[#fbfaf6] dark:bg-[#071310]">
              {/* Scannable Queue Toolbar — secondary actions tucked in overflow menu */}
              <div className="px-3 py-2 border-y border-[#e2e5dc] dark:border-[#1c352c] flex items-center justify-between gap-1.5 text-xs shrink-0 relative">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleShuffleMegamix(false)}
                    className="min-h-[32px] px-2.5 rounded-xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-200 hover:border-[#0f5e43] inline-flex items-center gap-1.5 font-medium whitespace-nowrap transition-colors"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>מיקס אקראי</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleFavorite}
                    aria-label={isCurrentFavorite ? 'הסר מהשמורים' : 'שמור למועדפים'}
                    title={isCurrentFavorite ? 'הסר מהשמורים' : 'שמור תחנה למועדפים'}
                    className={`min-h-[32px] min-w-[32px] rounded-xl border flex items-center justify-center transition-colors ${
                      isCurrentFavorite
                        ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400'
                        : 'bg-white dark:bg-[#0d1e19] border-[#e2e5dc] dark:border-[#1c352c] text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${isCurrentFavorite ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {activeMedia.provider === 'spotify' && (
                    <button
                      type="button"
                      onClick={() => setSpotifyTall((v) => !v)}
                      title={spotifyTall ? 'נגן קומפקטי' : 'הצג רשימת שירים ב-Spotify'}
                      aria-label={spotifyTall ? 'נגן קומפקטי' : 'הרחב Spotify'}
                      className="min-h-[32px] min-w-[32px] rounded-xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors"
                    >
                      {spotifyTall ? (
                        <Minimize2 className="w-3.5 h-3.5" />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}

                  {/* Overflow menu for secondary actions ("הסתר תחנות", history, vibe-lock, paste link, topic) */}
                  <button
                    type="button"
                    onClick={() => setOverflowMenuOpen((v) => !v)}
                    aria-expanded={overflowMenuOpen}
                    aria-label="פעולות נוספות"
                    className={`min-h-[32px] px-2.5 rounded-xl border inline-flex items-center gap-1 font-medium whitespace-nowrap transition-colors ${
                      overflowMenuOpen
                        ? 'bg-[#0f5e43] text-white border-transparent'
                        : 'bg-white dark:bg-[#0d1e19] border-[#e2e5dc] dark:border-[#1c352c] text-slate-600 dark:text-slate-300 hover:border-[#0f5e43]'
                    }`}
                  >
                    <MoreHorizontal className="w-3.5 h-3.5" />
                    <span>עוד</span>
                  </button>
                </div>

                {overflowMenuOpen && (
                  <div
                    role="menu"
                    className="absolute left-3 top-[calc(100%+4px)] z-50 w-56 rounded-xl bg-white dark:bg-[#0c1d18] border border-[#d6ddd3] dark:border-[#1f3b31] shadow-xl p-1.5 space-y-0.5 text-xs"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        handleToggleVibeLock();
                        setOverflowMenuOpen(false);
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-right hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center justify-between gap-2 text-slate-700 dark:text-slate-200"
                    >
                      <span className="inline-flex items-center gap-2">
                        {vibeLocked ? <Lock className="w-3.5 h-3.5 text-[#0f5e43]" /> : <Unlock className="w-3.5 h-3.5" />}
                        <span>נעילת וייב</span>
                      </span>
                      <span className="text-[10px] font-bold text-[#0f5e43] dark:text-emerald-300">
                        {vibeLocked ? 'פעיל' : 'כבוי'}
                      </span>
                    </button>

                    {(previousWorkingMix || lastWorkingMix) && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          handleRestorePreviousMix();
                          setOverflowMenuOpen(false);
                        }}
                        className="w-full px-2.5 py-2 rounded-lg text-right hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center gap-2 text-slate-700 dark:text-slate-200"
                      >
                        <History className="w-3.5 h-3.5 shrink-0 text-[#0f5e43]" />
                        <span className="truncate">
                          קודם: {(previousWorkingMix || lastWorkingMix)?.titleHe}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setPasteBarOpen((v) => !v);
                        setOverflowMenuOpen(false);
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-right hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center gap-2 text-slate-700 dark:text-slate-200"
                    >
                      <Link2 className="w-3.5 h-3.5 shrink-0" />
                      <span>הדבק קישור מותאם</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        requestTopicFromMedia(activeMedia);
                        setOverflowMenuOpen(false);
                        setMode('minimized');
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-right hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center gap-2 text-slate-700 dark:text-slate-200"
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
                      <span>פתח דיון מהרצועה</span>
                    </button>

                    {canManageContextMedia && onOpenContextMediaEditor && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onOpenContextMediaEditor();
                          setOverflowMenuOpen(false);
                        }}
                        className="w-full px-2.5 py-2 rounded-lg text-right hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center gap-2 text-slate-700 dark:text-slate-200"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                        <span>הגדרת הקשר ברירת מחדל</span>
                      </button>
                    )}

                    <div className="my-1 border-t border-[#ebf0ea] dark:border-[#183027]" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowStationsDrawer((v) => !v);
                        setOverflowMenuOpen(false);
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-right hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-200 font-semibold"
                    >
                      {showStationsDrawer ? 'הסתר תחנות' : 'הצג תחנות'}
                    </button>
                  </div>
                )}
              </div>

              {/* Optional Paste Custom Link Bar */}
              {pasteBarOpen && (
                <div className="px-3 py-2 border-b border-[#e2e5dc] dark:border-[#1c352c] space-y-1 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="url"
                      dir="ltr"
                      value={pasteUrl}
                      onChange={(e) => {
                        setPasteUrl(e.target.value);
                        if (pasteError) setPasteError('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handlePasteSubmit();
                        }
                      }}
                      placeholder="Spotify, YouTube, SoundCloud, Mixcloud או 107.5 FM..."
                      className="flex-1 h-8 px-2.5 rounded-lg bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-xs font-mono text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={handlePasteSubmit}
                      className="h-8 px-3 rounded-lg theme-accent-btn text-xs font-semibold whitespace-nowrap"
                    >
                      נגן
                    </button>
                  </div>
                  {pasteError && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400">{pasteError}</p>
                  )}
                </div>
              )}

              {/* Curated Party / Megamix / Standup / Podcast Picker */}
              {showStationsDrawer && (
                <div className="flex-1 min-h-0 flex flex-col">
                  <div className="px-2.5 pt-2 pb-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
                    {PLAYER_STATION_CATEGORIES.map((cat) => {
                      const active = activeCategory === cat.id;
                      const countSuffix =
                        cat.id === 'favorites' && favorites.length > 0
                          ? ` (${favorites.length})`
                          : '';
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setActiveCategory(cat.id)}
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                            active
                              ? 'theme-accent-btn font-bold'
                              : 'bg-white dark:bg-[#0d1e19] text-slate-600 dark:text-slate-300 border border-[#e2e5dc] dark:border-[#1c352c] hover:border-[#0f5e43]'
                          }`}
                        >
                          {cat.labelHe}
                          {countSuffix}
                        </button>
                      );
                    })}
                  </div>

                  <div className="px-2.5 pb-2.5 space-y-1 overflow-y-auto max-h-[188px]">
                    {/* External Radio & Megamix Lineup Selector (starts with 107.5 FM episode) */}
                    {activeCategory === 'party_megamix' && (
                      <div className="space-y-1 pb-1.5 mb-1 border-b border-[#e2e5dc] dark:border-[#1c352c]">
                        <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 px-1">
                          ליינאפ רדיו ומגה-מיקס (מקורות חיצוניים רשמיים)
                        </div>
                        {EXTERNAL_MEGAMIX_LINEUP.map((item) => {
                          const isCurrent = activeExternalItem?.id === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleActivateExternalItem(item)}
                              className={`w-full px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-right transition-colors ${
                                isCurrent
                                  ? 'bg-[#10253a] dark:bg-amber-950/50 border-amber-400/50 text-white'
                                  : 'bg-white dark:bg-[#0d1e19] border-[#e2e5dc] dark:border-[#1c352c] text-slate-900 dark:text-slate-100 hover:border-amber-400/60'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-semibold truncate">{item.titleHe}</div>
                                <div className="text-[10px] opacity-75 truncate">
                                  {item.sourceLabelHe} · {item.djOrScheduleHe}
                                </div>
                              </div>
                              {item.source === 'external_radio' ? (
                                <Radio className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                              ) : (
                                <ExternalLink className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {hasNewContextCueAvailable && (
                      <button
                        type="button"
                        onClick={() =>
                          activateMedia(contextBundle.primary, contextBundle.contextLabelHe, 'expanded')
                        }
                        className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] hover:border-[#0f5e43] flex items-center justify-between gap-2 text-right transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            פסקול המדור: {contextBundle.primary.titleHe}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {contextBundle.contextLabelHe}
                          </div>
                        </div>
                        <Play className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
                      </button>
                    )}

                    {activeCategory === 'favorites' ? (
                      favorites.length === 0 ? (
                        <div className="py-5 text-center text-xs text-slate-500 dark:text-slate-400">
                          לחץ על הלב כדי לשמור תחנות, מיקסים או קישורים שהדבקת.
                        </div>
                      ) : (
                        favorites.map((fav) => {
                          const isCurrent = activeMedia.sourceUrl === fav.url;
                          return (
                            <button
                              key={fav.id}
                              type="button"
                              onClick={() =>
                                handlePlayStation(fav.url, fav.titleHe, 'תחנה שמורה', 'המועדפים שלי')
                              }
                              className={`w-full px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-right transition-colors ${
                                isCurrent
                                  ? 'theme-accent-btn border-transparent'
                                  : 'bg-white dark:bg-[#0d1e19] border-[#e2e5dc] dark:border-[#1c352c] text-slate-900 dark:text-slate-100 hover:border-[#0f5e43]'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-medium truncate">{fav.titleHe}</div>
                                <div className="text-[10px] opacity-75 truncate">
                                  {fav.provider === 'youtube' ? 'YouTube' : 'Spotify'}
                                </div>
                              </div>
                              <Play className="w-3.5 h-3.5 shrink-0 opacity-80" />
                            </button>
                          );
                        })
                      )
                    ) : (
                      visibleStations.map((st) => {
                        const isCurrent = activeMedia.sourceUrl === st.url;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() =>
                              handlePlayStation(st.url, st.titleHe, st.subtitleHe, st.vibeHe)
                            }
                            className={`w-full px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-right transition-colors ${
                              isCurrent
                                ? 'theme-accent-btn border-transparent'
                                : 'bg-white dark:bg-[#0d1e19] border-[#e2e5dc] dark:border-[#1c352c] text-slate-900 dark:text-slate-100 hover:border-[#0f5e43]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">{st.titleHe}</div>
                              <div className="text-[10px] opacity-75 truncate">
                                {st.subtitleHe} · {st.vibeHe}
                              </div>
                            </div>
                            {isCurrent && isAudioMounted ? (
                              <span className="audio-eq-bars shrink-0" aria-hidden="true">
                                <span />
                                <span />
                                <span />
                              </span>
                            ) : (
                              <Play className="w-3.5 h-3.5 shrink-0 opacity-75" />
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              <div className="px-3.5 py-2 border-t border-[#e2e5dc] dark:border-[#1c352c] text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2 shrink-0">
                <span className="truncate">
                  מיקסר מקורות במצב מיקוד יחיד · מעבר אוטומטי לרדיו חי בתקלה
                </span>
                <Headphones className="w-3.5 h-3.5 shrink-0 text-[#0f5e43] dark:text-emerald-400" />
              </div>
            </div>
          )}
        </section>
      )}
    </>
  );
}
