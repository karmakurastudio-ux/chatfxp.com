import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { RefreshCw, Sparkles, X } from 'lucide-react';

export interface LogoHapticOrigin {
  x: number;
  y: number;
}

export interface LogoClickHapticBurst {
  id: number;
  label: string;
  x: number;
  y: number;
  step: number;
  accent: string;
  glow: string;
}

interface IsraelPrideFlagEasterEggProps {
  triggerKey: number;
  origin?: LogoHapticOrigin | null;
  onClose: () => void;
  onCycleVariant?: () => void;
}

interface PrideThemeVariant {
  id: string;
  nameHe: string;
  stripes: string[];
  bandAccent: string;
  bandGlow: string;
  starPrimary: string;
  starSecondary: string;
  rimGradient: string;
  ambientA: string;
  ambientB: string;
  ambientC: string;
  mode: 'silk_wave' | 'confetti_burst' | 'kaleidoscope_star' | 'floating_hearts';
}

const PRIDE_ISRAEL_VARIANTS: PrideThemeVariant[] = [
  {
    id: 'classic-rainbow-wave',
    nameHe: 'גל משי · צבעי הגאווה',
    stripes: ['#e40303', '#ff7a00', '#ffe600', '#00a843', '#1e5bff', '#8b2cf5'],
    bandAccent: '#1d4ed8',
    bandGlow: 'rgba(56, 189, 248, 0.85)',
    starPrimary: '#38bdf8',
    starSecondary: '#c084fc',
    rimGradient: 'linear-gradient(120deg, #ff4d4d, #ffbe0b, #10b981, #38bdf8, #a855f7, #ec4899, #ff4d4d)',
    ambientA: 'rgba(244, 63, 94, 0.34)',
    ambientB: 'rgba(56, 189, 248, 0.34)',
    ambientC: 'rgba(168, 85, 247, 0.30)',
    mode: 'silk_wave',
  },
  {
    id: 'pastel-pride-burst',
    nameHe: 'זריחת קריסטל · קונפטי צבעוני',
    stripes: ['#fb7185', '#fb923c', '#fde047', '#34d399', '#38bdf8', '#c084fc'],
    bandAccent: '#0284c7',
    bandGlow: 'rgba(244, 114, 182, 0.85)',
    starPrimary: '#67e8f9',
    starSecondary: '#f472b6',
    rimGradient: 'linear-gradient(120deg, #fb7185, #fde047, #34d399, #38bdf8, #e879f9, #fb7185)',
    ambientA: 'rgba(244, 114, 182, 0.34)',
    ambientB: 'rgba(250, 204, 21, 0.24)',
    ambientC: 'rgba(56, 189, 248, 0.32)',
    mode: 'confetti_burst',
  },
  {
    id: 'progress-pride-star',
    nameHe: 'פריזמת יהלום · מגן דוד מואר',
    stripes: ['#ef4444', '#f97316', '#facc15', '#22c55e', '#0ea5e9', '#6366f1', '#ec4899'],
    bandAccent: '#2563eb',
    bandGlow: 'rgba(168, 85, 247, 0.90)',
    starPrimary: '#a5f3fc',
    starSecondary: '#fbbf24',
    rimGradient: 'linear-gradient(120deg, #22d3ee, #a855f7, #ec4899, #fbbf24, #34d399, #22d3ee)',
    ambientA: 'rgba(139, 92, 246, 0.38)',
    ambientB: 'rgba(34, 211, 238, 0.32)',
    ambientC: 'rgba(251, 191, 36, 0.24)',
    mode: 'kaleidoscope_star',
  },
  {
    id: 'sunset-pride-hearts',
    nameHe: 'שקיעת תל אביב · לבבות זכוכית',
    stripes: ['#f43f5e', '#ff7b29', '#fde047', '#10b981', '#0ea5e9', '#9333ea'],
    bandAccent: '#0369a1',
    bandGlow: 'rgba(251, 191, 36, 0.85)',
    starPrimary: '#fde68a',
    starSecondary: '#fb7185',
    rimGradient: 'linear-gradient(120deg, #f43f5e, #fb923c, #fde047, #0ea5e9, #c084fc, #f43f5e)',
    ambientA: 'rgba(251, 146, 60, 0.34)',
    ambientB: 'rgba(244, 63, 94, 0.34)',
    ambientC: 'rgba(14, 165, 233, 0.30)',
    mode: 'floating_hearts',
  },
];

const SPARK_ANGLES = [0, 40, 80, 120, 165, 210, 255, 300, 335];
const AUTO_CLOSE_MS = 9500;

const MODAL_STAR_SPARKLES = [
  { x: 50, y: 12, size: 14, delay: 0, color: '#fde68a' },
  { x: 77, y: 31, size: 11, delay: 0.45, color: '#ffffff' },
  { x: 78, y: 69, size: 13, delay: 0.9, color: '#bae6fd' },
  { x: 50, y: 88, size: 11, delay: 1.35, color: '#fde047' },
  { x: 22, y: 69, size: 14, delay: 0.3, color: '#f5d0fe' },
  { x: 23, y: 31, size: 10, delay: 1.05, color: '#fef08a' },
  { x: 63, y: 20, size: 8, delay: 1.6, color: '#ffffff' },
  { x: 37, y: 80, size: 9, delay: 0.7, color: '#fbcfe8' },
];

/**
 * Lightweight fixed overlay for header logo click tactile feedback:
 * concentric glowing shockwave ripples, mini radiating sparks, and +1/+2/+3! badges.
 */
