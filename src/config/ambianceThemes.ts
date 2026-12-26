import jungleCanopyImg from '../assets/images/jungle_canopy_morning_1797871341859.webp';
import starryNightImg from '../assets/images/art_starry_night_1798225645620.jpg';
import waterLiliesImg from '../assets/images/art_water_lilies_1798225645621.jpg';
import mediterraneanOasisImg from '../assets/images/art_mediterranean_oasis_1798236252786.jpg';
import renaissanceCodexImg from '../assets/images/art_renaissance_codex_1798225647419.jpg';
import christmasWinterImg from '../assets/images/skin_christmas_winter_1798202842246.jpg';
import halloweenMidnightImg from '../assets/images/skin_halloween_midnight_1798202840800.jpg';
import hanukkahLightsImg from '../assets/images/skin_hanukkah_lights_1798202842126.jpg';
import purimCarnivalImg from '../assets/images/skin_purim_carnival_1798202845094.jpg';
import independenceDayImg from '../assets/images/skin_independence_day_1798202843682.jpg';
import roshHashanahImg from '../assets/images/skin_rosh_hashanah_1798202868774.jpg';
import summerBeachImg from '../assets/images/skin_summer_beach_1798202871230.jpg';
import neonNightlifeImg from '../assets/images/skin_neon_nightlife_wide_1798202912183.jpg';
import cozyCafeImg from '../assets/images/skin_cozy_cafe_1798202870874.jpg';
import desertSunsetImg from '../assets/images/skin_desert_sunset_1798202872688.jpg';
import { detectActiveHolidaySkin, type ActiveHolidayMatch } from './holidayCalendar';

export type AmbianceThemeId =
  | 'mediterranean_oasis'
  | 'van_gogh_starry'
  | 'monet_lilies'
  | 'renaissance_davinci'
  | 'tropical_emerald'
  | 'christmas_winter'
  | 'halloween_midnight'
  | 'hanukkah_lights'
  | 'purim_carnival'
  | 'independence_day'
  | 'rosh_hashanah'
  | 'summer_beach'
  | 'neon_nightlife'
  | 'cozy_cafe'
  | 'desert_sunset';

export type SkinCategoryId = 'art' | 'seasons' | 'moods' | 'holidays';

export type LogoCostumeId =
  | 'olive_sun'
  | 'starry_moon'
  | 'water_lily'
  | 'renaissance_quill'
  | 'jungle_crown'
  | 'santa_hat'
  | 'halloween_pumpkin'
  | 'hanukkah_flame'
  | 'purim_mask'
  | 'independence_ribbon'
  | 'rosh_pomegranate'
  | 'summer_shades'
  | 'neon_equalizer'
  | 'cafe_steam'
  | 'desert_sun';

export type StringLightStyle = 'fireflies' | 'fairy' | 'pumpkins' | 'hanukkah' | 'bunting' | 'pennants' | 'lanterns' | 'neon' | 'edison';

export type DecorationsMode = 'festive' | 'calm';

export interface SkinLogoSpec {
  bgStart: string;
  bgEnd: string;
  ringColor: string;
  monogramInk: string;
  wordmarkTintLight: string;
  wordmarkTintDark: string;
  costumeId: LogoCostumeId;
  costumeLabelHe: string;
}

export interface SkinStringLightsSpec {
  style: StringLightStyle;
  wireColorLight: string;
  wireColorDark: string;
  bulbColors: readonly string[];
  glowColor: string;
  labelHe: string;
}

export interface AmbianceThemeSpec {
  id: AmbianceThemeId;
  category: SkinCategoryId;
  labelHe: string;
  subtitleHe: string;
  audienceHe: string;
  glassStyleLabelHe: string;
  /** CSS class applied to the Layer 0 root backdrop behind content boxes */
  backdropClass: string;
  /** High-res generated wallpaper rendered behind liquid milk glass cards */
  backdropImageUrl: string;
  /** Readability tint scrim for light & dark mode */
  backdropTintLight: string;
  backdropTintDark: string;
  /** Swatch preview colors (2-tone) */
  swatchPrimary: string;
  swatchSecondary: string;
  /** Accent dot class for compact pickers */
  accentDotClass: string;
  /** Distinctive monogram logo palette + perched SVG costume */
  logo: SkinLogoSpec;
  /** Draped top-bar LED string-light cable configuration */
  stringLights: SkinStringLightsSpec;
  /** Short festive greeting when activated manually */
  toastHe: string;
  /** Whether this skin participates in automatic holiday calendar dressing */
  isHolidayEvent?: boolean;
}

export const AMBIANCE_STORAGE_KEY = 'chatfxp-ambiance-theme-v2';
export const SKIN_PREFS_STORAGE_KEY = 'chatfxp-monogram-skin-prefs-v1';
export const MILK_GLASS_STORAGE_KEY = 'chatfxp-milk-glass-v1';

