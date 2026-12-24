import jungleCanopyImg from '../assets/images/jungle_canopy_morning_1797871341859.webp';
import jungleMonsteraImg from '../assets/images/tropical_profile_cover_1797340555725.webp';
import jungleSunsetImg from '../assets/images/thailand_portal_hero_1797340556172.webp';

export type AmbianceThemeId =
  | 'tropical_emerald'
  | 'jungle_monstera'
  | 'jungle_sunset'
  | 'classic'
  | 'soldiers'
  | 'purple_duo'
  | 'youth_wave'
  | 'soft_rose'
  | 'midnight_gold';

export interface AmbianceThemeSpec {
  id: AmbianceThemeId;
  labelHe: string;
  subtitleHe: string;
  audienceHe: string;
  /** CSS class applied to the Layer -1 root backdrop behind content boxes */
  backdropClass: string;
  /** Optional lush high-res Layer -1 jungle photo rendered behind liquid milk glass cards */
  backdropImageUrl?: string;
  /** Optional mood tint overlay for light & dark readability */
  backdropTintLight?: string;
  backdropTintDark?: string;
  /** Swatch preview colors (2-tone) */
  swatchPrimary: string;
  swatchSecondary: string;
  /** Subtle optional accent border/ring tint for active controls */
  accentDotClass: string;
}

export const AMBIANCE_STORAGE_KEY = 'chatfxp-ambiance-theme-v2';
export const MILK_GLASS_STORAGE_KEY = 'chatfxp-milk-glass-v1';