export function LogoClickHapticOverlay({ bursts }: { bursts: LogoClickHapticBurst[] }) {
  if (bursts.length === 0 || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 pointer-events-none z-[140] overflow-hidden" aria-hidden="true">
      {bursts.map((burst) => (
        <div
          key={burst.id}
          style={{ left: `${burst.x}px`, top: `${burst.y}px` }}
          className="fixed w-0 h-0"
        >
          {/* Concentric glowing shockwave rings */}
          <span
            className="pride-ripple-ring absolute left-0 top-0 w-10 h-10 rounded-full border-2"
            style={{
              borderColor: burst.accent,
              boxShadow: `0 0 18px ${burst.glow}`,
            }}
          />
          {burst.step >= 2 && (
            <span
              className="pride-ripple-ring absolute left-0 top-0 w-12 h-12 rounded-full border"
              style={{
                borderColor: '#ffffff',
                boxShadow: `0 0 22px ${burst.glow}`,
                animationDelay: '110ms',
              }}
            />
          )}
          {burst.step >= 3 && (
            <span
              className="pride-ripple-ring absolute left-0 top-0 w-14 h-14 rounded-full border-2"
              style={{
                borderColor: '#fde047',
                boxShadow: '0 0 28px rgba(250, 204, 21, 0.9)',
                animationDelay: '210ms',
              }}
            />
          )}

          {/* Micro radiating spark particles */}
          {SPARK_ANGLES.slice(0, burst.step >= 3 ? 9 : burst.step === 2 ? 7 : 5).map((angle, i) => (
            <span
              key={angle}
              className="pride-spark-dot absolute left-0 top-0 rounded-full"
              style={
                {
                  width: burst.step >= 3 ? '6px' : '4.5px',
                  height: burst.step >= 3 ? '6px' : '4.5px',
                  backgroundColor:
                    i % 3 === 0 ? burst.accent : i % 3 === 1 ? '#fde047' : '#ffffff',
                  boxShadow: `0 0 10px ${burst.glow}`,
                  '--spark-angle': `${angle + (burst.id % 25)}deg`,
                } as React.CSSProperties
              }
            />
          ))}

          {/* Tactile floating click feedback pill (+1 / +2 / +3! ✨) */}
          <span
            dir="ltr"
            className="pride-float-badge absolute left-0 top-0 inline-flex items-center gap-0.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-black tracking-tight text-white border border-white/60 shadow-lg"
            style={{
              background:
                burst.step >= 3
                  ? 'linear-gradient(110deg, #e40303, #ff8c00, #16a34a, #2563eb, #9333ea)'
                  : burst.step === 2
                    ? 'linear-gradient(110deg, #ec4899, #8b5cf6)'
                    : 'linear-gradient(110deg, #0ea5e9, #3b82f6)',
              boxShadow: `0 6px 20px ${burst.glow}`,
            }}
          >
            {burst.label}
          </span>
        </div>
      ))}
    </div>,
    document.body,
  );
}

/**
 * High-DPI 2D canvas rendering a fluid 3D undulating silk Israeli pride flag
 * with real-time wave-slope specular lighting and drifting gold-flecked sparkles.
 */
