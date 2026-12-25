import { useCallback, useEffect, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';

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

const DRAG_THRESHOLD_PX = 8;
const SCROLL_SNAP_DEBOUNCE_MS = 140;

/**
 * Radio-tuner style horizontal navigation strip for chatfxp.com.
 * - Keeps the active tab smoothly centered in the middle of the strip.
 * - Supports mouse click-and-drag (desktop) and touch swipe (mobile/tablet).
 * - Snaps cleanly to the nearest tab when released and prevents accidental clicks while dragging.
 * - Uses getBoundingClientRect() + scrollBy() so centering is 100% consistent in RTL across all browsers.
 */
export function RadioTunerNavBar({
  tabs,
  onAnyTabClicked,
  compact = false,
  className = '',
}: RadioTunerNavBarProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [edgePadding, setEdgePadding] = useState(140);
  const [isPointerDragging, setIsPointerDragging] = useState(false);

  const isMouseDownRef = useRef(false);
  const lastClientXRef = useRef(0);
  const dragDistanceRef = useRef(0);
  const suppressClickUntilRef = useRef(0);
  const isTouchActiveRef = useRef(false);
  const touchStartXRef = useRef(0);
  const programmaticScrollUntilRef = useRef(0);
  const snapTimeoutRef = useRef<number | null>(null);
  const hasMountedCenterRef = useRef(false);

  const activeTab = tabs.find((t) => t.active) || tabs[0];
  const activeTabId = activeTab?.id ?? '';

  const centerTabById = useCallback((tabId: string, behavior: ScrollBehavior = 'smooth') => {
    const container = trackRef.current;
    const btn = tabButtonRefs.current[tabId];
    if (!container || !btn) return;

    const containerRect = container.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    if (containerRect.width <= 0 || btnRect.width <= 0) return;

    const containerCenter = containerRect.left + containerRect.width / 2;
    const btnCenter = btnRect.left + btnRect.width / 2;
    const deltaX = btnCenter - containerCenter;

    if (Math.abs(deltaX) < 1) return;

    programmaticScrollUntilRef.current = Date.now() + (behavior === 'smooth' ? 420 : 120);
    container.scrollBy({
      left: deltaX,
      behavior,
    });
  }, []);

  const findNearestTabToCenter = useCallback((): RadioTunerTab | null => {
    const container = trackRef.current;
    if (!container || tabs.length === 0) return null;

    const containerRect = container.getBoundingClientRect();
    const containerCenter = containerRect.left + containerRect.width / 2;

    let nearest: RadioTunerTab | null = null;
    let minDistance = Number.POSITIVE_INFINITY;

    for (const tab of tabs) {
      const btn = tabButtonRefs.current[tab.id];
      if (!btn) continue;
      const btnRect = btn.getBoundingClientRect();
      const btnCenter = btnRect.left + btnRect.width / 2;
      const distance = Math.abs(btnCenter - containerCenter);
      if (distance < minDistance) {
        minDistance = distance;
        nearest = tab;
      }
    }

    return nearest;
  }, [tabs]);

  const snapToNearestTab = useCallback(() => {
    const nearest = findNearestTabToCenter();
    if (!nearest) return;
    centerTabById(nearest.id, 'smooth');
  }, [centerTabById, findNearestTabToCenter]);

  // Measure track width to compute symmetric start/end padding so first & last tabs can reach true center
  useEffect(() => {
    const container = trackRef.current;
    if (!container) return;

    const updatePadding = () => {
      const half = Math.max(48, Math.round(container.clientWidth / 2 - (compact ? 48 : 66)));
      setEdgePadding(half);
    };

    updatePadding();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => {
        updatePadding();
        window.requestAnimationFrame(() => {
          if (activeTabId) centerTabById(activeTabId, 'auto');
        });
      });
      observer.observe(container);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updatePadding);
    return () => window.removeEventListener('resize', updatePadding);
  }, [activeTabId, centerTabById, compact]);

  // Smoothly slide active tab into the center on mount & whenever active tab changes
  useEffect(() => {
    if (!activeTabId) return;
    const rafId = window.requestAnimationFrame(() => {
      const behavior: ScrollBehavior = hasMountedCenterRef.current ? 'smooth' : 'auto';
      centerTabById(activeTabId, behavior);
      hasMountedCenterRef.current = true;
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [activeTabId, edgePadding, centerTabById]);

  // Desktop mouse click-and-drag handling
  useEffect(() => {
    const handleWindowMouseMove = (e: MouseEvent) => {
      if (!isMouseDownRef.current || !trackRef.current) return;
      const dx = e.clientX - lastClientXRef.current;
      lastClientXRef.current = e.clientX;
      dragDistanceRef.current += Math.abs(dx);

      if (dragDistanceRef.current > DRAG_THRESHOLD_PX) {
        setIsPointerDragging(true);
        programmaticScrollUntilRef.current = Date.now() + 200;
        trackRef.current.scrollBy({ left: -dx, behavior: 'auto' });
      }
    };

    const handleWindowMouseUp = () => {
      if (!isMouseDownRef.current) return;
      isMouseDownRef.current = false;
      const wasDrag = dragDistanceRef.current > DRAG_THRESHOLD_PX;
      setIsPointerDragging(false);

      if (wasDrag) {
        suppressClickUntilRef.current = Date.now() + 280;
        snapToNearestTab();
      }
      dragDistanceRef.current = 0;
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    window.addEventListener('blur', handleWindowMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
      window.removeEventListener('blur', handleWindowMouseUp);
    };
  }, [snapToNearestTab]);

  // Clean up pending snap timers on unmount
  useEffect(() => {
    return () => {
      if (snapTimeoutRef.current !== null) {
        window.clearTimeout(snapTimeoutRef.current);
      }
    };
  }, []);

  const handleTrackMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    // Only respond to primary mouse button
    if (e.button !== 0) return;
    isMouseDownRef.current = true;
    lastClientXRef.current = e.clientX;
    dragDistanceRef.current = 0;
    if (snapTimeoutRef.current !== null) {
      window.clearTimeout(snapTimeoutRef.current);
      snapTimeoutRef.current = null;
    }
  };

  const handleTrackTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 0) return;
    isTouchActiveRef.current = true;
    touchStartXRef.current = e.touches[0].clientX;
    dragDistanceRef.current = 0;
    if (snapTimeoutRef.current !== null) {
      window.clearTimeout(snapTimeoutRef.current);
      snapTimeoutRef.current = null;
    }
  };

  const handleTrackTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isTouchActiveRef.current || e.touches.length === 0) return;
    const dx = Math.abs(e.touches[0].clientX - touchStartXRef.current);
    if (dx > dragDistanceRef.current) {
      dragDistanceRef.current = dx;
    }
  };

  const handleTrackTouchEnd = () => {
    if (!isTouchActiveRef.current) return;
    isTouchActiveRef.current = false;
    if (dragDistanceRef.current > DRAG_THRESHOLD_PX) {
      suppressClickUntilRef.current = Date.now() + 260;
    }
    dragDistanceRef.current = 0;
    if (snapTimeoutRef.current !== null) {
      window.clearTimeout(snapTimeoutRef.current);
    }
    snapTimeoutRef.current = window.setTimeout(() => {
      snapToNearestTab();
    }, SCROLL_SNAP_DEBOUNCE_MS);
  };

  const handleTrackScroll = () => {
    if (isMouseDownRef.current || isTouchActiveRef.current) return;
    if (Date.now() < programmaticScrollUntilRef.current) return;

    if (snapTimeoutRef.current !== null) {
      window.clearTimeout(snapTimeoutRef.current);
    }
    snapTimeoutRef.current = window.setTimeout(() => {
      snapToNearestTab();
    }, SCROLL_SNAP_DEBOUNCE_MS);
  };

  const handleWheelHorizontal = (e: React.WheelEvent<HTMLDivElement>) => {
    const container = trackRef.current;
    if (!container) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && Math.abs(e.deltaY) > 0) {
      e.preventDefault();
      container.scrollBy({ left: e.deltaY * 0.8, behavior: 'auto' });
    }
  };

  return (
    <nav
      aria-label="ניווט ראשי בפורטל"
      className={`relative flex items-center flex-1 min-w-0 h-full overflow-hidden ${className}`}
    >
      {/* Subtle Radio-Tuner Center Needle & Dial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center justify-between py-0.5"
      >
        <span className="w-0 h-0 border-l-[4px] border-r-[4px] border-t-[5px] border-l-transparent border-r-transparent border-t-[#0f5e43] dark:border-t-emerald-400 drop-shadow-[0_1px_4px_rgba(16,185,129,0.55)]" />
        <span className="h-[2.5px] w-12 rounded-full bg-gradient-to-r from-transparent via-emerald-500/80 dark:via-emerald-400/90 to-transparent" />
      </div>

      {/* Subtle Edge Fades (Jungle Glass) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-9 z-10 bg-gradient-to-l from-white/95 dark:from-[#091814]/95 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-9 z-10 bg-gradient-to-r from-white/95 dark:from-[#091814]/95 to-transparent"
      />

      {/* Draggable / Swipeable Dial Track */}
      <div
        ref={trackRef}
        onMouseDown={handleTrackMouseDown}
        onTouchStart={handleTrackTouchStart}
        onTouchMove={handleTrackTouchMove}
        onTouchEnd={handleTrackTouchEnd}
        onTouchCancel={handleTrackTouchEnd}
        onScroll={handleTrackScroll}
        onWheel={handleWheelHorizontal}
        style={{
          paddingLeft: `${edgePadding}px`,
          paddingRight: `${edgePadding}px`,
        }}
        className={`w-full h-full flex items-center gap-1.5 lg:gap-2 overflow-x-auto no-scrollbar touch-pan-x select-none ${
          isPointerDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabButtonRefs.current[tab.id] = el;
              }}
              type="button"
              draggable={false}
              onClick={(e) => {
                if (Date.now() < suppressClickUntilRef.current) {
                  e.preventDefault();
                  e.stopPropagation();
                  return;
                }
                onAnyTabClicked?.();
                tab.onClick();
                centerTabById(tab.id, 'smooth');
              }}
              title={tab.labelHe}
              aria-label={tab.labelHe}
              aria-current={tab.active ? 'page' : undefined}
              className={`relative shrink-0 whitespace-nowrap rounded-xl flex items-center justify-center gap-1.5 lg:gap-2 transition-all duration-200 ${
                compact ? 'h-8 px-2.5 text-[11.5px]' : 'h-[42px] lg:h-[46px] px-3 lg:px-3.5 text-[12.5px] lg:text-[13px]'
              } ${
                isPointerDragging ? 'cursor-grabbing' : 'cursor-pointer'
              } ${
                tab.active
                  ? 'tab-inner-trace-active font-extrabold scale-[1.03] shadow-[0_2px_12px_rgba(15,94,67,0.18)]'
                  : 'text-slate-600 dark:text-slate-300/90 hover:bg-[#f2f4ef] dark:hover:bg-[#122820] hover:text-slate-950 dark:hover:text-white font-semibold opacity-85 hover:opacity-100'
              }`}
            >
              <Icon className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-[18px] h-[18px] lg:w-[19px] lg:h-[19px] shrink-0'} />
              <span className="leading-none">{tab.shortHe}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
