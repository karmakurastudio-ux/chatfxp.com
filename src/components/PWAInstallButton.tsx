import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  menuItem?: boolean;
  className?: string;
}

/**
 * Hebrew RTL in-app install button for chatfxp.com PWA.
 * Automatically hides when already running in standalone installed mode,
 * triggers native install prompt on Chromium/Android/Desktop, and shows
 * a friendly Safari step-by-step modal on iOS devices.
 */
export function PWAInstallButton({
  compact = false,
  menuItem = false,
  className = '',
}: PWAInstallButtonProps) {
  const { isInstalled, isInstallable, isIOS, promptInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await promptInstall();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        title="התקן את chatfxp כאפליקציה"
        aria-label="התקן אפליקציה"
        className={
          menuItem
            ? `w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-right text-[13px] font-semibold text-slate-900 dark:text-[#eef5ee] hover:bg-emerald-500/12 dark:hover:bg-emerald-400/12 transition-colors cursor-pointer ${className}`
            : `inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold transition-all whitespace-nowrap cursor-pointer border ${
                compact
                  ? 'h-9 px-2.5 text-xs bg-emerald-50/90 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-[#0f5e43] dark:text-emerald-200 border-emerald-200/80 dark:border-emerald-800/70'
                  : 'min-h-[40px] px-3.5 text-xs bg-[#0f5e43] hover:bg-[#0b4b35] text-white border-[#0f5e43] shadow-xs'
              } ${className}`
        }
      >
        {menuItem ? (
          <span className="inline-flex items-center gap-2 min-w-0">
            <Download className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300 shrink-0" />
            <span className="truncate">התקן אפליקציה</span>
          </span>
        ) : (
          <>
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className={compact ? 'hidden xl:inline' : ''}>התקן אפליקציה</span>
          </>
        )}
      </button>

      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-label="הוראות התקנת chatfxp"
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-[#fbfaf6] dark:bg-[#081c15] border border-emerald-200/80 dark:border-emerald-700/50 shadow-2xl p-5 space-y-4 text-right"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#0f5e43] text-[#e2b35b] flex items-center justify-center shrink-0">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      התקן את chatfxp
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      גישה מהירה מהמסך הראשי גם ללא חיבור
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="סגור"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/60 dark:hover:bg-emerald-900/40 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isIOS ? (
                <ol className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200">
                  <li className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white dark:bg-emerald-950/40 border border-slate-200/70 dark:border-emerald-900/60">
                    <Share className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300 shrink-0" />
                    <span>לחץ על כפתור <strong>שתף</strong> בתפריט Safari</span>
                  </li>
                  <li className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white dark:bg-emerald-950/40 border border-slate-200/70 dark:border-emerald-900/60">
                    <PlusSquare className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300 shrink-0" />
                    <span>בחר <strong>הוסף למסך הבית</strong> ואז <strong>הוסף</strong></span>
                  </li>
                </ol>
              ) : (
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  פתחו את תפריט הדפדפן (שלוש נקודות או סמל ההתקנה בשורת הכתובת) ובחרו{' '}
                  <strong>התקנת אפליקציה</strong> או <strong>הוספה למסך הבית</strong>.
                </p>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[42px] rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                הבנתי, תודה
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

