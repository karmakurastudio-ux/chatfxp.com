import { Bell, BellOff, BellRing, MessageSquare, MessagesSquare, Send } from 'lucide-react';
import type { BrowserPushPreferences } from '../hooks/useBrowserPushNotifications';

interface BrowserPushSettingsCardProps {
  isSupported: boolean;
  permission: NotificationPermission;
  prefs: BrowserPushPreferences;
  isEffectivelyEnabled: boolean;
  isBusy: boolean;
  onEnable: () => void | Promise<unknown>;
  onDisable: () => void | Promise<unknown>;
  onUpdatePrefs: (patch: Partial<BrowserPushPreferences>) => void;
  onSendTest: (channel: 'forum' | 'chat') => void | Promise<unknown>;
  compact?: boolean;
}

export function BrowserPushSettingsCard({
  isSupported,
  permission,
  prefs,
  isEffectivelyEnabled,
  isBusy,
  onEnable,
  onDisable,
  onUpdatePrefs,
  onSendTest,
  compact = false,
}: BrowserPushSettingsCardProps) {
  if (!isSupported) {
    return (
      <div className="px-3 py-2.5 bg-slate-50 dark:bg-[#0a1915] border-b border-[#ecefe8] dark:border-[#1c352c] text-[11px] text-slate-500 dark:text-slate-400">
        התראות באפליקציה פעילות; הדפדפן הנוכחי אינו תומך בהתראות שולחן עבודה.
      </div>
    );
  }

  return (
    <div
      className={`${
        compact ? 'px-3 py-2.5' : 'px-4 py-3'
      } bg-[#f5f8f4] dark:bg-[#0b1f19] border-b border-[#e5ebe3] dark:border-[#1c352c] space-y-2`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
              isEffectivelyEnabled
                ? 'bg-emerald-100 dark:bg-emerald-950/80 text-[#0f5e43] dark:text-emerald-300'
                : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {isEffectivelyEnabled ? (
              <BellRing className="w-3.5 h-3.5" />
            ) : permission === 'denied' ? (
              <BellOff className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            ) : (
              <Bell className="w-3.5 h-3.5" />
            )}
          </span>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight truncate">
              התראות באפליקציה ובדפדפן
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {permission === 'denied'
                ? 'התראות שולחן עבודה חסומות — התראות פנימיות בפורטל ממשיכות לפעול'
                : isEffectivelyEnabled
                  ? 'פעיל לעדכוני פורום והודעות צ׳אט'
                  : 'הפעל התראות שולחן עבודה מקומיות על פוסטים וצ׳אט'}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={isBusy || permission === 'denied'}
          onClick={() => (isEffectivelyEnabled ? void onDisable() : void onEnable())}
          className={`shrink-0 h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors disabled:opacity-50 ${
            isEffectivelyEnabled
              ? 'bg-white dark:bg-[#132b23] border border-[#d6e0d7] dark:border-[#244439] text-slate-700 dark:text-slate-200 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/30 dark:hover:text-rose-300'
              : 'bg-[#0f5e43] hover:bg-[#0b4b35] text-white'
          }`}
        >
          {isBusy ? '...' : isEffectivelyEnabled ? 'כבה' : 'הפעל'}
        </button>
      </div>

      {isEffectivelyEnabled && (
        <div className="space-y-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onUpdatePrefs({ forumUpdates: !prefs.forumUpdates })}
              className={`h-6 px-2 rounded-md text-[10px] font-bold inline-flex items-center gap-1 border transition-colors ${
                prefs.forumUpdates
                  ? 'bg-emerald-600/15 border-emerald-600/35 text-[#0f5e43] dark:text-emerald-300'
                  : 'bg-white dark:bg-[#122620] border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
              }`}
            >
              <MessagesSquare className="w-3 h-3" />
              <span>פורום ותגובות</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdatePrefs({ chatMessages: !prefs.chatMessages })}
              className={`h-6 px-2 rounded-md text-[10px] font-bold inline-flex items-center gap-1 border transition-colors ${
                prefs.chatMessages
                  ? 'bg-emerald-600/15 border-emerald-600/35 text-[#0f5e43] dark:text-emerald-300'
                  : 'bg-white dark:bg-[#122620] border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
              }`}
            >
              <MessageSquare className="w-3 h-3" />
              <span>הודעות צ׳אט</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdatePrefs({ onlyWhenHidden: !prefs.onlyWhenHidden })}
              className={`h-6 px-2 rounded-md text-[10px] font-semibold border transition-colors ${
                prefs.onlyWhenHidden
                  ? 'bg-amber-500/15 border-amber-500/35 text-amber-800 dark:text-amber-300'
                  : 'bg-white dark:bg-[#122620] border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
              }`}
            >
              {prefs.onlyWhenHidden ? 'רק ברקע' : 'תמיד'}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void onSendTest('forum')}
              className="flex-1 h-6 px-2 rounded-md bg-white dark:bg-[#132b23] border border-[#dce4dd] dark:border-[#224237] text-[10px] font-bold text-[#0f5e43] dark:text-emerald-300 hover:bg-emerald-50/70 dark:hover:bg-[#1a392e] inline-flex items-center justify-center gap-1"
            >
              <Send className="w-2.5 h-2.5" />
              <span>בדיקת פורום</span>
            </button>
            <button
              type="button"
              onClick={() => void onSendTest('chat')}
              className="flex-1 h-6 px-2 rounded-md bg-white dark:bg-[#132b23] border border-[#dce4dd] dark:border-[#224237] text-[10px] font-bold text-[#0f5e43] dark:text-emerald-300 hover:bg-emerald-50/70 dark:hover:bg-[#1a392e] inline-flex items-center justify-center gap-1"
            >
              <Send className="w-2.5 h-2.5" />
              <span>בדיקת צ׳אט</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
