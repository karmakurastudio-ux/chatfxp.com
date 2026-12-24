import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { ExternalLink, Radio, RefreshCw } from 'lucide-react';

export type ResilientYouTubeCategory =
  | 'default'
  | 'news'
  | 'space'
  | 'music'
  | 'lofi'
  | 'comedy'
  | 'tech';

const CLIENT_VERIFIED_FALLBACKS: Record<ResilientYouTubeCategory, readonly string[]> = {
  news: ['V93Cl1aX0eU', 'jfKfPfyJRdk', '21X5lGlDOfg'],
  space: ['21X5lGlDOfg', '4xDzrJKXOOY', 'jfKfPfyJRdk'],
  music: ['yj-9VFpM2DQ', 'UbLIF8xuR1s', 'jfKfPfyJRdk'],
  lofi: ['jfKfPfyJRdk', '4xDzrJKXOOY', 'DWcJFNfaw9c'],
  comedy: ['CZZpzX1Cw6U', '1eEQTw3f81U', 'kW7hDkZoY70'],
  tech: ['LE1G-j-CUIw', 'hOI72vkUiYc', '4xDzrJKXOOY'],
  default: ['jfKfPfyJRdk', 'yj-9VFpM2DQ', 'CZZpzX1Cw6U'],
};

interface SafeResolveResponse {
  ok?: boolean;
  videoId?: string;
  title?: string;
  source?: 'original' | 'channel_latest' | 'fallback';
  healed?: boolean;
  alternates?: string[];
}

export interface ResilientYouTubeEmbedProps {
  videoId?: string;
  channelId?: string;
  channelKey?: string;
  category?: ResilientYouTubeCategory;
  title: string;
  autoplay?: boolean;
  muted?: boolean;
  enableJsApi?: boolean;
  extraParams?: string;
  className?: string;
  iframeClassName?: string;
  iframeRef?: RefObject<HTMLIFrameElement | null>;
  showControlsStrip?: boolean;
  onResolvedVideo?: (videoId: string, title?: string) => void;
  onPlayerStateChange?: (ytPlayerState: number) => void;
  onPlaybackError?: (reason: 'error' | 'blocked' | 'timeout') => void;
  startTimeoutMs?: number;
}

function isValidYtId(id?: string): id is string {
  return Boolean(id && /^[a-zA-Z0-9_-]{11}$/.test(id));
}

/**
 * Unbreakable YouTube Embed Component.
 * - Always resolves to a verified embeddable live stream or recent channel video via /api/youtube/safe-resolve.
 * - Uses privacy-enhanced youtube-nocookie.com embeds.
 * - Keeps iframe stably mounted across Play/Pause toggles and bridges YouTube IFrame API onStateChange events.
 */