export const SKIN_CATEGORIES: readonly { id: 'all' | SkinCategoryId; labelHe: string }[] = [
  { id: 'art', labelHe: 'אמנות ואור יום' },
  { id: 'seasons', labelHe: 'ג׳ונגל ועונות' },
  { id: 'moods', labelHe: 'אווירה ומצב רוח' },
  { id: 'holidays', labelHe: 'חגים ואירועים' },
  { id: 'all', labelHe: 'הכל (15)' },
] as const;

export const AMBIANCE_THEMES: readonly AmbianceThemeSpec[] = [
  {
    id: 'mediterranean_oasis',
    category: 'art',
    labelHe: 'ים תיכון בהיר · נווה מדבר',
    subtitleHe: 'שמי תכלת צלולים, חול חם ועלי זית והדר רעננים — כרטיסים לבנים בהירים ונקיים',
    audienceHe: 'אור יום בהיר · קליל ומרענן',
    glassStyleLabelHe: 'זכוכית שמש בהירה עם מסגרת תכלת וירוק זית',
    backdropClass: 'ambiance-mediterranean-oasis',
    backdropImageUrl: mediterraneanOasisImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(246, 251, 255, 0.34) 0%, rgba(252, 249, 240, 0.26) 55%, rgba(224, 242, 254, 0.30) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(6, 22, 34, 0.62) 0%, rgba(8, 28, 40, 0.56) 55%, rgba(6, 18, 28, 0.74) 100%)',
    swatchPrimary: '#0284c7',
    swatchSecondary: '#16a34a',
    accentDotClass: 'bg-[#0284c7] dark:bg-[#38bdf8]',
    logo: {
      bgStart: '#0284c7',
      bgEnd: '#0369a1',
      ringColor: '#f59e0b',
      monogramInk: '#ffffff',
      wordmarkTintLight: '#0c4a6e',
      wordmarkTintDark: '#e0f2fe',
      costumeId: 'olive_sun',
      costumeLabelHe: 'ענף זית ים-תיכוני ושמש חמימה',
    },
    stringLights: {
      style: 'lanterns',
      wireColorLight: 'rgba(2, 132, 199, 0.36)',
      wireColorDark: 'rgba(56, 189, 248, 0.42)',
      bulbColors: ['#38bdf8', '#fbbf24', '#22c55e', '#fde68a'],
      glowColor: 'rgba(56, 189, 248, 0.55)',
      labelHe: 'פנסי טרסה ים-תיכוניים',
    },
    toastHe: 'עברנו אל ים תיכון בהיר · תכלת, חול חם וירוק רענן ☀️',
  },
  {
    id: 'van_gogh_starry',
    category: 'art',
    labelHe: 'ואן גוך · ליל כוכבים',
    subtitleHe: 'כחול קובלט עשיר, כוכבי זהב זוהרים ומשיחות מכחול קלאסיות עם ממשק חד וברור',
    audienceHe: 'אמנות קלאסית · קובלט וזהב',
    glassStyleLabelHe: 'זכוכית קובלט צלולה עם נגיעות זהב כוכבים',
    backdropClass: 'ambiance-van-gogh-starry',
    backdropImageUrl: starryNightImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(240, 245, 255, 0.40) 0%, rgba(235, 242, 255, 0.30) 52%, rgba(23, 37, 84, 0.30) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(10, 20, 48, 0.58) 0%, rgba(12, 24, 56, 0.52) 55%, rgba(8, 15, 36, 0.72) 100%)',
    swatchPrimary: '#1d4ed8',
    swatchSecondary: '#facc15',
    accentDotClass: 'bg-[#1d4ed8] dark:bg-[#facc15]',
    logo: {
      bgStart: '#1d4ed8',
      bgEnd: '#1e3a8a',
      ringColor: '#facc15',
      monogramInk: '#fef9c3',
      wordmarkTintLight: '#1e3a8a',
      wordmarkTintDark: '#fef08a',
      costumeId: 'starry_moon',
      costumeLabelHe: 'סהר מוזהב וכוכבי ליל ואן גוך',
    },
    stringLights: {
      style: 'fireflies',
      wireColorLight: 'rgba(29, 78, 216, 0.44)',
      wireColorDark: 'rgba(250, 204, 21, 0.46)',
      bulbColors: ['#facc15', '#60a5fa', '#fde047', '#93c5fd'],
      glowColor: 'rgba(250, 204, 21, 0.68)',
      labelHe: 'כוכבים זוהרים בזהב וקובלט',
    },
    toastHe: 'ערכת ואן גוך · ליל כוכבים הופעלה ✨',
  },
  {
    id: 'monet_lilies',
    category: 'art',
    labelHe: 'קלוד מונה · חבצלות המים',
    subtitleHe: 'אגם אימפרסיוניסטי שטוף אור בגווני טורקיז רך, לבנדר, שמנת ופריחה ורודה עדינה',
    audienceHe: 'אמנות קלאסית · פסטל וטורקיז',
    glassStyleLabelHe: 'זכוכית אגם מואר בגווני טורקיז, לבנדר וורוד',
    backdropClass: 'ambiance-monet-lilies',
    backdropImageUrl: waterLiliesImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(246, 252, 252, 0.36) 0%, rgba(248, 245, 253, 0.28) 55%, rgba(44, 110, 111, 0.22) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(12, 32, 36, 0.58) 0%, rgba(18, 30, 46, 0.52) 55%, rgba(10, 22, 28, 0.72) 100%)',
    swatchPrimary: '#0e7490',
    swatchSecondary: '#ec4899',
    accentDotClass: 'bg-[#0e7490] dark:bg-[#f472b6]',
    logo: {
      bgStart: '#2c6e6f',
      bgEnd: '#4f5d95',
      ringColor: '#f4a7b9',
      monogramInk: '#fffbf7',
      wordmarkTintLight: '#1f5354',
      wordmarkTintDark: '#fce7f3',
      costumeId: 'water_lily',
      costumeLabelHe: 'פריחת חבצלת מים ורודה על עלה',
    },
    stringLights: {
      style: 'fireflies',
      wireColorLight: 'rgba(44, 110, 111, 0.38)',
      wireColorDark: 'rgba(244, 167, 185, 0.42)',
      bulbColors: ['#f4a7b9', '#5eead4', '#c4b5fd', '#fef3c7'],
      glowColor: 'rgba(244, 167, 185, 0.60)',
      labelHe: 'נצנוצי מים ופרחי לבנדר',
    },
    toastHe: 'ערכת קלוד מונה · חבצלות המים הופעלה 🌸',
  },
  {
    id: 'renaissance_davinci',
    category: 'art',
    labelHe: 'רנסאנס חם · סקיצת דה וינצ׳י',
    subtitleHe: 'קלף שנהב חמים, דיו ספיה קלאסי וזהב עתיק — קריאות מושלמת באווירת סדנת אמן',
    audienceHe: 'אמנות קלאסית · שנהב, ספיה וזהב',
    glassStyleLabelHe: 'זכוכית קלף בהירה עם מסגרת ספיה וזהב עתיק',
    backdropClass: 'ambiance-renaissance-davinci',
    backdropImageUrl: renaissanceCodexImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(253, 249, 240, 0.42) 0%, rgba(249, 242, 228, 0.34) 55%, rgba(124, 74, 34, 0.18) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(28, 21, 14, 0.62) 0%, rgba(34, 24, 15, 0.56) 55%, rgba(20, 14, 9, 0.76) 100%)',
    swatchPrimary: '#8c5322',
    swatchSecondary: '#c89b3c',
    accentDotClass: 'bg-[#8c5322] dark:bg-[#e5be67]',
    logo: {
      bgStart: '#8c5322',
      bgEnd: '#5c3415',
      ringColor: '#d4a648',
      monogramInk: '#fffaf0',
      wordmarkTintLight: '#5c3415',
      wordmarkTintDark: '#fef3c7',
      costumeId: 'renaissance_quill',
      costumeLabelHe: 'נוצת כתיבה מוזהבת של רנסאנס',
    },
    stringLights: {
      style: 'edison',
      wireColorLight: 'rgba(124, 74, 34, 0.42)',
      wireColorDark: 'rgba(212, 166, 72, 0.44)',
      bulbColors: ['#d4a648', '#f59e0b', '#fde68a', '#b45309'],
      glowColor: 'rgba(212, 166, 72, 0.60)',
      labelHe: 'מנורות סטודיו בגוון זהב עתיק',
    },
    toastHe: 'ערכת רנסאנס · סקיצת דה וינצ׳י הופעלה 🖋️',
  },
  {
    id: 'tropical_emerald',
    category: 'seasons',
    labelHe: 'חופת הג׳ונגל',
    subtitleHe: 'יער גשם טרופי שטוף שמש זהובה, זכוכית אמרלד ונורות גחליליות',
    audienceHe: 'קלאסיקת הג׳ונגל · טבע ורוגע',
    glassStyleLabelHe: 'זכוכית אמרלד קריסטלית עם שוליים מוזהבים',
    backdropClass: 'ambiance-tropical-emerald',
    backdropImageUrl: jungleCanopyImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(244, 249, 243, 0.30) 0%, rgba(235, 245, 236, 0.22) 50%, rgba(11, 56, 38, 0.26) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(5, 18, 13, 0.62) 0%, rgba(7, 22, 16, 0.54) 55%, rgba(4, 14, 10, 0.74) 100%)',
    swatchPrimary: '#0f5e43',
    swatchSecondary: '#f5c451',
    accentDotClass: 'bg-[#0f5e43] dark:bg-[#10b981]',
    logo: {
      bgStart: '#0d6b4c',
      bgEnd: '#063d2b',
      ringColor: '#f5c451',
      monogramInk: '#f3fff9',
      wordmarkTintLight: '#063d2b',
      wordmarkTintDark: '#ecfdf5',
      costumeId: 'jungle_crown',
      costumeLabelHe: 'כתר עלי מונסטרה וטל זהב',
    },
    stringLights: {
      style: 'fireflies',
      wireColorLight: 'rgba(15, 94, 67, 0.42)',
      wireColorDark: 'rgba(52, 211, 153, 0.34)',
      bulbColors: ['#f5c451', '#34d399', '#fde68a', '#10b981'],
      glowColor: 'rgba(245, 196, 81, 0.62)',
      labelHe: 'שרוך גפן עם גחליליות זהב',
    },
    toastHe: 'חזרנו אל חופת הג׳ונגל המקורית 🌿',
  },
  {
    id: 'christmas_winter',
    category: 'holidays',
    labelHe: 'קסם חורף וחג המולד',
    subtitleHe: 'יער אורנים מושלג תחת זוהר צפוני, כובע סנטה ושרשרת נורות צבעונית',
    audienceHe: 'חורף וחג המולד',
    glassStyleLabelHe: 'זכוכית כפור אורן עם הילת שלג וזהב חם',
    backdropClass: 'ambiance-christmas-winter',
    backdropImageUrl: christmasWinterImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(242, 249, 252, 0.34) 0%, rgba(235, 246, 245, 0.24) 52%, rgba(12, 46, 42, 0.28) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(6, 20, 20, 0.56) 0%, rgba(8, 25, 24, 0.50) 55%, rgba(5, 16, 18, 0.72) 100%)',
    swatchPrimary: '#dc2626',
    swatchSecondary: '#0f766e',
    accentDotClass: 'bg-[#dc2626] dark:bg-[#f87171]',
    logo: {
      bgStart: '#115e4b',
      bgEnd: '#09352b',
      ringColor: '#facc15',
      monogramInk: '#fffef5',
      wordmarkTintLight: '#0c3f32',
      wordmarkTintDark: '#f0fdf9',
      costumeId: 'santa_hat',
      costumeLabelHe: 'כובע סנטה אדום עם פונפון וצינית',
    },
    stringLights: {
      style: 'fairy',
      wireColorLight: 'rgba(15, 76, 58, 0.58)',
      wireColorDark: 'rgba(20, 83, 65, 0.82)',
      bulbColors: ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#fb923c'],
      glowColor: 'rgba(250, 204, 21, 0.65)',
      labelHe: 'כבל נורות לד חגיגי צבעוני',
    },
    toastHe: 'חג חורף קסום! הלוגו חבש כובע סנטה ושרשרת האורות נדלקה 🎄',
    isHolidayEvent: true,
  },
  {
    id: 'halloween_midnight',
    category: 'holidays',
    labelHe: 'ליל כל הקדושים',
    subtitleHe: 'יער ערפילי לאור ירח עם דלעות זוהרות, עטלף קטן וזכוכית אמטיסט',
    audienceHe: 'האלווין · מסתורי וכיפי',
    glassStyleLabelHe: 'זכוכית אמטיסט מעושנת עם מסגרת כתום-גחלת',
    backdropClass: 'ambiance-halloween-midnight',
    backdropImageUrl: halloweenMidnightImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(248, 242, 252, 0.34) 0%, rgba(242, 232, 248, 0.24) 52%, rgba(44, 20, 58, 0.30) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(16, 8, 28, 0.58) 0%, rgba(20, 10, 34, 0.52) 55%, rgba(10, 5, 18, 0.74) 100%)',
    swatchPrimary: '#f97316',
    swatchSecondary: '#7e22ce',
    accentDotClass: 'bg-[#ea580c] dark:bg-[#fb923c]',
    logo: {
      bgStart: '#4c1d95',
      bgEnd: '#1e1036',
      ringColor: '#fb923c',
      monogramInk: '#fff7ed',
      wordmarkTintLight: '#3b1569',
      wordmarkTintDark: '#ffedd5',
      costumeId: 'halloween_pumpkin',
      costumeLabelHe: 'דלעת זוהרת ועטלף קטן בקצה הלוגו',
    },
    stringLights: {
      style: 'pumpkins',
      wireColorLight: 'rgba(59, 21, 105, 0.56)',
      wireColorDark: 'rgba(139, 92, 246, 0.48)',
      bulbColors: ['#fb923c', '#c084fc', '#f59e0b', '#a855f7'],
      glowColor: 'rgba(249, 115, 22, 0.65)',
      labelHe: 'שרשרת פנסי דלעת ואור ירח סגול',
    },
    toastHe: 'אווירת ליל כל הקדושים הופעלה! הדלעות זוהרות 🎃',
    isHolidayEvent: true,
  },
  {
    id: 'hanukkah_lights',
    category: 'holidays',
    labelHe: 'חג האורים · חנוכה',
    subtitleHe: 'שמי ירושלים זרועי כוכבים, שלהבת זהב מעל הלוגו ונורות ספיר חמות',
    audienceHe: 'חנוכה · אור וחום',
    glassStyleLabelHe: 'זכוכית ספיר לילית עם עיטור עלי זהב',
    backdropClass: 'ambiance-hanukkah-lights',
    backdropImageUrl: hanukkahLightsImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(242, 246, 255, 0.34) 0%, rgba(236, 243, 255, 0.24) 55%, rgba(16, 36, 82, 0.28) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(7, 16, 38, 0.56) 0%, rgba(9, 20, 46, 0.50) 55%, rgba(5, 12, 30, 0.72) 100%)',
    swatchPrimary: '#1d4ed8',
    swatchSecondary: '#f59e0b',
    accentDotClass: 'bg-[#1d4ed8] dark:bg-[#fbbf24]',
    logo: {
      bgStart: '#1d4ed8',
      bgEnd: '#0c2359',
      ringColor: '#fbbf24',
      monogramInk: '#fffbeb',
      wordmarkTintLight: '#102a68',
      wordmarkTintDark: '#fef3c7',
      costumeId: 'hanukkah_flame',
      costumeLabelHe: 'שלהבת חנוכייה מוזהבת וניצוץ אור',
    },
    stringLights: {
      style: 'hanukkah',
      wireColorLight: 'rgba(30, 64, 175, 0.52)',
      wireColorDark: 'rgba(147, 197, 253, 0.45)',
      bulbColors: ['#fbbf24', '#38bdf8', '#fde68a', '#60a5fa'],
      glowColor: 'rgba(251, 191, 36, 0.68)',
      labelHe: 'כבל אורות כחול-ספיר ולהבת זהב',
    },
    toastHe: 'חג אורים שמח! הדלקנו את נורות הספיר והזהב 🕎',
    isHolidayEvent: true,
  },
  {
    id: 'purim_carnival',
    category: 'holidays',
    labelHe: 'קרנבל פורים',
    subtitleHe: 'ערב פסטיבל תוסס עם קונפטי זהב, מסכת נשף על הלוגו ודגלוני קרנבל',
    audienceHe: 'פורים · צבעוני ושמח',
    glassStyleLabelHe: 'זכוכית פריזמה סגלגלה עם ברק זהב ופוקסיה',
    backdropClass: 'ambiance-purim-carnival',
    backdropImageUrl: purimCarnivalImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(253, 244, 250, 0.34) 0%, rgba(250, 238, 248, 0.24) 55%, rgba(68, 18, 56, 0.26) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(26, 10, 34, 0.56) 0%, rgba(30, 12, 38, 0.50) 55%, rgba(18, 6, 24, 0.72) 100%)',
    swatchPrimary: '#db2777',
    swatchSecondary: '#fbbf24',
    accentDotClass: 'bg-[#db2777] dark:bg-[#f472b6]',
    logo: {
      bgStart: '#be185d',
      bgEnd: '#581c87',
      ringColor: '#fbbf24',
      monogramInk: '#fff7fb',
      wordmarkTintLight: '#6b1348',
      wordmarkTintDark: '#fce7f3',
      costumeId: 'purim_mask',
      costumeLabelHe: 'מסכת נשף ונציאנית וכוכב זהב',
    },
    stringLights: {
      style: 'bunting',
      wireColorLight: 'rgba(157, 23, 77, 0.52)',
      wireColorDark: 'rgba(244, 114, 182, 0.48)',
      bulbColors: ['#f472b6', '#fbbf24', '#c084fc', '#34d399', '#fb7185'],
      glowColor: 'rgba(244, 114, 182, 0.62)',
      labelHe: 'שרשרת דגלוני קרנבל ונורות קונפטי',
    },
    toastHe: 'חג פורים שמח! המסכה על הלוגו והקרנבל התחיל 🎭',
    isHolidayEvent: true,
  },
  {
    id: 'independence_day',
    category: 'holidays',
    labelHe: 'יום העצמאות',
    subtitleHe: 'זיקוקי כחול-לבן מעל קו החוף הים-תיכוני, סרט חגיגי ושרשרת דגלונים',
    audienceHe: 'חג ישראלי · כחול-לבן',
    glassStyleLabelHe: 'זכוכית קריסטל ים-תיכונית עם שוליים כסופים',
    backdropClass: 'ambiance-independence-day',
    backdropImageUrl: independenceDayImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(242, 247, 255, 0.34) 0%, rgba(235, 244, 255, 0.24) 55%, rgba(10, 34, 72, 0.28) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(7, 18, 36, 0.54) 0%, rgba(8, 22, 44, 0.48) 55%, rgba(5, 13, 28, 0.72) 100%)',
    swatchPrimary: '#2563eb',
    swatchSecondary: '#e2e8f0',
    accentDotClass: 'bg-[#2563eb] dark:bg-[#60a5fa]',
    logo: {
      bgStart: '#1d4ed8',
      bgEnd: '#0f2f7a',
      ringColor: '#e0f2fe',
      monogramInk: '#ffffff',
      wordmarkTintLight: '#0f2f7a',
      wordmarkTintDark: '#eff6ff',
      costumeId: 'independence_ribbon',
      costumeLabelHe: 'סרט כחול-לבן מתנופף וכוכב זיקוקים',
    },
    stringLights: {
      style: 'pennants',
      wireColorLight: 'rgba(29, 78, 216, 0.52)',
      wireColorDark: 'rgba(147, 197, 253, 0.56)',
      bulbColors: ['#3b82f6', '#ffffff', '#60a5fa', '#f8fafc'],
      glowColor: 'rgba(96, 165, 250, 0.65)',
      labelHe: 'שרשרת דגלונים ונורות כחול-לבן',
    },
    toastHe: 'חג עצמאות שמח! האתר מתקשט בכחול-לבן וזיקוקים 🇮🇱',
    isHolidayEvent: true,
  },
  {
    id: 'rosh_hashanah',
    category: 'holidays',
    labelHe: 'ראש השנה · דבש ורימון',
    subtitleHe: 'כרם זיתים ורימונים בשעת זהב, כתר רימון על הלוגו ונורות ענבר חמימות',
    audienceHe: 'חגי תשרי · דבש ורימון',
    glassStyleLabelHe: 'זכוכית דבש-ענבר חמימה עם שוליים רובי-זהב',
    backdropClass: 'ambiance-rosh-hashanah',
    backdropImageUrl: roshHashanahImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(254, 249, 238, 0.34) 0%, rgba(252, 243, 226, 0.24) 55%, rgba(74, 24, 28, 0.24) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(26, 14, 14, 0.60) 0%, rgba(30, 16, 15, 0.54) 55%, rgba(18, 9, 10, 0.74) 100%)',
    swatchPrimary: '#b91c1c',
    swatchSecondary: '#d97706',
    accentDotClass: 'bg-[#b91c1c] dark:bg-[#fbbf24]',
    logo: {
      bgStart: '#9f1239',
      bgEnd: '#581020',
      ringColor: '#f59e0b',
      monogramInk: '#fffbeb',
      wordmarkTintLight: '#6b1224',
      wordmarkTintDark: '#fef3c7',
      costumeId: 'rosh_pomegranate',
      costumeLabelHe: 'רימון מוזהב וטיפת דבש נוצצת',
    },
    stringLights: {
      style: 'lanterns',
      wireColorLight: 'rgba(146, 64, 14, 0.52)',
      wireColorDark: 'rgba(245, 158, 11, 0.46)',
      bulbColors: ['#f59e0b', '#e11d48', '#fcd34d', '#fb923c'],
      glowColor: 'rgba(245, 158, 11, 0.64)',
      labelHe: 'שרשרת פנסי דבש ורימון חגיגית',
    },
    toastHe: 'שנה טובה ומתוקה! עיצוב דבש ורימון נכנס לתוקף 🍯',
    isHolidayEvent: true,
  },
  {
    id: 'summer_beach',
    category: 'seasons',
    labelHe: 'חוף קיץ ופסטיבל טרופי',
    subtitleHe: 'לגונת טורקיז ודקלים בשקיעה, משקפי שמש ללוגו ופנסי פסטיבל על הבר',
    audienceHe: 'קיץ · חופים ואיים',
    glassStyleLabelHe: 'זכוכית לגונה אוורירית עם נגיעות אלמוג ושמש',
    backdropClass: 'ambiance-summer-beach',
    backdropImageUrl: summerBeachImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(252, 248, 240, 0.30) 0%, rgba(235, 249, 250, 0.22) 55%, rgba(10, 56, 64, 0.24) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(6, 24, 30, 0.56) 0%, rgba(8, 28, 34, 0.50) 55%, rgba(5, 16, 22, 0.72) 100%)',
    swatchPrimary: '#0d9488',
    swatchSecondary: '#fb7185',
    accentDotClass: 'bg-[#0d9488] dark:bg-[#2dd4bf]',
    logo: {
      bgStart: '#0d9488',
      bgEnd: '#0f4c5c',
      ringColor: '#fb7185',
      monogramInk: '#f0fdfa',
      wordmarkTintLight: '#0f4c5c',
      wordmarkTintDark: '#ccfbf1',
      costumeId: 'summer_shades',
      costumeLabelHe: 'משקפי שמש טרופיים וענף דקל',
    },
    stringLights: {
      style: 'lanterns',
      wireColorLight: 'rgba(15, 76, 92, 0.50)',
      wireColorDark: 'rgba(45, 212, 191, 0.45)',
      bulbColors: ['#facc15', '#fb7185', '#2dd4bf', '#fb923c'],
      glowColor: 'rgba(250, 204, 21, 0.62)',
      labelHe: 'שרשרת פנסי חוף ופסטיבל חמימים',
    },
    toastHe: 'אווירת חוף קיץ ופסטיבל טרופי הופעלה 🌴',
    isHolidayEvent: true,
  },
  {
    id: 'neon_nightlife',
    category: 'moods',
    labelHe: 'ניאון וחיי לילה',
    subtitleHe: 'גג עירוני בגשם עם השתקפויות ציאן ומג׳נטה, אקולייזר בלוגו וקו ניאון',
    audienceHe: 'מצב רוח · מסיבות וגיימינג',
    glassStyleLabelHe: 'זכוכית אובסידיאן כהה עם הילת ניאון ציאן-מג׳נטה',
    backdropClass: 'ambiance-neon-nightlife',
    backdropImageUrl: neonNightlifeImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(240, 246, 255, 0.36) 0%, rgba(235, 240, 255, 0.26) 55%, rgba(16, 18, 48, 0.32) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(7, 10, 22, 0.58) 0%, rgba(9, 13, 28, 0.50) 55%, rgba(5, 7, 16, 0.74) 100%)',
    swatchPrimary: '#06b6d4',
    swatchSecondary: '#f43f5e',
    accentDotClass: 'bg-[#0891b2] dark:bg-[#22d3ee]',
    logo: {
      bgStart: '#0f172a',
      bgEnd: '#1e1b4b',
      ringColor: '#22d3ee',
      monogramInk: '#67e8f9',
      wordmarkTintLight: '#0f172a',
      wordmarkTintDark: '#e0f2fe',
      costumeId: 'neon_equalizer',
      costumeLabelHe: 'אקולייזר ניאון זוהר ופס ציאן-מג׳נטה',
    },
    stringLights: {
      style: 'neon',
      wireColorLight: 'rgba(6, 182, 212, 0.56)',
      wireColorDark: 'rgba(34, 211, 238, 0.60)',
      bulbColors: ['#22d3ee', '#f43f5e', '#a855f7', '#34d399'],
      glowColor: 'rgba(34, 211, 238, 0.72)',
      labelHe: 'סיב ניאון פועם בציאן ומג׳נטה',
    },
    toastHe: 'ניאון וחיי לילה דלוקים! העיר מתעוררת ⚡',
  },
  {
    id: 'cozy_cafe',
    category: 'moods',
    labelHe: 'בית קפה חמים',
    subtitleHe: 'חלון קפה בערב גשום, נורות אדיסון חמות ואדי קפה עדינים מעל הלוגו',
    audienceHe: 'מצב רוח · רגוע ואינטימי',
    glassStyleLabelHe: 'זכוכית אספרסו-קרמל קטיפתית עם הילת ענבר',
    backdropClass: 'ambiance-cozy-cafe',
    backdropImageUrl: cozyCafeImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(252, 247, 238, 0.34) 0%, rgba(246, 238, 224, 0.26) 55%, rgba(44, 28, 16, 0.28) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(22, 15, 10, 0.58) 0%, rgba(26, 18, 12, 0.52) 55%, rgba(16, 10, 7, 0.74) 100%)',
    swatchPrimary: '#92400e',
    swatchSecondary: '#f59e0b',
    accentDotClass: 'bg-[#92400e] dark:bg-[#fbbf24]',
    logo: {
      bgStart: '#78350f',
      bgEnd: '#3b1c0a',
      ringColor: '#fcd34d',
      monogramInk: '#fef3c7',
      wordmarkTintLight: '#451a03',
      wordmarkTintDark: '#fef3c7',
      costumeId: 'cafe_steam',
      costumeLabelHe: 'סליל אדי קפה מוזהבים ופול קלוי',
    },
    stringLights: {
      style: 'edison',
      wireColorLight: 'rgba(120, 53, 15, 0.54)',
      wireColorDark: 'rgba(217, 119, 6, 0.48)',
      bulbColors: ['#fbbf24', '#f59e0b', '#fde68a', '#fb923c'],
      glowColor: 'rgba(245, 158, 11, 0.66)',
      labelHe: 'כבל נורות אדיסון חמימות של בית קפה',
    },
    toastHe: 'אווירת בית קפה חמים ונורות אדיסון הופעלה ☕',
  },
  {
    id: 'desert_sunset',
    category: 'moods',
    labelHe: 'שקיעה במדבר',
    subtitleHe: 'דיונות הנגב בגווני טרקוטה ואינדיגו דמדומים, כתר שמש ופנסי נחושת',
    audienceHe: 'מצב רוח · מדבר ושלווה',
    glassStyleLabelHe: 'זכוכית אבן-חול ורודה-זהובה עם שוליים נחושתיים',
    backdropClass: 'ambiance-desert-sunset',
    backdropImageUrl: desertSunsetImg,
    backdropTintLight:
      'linear-gradient(180deg, rgba(254, 246, 240, 0.30) 0%, rgba(250, 238, 230, 0.22) 55%, rgba(62, 28, 38, 0.24) 100%)',
    backdropTintDark:
      'linear-gradient(180deg, rgba(22, 14, 28, 0.56) 0%, rgba(28, 16, 28, 0.50) 55%, rgba(16, 10, 20, 0.72) 100%)',
    swatchPrimary: '#ea580c',
    swatchSecondary: '#a855f7',
    accentDotClass: 'bg-[#c2410c] dark:bg-[#fb923c]',
    logo: {
      bgStart: '#c2410c',
      bgEnd: '#581c4f',
      ringColor: '#fdba74',
      monogramInk: '#fff7ed',
      wordmarkTintLight: '#7c2d12',
      wordmarkTintDark: '#ffedd5',
      costumeId: 'desert_sun',
      costumeLabelHe: 'כתר שמש שוקעת מעל קו דיונה',
    },
    stringLights: {
      style: 'lanterns',
      wireColorLight: 'rgba(154, 52, 18, 0.48)',
      wireColorDark: 'rgba(251, 146, 60, 0.45)',
      bulbColors: ['#fb923c', '#f472b6', '#fcd34d', '#e879f9'],
      glowColor: 'rgba(251, 146, 60, 0.64)',
      labelHe: 'שרשרת פנסי נחושת ושקיעת מדבר',
    },
    toastHe: 'נכנסנו לאווירת שקיעה במדבר 🌅',
  },
] as const;

