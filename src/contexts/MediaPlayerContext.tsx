import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { readTtlCache, writeTtlCache } from '../services/ttlCache';
import {
  claimMediaFocus,
  getCurrentMediaFocusProvider,
  subscribeMediaFocus,
} from '../utils/zeroApiMedia';

const SOMAFM_FOCUS_OWNER = 'cfxp_somafm_radio';

export interface LiveRadioTrack {
  id: string;
  titleHe: string;
  artistHe: string;
  genreHe: string;
  streamUrl: string;
  isLiveStream: boolean;
}

export const LIVE_RADIO_QUEUE: readonly LiveRadioTrack[] = [
  {
    id: 'radio-groove-salad',
    titleHe: 'גרוב סלט · צ׳יל אאוט ג׳ונגל',
    artistHe: 'SomaFM Radio',
    genreHe: 'אמביינט וביט',
    streamUrl: 'https://ice1.somafm.com/groovesalad-128-mp3',
    isLiveStream: true,
  },
  {
    id: 'radio-lush',
    titleHe: 'לוש · ווקאל אלקטרוני רך',
    artistHe: 'SomaFM Radio',
    genreHe: 'לאונג׳ ודרים פופ',
    streamUrl: 'https://ice1.somafm.com/lush-128-mp3',
    isLiveStream: true,
  },
  {
    id: 'radio-indie-pop',
    titleHe: 'אינדי פופ רוקס · לייב',
    artistHe: 'SomaFM Radio',
    genreHe: 'אינדי ואלטרנטיב',
    streamUrl: 'https://ice1.somafm.com/indiepop-128-mp3',
    isLiveStream: true,
  },
  {
    id: 'radio-secret-agent',
    titleHe: 'סוכן חשאי · ג׳אז אלקטרוני',
    artistHe: 'SomaFM Radio',
    genreHe: 'ג׳אז ולאונג׳',
    streamUrl: 'https://ice1.somafm.com/secretagent-128-mp3',
    isLiveStream: true,
  },
  {
    id: 'radio-deep-space',
    titleHe: 'חלל עמוק · ריכוז וכתיבה',
    artistHe: 'SomaFM Radio',
    genreHe: 'אמביינט לכתיבה',
    streamUrl: 'https://ice1.somafm.com/deepspaceone-128-mp3',
    isLiveStream: true,
  },
  {
    id: 'radio-beat-blender',
    titleHe: 'ביט בלנדר · דאנס ואנרגיה',
    artistHe: 'SomaFM Radio',
    genreHe: 'האוס ודאנס',
    streamUrl: 'https://ice1.somafm.com/beatblender-128-mp3',
    isLiveStream: true,
  },
];

type RepeatMode = 'off' | 'all' | 'one';

interface PersistedPrefs {
  trackId?: string;
  volume?: number;
  muted?: boolean;
  shuffle?: boolean;
  repeat?: RepeatMode;
}

interface MediaPlayerContextValue {
  queue: readonly LiveRadioTrack[];
  currentIndex: number;
  currentTrack: LiveRadioTrack;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  queueDrawerOpen: boolean;
  streamError: string | null;
  play: () => Promise<void>;
  pause: () => void;
  togglePlay: () => Promise<void>;
  next: () => void;
  prev: () => void;
  selectTrack: (trackIdOrIndex: string | number, autoplay?: boolean) => void;
  seek: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  setQueueDrawerOpen: (open: boolean) => void;
  pauseForExternalMedia: () => void;
}

const PREFS_KEY = 'media-player-prefs-v1';

const MediaPlayerContext = createContext<MediaPlayerContextValue | null>(null);