function WavingSilkFlagCanvas({
  variant,
  triggerKey,
}: {
  variant: PrideThemeVariant;
  triggerKey: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const startTime = performance.now();

    const width = 640;
    const height = 400;
    canvas.width = width;
    canvas.height = height;

    // Pre-seed silk crest sparkles
    const sparkles = Array.from({ length: 24 }, (_, idx) => ({
      u: (idx * 0.173 + 0.08) % 1,
      v: (idx * 0.291 + 0.12) % 1,
      phase: idx * 1.17 + triggerKey * 0.7,
      speed: 0.9 + (idx % 5) * 0.28,
      radius: 1.4 + (idx % 3) * 1.1,
      color: idx % 2 === 0 ? '#fffbeb' : '#e0f2fe',
    }));

    const drawFrame = (now: number) => {
      const elapsed = prefersReduced ? 0.6 : (now - startTime) * 0.001;
      ctx.clearRect(0, 0, width, height);

      // Subtle atmospheric backdrop inside the flag viewport so curved flag edges glow cleanly
      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        40,
        width * 0.5,
        height * 0.5,
        width * 0.62,
      );
      bgGrad.addColorStop(0, 'rgba(30, 41, 59, 0.95)');
      bgGrad.addColorStop(1, 'rgba(6, 10, 22, 0.98)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Flag placement margins so the billowing top/bottom edges are visibly wavy in 3D
      const flagLeft = 18;
      const flagRight = width - 18;
      const flagWidth = flagRight - flagLeft;
      const flagCenterY = height * 0.5;
      const baseFlagHeight = height * 0.78;
      const slices = 160;
      const sliceW = flagWidth / slices;
      const stripeCount = variant.stripes.length;

      // Pass 1: Soft volumetric drop halo beneath the undulating flag
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= slices; i++) {
        const u = i / slices;
        const x = flagLeft + u * flagWidth;
        const env = 0.35 + 0.65 * Math.sin(u * Math.PI * 0.92 + 0.12);
        const w1 = Math.sin(u * Math.PI * 3.1 - elapsed * 2.9);
        const w2 = Math.sin(u * Math.PI * 5.7 - elapsed * 4.1 + 1.2) * 0.32;
        const dy = (w1 + w2) * 14 * env;
        const topY = flagCenterY - baseFlagHeight * 0.5 + dy + 10;
        if (i === 0) ctx.moveTo(x, topY);
        else ctx.lineTo(x, topY);
      }
      for (let i = slices; i >= 0; i--) {
        const u = i / slices;
        const x = flagLeft + u * flagWidth;
        const env = 0.35 + 0.65 * Math.sin(u * Math.PI * 0.92 + 0.12);
        const w1 = Math.sin(u * Math.PI * 3.1 - elapsed * 2.9 + 0.3);
        const w2 = Math.sin(u * Math.PI * 5.7 - elapsed * 4.1 + 1.5) * 0.32;
        const dy = (w1 + w2) * 14 * env;
        const botY = flagCenterY + baseFlagHeight * 0.5 + dy + 14;
        ctx.lineTo(x, botY);
      }
      ctx.closePath();
      const underGlow = ctx.createLinearGradient(flagLeft, 0, flagRight, 0);
      underGlow.addColorStop(0, variant.stripes[0] + '66');
      underGlow.addColorStop(0.5, variant.bandGlow);
      underGlow.addColorStop(1, variant.stripes[variant.stripes.length - 1] + '66');
      ctx.fillStyle = underGlow;
      ctx.fill();
      ctx.restore();

      // Pass 2: Render waving 3D silk cloth column-by-column
      for (let i = 0; i < slices; i++) {
        const u0 = i / slices;
        const u1 = (i + 1) / slices;
        const um = (u0 + u1) * 0.5;
        const x = flagLeft + u0 * flagWidth;

        // Perspective billowing envelope
        const env = 0.48 + 0.52 * Math.sin(um * Math.PI * 0.88 + 0.25);
        const phase = um * Math.PI * 3.1 - elapsed * 2.9;
        const phase2 = um * Math.PI * 5.6 - elapsed * 4.0 + 1.1;

        const waveOffsetTop = (Math.sin(phase) + Math.sin(phase2) * 0.32) * 16 * env;
        const waveOffsetBot =
          (Math.sin(phase + 0.26) + Math.sin(phase2 + 0.22) * 0.32) * 16 * env;

        // Wave slope drives realistic silk highlight & velvet fold shadow
        const slope =
          Math.cos(phase) * 0.78 + Math.cos(phase2) * 0.26;
        const crestDepth = Math.sin(phase) * 0.5 + 0.5;

        // Subtle foreshortening height breathe along wave crest
        const localHeight = baseFlagHeight * (0.94 + crestDepth * 0.12);
        const topY = flagCenterY - localHeight * 0.5 + waveOffsetTop;
        const botY = flagCenterY + localHeight * 0.5 + waveOffsetBot;
        const colH = botY - topY;
        const w = sliceW + 1.05;

        // Rainbow silk stripes
        const stripeH = colH / stripeCount;
        for (let s = 0; s < stripeCount; s++) {
          ctx.fillStyle = variant.stripes[s];
          ctx.fillRect(x, topY + s * stripeH, w, stripeH + 0.8);
        }

        // Signature Israeli Flag horizontal luminous white & royal blue bands
        const bandTopY = topY + colH * 0.088;
        const bandBotY = topY + colH * 0.792;
        const bandOuterH = colH * 0.12;
        const bandInnerH = colH * 0.056;
        const bandInnerOffset = (bandOuterH - bandInnerH) * 0.5;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.90)';
        ctx.fillRect(x, bandTopY, w, bandOuterH);
        ctx.fillRect(x, bandBotY, w, bandOuterH);

        ctx.fillStyle = variant.bandAccent;
        ctx.fillRect(x, bandTopY + bandInnerOffset, w, bandInnerH);
        ctx.fillRect(x, bandBotY + bandInnerOffset, w, bandInnerH);

        // Specular 3D silk fold highlight / velvet trough shadow
        if (slope > 0) {
          ctx.fillStyle = `rgba(255, 255, 255, ${(slope * 0.34).toFixed(3)})`;
          ctx.fillRect(x, topY, w, colH);
        } else {
          ctx.fillStyle = `rgba(8, 12, 28, ${(-slope * 0.36).toFixed(3)})`;
          ctx.fillRect(x, topY, w, colH);
        }

        // Travelling diagonal prismatic silk sheen
        const sheenPos = ((elapsed * 0.38) % 1.8) - 0.4;
        const sheenDist = Math.abs(um - sheenPos);
        if (sheenDist < 0.16) {
          const alpha = (1 - sheenDist / 0.16) * 0.28;
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.fillRect(x, topY, w, colH);
        }
      }

      // Pass 3: Luminous rim edge along waving top & bottom contour
      const drawEdgeHighlight = (isTop: boolean) => {
        ctx.beginPath();
        for (let i = 0; i <= slices; i++) {
          const u = i / slices;
          const x = flagLeft + u * flagWidth;
          const env = 0.48 + 0.52 * Math.sin(u * Math.PI * 0.88 + 0.25);
          const phase = u * Math.PI * 3.1 - elapsed * 2.9;
          const phase2 = u * Math.PI * 5.6 - elapsed * 4.0 + 1.1;
          const waveOffset = isTop
            ? (Math.sin(phase) + Math.sin(phase2) * 0.32) * 16 * env
            : (Math.sin(phase + 0.26) + Math.sin(phase2 + 0.22) * 0.32) * 16 * env;
          const crestDepth = Math.sin(phase) * 0.5 + 0.5;
          const localHeight = baseFlagHeight * (0.94 + crestDepth * 0.12);
          const y = isTop
            ? flagCenterY - localHeight * 0.5 + waveOffset
            : flagCenterY + localHeight * 0.5 + waveOffset;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = isTop ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = isTop ? 2.2 : 1.5;
        ctx.stroke();
      };
      drawEdgeHighlight(true);
      drawEdgeHighlight(false);

      // Pass 4: Luminous central soft aura behind the crystal Star of David
      const centerAura = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        12,
        width * 0.5,
        height * 0.5,
        118,
      );
      centerAura.addColorStop(0, 'rgba(255, 255, 255, 0.82)');
      centerAura.addColorStop(0.38, 'rgba(224, 242, 254, 0.36)');
      centerAura.addColorStop(0.7, 'rgba(192, 132, 252, 0.14)');
      centerAura.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = centerAura;
      ctx.fillRect(0, 0, width, height);

      // Pass 5: Gold-flecked micro-sparkles gliding along waving cloth
      sparkles.forEach((sp) => {
        const x = flagLeft + sp.u * flagWidth;
        const env = 0.48 + 0.52 * Math.sin(sp.u * Math.PI * 0.88 + 0.25);
        const waveY =
          Math.sin(sp.u * Math.PI * 3.1 - elapsed * 2.9 + 0.14) * 14 * env;
        const y = flagCenterY + (sp.v - 0.5) * baseFlagHeight * 0.86 + waveY;
        const twinkle = Math.max(0, Math.sin(elapsed * sp.speed * 2.8 + sp.phase));
        if (twinkle < 0.15) return;

        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = twinkle * 0.9;
        ctx.fillStyle = sp.color;
        const r = sp.radius * (0.7 + twinkle * 0.9);
        ctx.beginPath();
        ctx.moveTo(0, -r * 2.1);
        ctx.quadraticCurveTo(r * 0.35, -r * 0.35, r * 2.1, 0);
        ctx.quadraticCurveTo(r * 0.35, r * 0.35, 0, r * 2.1);
        ctx.quadraticCurveTo(-r * 0.35, r * 0.35, -r * 2.1, 0);
        ctx.quadraticCurveTo(-r * 0.35, -r * 0.35, 0, -r * 2.1);
        ctx.fill();
        ctx.restore();
      });

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [variant, triggerKey]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full block object-cover"
      aria-hidden="true"
    />
  );
}

