import { useEffect, useMemo } from 'react';
import { Sparkles, X } from 'lucide-react';

interface IsraelPrideFlagEasterEggProps {
  triggerKey: number;
  onClose: () => void;
}

interface PrideThemeVariant {
  id: string;
  nameHe: string;
  messageHe: string;
  stripes: string[];
  starColor: string;
  glowColor: string;
  mode: 'silk_wave' | 'confetti_burst' | 'kaleidoscope_star' | 'floating_hearts';
}

const PRIDE_ISRAEL_VARIANTS: PrideThemeVariant[] = [
  {
    id: 'classic-rainbow-wave',
    nameHe: 'דגל ישראל בצבעי הגאווה · גל משי',
    messageHe: '🇮🇱🏳️‍🌈 אהבה, חופש וקהילה פתוחה לכולם ב-chatfxp!',
    stripes: ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982'],
    starColor: '#1d4ed8',
    glowColor: 'rgba(56, 189, 248, 0.75)',
    mode: 'silk_wave',
  },
  {
    id: 'pastel-pride-burst',
    nameHe: 'גאווה פסטלית · חגיגת קונפטי',
    messageHe: '✨ מגוון צבעים, לב אחד גדול — ביחד בישראל ובעולם!',
    stripes: ['#fb7185', '#fb923c', '#facc15', '#34d399', '#38bdf8', '#c084fc'],
    starColor: '#0284c7',
    glowColor: 'rgba(244, 114, 182, 0.75)',
    mode: 'confetti_burst',
  },
  {
    id: 'progress-pride-star',
    nameHe: 'מגן דוד גאווה מנצנץ · פריזמה',
    messageHe: '🌈 גילינו את ביצת הפסחא הסודית! קהילה חופשית, שמחה וצבעונית',
    stripes: ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7', '#ec4899'],
    starColor: '#2563eb',
    glowColor: 'rgba(168, 85, 247, 0.8)',
    mode: 'kaleidoscope_star',
  },
  {
    id: 'sunset-pride-hearts',
    nameHe: 'גאוות תל אביב · שקיעה ולבבות',
    messageHe: '💖 מאהבה חברית ועד אהבה גדולה — כולם שייכים לכאן!',
    stripes: ['#f43f5e', '#fb923c', '#fde047', '#10b981', '#0ea5e9', '#8b5cf6'],
    starColor: '#0369a1',
    glowColor: 'rgba(250, 204, 21, 0.75)',
    mode: 'floating_hearts',
  },
];

