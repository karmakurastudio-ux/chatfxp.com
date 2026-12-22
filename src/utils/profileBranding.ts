import { ENRICHED_AVATARS } from '../types/portal';

export interface ProfileLogoPreset {
  id: string;
  emoji: string;
  labelHe: string;
  taglineHe: string;
  accentClass: string;
}

export interface ProfileBannerPreset {
  id: string;
  labelHe: string;
  url: string;
}

export interface QuickSetupBundle {
  id: string;
  titleHe: string;
  subtitleHe: string;
  avatarUrl: string;
  logoId: string;
  quote: string;
  bannerUrl: string;
  topics: string[];
}

export interface UserProfileBranding {
  bannerUrl: string;
  bannerFitMode: 'cover' | 'fit';
  logoId: string;
  quote: string;
  updatedAtMs: number;
}

export const PRELOADED_PROFILE_LOGOS: readonly ProfileLogoPreset[] = [
  {
    id: 'tropical-vibe',
    emoji: '🌴',
    labelHe: 'רוח טרופית',
    taglineHe: 'שמש, קהילה ואנרגיה טובה',
    accentClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
  },
  {
    id: 'tech-builder',
    emoji: '⚡',
    labelHe: 'הייטק ו-AI',
    taglineHe: 'קוד, חומרה וחדשנות',
    accentClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35',
  },
  {
    id: 'dj-sound',
    emoji: '🎧',
    labelHe: 'דיג׳יי ומוזיקה',
    taglineHe: 'סטים, פלייליסטים ולילה',
    accentClass: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/35',
  },
  {
    id: 'stage-writer',
    emoji: '✍️',
    labelHe: 'יוצר במה',
    taglineHe: 'מילים, שירה וסיפורים',
    accentClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35',
  },
  {
    id: 'global-nomad',
    emoji: '✈️',
    labelHe: 'נווד עולמי',
    taglineHe: 'ישראל · תאילנד · העולם',
    accentClass: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/35',
  },
  {
    id: 'pro-gamer',
    emoji: '🎮',
    labelHe: 'גיימר פרו',
    taglineHe: 'משחקים, טריוויה ושיאים',
    accentClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/35',
  },
  {
    id: 'community-star',
    emoji: '🔥',
    labelHe: 'מוביל דיונים',
    taglineHe: 'תמיד במרכז העניינים',
    accentClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/35',
  },
  {
    id: 'pet-lover',
    emoji: '🐾',
    labelHe: 'אוהב חיות',
    taglineHe: 'כלבים, חתולים וטבע',
    accentClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35',
  },
  {
    id: 'night-photo',
    emoji: '📸',
    labelHe: 'צלם ולילה',
    taglineHe: 'אירועים, שקיעות ורגעים',
    accentClass: 'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/35',
  },
  {
    id: 'startup-founder',
    emoji: '🚀',
    labelHe: 'יזם וסטארטאפ',
    taglineHe: 'בונה את הדבר הבא',
    accentClass: 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-200 border-emerald-600/35',
  },
];

export const PRELOADED_QUOTES: readonly string[] = [
  'חיים רק פעם אחת — אז לפחות שיהיה עם קפה טוב, מוזיקה וחברים אמיתיים.',
  'בסוף מה שנשאר זה האנשים שהכרנו בדרך והסיפורים שצחקנו מהם.',
  'אונליין בין תל אביב לתאילנד · תמיד פתוח לשיחה חכמה ולהמלצה טובה.',
  'פחות רעש, יותר תוכן איכותי, יצירה ואנרגיה טובה.',
  '״הדרך הטובה ביותר לחזות את העתיד היא לבנות אותו בעצמך.״',
  'אם יש מוזיקה ברקע ודיון מעניין בפורום — אני כבר כאן.',
  'מחפש את השקיעה הבאה, הגאדג׳ט הבא והחברים הכי טובים לדרך.',
  'כל יום הוא הזדמנות ללמוד משהו חדש ולפרגן למישהו אחר.',
  'סקרנות היא כוח העל הכי טוב שיש — בואו נדבר על הכל.',
  'אוהב קוד נקי, סאונד טוב, חיות מתוקות ואנשים עם חיוך.',
  'תמיד מוכן להרפתקה ספונטנית — בארץ או מעבר לים.',
  '״תהיה הסיבה שמישהו חייך היום.״ ✨',
];

export const PRELOADED_BANNERS: readonly ProfileBannerPreset[] = [
  { id: 'thailand-beach', labelHe: 'חופי תאילנד ושמש', url: '/images/partners_thailand_beach.jpg' },
  { id: 'tlv-nightlife', labelHe: 'לילה תל אביבי', url: '/images/nightlife_tlv_club.jpg' },
  { id: 'tech-neon', labelHe: 'טכנולוגיה ו-AI', url: '/images/portal_hero_tech.jpg' },
  { id: 'bangkok-roof', labelHe: 'גג בבנגקוק', url: '/images/nightlife_bangkok_rooftop.jpg' },
  { id: 'coastal-road', labelHe: 'כביש חוף ומוטוריקה', url: '/images/motors_coastal_road.jpg' },
  { id: 'fullmoon', labelHe: 'ירח מלא וחופים', url: '/images/nightlife_thailand_fullmoon.jpg' },
  { id: 'proud-tlv', labelHe: 'צבעים וגאווה', url: '/images/proud_telaviv_pride.jpg' },
  { id: 'coder-cat', labelHe: 'חתול מתכנת ומימים', url: '/images/meme_cat_coder.jpg' },
];