/**
 * Intricate glowing 3D crystal-glass Magen David with prismatic refractions,
 * interlocking woven bevel depth, specular sweeps, and gold-flecked sparkles.
 */
function CrystalMagenDavid({
  variant,
  triggerKey,
}: {
  variant: PrideThemeVariant;
  triggerKey: number;
}) {
  const uid = `crystal-${triggerKey}`;
  const animClass =
    variant.mode === 'kaleidoscope_star'
      ? 'pride-star-kaleidoscope'
      : 'pride-star-breathe';

  return (
    <div
      className={`pointer-events-none absolute left-1/2 top-1/2 w-[150px] h-[150px] sm:w-[178px] sm:h-[178px] ${animClass}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible">
        <defs>
          <radialGradient id={`${uid}-aura`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="40%" stopColor={variant.starPrimary} stopOpacity="0.52" />
            <stop offset="72%" stopColor={variant.starSecondary} stopOpacity="0.28" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`${uid}-glassA`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="28%" stopColor="#bae6fd" stopOpacity="0.88" />
            <stop offset="56%" stopColor={variant.bandAccent} stopOpacity="0.92" />
            <stop offset="82%" stopColor="#818cf8" stopOpacity="0.90" />
            <stop offset="100%" stopColor="#f5d0fe" stopOpacity="0.95" />
          </linearGradient>

          <linearGradient id={`${uid}-glassB`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.95" />
            <stop offset="30%" stopColor="#67e8f9" stopOpacity="0.90" />
            <stop offset="60%" stopColor="#1d4ed8" stopOpacity="0.92" />
            <stop offset="85%" stopColor="#c084fc" stopOpacity="0.90" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.96" />
          </linearGradient>

          <linearGradient id={`${uid}-prismSweep`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0">
              <animate attributeName="offset" values="-0.5;1.1" dur="2.6s" repeatCount="indefinite" />
            </stop>
            <stop offset="45%" stopColor="#fde68a" stopOpacity="0.9">
              <animate attributeName="offset" values="-0.15;1.45" dur="2.6s" repeatCount="indefinite" />
            </stop>
            <stop offset="65%" stopColor="#ffffff" stopOpacity="1">
              <animate attributeName="offset" values="0;1.6" dur="2.6s" repeatCount="indefinite" />
            </stop>
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0">
              <animate attributeName="offset" values="0.35;1.95" dur="2.6s" repeatCount="indefinite" />
            </stop>
          </linearGradient>

          <filter id={`${uid}-glow`} x="-35%" y="-35%" width="170%" height="170%">
            <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#0f172a" floodOpacity="0.45" />
            <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor={variant.starPrimary} floodOpacity="0.9" />
            <feDropShadow dx="0" dy="0" stdDeviation="2.2" floodColor="#ffffff" floodOpacity="0.95" />
          </filter>
        </defs>

        {/* Volumetric prismatic halo behind crystal star */}
        <circle cx="100" cy="100" r="84" fill={`url(#${uid}-aura)`}>
          <animate attributeName="r" values="78;90;78" dur="2.4s" repeatCount="indefinite" />
        </circle>

        {/* Translucent prismatic hexagon crystal core */}
        <polygon
          points="100,66 130,83 130,117 100,134 70,117 70,83"
          fill="rgba(255, 255, 255, 0.24)"
          stroke="rgba(255, 255, 255, 0.55)"
          strokeWidth="1"
        />
        {/* Internal crystal refraction facets */}
        <polygon points="100,66 130,83 100,100" fill="rgba(56, 189, 248, 0.26)" />
        <polygon points="130,83 130,117 100,100" fill="rgba(168, 85, 247, 0.24)" />
        <polygon points="130,117 100,134 100,100" fill="rgba(251, 191, 36, 0.24)" />
        <polygon points="100,134 70,117 100,100" fill="rgba(16, 185, 129, 0.22)" />
        <polygon points="70,117 70,83 100,100" fill="rgba(244, 63, 94, 0.22)" />
        <polygon points="70,83 100,66 100,100" fill="rgba(255, 255, 255, 0.34)" />

        {/* Main 3D Bevelled Crystal-Glass Triangles */}
        <g filter={`url(#${uid}-glow)`}>
          {/* Upward triangle outer dark bevel depth */}
          <polygon
            points="100,32 159,134 41,134"
            fill="none"
            stroke="rgba(15, 23, 42, 0.55)"
            strokeWidth="18"
            strokeLinejoin="round"
          />
          {/* Downward triangle outer dark bevel depth */}
          <polygon
            points="100,168 159,66 41,66"
            fill="none"
            stroke="rgba(15, 23, 42, 0.55)"
            strokeWidth="18"
            strokeLinejoin="round"
          />

          {/* Upward crystal body */}
          <polygon
            points="100,32 159,134 41,134"
            fill="none"
            stroke={`url(#${uid}-glassA)`}
            strokeWidth="13"
            strokeLinejoin="round"
          />
          {/* Downward crystal body */}
          <polygon
            points="100,168 159,66 41,66"
            fill="none"
            stroke={`url(#${uid}-glassB)`}
            strokeWidth="13"
            strokeLinejoin="round"
          />

          {/* Subtle gold/white razor bevel edge highlights */}
          <polygon
            points="100,32 159,134 41,134"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.92"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <polygon
            points="100,168 159,66 41,66"
            fill="none"
            stroke="#fef9c3"
            strokeOpacity="0.88"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />

          {/* Travelling prismatic glint sweep */}
          <polygon
            points="100,32 159,134 41,134"
            fill="none"
            stroke={`url(#${uid}-prismSweep)`}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <polygon
            points="100,168 159,66 41,66"
            fill="none"
            stroke={`url(#${uid}-prismSweep)`}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
        </g>

        {/* Gold-flecked orbiting sparkles at the crystal star tips */}
        {MODAL_STAR_SPARKLES.map((s, idx) => (
          <g
            key={idx}
            transform={`translate(${s.x * 2}, ${s.y * 2})`}
          >
            <g
              className="pride-sparkle-twinkle"
              style={{ animationDelay: `${s.delay}s`, transformOrigin: 'center' }}
            >
              <path
                d={`M0,-${s.size} Q${s.size * 0.2},-${s.size * 0.2} ${s.size},0 Q${s.size * 0.2},${s.size * 0.2} 0,${s.size} Q-${s.size * 0.2},${s.size * 0.2} -${s.size},0 Q-${s.size * 0.2},-${s.size * 0.2} 0,-${s.size} Z`}
                fill={s.color}
              />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Full-viewport 60fps canvas torrent:
 * - Glowing concentric shockwave ripples at the clicked logo origin
 * - Fluid 3D rainbow silk ribbons arcing from the logo toward the center modal
 * - Translucent glass hearts with specular crescent highlights
 * - Micro-confetti, iridescent sparks, and gold-flecked diamond starbursts
 */
function RibbonExplosionCanvas({
  variant,
  origin,
  triggerKey,
}: {
  variant: PrideThemeVariant;
  origin: LogoHapticOrigin;
  triggerKey: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const ox = origin.x;
    const oy = origin.y;
    const cx = vw * 0.5;
    const cy = vh * 0.5;
    const startTime = performance.now();

    const palette = variant.stripes;

    // 1. Shockwave ripples originating at clicked logo
    const ripples = [
      { delay: 0, maxR: Math.max(vw, vh) * 0.42, color: palette[0], width: 4 },
      { delay: 0.14, maxR: Math.max(vw, vh) * 0.36, color: palette[3], width: 3 },
      { delay: 0.28, maxR: Math.max(vw, vh) * 0.30, color: '#fde68a', width: 2.5 },
    ];

    // 2. Fluid 3D rainbow silk ribbons cascading from logo -> center -> orbiting gracefully
    const ribbons = Array.from({ length: 12 }, (_, idx) => {
      const spread = (idx / 11 - 0.5) * 2.1;
      const side = idx % 2 === 0 ? 1 : -1;
      return {
        colorA: palette[idx % palette.length],
        colorB: palette[(idx + 2) % palette.length],
        colorC: palette[(idx + 4) % palette.length],
        delay: idx * 0.045,
        duration: 1.55 + (idx % 4) * 0.22,
        ctrlOffsetX: side * (110 + (idx % 5) * 58),
        ctrlOffsetY: spread * (135 + (idx % 4) * 42) - 40,
        endAngle: (idx / 12) * Math.PI * 2 + triggerKey * 0.45,
        endRadiusX: Math.min(vw * 0.40, 340) + (idx % 3) * 44,
        endRadiusY: Math.min(vh * 0.35, 250) + (idx % 3) * 32,
        waveFreq: 2.2 + (idx % 3) * 0.85,
        waveAmp: 18 + (idx % 4) * 9,
        width: 9 + (idx % 4) * 4.5,
        phase: idx * 0.9,
      };
    });

    // 3. Particle torrent (micro-confetti, translucent glass hearts, iridescent sparks, gold stars)
    type ParticleKind = 'heart' | 'confetti' | 'spark' | 'star';
    const particleCount = variant.mode === 'confetti_burst' ? 120 : 96;
    const particles = Array.from({ length: particleCount }, (_, idx) => {
      const kind: ParticleKind =
        variant.mode === 'floating_hearts'
          ? idx % 3 === 0
            ? 'heart'
            : idx % 4 === 1
              ? 'star'
              : idx % 2 === 0
                ? 'spark'
                : 'confetti'
          : idx % 7 === 0
            ? 'heart'
            : idx % 5 === 0
              ? 'star'
              : idx % 2 === 0
                ? 'confetti'
                : 'spark';

      // Aim strongly from logo toward center with playful fan spread
      const baseAngle = Math.atan2(cy - oy, cx - ox);
      const fanSpread = (Math.random() - 0.5) * 2.15;
      const angle = baseAngle + fanSpread;
      const speed = 220 + Math.random() * 580;

      return {
        kind,
        x: ox + (Math.random() - 0.5) * 18,
        y: oy + (Math.random() - 0.5) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40 - Math.random() * 90,
        size:
          kind === 'heart'
            ? 10 + Math.random() * 14
            : kind === 'star'
              ? 6 + Math.random() * 8
              : kind === 'confetti'
                ? 5 + Math.random() * 7
                : 2.2 + Math.random() * 3.5,
        color:
          kind === 'star'
            ? idx % 2 === 0
              ? '#fde68a'
              : '#ffffff'
            : palette[idx % palette.length],
        spin: Math.random() * Math.PI * 2,
        spinSpeed: (Math.random() - 0.5) * 7.5,
        delay: Math.random() * 0.38,
        life: 2.6 + Math.random() * 3.2,
        drift: (Math.random() - 0.5) * 44,
        history: [] as Array<{ x: number; y: number }>,
      };
    });

    const drawGlassHeart = (
      x: number,
      y: number,
      size: number,
      color: string,
      rotation: number,
      alpha: number,
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.globalAlpha = alpha;

      const s = size * 0.52;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.85);
      ctx.bezierCurveTo(-s * 1.45, -s * 0.05, -s * 1.2, -s * 1.35, 0, -s * 0.55);
      ctx.bezierCurveTo(s * 1.2, -s * 1.35, s * 1.45, -s * 0.05, 0, s * 0.85);
      ctx.closePath();

      const grad = ctx.createRadialGradient(-s * 0.3, -s * 0.45, s * 0.1, 0, 0, s * 1.45);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      grad.addColorStop(0.35, `${color}cc`);
      grad.addColorStop(1, `${color}55`);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Tiny glossy glass reflection crescent
      ctx.beginPath();
      ctx.arc(-s * 0.44, -s * 0.42, s * 0.2, Math.PI * 0.95, Math.PI * 1.75);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.restore();
    };

    const drawDiamondStar = (
      x: number,
      y: number,
      size: number,
      color: string,
      rotation: number,
      alpha: number,
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.quadraticCurveTo(size * 0.22, -size * 0.22, size, 0);
      ctx.quadraticCurveTo(size * 0.22, size * 0.22, 0, size);
      ctx.quadraticCurveTo(-size * 0.22, size * 0.22, -size, 0);
      ctx.quadraticCurveTo(-size * 0.22, -size * 0.22, 0, -size);
      ctx.fill();
      ctx.restore();
    };

    let lastNow = startTime;

    const frame = (now: number) => {
      const dt = Math.min((now - lastNow) * 0.001, 0.05);
      lastNow = now;
      const t = (now - startTime) * 0.001;

      ctx.clearRect(0, 0, vw, vh);

      // Draw expanding shockwave rings at the clicked logo origin
      ripples.forEach((r) => {
        const local = t - r.delay;
        if (local < 0 || local > 1.35) return;
        const p = local / 1.35;
        const eased = 1 - Math.pow(1 - p, 3);
        const radius = 14 + r.maxR * eased;
        const alpha = (1 - p) * 0.85;
        ctx.save();
        ctx.beginPath();
        ctx.arc(ox, oy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = r.width * (1 - p * 0.6);
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 18;
        ctx.stroke();
        ctx.restore();
      });

      // Draw fluid luminous 3D rainbow silk ribbons cascading from logo to center
      ribbons.forEach((rb) => {
        const local = t - rb.delay;
        if (local < 0) return;

        // Head shoots from 0 -> 1 smoothly, tail gently trails behind and fades softly into an orbital ribbon
        const headP = Math.min(1, local / rb.duration);
        const headEased = 1 - Math.pow(1 - headP, 3);
        const tailStart = Math.max(0, headP - 0.56);
        const fadeOut = local > rb.duration ? Math.max(0.28, 1 - (local - rb.duration) * 0.14) : 1;

        const targetX = cx + Math.cos(rb.endAngle + t * 0.25) * rb.endRadiusX;
        const targetY = cy + Math.sin(rb.endAngle + t * 0.25) * rb.endRadiusY;
        const ctrlX = (ox + targetX) * 0.5 + rb.ctrlOffsetX;
        const ctrlY = (oy + targetY) * 0.5 + rb.ctrlOffsetY;

        const samplePoint = (u: number) => {
          const inv = 1 - u;
          const bx = inv * inv * ox + 2 * inv * u * ctrlX + u * u * targetX;
          const by = inv * inv * oy + 2 * inv * u * ctrlY + u * u * targetY;
          const perp = Math.sin(u * Math.PI * rb.waveFreq - t * 3.8 + rb.phase) * rb.waveAmp * u;
          return { x: bx + perp * 0.45, y: by + perp };
        };

        const steps = 34;
        const pts: Array<{ x: number; y: number }> = [];
        for (let i = 0; i <= steps; i++) {
          const u = tailStart + ((headEased - tailStart) * i) / steps;
          pts.push(samplePoint(Math.max(0, Math.min(1, u))));
        }

        if (pts.length < 2) return;

        const grad = ctx.createLinearGradient(
          pts[0].x,
          pts[0].y,
          pts[pts.length - 1].x,
          pts[pts.length - 1].y,
        );
        grad.addColorStop(0, `${rb.colorA}00`);
        grad.addColorStop(0.28, `${rb.colorA}e6`);
        grad.addColorStop(0.62, `${rb.colorB}f2`);
        grad.addColorStop(0.92, `${rb.colorC}dd`);
        grad.addColorStop(1, '#ffffffcc');

        // Soft volumetric ribbon glow pass
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.globalAlpha = fadeOut * 0.45;
        ctx.strokeStyle = grad;
        ctx.lineWidth = rb.width * 2.1;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Main silky gradient body
        ctx.globalAlpha = fadeOut * 0.92;
        ctx.lineWidth = rb.width;
        ctx.stroke();

        // Crisp luminous white specular silk ridge
        ctx.globalAlpha = fadeOut * 0.65;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = Math.max(1.4, rb.width * 0.2);
        ctx.stroke();
        ctx.restore();
      });

      // Update & draw cascading particles (hearts, confetti, sparks, stars)
      particles.forEach((p) => {
        const local = t - p.delay;
        if (local < 0) return;

        if (!prefersReduced) {
          p.history.push({ x: p.x, y: p.y });
          if (p.history.length > 6) p.history.shift();

          // Smooth drag + soft buoyancy/gravity
          p.vx *= Math.pow(0.28, dt);
          p.vy *= Math.pow(0.32, dt);
          const gravity = p.kind === 'heart' ? -24 : p.kind === 'star' ? -10 : 58;
          p.vy += gravity * dt;
          p.x += (p.vx + Math.sin(t * 2.2 + p.spin) * p.drift * 0.35) * dt;
          p.y += p.vy * dt;
          p.spin += p.spinSpeed * dt;
        }

        const lifePct = local / p.life;
        const alpha =
          lifePct < 0.1
            ? lifePct / 0.1
            : lifePct > 0.72
              ? Math.max(0, 1 - (lifePct - 0.72) / 0.28)
              : 1;
        if (alpha <= 0.02) return;

        if (p.kind === 'heart') {
          drawGlassHeart(p.x, p.y, p.size, p.color, Math.sin(p.spin * 0.5) * 0.35, alpha * 0.92);
        } else if (p.kind === 'star') {
          const twinkle = 0.65 + 0.35 * Math.sin(t * 6 + p.spin);
          drawDiamondStar(p.x, p.y, p.size * twinkle, p.color, p.spin * 0.3, alpha);
        } else if (p.kind === 'confetti') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.spin);
          ctx.globalAlpha = alpha * 0.92;
          ctx.fillStyle = p.color;
          const wobbleW = p.size * (0.3 + 0.7 * Math.abs(Math.cos(p.spin * 1.4)));
          ctx.fillRect(-wobbleW * 0.5, -p.size * 0.32, wobbleW, p.size * 0.64);
          ctx.restore();
        } else {
          // Luminous spark with subtle glowing trail
          if (p.history.length > 1) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(p.history[0].x, p.history[0].y);
            for (let h = 1; h < p.history.length; h++) {
              ctx.lineTo(p.history[h].x, p.history[h].y);
            }
            ctx.strokeStyle = p.color;
            ctx.globalAlpha = alpha * 0.42;
            ctx.lineWidth = p.size * 0.85;
            ctx.lineCap = 'round';
            ctx.stroke();
            ctx.restore();
          }
          ctx.save();
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = alpha * 0.95;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 12;
          ctx.fill();
          ctx.restore();
        }
      });

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [variant, origin.x, origin.y, triggerKey]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      aria-hidden="true"
    />
  );
}

export function IsraelPrideFlagEasterEgg({
  triggerKey,
  origin,
  onClose,
  onCycleVariant,
}: IsraelPrideFlagEasterEggProps) {
  const [hovered, setHovered] = useState(false);

  const variant = useMemo(() => {
    if (triggerKey <= 0) return null;
    return PRIDE_ISRAEL_VARIANTS[(triggerKey - 1) % PRIDE_ISRAEL_VARIANTS.length];
  }, [triggerKey]);

  // Fallback origin to top-right header logo region if none passed
  const safeOrigin = useMemo<LogoHapticOrigin>(() => {
    if (origin && Number.isFinite(origin.x) && Number.isFinite(origin.y)) {
      return origin;
    }
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    return { x: vw - 86, y: 36 };
  }, [origin]);

  // Compute CSS spring entry delta from clicked logo -> viewport center
  const originDelta = useMemo(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
    return {
      dx: `${Math.round(safeOrigin.x - vw * 0.5)}px`,
      dy: `${Math.round(safeOrigin.y - vh * 0.5)}px`,
    };
  }, [safeOrigin]);

  useEffect(() => {
    if (triggerKey <= 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [triggerKey, onClose]);

  useEffect(() => {
    if (triggerKey <= 0 || hovered) return;
    const timer = window.setTimeout(onClose, AUTO_CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [triggerKey, hovered, onClose]);

  if (triggerKey <= 0 || !variant || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center p-4 sm:p-6 overflow-hidden pride-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-label="חגיגת דגל ישראל בצבעי הגאווה"
      onClick={onClose}
      style={{
        background: `radial-gradient(circle at ${safeOrigin.x}px ${safeOrigin.y}px, ${variant.ambientB} 0%, transparent 34%), radial-gradient(circle at 22% 76%, ${variant.ambientA} 0%, transparent 46%), radial-gradient(circle at 80% 72%, ${variant.ambientC} 0%, transparent 46%), radial-gradient(circle at 50% 50%, rgba(12, 18, 36, 0.78) 0%, rgba(2, 6, 18, 0.92) 100%)`,
      }}
    >
      {/* Full-viewport 60fps silk ribbon + glass heart + sparkle explosion from logo */}
      <RibbonExplosionCanvas
        key={`explosion-${triggerKey}`}
        variant={variant}
        origin={safeOrigin}
        triggerKey={triggerKey}
      />

      {/* Floating Modal Wrapper with Subtle Kinetic Haptic Vibration Rings */}
      <div
        key={`modal-${triggerKey}`}
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="relative max-w-[540px] w-full pride-modal-enter"
        style={
          {
            '--origin-dx': originDelta.dx,
            '--origin-dy': originDelta.dy,
          } as React.CSSProperties
        }
      >
        {/* Expanding kinetic haptic rings radiating behind the modal */}
        <span
          aria-hidden="true"
          className="pride-kinetic-ring pointer-events-none absolute left-1/2 top-1/2 w-[104%] h-[106%] rounded-[38px] border"
          style={{
            borderColor: `${variant.starPrimary}80`,
            boxShadow: `0 0 36px ${variant.bandGlow}`,
          }}
        />
        <span
          aria-hidden="true"
          className="pride-kinetic-ring pointer-events-none absolute left-1/2 top-1/2 w-[104%] h-[106%] rounded-[38px] border"
          style={{
            borderColor: `${variant.starSecondary}70`,
            animationDelay: '0.86s',
          }}
        />
        <span
          aria-hidden="true"
          className="pride-kinetic-ring pointer-events-none absolute left-1/2 top-1/2 w-[104%] h-[106%] rounded-[38px] border"
          style={{
            borderColor: 'rgba(253, 230, 138, 0.52)',
            animationDelay: '1.72s',
          }}
        />

        {/* Luminous prismatic outer rim (zero backdrop-blur) */}
        <div
          className="relative rounded-[30px] p-[1.5px] pride-rim-shimmer shadow-[0_32px_90px_-14px_rgba(0,0,0,0.88)]"
          style={{
            backgroundImage: variant.rimGradient,
          }}
        >
          {/* Elevated Dark Solid-Translucent Layered Glass Surface */}
          <div
            className="relative rounded-[28.5px] p-5 sm:p-6 text-center overflow-hidden"
            style={{
              background:
                `radial-gradient(circle at 82% 8%, ${variant.ambientB} 0%, transparent 45%), radial-gradient(circle at 15% 92%, ${variant.ambientA} 0%, transparent 48%), linear-gradient(160deg, #111827 0%, #0b1020 55%, #0f172a 100%)`,
              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.22)',
            }}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="סגור חגיגה"
              className="absolute top-3.5 left-3.5 z-20 w-8 h-8 rounded-full inline-flex items-center justify-center bg-slate-800/95 border border-white/15 text-slate-200 hover:bg-slate-700 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Top Compact Variant Pill */}
            <div className="mb-3.5 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] sm:text-xs font-extrabold text-white border border-white/25 shadow-lg"
              style={{
                background: variant.rimGradient,
                backgroundSize: '200% 200%',
              }}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{variant.nameHe}</span>
            </div>

            {/* Interactive Flag Stage — Click flag to fire a fresh rainbow wave & variant */}
            <button
              type="button"
              onClick={onCycleVariant}
              title="לחצו כדי להחליף צבעים ואנימציה"
              className="group relative block mx-auto w-full aspect-[16/10] rounded-2xl overflow-hidden border border-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 cursor-pointer"
              style={{
                boxShadow: `0 22px 54px -10px ${variant.bandGlow}, inset 0 1px 0 rgba(255,255,255,0.45)`,
              }}
            >
              <WavingSilkFlagCanvas variant={variant} triggerKey={triggerKey} />
              <CrystalMagenDavid variant={variant} triggerKey={triggerKey} />

              {/* Subtle tactile bottom corner sheen */}
              <div
                className="pointer-events-none absolute inset-0 rounded-2xl border border-white/20"
                aria-hidden="true"
              />
            </button>

            {/* Exact Requested Hebrew Headline */}
            <p className="mt-4 text-[15px] sm:text-[17px] font-extrabold leading-snug text-white">
              🇮🇱🏳️‍🌈 אהבה, חופש וקהילה פתוחה לכולם ב-chatfxp! ✨
            </p>

            {/* Exact Requested Micro-Copy */}
            <p className="mt-1.5 text-xs sm:text-[13px] text-slate-300 leading-relaxed">
              מצאתם את הביצת הפתעה! הקלקות נוספות יוצרות אנימציות וצבעים חדשים 🌈
            </p>

            {/* Subtle Cycle Variant Action */}
            {onCycleVariant && (
              <button
                type="button"
                onClick={onCycleVariant}
                className="mt-3.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold text-white bg-slate-800/95 hover:bg-slate-700 border border-white/15 transition-transform active:scale-95"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>צבעים ואנימציה חדשים</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
