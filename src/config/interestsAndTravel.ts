import type { SubsiteId } from '../types/portal';

export type UnifiedFeedSortMode = 'best' | 'hot' | 'trending' | 'new' | 'top' | 'rising' | 'friends';

export interface UnifiedSortSpec {
  id: UnifiedFeedSortMode;
  labelHe: string;
  shortHe: string;
  descHe: string;
}

export const UNIFIED_SORT_MODES: readonly UnifiedSortSpec[] = [
  { id: 'best', labelHe: 'הכי טוב (מומלץ)', shortHe: 'מומלץ', descHe: 'איזון חכם בין חברים, איכות ועדכניות' },
  { id: 'new', labelHe: 'חדש / טרי', shortHe: 'טרי', descHe: 'הפרסומים האחרונים בסדר כרונולוגי' },
  { id: 'top', labelHe: 'הכי מובילים', shortHe: 'מובילים', descHe: 'הציון והתמיכה הגבוהים ביותר' },
  { id: 'friends', labelHe: 'חברים בלבד', shortHe: 'חברים בלבד', descHe: 'פוסטים של חברים מחוברים ואמיתיים בלבד' },
  { id: 'hot', labelHe: 'חם עכשיו', shortHe: 'חם', descHe: 'הדיונים הכי פעילים ברגע זה' },
  { id: 'trending', labelHe: 'טרנדינג', shortHe: 'טרנדינג', descHe: 'נושאים שמתפוצצים בקצב מהיר' },
  { id: 'rising', labelHe: 'עולה במהירות', shortHe: 'עולה', descHe: 'פוסטים טריים שתופסים תאוצה עכשיו' },
] as const;

export interface PortalInterestSpec {
  id: string;
  labelHe: string;
  enLabel: string;
  targetSubsite: SubsiteId;
  keywords: readonly string[];
  accentHex: string;
  isPolitical?: boolean;
}

/**
 * Complete 25-interest taxonomy extracted from the user's 9GAG & Reddit screenshots,
 * localized cleanly into Hebrew RTL with instant hub mapping and keyword filtering.
 */
