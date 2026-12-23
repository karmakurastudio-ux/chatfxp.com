/* chatfxp.com Browser Push Notification Service Worker Handler */
/* Loaded via Workbox importScripts and also directly registerable as /push-sw.js */

self.addEventListener('push', (event) => {
  let payload = {
    title: 'עדכון חדש ב-chatfxp.com',
    body: 'יש עדכון חדש בפורום או בצ׳אט.',
    url: '/',
    tag: 'chatfxp-push',
    kind: 'forum',
    subsite: 'forum',
    postId: '',
    chatRoomId: '',
  };

  try {
    if (event.data) {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        payload = { ...payload, ...parsed };
      }
    }
  } catch {
    try {
      const text = event.data ? event.data.text() : '';
      if (text) payload.body = text.slice(0, 200);
    } catch {
      // keep fallback payload
    }
  }

  const options = {
    body: String(payload.body || '').slice(0, 240),
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    dir: 'rtl',
    lang: 'he',
    tag: String(payload.tag || 'chatfxp-push').slice(0, 80),
    renotify: true,
    vibrate: [140, 60, 140],
    data: {
      url: typeof payload.url === 'string' && payload.url.startsWith('/') ? payload.url : '/',
      kind: payload.kind === 'chat' ? 'chat' : 'forum',
      subsite: typeof payload.subsite === 'string' ? payload.subsite : 'forum',
      postId: typeof payload.postId === 'string' ? payload.postId : '',
      chatRoomId: typeof payload.chatRoomId === 'string' ? payload.chatRoomId : '',
    },
  };

  event.waitUntil(self.registration.showNotification(String(payload.title || 'chatfxp.com').slice(0, 120), options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = (event.notification && event.notification.data) || {};
  const targetUrl = typeof data.url === 'string' && data.url.startsWith('/') ? data.url : '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          try {
            client.postMessage({
              type: 'CHATFXP_OPEN_NOTIFICATION',
              payload: data,
            });
          } catch {
            // ignore postMessage errors
          }
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    }),
  );
});