const LEGACY_AMBIANCE_MIGRATION: Record<string, AmbianceThemeId> = {
  tropical_emerald: 'tropical_emerald',
  jungle_monstera: 'tropical_emerald',
  jungle_sunset: 'desert_sunset',
  soldiers: 'tropical_emerald',
  midnight_gold: 'cozy_cafe',
  youth_wave: 'summer_beach',
  purple_duo: 'neon_nightlife',
  soft_rose: 'rosh_hashanah',
  classic: 'tropical_emerald',
};

export function normalizeSkinId(raw: string | null | undefined): AmbianceThemeId | null {
  if (!raw) return null;
  if (AMBIANCE_THEMES.some((t) => t.id === raw)) return raw as AmbianceThemeId;
  if (raw in LEGACY_AMBIANCE_MIGRATION) return LEGACY_AMBIANCE_MIGRATION[raw];
  return null;
}

export interface SkinUserPrefs {
  /** Explicitly chosen skin by user; null means follow Auto-Holiday -> Signature Jungle */
  manualSkinId: AmbianceThemeId | null;
  /** Whether holiday dates automatically dress the site when no manual override is set */
  autoHolidayEnabled: boolean;
  /** 'festive' shows logo costumes + draped LED cable; 'calm' keeps wallpaper/palette/glass only */
  decorationsMode: DecorationsMode;
  /** Holiday key the user dismissed the arrival toast for */
  dismissedHolidayKey: string | null;
}

