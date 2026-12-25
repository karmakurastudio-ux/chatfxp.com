import { useEffect, useMemo, useState } from 'react';
import type { AmbianceThemeSpec } from '../config/ambianceThemes';
import type { SubsiteThemeSpec } from '../config/subsiteThemes';
import type { SmartAmbientSnapshot } from '../hooks/useSmartAmbientWindow';

type AmbientWindowLayerProps = Pick<
  SmartAmbientSnapshot,
  'dayPhase' | 'weatherCue' | 'glimpseActive' | 'enabled' | 'reducedMotion'
>;

interface JungleBackdropLayerProps {
  ambiance: AmbianceThemeSpec;
  isDark: boolean;
  ambientWindow?: AmbientWindowLayerProps;
  subsiteTheme?: SubsiteThemeSpec | null;
}

interface RainParticle {
  id: number;
  leftPct: number;
  delayS: number;
  durationS: number;
  heightPx: number;
  opacity: number;
}

interface SnowParticle {
  id: number;
  leftPct: number;
  delayS: number;
  durationS: number;
  sizePx: number;
}

interface DropletBead {
  id: number;
  leftPct: number;
  delayS: number;
  durationS: number;
  sizePx: number;
}

function getDayPhaseOverlay(dayPhase: AmbientWindowLayerProps['dayPhase'], isDark: boolean): string {
  switch (dayPhase) {
    case 'dawn':
      return isDark
        ? 'linear-gradient(180deg, rgba(251, 146, 60, 0.14) 0%, rgba(253, 186, 116, 0.06) 42%, rgba(15, 23, 42, 0.18) 100%)'
        : 'linear-gradient(180deg, rgba(255, 214, 165, 0.22) 0%, rgba(254, 240, 215, 0.10) 48%, transparent 100%)';
    case 'sunset':
      return isDark
        ? 'linear-gradient(180deg, rgba(244, 114, 182, 0.10) 0%, rgba(234, 88, 12, 0.14) 44%, rgba(15, 23, 42, 0.24) 100%)'
        : 'linear-gradient(180deg, rgba(251, 191, 146, 0.24) 0%, rgba(249, 168, 212, 0.12) 45%, rgba(120, 53, 15, 0.08) 100%)';
    case 'night':
      return isDark
        ? 'linear-gradient(180deg, rgba(9, 18, 42, 0.42) 0%, rgba(12, 28, 52, 0.28) 55%, rgba(4, 12, 26, 0.46) 100%)'
        : 'linear-gradient(180deg, rgba(30, 58, 95, 0.20) 0%, rgba(30, 64, 95, 0.10) 58%, rgba(15, 23, 42, 0.16) 100%)';
    case 'day':
    default:
      return isDark
        ? 'linear-gradient(180deg, rgba(16, 185, 129, 0.06) 0%, transparent 60%)'
        : 'linear-gradient(180deg, rgba(255, 253, 244, 0.14) 0%, transparent 55%)';
  }
}

/**
 * Fixed Layer 0 Smart Ambient Window & Lush Jungle Backdrop rendered behind Liquid Milk Glass surfaces.
 * - Hardware-accelerated fixed layer (zero scroll repaint jank, strictly click-through).
 * - Quiet by default: shows calm bokeh/glassmorphic backdrop with subtle day/night lighting shifts.
 * - Only fades in gentle weather diorama cues (rain, frost/snow rim, heat shimmer, transition glow)
 *   temporarily when notable outdoor changes occur.
 */
