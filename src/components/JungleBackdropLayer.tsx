import { useState } from 'react';
import type { AmbianceThemeSpec } from '../config/ambianceThemes';

interface JungleBackdropLayerProps {
  ambiance: AmbianceThemeSpec;
  isDark: boolean;
}

/**
 * Fixed Layer -1 Lush Jungle Backdrop rendered behind Liquid Milk Glass surfaces.
 * - Hardware-accelerated fixed layer (zero scroll repaint jank)
 * - Built-in CSS rainforest gradient fallback if image fails to load
 * - Balanced atmospheric veil so frosted liquid milk glass cards refract rich botanical depth
 *   while maintaining crisp WCAG AA legibility in both light and dark themes.
 */
export function JungleBackdropLayer({ ambiance, isDark }: JungleBackdropLayerProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!ambiance.backdropImageUrl) return null;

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
      {!imgFailed && (
        <img
          key={ambiance.backdropImageUrl}
          src={ambiance.backdropImageUrl}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center scale-[1.03] transition-opacity duration-500"
          style={{
            filter: isDark
              ? 'brightness(0.68) saturate(1.12) contrast(1.04)'
              : 'brightness(1.03) saturate(1.08)',
          }}
        />
      )}

      {/* Atmospheric Sunlight & Canopy Depth Veil */}
      <div
        className="absolute inset-0 transition-all duration-300"
        style={{ backgroundImage: tintGradient }}
      />

      {/* Soft Golden-Emerald Canopy Sunbeam Highlights */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: isDark
            ? 'radial-gradient(900px 520px at 85% 8%, rgba(226, 179, 91, 0.12), transparent 62%), radial-gradient(820px 520px at 14% 92%, rgba(16, 185, 129, 0.14), transparent 64%)'
            : 'radial-gradient(960px 520px at 84% 6%, rgba(255, 248, 224, 0.34), transparent 62%), radial-gradient(860px 500px at 12% 94%, rgba(15, 94, 67, 0.14), transparent 64%)',
        }}
      />
    </div>
  );
}