const DEFAULT_SKIN_PREFS: SkinUserPrefs = {
  manualSkinId: null,
  autoHolidayEnabled: false,
  decorationsMode: 'festive',
  dismissedHolidayKey: null,
};

export function loadSkinPrefs(): SkinUserPrefs {
  if (typeof window === 'undefined') return DEFAULT_SKIN_PREFS;
  try {
    const raw = window.localStorage.getItem(SKIN_PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SkinUserPrefs>;
      return {
        manualSkinId: normalizeSkinId(parsed.manualSkinId ?? null),
        autoHolidayEnabled: typeof parsed.autoHolidayEnabled === 'boolean' ? parsed.autoHolidayEnabled : false,
        decorationsMode: parsed.decorationsMode === 'calm' ? 'calm' : 'festive',
        dismissedHolidayKey: typeof parsed.dismissedHolidayKey === 'string' ? parsed.dismissedHolidayKey : null,
      };
    }
    // Check legacy saved ambiance key (if user intentionally moved away from default)
    const legacy = window.localStorage.getItem(AMBIANCE_STORAGE_KEY);
    const migrated = normalizeSkinId(legacy);
    if (migrated && migrated !== 'tropical_emerald' && migrated !== 'mediterranean_oasis') {
      return {
        ...DEFAULT_SKIN_PREFS,
        manualSkinId: migrated,
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SKIN_PREFS;
}

export function saveSkinPrefs(prefs: SkinUserPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SKIN_PREFS_STORAGE_KEY, JSON.stringify(prefs));
    if (prefs.manualSkinId) {
      window.localStorage.setItem(AMBIANCE_STORAGE_KEY, prefs.manualSkinId);
    } else {
      window.localStorage.removeItem(AMBIANCE_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export interface ResolvedSkinState {
  skinId: AmbianceThemeId;
  spec: AmbianceThemeSpec;
  activeHoliday: ActiveHolidayMatch | null;
  isAutoHolidayApplied: boolean;
}

export function resolveEffectiveSkin(prefs: SkinUserPrefs, now: Date = new Date()): ResolvedSkinState {
  const activeHoliday = detectActiveHolidaySkin(now);
  if (prefs.manualSkinId) {
    return {
      skinId: prefs.manualSkinId,
      spec: getAmbianceSpec(prefs.manualSkinId),
      activeHoliday,
      isAutoHolidayApplied: false,
    };
  }
  if (prefs.autoHolidayEnabled && activeHoliday) {
    return {
      skinId: activeHoliday.skinId,
      spec: getAmbianceSpec(activeHoliday.skinId),
      activeHoliday,
      isAutoHolidayApplied: true,
    };
  }
  return {
    skinId: 'mediterranean_oasis',
    spec: getAmbianceSpec('mediterranean_oasis'),
    activeHoliday,
    isAutoHolidayApplied: false,
  };
}

export function loadSavedAmbiance(): AmbianceThemeId {
  return resolveEffectiveSkin(loadSkinPrefs()).skinId;
}

export function saveAmbiance(id: AmbianceThemeId): void {
  const current = loadSkinPrefs();
  saveSkinPrefs({
    ...current,
    manualSkinId: id,
  });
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
