import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Bell,
  Check,
  CheckCheck,
  ChevronLeft,
  Heart,
  MessageCircle,
  Reply,
  Search,
  Send,
  Undo2,
  X,
} from 'lucide-react';
import type { PortalNotification } from '../hooks/useFollowNotifications';
import { getPortalHubById } from '../config/portalHubs';
import type { ChatRoom, PublicProfile, SubsiteId } from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { UserAvatar } from './PortalLogo';

interface CrossHubInboxViewProps {
  activeSubsite: SubsiteId;
  currentUid: string | null;
  notifications: PortalNotification[];
  directRooms: ChatRoom[];
  matchedProfiles: PublicProfile[];
  unreadCountByRoom?: Record<string, number>;
  onMarkAllRead: () => void;
  onMarkNotificationRead?: (notifId: string) => void;
  onOpenNotification: (notif: PortalNotification) => void;
  onOpenDirectRoom: (roomId: string) => void;
  onStartDirectChat: (targetUid: string, targetName: string, prompt?: string) => void;
  onQuickReplyDirectRoom?: (roomId: string, text: string) => void;
  onQuickReplyToPost?: (notif: PortalNotification, text: string) => void;
  onRequireLogin: () => void;
}

type InboxTab = 'all' | 'dms' | 'activity' | 'archived';

const ARCHIVED_KEY = 'chatfxp-inbox-archived-v1';

function loadArchivedIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ARCHIVED_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveArchivedIds(ids: string[]) {
  try {
    window.localStorage.setItem(ARCHIVED_KEY, JSON.stringify(ids.slice(-200)));
  } catch {
    // ignore storage errors
  }
}

const PRIMARY_TABS: ReadonlyArray<{ id: Exclude<InboxTab, 'archived'>; labelHe: string }> = [
  { id: 'all', labelHe: 'הכל' },
  { id: 'dms', labelHe: 'פרטיות' },
  { id: 'activity', labelHe: 'התראות' },
];

interface SwipeRowProps {
  onSwipeRead?: () => void;
  onSwipeArchive?: () => void;
  archiveLabel?: string;
  isArchived?: boolean;
  className?: string;
  children: React.ReactNode;
}

