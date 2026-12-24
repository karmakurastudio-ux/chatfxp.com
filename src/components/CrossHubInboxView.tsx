import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Bell,
  Check,
  CheckCheck,
  ChevronLeft,
  Heart,
  Inbox,
  Keyboard,
  MessageCircle,
  Reply,
  Search,
  Send,
  SlidersHorizontal,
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

type InboxScope = 'all' | 'current';
type InboxTopicTab = 'all' | 'unread' | 'dms' | 'activity' | 'archived';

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

const TOPIC_TABS: Array<{ id: InboxTopicTab; labelHe: string }> = [
  { id: 'all', labelHe: 'הכל' },
  { id: 'unread', labelHe: 'לא נקראו' },
  { id: 'dms', labelHe: 'פרטיות' },
  { id: 'activity', labelHe: 'התראות' },
  { id: 'archived', labelHe: 'ארכיון' },
];

interface SwipeRowProps {
  onSwipeRead?: () => void;
  onSwipeArchive?: () => void;
  archiveLabel?: string;
  isArchived?: boolean;
  isFocused?: boolean;
  className?: string;
  children: React.ReactNode;
}

function SwipeTriageRow({
  onSwipeRead,
  onSwipeArchive,
  archiveLabel = 'ארכיון',
  isArchived = false,
  isFocused = false,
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
      {/* Revealed background actions */}
      {offsetX > 6 && onSwipeRead && (
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 right-0 bg-[#0f5e43] text-white flex items-center justify-end px-5 text-xs font-bold gap-1.5"
        >
          <Check className="w-4 h-4" />
          <span>סמן כנקרא</span>
        </div>
      )}
      {offsetX < -6 && onSwipeArchive && (
        <div
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 right-0 text-white flex items-center justify-start px-5 text-xs font-bold gap-1.5 ${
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
        className={`relative bg-white dark:bg-slate-900 ${
          isFocused ? 'ring-2 ring-inset ring-[#0f5e43]/70 dark:ring-emerald-400/70' : ''
        } ${className}`}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Focused Cross-Subdomain Inbox View (accessible from the Floating Bottom Tab Bar).
 * Includes slide-out mobile filters, topic tabs, swipe triage (read / archive),
 * inline quick reply, and full keyboard navigation (J/K, Enter, R, E, A, /, [, ], ?).
 */
export function CrossHubInboxView({
  activeSubsite,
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
  const [scope, setScope] = useState<InboxScope>('all');
  const [topicTab, setTopicTab] = useState<InboxTopicTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [archivedIds, setArchivedIds] = useState<string[]>(loadArchivedIds);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const [replyingRoomId, setReplyingRoomId] = useState<string | null>(null);
  const [roomReplyDraft, setRoomReplyDraft] = useState('');
  const [replyingNotifId, setReplyingNotifId] = useState<string | null>(null);
  const [notifReplyDraft, setNotifReplyDraft] = useState('');
  const [justSentKey, setJustSentKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; undoId?: string; undoAction?: 'unarchive' | 'archive' } | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeHub = useMemo(() => getPortalHubById(activeSubsite), [activeSubsite]);
  const archivedSet = useMemo(() => new Set(archivedIds), [archivedIds]);
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const showToast = useCallback(
    (text: string, undoId?: string, undoAction?: 'unarchive' | 'archive') => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ text, undoId, undoAction });
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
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

  const scopedNotifications = useMemo(() => {
    const base = scope === 'all' ? notifications : notifications.filter((n) => n.subsite === activeSubsite);
    if (!normalizedQuery) return base;
    return base.filter(
      (n) =>
        n.postTitle.toLowerCase().includes(normalizedQuery) ||
        n.authorName.toLowerCase().includes(normalizedQuery) ||
        n.previewText.toLowerCase().includes(normalizedQuery),
    );
  }, [notifications, scope, activeSubsite, normalizedQuery]);

  const filteredNotifications = useMemo(() => {
    if (topicTab === 'dms') return [];
    if (topicTab === 'archived') return scopedNotifications.filter((n) => archivedSet.has(n.id));
    const nonArchived = scopedNotifications.filter((n) => !archivedSet.has(n.id));
    if (topicTab === 'unread') return nonArchived.filter((n) => !n.read);
    return nonArchived;
  }, [scopedNotifications, topicTab, archivedSet]);

  const filteredDirectRooms = useMemo(() => {
    if (topicTab === 'activity' || topicTab === 'archived') return [];
    const base = scope === 'all' ? directRooms : [];
    const unreadFiltered =
      topicTab === 'unread' ? base.filter((r) => Math.max(0, unreadCountByRoom[r.id] || 0) > 0) : base;
    if (!normalizedQuery) return unreadFiltered;
    return unreadFiltered.filter(
      (r) =>
        r.name.toLowerCase().includes(normalizedQuery) ||
        (r.lastMessageText || '').toLowerCase().includes(normalizedQuery),
    );
  }, [directRooms, scope, topicTab, unreadCountByRoom, normalizedQuery]);

  const showDatingMatches =
    topicTab === 'all' &&
    (scope === 'all' ||
      activeSubsite === 'dating' ||
      activeSubsite === 'shlish' ||
      activeSubsite === 'babylee');

  const currentHubUnreadCount = useMemo(
    () => notifications.filter((n) => !n.read && !archivedSet.has(n.id) && n.subsite === activeSubsite).length,
    [notifications, activeSubsite, archivedSet],
  );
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

  // Keep focusedIndex in bounds when list changes
  useEffect(() => {
    setFocusedIndex((prev) => {
      if (filteredNotifications.length === 0) return -1;
      if (prev >= filteredNotifications.length) return filteredNotifications.length - 1;
      return prev;
    });
  }, [filteredNotifications.length]);

  // Full keyboard navigation & shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        !!target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.key === 'Escape') {
        if (shortcutsOpen) {
          setShortcutsOpen(false);
          return;
        }
        if (mobileFilterOpen) {
          setMobileFilterOpen(false);
          return;
        }
        if (replyingRoomId || replyingNotifId) {
          setReplyingRoomId(null);
          setReplyingNotifId(null);
          return;
        }
        if (isTyping && target) {
          target.blur();
          return;
        }
        if (searchQuery) {
          setSearchQuery('');
        }
        return;
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }
      if (e.key === '[' || e.key === ']') {
        e.preventDefault();
        const idx = TOPIC_TABS.findIndex((t) => t.id === topicTab);
        const nextIdx =
          e.key === ']'
            ? (idx + 1) % TOPIC_TABS.length
            : (idx - 1 + TOPIC_TABS.length) % TOPIC_TABS.length;
        setTopicTab(TOPIC_TABS[nextIdx].id);
        setFocusedIndex(-1);
        return;
      }
      if (e.key === 'j' || e.key === 'J' || e.key === 'ArrowDown') {
        if (filteredNotifications.length === 0) return;
        e.preventDefault();
        setFocusedIndex((prev) => (prev < 0 ? 0 : Math.min(filteredNotifications.length - 1, prev + 1)));
        return;
      }
      if (e.key === 'k' || e.key === 'K' || e.key === 'ArrowUp') {
        if (filteredNotifications.length === 0) return;
        e.preventDefault();
        setFocusedIndex((prev) => (prev <= 0 ? 0 : prev - 1));
        return;
      }

      const activeNotif = focusedIndex >= 0 ? filteredNotifications[focusedIndex] : undefined;
      if (!activeNotif) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        onMarkNotificationRead?.(activeNotif.id);
        onOpenNotification(activeNotif);
      } else if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        if (!activeNotif.read) {
          onMarkNotificationRead?.(activeNotif.id);
          showToast('סומן כנקרא');
        }
      } else if (e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        toggleArchive(activeNotif.id);
      } else if ((e.key === 'r' || e.key === 'R') && onQuickReplyToPost && activeNotif.reason !== 'like-on-my-post') {
        e.preventDefault();
        setReplyingNotifId(activeNotif.id);
        setNotifReplyDraft('');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    shortcutsOpen,
    mobileFilterOpen,
    replyingRoomId,
    replyingNotifId,
    searchQuery,
    topicTab,
    filteredNotifications,
    focusedIndex,
    onMarkNotificationRead,
    onOpenNotification,
    onQuickReplyToPost,
    showToast,
    toggleArchive,
  ]);

  const reasonLabel = (reason: PortalNotification['reason']) => {
    if (reason === 'like-on-my-post') return 'אהב/ה את הפוסט שלך';
    if (reason === 'reply-to-my-post') return 'תגובה לפוסט שלך';
    if (reason === 'reply-to-followed') return 'תגובה בדיון במעקב';
    return 'פעילות בנושא במעקב';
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

  const activeFiltersCount =
    (scope === 'current' ? 1 : 0) + (topicTab !== 'all' ? 1 : 0) + (searchQuery.trim() ? 1 : 0);

  return (
    <section
      dir="rtl"
      aria-label="תיבת דואר והתראות"
      className="space-y-4 pb-24"
    >
      {/* Header, Search & Topic Tabs */}
      <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2.5 flex-wrap">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-slate-950 dark:text-white tracking-tight">
                תיבת דואר והתראות
              </h1>
              {totalUnread > 0 && (
                <span
                  aria-label={`${totalUnread} פריטים שלא נקראו`}
                  className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#0f5e43] text-white text-[11px] font-bold tabular-nums"
                >
                  {totalUnread > 99 ? '99+' : totalUnread}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              החלק ימינה לסימון כנקרא · שמאלה לארכיון · <span className="hidden sm:inline">מקשי J/K, / ו-? לקיצורים</span>
              <span className="sm:hidden">או לחץ לסינון מהיר</span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="sm:hidden min-h-[38px] px-3 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>סינון</span>
              {activeFiltersCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#0f5e43] text-white text-[10px] font-bold inline-flex items-center justify-center">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              title="קיצורי מקלדת (?)"
              aria-label="הצג קיצורי מקלדת"
              className="hidden sm:inline-flex min-h-[38px] px-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 items-center gap-1.5 cursor-pointer"
            >
              <Keyboard className="w-4 h-4" />
              <span className="font-mono text-[11px]">?</span>
            </button>

            {totalUnread > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="min-h-[38px] px-3 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <CheckCheck className="w-4 h-4" />
                <span className="hidden sm:inline">סמן הכל כנקרא</span>
                <span className="sm:hidden">נקרא</span>
              </button>
            )}
          </div>
        </div>

        {/* Desktop Search + Scope Switch */}
        <div className="hidden sm:grid sm:grid-cols-[1fr_auto] gap-2.5 items-center">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="חפש בהודעות ובהתראות... (לחץ / לחיפוש)"
              className="w-full h-10 pr-9 pl-8 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-transparent focus:border-[#0f5e43] dark:focus:border-emerald-400 focus:bg-white dark:focus:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="נקה חיפוש"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="סינון תיבת דואר לפי מתחם"
            className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90"
          >
            <button
              type="button"
              role="tab"
              aria-selected={scope === 'all'}
              onClick={() => setScope('all')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                scope === 'all'
                  ? 'bg-white dark:bg-slate-950 text-slate-950 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <span>כל המתחמים</span>
              {totalUnread > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#0f5e43] text-white text-[10px] font-bold tabular-nums inline-flex items-center justify-center">
                  {totalUnread > 99 ? '99+' : totalUnread}
                </span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={scope === 'current'}
              onClick={() => setScope('current')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                scope === 'current'
                  ? 'bg-white dark:bg-slate-950 text-slate-950 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <span className="truncate max-w-[110px]">{activeHub.labelHe}</span>
              {currentHubUnreadCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold tabular-nums inline-flex items-center justify-center">
                  {currentHubUnreadCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Topic Tabs */}
        <div
          role="tablist"
          aria-label="נושאי תיבת דואר"
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {TOPIC_TABS.map((tab) => {
            const active = topicTab === tab.id;
            const badge =
              tab.id === 'unread'
                ? totalUnread
                : tab.id === 'dms'
                  ? dmUnreadTotal
                  : tab.id === 'archived'
                    ? archivedCount
                    : 0;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTopicTab(tab.id);
                  setFocusedIndex(-1);
                }}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0f5e43] text-white'
                    : 'bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <span>{tab.labelHe}</span>
                {badge > 0 && (
                  <span
                    className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold tabular-nums inline-flex items-center justify-center ${
                      active ? 'bg-white/20 text-white' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Guest Sign-In Prompt */}
      {!currentUid && (
        <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              התחבר עם Google לסנכרון מלא בין מכשירים
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              כאורח תוכל עדיין לקבל תגובות וצ׳אט חי מהקהילה ולהשיב ישירות מכאן.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequireLogin}
            className="min-h-[42px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            התחבר עם Google
          </button>
        </div>
      )}

      {/* Mutual Matches Strip */}
      {showDatingMatches && matchedProfiles.length > 0 && (
        <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800/80 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
            <Heart className="w-4 h-4 text-rose-500" />
            <span>התאמות הדדיות חדשות ({matchedProfiles.length})</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {matchedProfiles.map((profile) => (
              <div
                key={profile.uid}
                className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar src={profile.avatarUrl} name={profile.displayName} size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {profile.displayName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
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
                  className="min-h-[38px] px-3 rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  שלח הודעה
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Direct Chat Threads */}
      {filteredDirectRooms.length > 0 && (
        <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
              <MessageCircle className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
              <span>הודעות פרטיות ({filteredDirectRooms.length})</span>
            </div>
            {dmUnreadTotal > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#0f5e43] text-white text-[11px] font-bold tabular-nums">
                {dmUnreadTotal} חדש
              </span>
            )}
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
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
                  className={unread > 0 ? 'bg-emerald-50/55 dark:bg-emerald-950/20' : ''}
                >
                  <div className="px-4 py-3 flex items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenDirectRoom(room.id)}
                      className="flex-1 min-w-0 text-right flex items-center gap-2.5 cursor-pointer group"
                    >
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                          unread > 0 ? 'bg-[#0f5e43]' : 'bg-transparent'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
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
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {room.lastMessageText || 'שיחה פרטית פעילה'}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {room.lastMessageAt && (
                        <span className="hidden sm:inline text-[11px] text-slate-400 tabular-nums">
                          {formatHebrewTimeAgo(room.lastMessageAt)}
                        </span>
                      )}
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
                          className="min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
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
                      className="px-4 pb-3 flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={roomReplyDraft}
                        onChange={(e) => setRoomReplyDraft(e.target.value)}
                        placeholder={`תגובה מהירה ל${room.name}...`}
                        autoFocus
                        className="flex-1 min-h-[38px] px-3 rounded-xl bg-white dark:bg-slate-950 border border-emerald-300/80 dark:border-emerald-700/80 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/30"
                      />
                      <button
                        type="submit"
                        disabled={!roomReplyDraft.trim()}
                        className="min-h-[38px] px-3 rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>שלח</span>
                      </button>
                    </form>
                  )}
                </SwipeTriageRow>
              );
            })}
          </div>
        </div>
      )}

      {/* Notifications List with Swipe Triage & Keyboard Navigation */}
      {topicTab !== 'dms' && (
        <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
              {topicTab === 'archived' ? (
                <Archive className="w-4 h-4 text-amber-600" />
              ) : (
                <Bell className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
              )}
              <span>
                {topicTab === 'archived'
                  ? 'ארכיון התראות'
                  : scope === 'all'
                    ? 'התראות מכל המתחמים'
                    : `התראות במתחם ${activeHub.labelHe}`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {topicTab !== 'archived' && (scope === 'all' ? notifUnreadCount : currentHubUnreadCount) > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[11px] font-bold tabular-nums">
                  {scope === 'all' ? notifUnreadCount : currentHubUnreadCount} לא נקראו
                </span>
              )}
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {filteredNotifications.length}
              </span>
            </div>
          </div>

          {filteredNotifications.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 mx-auto flex items-center justify-center text-slate-400">
                <Inbox className="w-5 h-5" />
              </div>
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {topicTab === 'archived'
                  ? 'הארכיון ריק'
                  : topicTab === 'unread'
                    ? 'קראת הכל! אין התראות שלא נקראו'
                    : searchQuery.trim()
                      ? 'לא נמצאו התראות התואמות לחיפוש'
                      : scope === 'all'
                        ? 'תיבת ההתראות שלך נקייה כרגע'
                        : `אין התראות חדשות במתחם ${activeHub.labelHe}`}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                {searchQuery.trim()
                  ? 'נסה מילת חיפוש אחרת או נקה את הסינון.'
                  : 'החלק על כל התראה כדי לסמן כנקראת או להעביר לארכיון.'}
              </p>
              {(scope === 'current' || topicTab !== 'all' || searchQuery.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    setScope('all');
                    setTopicTab('all');
                    setSearchQuery('');
                  }}
                  className="mt-2 min-h-[38px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  אפס סינונים והצג הכל
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredNotifications.map((notif, idx) => {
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
                    isFocused={focusedIndex === idx}
                    archiveLabel={isArchived ? 'שחזר' : 'ארכיון'}
                    onSwipeRead={() => {
                      if (!notif.read) {
                        onMarkNotificationRead?.(notif.id);
                        showToast('סומן כנקרא');
                      }
                    }}
                    onSwipeArchive={() => toggleArchive(notif.id)}
                    className={`transition-colors ${
                      notif.read
                        ? 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                        : 'bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-50/80 dark:hover:bg-emerald-950/35'
                    }`}
                  >
                    <div
                      onMouseEnter={() => setFocusedIndex(idx)}
                      className="px-4 py-3 flex items-start justify-between gap-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onMarkNotificationRead?.(notif.id);
                          onOpenNotification(notif);
                        }}
                        className="flex-1 min-w-0 text-right flex items-start gap-3 cursor-pointer"
                      >
                        <div
                          className={`relative w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                            isLike
                              ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300'
                              : notif.read
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                                : 'bg-[#0f5e43] text-white'
                          }`}
                        >
                          {isLike ? (
                            <Heart className="w-4 h-4 fill-current" />
                          ) : (
                            <HubIcon className="w-4 h-4" />
                          )}
                          {!notif.read && (
                            <span
                              aria-hidden="true"
                              className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900"
                            />
                          )}
                        </div>
                        <div className="min-w-0 space-y-1">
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

                      <div className="flex items-center gap-1 shrink-0 pt-1">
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
                            className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 hover:border-emerald-400 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            {sentOk ? (
                              <>
                                <Check className="w-3 h-3 text-[#0f5e43]" />
                                <span>נשלח</span>
                              </>
                            ) : (
                              <>
                                <Reply className="w-3 h-3" />
                                <span className="hidden sm:inline">הגב מהיר</span>
                              </>
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleArchive(notif.id)}
                          title={isArchived ? 'שחזר מהארכיון (A)' : 'העבר לארכיון (A)'}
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
                        className="px-4 pb-3 pr-16 flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={notifReplyDraft}
                          onChange={(e) => setNotifReplyDraft(e.target.value)}
                          placeholder={`הגב ל${notif.authorName} על הפוסט...`}
                          autoFocus
                          className="flex-1 min-h-[38px] px-3 rounded-xl bg-white dark:bg-slate-950 border border-emerald-300/80 dark:border-emerald-700/80 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/30"
                        />
                        <button
                          type="submit"
                          disabled={!notifReplyDraft.trim()}
                          className="min-h-[38px] px-3 rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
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
        </div>
      )}

      {/* Slide-out Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="סינון תיבת דואר"
          className="fixed inset-0 z-50 sm:hidden bg-black/50 flex justify-end"
          onClick={() => setMobileFilterOpen(false)}
        >
          <aside
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            className="w-[86vw] max-w-[340px] h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between shadow-2xl"
          >
            <div className="p-4 space-y-5 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="text-base font-bold text-slate-950 dark:text-white">סינון וחיפוש</h2>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  aria-label="סגור סינון"
                  className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">חיפוש מהיר</label>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="שם, כותרת או הודעה..."
                  className="w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/40"
                />
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-600 dark:text-slate-300">טווח מתחמים</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setScope('all')}
                    className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                      scope === 'all'
                        ? 'bg-[#0f5e43] text-white border-[#0f5e43]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    כל המתחמים
                  </button>
                  <button
                    type="button"
                    onClick={() => setScope('current')}
                    className={`min-h-[40px] px-2 rounded-xl text-xs font-bold border truncate ${
                      scope === 'current'
                        ? 'bg-[#0f5e43] text-white border-[#0f5e43]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {activeHub.labelHe}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-600 dark:text-slate-300">סוג פריטים</div>
                <div className="flex flex-col gap-1.5">
                  {TOPIC_TABS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTopicTab(t.id)}
                      className={`min-h-[42px] px-3 rounded-xl text-xs font-bold text-right flex items-center justify-between border ${
                        topicTab === t.id
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-[#0f5e43] dark:text-emerald-300 border-[#0f5e43]/40'
                          : 'border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span>{t.labelHe}</span>
                      {topicTab === t.id && <Check className="w-4 h-4" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setScope('all');
                  setTopicTab('all');
                  setSearchQuery('');
                }}
                className="min-h-[42px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                אפס
              </button>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 min-h-[42px] rounded-xl bg-[#0f5e43] text-white text-xs font-bold"
              >
                הצג תוצאות ({filteredNotifications.length + filteredDirectRooms.length})
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Keyboard Shortcuts Reference Modal */}
      {shortcutsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="קיצורי מקלדת"
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => setShortcutsOpen(false)}
        >
          <div
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-950 dark:text-white inline-flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-[#0f5e43]" />
                <span>קיצורי מקלדת בתיבת הדואר</span>
              </h2>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                aria-label="סגור"
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <dl className="space-y-2 text-xs">
              {[
                ['J / ↓ · K / ↑', 'מעבר בין התראות'],
                ['Enter', 'פתח התראה מסומנת'],
                ['R', 'תגובה מהירה'],
                ['E', 'סמן כנקרא'],
                ['A', 'העבר לארכיון / שחזר'],
                ['[ / ]', 'החלף לשונית נושא'],
                ['/', 'פוקוס על חיפוש'],
                ['Esc', 'סגור חלון / נקה חיפוש'],
              ].map(([keys, desc]) => (
                <div key={keys} className="flex items-center justify-between gap-3">
                  <dt className="text-slate-600 dark:text-slate-300">{desc}</dt>
                  <dd dir="ltr" className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100">
                    {keys}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}

      {/* Triage Toast with Undo */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-bold shadow-xl flex items-center gap-3"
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
