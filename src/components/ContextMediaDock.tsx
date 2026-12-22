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
  openSignalNonce?: number;
  stopSignalNonce?: number;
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
  openSignalNonce = 0,
  stopSignalNonce = 0,
  chromeHidden = false,
}: ContextMediaDockProps) {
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

  // Default to visible minimized bar with autoplay enabled (respects explicit user stop across reloads)
  const [mode, setMode] = useState<MediaDockMode>(() => {
    if (savedState.mode === 'closed' || savedState.mode === 'hidden_playing') {
      return savedState.mode;
    }
    return 'minimized';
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
        mode: mode === 'expanded' ? 'minimized' : mode,
      };
      window.localStorage.setItem(MEGAMIX_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [activeMedia, activeContextLabel, hasUserActivated, mode]);

  // Send postMessage play/unmute command to YouTube iframe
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

  // Gentle browser-autoplay unlock on first pointer/keyboard interaction if playing YouTube megamix
  useEffect(() => {
    if (!hasUserActivated || activeMedia.provider !== 'youtube' || mode === 'closed') return;
    const unlockAutoplay = () => {
      postYtCommand('playVideo');
      if (!isMuted) postYtCommand('unMute');
    };
    window.addEventListener('pointerdown', unlockAutoplay, { once: true, passive: true });
    window.addEventListener('keydown', unlockAutoplay, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAutoplay);
      window.removeEventListener('keydown', unlockAutoplay);
    };
  }, [hasUserActivated, activeMedia.provider, mode, isMuted]);

  useEffect(() => {
    onModeChange?.(mode);
  }, [mode, onModeChange]);

  useEffect(() => {
    onPlaybackStatusChange?.({
      isPlaying: hasUserActivated && mode !== 'closed',
      isHidden: mode === 'hidden_playing',
      mode,
      titleHe: activeMedia.titleHe,
      provider: activeMedia.provider,
    });
  }, [hasUserActivated, mode, activeMedia.titleHe, activeMedia.provider, onPlaybackStatusChange]);

  // Header/Bottom music icon toggle
  useEffect(() => {
    if (openSignalNonce <= 0) return;
    setMode((prev) => {
      if (prev === 'closed') {
        setHasUserActivated(true);
        setYtPlayTrigger(activeMedia.provider === 'youtube');
        return 'minimized';
      }
      if (prev === 'hidden_playing') {
        return 'minimized';
      }
      if (prev === 'minimized') {
        return 'expanded';
      }
      return 'minimized';
    });
  }, [openSignalNonce, activeMedia.provider]);

  // External stop signal
  useEffect(() => {
    if (stopSignalNonce <= 0) return;
    setHasUserActivated(false);
    setYtPlayTrigger(false);
    claimMediaFocus('', 'none');
    setMode('closed');
  }, [stopSignalNonce]);

  // Respond to external track/video URL requests
  useEffect(() => {
    if (!externalRequest?.url) return;
    const parsed = parseZeroApiMediaUrl(externalRequest.url, externalRequest.title);
    if (!parsed) return;
    claimMediaFocus(DOCK_FOCUS_ID, parsed.provider);
    setActiveMedia(parsed);
    setActiveContextLabel(contextBundle.contextLabelHe);
    setHasUserActivated(true);
    setYtPlayTrigger(parsed.provider === 'youtube');
    setMode('expanded');
  }, [externalRequest?.nonce]);

  // Listen for "Play in Dock" events from inline posts, stories & chat
  useEffect(() => {
    return subscribeDockPlayback(({ ref, contextLabelHe }) => {
      claimMediaFocus(DOCK_FOCUS_ID, ref.provider);
      setActiveMedia(ref);
      setActiveContextLabel(contextLabelHe || contextBundle.contextLabelHe);
      setHasUserActivated(true);
      setYtPlayTrigger(ref.provider === 'youtube');
      setMode('minimized');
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
    if (hasUserActivated) {
      setHasUserActivated(false);
      setYtPlayTrigger(false);
      postYtCommand('pauseVideo');
      claimMediaFocus('', 'none');
    } else {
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

  const handleHideCompletelyAndListen = () => {
    if (!hasUserActivated) {
      claimMediaFocus(DOCK_FOCUS_ID, activeMedia.provider);
      setHasUserActivated(true);
      if (activeMedia.provider === 'youtube') setYtPlayTrigger(true);
    }
    setMode('hidden_playing');
  };

  const handleMinimizeKeepPlaying = () => {
    setMode('minimized');
  };

  const handleStopAndClose = () => {
    setHasUserActivated(false);
    setYtPlayTrigger(false);
    claimMediaFocus('', 'none');
    setMode('closed');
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
  const isMinimizedBarVisible = mode === 'minimized';
  const expandedBottomClass = chromeHidden ? 'bottom-3' : 'bottom-[82px] md:bottom-[50px]';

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

      {/* ── SLEEK ALWAYS-VISIBLE MINIMIZED MEGAMIX MUSIC BAR ── */}
      {isMinimizedBarVisible && (
        <aside
          dir="rtl"
          aria-label="סרגל מגה-מיקס ומוזיקה ממוזער"
          className={`fixed z-35 ${
            chromeHidden ? 'bottom-3' : 'bottom-[80px] md:bottom-[48px]'
          } inset-x-3 sm:inset-x-auto sm:left-4 sm:w-[372px] rounded-2xl bg-[#fbfaf6]/96 dark:bg-[#0b1c17]/96 backdrop-blur-xl border border-[#d6ddd3] dark:border-[#1f3b31] shadow-[0_8px_28px_rgba(7,19,16,0.14)] px-2.5 py-2 flex items-center justify-between gap-2 transition-all`}
        >
          {/* Play / Pause Primary Toggle */}
          <button
            type="button"
            onClick={handleTogglePlayPause}
            aria-label={hasUserActivated ? 'השהה מגה-מיקס' : 'הפעל מגה-מיקס'}
            title={hasUserActivated ? 'השהה מגה-מיקס' : 'הפעל מגה-מיקס עכשיו'}
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
              hasUserActivated
                ? 'theme-accent-btn shadow-xs'
                : 'theme-gold-btn shadow-xs'
            }`}
          >
            {hasUserActivated ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
          </button>

          {/* Track Info (Click to Expand Station Deck) */}
          <button
            type="button"
            onClick={() => setMode('expanded')}
            className="flex-1 min-w-0 text-right group"
            title="פתח תחנות, ספוטיפיי, יוטיוב וסטנדאפ"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {hasUserActivated ? (
                <span className="audio-eq-bars shrink-0" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              ) : (
                <Music2 className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
              )}
              <span className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-[#0f5e43] dark:group-hover:text-emerald-400 transition-colors">
                {activeMedia.titleHe}
              </span>
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
              <span>{hasUserActivated ? 'מתנגן ברקע' : 'מושהה'}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{activeContextLabel}</span>
            </div>
          </button>

          {/* Compact Inline Megamix Controls */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => handleShuffleMegamix(true)}
              title="החלף למגה-מיקס הבא"
              aria-label="החלף למגה-מיקס הבא"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-[#eff3ee] dark:hover:bg-[#132922] hover:text-[#0f5e43] dark:hover:text-emerald-400 transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5" />
            </button>

            {activeMedia.provider === 'youtube' && hasUserActivated && (
              <button
                type="button"
                onClick={handleToggleMute}
                title={isMuted ? 'בטל השתקה' : 'השתק'}
                aria-label={isMuted ? 'בטל השתקה' : 'השתק'}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-[#eff3ee] dark:hover:bg-[#132922] transition-colors"
              >
                {isMuted ? (
                  <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMode('expanded')}
              title="הרחב נגן ותחנות"
              aria-label="הרחב נגן ותחנות"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-[#eff3ee] dark:hover:bg-[#132922] transition-colors"
            >
              <ChevronUp className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleHideCompletelyAndListen}
              title="הסתר ברקע (המוזיקה תמשיך לנגן מתוך כפתור המוזיקה)"
              aria-label="הסתר ברקע והמשך לנגן"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-[#eff3ee] dark:hover:bg-[#132922] transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </aside>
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
                {/* MINIMIZE TO SLIM BAR (KEEP PLAYING) */}
                <button
                  type="button"
                  onClick={handleMinimizeKeepPlaying}
                  title="מזער לסרגל קומפקטי והמשך לנגן"
                  aria-label="מזער לסרגל קומפקטי"
                  className="min-h-[34px] px-2.5 rounded-xl theme-accent-btn text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap hover:opacity-90 transition-opacity"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>מזער</span>
                </button>

                {isAudioMounted && (
                  <button
                    type="button"
                    onClick={handleStopAndClose}
                    title="עצור שמע וסגור"
                    aria-label="עצור שמע וסגור"
                    className="min-h-[34px] min-w-[34px] rounded-xl text-slate-500 hover:text-rose-600 hover:bg-[#eff3ee] dark:hover:bg-[#132922] flex items-center justify-center transition-colors"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleHideCompletelyAndListen}
                  title="הסתר ברקע והמשך להאזין"
                  aria-label="הסתר ברקע"
                  className="min-h-[34px] min-w-[34px] rounded-xl text-slate-500 hover:bg-[#eff3ee] dark:hover:bg-[#132922] flex items-center justify-center transition-colors"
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
                <iframe
                  ref={iframeRef}
                  key={iframeSrc}
                  src={iframeSrc}
                  title={activeMedia.titleHe}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="w-full h-full border-0"
                />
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

              <div className="px-3.5 py-2 border-t border-[#e2e5dc] dark:border-[#1c352c] text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2 shrink-0">
                <span className="truncate">
                  מגה-מיקס מתנגן רצוף גם במצב ממוזער בזמן הגלישה בכל המתחמים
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
