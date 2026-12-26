import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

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
  const isMobile = vw < 768;
  const width = Math.min(preferredWidth, Math.max(220, vw - VIEWPORT_MARGIN * 2));

  if (!isMobile && anchorEl && anchorEl.isConnected) {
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
  const safeFallbackBottom = isMobile ? Math.max(70, fallbackBottomPx) : fallbackBottomPx;
  return { left, bottom: safeFallbackBottom, width, caretLeft: null };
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

interface AnchoredBottomPopoverProps {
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
 * Top-layer, non-blocking bottom-bar popover rendered into `document.body`.
 * - Always on top (`z-[140]`) so feed cards, sidebars, or headers never clip it.
 * - Anchored directly above its trigger button on desktop, and centered cleanly above
 *   the mobile tab bar (respecting safe-area insets) on narrow screens.
 * - Zero full-screen dimmed/blurred backdrop so users can see & interact with the live feed.
 * - Closes cleanly on outside click (ignoring bottom-dock trigger buttons so switching/toggling works in 1 tap) or Escape.
 */
export function AnchoredBottomPopover({
  open,
  onClose,
  anchorEl,
  preferredWidth,
  ariaLabel,
  children,
  className = '',
  fallbackBottomPx = 74,
}: AnchoredBottomPopoverProps) {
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

  const isCenteredMobile = coords.caretLeft === null;

  return createPortal(
    <div
      ref={panelRef}
      dir="rtl"
      role="dialog"
      aria-label={ariaLabel}
      style={{
        left: `${coords.left}px`,
        bottom: isCenteredMobile
          ? `calc(${coords.bottom}px + env(safe-area-inset-bottom, 0px))`
          : `${coords.bottom}px`,
        width: `${coords.width}px`,
      }}
      className={`fixed z-[140] max-h-[calc(100dvh-96px)] flex flex-col font-sans ${className}`}
    >
      {children}
      {coords.caretLeft !== null && (
        <span
          aria-hidden="true"
          style={{ left: `${coords.caretLeft}px` }}
          className="pointer-events-none absolute -bottom-[6px] -translate-x-1/2 w-3 h-3 rotate-45 bg-inherit border-b border-r border-inherit"
        />
      )}
    </div>,
    document.body,
  );
}
