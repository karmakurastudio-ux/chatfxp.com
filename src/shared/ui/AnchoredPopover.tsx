import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '../../core/locale/LocaleContext';

export interface AnchoredCoords {
  left: number;
  bottom: number;
  width: number;
  caretLeft: number | null;
}

const VIEWPORT_MARGIN = 12;
const ANCHOR_GAP = 10;

export function computeBottomAnchorCoords(
  anchorEl: HTMLElement | null | undefined,
  preferredWidth: number,
  fallbackBottomPx = 74,
): AnchoredCoords {
  if (typeof window === 'undefined') {
    return { left: VIEWPORT_MARGIN, bottom: fallbackBottomPx, width: preferredWidth, caretLeft: null };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(preferredWidth, Math.max(220, vw - VIEWPORT_MARGIN * 2));

  if (anchorEl && anchorEl.isConnected) {
    const rect = anchorEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const anchorCenterX = rect.left + rect.width / 2;
      const idealLeft = anchorCenterX - width / 2;
      const left = Math.max(VIEWPORT_MARGIN, Math.min(idealLeft, vw - width - VIEWPORT_MARGIN));
      const rawBottom = vh - rect.top + ANCHOR_GAP;
      const bottom = Math.max(VIEWPORT_MARGIN, Math.min(rawBottom, vh - 120));
      const caretLeft = Math.max(20, Math.min(anchorCenterX - left, width - 20));
      return { left, bottom, width, caretLeft };
    }
  }

  const left = Math.max(VIEWPORT_MARGIN, Math.round((vw - width) / 2));
  return { left, bottom: fallbackBottomPx, width, caretLeft: null };
}

export function useBottomAnchoredCoords(
  open: boolean,
  anchorEl: HTMLElement | null | undefined,
  preferredWidth: number,
  fallbackBottomPx = 74,
): AnchoredCoords {
  const [coords, setCoords] = useState<AnchoredCoords>(() =>
    computeBottomAnchorCoords(anchorEl, preferredWidth, fallbackBottomPx),
  );

  useLayoutEffect(() => {
    if (!open) return;
    const recalc = () => {
      setCoords(computeBottomAnchorCoords(anchorEl, preferredWidth, fallbackBottomPx));
    };
    recalc();
    window.addEventListener('resize', recalc);
    window.addEventListener('scroll', recalc, true);
    return () => {
      window.removeEventListener('resize', recalc);
      window.removeEventListener('scroll', recalc, true);
    };
  }, [open, anchorEl, preferredWidth, fallbackBottomPx]);

  return coords;
}

export interface AnchoredPopoverProps {
  open: boolean;
  onClose: () => void;
  anchorEl: HTMLElement | null | undefined;
  preferredWidth: number;
  ariaLabel: string;
  children: ReactNode;
  className?: string;
  fallbackBottomPx?: number;
}

/**
 * Shared top-layer, non-blocking anchored popover rendered into `document.body`.
 * - Locale-aware (`dir` driven by `LocaleContext`, never hardcoded RTL).
 * - Anchored directly above its trigger button and clamped inside viewport edges.
 * - ZERO background blur or dimming so the live feed remains sharp and interactive.
 * - Uses semantic surface/border/text CSS variables by default.
 */
export function AnchoredPopover({
  open,
  onClose,
  anchorEl,
  preferredWidth,
  ariaLabel,
  children,
  className = '',
  fallbackBottomPx = 74,
}: AnchoredPopoverProps) {
  const { dir } = useLocale();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const coords = useBottomAnchoredCoords(open, anchorEl, preferredWidth, fallbackBottomPx);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (panelRef.current && panelRef.current.contains(target)) return;
      if (anchorEl && anchorEl.contains(target)) return;
      if (target.closest('[data-dock-popover-trigger]')) return;
      onClose();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose, anchorEl]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={panelRef}
      dir={dir}
      role="dialog"
      aria-label={ariaLabel}
      style={{
        left: `${coords.left}px`,
        bottom: `${coords.bottom}px`,
        width: `${coords.width}px`,
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
        color: 'var(--text-primary)',
      }}
      className={`fixed z-[140] max-h-[calc(100dvh-96px)] flex flex-col font-sans rounded-2xl border shadow-[0_20px_50px_rgba(15,23,42,0.22)] ${className}`}
    >
      {children}
      {coords.caretLeft !== null && (
        <span
          aria-hidden="true"
          style={{
            left: `${coords.caretLeft}px`,
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--border)',
          }}
          className="pointer-events-none absolute -bottom-[6px] -translate-x-1/2 w-3 h-3 rotate-45 border-b border-e"
        />
      )}
    </div>,
    document.body,
  );
}