export function ResilientYouTubeEmbed({
  videoId,
  channelId,
  channelKey,
  category = 'default',
  title,
  autoplay = false,
  muted = false,
  enableJsApi = false,
  extraParams = '',
  className = 'w-full h-full',
  iframeClassName = 'w-full h-full border-0',
  iframeRef,
  showControlsStrip = false,
  onResolvedVideo,
  onPlayerStateChange,
  onPlaybackError,
  startTimeoutMs = 7000,
}: ResilientYouTubeEmbedProps) {
  const categoryPool = CLIENT_VERIFIED_FALLBACKS[category] || CLIENT_VERIFIED_FALLBACKS.default;
  const initialId = isValidYtId(videoId) ? videoId : categoryPool[0];

  const [resolvedId, setResolvedId] = useState<string>(initialId);
  const [resolvedTitle, setResolvedTitle] = useState<string>(title);
  const [statusLabel, setStatusLabel] = useState<string>('');
  const [alternateIds, setAlternateIds] = useState<string[]>([...categoryPool]);
  const [fallbackIdx, setFallbackIdx] = useState<number>(0);

  // Capture initial autoplay/muted per resolvedId so toggling play/pause uses postMessage instead of reloading iframe
  const [initialAutoplayOnMount, setInitialAutoplayOnMount] = useState<boolean>(autoplay);
  const [initialMutedOnMount, setInitialMutedOnMount] = useState<boolean>(muted);
  const hasRespondedRef = useRef<boolean>(false);
  const errorReportedRef = useRef<boolean>(false);
  const onPlaybackErrorRef = useRef(onPlaybackError);
  onPlaybackErrorRef.current = onPlaybackError;

  useEffect(() => {
    setResolvedId(isValidYtId(videoId) ? videoId : categoryPool[0]);
    setResolvedTitle(title);
    setStatusLabel('');
    setFallbackIdx(0);
    setInitialAutoplayOnMount(autoplay);
    setInitialMutedOnMount(muted);
    hasRespondedRef.current = false;
    errorReportedRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId, channelId, channelKey, category, title, categoryPool]);

  // Start-timeout watchdog: if autoplay was requested and YouTube stalls silently, notify parent to skip
  useEffect(() => {
    if (!enableJsApi || !autoplay || startTimeoutMs <= 0) return;
    if (hasRespondedRef.current || errorReportedRef.current) return;
    const timer = window.setTimeout(() => {
      if (!hasRespondedRef.current && !errorReportedRef.current) {
        errorReportedRef.current = true;
        setStatusLabel('הרצועה מתעכבת — מעביר למיקס הבא...');
        onPlaybackErrorRef.current?.('timeout');
      }
    }, startTimeoutMs);
    return () => window.clearTimeout(timer);
  }, [enableJsApi, autoplay, resolvedId, startTimeoutMs]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (isValidYtId(videoId)) params.set('videoId', videoId);
    if (channelId) params.set('channelId', channelId);
    if (channelKey) params.set('channelKey', channelKey);
    params.set('category', category);

    fetch(`/api/youtube/safe-resolve?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: SafeResolveResponse | null) => {
        if (cancelled || !data?.ok || !isValidYtId(data.videoId)) return;
        setResolvedId(data.videoId);
        if (data.title) setResolvedTitle(data.title);
        if (Array.isArray(data.alternates) && data.alternates.length > 0) {
          setAlternateIds(data.alternates);
        }
        if (data.source === 'channel_latest') {
          setStatusLabel('עודכן לשידור / סרטון אחרון בערוץ');
        } else if (data.healed) {
          setStatusLabel('עבר אוטומטית למקור זמין');
        }
        onResolvedVideo?.(data.videoId, data.title);
      })
      .catch(() => {
        // Keep current verified fallback ID on transient network error
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId, channelId, channelKey, category]);

  // Listen for YouTube IFrame API state changes (1=playing, 2=paused, 0=ended)
  useEffect(() => {
    if (!enableJsApi || !onPlayerStateChange || typeof window === 'undefined') return;
    const onMessage = (event: MessageEvent) => {
      if (
        typeof event.origin === 'string' &&
        !event.origin.includes('youtube.com') &&
        !event.origin.includes('youtube-nocookie.com')
      ) {
        return;
      }
      if (iframeRef?.current && event.source && event.source !== iframeRef.current.contentWindow) {
        return;
      }
      let data: unknown = event.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== 'object') return;
      const payload = data as {
        event?: string;
        info?: number | { playerState?: number };
      };
      if (payload.event === 'onError') {
        if (!errorReportedRef.current) {
          errorReportedRef.current = true;
          const code = typeof payload.info === 'number' ? payload.info : 0;
          const isBlocked = code === 101 || code === 150 || code === 100;
          setStatusLabel('הרצועה לא זמינה — מדלג למיקס הבא...');
          onPlaybackErrorRef.current?.(isBlocked ? 'blocked' : 'error');
        }
        return;
      }
      if (payload.event === 'onStateChange' && typeof payload.info === 'number') {
        if (payload.info === 1 || payload.info === 2 || payload.info === 3 || payload.info === 0) {
          hasRespondedRef.current = true;
        }
        onPlayerStateChange(payload.info);
      } else if (
        payload.event === 'infoDelivery' &&
        payload.info &&
        typeof payload.info === 'object' &&
        typeof payload.info.playerState === 'number'
      ) {
        if (
          payload.info.playerState === 1 ||
          payload.info.playerState === 2 ||
          payload.info.playerState === 3 ||
          payload.info.playerState === 0
        ) {
          hasRespondedRef.current = true;
        }
        onPlayerStateChange(payload.info.playerState);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [enableJsApi, onPlayerStateChange, iframeRef]);

  const embedSrc = useMemo(() => {
    const qs = new URLSearchParams({
      rel: '0',
      modestbranding: '1',
      playsinline: '1',
    });
    if (initialAutoplayOnMount) qs.set('autoplay', '1');
    if (initialMutedOnMount) qs.set('mute', '1');
    if (enableJsApi) {
      qs.set('enablejsapi', '1');
      if (typeof window !== 'undefined' && window.location?.origin) {
        qs.set('origin', window.location.origin);
      }
    }
    const suffix = extraParams ? `&${extraParams.replace(/^&/, '')}` : '';
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(resolvedId)}?${qs.toString()}${suffix}`;
  }, [resolvedId, initialAutoplayOnMount, initialMutedOnMount, enableJsApi, extraParams]);

  const handleIframeLoad = () => {
    if (!enableJsApi || !iframeRef?.current?.contentWindow) return;
    try {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'listening', id: resolvedId }),
        '*',
      );
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }),
        '*',
      );
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onError'] }),
        '*',
      );
    } catch {
      // ignore cross-origin restriction
    }
  };

  const handleCycleBackup = () => {
    const pool = alternateIds.length > 0 ? alternateIds : [...categoryPool];
    const nextIdx = (fallbackIdx + 1) % pool.length;
    const nextId = pool[nextIdx] || categoryPool[0];
    setFallbackIdx(nextIdx);
    setResolvedId(nextId);
    hasRespondedRef.current = false;
    errorReportedRef.current = false;
    setStatusLabel('הוחלף לשידור גיבוי מאומת');
    onResolvedVideo?.(nextId);
  };

  return (
    <div className={`relative bg-black overflow-hidden ${className}`}>
      <iframe
        ref={iframeRef}
        key={resolvedId}
        src={embedSrc}
        onLoad={handleIframeLoad}
        onError={() => {
          if (!errorReportedRef.current) {
            errorReportedRef.current = true;
            onPlaybackErrorRef.current?.('error');
          }
        }}
        title={resolvedTitle}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className={iframeClassName}
      />

      {showControlsStrip && (
        <div
          dir="rtl"
          className="px-2.5 py-1.5 bg-slate-950/95 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-slate-300"
        >
          <span className="inline-flex items-center gap-1.5 truncate">
            <Radio className="w-3 h-3 text-emerald-400 shrink-0" />
            <span className="truncate">{statusLabel || resolvedTitle}</span>
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleCycleBackup}
              className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-white inline-flex items-center gap-1 transition-colors"
              title="החלף לשידור/סרטון חלופי מאומת"
            >
              <RefreshCw className="w-3 h-3" />
              <span>מקור חלופי</span>
            </button>
            <a
              href={`https://www.youtube.com/watch?v=${encodeURIComponent(resolvedId)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-white inline-flex items-center gap-1 transition-colors"
            >
              <ExternalLink className="w-3 h-3" />
              <span>YouTube</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
