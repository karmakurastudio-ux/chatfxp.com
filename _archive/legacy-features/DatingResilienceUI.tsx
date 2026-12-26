import { AlertCircle, RefreshCw } from 'lucide-react';

const SHIMMER_BAR =
  'animate-pulse rounded-lg bg-gradient-to-l from-[#e7ebe2] via-[#f4f6f0] to-[#e7ebe2] dark:from-[#122620] dark:via-[#1c382f] dark:to-[#122620]';

export function DatingSwipeSkeleton() {
  return (
    <div
      dir="rtl"
      aria-busy="true"
      aria-label="טוען פרופילים מומלצים..."
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
    >
      <div className="lg:col-span-7 xl:col-span-8 space-y-4">
        <div className="rounded-3xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] overflow-hidden shadow-sm grid grid-cols-1 md:grid-cols-12">
          <div className={`md:col-span-6 aspect-[4/4] md:aspect-auto md:min-h-[440px] rounded-none ${SHIMMER_BAR}`} />
          <div className="md:col-span-6 p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className={`h-6 w-32 ${SHIMMER_BAR}`} />
                <div className={`h-6 w-16 ${SHIMMER_BAR}`} />
              </div>
              <div className={`h-4 w-44 ${SHIMMER_BAR}`} />
              <div className={`h-4 w-36 ${SHIMMER_BAR}`} />
              <div className="space-y-2 pt-2">
                <div className={`h-4 w-full ${SHIMMER_BAR}`} />
                <div className={`h-4 w-11/12 ${SHIMMER_BAR}`} />
                <div className={`h-4 w-3/4 ${SHIMMER_BAR}`} />
              </div>
              <div className={`h-16 w-full rounded-xl ${SHIMMER_BAR}`} />
              <div className="flex flex-wrap gap-2 pt-1">
                <div className={`h-5 w-14 ${SHIMMER_BAR}`} />
                <div className={`h-5 w-16 ${SHIMMER_BAR}`} />
                <div className={`h-5 w-12 ${SHIMMER_BAR}`} />
              </div>
            </div>
            <div className={`h-12 w-full rounded-xl ${SHIMMER_BAR}`} />
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-3.5 flex flex-wrap items-center justify-center gap-2.5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className={`h-11 w-20 rounded-xl ${SHIMMER_BAR}`} />
          ))}
        </div>
      </div>

      <aside className="lg:col-span-5 xl:col-span-4 space-y-4">
        <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-full shrink-0 ${SHIMMER_BAR}`} />
            <div className="flex-1 space-y-2">
              <div className={`h-4 w-32 ${SHIMMER_BAR}`} />
              <div className={`h-3 w-24 ${SHIMMER_BAR}`} />
            </div>
          </div>
          <div className={`h-4 w-full ${SHIMMER_BAR}`} />
          <div className={`h-4 w-4/5 ${SHIMMER_BAR}`} />
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-5 space-y-3">
          <div className={`h-4 w-40 ${SHIMMER_BAR}`} />
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-3 py-1">
              <div className={`w-9 h-9 rounded-full shrink-0 ${SHIMMER_BAR}`} />
              <div className="flex-1 space-y-1.5">
                <div className={`h-3.5 w-28 ${SHIMMER_BAR}`} />
                <div className={`h-3 w-20 ${SHIMMER_BAR}`} />
              </div>
              <div className={`h-8 w-14 rounded-lg ${SHIMMER_BAR}`} />
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}

export function DatingGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      dir="rtl"
      aria-busy="true"
      aria-label="טוען כרטיסי פרופיל..."
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] overflow-hidden"
        >
          <div className={`aspect-[4/3] w-full rounded-none ${SHIMMER_BAR}`} />
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className={`h-5 w-24 ${SHIMMER_BAR}`} />
              <div className={`h-4 w-12 ${SHIMMER_BAR}`} />
            </div>
            <div className="space-y-1.5">
              <div className={`h-3.5 w-full ${SHIMMER_BAR}`} />
              <div className={`h-3.5 w-5/6 ${SHIMMER_BAR}`} />
            </div>
            <div className="flex gap-2 pt-2 border-t border-[#e2e5dc] dark:border-[#1c352c]">
              <div className={`h-9 w-14 rounded-xl ${SHIMMER_BAR}`} />
              <div className={`h-9 w-16 rounded-xl ${SHIMMER_BAR}`} />
              <div className={`h-9 flex-1 rounded-xl ${SHIMMER_BAR}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DatingListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div
      dir="rtl"
      aria-busy="true"
      aria-label="טוען רשימה..."
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4"
    >
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 space-y-3"
        >
          <div className="flex items-start gap-3">
            <div className={`w-12 h-12 rounded-full shrink-0 ${SHIMMER_BAR}`} />
            <div className="flex-1 space-y-2">
              <div className={`h-4 w-32 ${SHIMMER_BAR}`} />
              <div className={`h-3 w-24 ${SHIMMER_BAR}`} />
              <div className={`h-3.5 w-full ${SHIMMER_BAR}`} />
            </div>
          </div>
          <div className={`h-9 w-full rounded-xl ${SHIMMER_BAR}`} />
        </div>
      ))}
    </div>
  );
}

interface DatingRetryCardProps {
  title?: string;
  description?: string;
  retryLabel?: string;
  onRetry: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
  compact?: boolean;
}

export function DatingRetryCard({
  title = 'לא הצלחנו לטעון את הפרופילים כרגע',
  description = 'ייתכן שהחיבור איטי או זמנית לא זמין. אפשר לנסות שוב בלחיצה אחת.',
  retryLabel = 'נסה שוב',
  onRetry,
  secondaryLabel,
  onSecondaryAction,
  compact = false,
}: DatingRetryCardProps) {
  return (
    <div
      dir="rtl"
      role="alert"
      className={`rounded-3xl bg-white dark:bg-[#0d1e19] border border-amber-300/70 dark:border-amber-700/50 text-center space-y-3 shadow-xs ${
        compact ? 'p-5' : 'p-8 sm:p-10'
      }`}
    >
      <div className="w-11 h-11 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
        <AlertCircle className="w-6 h-6" />
      </div>
      <div className="space-y-1 max-w-md mx-auto">
        <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-950 dark:text-white">
          {title}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          {description}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[40px] px-5 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{retryLabel}</span>
        </button>
        {secondaryLabel && onSecondaryAction && (
          <button
            type="button"
            onClick={onSecondaryAction}
            className="min-h-[40px] px-4 rounded-xl bg-[#f4f3ec] dark:bg-[#132922] text-xs font-semibold text-slate-800 dark:text-slate-100 hover:opacity-90"
          >
            {secondaryLabel}
          </button>
        )}
      </div>
    </div>
  );
}
