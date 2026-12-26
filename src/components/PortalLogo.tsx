import { useId, useState } from 'react';
import {
  getAmbianceSpec,
  type AmbianceThemeSpec,
  type LogoCostumeId,
} from '../config/ambianceThemes';
import {
  BUILTIN_AVATAR_BY_URL,
  getDefaultAvatarPackUrl,
  type BuiltInIllustratedAvatar,
} from '../data/illustratedAvatars';
import { ILLUSTRATED_AVATARS } from '../types/portal';
import { isSafeMediaUrl } from '../utils/formatters';

function LogoTipCostume({ costumeId }: { costumeId: LogoCostumeId }) {
  switch (costumeId) {
    case 'olive_sun':
      return (
        <g className="skin-costume-sway" transform="translate(17, -8) rotate(12)">
          <circle cx="13.5" cy="5.2" r="3.4" fill="#FBBF24" stroke="#FEF3C7" strokeWidth="0.7" />
          <path d="M13.5 0.6 V1.8 M17.8 5.2 H19 M16.4 2.2 L17.3 1.3" stroke="#F59E0B" strokeWidth="1" strokeLinecap="round" />
          <path d="M2 11.4 C4.8 7.6, 9.2 6.8, 12.6 8.6 C9.6 10.6, 6.2 12.2, 2 11.4 Z" fill="#16A34A" stroke="#14532D" strokeWidth="0.7" />
          <path d="M6.4 10.2 C8.8 8.4, 11.4 7.8, 13.8 9.2 C11.4 11, 8.8 11.6, 6.4 10.2 Z" fill="#4ADE80" stroke="#166534" strokeWidth="0.65" />
        </g>
      );
    case 'starry_moon':
      return (
        <g className="skin-costume-sway" transform="translate(17, -9) rotate(8)">
          <circle cx="11.5" cy="7.2" r="6.2" fill="#FACC15" opacity="0.24" />
          <path
            d="M12.8 2.4 C9.2 2.4, 6.8 5.2, 7.2 8.4 C7.6 11.4, 10.6 13, 13.8 11.8 C11.2 11.6, 9.8 9.6, 10 7.2 C10.2 5, 11.4 3.4, 12.8 2.4 Z"
            fill="#FACC15"
            stroke="#FEF08A"
            strokeWidth="0.75"
          />
          <path d="M3.2 4.2 L3.9 5.7 L5.4 6.4 L3.9 7.1 L3.2 8.6 L2.5 7.1 L1 6.4 L2.5 5.7 Z" fill="#FDE047" />
          <circle cx="15.8" cy="4.4" r="1.2" fill="#93C5FD" />
        </g>
      );
    case 'water_lily':
      return (
        <g className="skin-costume-sway" transform="translate(16, -8) rotate(10)">
          <ellipse cx="10.2" cy="11.4" rx="7.6" ry="2.6" fill="#2C6E6F" stroke="#5EEAD4" strokeWidth="0.65" />
          <path d="M4.2 10.4 C5.2 6.8, 8 6.4, 10.2 9.8 C12.4 6.4, 15.2 6.8, 16.2 10.4 Z" fill="#F4A7B9" stroke="#BE185D" strokeWidth="0.6" />
          <path d="M6.8 10.2 C7.8 5.4, 12.6 5.4, 13.6 10.2 Z" fill="#FBCFE8" stroke="#EC4899" strokeWidth="0.6" />
          <circle cx="10.2" cy="8.6" r="1.4" fill="#FDE047" />
        </g>
      );
    case 'renaissance_quill':
      return (
        <g className="skin-costume-sway" transform="translate(16, -9) rotate(16)">
          <path
            d="M3 13 C6 6.2, 12.2 2, 18.6 1.8 C16.4 6.4, 12.2 10.4, 6.4 12.2 Z"
            fill="#E5C07B"
            stroke="#7C4A22"
            strokeWidth="0.85"
            strokeLinejoin="round"
          />
          <path d="M2.2 13.8 C6.8 9.2, 11.8 5.6, 17.2 2.8" stroke="#7C4A22" strokeWidth="1" strokeLinecap="round" fill="none" />
          <circle cx="4.4" cy="11.8" r="1.2" fill="#C89B3C" />
        </g>
      );
    case 'santa_hat':
      return (
        <g className="skin-costume-sway" transform="translate(18, -9) rotate(16)">
          {/* Hat tail & red body */}
          <path
            d="M1 12.5 C3 3.5, 11 0.5, 19.5 4.5 C16.5 5.2, 15.8 8.2, 17 11.2 Z"
            fill="#DC2626"
            stroke="#991B1B"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          {/* Subtle highlight fold */}
          <path d="M5.5 9.5 C7.5 4.8, 12 3.2, 16 4.6" stroke="#FCA5A5" strokeWidth="1.1" strokeLinecap="round" opacity="0.65" />
          {/* Fluffy white trim */}
          <rect x="-0.5" y="10.2" width="17.8" height="4.2" rx="2.1" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.7" />
          {/* Pom-pom */}
          <circle cx="19.6" cy="5.2" r="2.7" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.6" />
          {/* Tiny holly leaf + berry */}
          <ellipse cx="4.5" cy="11.8" rx="2.2" ry="1.1" transform="rotate(-24 4.5 11.8)" fill="#15803D" />
          <circle cx="6.2" cy="11.6" r="1.05" fill="#EF4444" />
        </g>
      );
    case 'halloween_pumpkin':
      return (
        <g className="skin-costume-sway" transform="translate(19, -8)">
          {/* Tiny bat swooping above */}
          <path
            d="M1.5 2.5 C3 0.6, 5 1.1, 6 2.3 C7 1.1, 9 0.6, 10.5 2.5 C8.8 2.3, 7.6 3.1, 6 3.6 C4.4 3.1, 3.2 2.3, 1.5 2.5 Z"
            fill="#1E1036"
            stroke="#C084FC"
            strokeWidth="0.45"
          />
          {/* Stem */}
          <path d="M10.5 6.4 C10.8 4.8, 12 4.3, 12.8 4.8" stroke="#16A34A" strokeWidth="1.5" strokeLinecap="round" />
          {/* Pumpkin body */}
          <ellipse cx="10.5" cy="10.4" rx="6.2" ry="4.9" fill="#F97316" stroke="#9A3412" strokeWidth="0.8" />
          <ellipse cx="10.5" cy="10.4" rx="3.2" ry="4.8" fill="#FB923C" opacity="0.55" />
          {/* Glowing carved face */}
          <polygon points="7.5,9.5 9.1,8.6 9.3,10.2" fill="#FEF08A" />
          <polygon points="13.5,9.5 11.9,8.6 11.7,10.2" fill="#FEF08A" />
          <path d="M7.6 11.8 Q10.5 13.7 13.4 11.8" stroke="#FEF08A" strokeWidth="1.2" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'hanukkah_flame':
      return (
        <g className="skin-costume-sway" transform="translate(20, -10)">
          {/* Soft golden halo */}
          <circle cx="8" cy="8.5" r="7.2" fill="#FBBF24" opacity="0.24" />
          {/* Outer flame */}
          <path
            d="M8 1.4 C11.4 5.4, 12.6 8.2, 11.5 11.2 C10.6 13.4, 5.4 13.4, 4.5 11.2 C3.4 8.2, 4.6 5.4, 8 1.4 Z"
            fill="#F59E0B"
            stroke="#FEF3C7"
            strokeWidth="0.7"
          />
          {/* Inner bright flame */}
          <path
            d="M8 4.8 C9.7 7.2, 10.2 9.1, 9.4 10.8 C8.8 11.9, 7.2 11.9, 6.6 10.8 C5.8 9.1, 6.3 7.2, 8 4.8 Z"
            fill="#FEF08A"
          />
          {/* Blue starlight sparkle */}
          <path d="M15 3.5 L15.8 5.2 L17.5 6 L15.8 6.8 L15 8.5 L14.2 6.8 L12.5 6 L14.2 5.2 Z" fill="#60A5FA" />
        </g>
      );
    case 'purim_mask':
      return (
        <g className="skin-costume-sway" transform="translate(16, -7) rotate(12)">
          {/* Feather flourish */}
          <path d="M15.5 6.5 C19.5 1.5, 22.5 2.5, 20.5 6.2" stroke="#FBBF24" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <path d="M14.5 6.2 C17 0.8, 19.8 0.8, 18.8 4.5" stroke="#F472B6" strokeWidth="1.3" strokeLinecap="round" fill="none" />
          {/* Venetian mask */}
          <path
            d="M1 7.2 C3.5 4.2, 7.8 4.8, 9.5 6.4 C11.2 4.8, 15.5 4.2, 18 7.2 C17.6 10.8, 14.4 12.4, 11.4 11.4 C10.3 11, 9.8 10.2, 9.5 9.8 C9.2 10.2, 8.7 11, 7.6 11.4 C4.6 12.4, 1.4 10.8, 1 7.2 Z"
            fill="#EC4899"
            stroke="#FDE047"
            strokeWidth="1"
          />
          {/* Eye cutouts */}
          <ellipse cx="5.6" cy="8.2" rx="2.1" ry="1.25" fill="#2E1065" />
          <ellipse cx="13.4" cy="8.2" rx="2.1" ry="1.25" fill="#2E1065" />
          {/* Center jewel */}
          <circle cx="9.5" cy="7.2" r="1.15" fill="#FDE047" />
        </g>
      );
    case 'independence_ribbon':
      return (
        <g className="skin-costume-sway" transform="translate(17, -9) rotate(10)">
          {/* Fluttering blue-white ribbon */}
          <path
            d="M2 10.5 Q8 6.5 16 8.2 L15 13.8 Q8 12 2 15.2 Z"
            fill="#FFFFFF"
            stroke="#2563EB"
            strokeWidth="0.9"
          />
          <path d="M2.5 11.7 Q8.5 8.2 15.4 9.5" stroke="#2563EB" strokeWidth="1.2" fill="none" />
          <path d="M2.4 13.8 Q8.5 10.6 15.1 11.9" stroke="#2563EB" strokeWidth="1.2" fill="none" />
          {/* Luminous 6-point firework star */}
          <path
            d="M14.5 1.2 L15.6 3.4 L18 3.6 L16.2 5.2 L16.9 7.5 L14.5 6.2 L12.1 7.5 L12.8 5.2 L11 3.6 L13.4 3.4 Z"
            fill="#60A5FA"
            stroke="#FFFFFF"
            strokeWidth="0.6"
          />
        </g>
      );
    case 'rosh_pomegranate':
      return (
        <g className="skin-costume-sway" transform="translate(19, -8) rotate(10)">
          {/* Pomegranate crown */}
          <path d="M6.8 5.4 L6.2 3.2 L8.2 4.3 L9.5 2.6 L10.8 4.3 L12.8 3.2 L12.2 5.4 Z" fill="#B91C1C" stroke="#FCD34D" strokeWidth="0.6" />
          {/* Ruby pomegranate body */}
          <circle cx="9.5" cy="9.8" r="5" fill="#BE123C" stroke="#FBBF24" strokeWidth="0.85" />
          <path d="M7.2 8.2 C7.8 7, 9.2 6.6, 10.4 7" stroke="#FDA4AF" strokeWidth="1.1" strokeLinecap="round" opacity="0.7" />
          {/* Glossy golden honey droplet */}
          <path d="M15.8 6.2 C17.5 8.6, 18.2 10.4, 17.4 11.9 C16.7 13, 14.9 13, 14.2 11.9 C13.4 10.4, 14.1 8.6, 15.8 6.2 Z" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="0.6" />
        </g>
      );
    case 'summer_shades':
      return (
        <g className="skin-costume-sway" transform="translate(15, -7) rotate(12)">
          {/* Mini palm sprig */}
          <path d="M14 5.8 C16.5 1.8, 20 1.4, 21 3.8" stroke="#10B981" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <path d="M14 5.8 C15 1.6, 17.6 0.2, 19.2 1.8" stroke="#34D399" strokeWidth="1.2" strokeLinecap="round" fill="none" />
          {/* Retro sunglasses */}
          <rect x="1.5" y="6.2" width="7.2" height="5.2" rx="2.2" fill="#0F172A" stroke="#FB7185" strokeWidth="1.1" />
          <rect x="10.8" y="6.2" width="7.2" height="5.2" rx="2.2" fill="#0F172A" stroke="#FB7185" strokeWidth="1.1" />
          <path d="M8.7 8.1 H10.8" stroke="#FACC15" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M3.2 7.8 L5.4 10" stroke="#38BDF8" strokeWidth="0.9" strokeLinecap="round" opacity="0.8" />
          <path d="M12.5 7.8 L14.7 10" stroke="#38BDF8" strokeWidth="0.9" strokeLinecap="round" opacity="0.8" />
        </g>
      );
    case 'neon_equalizer':
      return (
        <g className="skin-costume-sway" transform="translate(20, -8)">
          <rect x="1.5" y="5.5" width="2.8" height="7.5" rx="1.4" fill="#22D3EE" />
          <rect x="5.8" y="2.2" width="2.8" height="10.8" rx="1.4" fill="#F43F5E" />
          <rect x="10.1" y="4.2" width="2.8" height="8.8" rx="1.4" fill="#A855F7" />
          <circle cx="15.2" cy="4.2" r="1.5" fill="#67E8F9" />
        </g>
      );
    case 'cafe_steam':
      return (
        <g className="skin-costume-sway" transform="translate(19, -9)">
          <path d="M4.5 12 C2.8 9.2, 6.2 7.2, 4.5 4.2" stroke="#FDE68A" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <path d="M9.5 11.5 C7.8 8.4, 11.4 6.2, 9.6 2.8" stroke="#FBBF24" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          {/* Roasted coffee bean */}
          <ellipse cx="14.2" cy="10.6" rx="3.4" ry="2.4" transform="rotate(-28 14.2 10.6)" fill="#78350F" stroke="#FDE68A" strokeWidth="0.8" />
          <path d="M12 11.6 Q14.2 10.4 16.4 9.5" stroke="#FEF3C7" strokeWidth="0.7" fill="none" />
        </g>
      );
    case 'desert_sun':
      return (
        <g className="skin-costume-sway" transform="translate(18, -8) rotate(12)">
          {/* Sun rays */}
          <path d="M9 1.6 V3.6 M3.6 4.2 L5.1 5.6 M14.4 4.2 L12.9 5.6 M1.4 9 H3.4 M14.6 9 H16.6" stroke="#FDBA74" strokeWidth="1.3" strokeLinecap="round" />
          {/* Half-sun crest */}
          <path d="M4.2 10.5 A4.8 4.8 0 0 1 13.8 10.5 Z" fill="#F97316" stroke="#FEF3C7" strokeWidth="0.75" />
          {/* Dune shimmer line */}
          <path d="M2.2 11.6 Q9 9.8 15.8 11.6" stroke="#F472B6" strokeWidth="1.4" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'jungle_crown':
    default:
      return (
        <g className="skin-costume-sway" transform="translate(18, -8) rotate(14)">
          {/* Tropical monstera leaf pair */}
          <path
            d="M3 11.5 C2.5 5.2, 8.2 1.8, 13.2 4.6 C10.6 6.2, 10.2 9.4, 6.2 11.8 Z"
            fill="#10B981"
            stroke="#064E3B"
            strokeWidth="0.75"
          />
          <path
            d="M7.5 11.6 C9.8 6.4, 15.2 5.4, 17.8 8.8 C14.6 10.6, 11.2 12.2, 7.5 11.6 Z"
            fill="#34D399"
            stroke="#065F46"
            strokeWidth="0.7"
          />
          {/* Leaf vein + golden dewdrop */}
          <path d="M5.2 10.4 C7.2 7.5, 9.4 5.8, 11.5 5.2" stroke="#D1FAE5" strokeWidth="0.8" strokeLinecap="round" fill="none" />
          <circle cx="15.2" cy="4.2" r="1.8" fill="#F5C451" stroke="#FFFBEB" strokeWidth="0.55" />
        </g>
      );
  }
}

export function ChatFxpMark({
  className = 'w-8 h-8',
  skin,
  showCostume = true,
}: {
  className?: string;
  skin?: AmbianceThemeSpec;
  showCostume?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const resolvedSkin = skin ?? getAmbianceSpec('tropical_emerald');
  const { bgStart, bgEnd, ringColor, monogramInk, costumeId } = resolvedSkin.logo;

  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
      <svg
        viewBox="0 0 38 38"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`cf-bg-${uid}`} x1="3" y1="2" x2="35" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={bgStart} />
            <stop offset="100%" stopColor={bgEnd} />
          </linearGradient>
          <linearGradient id={`cf-gloss-${uid}`} x1="6" y1="2" x2="26" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Sculpted monogram crest base */}
        <rect
          x="1.5"
          y="1.5"
          width="35"
          height="35"
          rx="10.5"
          fill={`url(#cf-bg-${uid})`}
          stroke={ringColor}
          strokeWidth="1.5"
        />

        {/* Liquid glass diagonal specular gloss */}
        <path
          d="M11 2.2 H27 C31.8 2.2 35.8 6.2 35.8 11 V14.5 C26.5 18.2 12.2 19.6 2.2 16.5 V11 C2.2 6.2 6.2 2.2 11 2.2 Z"
          fill={`url(#cf-gloss-${uid})`}
        />

        {/* Signature CF chat-bubble monogram */}
        <path
          d="M19 8.8 C12.8 8.8 8.4 13 8.4 18.7 C8.4 22.1 10.1 25.1 12.9 26.8 L11.7 30.2 C11.5 30.8 12.1 31.3 12.7 31 L16.9 28.8 C17.6 28.9 18.3 29 19 29 C25.2 29 29.6 24.8 29.6 18.9 C29.6 13.1 25.2 8.8 19 8.8 Z"
          fill={monogramInk}
          fillOpacity="0.16"
          stroke={monogramInk}
          strokeOpacity="0.38"
          strokeWidth="1"
        />

        {/* Monogram C arc */}
        <path
          d="M17.2 14.3 C14.5 14.3 12.6 16.2 12.6 18.9 C12.6 21.6 14.5 23.5 17.2 23.5"
          stroke={monogramInk}
          strokeWidth="2.45"
          strokeLinecap="round"
        />

        {/* Monogram F upright & bars */}
        <path
          d="M20.6 23.4 V14.4 H25.4 M20.6 18.8 H24.5"
          stroke={monogramInk}
          strokeWidth="2.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Accent jewel dot */}
        <circle cx="25.2" cy="22.8" r="1.45" fill={ringColor} />

        {/* Event / Season Costume perched playfully on the logo tip */}
        {showCostume && <LogoTipCostume costumeId={costumeId} />}
      </svg>
    </span>
  );
}


