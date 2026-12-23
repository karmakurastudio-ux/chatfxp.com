import { useCallback, useEffect, useRef, useState } from 'react';
import { auth } from '../firebase';
import type { SubsiteId } from '../types/portal';

export interface BrowserPushPreferences {
  enabled: boolean;
  forumUpdates: boolean;
  chatMessages: boolean;
  directReplies: boolean;
  onlyWhenHidden: boolean;
}

export interface BrowserPushPayload {
  title: string;
  body: string;
  kind: 'forum' | 'chat';
  tag?: string;
  url?: string;
  subsite?: SubsiteId | string;
  postId?: string;
  chatRoomId?: string;
  forceShowWhenVisible?: boolean;
}

export interface PushNavigationTarget {
  kind: 'forum' | 'chat';
  subsite?: string;
  postId?: string;
  chatRoomId?: string;
  url?: string;
}

const PREFS_STORAGE_KEY = 'chatfxp-browser-push-prefs-v1';
const CLIENT_ID_STORAGE_KEY = 'chatfxp-browser-push-client-id-v1';

const DEFAULT_PREFS: BrowserPushPreferences = {
  enabled: false,
  forumUpdates: true,
  chatMessages: true,
  directReplies: true,
  onlyWhenHidden: false,
};

function getOrCreatePushClientId(): string {
  if (typeof window === 'undefined') return 'client-ssr';
  try {
    const existing = window.localStorage.getItem(CLIENT_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,80}$/.test(existing)) return existing;
    const generated = `fxp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(CLIENT_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `fxp_${Date.now().toString(36)}`;
  }
}

function loadSavedPrefs(): BrowserPushPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<BrowserPushPreferences>;
    return {
      enabled: Boolean(parsed.enabled),
      forumUpdates: parsed.forumUpdates !== false,
      chatMessages: parsed.chatMessages !== false,
      directReplies: parsed.directReplies !== false,
      onlyWhenHidden: Boolean(parsed.onlyWhenHidden),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function getPushServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing) return existing;
    return await navigator.serviceWorker.register('/push-sw.js', { scope: '/' });
  } catch {
    return null;
  }
}

export function useBrowserPushNotifications(params?: {
  onOpenTarget?: (target: PushNavigationTarget) => void;
  onToast?: (msg: string) => void;
}) {
  const isSupported =
    typeof window !== 'undefined' && typeof window.Notification !== 'undefined';

  const [permission, setPermission] = useState<NotificationPermission>(() =>
    isSupported ? window.Notification.permission : 'denied',
  );
  const [prefs, setPrefs] = useState<BrowserPushPreferences>(() => loadSavedPrefs());
  const [isBusy, setIsBusy] = useState(false);
  const [swReady, setSwReady] = useState(false);
  const [vapidActive, setVapidActive] = useState(false);

  const clientIdRef = useRef<string>(getOrCreatePushClientId());
  const recentTagsRef = useRef<Map<string, number>>(new Map());
  const onOpenTargetRef = useRef(params?.onOpenTarget);
  onOpenTargetRef.current = params?.onOpenTarget;
  const onToastRef = useRef(params?.onToast);
  onToastRef.current = params?.onToast;

  // Persist preferences
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore quota error
    }
  }, [prefs]);

  // Listen to notification click deep-link messages from /push-sw.js
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    let active = true;
    void getPushServiceWorkerRegistration().then((reg) => {
      if (active && reg) setSwReady(true);
    });

    const handleSwMessage = (event: MessageEvent) => {
      const msg = event.data as { type?: string; payload?: PushNavigationTarget } | null;
      if (msg?.type === 'CHATFXP_OPEN_NOTIFICATION' && msg.payload) {
        onOpenTargetRef.current?.(msg.payload);
      }
    };

    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => {
      active = false;
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    };
  }, []);

  const syncSubscriptionWithServer = useCallback(
    async (nextPrefs: BrowserPushPreferences, reg: ServiceWorkerRegistration | null) => {
      try {
        const cfgRes = await fetch('/api/push/config');
        const cfg = cfgRes.ok
          ? ((await cfgRes.json()) as { ok?: boolean; vapidPublicKey?: string })
          : null;

        let pushSubJson: { endpoint?: string; keys?: { p256dh?: string; auth?: string } } | null = null;
        const vapidKey = cfg?.vapidPublicKey?.trim() || '';
        if (vapidKey && reg && 'pushManager' in reg) {
          setVapidActive(true);
          try {
            let sub = await reg.pushManager.getSubscription();
            if (!sub) {
              const appKey = urlBase64ToUint8Array(vapidKey);
              sub = await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: appKey as BufferSource,
              });
            }
            pushSubJson = sub.toJSON() as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
          } catch {
            // Fall back cleanly to Service Worker local showNotification delivery
          }
        }

        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        try {
          const idToken = await auth.currentUser?.getIdToken();
          if (idToken) headers.Authorization = `Bearer ${idToken}`;
        } catch {
          // Optional auth header
        }

        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            clientId: clientIdRef.current,
            subscription: pushSubJson,
            prefs: {
              forumUpdates: nextPrefs.forumUpdates,
              chatMessages: nextPrefs.chatMessages,
              directReplies: nextPrefs.directReplies,
            },
          }),
        });
      } catch {
        // Non-blocking sync
      }
    },
    [],
  );

  const deliverNotification = useCallback(
    async (payload: BrowserPushPayload): Promise<boolean> => {
      if (!isSupported) return false;
      if (window.Notification.permission !== 'granted') return false;
      if (!prefs.enabled && !payload.forceShowWhenVisible) return false;

      if (payload.kind === 'forum' && !prefs.forumUpdates && !payload.forceShowWhenVisible) {
        return false;
      }
      if (payload.kind === 'chat' && !prefs.chatMessages && !payload.forceShowWhenVisible) {
        return false;
      }

      const isHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
      if (prefs.onlyWhenHidden && !isHidden && !payload.forceShowWhenVisible) {
        return false;
      }

      // Deduplicate rapid duplicate alerts (12s cooldown per tag)
      const dedupeKey = payload.tag || `${payload.kind}:${payload.title}:${payload.body.slice(0, 32)}`;
      const now = Date.now();
      const prevTs = recentTagsRef.current.get(dedupeKey);
      if (prevTs && now - prevTs < 12_000) {
        return false;
      }
      recentTagsRef.current.set(dedupeKey, now);
      if (recentTagsRef.current.size > 80) {
        const firstKey = recentTagsRef.current.keys().next().value;
        if (firstKey) recentTagsRef.current.delete(firstKey);
      }

      const title = payload.title.slice(0, 110);
      const body = payload.body.slice(0, 220);
      const safeUrl =
        payload.url && payload.url.startsWith('/')
          ? payload.url
          : payload.kind === 'chat'
            ? '/?openChat=1'
            : `/?subsite=${encodeURIComponent(String(payload.subsite || 'forum'))}`;

      const notifData: PushNavigationTarget = {
        kind: payload.kind,
        subsite: payload.subsite ? String(payload.subsite) : undefined,
        postId: payload.postId,
        chatRoomId: payload.chatRoomId,
        url: safeUrl,
      };

      const reg = await getPushServiceWorkerRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        try {
          await reg.showNotification(title, {
            body,
            icon: '/pwa-192x192.png',
            badge: '/pwa-192x192.png',
            dir: 'rtl',
            lang: 'he',
            tag: dedupeKey.slice(0, 80),
            data: notifData,
          });
          return true;
        } catch {
          // Fall back to Window Notification constructor
        }
      }

      try {
        const notif = new window.Notification(title, {
          body,
          icon: '/pwa-192x192.png',
          dir: 'rtl',
          lang: 'he',
          tag: dedupeKey.slice(0, 80),
        });
        notif.onclick = () => {
          window.focus();
          notif.close();
          onOpenTargetRef.current?.(notifData);
        };
        return true;
      } catch {
        return false;
      }
    },
    [isSupported, prefs],
  );

  const enablePush = useCallback(async (): Promise<boolean> => {
    if (!isSupported) {
      onToastRef.current?.('הדפדפן הזה אינו תומך בהתראות דחיפה (Push).');
      return false;
    }
    setIsBusy(true);
    try {
      let currentPerm = window.Notification.permission;
      if (currentPerm === 'default') {
        currentPerm = await window.Notification.requestPermission();
      }
      setPermission(currentPerm);
      if (currentPerm !== 'granted') {
        onToastRef.current?.('כדי לקבל התראות דחיפה יש לאשר הרשאת התראות בהגדרות הדפדפן.');
        return false;
      }

      const reg = await getPushServiceWorkerRegistration();
      if (reg) setSwReady(true);

      const nextPrefs: BrowserPushPreferences = { ...prefs, enabled: true };
      setPrefs(nextPrefs);
      await syncSubscriptionWithServer(nextPrefs, reg);
      onToastRef.current?.('התראות הדחיפה הופעלו לפורום ולצ׳אט!');

      await deliverNotification({
        title: 'התראות דחיפה פעילות ב-chatfxp!',
        body: 'תקבלו עדכון מיידי בדפדפן על פוסטים חדשים בפורום והודעות בצ׳אט.',
        kind: 'forum',
        tag: `chatfxp-push-enabled-${Date.now()}`,
        forceShowWhenVisible: true,
      });
      return true;
    } finally {
      setIsBusy(false);
    }
  }, [isSupported, prefs, syncSubscriptionWithServer, deliverNotification]);

  const disablePush = useCallback(async () => {
    setIsBusy(true);
    try {
      const nextPrefs: BrowserPushPreferences = { ...prefs, enabled: false };
      setPrefs(nextPrefs);
      try {
        const reg = await getPushServiceWorkerRegistration();
        const existingSub = await reg?.pushManager?.getSubscription();
        await existingSub?.unsubscribe();
      } catch {
        // ignore unsubscribe errors
      }
      await fetch(`/api/push/subscribe?clientId=${encodeURIComponent(clientIdRef.current)}`, {
        method: 'DELETE',
      }).catch(() => {});
      onToastRef.current?.('התראות הדחיפה בדפדפן כובו.');
    } finally {
      setIsBusy(false);
    }
  }, [prefs]);

  const updatePrefs = useCallback(
    (patch: Partial<BrowserPushPreferences>) => {
      setPrefs((prev) => {
        const next = { ...prev, ...patch };
        if (next.enabled && isSupported && window.Notification.permission === 'granted') {
          void getPushServiceWorkerRegistration().then((reg) =>
            syncSubscriptionWithServer(next, reg),
          );
        }
        return next;
      });
    },
    [isSupported, syncSubscriptionWithServer],
  );

  const sendTestPush = useCallback(
    async (channel: 'forum' | 'chat' = 'forum', subsite = 'forum') => {
      if (!isSupported) {
        onToastRef.current?.('הדפדפן אינו תומך בהתראות דחיפה.');
        return;
      }
      if (window.Notification.permission !== 'granted') {
        const ok = await enablePush();
        if (!ok) return;
      }
      try {
        const res = await fetch('/api/push/test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ channel, subsite }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          payload?: { title: string; body: string; tag: string; url: string; kind: 'forum' | 'chat' };
        };
        const payload = data?.payload || {
          title: channel === 'chat' ? 'הודעת צ׳אט חדשה ב-chatfxp' : 'עדכון פורום חי ב-chatfxp',
          body: 'זוהי התראת ניסיון חיה מהדפדפן.',
          tag: `chatfxp-test-${Date.now()}`,
          url: channel === 'chat' ? '/?openChat=1' : '/?subsite=forum',
          kind: channel,
        };
        await deliverNotification({
          ...payload,
          tag: `${payload.tag}-${Date.now()}`,
          subsite,
          forceShowWhenVisible: true,
        });
      } catch {
        await deliverNotification({
          title: 'התראת ניסיון מ-chatfxp',
          body: 'התראות הדחיפה בדפדפן עובדות בצורה תקינה!',
          kind: channel,
          tag: `chatfxp-test-local-${Date.now()}`,
          subsite,
          forceShowWhenVisible: true,
        });
      }
    },
    [isSupported, enablePush, deliverNotification],
  );

  const isEffectivelyEnabled = isSupported && permission === 'granted' && prefs.enabled;

  return {
    isSupported,
    permission,
    prefs,
    isEffectivelyEnabled,
    isBusy,
    swReady,
    vapidActive,
    enablePush,
    disablePush,
    updatePrefs,
    deliverNotification,
    sendTestPush,
  };
}