export function MediaPlayerProvider({ children }: { children: ReactNode }) {
  const saved = useMemo(() => readTtlCache<PersistedPrefs>(PREFS_KEY)?.value || {}, []);

  const [currentIndex, setCurrentIndex] = useState<number>(() => {
    if (!saved.trackId) return 0;
    const idx = LIVE_RADIO_QUEUE.findIndex((t) => t.id === saved.trackId);
    return idx >= 0 ? idx : 0;
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState<number>(
    typeof saved.volume === 'number' ? Math.max(0, Math.min(1, saved.volume)) : 0.72,
  );
  const [muted, setMuted] = useState<boolean>(Boolean(saved.muted));
  const [shuffle, setShuffle] = useState<boolean>(Boolean(saved.shuffle));
  const [repeat, setRepeat] = useState<RepeatMode>(saved.repeat || 'all');
  const [queueDrawerOpen, setQueueDrawerOpen] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentTrack = LIVE_RADIO_QUEUE[currentIndex] || LIVE_RADIO_QUEUE[0];

  // Create single persistent HTMLAudioElement at root level
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audio.crossOrigin = 'anonymous';
    audio.volume = muted ? 0 : volume;
    audioRef.current = audio;

    const onPlay = () => {
      setIsPlaying(true);
      setStreamError(null);
    };
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setIsBuffering(true);
    const onPlaying = () => setIsBuffering(false);
    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onDurationChange = () =>
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onError = () => {
      setIsBuffering(false);
      setIsPlaying(false);
      setStreamError('לא ניתן להתחבר לתחנה כרגע — נסה תחנה אחרת');
    };
    const onEnded = () => {
      setCurrentIndex((idx) => (idx + 1) % LIVE_RADIO_QUEUE.length);
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('durationchange', onDurationChange);
    audio.addEventListener('error', onError);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.pause();
      audio.removeAttribute('src');
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('durationchange', onDurationChange);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('ended', onEnded);
      audioRef.current = null;
    };
  }, []);

  // Persist user prefs
  useEffect(() => {
    writeTtlCache<PersistedPrefs>(
      PREFS_KEY,
      {
        trackId: currentTrack.id,
        volume,
        muted,
        shuffle,
        repeat,
      },
      30 * 24 * 60 * 60_000,
    );
  }, [currentTrack.id, volume, muted, shuffle, repeat]);

  // Keep audio element volume synced
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
      audioRef.current.muted = muted;
    }
  }, [volume, muted]);

  // Enforce strict mutual exclusion: pause SomaFM immediately if any non-somafm owner claims focus
  useEffect(() => {
    return subscribeMediaFocus((detail) => {
      if (detail.provider !== 'somafm' && detail.provider !== 'none') {
        audioRef.current?.pause();
        setIsPlaying(false);
        setIsBuffering(false);
      }
    });
  }, []);

  const loadAndPlayIndex = useCallback(async (idx: number, shouldPlay: boolean) => {
    const audio = audioRef.current;
    const target = LIVE_RADIO_QUEUE[idx] || LIVE_RADIO_QUEUE[0];
    setCurrentIndex(idx);
    setStreamError(null);
    setCurrentTime(0);
    setDuration(0);
    if (!audio) return;
    if (shouldPlay && getCurrentMediaFocusProvider() !== 'somafm') {
      claimMediaFocus(SOMAFM_FOCUS_OWNER, 'somafm');
    }
    if (audio.src !== target.streamUrl) {
      audio.src = target.streamUrl;
      audio.load();
    }
    if (shouldPlay) {
      setIsBuffering(true);
      try {
        await audio.play();
      } catch {
        setIsBuffering(false);
        setIsPlaying(false);
      }
    }
  }, []);

  const play = useCallback(async () => {
    await loadAndPlayIndex(currentIndex, true);
  }, [currentIndex, loadAndPlayIndex]);

  const pause = useCallback(() => {
    audioRef.current?.pause();
    setIsPlaying(false);
    setIsBuffering(false);
  }, []);

  const togglePlay = useCallback(async () => {
    if (isPlaying) pause();
    else await play();
  }, [isPlaying, pause, play]);

  const next = useCallback(() => {
    const targetIdx = shuffle
      ? Math.floor(Math.random() * LIVE_RADIO_QUEUE.length)
      : (currentIndex + 1) % LIVE_RADIO_QUEUE.length;
    void loadAndPlayIndex(targetIdx, isPlaying);
  }, [currentIndex, isPlaying, loadAndPlayIndex, shuffle]);

  const prev = useCallback(() => {
    const targetIdx = (currentIndex - 1 + LIVE_RADIO_QUEUE.length) % LIVE_RADIO_QUEUE.length;
    void loadAndPlayIndex(targetIdx, isPlaying);
  }, [currentIndex, isPlaying, loadAndPlayIndex]);

  const selectTrack = useCallback(
    (trackIdOrIndex: string | number, autoplay = true) => {
      const idx =
        typeof trackIdOrIndex === 'number'
          ? trackIdOrIndex
          : LIVE_RADIO_QUEUE.findIndex((t) => t.id === trackIdOrIndex);
      if (idx >= 0) void loadAndPlayIndex(idx, autoplay);
    },
    [loadAndPlayIndex],
  );

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const clamped = Math.max(0, Math.min(audio.duration, seconds));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (clamped > 0) setMuted(false);
  }, []);

  const toggleMute = useCallback(() => setMuted((m) => !m), []);
  const toggleShuffle = useCallback(() => setShuffle((s) => !s), []);
  const toggleRepeat = useCallback(
    () => setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off')),
    [],
  );

  const pauseForExternalMedia = useCallback(() => {
    if (isPlaying) pause();
  }, [isPlaying, pause]);

  const value = useMemo<MediaPlayerContextValue>(
    () => ({
      queue: LIVE_RADIO_QUEUE,
      currentIndex,
      currentTrack,
      isPlaying,
      isBuffering,
      currentTime,
      duration,
      volume,
      muted,
      shuffle,
      repeat,
      queueDrawerOpen,
      streamError,
      play,
      pause,
      togglePlay,
      next,
      prev,
      selectTrack,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      toggleRepeat,
      setQueueDrawerOpen,
      pauseForExternalMedia,
    }),
    [
      currentIndex,
      currentTrack,
      isPlaying,
      isBuffering,
      currentTime,
      duration,
      volume,
      muted,
      shuffle,
      repeat,
      queueDrawerOpen,
      streamError,
      play,
      pause,
      togglePlay,
      next,
      prev,
      selectTrack,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      toggleRepeat,
      pauseForExternalMedia,
    ],
  );

  return <MediaPlayerContext.Provider value={value}>{children}</MediaPlayerContext.Provider>;
}

export function useMediaPlayerContext(): MediaPlayerContextValue {
  const ctx = useContext(MediaPlayerContext);
  if (!ctx) {
    throw new Error('useMediaPlayerContext must be used inside MediaPlayerProvider');
  }
  return ctx;
}
