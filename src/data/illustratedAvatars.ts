export interface BuiltInIllustratedAvatar {
  id: string;
  url: string;
  labelHe: string;
  category: 'vibe' | 'pet' | 'geo';
  bg: string;
  accent: string;
  svgInner: string;
}

/**
 * 16 crisp, modern, cohesive built-in illustrated SVG avatars.
 * Stored as lightweight `avatar-pack:<id>` tokens (~20 bytes in Firestore/localStorage)
 * and rendered inline via UserAvatar — instant loading, zero broken links, XSS-safe.
 */
export const BUILTIN_ILLUSTRATED_AVATARS: readonly BuiltInIllustratedAvatar[] = [
  {
    id: 'headphones',
    url: 'avatar-pack:headphones',
    labelHe: 'אוזניות ומוזיקה',
    category: 'vibe',
    bg: '#0f5e43',
    accent: '#e2b35b',
    svgInner: `
      <circle cx="32" cy="36" r="13" fill="#f7e3cf"/>
      <path d="M18 33c0-8.8 6.3-15 14-15s14 6.2 14 15" fill="none" stroke="#182722" stroke-width="4" stroke-linecap="round"/>
      <rect x="14" y="29" width="7" height="12" rx="3.5" fill="#e2b35b"/>
      <rect x="43" y="29" width="7" height="12" rx="3.5" fill="#e2b35b"/>
      <circle cx="27.5" cy="35" r="1.8" fill="#182722"/>
      <circle cx="36.5" cy="35" r="1.8" fill="#182722"/>
      <path d="M27.5 41.5c2.2 2 6.8 2 9 0" fill="none" stroke="#182722" stroke-width="2" stroke-linecap="round"/>
      <path d="M18 54c2.5-5.5 7.5-8 14-8s11.5 2.5 14 8" fill="#16a34a" opacity="0.9"/>
    `,
  },
  {
    id: 'coffee',
    url: 'avatar-pack:coffee',
    labelHe: 'קפה של בוקר',
    category: 'vibe',
    bg: '#7c4a2d',
    accent: '#f6d3a5',
    svgInner: `
      <path d="M24 19c0-2.5 2.5-2.5 2.5-5M32 18c0-2.5 2.5-2.5 2.5-5M40 19c0-2.5 2.5-2.5 2.5-5" fill="none" stroke="#f6d3a5" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M19 25h22v15c0 6-4.5 10-11 10s-11-4-11-10V25z" fill="#fffaf3"/>
      <path d="M41 29h3.5a4.5 4.5 0 0 1 0 9H41" fill="none" stroke="#fffaf3" stroke-width="3.6" stroke-linecap="round"/>
      <ellipse cx="30" cy="25" rx="11" ry="2.8" fill="#4e2a17"/>
      <circle cx="26.5" cy="36" r="1.7" fill="#4e2a17"/>
      <circle cx="33.5" cy="36" r="1.7" fill="#4e2a17"/>
      <path d="M27 41c1.8 1.5 4.2 1.5 6 0" fill="none" stroke="#4e2a17" stroke-width="1.9" stroke-linecap="round"/>
      <path d="M15 51h34" stroke="#f6d3a5" stroke-width="3" stroke-linecap="round"/>
    `,
  },
  {
    id: 'sunglasses',
    url: 'avatar-pack:sunglasses',
    labelHe: 'משקפי שמש',
    category: 'vibe',
    bg: '#0284c7',
    accent: '#fbbf24',
    svgInner: `
      <circle cx="32" cy="33" r="15" fill="#fde047"/>
      <rect x="17" y="27" width="13" height="9" rx="3" fill="#0f172a"/>
      <rect x="34" y="27" width="13" height="9" rx="3" fill="#0f172a"/>
      <path d="M30 30h4" stroke="#0f172a" stroke-width="2.6"/>
      <path d="M20 30l4-1M37 30l4-1" stroke="#38bdf8" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M26 41c3.5 3 8.5 3 12 0" fill="none" stroke="#0f172a" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="15" cy="17" r="4" fill="#fff" opacity="0.28"/>
      <circle cx="50" cy="48" r="5" fill="#fff" opacity="0.22"/>
    `,
  },
  {
    id: 'gamer',
    url: 'avatar-pack:gamer',
    labelHe: 'גיימר',
    category: 'vibe',
    bg: '#4338ca',
    accent: '#34d399',
    svgInner: `
      <rect x="12" y="24" width="40" height="22" rx="11" fill="#1e1b4b" stroke="#a5b4fc" stroke-width="2.2"/>
      <path d="M23 31v8M19 35h8" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round"/>
      <circle cx="40" cy="32" r="2.3" fill="#34d399"/>
      <circle cx="45" cy="36" r="2.3" fill="#f472b6"/>
      <circle cx="40" cy="39" r="2.1" fill="#fbbf24"/>
      <circle cx="35.5" cy="35.5" r="2.1" fill="#38bdf8"/>
      <path d="M32 24v-5c0-3 4-3 4-6" fill="none" stroke="#a5b4fc" stroke-width="2.2" stroke-linecap="round"/>
    `,
  },
  {
    id: 'traveler',
    url: 'avatar-pack:traveler',
    labelHe: 'מטייל/ת בעולם',
    category: 'vibe',
    bg: '#0d9488',
    accent: '#fde68a',
    svgInner: `
      <circle cx="32" cy="32" r="19" fill="#0f766e" stroke="#99f6e4" stroke-width="1.8"/>
      <ellipse cx="32" cy="32" rx="9" ry="19" fill="none" stroke="#99f6e4" stroke-width="1.6" opacity="0.6"/>
      <path d="M13 32h38" stroke="#99f6e4" stroke-width="1.6" opacity="0.6"/>
      <path d="M18 22l29-6-6 9-12 3-5 8-3-1 3-6-6-2z" fill="#fef3c7" stroke="#0f766e" stroke-width="1.2" stroke-linejoin="round"/>
      <circle cx="47" cy="45" r="3" fill="#fbbf24"/>
    `,
  },
  {
    id: 'surfer',
    url: 'avatar-pack:surfer',
    labelHe: 'ים וגלישה',
    category: 'vibe',
    bg: '#0ea5e9',
    accent: '#fef08a',
    svgInner: `
      <circle cx="42" cy="20" r="8" fill="#fde047"/>
      <path d="M10 40c6-7 12 4 19-3s12 4 19-3c3-2 5 0 6 1v19H10V40z" fill="#0369a1"/>
      <path d="M10 46c7-5 13 3 21-2s13 3 23-2v12H10V46z" fill="#38bdf8" opacity="0.75"/>
      <path d="M22 44c2-11 7-19 11-23 3 7 3 16-2 25l-9-2z" fill="#fb7185" stroke="#fff" stroke-width="1.6"/>
    `,
  },
  {
    id: 'dj',
    url: 'avatar-pack:dj',
    labelHe: 'לילה ותקליט',
    category: 'vibe',
    bg: '#18181b',
    accent: '#a855f7',
    svgInner: `
      <circle cx="32" cy="32" r="20" fill="#27272a" stroke="#52525b" stroke-width="1.8"/>
      <circle cx="32" cy="32" r="14" fill="none" stroke="#3f3f46" stroke-width="1.4"/>
      <circle cx="32" cy="32" r="9.5" fill="none" stroke="#52525b" stroke-width="1.2"/>
      <circle cx="32" cy="32" r="7.5" fill="#c084fc"/>
      <circle cx="32" cy="32" r="2.2" fill="#18181b"/>
      <path d="M44 16l4 2-6 14" stroke="#f472b6" stroke-width="2.4" stroke-linecap="round"/>
    `,
  },
  {
    id: 'bookworm',
    url: 'avatar-pack:bookworm',
    labelHe: 'קריאה ורוגע',
    category: 'vibe',
    bg: '#475569',
    accent: '#f59e0b',
    svgInner: `
      <path d="M14 23c6-2 12-1 18 3 6-4 12-5 18-3v23c-6-2-12-1-18 3-6-4-12-5-18-3V23z" fill="#fef3c7" stroke="#92400e" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M32 26v23" stroke="#92400e" stroke-width="1.8"/>
      <path d="M19 30h8M19 35h7M37 30h8M37 35h7" stroke="#b45309" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M29 18l3-4 3 4" fill="none" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/>
    `,
  },
  {
    id: 'cat',
    url: 'avatar-pack:cat',
    labelHe: 'חתול חמוד',
    category: 'pet',
    bg: '#f59e0b',
    accent: '#fffbeb',
    svgInner: `
      <path d="M18 30l3-13 9 7h4l9-7 3 13c1 10-5 18-14 18s-15-8-14-18z" fill="#fffbeb"/>
      <path d="M21 24l1.5-5 5 4M43 24l-1.5-5-5 4" fill="#fca5a5"/>
      <circle cx="26" cy="34" r="2.2" fill="#292524"/>
      <circle cx="38" cy="34" r="2.2" fill="#292524"/>
      <path d="M30 38l2 2 2-2" fill="#fb7185"/>
      <path d="M19 37h-5M19 40l-4 1M45 37h5M45 40l4 1" stroke="#78350f" stroke-width="1.6" stroke-linecap="round"/>
    `,
  },
  {
    id: 'shiba',
    url: 'avatar-pack:shiba',
    labelHe: 'כלבלב שמח',
    category: 'pet',
    bg: '#d97706',
    accent: '#fef3c7',
    svgInner: `
      <path d="M17 31l2-14 10 8h6l10-8 2 14c1 11-5 18-15 18s-16-7-15-18z" fill="#f6c47c"/>
      <ellipse cx="32" cy="40" rx="11" ry="8" fill="#fffbeb"/>
      <circle cx="26" cy="33" r="2.1" fill="#1c1917"/>
      <circle cx="38" cy="33" r="2.1" fill="#1c1917"/>
      <circle cx="26" cy="29.5" r="1.4" fill="#fffbeb"/>
      <circle cx="38" cy="29.5" r="1.4" fill="#fffbeb"/>
      <ellipse cx="32" cy="38" rx="3" ry="2.2" fill="#1c1917"/>
      <path d="M29.5 42c1.4 1.6 3.6 1.6 5 0" fill="none" stroke="#1c1917" stroke-width="1.8" stroke-linecap="round"/>
    `,
  },
  {
    id: 'panda',
    url: 'avatar-pack:panda',
    labelHe: 'פנדה רגועה',
    category: 'pet',
    bg: '#10b981',
    accent: '#064e3b',
    svgInner: `
      <circle cx="20" cy="21" r="6.5" fill="#18181b"/>
      <circle cx="44" cy="21" r="6.5" fill="#18181b"/>
      <circle cx="32" cy="35" r="16" fill="#fff"/>
      <ellipse cx="25" cy="34" rx="4.5" ry="5.5" fill="#18181b" transform="rotate(-12 25 34)"/>
      <ellipse cx="39" cy="34" rx="4.5" ry="5.5" fill="#18181b" transform="rotate(12 39 34)"/>
      <circle cx="26" cy="33" r="1.5" fill="#fff"/>
      <circle cx="38" cy="33" r="1.5" fill="#fff"/>
      <ellipse cx="32" cy="40" rx="2.6" ry="1.8" fill="#18181b"/>
      <path d="M29 43.5c2 1.6 4 1.6 6 0" fill="none" stroke="#18181b" stroke-width="1.6" stroke-linecap="round"/>
    `,
  },
  {
    id: 'owl',
    url: 'avatar-pack:owl',
    labelHe: 'ינשוף לילה',
    category: 'pet',
    bg: '#312e81',
    accent: '#fde047',
    svgInner: `
      <path d="M20 20l4 5h16l4-5c3 5 4 11 4 17 0 9-7 15-16 15s-16-6-16-15c0-6 1-12 4-17z" fill="#6366f1"/>
      <circle cx="25.5" cy="32" r="6.5" fill="#fff"/>
      <circle cx="38.5" cy="32" r="6.5" fill="#fff"/>
      <circle cx="26" cy="32" r="2.7" fill="#0f172a"/>
      <circle cx="38" cy="32" r="2.7" fill="#0f172a"/>
      <path d="M29.5 38l2.5 4.5 2.5-4.5z" fill="#fbbf24"/>
      <path d="M24 44c3-2 13-2 16 0" fill="none" stroke="#c7d2fe" stroke-width="2" stroke-linecap="round"/>
    `,
  },
  {
    id: 'sunset',
    url: 'avatar-pack:sunset',
    labelHe: 'שקיעה במדבר',
    category: 'geo',
    bg: '#be123c',
    accent: '#fdba74',
    svgInner: `
      <circle cx="32" cy="30" r="13" fill="#fde047"/>
      <path d="M8 44l14-14 10 10 12-12 12 16v12H8V44z" fill="#881337"/>
      <path d="M8 49l18-9 14 7 16-6v15H8V49z" fill="#4c0519"/>
      <path d="M19 30h26" stroke="#fb923c" stroke-width="1.6" opacity="0.55"/>
    `,
  },
  {
    id: 'geo-emerald',
    url: 'avatar-pack:geo-emerald',
    labelHe: 'גיאומטרי ירוק',
    category: 'geo',
    bg: '#064e3b',
    accent: '#6ee7b7',
    svgInner: `
      <polygon points="32,12 50,23 50,41 32,52 14,41 14,23" fill="#059669" opacity="0.88"/>
      <polygon points="32,12 50,23 32,33 14,23" fill="#6ee7b7"/>
      <polygon points="32,33 50,23 50,41 32,52" fill="#047857"/>
      <circle cx="32" cy="33" r="4.5" fill="#fef08a"/>
    `,
  },
  {
    id: 'geo-dawn',
    url: 'avatar-pack:geo-dawn',
    labelHe: 'זריחה מינימלי',
    category: 'geo',
    bg: '#1e3a8a',
    accent: '#38bdf8',
    svgInner: `
      <rect x="14" y="14" width="36" height="36" rx="10" fill="#1d4ed8"/>
      <circle cx="32" cy="32" r="11" fill="#38bdf8"/>
      <path d="M14 40h36v4a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6v-4z" fill="#0f172a"/>
      <circle cx="43" cy="21" r="2.6" fill="#fde047"/>
    `,
  },
  {
    id: 'hiker',
    url: 'avatar-pack:hiker',
    labelHe: 'טבע והרים',
    category: 'geo',
    bg: '#14532d',
    accent: '#86efac',
    svgInner: `
      <circle cx="44" cy="18" r="5" fill="#fef08a"/>
      <polygon points="10,48 28,20 44,48" fill="#22c55e"/>
      <polygon points="28,20 35,32 28,29 22,32" fill="#ecfdf5"/>
      <polygon points="26,48 40,28 54,48" fill="#16a34a"/>
      <path d="M10 48h44v6H10z" fill="#052e16"/>
    `,
  },
];