export const PORTAL_INTERESTS: readonly PortalInterestSpec[] = [
  { id: 'latest_news', labelHe: 'חדשות אחרונות', enLabel: 'Latest News', targetSubsite: 'news', keywords: ['חדשות', 'מבזק', 'אקטואליה', 'עדכון'], accentHex: '#0f5e43' },
  { id: 'humor', labelHe: 'הומור', enLabel: 'Humor', targetSubsite: 'meme', keywords: ['הומור', 'צחוק', 'סטנדאפ', 'בדיחה'], accentHex: '#c79236' },
  { id: 'memes', labelHe: 'מימים', enLabel: 'Memes', targetSubsite: 'meme', keywords: ['מים', 'מימים', 'meme', 'ויראלי'], accentHex: '#6366f1' },
  { id: 'old_meme', labelHe: 'מימים קלאסיים', enLabel: 'Old Meme', targetSubsite: 'meme', keywords: ['קלאסי', 'נוסטלגיה', 'פעם'], accentHex: '#334155' },
  { id: 'gaming', labelHe: 'גיימינג', enLabel: 'Gaming', targetSubsite: 'sector51', keywords: ['גיימינג', 'משחק', 'gta', 'valorant', 'steam', 'קונסולה', 'gpu'], accentHex: '#eab308' },
  { id: 'science_tech', labelHe: 'מדע וטכנולוגיה', enLabel: 'Science & Tech', targetSubsite: 'sector51', keywords: ['טכנולוגיה', 'מדע', 'ai', 'חלל', 'שיגור', 'nvidia', 'מעבד'], accentHex: '#ec4899' },
  { id: 'motor_vehicles', labelHe: 'רכב ואופנועים (EV)', enLabel: 'Motor Vehicles', targetSubsite: 'sector51', keywords: ['רכב', 'חשמלי', 'ev', 'אופנוע', 'tesla', 'byd', 'נהיגה'], accentHex: '#0284c7' },
  { id: 'relationship_dating', labelHe: 'זוגיות והיכרויות', enLabel: 'Relationship & Dating', targetSubsite: 'dating', keywords: ['זוגיות', 'דייט', 'היכרויות', 'אהבה', 'קשר'], accentHex: '#e11d48' },
  { id: 'music', labelHe: 'מוזיקה', enLabel: 'Music', targetSubsite: 'nightlife', keywords: ['מוזיקה', 'שיר', 'הופעה', 'סט', 'dj', 'ספוטיפיי'], accentHex: '#10b981' },
  { id: 'anime_manga', labelHe: 'אנימה ומנגה', enLabel: 'Anime & Manga', targetSubsite: 'forum', keywords: ['אנימה', 'מנגה', 'יפן', 'anime'], accentHex: '#f97316' },
  { id: 'cosplay', labelHe: 'קוספליי', enLabel: 'Cosplay', targetSubsite: 'stage', keywords: ['קוספליי', 'תחפושת', 'איור', 'עיצוב'], accentHex: '#8b5cf6' },
  { id: 'politics', labelHe: 'פוליטיקה', enLabel: 'Politics', targetSubsite: 'news', keywords: ['פוליטיקה', 'ממשלה', 'בחירות', 'כנסת', 'מדיני'], accentHex: '#2563eb', isPolitical: true },
  { id: 'wtf', labelHe: 'הזוי / WTF', enLabel: 'WTF', targetSubsite: 'meme', keywords: ['הזוי', 'מטורף', 'wtf', 'לא ייאמן'], accentHex: '#84cc16' },
  { id: 'animals_pets', labelHe: 'חיות וחיות מחמד', enLabel: 'Animals & Pets', targetSubsite: 'forum', keywords: ['חיות', 'כלב', 'חיה', 'אימוץ'], accentHex: '#ea580c' },
  { id: 'cat', labelHe: 'חתולים', enLabel: 'Cat', targetSubsite: 'meme', keywords: ['חתול', 'חתולים', 'מיאו'], accentHex: '#f59e0b' },
  { id: 'comic', labelHe: 'קומיקס', enLabel: 'Comic', targetSubsite: 'stage', keywords: ['קומיקס', 'איור', 'סטריפ'], accentHex: '#ca8a04' },
  { id: 'wholesome', labelHe: 'מחמם לב', enLabel: 'Wholesome', targetSubsite: 'ask', keywords: ['מחמם', 'תודה', 'עזרה', 'טוב לב'], accentHex: '#fb7185' },
  { id: 'sports', labelHe: 'ספורט', enLabel: 'Sports', targetSubsite: 'forum', keywords: ['ספורט', 'כדורגל', 'כדורסל', 'ריצה', 'חדר כושר'], accentHex: '#16a34a' },
  { id: 'movies_tv', labelHe: 'סרטים וטלוויזיה', enLabel: 'Movies & TV', targetSubsite: 'forum', keywords: ['סרט', 'סדרה', 'נטפליקס', 'קולנוע', 'טלוויזיה'], accentHex: '#64748b' },
  { id: 'food_drinks', labelHe: 'אוכל ושתייה', enLabel: 'Food & Drinks', targetSubsite: 'forum', keywords: ['אוכל', 'מסעדה', 'קפה', 'מתכון', 'פאד תאי', 'ברים'], accentHex: '#d97706' },
  { id: 'lifestyle', labelHe: 'לייפסטייל', enLabel: 'Lifestyle', targetSubsite: 'tips', keywords: ['לייפסטייל', 'טיפים', 'בריאות', 'שינה', 'עיצוב'], accentHex: '#475569' },
  { id: 'superhero', labelHe: 'גיבורי-על', enLabel: 'Superhero', targetSubsite: 'forum', keywords: ['מארוול', 'dc', 'גיבור', 'באטמן', 'ספיידרמן'], accentHex: '#dc2626' },
  { id: 'crypto', labelHe: 'קריפטו ופיננסים', enLabel: 'Crypto', targetSubsite: 'news', keywords: ['קריפטו', 'ביטקוין', 'מניות', 'השקעות', 'בורסה', 'nvda'], accentHex: '#0891b2' },
  { id: 'random', labelHe: 'רנדומלי', enLabel: 'Random', targetSubsite: 'forum', keywords: ['כללי', 'רנדומלי', 'דיון'], accentHex: '#db2777' },
  { id: 'woah', labelHe: 'וואו / מטורף', enLabel: 'Woah', targetSubsite: 'meme', keywords: ['וואו', 'מדהים', 'מטורף', 'שיא'], accentHex: '#f59e0b' },
] as const;

