import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Sparkles, X } from 'lucide-react';
import type { ActiveOccasion } from '../utils/hebrewOccasions';

interface OccasionGreetingOverlayProps {
  occasion: ActiveOccasion | null;
  onDismiss: () => void;
  durationMs?: number;
}

const ACCENT_STYLES: Record<
  ActiveOccasion['accent'],
  {
    aura: string;
    border: string;
    badge: string;
    bar: string;
  }
> = {
  gold: {
    aura: 'from-amber-200/45 via-yellow-100/20 to-transparent dark:from-amber-500/20 dark:via-amber-400/10 dark:to-transparent',
    border: 'border-amber-200/80 dark:border-amber-500/35',
    badge: 'text-amber-700 dark:text-amber-300',
    bar: 'bg-amber-500/75 dark:bg-amber-400/80',
  },
  rose: {
    aura: 'from-rose-200/45 via-pink-100/20 to-transparent dark:from-rose-500/20 dark:via-pink-400/10 dark:to-transparent',
    border: 'border-rose-200/80 dark:border-rose-500/35',
    badge: 'text-rose-700 dark:text-rose-300',
    bar: 'bg-rose-500/75 dark:bg-rose-400/80',
  },
  indigo: {
    aura: 'from-indigo-200/45 via-sky-100/20 to-transparent dark:from-indigo-500/20 dark:via-sky-400/10 dark:to-transparent',
    border: 'border-indigo-200/80 dark:border-indigo-500/35',
    badge: 'text-indigo-700 dark:text-indigo-300',
    bar: 'bg-indigo-500/75 dark:bg-indigo-400/80',
  },
  emerald: {
    aura: 'from-emerald-200/45 via-teal-100/20 to-transparent dark:from-emerald-500/20 dark:via-teal-400/10 dark:to-transparent',
    border: 'border-emerald-200/80 dark:border-emerald-500/35',
    badge: 'text-emerald-700 dark:text-emerald-300',
    bar: 'bg-emerald-500/75 dark:bg-emerald-400/80',
  },
};

export function OccasionGreetingOverlay({
  occasion,
  onDismiss,
  durationMs = 6800,
}: OccasionGreetingOverlayProps) {
  const shouldReduceMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!occasion || paused) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [occasion, paused, durationMs, onDismiss]);

  const theme = occasion ? ACCENT_STYLES[occasion.accent] : ACCENT_STYLES.gold;

  return (
    <AnimatePresence>
      {occasion && (
        <div
          className="fixed inset-x-0 top-16 lg:top-20 z-50 flex justify-center px-4 pointer-events-none"
          role="status"
          aria-live="polite"
        >
          <motion.div
            key={occasion.id}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -14, scale: 0.96 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className={`pointer-events-auto relative max-w-md w-full rounded-2xl bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border ${theme.border} shadow-[0_14px_40px_rgba(15,23,42,0.12)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.45)] overflow-hidden`}
          >
            {/* Soft radial illumination glow */}
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={shouldReduceMotion ? { opacity: 0.7 } : { opacity: [0.35, 0.9, 0.55] }}
              transition={{ duration: 2.6, ease: 'easeInOut' }}
              className={`absolute inset-0 bg-gradient-to-b ${theme.aura} pointer-events-none`}
            />

            <div className="relative px-5 py-4 text-center space-y-1.5">
              <button
                type="button"
                onClick={onDismiss}
                aria-label="סגור ברכה"
                className="absolute top-2.5 left-2.5 h-7 w-7 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 flex items-center justify-center transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium">
                <Sparkles className={`w-3.5 h-3.5 ${theme.badge}`} />
                <span className={theme.badge}>{occasion.badgeHe}</span>
              </div>

              <div className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white tracking-tight flex items-center justify-center gap-2">
                <span aria-hidden="true">{occasion.emoji}</span>
                <span>{occasion.titleHe}</span>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-sm mx-auto">
                {occasion.subtitleHe}
              </p>
            </div>

            {/* Gentle auto-fade hairline progress indicator */}
            {!shouldReduceMotion && !paused && (
              <motion.div
                key={`bar-${occasion.id}`}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: durationMs / 1000, ease: 'linear' }}
                style={{ transformOrigin: 'right' }}
                className={`h-[2px] w-full ${theme.bar}`}
              />
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
