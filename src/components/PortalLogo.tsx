import { useState } from 'react';
import {
  BUILTIN_AVATAR_BY_URL,
  getDefaultAvatarPackUrl,
  type BuiltInIllustratedAvatar,
} from '../data/illustratedAvatars';
import { ILLUSTRATED_AVATARS } from '../types/portal';
import { isSafeMediaUrl } from '../utils/formatters';

export function ChatFxpMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="#2563EB" />
      <path
        d="M9 14.5C9 11.4624 11.4624 9 14.5 9H21.5C24.5376 9 27 11.4624 27 14.5V19.5C27 22.5376 24.5376 25 21.5 25H16.2L11.5 28.2C10.9 28.6 10.1 28.17 10.1 27.45V24.6C9.4 23.3 9 21.5 9 19.5V14.5Z"
        fill="white"
        fillOpacity="0.96"
      />
      <path
        d="M14.2 14.5H21.8M14.2 18.8H19.4"
        stroke="#2563EB"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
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
