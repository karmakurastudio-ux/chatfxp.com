import { useCallback, useEffect, useRef, useState } from 'react';
import type { SubsiteId } from '../types/portal';

const SUBSITE_LABELS_HE: Record<SubsiteId, string> = {
  proud: 'גאווה',
  girls: 'בנות בלבד',
  nightlife: 'חיי לילה',
  jobs: 'עבודה ודרושים',
  marketplace: 'לוח ומרקטפלייס',
  partners: 'שותפים לטיול',
  dating: 'היכרויות',
  shlish: 'שליש',
  babylee: 'בייבילי',
  tips: 'טיפים ופרחים',
  ask: 'שאל את הקהילה',
  news: 'חדשות ואבטחה',
  meme: 'מימים',
  forum: 'קהילות ופורומים',
  stage: 'ספרות ויצירה',
  schoolsux: 'סיכומים ובגרויות',
  hevre: 'חבר׳ה · תיכון ואונ׳',
  mekusharim: 'מקושרים · דילים ומעריצים',
  sector51: 'סקטור 51 · חומרה ו-AI',
};

const NEUTRAL_SCROLLER_ACCENT = {
  accentGradient: 'linear-gradient(180deg, #94a3b8 0%, #475569 100%)',
  glowColor: 'rgba(15, 23, 42, 0.22)',
};

export function SubsiteThemedScroller({ activeSubsite }: { activeSubsite: SubsiteId }) {
  const [progress, setProgress] = useState(0);
  const [isScrollable, setIsScrollable] = useState(false);
  const [scrolling, setScrolling] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);

  const labelHe = SUBSITE_LABELS_HE[activeSubsite] || SUBSITE_LABELS_HE.forum;

  const measureScroll = useCallback(() => {
    const doc = document.documentElement;
    const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
    if (maxScroll < 120) {
      setIsScrollable(false);
      setProgress(0);
      return;
    }
    setIsScrollable(true);
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    setProgress(ratio);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setScrolling(true);
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => {
        setScrolling(false);
      }, 1150);

      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        measureScroll();
      });
    };

    const onResize = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        measureScroll();
      });
    };

    measureScroll();
    const delayedMeasure = window.setTimeout(measureScroll, 280);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    const observer = new ResizeObserver(onResize);
    observer.observe(document.body);

    return () => {
      window.clearTimeout(delayedMeasure);
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      observer.disconnect();
    };
  }, [activeSubsite, measureScroll]);

  const scrollToClientY = useCallback((clientY: number) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const clamped = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({
      top: Math.round(clamped * maxScroll),
      behavior: 'auto',
    });
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    scrollToClientY(e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    scrollToClientY(e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
  };

  if (!isScrollable) return null;

  const pct = Math.round(progress * 100);
  const isAwake = scrolling || hovered || dragging;

  return (
    <div
      className="hidden md:flex fixed left-0.5 sm:left-1 top-[116px] lg:top-[136px] bottom-[108px] lg:bottom-[56px] z-20 pointer-events-none items-center select-none"
      aria-label={`מחוון מיקום עדין: ${labelHe}`}
    >
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={`מיקום בעמוד · ${labelHe}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onKeyDown={(e) => {
          const step = window.innerHeight * 0.7;
          if (e.key === 'ArrowDown' || e.key === 'PageDown') {
            e.preventDefault();
            window.scrollBy({ top: step, behavior: 'smooth' });
          } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
            e.preventDefault();
            window.scrollBy({ top: -step, behavior: 'smooth' });
          } else if (e.key === 'Home') {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else if (e.key === 'End') {
            e.preventDefault();
            window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
          }
        }}
        className="pointer-events-auto relative h-full w-4 flex items-center justify-center cursor-pointer active:cursor-grabbing touch-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/60 rounded-full"
      >
        {/* Whisper-quiet hairline rail — practically invisible until scrolling or hovered */}
        <div
          className={`relative h-full rounded-full transition-all duration-300 ${
            isAwake
              ? 'w-[2px] bg-slate-300/45 dark:bg-slate-700/45 opacity-100'
              : 'w-[1.5px] bg-slate-300/20 dark:bg-slate-700/20 opacity-45'
          }`}
        />

        {/* Gentle raised tactile indicator — consistent neutral slate notch */}
        <div
          style={{
            top: `calc(${progress * 100}% - 18px)`,
            background: NEUTRAL_SCROLLER_ACCENT.accentGradient,
            boxShadow: isAwake
              ? `0 2px 8px ${NEUTRAL_SCROLLER_ACCENT.glowColor}, inset 0 1px 0 rgba(255,255,255,0.35)`
              : '0 1px 3px rgba(15, 23, 42, 0.14), inset 0 1px 0 rgba(255,255,255,0.28)',
          }}
          className={`absolute left-1/2 -translate-x-1/2 rounded-full transition-all duration-300 ${
            dragging
              ? 'w-[7px] h-11 opacity-100 scale-y-105'
              : hovered
                ? 'w-[6px] h-10 opacity-95'
                : scrolling
                  ? 'w-[5px] h-9 opacity-85'
                  : 'w-[4px] h-8 opacity-30'
          }`}
          title={`${labelHe} · ${pct}%`}
        />

        {/* Subtle neutral tooltip ONLY on direct hover or drag */}
        {(hovered || dragging) && (
          <div
            style={{ top: `clamp(16px, calc(${progress * 100}% - 12px), calc(100% - 28px))` }}
            className="absolute left-5 px-2 py-0.5 rounded-md bg-slate-900/85 dark:bg-slate-800/95 backdrop-blur-sm text-white text-[10px] font-medium whitespace-nowrap shadow-sm pointer-events-none inline-flex items-center gap-1.5"
          >
            <span className="opacity-90">{labelHe}</span>
            <span className="font-mono tabular-nums opacity-70">{pct}%</span>
          </div>
        )}
      </div>
    </div>
  );
}