interface UserAvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[11px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
};

const EMOJI_SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'text-xs',
  sm: 'text-sm',
  md: 'text-lg',
  lg: 'text-2xl',
};

function IllustratedPackSvg({
  avatar,
  name,
  size,
  className,
}: {
  avatar: BuiltInIllustratedAvatar;
  name: string;
  size: NonNullable<UserAvatarProps['size']>;
  className: string;
}) {
  return (
    <div
      role="img"
      aria-label={name}
      title={avatar.labelHe}
      style={{ backgroundColor: avatar.bg }}
      className={`${SIZE_CLASSES[size]} rounded-full shrink-0 overflow-hidden border border-white/25 shadow-xs select-none flex items-center justify-center ${className}`}
    >
      <svg
        viewBox="0 0 64 64"
        className="w-full h-full block"
        aria-hidden="true"
        // Safe static trusted SVG markup defined in src/data/illustratedAvatars.ts
        dangerouslySetInnerHTML={{ __html: avatar.svgInner }}
      />
    </div>
  );
}

export function UserAvatar({ src, name, size = 'sm', className = '' }: UserAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (src && src.startsWith('avatar-pack:')) {
    const preset = BUILTIN_AVATAR_BY_URL.get(src);
    if (preset) {
      return <IllustratedPackSvg avatar={preset} name={name} size={size} className={className} />;
    }
  }

  if (src && src.startsWith('avatar-svg:')) {
    const preset = ILLUSTRATED_AVATARS.find((item) => item.url === src);
    if (preset) {
      return (
        <div
          aria-label={name}
          title={preset.label}
          style={{ backgroundColor: preset.bg, color: preset.fg }}
          className={`${SIZE_CLASSES[size]} rounded-full shrink-0 flex items-center justify-center border border-white/20 shadow-xs select-none ${className}`}
        >
          <span className={EMOJI_SIZE_CLASSES[size]} aria-hidden="true">
            {preset.emoji}
          </span>
        </div>
      );
    }
  }

  const validSrc = src && !failed && isSafeMediaUrl(src) ? src : '';

  if (validSrc) {
    return (
      <img
        src={validSrc}
        alt={name}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 ${className}`}
      />
    );
  }

  // Automatic consistent illustrated SVG avatar fallback instead of plain single-letter circle
  const defaultPackUrl = getDefaultAvatarPackUrl(name || 'chatfxp');
  const defaultPreset = BUILTIN_AVATAR_BY_URL.get(defaultPackUrl);
  if (defaultPreset) {
    return <IllustratedPackSvg avatar={defaultPreset} name={name} size={size} className={className} />;
  }

  const initial = (name || 'ח').trim().slice(0, 1).toUpperCase();
  return (
    <div
      aria-label={name}
      className={`${SIZE_CLASSES[size]} rounded-full shrink-0 flex items-center justify-center font-semibold bg-emerald-600/15 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/70 ${className}`}
    >
      {initial}
    </div>
  );
}

interface ResilientMediaProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  priority?: boolean;
}

export function ResilientMedia({
  src,
  alt,
  className = 'w-full h-56 object-cover',
  fallbackLabel,
  priority = false,
}: ResilientMediaProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed || !isSafeMediaUrl(src)) {
    return (
      <div
        className={`${className} flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-500 dark:text-slate-400 text-sm font-medium px-4 text-center`}
      >
        <span>{fallbackLabel || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      title={alt}
      itemProp="image"
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : 'auto'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