export const QUICK_SETUP_PRESETS: readonly QuickSetupBundle[] = [
  {
    id: 'bundle-nomad',
    titleHe: 'נווד ומטייל בעולם',
    subtitleHe: 'תאילנד, חופים, מוזיקה והיכרויות בדרך',
    avatarUrl: ENRICHED_AVATARS[0]?.url || '',
    logoId: 'global-nomad',
    quote: PRELOADED_QUOTES[2],
    bannerUrl: '/images/partners_thailand_beach.jpg',
    topics: ['טיולים', 'מוזיקה', 'זוגיות'],
  },
  {
    id: 'bundle-tech',
    titleHe: 'טכנולוגיה, קוד וגיימינג',
    subtitleHe: 'חומרה, AI, פורומים ואתגרים',
    avatarUrl: ENRICHED_AVATARS[1]?.url || '',
    logoId: 'tech-builder',
    quote: PRELOADED_QUOTES[4],
    bannerUrl: '/images/portal_hero_tech.jpg',
    topics: ['טכנולוגיה', 'גיימינג', 'תכנות ורשת'],
  },
  {
    id: 'bundle-nightlife',
    titleHe: 'חיי לילה, DJ ובילויים',
    subtitleHe: 'סטים, מסיבות וגלריות מתל אביב ועד בנגקוק',
    avatarUrl: ENRICHED_AVATARS[2]?.url || '',
    logoId: 'dj-sound',
    quote: PRELOADED_QUOTES[0],
    bannerUrl: '/images/nightlife_tlv_club.jpg',
    topics: ['מוזיקה', 'מימים', 'טיולים'],
  },
  {
    id: 'bundle-creator',
    titleHe: 'יוצר תוכן וכתיבה',
    subtitleHe: 'במה אישית, סיפורים, דעות וקהילה',
    avatarUrl: ENRICHED_AVATARS[3]?.url || '',
    logoId: 'stage-writer',
    quote: PRELOADED_QUOTES[3],
    bannerUrl: '/images/nightlife_bangkok_rooftop.jpg',
    topics: ['מוזיקה', 'טכנולוגיה', 'טיולים'],
  },
];

const BRANDING_EVENT = 'cfxp:profile-branding-updated';

function storageKeyFor(uid?: string | null): string {
  return `chatfxp-profile-branding-v1:${uid || 'guest'}`;
}

export function getLogoPresetById(logoId?: string): ProfileLogoPreset {
  return PRELOADED_PROFILE_LOGOS.find((l) => l.id === logoId) || PRELOADED_PROFILE_LOGOS[0];
}

export function loadProfileBranding(uid?: string | null): UserProfileBranding {
  const defaults: UserProfileBranding = {
    bannerUrl: '',
    bannerFitMode: 'cover',
    logoId: 'tropical-vibe',
    quote: PRELOADED_QUOTES[0],
    updatedAtMs: 0,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(storageKeyFor(uid));
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<UserProfileBranding>;
    return {
      bannerUrl: typeof parsed.bannerUrl === 'string' ? parsed.bannerUrl : '',
      bannerFitMode: parsed.bannerFitMode === 'fit' ? 'fit' : 'cover',
      logoId: typeof parsed.logoId === 'string' && parsed.logoId ? parsed.logoId : 'tropical-vibe',
      quote: typeof parsed.quote === 'string' ? parsed.quote : defaults.quote,
      updatedAtMs: typeof parsed.updatedAtMs === 'number' ? parsed.updatedAtMs : 0,
    };
  } catch {
    return defaults;
  }
}

export function saveProfileBranding(
  uid: string | null | undefined,
  patch: Partial<UserProfileBranding>,
): UserProfileBranding {
  const current = loadProfileBranding(uid);
  const next: UserProfileBranding = {
    ...current,
    ...patch,
    updatedAtMs: Date.now(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(storageKeyFor(uid), JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(BRANDING_EVENT, { detail: { uid: uid || 'guest', branding: next } }));
    } catch {
      // Ignore quota errors on oversized storage
    }
  }
  return next;
}

export function subscribeProfileBranding(
  uid: string | null | undefined,
  listener: (branding: UserProfileBranding) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const targetKey = uid || 'guest';
  const handler = (ev: Event) => {
    const ce = ev as CustomEvent<{ uid: string; branding: UserProfileBranding }>;
    if (ce.detail && ce.detail.uid === targetKey) {
      listener(ce.detail.branding);
    }
  };
  window.addEventListener(BRANDING_EVENT, handler);
  return () => window.removeEventListener(BRANDING_EVENT, handler);
}
