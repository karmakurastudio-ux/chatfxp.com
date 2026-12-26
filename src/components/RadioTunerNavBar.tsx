import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, type LucideIcon } from 'lucide-react';

export interface RadioTunerTab {
  id: string;
  labelHe: string;
  shortHe: string;
  icon: LucideIcon;
  active: boolean;
  onClick: () => void;
}

interface RadioTunerNavBarProps {
  tabs: RadioTunerTab[];
  onAnyTabClicked?: () => void;
  compact?: boolean;
  className?: string;
}

/**
 * Clean, full-row top navigation bar (replaces the clipped radio-dial carousel).
 * - Displays all primary section tabs cleanly side-by-side in a normal row with zero overlap or clipping.
 * - On narrower viewports where all tabs do not fit comfortably, cleanly folds trailing items into a
 *   compact "עוד" menu so every section stays 1 tap away without ever cutting off text.
 * - Fully bound to `--theme-accent` / `--theme-accent-soft` / `--theme-accent-text` variables.
 */
export function RadioTunerNavBar({
  tabs,
  onAnyTabClicked,
  compact = false,
  className = '',
}: RadioTunerNavBarProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const moreRef = useRef<HTMLDivElement | null>(null);
  const [navWidth, setNavWidth] = useState<number>(1100);
  const [moreOpen, setMoreOpen] = useState(false);

  // Measure available horizontal space so tabs never clip or wrap onto two lines
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;

    const update = () => {
      if (el.clientWidth > 0) setNavWidth(el.clientWidth);
    };
    update();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Close the compact "עוד" dropdown on outside click or Escape
  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [moreOpen]);

  const { visibleTabs, overflowTabs } = useMemo(() => {
    if (compact) {
      return { visibleTabs: tabs, overflowTabs: [] as RadioTunerTab[] };
    }
    // Average single-line Hebrew tab width + gap (~94px). Reserve ~78px for the "עוד" button when needed.
    const estimatedPerTab = 96;
    const maxFittingAll = Math.floor(navWidth / estimatedPerTab);
    if (maxFittingAll >= tabs.length) {
      return { visibleTabs: tabs, overflowTabs: [] as RadioTunerTab[] };
    }
    const maxWithMore = Math.max(3, Math.floor((navWidth - 82) / estimatedPerTab));
    const visible = tabs.slice(0, Math.min(tabs.length, maxWithMore));
    const overflow = tabs.slice(visible.length);
    return { visibleTabs: visible, overflowTabs: overflow };
  }, [tabs, navWidth, compact]);

  const overflowHasActive = overflowTabs.some((t) => t.active);

  return (
    <nav
      ref={navRef}
      aria-label="ניווט ראשי בפורטל"
      className={`relative flex items-center justify-center flex-1 min-w-0 h-full ${className}`}
    >
      <div
        className={`flex items-center gap-0.5 lg:gap-1 min-w-0 ${
          compact ? 'overflow-x-auto no-scrollbar w-full px-1' : 'justify-center'
        }`}
      >
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMoreOpen(false);
                onAnyTabClicked?.();
                tab.onClick();
              }}
              title={tab.labelHe}
              aria-label={tab.labelHe}
              aria-current={tab.active ? 'page' : undefined}
              className={`group relative shrink-0 whitespace-nowrap rounded-xl inline-flex items-center justify-center gap-1.5 transition-all duration-150 cursor-pointer ${
                compact
                  ? 'h-9 px-2.5 text-xs'
                  : 'h-10 px-2.5 xl:px-3 text-[12.5px] xl:text-[13px]'
              } ${
                tab.active
                  ? 'font-extrabold'
                  : 'font-semibold text-slate-700 dark:text-slate-200 hover:bg-black/[0.045] dark:hover:bg-white/[0.07] hover:text-slate-950 dark:hover:text-white'
              }`}
              style={
                tab.active
                  ? {
                      backgroundColor: 'var(--theme-accent-soft)',
                      color: 'var(--theme-accent-text)',
                    }
                  : undefined
              }
            >
              <Icon
                className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} shrink-0 transition-transform duration-150 ${
                  tab.active ? '' : 'opacity-75 group-hover:opacity-100'
                }`}
              />
              <span className="leading-none">{tab.shortHe}</span>
              {tab.active && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2.5 bottom-0.5 h-[2.5px] rounded-full"
                  style={{ backgroundColor: 'var(--theme-accent)' }}
                />
              )}
            </button>
          );
        })}

        {overflowTabs.length > 0 && (
          <div ref={moreRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              className={`h-10 px-2.5 rounded-xl inline-flex items-center gap-1 text-[12.5px] whitespace-nowrap transition-colors cursor-pointer ${
                moreOpen || overflowHasActive
                  ? 'font-extrabold'
                  : 'font-semibold text-slate-700 dark:text-slate-200 hover:bg-black/[0.045] dark:hover:bg-white/[0.07]'
              }`}
              style={
                moreOpen || overflowHasActive
                  ? {
                      backgroundColor: 'var(--theme-accent-soft)',
                      color: 'var(--theme-accent-text)',
                    }
                  : undefined
              }
            >
              <span>עוד</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  moreOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {moreOpen && (
              <div
                role="menu"
                dir="rtl"
                className="absolute left-0 top-12 z-[120] min-w-[200px] rounded-2xl bg-white/98 dark:bg-[#0d1e19]/98 backdrop-blur-xl border shadow-xl p-1.5 space-y-0.5"
                style={{ borderColor: 'var(--portal-border)' }}
              >
                {overflowTabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMoreOpen(false);
                        onAnyTabClicked?.();
                        tab.onClick();
                      }}
                      className={`w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-right text-xs transition-colors cursor-pointer ${
                        tab.active
                          ? 'font-extrabold'
                          : 'font-semibold text-slate-700 dark:text-slate-200 hover:bg-black/[0.045] dark:hover:bg-white/[0.07]'
                      }`}
                      style={
                        tab.active
                          ? {
                              backgroundColor: 'var(--theme-accent-soft)',
                              color: 'var(--theme-accent-text)',
                            }
                          : undefined
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{tab.shortHe}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
