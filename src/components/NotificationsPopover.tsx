import type { ReactNode } from 'react';
import { Bell, CheckCheck, MessageCircle, X } from 'lucide-react';
import { SUBSITES } from '../types/portal';
import { cleanDisplayText } from '../utils/cleanDisplayText';
import type { PortalNotification } from '../hooks/useFollowNotifications';

interface NotificationsPopoverProps {
  open: boolean;
  notifications: PortalNotification[];
  unreadCount: number;
  followedCount: number;
  onClose: () => void;
  onSelectNotification: (notif: PortalNotification) => void;
  onMarkAllRead: () => void;
  pushControls?: ReactNode;
}

function formatShortAge(ms: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'עכשיו';
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `לפני ${min} דק׳`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `לפני ${hrs} שע׳`;
  return `לפני ${Math.floor(hrs / 24)} ימים`;
}

export function NotificationsPopover({
  open,
  notifications,
  unreadCount,
  followedCount,
  onClose,
  onSelectNotification,
  onMarkAllRead,
  pushControls,
}: NotificationsPopoverProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/35 flex items-start justify-center sm:justify-end p-3 pt-16 sm:pl-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85dvh] sm:max-h-[80dvh]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="התראות ותגובות"
      >
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Bell className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
              תגובות ומעקבים
            </span>
            {unreadCount > 0 && (
              <span className="text-xs font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400">
                ({unreadCount})
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="h-7 px-2 rounded-lg text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 inline-flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>סמן הכל</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="סגור התראות"
              className="h-7 w-7 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {pushControls}

        <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {notifications.length === 0 ? (
            <div className="p-6 text-center space-y-1.5">
              <MessageCircle className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                אין תגובות חדשות כרגע
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                לחץ על ״עקוב״ בכל פוסט או נושא ({followedCount} במעקב) — נקודה אדומה תופיע מיד כשיגיבו.
              </div>
            </div>
          ) : (
            notifications.map((n) => {
              const subLabel =
                SUBSITES.find((s) => s.id === n.subsite)?.shortLabelHe || n.subsite;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onSelectNotification(n)}
                  className={`w-full text-right px-4 py-3 flex items-start gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors ${
                    n.read ? 'opacity-75' : 'bg-rose-50/40 dark:bg-rose-950/20'
                  }`}
                >
                  <span
                    className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                      n.read ? 'bg-slate-300 dark:bg-slate-700' : 'bg-rose-600'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {cleanDisplayText(n.authorName)} הגיב/ה ב{cleanDisplayText(subLabel)}
                      </span>
                      <span className="shrink-0 font-mono tabular-nums">
                        {formatShortAge(n.createdAtMs)}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-1">
                      {cleanDisplayText(n.postTitle)}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
                      {cleanDisplayText(n.previewText)}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
