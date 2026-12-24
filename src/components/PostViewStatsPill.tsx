import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Eye, Globe } from 'lucide-react';
import {
  observePostCardView,
  unobservePostCardView,
  usePostViewStats,
} from '../lib/postViewStatsClient';
import type { PortalPost } from '../types/portal';

interface PostViewStatsPillProps {
  post: Pick<PortalPost, 'id' | 'subsite' | 'likesCount' | 'commentsCount'>;
  /** Optional class override for alignment inside different post footers */
  className?: string;
}

interface PopoverCoords {
  top: number;
  left: number;
  placement: 'above' | 'below';
}

/**
 * Compact RTL view counter + top-country pill (`👁 48 צפיות • 🇮🇱 82% 🇹🇭 11% 🇺🇸 7%`)
 * with a lightweight glassmorphic popover on hover or click (portaled to body so it
 * never clips or shifts layout). Also attaches automatic 2s IntersectionObserver view
 * tracking to its enclosing `<article>` post card.
 */
export function PostViewStatsPill({ post, className = '' }: PostViewStatsPillProps) {
  const stats = usePostViewStats(post);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  // Automatic 2-second view tracking on the enclosing post card `<article>`
  useEffect(() => {
    const triggerEl = triggerRef.current;
    const cardEl = triggerEl?.closest('article') || triggerEl;
    if (!cardEl) return;
    observePostCardView(cardEl, post.id);
    return () => {
      unobservePostCardView(cardEl);
    };
  }, [post.id]);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const computeCoords = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const popoverWidth = 232;
    const estimatedHeight = Math.min(260, 62 + stats.countries.length * 30);
    const spaceAbove = rect.top;
    const placement: 'above' | 'below' = spaceAbove > estimatedHeight + 14 ? 'above' : 'below';

    // Align popover right edge with pill right edge in RTL, clamped to viewport
    const desiredLeft = rect.right - popoverWidth;
    const clampedLeft = Math.max(
      12,
      Math.min(desiredLeft, window.innerWidth - popoverWidth - 12),
    );
    const top = placement === 'above' ? rect.top - 8 : rect.bottom + 8;

    setCoords({ top, left: clampedLeft, placement });
  }, [stats.countries.length]);

  const openPopover = useCallback(() => {
    clearCloseTimer();
    computeCoords();
    setOpen(true);
  }, [computeCoords]);

  const scheduleHoverClose = useCallback(() => {
    if (pinned) return;
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, 150);
  }, [pinned]);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
      setPinned(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setPinned(false);
      }
    };

    const handleReposition = () => {
      computeCoords();
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [open, computeCoords]);

  useEffect(() => () => clearCloseTimer(), []);

  return (
    <div
      dir="rtl"
      className={`inline-flex items-center max-w-full ${className}`}
      onMouseEnter={openPopover}
      onMouseLeave={scheduleHoverClose}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (open && pinned) {
            setOpen(false);
            setPinned(false);
          } else {
            setPinned(true);
            openPopover();
          }
        }}
        aria-expanded={open}
        aria-label={`${stats.totalViews.toLocaleString('he-IL')} צפיות — פילוח לפי מדינה`}
        title="פילוח צפיות לפי מדינה"
        className={`inline-flex items-center flex-wrap gap-x-1.5 gap-y-0.5 px-2 py-0.5 rounded-lg text-[11px] leading-tight transition-colors ${
          open
            ? 'bg-emerald-500/12 dark:bg-emerald-500/20 text-[#0f5e43] dark:text-emerald-300'
            : 'text-slate-500 dark:text-slate-400 hover:bg-[#f2f4ef] dark:hover:bg-[#132922] hover:text-slate-800 dark:hover:text-slate-200'
        }`}
      >
        <span className="inline-flex items-center gap-1 font-medium">
          <Eye className="w-3 h-3 opacity-80 shrink-0" aria-hidden="true" />
          <span className="font-mono tabular-nums font-semibold">
            {stats.totalViews.toLocaleString('he-IL')}
          </span>
          <span>צפיות</span>
        </span>

        {stats.topCountries.length > 0 && (
          <>
            <span aria-hidden="true" className="opacity-50">
              •
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              {stats.topCountries.map((c) => (
                <span key={c.code} className="inline-flex items-center gap-0.5 whitespace-nowrap">
                  <span aria-hidden="true">{c.flag}</span>
                  <span>{c.pct}%</span>
                </span>
              ))}
            </span>
          </>
        )}
      </button>

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            dir="rtl"
            role="dialog"
            aria-label="פילוח צפיות לפי מדינה"
            onMouseEnter={clearCloseTimer}
            onMouseLeave={scheduleHoverClose}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: 232,
              transform: coords.placement === 'above' ? 'translateY(-100%)' : 'none',
            }}
            className="z-[90] rounded-2xl border border-white/75 dark:border-emerald-200/20 bg-white/92 dark:bg-[#0b1c17]/94 backdrop-blur-xl shadow-xl p-3 text-right space-y-2"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#e5eae2] dark:border-[#1c352c]">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-900 dark:text-white">
                <Globe className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
                <span>צפיות לפי מדינה</span>
              </span>
              <span className="text-[10.5px] font-mono tabular-nums font-semibold text-slate-500 dark:text-slate-400">
                {stats.totalViews.toLocaleString('he-IL')} צפיות
              </span>
            </div>

            <div className="space-y-1.5">
              {stats.countries.map((country) => (
                <div key={country.code} className="space-y-0.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 min-w-0 text-slate-700 dark:text-slate-200 font-medium truncate">
                      <span aria-hidden="true" className="shrink-0">
                        {country.flag}
                      </span>
                      <span className="truncate">{country.nameHe}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[10.5px] text-slate-600 dark:text-slate-300 shrink-0">
                      <strong className="text-slate-900 dark:text-white">{country.pct}%</strong>{' '}
                      <span className="text-slate-400 dark:text-slate-500">
                        ({country.count.toLocaleString('he-IL')})
                      </span>
                    </span>
                  </div>
                  <div className="h-1 w-full rounded-full bg-slate-200/80 dark:bg-slate-800/90 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0f5e43] dark:bg-emerald-400 transition-all duration-300"
                      style={{ width: `${Math.max(4, country.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
