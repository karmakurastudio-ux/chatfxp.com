import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { sendApiMessage } from '../services/apiClient';
import { readTtlCache, writeTtlCache } from '../services/ttlCache';

export interface DmMessageItem {
  id: string;
  sender: 'me' | 'them';
  text: string;
  imageUrl?: string;
  createdAt: number;
  read: boolean;
  edited?: boolean;
  failed?: boolean;
  errorMessage?: string;
  pending?: boolean;
}

export interface OpenDmWindow {
  uid: string;
  name: string;
  avatarUrl: string;
  city?: string;
  isOnline: boolean;
  minimized: boolean;
  unread: number;
  typing: boolean;
  messages: DmMessageItem[];
}

export interface OpenDmPayload {
  uid: string;
  name: string;
  avatarUrl?: string;
  city?: string;
  isOnline?: boolean;
  initialMessage?: string;
}

interface ChatContextValue {
  openDms: OpenDmWindow[];
  totalUnread: number;
  activeVerticalRoomId: string;
  mobileDockOpen: boolean;
  setActiveVerticalRoomId: (roomId: string) => void;
  setMobileDockOpen: (open: boolean) => void;
  openDirectChat: (payload: OpenDmPayload) => void;
  closeDm: (uid: string) => void;
  toggleMinimizeDm: (uid: string) => void;
  markDmRead: (uid: string) => void;
  sendDmMessage: (uid: string, text: string, imageUrl?: string) => void;
  editDmMessage: (uid: string, msgId: string, newText: string) => void;
  deleteDmMessage: (uid: string, msgId: string) => void;
  retryDmMessage: (uid: string, msgId: string) => void;
}

const DM_CACHE_KEY = 'floating-dm-dock-v1';
const DM_TTL_MS = 14 * 24 * 60 * 60_000;
const MAX_OPEN_DMS = 3;

const ChatContext = createContext<ChatContextValue | null>(null);

const AUTO_REPLIES_HE = [
  'איזה כיף שכתבת! שמעתי שזה ממש חם היום בקהילה ✨',
  'מגניב לגמרי, בדיוק קראתי על זה בפיד!',
  'שלחתי לך תודה — נתעדכן בהמשך היום 😊',
  'רעיון מעולה! אבדוק ואחזור אליך עוד רגע.',
];

