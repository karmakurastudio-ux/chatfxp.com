import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Award, Check, Flame } from 'lucide-react';

interface StreakKarmaWidgetProps {
  streakDays: number;
  karmaPoints: number;
  weekVisited: number[];
  claimedToday: boolean;
  justCelebrated: boolean;
  lastDelta: number;
  onClaimDaily: () => void;
}

const HEBREW_DAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'] as const;

export function StreakKarmaWidget({
  streakDays,
  karmaPoints,
  weekVisited,
  claimedToday,
  justCelebrated,
  lastDelta,
  onClaimDaily,
}: StreakKarmaWidgetProps) {
  const shouldReduceMotion = useReducedMotion();
  const todayDow = new Date().getDay();

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 relative overflow-hidden">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {/* Calm, non-distracting icon badge (animates gently ONLY when claiming today's bonus) */}
          <motion.div
            animate={
              !shouldReduceMotion && justCelebrated
                ? { scale: [1, 1.15, 1] }
                : undefined
            }
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-amber-600/85 dark:text-amber-400/85 flex items-center justify-center shrink-0"
          >
            <Flame className="w-4 h-4" />
          </motion.div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <motion.span
                key={streakDays}
                initial={shouldReduceMotion ? false : { opacity: 0.4 }}
                animate={{ opacity: 1 }}
                className="text-base font-bold text-slate-900 dark:text-white font-mono tabular-nums"
              >
                {streakDays}
              </motion.span>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                ימי רצף
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
              <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                {karmaPoints}
              </span>
              <span>קארמה</span>
              <AnimatePresence>
                {lastDelta > 0 && (
                  <motion.span
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
                    className="text-emerald-600 dark:text-emerald-400 font-mono font-semibold tabular-nums"
                  >
                    +{lastDelta}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* 7-Day Streak Progress Strip — Calm Muted Palette */}
      <div className="grid grid-cols-7 gap-1 pt-0.5">
        {HEBREW_DAYS.map((dayLabel, idx) => {
          const active = weekVisited.includes(idx);
          const isToday = idx === todayDow;
          return (
            <div key={dayLabel} className="flex flex-col items-center gap-1">
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900'
                    : isToday
                      ? 'border border-slate-400 dark:border-slate-500 text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60'
                      : 'bg-slate-100/90 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500'
                }`}
              >
                {active ? <Check className="w-3.5 h-3.5" /> : dayLabel}
              </div>
              <span className="text-[10px] text-slate-400">{dayLabel}</span>
            </div>
          );
        })}
      </div>

      {/* Daily Check-in Reward Button — Understated & Clean */}
      <button
        type="button"
        disabled={claimedToday}
        onClick={onClaimDaily}
        className={`w-full py-2 px-3 rounded-xl text-xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
          claimedToday
            ? 'bg-slate-50 dark:bg-slate-900/70 text-emerald-700 dark:text-emerald-400 border border-slate-200/80 dark:border-slate-800 cursor-default'
            : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200'
        }`}
      >
        {claimedToday ? (
          <>
            <Check className="w-3.5 h-3.5" />
            <span>בונוס היום נאסף</span>
          </>
        ) : (
          <>
            <Flame className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
            <span>אסוף רצף יומי (+15 קארמה)</span>
          </>
        )}
      </button>

      {/* Subtle Confirmation Notice */}
      <AnimatePresence>
        {justCelebrated && (
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
            className="text-center text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/60 rounded-xl py-1.5"
          >
            רצף של {streakDays} ימים · +15 קארמה נוספו
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
