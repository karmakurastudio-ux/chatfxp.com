import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

/**
 * Non-intrusive Hebrew RTL offline status banner displayed only when the browser disconnects.
 */
export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      dir="rtl"
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[110] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-900/95 text-amber-50 border border-amber-500/40 shadow-lg text-xs font-semibold backdrop-blur-sm"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
      <span>אתה במצב לא מקוון — הממשק השמור ממשיך לעבוד כרגיל</span>
    </div>
  );
}
