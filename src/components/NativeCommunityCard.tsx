import { useEffect, useRef } from 'react';
import { ArrowUpLeft } from 'lucide-react';
import { doc, increment, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import type { NativeSlotCard } from '../types/portal';

interface NativeCommunityCardProps {
  card: NativeSlotCard;
  compact?: boolean;
  canTrackMetrics?: boolean;
  onMetricClick?: (slug: string) => void;
}

const VIEWED_CARDS_SESSION = new Set<string>();

/**
 * Adblock-resilient native community recommendation card.
 * Uses identical visual card structure and strictly neutral semantic class names
 * (zero ad/sponsor/promo identifiers), local photography, and internal /go/:slug routing.
 */
export function NativeCommunityCard({
  card,
  compact = false,
  canTrackMetrics = true,
  onMetricClick,
}: NativeCommunityCardProps) {
  const cardRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!canTrackMetrics || !card.id || VIEWED_CARDS_SESSION.has(card.id)) return;
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          VIEWED_CARDS_SESSION.add(card.id);
          observer.disconnect();
          void updateDoc(doc(db, 'nativeSlots', card.id), {
            viewsCount: increment(1),
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
      },
      { threshold: 0.35 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [card.id, canTrackMetrics]);

  const handleOpenLink = () => {
    if (canTrackMetrics && card.id) {
      void updateDoc(doc(db, 'nativeSlots', card.id), {
        clicksCount: increment(1),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    onMetricClick?.(card.slug);
  };

  const targetHref = card.internalPath.startsWith('/go/') ? card.internalPath : `/go/${card.slug}`;

  if (compact) {
    return (
      <article
        ref={cardRef}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex items-center gap-3 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
      >
        {card.imageUrl && (
          <img
            src={card.imageUrl}
            alt={card.headlineHe}
            loading="lazy"
            className="w-14 h-14 rounded-lg object-cover shrink-0 bg-slate-100 dark:bg-slate-800"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">{card.partnerName}</span>
            <span>·</span>
            <span>{card.tagLabelHe}</span>
          </div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">{card.headlineHe}</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">{card.summaryHe}</p>
        </div>
        <a
          href={targetHref}
          target="_blank"
          rel="noopener noreferrer sponsored"
          onClick={handleOpenLink}
          className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          {card.ctaHe}
          <ArrowUpLeft className="w-3.5 h-3.5" />
        </a>
      </article>
    );
  }

  return (
    <article
      ref={cardRef}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
    >
      <div className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start">
        {card.imageUrl && (
          <a
            href={targetHref}
            target="_blank"
            rel="noopener noreferrer sponsored"
            onClick={handleOpenLink}
            className="w-full sm:w-44 aspect-[4/3] rounded-xl overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-800 block"
          >
            <img
              src={card.imageUrl}
              alt={card.headlineHe}
              loading="lazy"
              className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
            />
          </a>
        )}
        <div className="min-w-0 flex-1 flex flex-col justify-between gap-2.5">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-bold text-slate-800 dark:text-slate-200">{card.partnerName}</span>
              <span>·</span>
              <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium text-[11px]">
                {card.tagLabelHe}
              </span>
            </div>
            <a
              href={targetHref}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={handleOpenLink}
              className="block mt-1.5 group"
            >
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug">
                {card.headlineHe}
              </h3>
            </a>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed line-clamp-2">
              {card.summaryHe}
            </p>
          </div>
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono" dir="ltr">
              chatfxp.com{targetHref}
            </span>
            <a
              href={targetHref}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={handleOpenLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-bold transition-colors whitespace-nowrap"
            >
              {card.ctaHe}
              <ArrowUpLeft className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
