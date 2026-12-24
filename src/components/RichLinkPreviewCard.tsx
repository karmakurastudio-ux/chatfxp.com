import { useEffect, useState } from 'react';
import { ExternalLink, Globe, X } from 'lucide-react';
import {
  fetchLinkPreview,
  type RichLinkPreviewData,
} from '../services/mediaAndLinkService';

interface RichLinkPreviewCardProps {
  url: string;
  compact?: boolean;
  onDismiss?: () => void;
}

export function RichLinkPreviewCard({
  url,
  compact = false,
  onDismiss,
}: RichLinkPreviewCardProps) {
  const [preview, setPreview] = useState<RichLinkPreviewData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    if (!url.trim()) {
      setPreview(null);
      return;
    }
    setLoading(true);
    void fetchLinkPreview(url).then((res) => {
      if (!active) return;
      setPreview(res);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [url]);

  if (!url.trim()) return null;

  if (loading && !preview) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-emerald-900/50 bg-slate-50/90 dark:bg-[#0c1d18] p-2.5 flex items-center gap-2.5 animate-pulse">
        <div className="w-12 h-12 rounded-lg bg-slate-200 dark:bg-emerald-950/80 shrink-0" />
        <div className="flex-1 space-y-1.5 min-w-0">
          <div className="h-3 w-1/3 rounded bg-slate-200 dark:bg-emerald-950/80" />
          <div className="h-3.5 w-3/4 rounded bg-slate-200 dark:bg-emerald-950/80" />
        </div>
      </div>
    );
  }

  if (!preview) return null;

  return (
    <div className="relative rounded-xl border border-[#dce4db] dark:border-[#1d382e] bg-[#f8faf7] dark:bg-[#0d1f1a] overflow-hidden hover:border-[#0f5e43]/60 dark:hover:border-emerald-500/50 transition-colors">
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="הסר תצוגה מקדימה של קישור"
          className="absolute top-2 left-2 z-10 w-6 h-6 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white flex items-center justify-center"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      <a
        href={/^https?:\/\//i.test(preview.url) ? preview.url : '#'}
        target="_blank"
        rel="ugc nofollow noopener noreferrer"
        className={`flex ${compact ? 'flex-row items-center gap-3 p-2.5' : 'flex-col sm:flex-row items-stretch'}`}
      >
        {preview.imageUrl ? (
          <div
            className={
              compact
                ? 'w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-slate-200 dark:bg-slate-800'
                : 'sm:w-36 aspect-[16/10] sm:aspect-auto shrink-0 bg-slate-200 dark:bg-slate-800 overflow-hidden'
            }
          >
            <img
              src={preview.imageUrl}
              alt={preview.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div
            className={
              compact
                ? 'w-11 h-11 rounded-lg shrink-0 bg-emerald-500/12 text-[#0f5e43] dark:text-emerald-300 flex items-center justify-center'
                : 'sm:w-20 py-4 shrink-0 bg-emerald-500/10 text-[#0f5e43] dark:text-emerald-300 flex items-center justify-center'
            }
          >
            <Globe className="w-5 h-5" />
          </div>
        )}

        <div className={`min-w-0 flex-1 ${compact ? '' : 'p-3'} space-y-1`}>
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#0f5e43] dark:text-emerald-300">
            <span dir="ltr" className="truncate font-semibold">
              {preview.domain}
            </span>
            <ExternalLink className="w-3 h-3 shrink-0 opacity-75" />
          </div>
          <div className="text-xs sm:text-[13px] font-bold text-slate-950 dark:text-white line-clamp-1 leading-snug">
            {preview.title}
          </div>
          {preview.description && (
            <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
              {preview.description}
            </p>
          )}
        </div>
      </a>
    </div>
  );
}