export const BUILTIN_AVATAR_BY_URL = new Map<string, BuiltInIllustratedAvatar>(
  BUILTIN_ILLUSTRATED_AVATARS.map((av) => [av.url, av]),
);

const LOCAL_AVATAR_KEY_PREFIX = 'chatfxp_avatar_override_v1:';

export function getDefaultAvatarPackUrl(seed: string): string {
  const clean = (seed || 'chatfxp').trim();
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return BUILTIN_ILLUSTRATED_AVATARS[hash % BUILTIN_ILLUSTRATED_AVATARS.length].url;
}

export function readLocalAvatarOverride(uid?: string | null): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const key = `${LOCAL_AVATAR_KEY_PREFIX}${uid || 'guest'}`;
    const raw = window.localStorage.getItem(key);
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

export function saveLocalAvatarOverride(uid: string | null | undefined, avatarUrl: string): void {
  if (typeof window === 'undefined') return;
  try {
    const key = `${LOCAL_AVATAR_KEY_PREFIX}${uid || 'guest'}`;
    if (avatarUrl && avatarUrl.trim()) {
      window.localStorage.setItem(key, avatarUrl.trim());
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Client-side square resize & compression for custom uploaded profile avatars.
 * Crops to a 160x160 center square and compresses as WebP (or JPEG fallback).
 */
export function compressAvatarImageFile(file: File, targetSize = 160): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('נא לבחור קובץ תמונה תקין (JPG / PNG / WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('שגיאה בקריאת הקובץ.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('לא ניתן לטעון את התמונה שנבחרה.'));
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = targetSize;
          canvas.height = targetSize;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('לא ניתן לעבד את התמונה בדפדפן זה.'));
            return;
          }
          const side = Math.min(img.width, img.height);
          const sx = (img.width - side) / 2;
          const sy = (img.height - side) / 2;
          ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

          let out = canvas.toDataURL('image/webp', 0.82);
          if (!out.startsWith('data:image/webp')) {
            out = canvas.toDataURL('image/jpeg', 0.82);
          }
          resolve(out);
        } catch {
          reject(new Error('שגיאה בכיווץ התמונה.'));
        }
      };
      img.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.readAsDataURL(file);
  });
}
