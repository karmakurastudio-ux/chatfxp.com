import { useId, useMemo } from 'react';
import { Sunrise, Sunset } from 'lucide-react';
import {
  computeMoonPhase,
  computeSolarArcProgress,
  type MoonPhaseInfo,
} from '../services/weatherService';

interface WeatherCelestialWidgetProps {
  sunrise?: string;
  sunset?: string;
  nowMs: number;
  timeZone?: string;
  isDay?: boolean;
  moonPhase?: MoonPhaseInfo;
  /** Keep compact spacing for narrow popovers */
  compact?: boolean;
}

/**
 * Builds an accurate SVG path for the illuminated portion of a lunar disc (cx=13, cy=13, r=10).
 * Northern hemisphere convention: waxing illuminates the right limb, waning illuminates the left limb.
 */
function buildMoonLitPath(fraction: number): string | null {
  const f = ((fraction % 1) + 1) % 1;
  // Near New Moon: no lit fill (subtle silver rim rendered separately)
  if (f < 0.02 || f > 0.98) return null;
  // Near Full Moon: full circle path
  if (Math.abs(f - 0.5) < 0.02) {
    return 'M 13 3 A 10 10 0 1 1 13 23 A 10 10 0 1 1 13 3 Z';
  }
  const rx = Math.max(0.15, Math.abs(Math.cos(f * 2 * Math.PI)) * 10);
  if (f < 0.5) {
    // Waxing: right outer semicircle (top -> bottom, sweep=1), then terminator (bottom -> top)
    const innerSweep = f < 0.25 ? 0 : 1;
    return `M 13 3 A 10 10 0 0 1 13 23 A ${rx.toFixed(2)} 10 0 0 ${innerSweep} 13 3 Z`;
  }
  // Waning: left outer semicircle (top -> bottom, sweep=0), then terminator (bottom -> top)
  const innerSweep = f < 0.75 ? 0 : 1;
  return `M 13 3 A 10 10 0 0 0 13 23 A ${rx.toFixed(2)} 10 0 0 ${innerSweep} 13 3 Z`;
}

