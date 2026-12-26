import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import type { PortalPost, SubsiteId } from '../types/portal';
import {
  buildLocalDigestFallback,
  fetchAiFeedDigest,
  type AiDigestResponse,
} from '../services/aiWorkerClient';

interface AiDigestHighlightCardProps {
  subsite: SubsiteId;
  posts: PortalPost[];
  onSelectHeadline?: (headline: string) => void;
}

export function AiDigestHighlightCard({
  subsite,
  posts,
  onSelectHeadline,
}: AiDigestHighlightCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [digest, setDigest] = useState<AiDigestResponse>(() =>
    buildLocalDigestFallback(subsite, posts),
  );

  useEffect(() => {
    let cancelled = false;
    // Render instant local fallback first, then silently upgrade if AI Worker responds
    setDigest(buildLocalDigestFallback(subsite, posts));
    void fetchAiFeedDigest(subsite, posts, 4).then((res) => {
      if (!cancelled) {
        setDigest(res);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [subsite, posts.length]);

  const bullets = Array.isArray(digest?.bullets) ? digest.bullets : [];
  if (bullets.length === 0) return null;

  return (
    <section
      dir="rtl"
      aria-label="תקציר חכם של הדיונים והחדשות"
      className="mb-3 rounded-2xl border border-[#dfe8e1] dark:border-[#1c362c] bg-white/80 dark:bg-[#0d1f19]/80 backdrop-blur-md overflow-hidden transition-colors"
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-right hover:bg-emerald-50/40 dark:hover:bg-emerald-950/25 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-6 h-6 rounded-lg bg-[#0f5e43]/10 dark:bg-emerald-500/15 text-[#0f5e43] dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
            {digest?.headlineHe || 'תקציר מהיר מהדיונים החמים'}
          </span>
          <span className="text-[10.5px] text-slate-500 dark:text-slate-400 shrink-0">
            {digest?.source === 'worker' ? 'סיכום חכם' : 'תצוגת בסיס'}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f5e43] dark:text-emerald-300 shrink-0">
          <span>{expanded ? 'סגור' : `${bullets.length} עיקרים`}</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </span>
      </button>

      {expanded && (
        <div className="px-3.5 pb-3 pt-1 border-t border-[#ebf1ec] dark:border-[#183027] space-y-2">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {bullets.map((b, idx) => (
              <button
                key={b?.id || `digest-b-${idx}`}
                type="button"
                onClick={() => onSelectHeadline?.(b?.headlineHe || '')}
                className="text-right rounded-xl p-2.5 bg-[#f6f9f6] dark:bg-[#112820] hover:bg-emerald-50/70 dark:hover:bg-[#17362b] border border-transparent hover:border-[#cfe0d3] dark:hover:border-emerald-700/40 transition-colors"
              >
                <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                  {b?.headlineHe || '--'}
                </div>
                {b?.summaryHe && (
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 line-clamp-2 leading-relaxed">
                    {b.summaryHe}
                  </p>
                )}
              </button>
            ))}
          </div>
          {digest?.source === 'local-fallback' && (
            <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
              מוצג תקציר מקומי מהפיד הפעיל — יתחלף אוטומטית בסיכום מלא כאשר שירות התקציר יהיה זמין.
            </div>
          )}
        </div>
      )}
    </section>
  );
}