export function JungleBackdropLayer({
  ambiance,
  isDark,
  ambientWindow,
  subsiteTheme,
}: JungleBackdropLayerProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [subsiteImgFailed, setSubsiteImgFailed] = useState(false);
  const [retainedSubsiteTheme, setRetainedSubsiteTheme] = useState<SubsiteThemeSpec | null>(
    subsiteTheme ?? null,
  );

  useEffect(() => {
    setImgFailed(false);
  }, [ambiance.backdropImageUrl]);

  useEffect(() => {
    if (subsiteTheme) {
      setRetainedSubsiteTheme(subsiteTheme);
      setSubsiteImgFailed(false);
    }
  }, [subsiteTheme]);

  const rainParticles = useMemo<RainParticle[]>(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        leftPct: (i * 5.8 + 3) % 98,
        delayS: (i * 0.27) % 2.4,
        durationS: 1.35 + (i % 5) * 0.18,
        heightPx: 32 + (i % 4) * 14,
        opacity: 0.22 + (i % 3) * 0.09,
      })),
    [],
  );

  const snowParticles = useMemo<SnowParticle[]>(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        id: i,
        leftPct: (i * 6.4 + 2) % 98,
        delayS: (i * 0.55) % 5.5,
        durationS: 6.2 + (i % 4) * 1.4,
        sizePx: 3 + (i % 3) * 1.5,
      })),
    [],
  );

  const topEdgeDroplets = useMemo<DropletBead[]>(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        leftPct: (i * 7.2 + 4) % 96,
        delayS: (i * 0.43) % 3.6,
        durationS: 2.8 + (i % 4) * 0.7,
        sizePx: 3 + (i % 2) * 1.5,
      })),
    [],
  );

  const ambientEnabled = ambientWindow?.enabled ?? true;
  const dayPhase = ambientWindow?.dayPhase ?? 'day';
  const weatherCue = ambientWindow?.weatherCue ?? 'calm';
  const glimpseActive = Boolean(ambientEnabled && ambientWindow?.glimpseActive);
  const reducedMotion = Boolean(ambientWindow?.reducedMotion);

  const showRain = glimpseActive && weatherCue === 'rain';
  const showFrost = glimpseActive && weatherCue === 'frost';
  const showHeat = glimpseActive && weatherCue === 'heat';
  const showTransition = glimpseActive && weatherCue === 'transition';

  const dayPhaseOverlay = ambientEnabled ? getDayPhaseOverlay(dayPhase, isDark) : 'none';
  const activeCustomTheme = subsiteTheme ?? null;
  const visibleCustomTheme = activeCustomTheme || retainedSubsiteTheme;

  if (!ambiance.backdropImageUrl && !visibleCustomTheme) {
    if (!ambientEnabled) return null;
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
      >
        <div
          className="absolute inset-0 transition-all duration-[1800ms] ease-in-out"
          style={{ backgroundImage: dayPhaseOverlay }}
        />
      </div>
    );
  }

  const tintGradient = isDark
    ? ambiance.backdropTintDark ||
      'linear-gradient(180deg, rgba(5, 18, 13, 0.62) 0%, rgba(6, 20, 15, 0.56) 60%, rgba(4, 13, 10, 0.72) 100%)'
    : ambiance.backdropTintLight ||
      'linear-gradient(180deg, rgba(244, 249, 243, 0.28) 0%, rgba(235, 245, 236, 0.18) 55%, rgba(12, 54, 37, 0.22) 100%)';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
      style={{
        background: isDark
          ? 'radial-gradient(circle at 82% 14%, #114733 0%, #071d15 48%, #040f0b 100%)'
          : 'radial-gradient(circle at 82% 14%, #b7dec4 0%, #d8ebdc 48%, #c3dfcb 100%)',
      }}
    >
      {ambiance.backdropImageUrl && !imgFailed && (
        <img
          key={ambiance.backdropImageUrl}
          src={ambiance.backdropImageUrl}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center scale-[1.03] transition-opacity duration-500"
          style={{
            filter: isDark
              ? dayPhase === 'night'
                ? 'brightness(0.58) saturate(1.06) contrast(1.05)'
                : 'brightness(0.68) saturate(1.12) contrast(1.04)'
              : dayPhase === 'night'
                ? 'brightness(0.84) saturate(0.95)'
                : dayPhase === 'sunset'
                  ? 'brightness(0.98) saturate(1.16)'
                  : 'brightness(1.03) saturate(1.08)',
          }}
        />
      )}

      {/* Atmospheric Sunlight & Canopy Depth Veil */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{ backgroundImage: tintGradient }}
      />

      {/* Smart Ambient Window: Subtle Day/Night Lighting Shift */}
      <div
        className="absolute inset-0 transition-all duration-[1800ms] ease-in-out"
        style={{ backgroundImage: dayPhaseOverlay }}
      />

      {/* Soft Skin-Matched Ambient Horizon Glow */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{
          backgroundImage: isDark
            ? `radial-gradient(900px 520px at 85% 8%, ${ambiance.swatchSecondary}22, transparent 62%), radial-gradient(820px 520px at 14% 92%, ${ambiance.swatchPrimary}26, transparent 64%)`
            : `radial-gradient(960px 520px at 84% 6%, ${ambiance.swatchSecondary}33, transparent 62%), radial-gradient(860px 500px at 12% 94%, ${ambiance.swatchPrimary}20, transparent 64%)`,
        }}
      />

      {/* Subsite Theme Cross-Fade Layer (e.g. Grand Library dark-wood & candlelight immersion for Literature) */}
      {visibleCustomTheme && (
        <div
          className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
            activeCustomTheme ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            background: isDark
              ? visibleCustomTheme.fallbackGradientDark
              : visibleCustomTheme.fallbackGradientLight,
          }}
        >
          {!subsiteImgFailed && (
            <img
              key={visibleCustomTheme.backdropImageUrl}
              src={visibleCustomTheme.backdropImageUrl}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setSubsiteImgFailed(true)}
              className={`w-full h-full object-cover object-center ${visibleCustomTheme.backdropBlurClass}`}
              style={{
                filter: isDark
                  ? 'brightness(0.56) saturate(1.12) contrast(1.06)'
                  : 'brightness(0.84) saturate(1.06) contrast(1.02)',
              }}
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: isDark ? visibleCustomTheme.veilDark : visibleCustomTheme.veilLight,
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: isDark ? visibleCustomTheme.glowDark : visibleCustomTheme.glowLight,
            }}
          />
        </div>
      )}

      {/* Temporary Rain Glimpse: gentle diagonal streaks & hairline droplets beneath top header edge */}
      <div
        className={`absolute inset-0 transition-opacity duration-[1200ms] ease-in-out ${
          showRain ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="absolute inset-0"
          style={{
            background: isDark
              ? 'linear-gradient(180deg, rgba(15, 23, 42, 0.28) 0%, rgba(14, 116, 144, 0.08) 55%, transparent 100%)'
              : 'linear-gradient(180deg, rgba(71, 85, 105, 0.18) 0%, rgba(148, 163, 184, 0.08) 55%, transparent 100%)',
          }}
        />
        {!reducedMotion &&
          showRain &&
          rainParticles.map((drop) => (
            <span
              key={drop.id}
              className="ambient-rain-streak absolute top-0 rounded-full bg-gradient-to-b from-transparent via-sky-200/55 to-sky-100/75"
              style={{
                left: `${drop.leftPct}%`,
                width: '1.5px',
                height: `${drop.heightPx}px`,
                opacity: drop.opacity,
                animationDelay: `${drop.delayS}s`,
                animationDuration: `${drop.durationS}s`,
              }}
            />
          ))}
        {/* Subtle droplet beads & tap ripples resting beneath the sticky top bar edge (top-[48px]) */}
        <div className="absolute inset-x-0 top-[48px] h-[22px] overflow-hidden">
          {showRain &&
            topEdgeDroplets.map((bead) => (
              <span
                key={bead.id}
                className={
                  reducedMotion
                    ? 'absolute top-0 rounded-full bg-sky-200/45'
                    : 'ambient-droplet-bead absolute top-0 rounded-full bg-sky-200/60'
                }
                style={{
                  left: `${bead.leftPct}%`,
                  width: `${bead.sizePx}px`,
                  height: `${bead.sizePx * 1.45}px`,
                  animationDelay: `${bead.delayS}s`,
                  animationDuration: `${bead.durationS}s`,
                }}
              />
            ))}
          {!reducedMotion &&
            showRain &&
            topEdgeDroplets.slice(0, 7).map((bead) => (
              <span
                key={`ripple-${bead.id}`}
                className="ambient-rain-ripple absolute top-[2px] rounded-full border border-sky-200/55"
                style={{
                  left: `${(bead.leftPct + 3.2) % 95}%`,
                  width: '14px',
                  height: '4px',
                  animationDelay: `${(bead.delayS + 0.6) % 3.2}s`,
                  animationDuration: `${2.2 + (bead.id % 3) * 0.55}s`,
                }}
              />
            ))}
        </div>
      </div>

      {/* Temporary Frost / Cold-Snap Glimpse: soft frost along top edge & sparse snow */}
      <div
        className={`absolute inset-0 transition-opacity duration-[1400ms] ease-in-out ${
          showFrost ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="absolute inset-x-0 top-[48px] h-[16px]"
          style={{
            background: isDark
              ? 'linear-gradient(180deg, rgba(224, 242, 254, 0.34) 0%, rgba(186, 230, 253, 0.12) 48%, transparent 100%)'
              : 'linear-gradient(180deg, rgba(255, 255, 255, 0.62) 0%, rgba(224, 242, 254, 0.24) 55%, transparent 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            boxShadow: isDark
              ? 'inset 0 28px 64px -28px rgba(186, 230, 253, 0.34)'
              : 'inset 0 28px 60px -28px rgba(240, 249, 255, 0.72)',
          }}
        />
        {!reducedMotion &&
          showFrost &&
          snowParticles.map((flake) => (
            <span
              key={flake.id}
              className="ambient-snow-speck absolute top-0 rounded-full bg-white/80 blur-[0.4px]"
              style={{
                left: `${flake.leftPct}%`,
                width: `${flake.sizePx}px`,
                height: `${flake.sizePx}px`,
                animationDelay: `${flake.delayS}s`,
                animationDuration: `${flake.durationS}s`,
              }}
            />
          ))}
      </div>

      {/* Temporary Heat-Spike Glimpse: subtle warm horizon shimmer */}
      <div
        className={`absolute inset-0 transition-opacity duration-[1400ms] ease-in-out ${
          showHeat ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className={reducedMotion ? 'absolute inset-0 opacity-25' : 'ambient-heat-shimmer absolute inset-0'}
          style={{
            backgroundImage: isDark
              ? 'radial-gradient(760px 360px at 72% 10%, rgba(251, 146, 60, 0.22), transparent 68%), radial-gradient(620px 280px at 26% 88%, rgba(245, 158, 11, 0.14), transparent 70%)'
              : 'radial-gradient(840px 400px at 72% 8%, rgba(254, 215, 170, 0.42), transparent 66%), radial-gradient(660px 300px at 24% 92%, rgba(253, 186, 116, 0.24), transparent 70%)',
          }}
        />
      </div>

      {/* Temporary Day/Night Transition Glimpse: soft horizon bloom */}
      <div
        className={`absolute inset-0 transition-opacity duration-[1800ms] ease-in-out ${
          showTransition ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          backgroundImage:
            dayPhase === 'sunset' || dayPhase === 'dawn'
              ? 'radial-gradient(1000px 420px at 50% 0%, rgba(251, 191, 146, 0.34), transparent 70%)'
              : dayPhase === 'night'
                ? 'radial-gradient(960px 440px at 50% 0%, rgba(99, 102, 241, 0.20), transparent 70%)'
                : 'radial-gradient(960px 420px at 50% 0%, rgba(254, 249, 195, 0.26), transparent 70%)',
        }}
      />
    </div>
  );
}

