import { useEffect, useRef, useState } from 'react';

const ADSENSE_CLIENT_ID = 'ca-pub-9905017422241068';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export interface SubtleAdCardProps {
  slot: string;
  format?: 'auto' | 'rectangle' | 'vertical' | 'horizontal';
  className?: string;
  fullWidthResponsive?: boolean;
}

/**
 * Subtle, non-intrusive Google AdSense slot designed to blend softly with the
 * frosted-glass portal UI. Collapses completely (zero height, zero empty boxes)
 * until a real ad unit fills so visitors never see blank rectangles in dev,
 * ad-blocker environments, or while awaiting AdSense approval.
 */
export function SubtleAdCard({
  slot,
  format = 'auto',
  className = '',
  fullWidthResponsive = true,
}: SubtleAdCardProps) {
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedRef = useRef(false);
  const [adStatus, setAdStatus] = useState<'idle' | 'filled' | 'unfilled'>('idle');

  const isPlaceholder = !slot || slot.trim() === '' || slot === 'YOUR_SLOT_ID';

  useEffect(() => {
    if (isPlaceholder || typeof window === 'undefined') {
      setAdStatus('unfilled');
      return;
    }

    const insEl = insRef.current;
    if (!insEl) return;

    const readStatus = () => {
      const status = insEl.getAttribute('data-ad-status');
      if (status === 'filled') {
        setAdStatus('filled');
      } else if (status === 'unfilled') {
        setAdStatus('unfilled');
      } else if (insEl.childElementCount > 0 && insEl.getBoundingClientRect().height > 20) {
        setAdStatus('filled');
      }
    };

    const observer = new MutationObserver(readStatus);
    observer.observe(insEl, {
      attributes: true,
      attributeFilter: ['data-ad-status', 'style'],
      childList: true,
    });

    if (!pushedRef.current) {
      pushedRef.current = true;
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        setAdStatus('unfilled');
      }
    }

    const fallbackTimer = window.setTimeout(() => {
      const status = insEl.getAttribute('data-ad-status');
      if (status === 'filled' || insEl.getBoundingClientRect().height > 20) {
        setAdStatus('filled');
      } else {
        setAdStatus('unfilled');
      }
    }, 4000);

    return () => {
      observer.disconnect();
      window.clearTimeout(fallbackTimer);
    };
  }, [isPlaceholder, slot]);

  if (isPlaceholder || adStatus === 'unfilled') {
    return null;
  }

  const isFilled = adStatus === 'filled';

  return (
    <div
      aria-label="Sponsored"
      className={`${className} transition-opacity duration-300 ${
        isFilled
          ? 'rounded-2xl bg-white/[0.03] backdrop-blur-md border border-white/10 p-3 opacity-100'
          : 'h-0 min-h-0 overflow-hidden opacity-0 pointer-events-none'
      }`}
    >
      {isFilled && (
        <div className="mb-1.5 flex items-center justify-end">
          <span className="text-[10px] tracking-wider uppercase opacity-50 text-slate-700 dark:text-slate-200 select-none">
            Sponsored
          </span>
        </div>
      )}
      <ins
        ref={insRef}
        className="adsbygoogle block min-h-0 overflow-hidden"
        data-ad-client={ADSENSE_CLIENT_ID}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive={fullWidthResponsive ? 'true' : 'false'}
      />
    </div>
  );
}
