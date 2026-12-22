import { useCallback, useEffect, useRef, useState } from 'react';

export interface NetworkStatusState {
  isOnline: boolean;
  justReconnected: boolean;
  checking: boolean;
  lastCheckedAt: number | null;
  recheck: () => Promise<boolean>;
}

/**
 * Facebook-style real-time connectivity monitor.
 * Tracks browser online/offline events (LAN/Wi-Fi cable unplug/reconnect)
 * plus lightweight reachability probes against the portal origin.
 */
export function useNetworkStatus(): NetworkStatusState {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [justReconnected, setJustReconnected] = useState(false);
  const [checking, setChecking] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(null);

  const wasOfflineRef = useRef<boolean>(false);
  const failCountRef = useRef<number>(0);
  const reconnectTimerRef = useRef<number | null>(null);

  const markOnline = useCallback(() => {
    failCountRef.current = 0;
    setIsOnline(true);
    setLastCheckedAt(Date.now());
    if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      setJustReconnected(true);
      if (reconnectTimerRef.current !== null) window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = window.setTimeout(() => {
        setJustReconnected(false);
      }, 2800);
    }
  }, []);

  const markOffline = useCallback((immediate = false) => {
    failCountRef.current += 1;
    if (!immediate && failCountRef.current < 2) {
      return;
    }
    wasOfflineRef.current = true;
    setIsOnline(false);
    setJustReconnected(false);
    setLastCheckedAt(Date.now());
  }, []);

  const recheck = useCallback(async (): Promise<boolean> => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      markOffline(true);
      return false;
    }
    setChecking(true);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4500);
    try {
      const apiBase = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '').trim().replace(/\/+$/, '');
      const probeUrl = apiBase ? `${apiBase}/api/health` : '/api/cloudflare/status';
      const res = await fetch(probeUrl, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });
      if (res.ok) {
        markOnline();
        return true;
      }
      // If navigator reports online and server just returned non-200, don't flash offline
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        markOnline();
        return true;
      }
      markOffline(false);
      return false;
    } catch {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        markOffline(true);
      } else {
        markOffline(false);
      }
      return false;
    } finally {
      window.clearTimeout(timer);
      setChecking(false);
    }
  }, [markOffline, markOnline]);

  useEffect(() => {
    const handleOffline = () => {
      markOffline(true);
    };
    const handleOnline = () => {
      markOnline();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (!navigator.onLine) markOffline(true);
        else if (wasOfflineRef.current) void recheck();
      }
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (reconnectTimerRef.current !== null) window.clearTimeout(reconnectTimerRef.current);
    };
  }, [markOffline, markOnline, recheck]);

  return {
    isOnline,
    justReconnected,
    checking,
    lastCheckedAt,
    recheck,
  };
}