export const TRENDING_QUICK_TAGS: readonly string[] = [
  'טיסות לתאילנד',
  'NVDA ו-AI',
  'GTA 6',
  'רכב חשמלי EV',
  'הופעות הקיץ',
  'חדשות אחרונות',
  'פוליטיקה',
  'נוודות דיגיטלית',
] as const;

export type GlobalTravelZoneId = 'israel' | 'thailand' | 'europe' | 'japan' | 'usa' | 'latam';

export interface GlobalTravelZone {
  id: GlobalTravelZoneId;
  labelHe: string;
  shortHe: string;
  citiesHe: string;
  timeZone: string;
  lat: number;
  lng: number;
  vibeHe: string;
  featuredGroupsHe: readonly string[];
  recommendedSubsite: SubsiteId;
  chatRoomId: string;
}

/**
 * Global Travel Passport: Israel-in-Hebrew home base with seamless 1-tap global exploration
 * so every Israeli user can "travel globally" across groups, clocks, weather & live rooms.
 */
export const GLOBAL_TRAVEL_ZONES: readonly GlobalTravelZone[] = [
  {
    id: 'israel',
    labelHe: 'ישראל · הבית',
    shortHe: 'ישראל',
    citiesHe: 'תל אביב · ירושלים · חיפה · אילת',
    timeZone: 'Asia/Jerusalem',
    lat: 32.0853,
    lng: 34.7818,
    vibeHe: 'הבית המרכזי של הקהילה הישראלית — דיונים, חדשות, לוחות, בוגרים וחיי לילה',
    featuredGroupsHe: ['חיי לילה ת״א', 'הייטק וחומרה ישראל', 'מפגשי בוגרים וחבר׳ה', 'לוחות ודירות'],
    recommendedSubsite: 'forum',
    chatRoomId: 'topic-general',
  },
  {
    id: 'thailand',
    labelHe: 'תאילנד והמזרח',
    shortHe: 'תאילנד',
    citiesHe: 'בנגקוק · קוסמוי · קופנגן · פוקט · צ׳אנג מאי',
    timeZone: 'Asia/Bangkok',
    lat: 13.7563,
    lng: 100.5018,
    vibeHe: 'ישראלים באיים ובבנגקוק — מסיבות פול-מון, נוודים דיגיטליים, ויזות ושותפים',
    featuredGroupsHe: ['ישראלים בבנגקוק', 'קופנגן וקוסמוי חי', 'נוודים דיגיטליים צ׳אנג מאי', 'רדאר טיסות BKK'],
    recommendedSubsite: 'nightlife',
    chatRoomId: 'topic-partners',
  },
  {
    id: 'europe',
    labelHe: 'אירופה',
    shortHe: 'אירופה',
    citiesHe: 'ברלין · אתונה · לונדון · פראג · אמסטרדם',
    timeZone: 'Europe/Berlin',
    lat: 52.52,
    lng: 13.405,
    vibeHe: 'סופ״שים באירופה, הופעות ענק, רילוקיישן, סטודנטים ישראלים וקהילות מקומיות',
    featuredGroupsHe: ['ישראלים בברלין ולונדון', 'הופעות ופסטיבלים באירופה', 'סטודנטים בחו״ל', 'טיסות זולות'],
    recommendedSubsite: 'partners',
    chatRoomId: 'topic-partners',
  },
  {
    id: 'japan',
    labelHe: 'יפן ואסיה',
    shortHe: 'יפן ואסיה',
    citiesHe: 'טוקיו · קיוטו · סיאול · וייטנאם',
    timeZone: 'Asia/Tokyo',
    lat: 35.6762,
    lng: 139.6503,
    vibeHe: 'גאדג׳טים, אנימה, מסלולי רכבות, קולינריה בטוקיו וטיולים במזרח הרחוק',
    featuredGroupsHe: ['מטיילים ביפן', 'אנימה וגיימינג טוקיו', 'וייטנאם ופיליפינים', 'אוכל רחוב אסיה'],
    recommendedSubsite: 'forum',
    chatRoomId: 'topic-general',
  },
  {
    id: 'usa',
    labelHe: 'ארה״ב וקנדה',
    shortHe: 'ארה״ב',
    citiesHe: 'ניו יורק · מיאמי · לוס אנג׳לס · סן פרנסיסקו',
    timeZone: 'America/New_York',
    lat: 40.7128,
    lng: -74.006,
    vibeHe: 'הייטק וסטארטאפים, רואד-טריפים, NBA, שיגורי חלל מקייפ קנוורל וישראלים בארה״ב',
    featuredGroupsHe: ['ישראלים בניו יורק ומיאמי', 'טק ו-AI סיליקון ואלי', 'שיגורי SpaceX', 'עבודה ורילוקיישן'],
    recommendedSubsite: 'sector51',
    chatRoomId: 'topic-sector51',
  },
  {
    id: 'latam',
    labelHe: 'דרום אמריקה',
    shortHe: 'דרום אמריקה',
    citiesHe: 'בואנוס איירס · ריו · קוסטה ריקה · מקסיקו',
    timeZone: 'America/Argentina/Buenos_Aires',
    lat: -34.6037,
    lng: -58.3816,
    vibeHe: 'הטיול הגדול אחרי צבא, גלישה בקוסטה ריקה, טרקים בפטגוניה ושותפים למסלול',
    featuredGroupsHe: ['הטיול הגדול דרום אמריקה', 'גלישה מרכז אמריקה', 'שותפים לטרקים', 'מוזיקה וקרנבל'],
    recommendedSubsite: 'partners',
    chatRoomId: 'topic-partners',
  },
] as const;

