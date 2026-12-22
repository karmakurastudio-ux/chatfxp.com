import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import {
  GripHorizontal,
  MessageCircle,
  Minus,
  PanelLeft,
  PanelRight,
  X,
} from 'lucide-react';

export type MagneticDockSide = 'left' | 'right' | 'float';

interface PersistedDockState {
  side: MagneticDockSide;
  minimized: boolean;
  floatX: number;
  floatY: number;
}

interface DraggableMagneticDockProps {
  open: boolean;
  title: string;
  subtitle?: string;
  badgeCount?: number;
  zIndex?: number;
  storageKey?: string;
  onBringToFront?: () => void;
  onClose: () => void;
  children: ReactNode;
}

const DEFAULT_STATE: PersistedDockState = {
  side: 'left',
  minimized: false,
  floatX: 24,
  floatY: 88,
};

function loadDockState(key: string): PersistedDockState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedDockState>;
    const side: MagneticDockSide =
      parsed.side === 'left' || parsed.side === 'right' || parsed.side === 'float'
        ? parsed.side
        : 'left';
    return {
      side,
      minimized: Boolean(parsed.minimized),
      floatX: typeof parsed.floatX === 'number' ? parsed.floatX : 24,
      floatY: typeof parsed.floatY === 'number' ? parsed.floatY : 88,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

/**
 * Gamer-in-Control Draggable & Magnetic-Snap Floating Window.
 * - Drag freely anywhere by the header bar (mouse or touch)
 * - Releases near the left or right viewport edge magnetically snap & dock to that side
 * - Instant 1-click Snap Left / Snap Right / Minimize to Edge Pill / Close
 */
export function DraggableMagneticDock({
  open,
  title,
  subtitle,
  badgeCount = 0,
  zIndex = 45,
  storageKey = 'chatfxp-chat-dock-v1',
  onBringToFront,
  onClose,
  children,
}: DraggableMagneticDockProps) {
  const [dock, setDock] = useState<PersistedDockState>(() => loadDockState(storageKey));
  const [dragging, setDragging] = useState(false);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [snapPreview, setSnapPreview] = useState<'left' | 'right' | null>(null);
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1280, h: 800 },
  );

  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number; width: number; height: number }>({
    dx: 0,
    dy: 0,
    width: 360,
    height: 540,
  });

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(dock));
    } catch {
      // ignore storage quota
    }
  }, [dock, storageKey]);

  // Escape key returns/minimizes focused floating panel smoothly
  useEffect(() => {
    if (!open || dock.minimized) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDock((prev) => ({ ...prev, minimized: true }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, dock.minimized]);

  const panelWidth = Math.min(390, Math.max(296, viewport.w - 20));
  const isCompactHeight = viewport.h < 560;
  const panelHeight = Math.min(
    isCompactHeight ? viewport.h - 76 : 620,
    Math.max(320, viewport.h - 128),
  );

  const handleDragStart = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if ((e.target as HTMLElement).closest('button')) return;
      onBringToFront?.();
      const rect = panelRef.current?.getBoundingClientRect();
      if (!rect) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragOffsetRef.current = {
        dx: e.clientX - rect.left,
        dy: e.clientY - rect.top,
        width: rect.width,
        height: rect.height,
      };
      setDragging(true);
      setDragPos({ x: rect.left, y: rect.top });
    },
    [onBringToFront],
  );

  const handleDragMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!dragging) return;
      const { dx, dy, width, height } = dragOffsetRef.current;
      const nextX = clamp(e.clientX - dx, 8, Math.max(8, viewport.w - width - 8));
      const nextY = clamp(e.clientY - dy, 54, Math.max(54, viewport.h - height - 16));
      setDragPos({ x: nextX, y: nextY });

      const edgeThreshold = Math.min(84, viewport.w * 0.14);
      if (nextX <= edgeThreshold) {
        setSnapPreview('left');
      } else if (nextX + width >= viewport.w - edgeThreshold) {
        setSnapPreview('right');
      } else {
        setSnapPreview(null);
      }
    },
    [dragging, viewport.w, viewport.h],
  );

  const handleDragEnd = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!dragging) return;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
      setDragging(false);

      if (snapPreview === 'left') {
        setDock((prev) => ({ ...prev, side: 'left', minimized: false }));
      } else if (snapPreview === 'right') {
        setDock((prev) => ({ ...prev, side: 'right', minimized: false }));
      } else if (dragPos) {
        setDock((prev) => ({
          ...prev,
          side: 'float',
          minimized: false,
          floatX: dragPos.x,
          floatY: dragPos.y,
        }));
      }
      setDragPos(null);
      setSnapPreview(null);
    },
    [dragging, snapPreview, dragPos],
  );

  if (!open) return null;

  // Minimized Magnetic Edge Pill (snapped neatly to left or right edge, out of the way!)
  if (dock.minimized) {
    const isRight = dock.side === 'right';
    return (
      <div
        style={{ zIndex }}
        className={`fixed bottom-20 lg:bottom-14 ${isRight ? 'right-0' : 'left-0'} flex items-center`}
      >
        <div
          className={`flex items-center gap-1 bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xl border border-slate-700/60 dark:border-slate-200 ${
            isRight ? 'rounded-l-2xl pl-2 pr-1.5' : 'rounded-r-2xl pr-2 pl-1.5'
          } py-1.5`}
        >
          <button
            type="button"
            onClick={() => {
              onBringToFront?.();
              setDock((prev) => ({ ...prev, minimized: false }));
            }}
            className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-semibold whitespace-nowrap"
            title={`פתח ${title}`}
          >
            <MessageCircle className="w-4 h-4 text-blue-400 dark:text-blue-600 shrink-0" />
            <span>{title}</span>
            {badgeCount > 0 && (
              <span className="min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-mono tabular-nums font-bold flex items-center justify-center">
                {badgeCount > 9 ? '9+' : badgeCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() =>
              setDock((prev) => ({ ...prev, side: prev.side === 'right' ? 'left' : 'right' }))
            }
            title={isRight ? 'הצמד לצד שמאל' : 'הצמד לצד ימין'}
            aria-label={isRight ? 'הצמד לצד שמאל' : 'הצמד לצד ימין'}
            className="h-7 w-7 rounded-lg hover:bg-white/15 dark:hover:bg-slate-200 flex items-center justify-center transition-colors"
          >
            {isRight ? <PanelLeft className="w-3.5 h-3.5" /> : <PanelRight className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            title="סגור צ׳אט"
            aria-label="סגור צ׳אט"
            className="h-7 w-7 rounded-lg hover:bg-rose-600 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // Compute exact position (dragging OR snapped side OR custom floating coordinates)
  let posStyle: React.CSSProperties;
  if (dragging && dragPos) {
    posStyle = {
      left: dragPos.x,
      top: dragPos.y,
      width: panelWidth,
      height: panelHeight,
      zIndex: zIndex + 5,
    };
  } else if (dock.side === 'left') {
    posStyle = {
      left: 10,
      bottom: viewport.w < 1024 ? 66 : 50,
      width: panelWidth,
      height: panelHeight,
      zIndex,
    };
  } else if (dock.side === 'right') {
    posStyle = {
      right: 10,
      bottom: viewport.w < 1024 ? 66 : 50,
      width: panelWidth,
      height: panelHeight,
      zIndex,
    };
  } else {
    posStyle = {
      left: clamp(dock.floatX, 8, Math.max(8, viewport.w - panelWidth - 8)),
      top: clamp(dock.floatY, 56, Math.max(56, viewport.h - panelHeight - 66)),
      width: panelWidth,
      height: panelHeight,
      zIndex,
    };
  }

  return (
    <>
      {/* Live Magnetic Snap Preview Zone (visible while dragging near left or right edge) */}
      {dragging && snapPreview && (
        <div
          aria-hidden="true"
          style={{ zIndex: zIndex + 2 }}
          className={`fixed top-14 bottom-16 w-20 pointer-events-none transition-opacity duration-150 ${
            snapPreview === 'left'
              ? 'left-2 rounded-2xl bg-blue-500/20 border-2 border-dashed border-blue-500/80'
              : 'right-2 rounded-2xl bg-blue-500/20 border-2 border-dashed border-blue-500/80'
          }`}
        />
      )}

      <div
        ref={panelRef}
        style={posStyle}
        onPointerDown={() => onBringToFront?.()}
        className={`fixed flex flex-col rounded-2xl overflow-hidden bg-white dark:bg-[#0F172A] border border-slate-300/90 dark:border-slate-700 shadow-2xl ${
          dragging ? 'select-none ring-2 ring-blue-500/70 scale-[1.01]' : 'transition-[box-shadow,transform] duration-150'
        }`}
      >
        {/* Draggable Magnetic Window Title Bar */}
        <div
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          style={{ touchAction: 'none' }}
          className="h-10 px-2.5 bg-slate-100/95 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing shrink-0"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <GripHorizontal className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
              {title}
            </span>
            {subtitle && (
              <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400 truncate">
                · {subtitle}
              </span>
            )}
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setDock((prev) => ({ ...prev, side: 'right', minimized: false }))}
              title="מגנט לצד ימין"
              aria-label="מגנט לצד ימין"
              className={`h-7 w-7 rounded-lg flex items-center justify-center transition-colors ${
                dock.side === 'right'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <PanelRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDock((prev) => ({ ...prev, side: 'left', minimized: false }))}
              title="מגנט לצד שמאל"
              aria-label="מגנט לצד שמאל"
              className={`h-7 w-7 rounded-lg flex items-center justify-center transition-colors ${
                dock.side === 'left'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <PanelLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDock((prev) => ({ ...prev, minimized: true }))}
              title="מזער לצד המסך"
              aria-label="מזער צ׳אט לצד המסך"
              className="h-7 w-7 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="סגור חלון"
              aria-label="סגור חלון צ׳אט"
              className="h-7 w-7 rounded-lg text-slate-500 hover:bg-rose-100 dark:hover:bg-rose-950/60 hover:text-rose-600 flex items-center justify-center transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Window Body */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{children}</div>
      </div>
    </>
  );
}