function SwipeTriageRow({
  onSwipeRead,
  onSwipeArchive,
  archiveLabel = 'ארכיון',
  isArchived = false,
  className = '',
  children,
}: SwipeRowProps) {
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const lockingRef = useRef<'none' | 'h' | 'v'>('none');
  const [offsetX, setOffsetX] = useState(0);
  const [dragging, setDragging] = useState(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    startXRef.current = t.clientX;
    startYRef.current = t.clientY;
    lockingRef.current = 'none';
    setDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (startXRef.current === null || startYRef.current === null) return;
    const t = e.touches[0];
    if (!t) return;
    const dx = t.clientX - startXRef.current;
    const dy = t.clientY - startYRef.current;
    if (lockingRef.current === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      lockingRef.current = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
    }
    if (lockingRef.current !== 'h') return;
    const clamped = Math.max(onSwipeArchive ? -120 : 0, Math.min(onSwipeRead ? 120 : 0, dx));
    setOffsetX(clamped);
  };

  const handleTouchEnd = () => {
    const finalDx = offsetX;
    startXRef.current = null;
    startYRef.current = null;
    lockingRef.current = 'none';
    setDragging(false);
    setOffsetX(0);
    if (finalDx >= 68 && onSwipeRead) {
      onSwipeRead();
    } else if (finalDx <= -68 && onSwipeArchive) {
      onSwipeArchive();
    }
  };

  return (
    <div className="relative overflow-hidden">
      {offsetX > 6 && onSwipeRead && (
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 right-0 bg-[#0f5e43] text-white flex items-center justify-end px-4 text-xs font-bold gap-1.5"
        >
          <Check className="w-4 h-4" />
          <span>נקרא</span>
        </div>
      )}
      {offsetX < -6 && onSwipeArchive && (
        <div
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 right-0 text-white flex items-center justify-start px-4 text-xs font-bold gap-1.5 ${
            isArchived ? 'bg-sky-600' : 'bg-amber-600'
          }`}
        >
          {isArchived ? <ArchiveRestore className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
          <span>{archiveLabel}</span>
        </div>
      )}

      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={{
          transform: offsetX !== 0 ? `translate3d(${offsetX}px, 0, 0)` : undefined,
          transition: dragging ? 'none' : 'transform 180ms ease-out',
        }}
        className={`relative bg-white dark:bg-[#0d1e19] ${className}`}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Compact Message-First Cross-Hub Inbox View:
 * - Ultra-slim single-row header (Title + Unread badge + Search toggle icon + Mark-all-read icon)
 * - Clean 3-tab strip (`הכל` | `פרטיות` | `התראות`), always defaulting to `הכל`
 * - Subtle archive link tucked at the bottom of the list
 * - Immediate messages & notifications above the fold with comfortable bottom dock clearance
 */
export function CrossHubInboxView({
  activeSubsite: _activeSubsite,
  currentUid,
  notifications,
  directRooms,
  matchedProfiles,
  unreadCountByRoom = {},
  onMarkAllRead,
  onMarkNotificationRead,
  onOpenNotification,
  onOpenDirectRoom,
  onStartDirectChat,
  onQuickReplyDirectRoom,
  onQuickReplyToPost,
  onRequireLogin,
}: CrossHubInboxViewProps) {
  const [activeTab, setActiveTab] = useState<InboxTab>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [archivedIds, setArchivedIds] = useState<string[]>(loadArchivedIds);
  const [replyingRoomId, setReplyingRoomId] = useState<string | null>(null);
  const [roomReplyDraft, setRoomReplyDraft] = useState('');
  const [replyingNotifId, setReplyingNotifId] = useState<string | null>(null);
  const [notifReplyDraft, setNotifReplyDraft] = useState('');
  const [justSentKey, setJustSentKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    text: string;
    undoId?: string;
    undoAction?: 'unarchive' | 'archive';
  } | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const archivedSet = useMemo(() => new Set(archivedIds), [archivedIds]);
  const normalizedQuery = searchQuery.trim().toLowerCase();

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 30);
    }
  }, [searchOpen]);

  const showToast = useCallback(
    (text: string, undoId?: string, undoAction?: 'unarchive' | 'archive') => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ text, undoId, undoAction });
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const toggleArchive = useCallback(
    (id: string) => {
      setArchivedIds((prev) => {
        const isArch = prev.includes(id);
        const next = isArch ? prev.filter((x) => x !== id) : [...prev, id];
        saveArchivedIds(next);
        showToast(
          isArch ? 'שוחזר מהארכיון' : 'הועבר לארכיון',
          id,
          isArch ? 'archive' : 'unarchive',
        );
        return next;
      });
    },
    [showToast],
  );

  const filteredNotifications = useMemo(() => {
    if (activeTab === 'dms') return [];
    const base =
      activeTab === 'archived'
        ? notifications.filter((n) => archivedSet.has(n.id))
        : notifications.filter((n) => !archivedSet.has(n.id));
    if (!normalizedQuery) return base;
    return base.filter(
      (n) =>
        n.postTitle.toLowerCase().includes(normalizedQuery) ||
        n.authorName.toLowerCase().includes(normalizedQuery) ||
        n.previewText.toLowerCase().includes(normalizedQuery),
    );
  }, [notifications, activeTab, archivedSet, normalizedQuery]);

  const filteredDirectRooms = useMemo(() => {
    if (activeTab === 'activity' || activeTab === 'archived') return [];
    if (!normalizedQuery) return directRooms;
    return directRooms.filter(
      (r) =>
        r.name.toLowerCase().includes(normalizedQuery) ||
        (r.lastMessageText || '').toLowerCase().includes(normalizedQuery),
    );
  }, [directRooms, activeTab, normalizedQuery]);

  const notifUnreadCount = useMemo(
    () => notifications.filter((n) => !n.read && !archivedSet.has(n.id)).length,
    [notifications, archivedSet],
  );
  const dmUnreadTotal = useMemo(
    () => directRooms.reduce((acc, r) => acc + Math.max(0, unreadCountByRoom[r.id] || 0), 0),
    [directRooms, unreadCountByRoom],
  );
  const archivedCount = useMemo(
    () => notifications.filter((n) => archivedSet.has(n.id)).length,
    [notifications, archivedSet],
  );
  const totalUnread = notifUnreadCount + dmUnreadTotal;

  const reasonLabel = (reason: PortalNotification['reason']) => {
    if (reason === 'like-on-my-post') return 'אהב/ה את הפוסט שלך';
    if (reason === 'reply-to-my-post') return 'תגובה לפוסט שלך';
    if (reason === 'reply-to-followed') return 'תגובה בדיון במעקב';
    return 'פעילות חדשה';
  };

  const flashSent = (key: string) => {
    setJustSentKey(key);
    window.setTimeout(() => {
      setJustSentKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const submitRoomReply = (roomId: string) => {
    const clean = roomReplyDraft.trim();
    if (!clean || !onQuickReplyDirectRoom) return;
    onQuickReplyDirectRoom(roomId, clean);
    setRoomReplyDraft('');
    setReplyingRoomId(null);
    flashSent(`dm:${roomId}`);
  };

  const submitNotifReply = (notif: PortalNotification) => {
    const clean = notifReplyDraft.trim();
    if (!clean || !onQuickReplyToPost) return;
    onQuickReplyToPost(notif, clean);
    onMarkNotificationRead?.(notif.id);
    setNotifReplyDraft('');
    setReplyingNotifId(null);
    flashSent(`notif:${notif.id}`);
  };

  const isEmptyAll =
    activeTab === 'all' &&
    filteredDirectRooms.length === 0 &&
    filteredNotifications.length === 0 &&
    matchedProfiles.length === 0;
  const isEmptyDms = activeTab === 'dms' && filteredDirectRooms.length === 0;
  const isEmptyActivity = activeTab === 'activity' && filteredNotifications.length === 0;
  const isEmptyArchived = activeTab === 'archived' && filteredNotifications.length === 0;

  return (
    <section
      dir="rtl"
      aria-label="תיבת דואר"
      className="max-w-3xl mx-auto space-y-2.5 pb-28 md:pb-16"
    >
      {/* ── Ultra-Slim Single-Row Header + Simplified 3-Tab Strip ── */}
      <div className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-[#e2e5dc] dark:border-[#1c352c] px-3.5 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          {/* Right: Title + Unread Badge */}
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white tracking-tight truncate">
              {activeTab === 'archived' ? 'ארכיון דואר' : 'תיבת דואר'}
            </h1>
            {activeTab !== 'archived' && totalUnread > 0 && (
              <span
                aria-label={`${totalUnread} פריטים שלא נקראו`}
                className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#0f5e43] text-white text-[11px] font-bold tabular-nums shrink-0"
              >
                {totalUnread > 99 ? '99+' : totalUnread}
              </span>
            )}
          </div>

          {/* Left: Minimal Icon Buttons (Search toggle + Mark all read) */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSearchOpen((prev) => {
                  if (prev) setSearchQuery('');
                  return !prev;
                });
              }}
              aria-label="חיפוש בתיבת הדואר"
              aria-expanded={searchOpen}
              title="חיפוש"
              className={`w-9 h-9 rounded-xl inline-flex items-center justify-center transition-colors cursor-pointer ${
                searchOpen || searchQuery
                  ? 'bg-[#0f5e43]/12 dark:bg-emerald-500/20 text-[#0f5e43] dark:text-emerald-300'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#132922]'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                onMarkAllRead();
                showToast('כל ההודעות סומנו כנקראו');
              }}
              disabled={totalUnread === 0}
              aria-label="סמן הכל כנקרא"
              title="סמן הכל כנקרא"
              className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#132922] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Collapsible Search Input (Only shown when Search icon is clicked) */}
        {searchOpen && (
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="חיפוש בהודעות ובהתראות..."
              className="w-full h-9 pr-8.5 pl-8 rounded-xl bg-[#f3f5f0] dark:bg-[#132922] border border-transparent focus:border-[#0f5e43] dark:focus:border-emerald-400 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="נקה חיפוש"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Single Slim 3-Tab Strip: הכל | פרטיות | התראות */}
        <div
          role="tablist"
          aria-label="סינון תיבת דואר"
          className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#f2f4ef] dark:bg-[#10241d]"
        >
          {PRIMARY_TABS.map((tab) => {
            const active = activeTab === tab.id;
            const count =
              tab.id === 'dms' ? dmUnreadTotal : tab.id === 'activity' ? notifUnreadCount : 0;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`h-8 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#0b1a15] text-[#0f5e43] dark:text-emerald-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <span>{tab.labelHe}</span>
                {count > 0 && (
                  <span className="min-w-[16px] h-4 px-1 rounded-full bg-[#0f5e43] text-white text-[10px] font-bold tabular-nums inline-flex items-center justify-center">
                    {count > 99 ? '99+' : count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Slim Archive Banner when viewing archived items */}
      {activeTab === 'archived' && (
        <div className="flex items-center justify-between px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Archive className="w-3.5 h-3.5 text-amber-600" />
            <span>פריטים בארכיון ({filteredNotifications.length})</span>
          </span>
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className="font-bold text-[#0f5e43] dark:text-emerald-400 hover:underline cursor-pointer"
          >
            חזרה להודעות פעילות
          </button>
        </div>
      )}

      {/* ── Immediate Message List Above the Fold ── */}
      {isEmptyAll || isEmptyDms || isEmptyActivity || isEmptyArchived ? (
        <div className="rounded-2xl bg-white/90 dark:bg-[#0d1e19]/90 border border-[#e2e5dc] dark:border-[#1c352c] px-4 py-6 text-center">
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {searchQuery.trim()
              ? 'לא נמצאו הודעות התואמות לחיפוש.'
              : activeTab === 'archived'
                ? 'אין פריטים בארכיון כרגע.'
                : activeTab === 'dms'
                  ? 'אין הודעות פרטיות כרגע.'
                  : activeTab === 'activity'
                    ? 'אין התראות חדשות כרגע.'
                    : 'תיבת הדואר שלך נקייה כרגע.'}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-[#e2e5dc] dark:border-[#1c352c] overflow-hidden divide-y divide-slate-100 dark:divide-[#1a332a]">
          {/* Mutual Matches (only in הכל, compact inline rows) */}
          {activeTab === 'all' &&
            matchedProfiles.map((profile) => (
              <div
                key={`match-${profile.uid}`}
                className="px-3.5 py-2.5 flex items-center justify-between gap-2.5 bg-rose-50/35 dark:bg-rose-950/15"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserAvatar src={profile.avatarUrl} name={profile.displayName} size="sm" />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0" />
                      <span>{profile.displayName}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      התאמה הדדית · {profile.city}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onStartDirectChat(
                      profile.uid,
                      profile.displayName,
                      'היי! איזה כיף שיש לנו התאמה ב-chatfxp 👋',
                    )
                  }
                  className="h-8 px-3 rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  שלח הודעה
                </button>
              </div>
            ))}

          {/* Direct Message Threads */}
          {filteredDirectRooms.map((room) => {
            const unread = Math.max(0, unreadCountByRoom[room.id] || 0);
            const isReplying = replyingRoomId === room.id;
            const sentOk = justSentKey === `dm:${room.id}`;

            return (
              <SwipeTriageRow
                key={room.id}
                onSwipeRead={() => {
                  onOpenDirectRoom(room.id);
                  showToast(`נפתחה שיחה עם ${room.name}`);
                }}
                className={unread > 0 ? 'bg-emerald-50/50 dark:bg-emerald-950/20' : ''}
              >
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenDirectRoom(room.id)}
                    className="flex-1 min-w-0 text-right flex items-center gap-2.5 cursor-pointer"
                  >
                    <div className="relative w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#0f5e43] dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <MessageCircle className="w-4 h-4" />
                      {unread > 0 && (
                        <span
                          aria-hidden="true"
                          className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#0f5e43] ring-2 ring-white dark:ring-[#0d1e19]"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-sm truncate ${
                            unread > 0
                              ? 'font-bold text-slate-950 dark:text-white'
                              : 'font-semibold text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {room.name}
                        </span>
                        {unread > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#0f5e43] text-white text-[10px] font-bold tabular-nums inline-flex items-center justify-center shrink-0">
                            {unread}
                          </span>
                        )}
                        {room.lastMessageAt && (
                          <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                            · {formatHebrewTimeAgo(room.lastMessageAt)}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {room.lastMessageText || 'שיחה פרטית פעילה'}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {onQuickReplyDirectRoom && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isReplying) {
                            setReplyingRoomId(null);
                          } else {
                            setReplyingRoomId(room.id);
                            setRoomReplyDraft('');
                          }
                        }}
                        className="h-8 px-2.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-[#132922] hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        {sentOk ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#0f5e43]" />
                            <span>נשלח</span>
                          </>
                        ) : (
                          <>
                            <Reply className="w-3.5 h-3.5" />
                            <span>השב</span>
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenDirectRoom(room.id)}
                      aria-label={`פתח שיחה עם ${room.name}`}
                      className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isReplying && onQuickReplyDirectRoom && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      submitRoomReply(room.id);
                    }}
                    className="px-3.5 pb-2.5 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={roomReplyDraft}
                      onChange={(e) => setRoomReplyDraft(e.target.value)}
                      placeholder={`תגובה מהירה ל${room.name}...`}
                      autoFocus
                      className="flex-1 h-9 px-3 rounded-xl bg-[#f3f5f0] dark:bg-[#132922] border border-emerald-300/70 dark:border-emerald-700/70 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/30"
                    />
                    <button
                      type="submit"
                      disabled={!roomReplyDraft.trim()}
                      className="h-9 px-3 rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>שלח</span>
                    </button>
                  </form>
                )}
              </SwipeTriageRow>
            );
          })}

          {/* Notifications */}
          {filteredNotifications.map((notif) => {
            const hub = getPortalHubById(notif.subsite);
            const HubIcon = hub.icon;
            const isLike = notif.reason === 'like-on-my-post';
            const isReplying = replyingNotifId === notif.id;
            const isArchived = archivedSet.has(notif.id);
            const sentOk = justSentKey === `notif:${notif.id}`;

            return (
              <SwipeTriageRow
                key={notif.id}
                isArchived={isArchived}
                archiveLabel={isArchived ? 'שחזר' : 'ארכיון'}
                onSwipeRead={() => {
                  if (!notif.read) {
                    onMarkNotificationRead?.(notif.id);
                    showToast('סומן כנקרא');
                  }
                }}
                onSwipeArchive={() => toggleArchive(notif.id)}
                className={
                  notif.read
                    ? 'hover:bg-slate-50/70 dark:hover:bg-[#11261f]/60'
                    : 'bg-emerald-50/45 dark:bg-emerald-950/20 hover:bg-emerald-50/75 dark:hover:bg-emerald-950/35'
                }
              >
                <div className="px-3.5 py-2.5 flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onMarkNotificationRead?.(notif.id);
                      onOpenNotification(notif);
                    }}
                    className="flex-1 min-w-0 text-right flex items-start gap-2.5 cursor-pointer"
                  >
                    <div
                      className={`relative w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        isLike
                          ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300'
                          : notif.read
                            ? 'bg-slate-100 dark:bg-[#132922] text-slate-500 dark:text-slate-400'
                            : 'bg-[#0f5e43] text-white'
                      }`}
                    >
                      {isLike ? (
                        <Heart className="w-4 h-4 fill-current" />
                      ) : HubIcon ? (
                        <HubIcon className="w-4 h-4" />
                      ) : (
                        <Bell className="w-4 h-4" />
                      )}
                      {!notif.read && (
                        <span
                          aria-hidden="true"
                          className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#0d1e19]"
                        />
                      )}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {hub.labelHe}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={isLike ? 'text-rose-600 dark:text-rose-300 font-medium' : ''}>
                          {reasonLabel(notif.reason)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatHebrewTimeAgo(new Date(notif.createdAtMs).toISOString())}
                        </span>
                      </div>
                      <div
                        className={`text-sm line-clamp-1 ${
                          notif.read
                            ? 'font-medium text-slate-800 dark:text-slate-200'
                            : 'font-bold text-slate-950 dark:text-white'
                        }`}
                      >
                        {notif.postTitle}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                        <span className="font-semibold">{notif.authorName}:</span>{' '}
                        {notif.previewText}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0 pt-0.5">
                    {onQuickReplyToPost && !isLike && !isArchived && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isReplying) {
                            setReplyingNotifId(null);
                          } else {
                            setReplyingNotifId(notif.id);
                            setNotifReplyDraft('');
                          }
                        }}
                        className="h-8 px-2 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-[#132922] hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        {sentOk ? (
                          <>
                            <Check className="w-3 h-3 text-[#0f5e43]" />
                            <span>נשלח</span>
                          </>
                        ) : (
                          <>
                            <Reply className="w-3 h-3" />
                            <span className="hidden sm:inline">הגב</span>
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleArchive(notif.id)}
                      title={isArchived ? 'שחזר מהארכיון' : 'העבר לארכיון'}
                      aria-label={isArchived ? 'שחזר מהארכיון' : 'העבר לארכיון'}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors cursor-pointer"
                    >
                      {isArchived ? <ArchiveRestore className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onMarkNotificationRead?.(notif.id);
                        onOpenNotification(notif);
                      }}
                      aria-label="פתח פוסט"
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isReplying && onQuickReplyToPost && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      submitNotifReply(notif);
                    }}
                    className="px-3.5 pb-2.5 pr-14 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={notifReplyDraft}
                      onChange={(e) => setNotifReplyDraft(e.target.value)}
                      placeholder={`הגב ל${notif.authorName}...`}
                      autoFocus
                      className="flex-1 h-9 px-3 rounded-xl bg-[#f3f5f0] dark:bg-[#132922] border border-emerald-300/70 dark:border-emerald-700/70 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/30"
                    />
                    <button
                      type="submit"
                      disabled={!notifReplyDraft.trim()}
                      className="h-9 px-3 rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>פרסם</span>
                    </button>
                  </form>
                )}
              </SwipeTriageRow>
            );
          })}
        </div>
      )}

      {/* Subtle Footer Row: Compact Archive Link + Lightweight Guest Sign-In */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
        {activeTab === 'archived' ? (
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className="inline-flex items-center gap-1.5 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
          >
            <span>חזרה לכל ההודעות</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActiveTab('archived')}
            className="inline-flex items-center gap-1.5 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
          >
            <Archive className="w-3.5 h-3.5" />
            <span>ארכיון{archivedCount > 0 ? ` (${archivedCount})` : ''}</span>
          </button>
        )}

        {!currentUid && (
          <button
            type="button"
            onClick={onRequireLogin}
            className="font-semibold text-[#0f5e43] dark:text-emerald-400 hover:underline cursor-pointer"
          >
            התחבר לסנכרון הודעות בין מכשירים
          </button>
        )}
      </div>

      {/* Undo Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-bold shadow-xl flex items-center gap-3"
        >
          <span>{toast.text}</span>
          {toast.undoId && (
            <button
              type="button"
              onClick={() => {
                const id = toast.undoId!;
                setArchivedIds((prev) => {
                  const next =
                    toast.undoAction === 'unarchive'
                      ? prev.filter((x) => x !== id)
                      : prev.includes(id)
                        ? prev
                        : [...prev, id];
                  saveArchivedIds(next);
                  return next;
                });
                setToast(null);
              }}
              className="inline-flex items-center gap-1 text-emerald-300 dark:text-[#0f5e43] hover:underline cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>בטל</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