export function IsraelPrideFlagEasterEgg({
  triggerKey,
  onClose,
}: IsraelPrideFlagEasterEggProps) {
  const variant = useMemo(() => {
    if (triggerKey <= 0) return null;
    const randomIndex = Math.floor(Math.random() * PRIDE_ISRAEL_VARIANTS.length);
    return PRIDE_ISRAEL_VARIANTS[randomIndex];
  }, [triggerKey]);

  const particles = useMemo(() => {
    if (!variant) return [];
    const symbols =
      variant.mode === 'floating_hearts'
        ? ['❤️', '🧡', '💛', '💚', '💙', '💜', '✡️', '🌈']
        : variant.mode === 'kaleidoscope_star'
          ? ['✨', '🌈', '✡️', '💫', '🎉', '💜', '💙']
          : ['🏳️‍🌈', '🇮🇱', '✨', '🎊', '🌈', '💛', '💚'];
    return Array.from({ length: 26 }, (_, idx) => ({
      id: idx,
      symbol: symbols[idx % symbols.length],
      leftPct: 4 + ((idx * 37 + triggerKey * 13) % 92),
      delayMs: (idx % 9) * 160,
      durationMs: 2600 + (idx % 5) * 450,
      sizePx: 16 + (idx % 4) * 5,
    }));
  }, [variant, triggerKey]);

  useEffect(() => {
    if (triggerKey <= 0) return;
    const timer = window.setTimeout(onClose, 6200);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [triggerKey, onClose]);

  if (triggerKey <= 0 || !variant) return null;

  const stripeHeight = 180 / variant.stripes.length;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="אנימציית דגל ישראל בצבעי הגאווה"
      onClick={onClose}
    >
      {/* Floating randomized celebratory particles */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        {particles.map((p) => (
          <span
            key={p.id}
            style={{
              left: `${p.leftPct}%`,
              fontSize: `${p.sizePx}px`,
              animationDelay: `${p.delayMs}ms`,
              animationDuration: `${p.durationMs}ms`,
            }}
            className="absolute bottom-[-30px] animate-bounce opacity-90"
          >
            {p.symbol}
          </span>
        ))}
      </div>

      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-lg w-full rounded-3xl bg-white/95 dark:bg-slate-900/95 border-2 border-white/60 dark:border-slate-700 shadow-2xl p-5 sm:p-6 text-center overflow-hidden"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="סגור חגיגה"
          className="absolute top-3 left-3 p-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-l from-rose-500 via-amber-400 to-sky-500 text-white text-xs font-extrabold shadow-sm mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          {variant.nameHe}
        </div>

        {/* Animated Waving Israel Pride Flag SVG */}
        <div
          className={`relative mx-auto w-full max-w-[400px] aspect-[16/10] rounded-2xl overflow-hidden shadow-2xl border-2 border-white/80 ${
            variant.mode === 'kaleidoscope_star' ? 'animate-pulse' : ''
          }`}
          style={{
            boxShadow: `0 18px 46px -8px ${variant.glowColor}`,
          }}
        >
          <svg
            viewBox="0 0 320 180"
            className="w-full h-full block"
            role="img"
            aria-label="דגל ישראל בצבעי הגאווה"
          >
            <defs>
              <linearGradient id={`prideSheen-${triggerKey}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22">
                  <animate
                    attributeName="offset"
                    values="-0.4;1.2"
                    dur="2.2s"
                    repeatCount="indefinite"
                  />
                </stop>
                <stop offset="25%" stopColor="#000000" stopOpacity="0.08">
                  <animate
                    attributeName="offset"
                    values="-0.15;1.45"
                    dur="2.2s"
                    repeatCount="indefinite"
                  />
                </stop>
                <stop offset="50%" stopColor="#ffffff" stopOpacity="0.26">
                  <animate
                    attributeName="offset"
                    values="0.1;1.7"
                    dur="2.2s"
                    repeatCount="indefinite"
                  />
                </stop>
              </linearGradient>

              <linearGradient id={`starGrad-${triggerKey}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="50%" stopColor="#e0f2fe" />
                <stop offset="100%" stopColor={variant.starColor} />
              </linearGradient>

              <filter id={`starGlow-${triggerKey}`}>
                <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#ffffff" floodOpacity="0.95" />
              </filter>
            </defs>

            {/* Full Pride Rainbow Background Stripes */}
            {variant.stripes.map((hex, idx) => (
              <rect
                key={`${hex}-${idx}`}
                x="0"
                y={idx * stripeHeight}
                width="320"
                height={stripeHeight + 0.8}
                fill={hex}
              >
                <animate
                  attributeName="opacity"
                  values="0.92;1;0.92"
                  dur={`${1.6 + idx * 0.2}s`}
                  repeatCount="indefinite"
                />
              </rect>
            ))}

            {/* Signature Israel Flag Top & Bottom Horizontal Stripes (translucent luminous white/royal bands) */}
            <rect x="0" y="18" width="320" height="20" fill="#ffffff" fillOpacity="0.88" />
            <rect x="0" y="23" width="320" height="10" fill={variant.starColor} fillOpacity="0.86" />

            <rect x="0" y="142" width="320" height="20" fill="#ffffff" fillOpacity="0.88" />
            <rect x="0" y="147" width="320" height="10" fill={variant.starColor} fillOpacity="0.86" />

            {/* Soft luminous halo behind Star of David */}
            <circle cx="160" cy="90" r="40" fill="#ffffff" fillOpacity="0.72">
              <animate attributeName="r" values="38;43;38" dur="2.1s" repeatCount="indefinite" />
            </circle>

            {/* Animated Star of David (Magen David) */}
            <g filter={`url(#starGlow-${triggerKey})`}>
              <animateTransform
                attributeName="transform"
                type="rotate"
                values={
                  variant.mode === 'kaleidoscope_star'
                    ? '0 160 90; 360 160 90'
                    : '-6 160 90; 6 160 90; -6 160 90'
                }
                dur={variant.mode === 'kaleidoscope_star' ? '5s' : '2.8s'}
                repeatCount="indefinite"
              />
              {/* Upward triangle */}
              <polygon
                points="160,54 191,108 129,108"
                fill="none"
                stroke={variant.starColor}
                strokeWidth="6.5"
                strokeLinejoin="round"
              />
              {/* Downward triangle */}
              <polygon
                points="160,126 191,72 129,72"
                fill="none"
                stroke={variant.starColor}
                strokeWidth="6.5"
                strokeLinejoin="round"
              />
              {/* Subtle bright inner highlight */}
              <polygon
                points="160,54 191,108 129,108"
                fill="none"
                stroke={`url(#starGrad-${triggerKey})`}
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <polygon
                points="160,126 191,72 129,72"
                fill="none"
                stroke={`url(#starGrad-${triggerKey})`}
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </g>

            {/* Silk wave light sheen overlay */}
            <rect x="0" y="0" width="320" height="180" fill={`url(#prideSheen-${triggerKey})`} />
          </svg>
        </div>

        <p className="mt-4 text-sm sm:text-base font-bold text-slate-900 dark:text-white">
          {variant.messageHe}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          לחצו שוב 3 פעמים על הלוגו כדי לקבל גרסת צבעים ואנימציה אקראית חדשה 🌈
        </p>
      </div>
    </div>
  );
}