export function WeatherCelestialWidget({
  sunrise,
  sunset,
  nowMs,
  timeZone,
  isDay,
  moonPhase,
  compact = false,
}: WeatherCelestialWidgetProps) {
  const uid = useId().replace(/:/g, '');

  const solar = useMemo(
    () => computeSolarArcProgress(sunrise, sunset, nowMs, timeZone, isDay),
    [sunrise, sunset, nowMs, timeZone, isDay],
  );

  const moon = useMemo(() => moonPhase || computeMoonPhase(new Date(nowMs)), [moonPhase, nowMs]);
  const moonLitPath = useMemo(() => buildMoonLitPath(moon.fraction), [moon.fraction]);

  // Quadratic Bézier arc coordinates:
  // P0 = (216, 56) Sunrise (RTL right), P1 = (120, -24) apex control, P2 = (24, 56) Sunset (RTL left)
  const t = solar.arcProgress;
  const inv = 1 - t;
  const orbX = inv * inv * 216 + 2 * inv * t * 120 + t * t * 24;
  const orbY = inv * inv * 56 + 2 * inv * t * -24 + t * t * 56;
  const dashOffset = Math.max(0, Math.min(100, 100 - t * 100));

  const skyGradId = `sky-grad-${uid}`;
  const arcGradId = `arc-grad-${uid}`;
  const moonGradId = `moon-grad-${uid}`;

  return (
    <div
      dir="rtl"
      className={`rounded-xl border transition-colors duration-500 ${
        solar.isDaytime
          ? 'bg-gradient-to-b from-amber-50/80 via-sky-50/45 to-slate-50/75 dark:from-amber-500/[0.09] dark:via-sky-500/[0.05] dark:to-white/[0.03] border-amber-200/60 dark:border-amber-300/15'
          : 'bg-gradient-to-b from-indigo-950/[0.08] via-slate-900/[0.04] to-slate-50/80 dark:from-indigo-500/[0.14] dark:via-slate-900/50 dark:to-white/[0.03] border-indigo-200/60 dark:border-indigo-300/18'
      } ${compact ? 'px-2.5 py-2 space-y-1.5' : 'px-3 py-2.5 space-y-2'}`}
    >
      {/* Animated Day/Night Sun Arc SVG (never unmounts on refresh) */}
      <div className="relative">
        <svg
          viewBox="0 0 240 66"
          role="img"
          aria-label={
            solar.isDaytime
              ? `מהלך השמש ביום: זריחה ${sunrise || '--:--'}, שקיעה ${sunset || '--:--'}`
              : `שמי לילה: זריחה ${sunrise || '--:--'}, שקיעה ${sunset || '--:--'}`
          }
          className="w-full h-[56px] overflow-visible select-none"
        >
          <defs>
            <linearGradient id={skyGradId} x1="0" y1="0" x2="0" y2="1">
              {solar.isDaytime ? (
                <>
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.02" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#818cf8" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#1e293b" stopOpacity="0.02" />
                </>
              )}
            </linearGradient>
            <linearGradient id={arcGradId} x1="1" y1="0" x2="0" y2="0">
              {solar.isDaytime ? (
                <>
                  <stop offset="0%" stopColor="#fbbf24" />
                  <stop offset="50%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#fb7185" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="50%" stopColor="#818cf8" />
                  <stop offset="100%" stopColor="#38bdf8" />
                </>
              )}
            </linearGradient>
          </defs>

          {/* Subtle night stars (fade out smoothly in daytime) */}
          <g
            className="transition-opacity duration-700"
            style={{ opacity: solar.isDaytime ? 0 : 0.85 }}
            aria-hidden="true"
          >
            <circle cx="52" cy="18" r="1.1" fill="#c7d2fe" className="weather-star-twinkle" />
            <circle
              cx="94"
              cy="11"
              r="0.9"
              fill="#e0e7ff"
              className="weather-star-twinkle"
              style={{ animationDelay: '0.9s' }}
            />
            <circle
              cx="154"
              cy="13"
              r="1.15"
              fill="#bae6fd"
              className="weather-star-twinkle"
              style={{ animationDelay: '1.7s' }}
            />
            <circle
              cx="192"
              cy="22"
              r="0.9"
              fill="#c7d2fe"
              className="weather-star-twinkle"
              style={{ animationDelay: '2.4s' }}
            />
          </g>

          {/* Soft dome fill under arc */}
          <path
            d="M 216 56 Q 120 -24 24 56 Z"
            fill={`url(#${skyGradId})`}
            className="transition-opacity duration-500"
          />

          {/* Horizon line */}
          <line
            x1="12"
            y1="56"
            x2="228"
            y2="56"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeWidth="1"
            className="text-slate-500 dark:text-slate-300"
          />

          {/* Full dashed trajectory track */}
          <path
            d="M 216 56 Q 120 -24 24 56"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="1.5"
            strokeDasharray="3 3"
            className="text-slate-500 dark:text-slate-300"
          />

          {/* Elapsed progress arc */}
          <path
            d="M 216 56 Q 120 -24 24 56"
            fill="none"
            stroke={`url(#${arcGradId})`}
            strokeWidth="2.2"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray="100"
            strokeDashoffset={dashOffset}
            className="weather-arc-progress"
          />

          {/* Horizon endpoint markers (right = sunrise, left = sunset) */}
          <circle cx="216" cy="56" r="2.5" fill="#f59e0b" fillOpacity="0.75" />
          <circle cx="24" cy="56" r="2.5" fill="#fb7185" fillOpacity="0.75" />

          {/* Traveling Celestial Orb (Sun in daytime / Moonlit glow at night) */}
          <g
            className="weather-celestial-orb"
            style={{ transform: `translate(${orbX.toFixed(1)}px, ${orbY.toFixed(1)}px)` }}
          >
            <circle
              cx="0"
              cy="0"
              r={solar.isDaytime ? 10 : 8.5}
              fill={solar.isDaytime ? '#fbbf24' : '#818cf8'}
              fillOpacity={solar.isDaytime ? 0.24 : 0.22}
              className="weather-sun-halo"
            />
            {solar.isDaytime ? (
              <>
                <circle cx="0" cy="0" r="5" fill="#f59e0b" />
                <circle cx="0" cy="0" r="3" fill="#fef3c7" />
              </>
            ) : (
              <>
                <circle cx="0" cy="0" r="4.6" fill="#e0e7ff" />
                <circle cx="-1.7" cy="-1" r="3.4" fill="#312e81" />
              </>
            )}
          </g>
        </svg>

        {/* Compact Sunrise / Local Status / Sunset Readout */}
        <div className="flex items-center justify-between gap-2 text-[11px] -mt-0.5">
          <div className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200">
            <Sunrise className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="text-slate-500 dark:text-slate-400">זריחה</span>
            <strong dir="ltr" className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
              {sunrise || '--:--'}
            </strong>
          </div>

          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate text-center">
            {solar.statusLabelHe}
          </span>

          <div className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200">
            <strong dir="ltr" className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
              {sunset || '--:--'}
            </strong>
            <span className="text-slate-500 dark:text-slate-400">שקיעה</span>
            <Sunset className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 shrink-0" />
          </div>
        </div>
      </div>

      {/* Compact Moon Phase Strip with Animated SVG Lunar Disc */}
      <div className="pt-1.5 border-t border-slate-200/65 dark:border-white/[0.08] flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2 min-w-0">
          <svg
            viewBox="0 0 26 26"
            className="w-6 h-6 shrink-0 weather-moon-disc"
            role="img"
            aria-label={`מצב הירח: ${moon.nameHe}, ${moon.illuminationPct}% הארה`}
          >
            <defs>
              <radialGradient id={moonGradId} cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="70%" stopColor="#fde68a" />
                <stop offset="100%" stopColor="#cbd5e1" />
              </radialGradient>
            </defs>
            {/* Dark lunar shadow base */}
            <circle
              cx="13"
              cy="13"
              r="10"
              className="fill-slate-800/85 dark:fill-slate-950/95 stroke-slate-400/50 dark:stroke-indigo-200/35"
              strokeWidth="0.9"
            />
            {/* Illuminated lunar phase geometry */}
            {moonLitPath && (
              <path
                d={moonLitPath}
                fill={`url(#${moonGradId})`}
                className="transition-opacity duration-500"
              />
            )}
            {/* Subtle lunar mare shading for depth */}
            <circle cx="10.2" cy="10.5" r="1.4" fill="#64748b" fillOpacity="0.16" />
            <circle cx="15.8" cy="14.6" r="1.8" fill="#64748b" fillOpacity="0.14" />
          </svg>
          <div className="min-w-0 flex items-baseline gap-1.5">
            <span className="text-slate-500 dark:text-slate-400 shrink-0">ירח:</span>
            <span className="font-bold text-slate-900 dark:text-white truncate">
              {moon.nameHe}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums text-[10.5px] text-slate-600 dark:text-slate-300">
          <span className="font-bold text-slate-800 dark:text-slate-100">
            {moon.illuminationPct}%
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
            ·
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            יום {Math.max(1, Math.round(moon.ageDays))}
          </span>
        </div>
      </div>
    </div>
  );
}
