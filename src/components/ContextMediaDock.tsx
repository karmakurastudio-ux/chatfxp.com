import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Headphones,
  Heart,
  Link2,
  Maximize2,
  MessageSquarePlus,
  Minimize2,
  Music2,
  Pause,
  Play,
  Shuffle,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
  X,
  Youtube,
} from 'lucide-react';
import { PersistentRadioStrip } from './PersistentRadioStrip';
import { ResilientYouTubeEmbed } from './ResilientYouTubeEmbed';
import { useMediaPlayerContext } from '../contexts/MediaPlayerContext';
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
    pause: pauseRadio,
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
      if (radioIsPlaying) pauseRadio();
      setHasUserActivated(true);
      setYtPlayTrigger(true);
      claimMediaFocus(DOCK_FOCUS_ID, 'youtube');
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
      titleHe: radioIsPlaying ? radioTrack.titleHe : activeMedia.titleHe,
      provider: activeMedia.provider,
    });
  }, [
    effectiveIsPlaying,
    mode,
    radioIsPlaying,
    radioTrack.titleHe,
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
    setActiveMedia(parsed);
    setActiveContextLabel(contextBundle.contextLabelHe);
    setHasUserActivated(true);
    setYtPlayTrigger(parsed.provider === 'youtube');
    setMode('expanded');
    onRequestPanelOpen?.(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalRequest?.nonce]);

  // Listen for "Play in Dock" events from inline posts, stories & chat
  useEffect(() => {
    return subscribeDockPlayback(({ ref, contextLabelHe }) => {
      userPausedRef.current = false;
      claimMediaFocus(DOCK_FOCUS_ID, ref.provider);
      setActiveMedia(ref);
      setActiveContextLabel(contextLabelHe || contextBundle.contextLabelHe);
      setHasUserActivated(true);
      setYtPlayTrigger(ref.provider === 'youtube');
      setMode('hidden_playing');
    });
  }, [contextBundle.contextLabelHe]);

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
    claimMediaFocus(DOCK_FOCUS_ID, ref.provider);
    setActiveMedia(ref);
    setActiveContextLabel(labelHe);
    setHasUserActivated(true);
    setYtPlayTrigger(ref.provider === 'youtube');
    setIsMuted(false);
    setMode(targetMode);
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
    const nextMode: MediaDockMode = keepCurrentVisibility
      ? mode === 'closed'
        ? 'minimized'
        : mode
      : 'expanded';
    activateMedia(parsed, vibeHe, nextMode);
  };

  const handleShuffleMegamix = (keepCurrentVisibility = true) => {
    const megamixPool = CURATED_PLAYER_STATIONS.filter(
      (st) => st.url.includes('youtube.com') && st.url !== activeMedia.sourceUrl,
    );
    const fallbackPool = CURATED_PLAYER_STATIONS.filter((st) => st.url !== activeMedia.sourceUrl);
    const pool = megamixPool.length > 0 ? megamixPool : fallbackPool;
    const chosen = pool[Math.floor(Math.random() * pool.length)] || DEFAULT_MEGAMIX_STATION;
    handlePlayStation(
      chosen.url,
      chosen.titleHe,
      chosen.subtitleHe,
      chosen.vibeHe,
      keepCurrentVisibility,
    );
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

  const handleToggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      if (activeMedia.provider === 'youtube') {
        postYtCommand(next ? 'mute' : 'unMute');
      }
      return next;
    });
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
    const parsed = parseZeroApiMediaUrl(pasteUrl);
    if (!parsed) {
      setPasteError('הדבק קישור תקין של Spotify או YouTube');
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
          {/* Top Deck Header (only interactive when expanded) */}
          {isExpanded && (
            <div className="px-3.5 py-2.5 border-b border-[#e2e5dc] dark:border-[#1c352c] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl theme-accent-btn flex items-center justify-center shrink-0">
                  {activeMedia.provider === 'youtube' ? (
                    <Youtube className="w-4 h-4" />
                  ) : (
                    <Music2 className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {activeMedia.titleHe}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {activeContextLabel} · {activeMedia.provider === 'youtube' ? 'YouTube' : 'Spotify'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {/* UNIFIED PLAY / PAUSE BUTTON */}
                <button
                  type="button"
                  onClick={handleTogglePlayPause}
                  title={effectiveIsPlaying ? 'השהה ניגון עכשיו' : 'הפעל ניגון'}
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

                {/* MINIMIZE TO SLIM BAR (ONLY ACTION THAT KEEPS BACKGROUND PLAYBACK RUNNING) */}
                <button
                  type="button"
                  onClick={handleMinimizeKeepPlaying}
                  title="מזער לסרגל התחתון והמשך להאזין ברקע"
                  aria-label="מזער לסרגל התחתון"
                  className="min-h-[34px] px-2.5 rounded-xl theme-accent-btn text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap hover:opacity-90 transition-opacity"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>מזער</span>
                </button>

                {/* CLOSE (X) FORCES PLAYBACK TO STOP COMPLETELY */}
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
          )}

          {/* STABLE PERSISTENT EMBED SLOT — Never unmounts while audio is playing */}
          <div className="bg-slate-950 shrink-0">
            {activeMedia.provider === 'youtube' ? (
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
              {/* Action Toolbar */}
              <div className="px-3 py-2 border-y border-[#e2e5dc] dark:border-[#1c352c] flex items-center justify-between gap-1.5 text-xs shrink-0 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleShuffleMegamix(false)}
                    className="min-h-[34px] px-2.5 rounded-xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-200 hover:border-[#0f5e43] inline-flex items-center gap-1.5 font-medium whitespace-nowrap transition-colors"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>מיקס אקראי</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      requestTopicFromMedia(activeMedia);
                      setMode('minimized');
                    }}
                    title="פתח דיון קהילתי מהסרטון או השיר הזה בקליק"
                    className="min-h-[34px] px-2.5 rounded-xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-slate-800 dark:text-slate-100 hover:border-[#0f5e43] inline-flex items-center gap-1.5 font-medium whitespace-nowrap transition-colors"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>פתח דיון</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleFavorite}
                    aria-label={isCurrentFavorite ? 'הסר מהשמורים' : 'שמור למועדפים'}
                    title={isCurrentFavorite ? 'הסר מהשמורים' : 'שמור תחנה למועדפים'}
                    className={`min-h-[34px] min-w-[34px] rounded-xl border flex items-center justify-center transition-colors ${
                      isCurrentFavorite
                        ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400'
                        : 'bg-white dark:bg-[#0d1e19] border-[#e2e5dc] dark:border-[#1c352c] text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${isCurrentFavorite ? 'fill-current' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setPasteBarOpen((v) => !v)}
                    title="הדבק קישור Spotify או YouTube"
                    aria-label="הדבק קישור"
                    className={`min-h-[34px] min-w-[34px] rounded-xl border flex items-center justify-center transition-colors ${
                      pasteBarOpen
                        ? 'theme-accent-btn border-transparent'
                        : 'bg-white dark:bg-[#0d1e19] border-[#e2e5dc] dark:border-[#1c352c] text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Link2 className="w-3.5 h-3.5" />
                  </button>

                  {activeMedia.provider === 'spotify' && (
                    <button
                      type="button"
                      onClick={() => setSpotifyTall((v) => !v)}
                      title={spotifyTall ? 'נגן קומפקטי' : 'הצג רשימת שירים ב-Spotify'}
                      aria-label={spotifyTall ? 'נגן קומפקטי' : 'הרחב Spotify'}
                      className="min-h-[34px] min-w-[34px] rounded-xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors"
                    >
                      {spotifyTall ? (
                        <Minimize2 className="w-3.5 h-3.5" />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {canManageContextMedia && onOpenContextMediaEditor && (
                    <button
                      type="button"
                      onClick={onOpenContextMediaEditor}
                      title="הגדר מדיה ברירת מחדל להקשר"
                      className="h-7 px-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-[#eff3ee] dark:hover:bg-[#132922] inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>הקשר</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowStationsDrawer((v) => !v)}
                    className="h-7 px-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-[#eff3ee] dark:hover:bg-[#132922] font-medium whitespace-nowrap"
                  >
                    {showStationsDrawer ? 'הסתר תחנות' : 'עוד תחנות'}
                  </button>
                </div>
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
                      placeholder="הדבק קישור Spotify או YouTube..."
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

              <PersistentRadioStrip />

              <div className="px-3.5 py-2 border-t border-[#e2e5dc] dark:border-[#1c352c] text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2 shrink-0">
                <span className="truncate">
                  רדיו חי ומגה-מיקס מתנגנים רצוף בכל המתחמים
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
