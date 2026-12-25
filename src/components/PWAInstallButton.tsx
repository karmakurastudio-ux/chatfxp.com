import { useRef, useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { AnchoredBottomPopover } from './AnchoredBottomPopover';

interface PWAInstallButtonProps {
  compact?: boolean;
  iconOnly?: boolean;
  menuItem?: boolean;
  className?: string;
  /** Optional controlled state so bottom-bar popovers enforce one-window-at-a-time */
  guideOpen?: boolean;
  onGuideOpenChange?: (open: boolean) => void;
  /** Optional callback fired before triggering native install prompt (e.g. close other popovers) */
  onBeforeTrigger?: () => void;
  dockTriggerId?: string;
}

/**
 * Hebrew RTL in-app install button for chatfxp.com PWA.
 * Automatically hides when already running in standalone installed mode,
 * triggers native install prompt on Chromium/Android/Desktop, and shows
 * an anchored, non-blocking install guide popover directly above the button.
 */
export function PWAInstallButton({
  compact = false,
  iconOnly = false,
  menuItem = false,
  className = '',
  guideOpen,
  onGuideOpenChange,
  onBeforeTrigger,
  dockTriggerId,
}: PWAInstallButtonProps) {
  const { isInstalled, isInstallable, isIOS, promptInstall } = usePWAInstall();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const isControlled = typeof guideOpen === 'boolean';
  const showGuide = isControlled ? guideOpen : uncontrolledOpen;
  const setShowGuide = (next: boolean) => {
    if (!isControlled) setUncontrolledOpen(next);
    onGuideOpenChange?.(next);
  };

  if (isInstalled) return null;

  const handleClick = async () => {
    if (showGuide) {
      setShowGuide(false);
      return;
    }
    onBeforeTrigger?.();
    if (isInstallable) {
      await promptInstall();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        data-dock-popover-trigger={dockTriggerId}
        onClick={() => void handleClick()}
        aria-expanded={showGuide}
        title="התקן את chatfxp כאפליקציה"
        aria-label="התקן את chatfxp כאפליקציה"
        className={
          menuItem
            ? `w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-right text-[13px] font-semibold text-slate-900 dark:text-[#eef5ee] hover:bg-emerald-500/12 dark:hover:bg-emerald-400/12 transition-colors cursor-pointer ${className}`
            : iconOnly
              ? `group relative h-10 w-10 rounded-xl inline-flex items-center justify-center shrink-0 transition-all cursor-pointer border bg-[#0f5e43] hover:bg-[#0b4b35] text-white border-emerald-400/35 shadow-xs ${
                  showGuide ? 'ring-2 ring-emerald-300/70' : ''
                } ${className}`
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
        ) : iconOnly ? (
          <>
            <Download className="w-4 h-4 shrink-0" />
            {!showGuide && (
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-lg bg-[#071c15] text-emerald-50 border border-emerald-400/30 text-[11px] font-bold whitespace-nowrap shadow-lg opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all z-50"
              >
                התקן אפליקציה
              </span>
            )}
          </>
        ) : (
          <>
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className={compact ? 'hidden xl:inline' : ''}>התקן אפליקציה</span>
          </>
        )}
      </button>

      <AnchoredBottomPopover
        open={showGuide}
        onClose={() => setShowGuide(false)}
        anchorEl={buttonRef.current}
        preferredWidth={340}
        ariaLabel="הוראות התקנת chatfxp"
        className="rounded-2xl bg-[#fbfaf6]/[0.98] dark:bg-[#081c15]/[0.98] backdrop-blur-xl border border-emerald-200/90 dark:border-emerald-700/55 shadow-[0_22px_58px_rgba(2,14,10,0.48)] p-4 space-y-3.5 text-right"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0f5e43] text-[#e2b35b] flex items-center justify-center shrink-0">
              <Smartphone className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                התקן את chatfxp
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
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
          <ol className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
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
          <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
            פתחו את תפריט הדפדפן (שלוש נקודות או סמל ההתקנה בשורת הכתובת) ובחרו{' '}
            <strong>התקנת אפליקציה</strong> או <strong>הוספה למסך הבית</strong>.
          </p>
        )}

        <button
          type="button"
          onClick={() => setShowGuide(false)}
          className="w-full min-h-[38px] rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          הבנתי, תודה
        </button>
      </AnchoredBottomPopover>
    </>
  );
}


