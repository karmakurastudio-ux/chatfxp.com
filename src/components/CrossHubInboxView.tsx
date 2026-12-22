import { useMemo, useState } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  ChevronLeft,
  Heart,
  Inbox,
  MessageCircle,
  Reply,
  Send,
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

/**
 * Focused Cross-Subdomain Inbox View (accessible from the Floating Bottom Tab Bar).
 * Displays clear unread badges across direct threads and community reactions, plus
 * inline quick reply without forcing a context jump out of Inbox.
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
  const [replyingRoomId, setReplyingRoomId] = useState<string | null>(null);
  const [roomReplyDraft, setRoomReplyDraft] = useState('');
  const [replyingNotifId, setReplyingNotifId] = useState<string | null>(null);
  const [notifReplyDraft, setNotifReplyDraft] = useState('');
  const [justSentKey, setJustSentKey] = useState<string | null>(null);

  const activeHub = useMemo(() => getPortalHubById(activeSubsite), [activeSubsite]);

  const filteredNotifications = useMemo(() => {
    if (scope === 'all') return notifications;
    return notifications.filter((n) => n.subsite === activeSubsite);
  }, [notifications, scope, activeSubsite]);

  const showDatingMatches =
    scope === 'all' ||
    activeSubsite === 'dating' ||
    activeSubsite === 'shlish' ||
    activeSubsite === 'babylee';

  const currentHubUnreadCount = useMemo(
    () => notifications.filter((n) => !n.read && n.subsite === activeSubsite).length,
    [notifications, activeSubsite],
  );
  const notifUnreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );
  const dmUnreadTotal = useMemo(
    () => directRooms.reduce((acc, r) => acc + Math.max(0, unreadCountByRoom[r.id] || 0), 0),
    [directRooms, unreadCountByRoom],
  );
  const totalUnread = notifUnreadCount + dmUnreadTotal;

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

  return (
    <section
      dir="rtl"
      aria-label="תיבת דואר והתראות"
      className="space-y-4 pb-24"
    >
      {/* Header & All Hubs / Current Hub Filter */}
      <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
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
              מסונכרן בזמן אמת לכל מתחמי chatfxp.com · השב ישירות מהתיבה
            </p>
          </div>

          {totalUnread > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              <span>סמן הכל כנקרא</span>
            </button>
          )}
        </div>

        {/* Segmented Scope Filter: All Hubs vs Current Hub */}
        <div
          role="tablist"
          aria-label="סינון תיבת דואר לפי מתחם"
          className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90"
        >
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'all'}
            onClick={() => setScope('all')}
            className={`min-h-[40px] px-3 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              scope === 'all'
                ? 'bg-white dark:bg-slate-950 text-slate-950 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <span>כל המתחמים</span>
            {totalUnread > 0 ? (
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#0f5e43] text-white text-[11px] font-bold tabular-nums inline-flex items-center justify-center">
                {totalUnread > 99 ? '99+' : totalUnread}
              </span>
            ) : (
              <span className="font-mono tabular-nums text-[11px] opacity-65">
                ({notifications.length})
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={scope === 'current'}
            onClick={() => setScope('current')}
            className={`min-h-[40px] px-3 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              scope === 'current'
                ? 'bg-white dark:bg-slate-950 text-slate-950 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <span className="truncate">{activeHub.labelHe}</span>
            {currentHubUnreadCount > 0 ? (
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[11px] font-bold tabular-nums inline-flex items-center justify-center">
                {currentHubUnreadCount}
              </span>
            ) : (
              <span className="font-mono tabular-nums text-[11px] opacity-65">
                ({filteredNotifications.length})
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Guest Sign-In Prompt for Cross-Subdomain Sync */}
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

      {/* Mutual Matches Strip (Dating / Shlish / Babylee) */}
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
                  <UserAvatar
                    src={profile.avatarUrl}
                    name={profile.displayName}
                    size="sm"
                  />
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

      {/* Direct Chat Threads (All Hubs) with Unread Badges & Inline Quick Reply */}
      {scope === 'all' && directRooms.length > 0 && (
        <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
              <MessageCircle className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
              <span>הודעות פרטיות ({directRooms.length})</span>
            </div>
            {dmUnreadTotal > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#0f5e43] text-white text-[11px] font-bold tabular-nums">
                {dmUnreadTotal} חדש
              </span>
            )}
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {directRooms.map((room) => {
              const unread = Math.max(0, unreadCountByRoom[room.id] || 0);
              const isReplying = replyingRoomId === room.id;
              const sentOk = justSentKey === `dm:${room.id}`;

              return (
                <div
                  key={room.id}
                  className={`transition-colors ${
                    unread > 0 ? 'bg-emerald-50/55 dark:bg-emerald-950/20' : ''
                  }`}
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
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Community Likes, Replies & Notifications with Inline Quick Reply */}
      <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
            <Bell className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
            <span>
              {scope === 'all'
                ? 'התראות מכל המתחמים'
                : `התראות במתחם ${activeHub.labelHe}`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {(scope === 'all' ? notifUnreadCount : currentHubUnreadCount) > 0 && (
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
              {scope === 'all'
                ? 'תיבת ההתראות שלך נקייה כרגע'
                : `אין התראות חדשות במתחם ${activeHub.labelHe}`}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
              פרסם פוסט או עקוב אחרי דיונים — 50 חברי הקהילה יגיבו וישלחו לייקים בזמן אמת.
            </p>
            {scope === 'current' && notifications.length > 0 && (
              <button
                type="button"
                onClick={() => setScope('all')}
                className="mt-2 min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                הצג התראות מכל המתחמים ({notifications.length})
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredNotifications.map((notif) => {
              const hub = getPortalHubById(notif.subsite);
              const HubIcon = hub.icon;
              const isLike = notif.reason === 'like-on-my-post';
              const isReplying = replyingNotifId === notif.id;
              const sentOk = justSentKey === `notif:${notif.id}`;

              return (
                <div
                  key={notif.id}
                  className={`transition-colors ${
                    notif.read
                      ? 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                      : 'bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-50/80 dark:hover:bg-emerald-950/35'
                  }`}
                >
                  <div className="px-4 py-3 flex items-start justify-between gap-2.5">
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

                    <div className="flex items-center gap-1.5 shrink-0 pt-1">
                      {onQuickReplyToPost && !isLike && (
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
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
