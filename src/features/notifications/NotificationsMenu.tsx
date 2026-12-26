import { Bell } from 'lucide-react';
import { BrowserPushSettingsCard } from '../../components/BrowserPushSettingsCard';
import { useLocale } from '../../core/locale/LocaleContext';
import { useUIStore } from '../../core/store/useUIStore';
import { cleanDisplayText } from '../../core/text/cleanDisplayText';
import type { BrowserPushPreferences } from '../../hooks/useBrowserPushNotifications';
import type { PortalNotification } from '../../hooks/useFollowNotifications';
import type { SubsiteId } from '../../types/portal';
import { formatHebrewTimeAgo } from '../../utils/formatters';

export interface NotificationsMenuProps {
  notifications: PortalNotification[];
  unreadCount: number;
  activeSubsite: SubsiteId;
  isInboxActive: boolean;
  onMarkAllRead: () => void;
  onOpenNotification: (item: PortalNotification) => void;
  onOpenInbox: () => void;
  browserPush: {
    isSupported: boolean;
    permission: NotificationPermission;
    prefs: BrowserPushPreferences;
    isEffectivelyEnabled: boolean;
    isBusy: boolean;
    enablePush: () => void | Promise<unknown>;
    disablePush: () => void | Promise<unknown>;
    updatePrefs: (patch: Partial<BrowserPushPreferences>) => void;
    sendTestPush: (channel: 'forum' | 'chat', subsite: SubsiteId) => void | Promise<unknown>;
  };
}

/**
 * Single canonical Notifications Bell & Dropdown Menu.
 * Controlled by useUIStore ('notifications'), sanitizes all external text via cleanDisplayText,
 * uses logical CSS positioning, semantic theme variables, and zero background blur.
 */
export function NotificationsMenu({
  notifications,
  unreadCount,
  activeSubsite,
  isInboxActive,
  onMarkAllRead,
  onOpenNotification,
  onOpenInbox,
  browserPush,
}: NotificationsMenuProps) {
  const { region, dir } = useLocale();
  const isEn = region.language === 'en';
  const { activePopup, togglePopup, closePopup } = useUIStore();
  const open = activePopup === 'notifications';

  return (
    <div className="relative" dir={dir}>
      <button
        type="button"
        onClick={(e) => togglePopup('notifications', e.currentTarget)}
        title={isEn ? 'Notifications & Updates' : 'התראות ועדכונים'}
        aria-label={isEn ? 'Notifications & Updates' : 'התראות ועדכונים'}
        aria-expanded={open}
        className={`relative min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-9 sm:h-9 rounded-full inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
          open || isInboxActive
            ? 'theme-accent-btn'
            : 'bg-[var(--surface-muted)] hover:opacity-90 text-[var(--text-primary)]'
        }`}
      >
        <Bell className="w-5 h-5 sm:w-4 sm:h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -start-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-mono tabular-nums font-bold flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          onMouseLeave={() => closePopup('notifications')}
          className="fixed sm:absolute inset-x-2 sm:inset-x-auto sm:end-0 top-[56px] sm:top-12 z-50 sm:w-80 max-h-[85dvh] sm:max-h-[80dvh] flex flex-col rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] shadow-2xl overflow-hidden text-[var(--text-primary)]"
        >
          <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-extrabold text-[var(--text-primary)]">
              {isEn ? 'Notifications' : 'התראות'}
            </h3>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="text-[11px] font-bold text-[var(--accent)] hover:underline cursor-pointer"
              >
                {isEn ? 'Mark all read' : 'סמן הכל כנקרא'}
              </button>
            )}
          </div>

          <BrowserPushSettingsCard
            compact
            isSupported={browserPush.isSupported}
            permission={browserPush.permission}
            prefs={browserPush.prefs}
            isEffectivelyEnabled={browserPush.isEffectivelyEnabled}
            isBusy={browserPush.isBusy}
            onEnable={browserPush.enablePush}
            onDisable={browserPush.disablePush}
            onUpdatePrefs={browserPush.updatePrefs}
            onSendTest={(channel) => browserPush.sendTestPush(channel, activeSubsite)}
          />

          <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border)] p-1.5">
            {notifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
                {isEn ? "All caught up — no new notifications." : 'הכל מעודכן — אין התראות חדשות כרגע.'}
              </div>
            ) : (
              notifications.slice(0, 6).map((item) => {
                const safeAuthor = cleanDisplayText(item.authorName, 60);
                const safeTitle = cleanDisplayText(item.postTitle, 140);
                const safePreview = cleanDisplayText(item.previewText, 160);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      closePopup('notifications');
                      onOpenNotification(item);
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl text-start flex items-start gap-2.5 transition-colors cursor-pointer ${
                      !item.read
                        ? 'bg-[var(--accent-soft)] hover:opacity-95'
                        : 'hover:bg-[var(--surface-muted)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-xs font-bold text-[var(--text-primary)] leading-snug line-clamp-2">
                        {safeAuthor} · {safeTitle}
                      </p>
                      {safePreview && (
                        <p className="text-[11px] text-[var(--text-secondary)] line-clamp-1">
                          {safePreview}
                        </p>
                      )}
                      <p className="text-[10px] font-semibold text-[var(--accent)]">
                        {formatHebrewTimeAgo(new Date(item.createdAtMs).toISOString())}
                      </p>
                    </div>
                    {!item.read && (
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full bg-[var(--accent)] shrink-0 mt-1.5"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="p-2 border-t border-[var(--border)] bg-[var(--surface)]">
            <button
              type="button"
              onClick={() => {
                closePopup('notifications');
                onOpenInbox();
              }}
              className="w-full h-9 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
            >
              {isEn ? 'All Notifications & Inbox →' : 'לכל ההתראות והדואר ←'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
