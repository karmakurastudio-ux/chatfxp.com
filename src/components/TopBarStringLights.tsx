import { useId } from 'react';
import type { AmbianceThemeSpec } from '../config/ambianceThemes';

interface TopBarStringLightsProps {
  skin: AmbianceThemeSpec;
  isDark: boolean;
  /** Soften opacity inside calm reading subsites like Literature */
  softened?: boolean;
}

/**
 * Draped catenary LED string-light cable slung cleanly across the bottom edge of the top bar.
 * - Strictly `pointer-events-none` and `overflow-visible` so it creates zero layout shift
 *   and never intercepts clicks on navigation, search, or posts.
 * - Respects `prefers-reduced-motion` via CSS `.skin-led-bulb`.
 */
export function TopBarStringLights({ skin, isDark, softened = false }: TopBarStringLightsProps) {
  const uid = useId().replace(/:/g, '');
  const { style, wireColorDark, wireColorLight, bulbColors, glowColor } = skin.stringLights;
  const wireStroke = isDark ? wireColorDark : wireColorLight;

  // 4 gentle catenary swags spanning a 1440px virtual width
  const swagPath =
    style === 'neon'
      ? 'M 0 3 Q 360 8 720 3 T 1440 3'
      : 'M 0 1 Q 180 15 360 2 Q 540 15 720 2 Q 900 15 1080 2 Q 1260 15 1440 1';

  // Compute 24 evenly distributed hanging nodes along the 4 catenary swags
  const nodes = Array.from({ length: 24 }, (_, idx) => {
    const x = 30 + idx * 60;
    const localSwag = (x % 360) / 360; // 0..1 within each 360px swag
    // Parabolic sag: peaks at localSwag = 0.5
    const sag = 4 * localSwag * (1 - localSwag);
    const y = style === 'neon' ? 3 + sag * 3.5 : 1.5 + sag * 7.2;
    const color = bulbColors[idx % bulbColors.length];
    const delayS = ((idx * 0.37) % 2.8).toFixed(2);
    const durationS = (2.1 + (idx % 4) * 0.45).toFixed(2);
    return { idx, x, y, color, delayS, durationS };
  });

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-x-0 -bottom-[17px] h-[20px] overflow-hidden z-[5] transition-opacity duration-500 ${
        softened ? 'opacity-20' : 'opacity-95'
      }`}
    >
      <svg
        viewBox="0 0 1440 22"
        preserveAspectRatio="none"
        className="w-full h-full block"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id={`led-glow-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.1" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle neon aura underglow line */}
        {style === 'neon' && (
          <path
            d={swagPath}
            stroke={glowColor}
            strokeWidth="3.2"
            opacity={isDark ? 0.52 : 0.32}
            filter={`url(#led-glow-${uid})`}
          />
        )}

        {/* Stretched catenary cable wire */}
        <path
          d={swagPath}
          stroke={wireStroke}
          strokeWidth={style === 'neon' ? '1.6' : '1.35'}
          strokeLinecap="round"
        />

        {/* Festive hanging bulbs, lanterns, bunting or fireflies */}
        {nodes.map(({ idx, x, y, color, delayS, durationS }) => {
          const animStyle = {
            animationDelay: `${delayS}s`,
            animationDuration: `${durationS}s`,
          };

          if (style === 'bunting' || style === 'pennants') {
            const isFlag = idx % 2 === 0;
            if (isFlag) {
              return (
                <g key={idx} transform={`translate(${x}, ${y})`}>
                  <polygon
                    points="-6,0 6,0 0,10.5"
                    fill={color}
                    fillOpacity={isDark ? 0.88 : 0.92}
                    stroke={isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.16)'}
                    strokeWidth="0.6"
                  />
                </g>
              );
            }
          }

          if (style === 'pumpkins' && idx % 3 === 0) {
            return (
              <g key={idx} transform={`translate(${x}, ${y})`} className="skin-led-bulb" style={animStyle}>
                <line x1="0" y1="0" x2="0" y2="3.2" stroke={wireStroke} strokeWidth="1" />
                <circle cx="0" cy="6.4" r="6" fill={color} opacity={isDark ? 0.28 : 0.18} />
                <ellipse cx="0" cy="6.4" rx="4.2" ry="3.3" fill={color} />
                <line x1="0" y1="2.8" x2="0" y2="3.8" stroke="#16A34A" strokeWidth="1.2" />
              </g>
            );
          }

          if (style === 'edison') {
            return (
              <g key={idx} transform={`translate(${x}, ${y})`} className="skin-led-bulb" style={animStyle}>
                <rect x="-1.4" y="0" width="2.8" height="2.6" rx="0.6" fill="#78350F" />
                <ellipse cx="0" cy="6.8" rx="4.8" ry="5.5" fill={color} opacity={isDark ? 0.26 : 0.16} />
                <rect x="-2.4" y="2.4" width="4.8" height="7.2" rx="2.4" fill={color} fillOpacity="0.92" />
                <line x1="0" y1="4.2" x2="0" y2="7.8" stroke="#FFFBEB" strokeWidth="0.85" strokeLinecap="round" />
              </g>
            );
          }

          if (style === 'lanterns') {
            return (
              <g key={idx} transform={`translate(${x}, ${y})`} className="skin-led-bulb" style={animStyle}>
                <line x1="0" y1="0" x2="0" y2="2.6" stroke={wireStroke} strokeWidth="1" />
                <circle cx="0" cy="6.2" r="6.2" fill={color} opacity={isDark ? 0.25 : 0.16} />
                <circle cx="0" cy="6.2" r="3.4" fill={color} />
                <circle cx="-0.9" cy="5.2" r="1" fill="#FFFFFF" opacity="0.65" />
              </g>
            );
          }

          if (style === 'neon') {
            return (
              <g key={idx} transform={`translate(${x}, ${y})`} className="skin-led-bulb" style={animStyle}>
                <circle cx="0" cy="1.8" r="5.5" fill={color} opacity={isDark ? 0.34 : 0.18} />
                <rect x="-3.4" y="0.2" width="6.8" height="3.2" rx="1.6" fill={color} />
              </g>
            );
          }

          if (style === 'fireflies') {
            return (
              <g key={idx} transform={`translate(${x}, ${y})`} className="skin-led-bulb" style={animStyle}>
                <circle cx="0" cy="4.2" r="5.2" fill={color} opacity={isDark ? 0.24 : 0.16} />
                <circle cx="0" cy="4.2" r="2.3" fill={color} />
                <circle cx="-0.5" cy="3.6" r="0.8" fill="#FFFBEB" opacity="0.85" />
              </g>
            );
          }

          // Classic fairy / hanukkah teardrop LED bulb with mini socket
          return (
            <g key={idx} transform={`translate(${x}, ${y})`} className="skin-led-bulb" style={animStyle}>
              <rect x="-1.5" y="0" width="3" height="2.4" rx="0.6" fill={isDark ? '#1e293b' : '#334155'} />
              <circle cx="0" cy="6.6" r="6.4" fill={color} opacity={isDark ? 0.28 : 0.18} />
              <path
                d="M 0 2.2 C 2.7 3.6, 3.1 6.4, 2.1 8.4 C 1.3 9.7, -1.3 9.7, -2.1 8.4 C -3.1 6.4, -2.7 3.6, 0 2.2 Z"
                fill={color}
              />
              <circle cx="-0.7" cy="5.4" r="0.9" fill="#FFFFFF" opacity="0.72" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Compact miniature LED cable strip used inside Skin Studio preview cards.
 */
export function MiniStringLightsPreview({ skin }: { skin: AmbianceThemeSpec }) {
  const { style, bulbColors } = skin.stringLights;
  const pts = [18, 42, 66, 90, 114, 138, 162, 186];
  return (
    <svg
      viewBox="0 0 204 18"
      className="w-full h-[16px] block overflow-visible pointer-events-none"
      aria-hidden="true"
    >
      <path
        d="M 0 2 Q 51 11 102 3 Q 153 11 204 2"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1.1"
        fill="none"
      />
      {pts.map((x, i) => {
        const local = (x % 102) / 102;
        const sag = 4 * local * (1 - local);
        const y = 2.5 + sag * 5.2;
        const c = bulbColors[i % bulbColors.length];
        if ((style === 'bunting' || style === 'pennants') && i % 2 === 0) {
          return <polygon key={i} points={`${x - 4},${y} ${x + 4},${y} ${x},${y + 7.5}`} fill={c} />;
        }
        return (
          <g key={i}>
            <circle cx={x} cy={y + 3} r="4.8" fill={c} opacity="0.32" />
            <circle cx={x} cy={y + 3} r="2.5" fill={c} />
          </g>
        );
      })}
    </svg>
  );
}
