import { AlertCircle, RefreshCw } from 'lucide-react';

const SHIMMER =
  'animate-pulse rounded-lg bg-gradient-to-l from-[#e7ebe2] via-[#f4f6f0] to-[#e7ebe2] dark:from-[#151e22] dark:via-[#1f2c33] dark:to-[#151e22]';

export function NightlifeCardsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      dir="rtl"
      aria-busy="true"
      aria-label="טוען אירועים ומסיבות..."
      className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] overflow-hidden"
        >
          <div className={`h-52 w-full rounded-none ${SHIMMER}`} />
          <div className="p-4 space-y-3">
            <div className={`h-4 w-3/4 ${SHIMMER}`} />
            <div className="space-y-1.5">
              <div className={`h-3.5 w-full ${SHIMMER}`} />
              <div className={`h-3.5 w-5/6 ${SHIMMER}`} />
            </div>
            <div className={`h-11 w-full rounded-xl ${SHIMMER}`} />
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-[#1c352c]">
              <div className={`h-4 w-20 ${SHIMMER}`} />
              <div className="flex gap-1.5">
                <div className={`h-8 w-16 rounded-xl ${SHIMMER}`} />
                <div className={`h-8 w-20 rounded-xl ${SHIMMER}`} />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

interface NightlifeRetryCardProps {
  title?: string;
  description?: string;
  onRetry: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
}

export function NightlifeRetryCard({
  title = 'לא הצלחנו לרענן את לוח חיי הלילה כרגע',
  description = 'ייתכן שיש תקלה זמנית או עומס ברשת. לחץ לנסות שוב.',
  onRetry,
  secondaryLabel,
  onSecondaryAction,
}: NightlifeRetryCardProps) {
  return (
    <div
      dir="rtl"
      role="alert"
      className="rounded-3xl bg-white dark:bg-[#0d1e19] border border-fuchsia-300/70 dark:border-fuchsia-700/50 p-8 text-center space-y-3 shadow-xs"
    >
      <div className="w-11 h-11 mx-auto rounded-2xl bg-fuchsia-50 dark:bg-fuchsia-950/50 text-fuchsia-600 dark:text-fuchsia-300 flex items-center justify-center">
        <AlertCircle className="w-6 h-6" />
      </div>
      <div className="space-y-1 max-w-md mx-auto">
        <h3 className="text-base font-extrabold text-slate-950 dark:text-white">{title}</h3>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          {description}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        <button
          type="button"
          onClick={onRetry}
          className="h-10 px-5 rounded-xl bg-gradient-to-l from-fuchsia-600 to-amber-500 hover:brightness-110 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>נסה שוב</span>
        </button>
        {secondaryLabel && onSecondaryAction && (
          <button
            type="button"
            onClick={onSecondaryAction}
            className="h-10 px-4 rounded-xl bg-slate-100 dark:bg-[#132922] text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            {secondaryLabel}
          </button>
        )}
      </div>
    </div>
  );
}