export const AMBIANCE_THEMES: readonly AmbianceThemeSpec[] = [
  {
    id: 'tropical_emerald',
    labelHe: 'חופת הג׳ונגל המוארת',
    subtitleHe: 'יער גשם טרופי שטוף שמש זהובה מאחורי כרטיסי זכוכית חלבית',
    audienceHe: 'ברירת מחדל · ג׳ונגל',
    backdropClass: 'ambiance-tropical-emerald',
    backdropImageUrl: jungleCanopyImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(244, 249, 243, 0.28) 0%, rgba(235, 245, 236, 0.20) 50%, rgba(11, 56, 38, 0.24) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(5, 18, 13, 0.62) 0%, rgba(7, 22, 16, 0.56) 55%, rgba(4, 14, 10, 0.72) 100%)',
    swatchPrimary: '#0f5e43',
    swatchSecondary: '#c79236',
    accentDotClass: 'bg-[#0f5e43] dark:bg-[#10b981]',
  },
  {
    id: 'jungle_monstera',
    labelHe: 'מונסטרה וטל בוקר',
    subtitleHe: 'עלי מונסטרה ודקלים כהים עם קרני אור חמימות ורכות',
    audienceHe: 'ג׳ונגל עמוק',
    backdropClass: 'ambiance-jungle-monstera',
    backdropImageUrl: jungleMonsteraImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(240, 247, 242, 0.30) 0%, rgba(12, 48, 34, 0.16) 55%, rgba(8, 34, 24, 0.28) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(5, 16, 12, 0.56) 0%, rgba(6, 20, 15, 0.52) 55%, rgba(4, 12, 9, 0.70) 100%)',
    swatchPrimary: '#0b4733',
    swatchSecondary: '#6ee7b7',
    accentDotClass: 'bg-[#0b4733] dark:bg-[#34d399]',
  },
  {
    id: 'jungle_sunset',
    labelHe: 'שקיעת ג׳ונגל וחוף',
    subtitleHe: 'עצי דקל ירוקים מול שקיעה מוזהבת וים טורקיז טרופי',
    audienceHe: 'ג׳ונגל ותאילנד',
    backdropClass: 'ambiance-jungle-sunset',
    backdropImageUrl: jungleSunsetImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(252, 246, 236, 0.28) 0%, rgba(245, 242, 232, 0.18) 50%, rgba(14, 52, 39, 0.26) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(9, 18, 16, 0.62) 0%, rgba(10, 22, 18, 0.54) 55%, rgba(6, 15, 12, 0.72) 100%)',
    swatchPrimary: '#c79236',
    swatchSecondary: '#0f5e43',
    accentDotClass: 'bg-[#c79236] dark:bg-[#e2b35b]',
  },
  {
    id: 'soldiers',
    labelHe: 'חיילים · הסוואה עדינה',
    subtitleHe: 'מרקם זית-הסוואה שקט בשכבת הרקע האחורית',
    audienceHe: 'חיילים ומלש״בים',
    backdropClass: 'ambiance-soldiers',
    swatchPrimary: '#5c6b4f',
    swatchSecondary: '#8a9978',
    accentDotClass: 'bg-[#4f5f42] dark:bg-[#9fb28a]',
  },
  {
    id: 'midnight_gold',
    labelHe: 'לילה ושמפניה',
    subtitleHe: 'רשת אדריכלית רגועה בגוון ענבר וגרפיט',
    audienceHe: 'בוגרים וחיי לילה',
    backdropClass: 'ambiance-midnight-gold',
    swatchPrimary: '#b08d57',
    swatchSecondary: '#475569',
    accentDotClass: 'bg-[#8f6f3e] dark:bg-[#d8bc8a]',
  },
  {
    id: 'youth_wave',
    labelHe: 'טורקיז וגלים',
    subtitleHe: 'גלים עדינים בגווני טורקיז וים אנדמן',
    audienceHe: 'חופים ואיים',
    backdropClass: 'ambiance-youth-wave',
    swatchPrimary: '#0ea5a4',
    swatchSecondary: '#7dd3fc',
    accentDotClass: 'bg-[#0f766e] dark:bg-[#5eead4]',
  },
  {
    id: 'purple_duo',
    labelHe: 'סגול דואו',
    subtitleHe: 'שילוב סגול-לבנדר רך מאחורי תיבת התוכן',
    audienceHe: 'יוצרים וגיימינג',
    backdropClass: 'ambiance-purple-duo',
    swatchPrimary: '#7c5cbf',
    swatchSecondary: '#c4b5fd',
    accentDotClass: 'bg-[#6d4cb0] dark:bg-[#c4b5fd]',
  },
  {
    id: 'soft_rose',
    labelHe: 'רוז עדין',
    subtitleHe: 'קווים בוטניים שקטים בוורוד מעושן וחם',
    audienceHe: 'חמים ורגוע',
    backdropClass: 'ambiance-soft-rose',
    swatchPrimary: '#c08497',
    swatchSecondary: '#f3d5de',
    accentDotClass: 'bg-[#a66378] dark:bg-[#f0b6c8]',
  },
  {
    id: 'classic',
    labelHe: 'לבן נקי',
    subtitleHe: 'קלאסי וניטרלי ללא דוגמת רקע',
    audienceHe: 'מינימליסטי',
    backdropClass: 'ambiance-classic',
    swatchPrimary: '#f8fafc',
    swatchSecondary: '#cbd5e1',
    accentDotClass: 'bg-slate-900 dark:bg-white',
  },
] as const;

export function loadSavedAmbiance(): AmbianceThemeId {
  if (typeof window === 'undefined') return 'tropical_emerald';
  try {
    const saved = window.localStorage.getItem(AMBIANCE_STORAGE_KEY) as AmbianceThemeId | null;
    if (saved && AMBIANCE_THEMES.some((t) => t.id === saved)) return saved;
  } catch {
    // ignore
  }
  return 'tropical_emerald';
}

export function saveAmbiance(id: AmbianceThemeId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AMBIANCE_STORAGE_KEY, id);
  } catch {
    // ignore
  }
}

export function loadSavedMilkGlass(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(MILK_GLASS_STORAGE_KEY);
    if (saved === '0') return false;
    return true;
  } catch {
    return true;
  }
}

export function saveMilkGlass(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MILK_GLASS_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

export function getAmbianceSpec(id: AmbianceThemeId): AmbianceThemeSpec {
  return AMBIANCE_THEMES.find((t) => t.id === id) || AMBIANCE_THEMES[0];
}