export function ChatProvider({ children }: { children: ReactNode }) {
  const [openDms, setOpenDms] = useState<OpenDmWindow[]>(() => {
    const cached = readTtlCache<OpenDmWindow[]>(DM_CACHE_KEY)?.value;
    return Array.isArray(cached) ? cached.slice(0, MAX_OPEN_DMS) : [];
  });
  const [activeVerticalRoomId, setActiveVerticalRoomId] = useState<string>('forum');
  const [mobileDockOpen, setMobileDockOpen] = useState(false);
  const replyTimersRef = useRef<number[]>([]);

  useEffect(() => {
    writeTtlCache(DM_CACHE_KEY, openDms, DM_TTL_MS);
  }, [openDms]);

  useEffect(() => {
    return () => {
      replyTimersRef.current.forEach((t) => window.clearTimeout(t));
      replyTimersRef.current = [];
    };
  }, []);

  const openDirectChat = useCallback((payload: OpenDmPayload) => {
    if (!payload.uid) return;
    setOpenDms((prev) => {
      const existing = prev.find((d) => d.uid === payload.uid);
      if (existing) {
        const nextMessages = payload.initialMessage
          ? [
              ...(existing.messages ?? []),
              {
                id: `msg-${Date.now()}`,
                sender: 'me' as const,
                text: payload.initialMessage,
                createdAt: Date.now(),
                read: true,
              },
            ]
          : existing.messages ?? [];
        return [
          ...prev.filter((d) => d.uid !== payload.uid),
          {
            ...existing,
            name: payload.name || existing.name,
            avatarUrl: payload.avatarUrl || existing.avatarUrl,
            minimized: false,
            unread: 0,
            messages: nextMessages,
          },
        ];
      }
      const welcomeMsgs: DmMessageItem[] = [
        {
          id: `welcome-${Date.now()}`,
          sender: 'them',
          text: `היי! כיף שפתחת שיחה עם ${payload.name} 👋`,
          createdAt: Date.now(),
          read: true,
        },
      ];
      if (payload.initialMessage) {
        welcomeMsgs.push({
          id: `init-${Date.now() + 1}`,
          sender: 'me',
          text: payload.initialMessage,
          createdAt: Date.now() + 1,
          read: true,
        });
      }
      const created: OpenDmWindow = {
        uid: payload.uid,
        name: payload.name,
        avatarUrl: payload.avatarUrl || '',
        city: payload.city,
        isOnline: payload.isOnline ?? true,
        minimized: false,
        unread: 0,
        typing: false,
        messages: welcomeMsgs,
      };
      const trimmed = prev.length >= MAX_OPEN_DMS ? prev.slice(prev.length - (MAX_OPEN_DMS - 1)) : prev;
      return [...trimmed, created];
    });
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setMobileDockOpen(true);
    }
  }, []);

  const closeDm = useCallback((uid: string) => {
    setOpenDms((prev) => prev.filter((d) => d.uid !== uid));
  }, []);

  const toggleMinimizeDm = useCallback((uid: string) => {
    setOpenDms((prev) =>
      prev.map((d) => (d.uid === uid ? { ...d, minimized: !d.minimized, unread: d.minimized ? 0 : d.unread } : d)),
    );
  }, []);

  const markDmRead = useCallback((uid: string) => {
    setOpenDms((prev) => prev.map((d) => (d.uid === uid ? { ...d, unread: 0 } : d)));
  }, []);

  const dispatchDmSend = useCallback((uid: string, msgId: string, clean: string, imageUrl?: string) => {
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    if (isOffline && !uid.startsWith('sim-')) {
      setOpenDms((prev) =>
        prev.map((d) =>
          d.uid === uid
            ? {
                ...d,
                messages: d.messages.map((m) =>
                  m.id === msgId
                    ? { ...m, failed: true, pending: false, errorMessage: 'אין חיבור לרשת — לחץ לנסות שוב' }
                    : m,
                ),
              }
            : d,
        ),
      );
      return;
    }

    // Lightweight typing/read-receipt simulation for responsive DM experience on community profiles
    if (uid.startsWith('sim-')) {
      const typingTimer = window.setTimeout(() => {
        setOpenDms((prev) =>
          prev.map((d) =>
            d.uid === uid
              ? {
                  ...d,
                  typing: true,
                  messages: d.messages.map((m) =>
                    m.id === msgId ? { ...m, read: true, pending: false, failed: false } : m,
                  ),
                }
              : d,
          ),
        );
      }, 650);
      const replyTimer = window.setTimeout(() => {
        const replyText = AUTO_REPLIES_HE[Math.floor(Math.random() * AUTO_REPLIES_HE.length)];
        setOpenDms((prev) =>
          prev.map((d) =>
            d.uid === uid
              ? {
                  ...d,
                  typing: false,
                  unread: d.minimized ? d.unread + 1 : 0,
                  messages: [
                    ...(d.messages ?? []),
                    {
                      id: `reply-${Date.now()}`,
                      sender: 'them' as const,
                      text: replyText,
                      createdAt: Date.now(),
                      read: true,
                    },
                  ].slice(-80),
                }
              : d,
          ),
        );
      }, 1900);
      replyTimersRef.current.push(typingTimer, replyTimer);
    }

    // Sync to Cloudflare Worker /api/messages when API session is active
    const hasApiSession =
      typeof window !== 'undefined' &&
      Boolean(
        window.localStorage.getItem('chatfxp_api_token') ||
          window.localStorage.getItem('cf_auth_token') ||
          window.localStorage.getItem('chatfxp-auth-token'),
      );
    void sendApiMessage({
      threadId: `dm:${uid}`,
      roomType: 'dm',
      recipientId: uid,
      body: clean || (imageUrl ? '[image]' : ''),
    })
      .then((ok) => {
        if (!ok && hasApiSession && !uid.startsWith('sim-')) {
          setOpenDms((prev) =>
            prev.map((d) =>
              d.uid === uid
                ? {
                    ...d,
                    messages: d.messages.map((m) =>
                      m.id === msgId
                        ? { ...m, failed: true, pending: false, errorMessage: 'השליחה נכשלה — לחץ לנסות שוב' }
                        : m,
                    ),
                  }
                : d,
            ),
          );
        } else {
          setOpenDms((prev) =>
            prev.map((d) =>
              d.uid === uid
                ? {
                    ...d,
                    messages: d.messages.map((m) =>
                      m.id === msgId ? { ...m, pending: false, failed: false } : m,
                    ),
                  }
                : d,
            ),
          );
        }
      })
      .catch(() => {
        if (!uid.startsWith('sim-')) {
          setOpenDms((prev) =>
            prev.map((d) =>
              d.uid === uid
                ? {
                    ...d,
                    messages: d.messages.map((m) =>
                      m.id === msgId
                        ? { ...m, failed: true, pending: false, errorMessage: 'תקלה זמנית — נסה שוב' }
                        : m,
                    ),
                  }
                : d,
            ),
          );
        }
      });
  }, []);

  const sendDmMessage = useCallback(
    (uid: string, text: string, imageUrl?: string) => {
      const clean = text.trim();
      if (!clean && !imageUrl) return;
      const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setOpenDms((prev) =>
        prev.map((d) =>
          d.uid === uid
            ? {
                ...d,
                minimized: false,
                unread: 0,
                messages: [
                  ...(d.messages ?? []),
                  {
                    id: msgId,
                    sender: 'me' as const,
                    text: clean,
                    imageUrl,
                    createdAt: Date.now(),
                    read: false,
                    pending: !uid.startsWith('sim-'),
                    failed: false,
                  },
                ].slice(-80),
              }
            : d,
        ),
      );
      dispatchDmSend(uid, msgId, clean, imageUrl);
    },
    [dispatchDmSend],
  );

  const editDmMessage = useCallback((uid: string, msgId: string, newText: string) => {
    const clean = newText.trim();
    if (!clean) return;
    setOpenDms((prev) =>
      prev.map((d) =>
        d.uid === uid
          ? {
              ...d,
              messages: d.messages.map((m) =>
                m.id === msgId && m.sender === 'me' ? { ...m, text: clean, edited: true } : m,
              ),
            }
          : d,
      ),
    );
  }, []);

  const deleteDmMessage = useCallback((uid: string, msgId: string) => {
    setOpenDms((prev) =>
      prev.map((d) =>
        d.uid === uid ? { ...d, messages: d.messages.filter((m) => m.id !== msgId) } : d,
      ),
    );
  }, []);

  const retryDmMessage = useCallback(
    (uid: string, msgId: string) => {
      const targetDm = openDms.find((d) => d.uid === uid);
      const targetMsg = targetDm?.messages.find((m) => m.id === msgId);
      if (!targetMsg) return;
      setOpenDms((prev) =>
        prev.map((d) =>
          d.uid === uid
            ? {
                ...d,
                messages: d.messages.map((m) =>
                  m.id === msgId ? { ...m, failed: false, pending: true, errorMessage: undefined } : m,
                ),
              }
            : d,
        ),
      );
      dispatchDmSend(uid, msgId, targetMsg.text, targetMsg.imageUrl);
    },
    [openDms, dispatchDmSend],
  );

  const totalUnread = useMemo(
    () => openDms.reduce((acc, d) => acc + (d.unread || 0), 0),
    [openDms],
  );

  const value = useMemo<ChatContextValue>(
    () => ({
      openDms,
      totalUnread,
      activeVerticalRoomId,
      mobileDockOpen,
      setActiveVerticalRoomId,
      setMobileDockOpen,
      openDirectChat,
      closeDm,
      toggleMinimizeDm,
      markDmRead,
      sendDmMessage,
      editDmMessage,
      deleteDmMessage,
      retryDmMessage,
    }),
    [
      openDms,
      totalUnread,
      activeVerticalRoomId,
      mobileDockOpen,
      openDirectChat,
      closeDm,
      toggleMinimizeDm,
      markDmRead,
      sendDmMessage,
      editDmMessage,
      deleteDmMessage,
      retryDmMessage,
    ],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChatContext(): ChatContextValue {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error('useChatContext must be used inside ChatProvider');
  }
  return ctx;
}