const PINNED_INTERESTS_KEY = 'chatfxp-pinned-interests-v1';
const RECENT_INTERESTS_KEY = 'chatfxp-recent-interests-v1';
const BLOCKED_TAGS_KEY = 'chatfxp-blocked-tags-v1';
const TRAVEL_ZONE_KEY = 'chatfxp-global-travel-zone-v1';

export function getGlobalTravelZone(id: GlobalTravelZoneId): GlobalTravelZone {
  return GLOBAL_TRAVEL_ZONES.find((z) => z.id === id) || GLOBAL_TRAVEL_ZONES[0];
}

export function loadSavedTravelZone(): GlobalTravelZoneId {
  if (typeof window === 'undefined') return 'israel';
  try {
    const raw = window.localStorage.getItem(TRAVEL_ZONE_KEY) as GlobalTravelZoneId | null;
    if (raw && GLOBAL_TRAVEL_ZONES.some((z) => z.id === raw)) return raw;
  } catch {
    // ignore
  }
  return 'israel';
}

export function saveTravelZone(id: GlobalTravelZoneId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TRAVEL_ZONE_KEY, id);
  } catch {
    // ignore
  }
}

export function loadPinnedInterests(): string[] {
  if (typeof window === 'undefined') return ['latest_news', 'gaming', 'science_tech', 'music'];
  try {
    const raw = window.localStorage.getItem(PINNED_INTERESTS_KEY);
    if (!raw) return ['latest_news', 'gaming', 'science_tech', 'music'];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string');
  } catch {
    // ignore
  }
  return ['latest_news', 'gaming', 'science_tech', 'music'];
}

export function savePinnedInterests(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PINNED_INTERESTS_KEY, JSON.stringify(ids.slice(0, 12)));
  } catch {
    // ignore
  }
}

export function loadRecentInterests(): string[] {
  if (typeof window === 'undefined') return ['latest_news', 'gaming'];
  try {
    const raw = window.localStorage.getItem(RECENT_INTERESTS_KEY);
    if (!raw) return ['latest_news', 'gaming'];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string');
  } catch {
    // ignore
  }
  return ['latest_news', 'gaming'];
}

export function saveRecentInterests(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RECENT_INTERESTS_KEY, JSON.stringify(ids.slice(0, 5)));
  } catch {
    // ignore
  }
}

export function loadBlockedTags(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BLOCKED_TAGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string');
  } catch {
    // ignore
  }
  return [];
}

export function saveBlockedTags(tags: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BLOCKED_TAGS_KEY, JSON.stringify(tags.slice(0, 20)));
  } catch {
    // ignore
  }
}
