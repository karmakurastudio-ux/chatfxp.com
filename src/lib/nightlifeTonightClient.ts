import { GENERATED_ASSETS } from '../types/portal';

export type NightlifeTonightCategory = 'all' | 'parties' | 'dancebars' | 'cafes' | 'thailand';

export interface NightlifeTonightSpot {
  id: string;
  section: Exclude<NightlifeTonightCategory, 'all'>;
  venueName: string;
  cityHe: string;
  countryHe: string;
  addressHe?: string;
  scheduleHe: string;
  openingHoursHe: string;
  openNow: boolean;
  rating: number;
  musicVibeHe: string;
  titleHe: string;
  descriptionHe: string;
  imageUrl: string;
  baseGoing: number;
  vibeTrackUrl: string;
  vibeTrackLabel: string;
  dressHintHe: string;
  lat?: number;
  lng?: number;
  distanceKm?: number;
  mapsUrl: string;
  wazeUrl: string;
}

export interface NightlifeTonightResult {
  spots: NightlifeTonightSpot[];
  detectedCityHe: string;
  availableCities: string[];
  fromLiveApi: boolean;
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function buildMapsUrl(venueName: string, cityHe: string, lat?: number, lng?: number): string {
  if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venueName} ${cityHe}`)}`;
}

export function buildWazeUrl(venueName: string, cityHe: string, lat?: number, lng?: number): string {
  if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
    return `https://waze.com/ul?ll=${lat.toFixed(5)},${lng.toFixed(5)}&navigate=yes`;
  }
  return `https://waze.com/ul?q=${encodeURIComponent(`${venueName} ${cityHe}`)}&navigate=yes`;
}

export function formatDistanceHe(km: number): string {
  if (!Number.isFinite(km) || km < 0) return '';
  if (km < 1) {
    const meters = Math.max(50, Math.round((km * 1000) / 50) * 50);
    return `${meters} מ׳ ממך`;
  }
  return `${km.toFixed(1)} ק״מ ממך`;
}

const FALLBACK_SPOTS_RAW: Array<Omit<NightlifeTonightSpot, 'mapsUrl' | 'wazeUrl'>> = [
  // ── Parties & Clubs ──
  {
    id: 'spot-tlv-rooftop-gold',
    section: 'parties',
    venueName: 'גג אברהם · תל אביב',
    cityHe: 'תל אביב-יפו',
    countryHe: 'ישראל',
    addressHe: 'לבונטין 21, תל אביב-יפו',
    scheduleHe: 'הלילה · 22:30 עד הבוקר',
    openingHoursHe: '22:30 – 05:00',
    openNow: true,
    rating: 4.7,
    musicVibeHe: 'אפרו-האוס · מלודיק טכנו · מיינסטרים',
    titleHe: 'ליל סופ״ש על הגג: קוקטיילים וסט פתוח מתחת לכוכבים',
    descriptionHe:
      'ליין הבית של הקהילה עם שתי עמדות DJ, רחבה פתוחה לאוויר של הים ופינות ישיבה נוחות להכיר חברים חדשים.',
    imageUrl: GENERATED_ASSETS.nightlifeTlvClub,
    baseGoing: 184,
    vibeTrackUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    vibeTrackLabel: 'סט אפרו-האוס · גג תל אביב',
    dressHintHe: 'קליל וחגיגי · כניסה חופשית עד 23:30',
    lat: 32.0617,
    lng: 34.7779,
  },
  {
    id: 'spot-tlv-block-underground',
    section: 'parties',
    venueName: 'פאי גארדן · רחבת הלילה',
    cityHe: 'תל אביב-יפו',
    countryHe: 'ישראל',
    addressHe: 'אחד העם 54, תל אביב-יפו',
    scheduleHe: 'הלילה · 23:00 – 04:30',
    openingHoursHe: '23:00 – 04:30',
    openNow: true,
    rating: 4.8,
    musicVibeHe: 'האוס · דיסקו · אלקטרוני חי',
    titleHe: 'סט אלקטרוני חם בחצר פנימית עם סאונד מדויק',
    descriptionHe:
      'קהל צעיר ואנרגטי, תקליטנים אורחים מתל אביב ובר קוקטיילים מהיר שמרגיש כמו חופשה בלב העיר.',
    imageUrl: GENERATED_ASSETS.proudTelAviv,
    baseGoing: 158,
    vibeTrackUrl: 'https://www.youtube.com/watch?v=5qap5aO4i9A',
    vibeTrackLabel: 'Tel Aviv Midnight House',
    dressHintHe: 'סמארט-קז׳ואל · 21+',
    lat: 32.0652,
    lng: 34.7743,
  },
  {
    id: 'spot-b7-forum-club',
    section: 'parties',
    venueName: 'מועדון הפורום · באר שבע',
    cityHe: 'באר שבע',
    countryHe: 'ישראל',
    addressHe: 'קריית יהודית, באר שבע',
    scheduleHe: 'חמישי ושישי · 23:30 – 06:00',
    openingHoursHe: '23:30 – 06:00',
    openNow: true,
    rating: 4.6,
    musicVibeHe: 'מיינסטרים · טראנס · רחבת היפ-הופ',
    titleHe: 'הפקת חמשוש ענקית בדרום עם שלוש רחבות במקביל',
    descriptionHe:
      'הליין שמנקז אליו סטודנטים, חיילים בחמשוש וחבר׳ה מכל הארץ להפקת סאונד ותאורה מלאה.',
    imageUrl: GENERATED_ASSETS.nightlifeTlvClub,
    baseGoing: 245,
    vibeTrackUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    vibeTrackLabel: 'סט מועדון דרומי · חמשוש',
    dressHintHe: 'חגיגי · רשימות מוקדמות',
    lat: 31.2398,
    lng: 34.7695,
  },

  // ── Dancebars & Rooftops ──
  {
    id: 'spot-haifa-dancebar',
    section: 'dancebars',
    venueName: 'העיר התחתית · דאנסבר הנמל',
    cityHe: 'חיפה',
    countryHe: 'ישראל',
    addressHe: 'רחוב הנמל 32, חיפה',
    scheduleHe: 'הלילה · 21:00 – 03:30',
    openingHoursHe: '21:00 – 03:30',
    openNow: true,
    rating: 4.6,
    musicVibeHe: 'ישראלי מקפיץ · היפ-הופ · להיטי 2000',
    titleHe: 'דאנסבר הנמל: בר ארוך, ריקודים ווייב חיפאי אמיתי',
    descriptionHe:
      'המקום שבו כולם מכירים את כולם תוך עשר דקות. תפריט צ׳ייסרים מפתיע, דיג׳יי חי ומדרחוב מלא אנרגיה.',
    imageUrl: GENERATED_ASSETS.proudTelAviv,
    baseGoing: 132,
    vibeTrackUrl: 'https://www.youtube.com/watch?v=5qap5aO4i9A',
    vibeTrackLabel: 'מגה-מיקס דאנסבר חיפה',
    dressHintHe: 'אווירה משוחררת · מקומות ישיבה ורחבה',
    lat: 32.8191,
    lng: 34.9983,
  },
  {
    id: 'spot-tlv-rooftop-speakeasy',
    section: 'dancebars',
    venueName: 'ספייסהאוס רופטופ · דיזנגוף',
    cityHe: 'תל אביב-יפו',
    countryHe: 'ישראל',
    addressHe: 'דיזנגוף 117, תל אביב-יפו',
    scheduleHe: 'הלילה · 20:00 – 02:30',
    openingHoursHe: '20:00 – 02:30',
    openNow: true,
    rating: 4.7,
    musicVibeHe: 'קוקטיילים · פאנק · נו-דיסקו',
    titleHe: 'דרינקים על המרפסת ודאנסבר קליל שנפתח לאט לתוך הלילה',
    descriptionHe:
      'מתחיל בישיבה נעימה עם קוקטיילים מיוחדים והופך לרחבת ריקודים אינטימית סביב חצות.',
    imageUrl: GENERATED_ASSETS.nightlifeBangkokRooftop,
    baseGoing: 119,
    vibeTrackUrl: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
    vibeTrackLabel: 'Dizengoff Rooftop Grooves',
    dressHintHe: 'קז׳ואל מוקפד · כניסה חופשית',
    lat: 32.0804,
    lng: 34.7736,
  },
  {
    id: 'spot-jlm-mahane-yehuda-bar',
    section: 'dancebars',
    venueName: 'בר השוק · מחנה יהודה',
    cityHe: 'ירושלים',
    countryHe: 'ישראל',
    addressHe: 'עץ חיים 41, ירושלים',
    scheduleHe: 'הלילה · 20:30 – 03:00',
    openingHoursHe: '20:30 – 03:00',
    openNow: true,
    rating: 4.8,
    musicVibeHe: 'ישראלי שמח · ים-תיכוני · רמיקסים',
    titleHe: 'לילה בסמטאות השוק: בירה קרה, מוזיקה חיה ושמחה ירושלמית',
    descriptionHe:
      'כשהבאסטות נסגרות השוק מתעורר לחיים — בר פתוח, חבר׳ה מעולים וריקודים ממש על אבני הסמטה.',
    imageUrl: GENERATED_ASSETS.nightlifeTlvClub,
    baseGoing: 141,
    vibeTrackUrl: 'https://www.youtube.com/watch?v=5qap5aO4i9A',
    vibeTrackLabel: 'שוק מחנה יהודה · לילה חי',
    dressHintHe: 'משוחרר וחם · בלי הזמנה מראש',
    lat: 31.7851,
    lng: 35.2122,
  },

  // ── Bars & Cafes ──
  {
    id: 'spot-jlm-cafe-wine',
    section: 'cafes',
    venueName: 'חצר היין והקפה · נחלאות',
    cityHe: 'ירושלים',
    countryHe: 'ישראל',
    addressHe: 'בצלאל 14, ירושלים',
    scheduleHe: 'כל ערב · 19:30 – 01:30',
    openingHoursHe: '19:30 – 01:30',
    openNow: true,
    rating: 4.8,
    musicVibeHe: 'אינדי עברי · ג׳אז רך · הופעות אקוסטיות',
    titleHe: 'ערב יין, אספרסו והופעה אקוסטית חיה בחצר האבן',
    descriptionHe:
      'חצר מוארת בגרילנדות, יין ישראלי מעולה ושיחות עמוקות עד השעות הקטנות.',
    imageUrl: GENERATED_ASSETS.marketApt,
    baseGoing: 96,
    vibeTrackUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO',
    vibeTrackLabel: 'אקוסטי רגוע · נחלאות ירושלים',
    dressHintHe: 'סוודר קל לערב · מושלם לדייט או חברים',
    lat: 31.7819,
    lng: 35.2116,
  },
  {
    id: 'spot-tlv-florentin-winebar',
    section: 'cafes',
    venueName: 'בר יין וקפה פלורנטין',
    cityHe: 'תל אביב-יפו',
    countryHe: 'ישראל',
    addressHe: 'ויטל 9, תל אביב-יפו',
    scheduleHe: 'הלילה · 18:00 – 02:00',
    openingHoursHe: '18:00 – 02:00',
    openNow: true,
    rating: 4.6,
    musicVibeHe: 'לו-פיי · ג׳אז מודרני · תקליטי ויניל',
    titleHe: 'שולחנות על המדרכה, יין טבעי ואווירה שכונתית פתוחה',
    descriptionHe:
      'נקודת פתיחה מושלמת לערב בתל אביב — קפה מאוחר, טאפאס קליל ומוזיקה מתקליטים בווליום שאפשר לדבר בו.',
    imageUrl: GENERATED_ASSETS.marketApt,
    baseGoing: 88,
    vibeTrackUrl: 'https://www.youtube.com/watch?v=rUxyKA_-grg',
    vibeTrackLabel: 'Florentin Vinyl Chill',
    dressHintHe: 'קז׳ואל שכונתי · ידידותי לכלבים',
    lat: 32.0566,
    lng: 34.7704,
  },
  {
    id: 'spot-eilat-beach-lounge',
    section: 'cafes',
    venueName: 'לאונג׳ השונית · קו המים',
    cityHe: 'אילת',
    countryHe: 'ישראל',
    addressHe: 'חוף הדקל, אילת',
    scheduleHe: 'כל יום · 17:30 – 02:00',
    openingHoursHe: '17:30 – 02:00',
    openNow: true,
    rating: 4.7,
    musicVibeHe: 'צ׳יל-אאוט · קפה קר · רגאיי ודיפ האוס',
    titleHe: 'קפה של שקיעה שהופך ללאונג׳ חוף אינטימי מול הרי אדום',
    descriptionHe:
      'פופים על החול, שייקים טריים, קוקטיילים קרים ומוזיקה שמתעוררת לאט ברגע שהשמש נעלמת מעל המפרץ.',
    imageUrl: GENERATED_ASSETS.partnersThailandBeach,
    baseGoing: 118,
    vibeTrackUrl: 'https://www.youtube.com/watch?v=rUxyKA_-grg',
    vibeTrackLabel: 'שקיעה במפרץ אילת',
    dressHintHe: 'כפכפים וחיוך · כניסה חופשית',
    lat: 29.5382,
    lng: 34.9469,
  },

  // ── Thailand & Abroad ──
  {
    id: 'spot-bangkok-rooftop',
    section: 'thailand',
    venueName: 'Skyline Rooftop · סוקומוויט',
    cityHe: 'בנגקוק',
    countryHe: 'תאילנד',
    addressHe: 'Sukhumvit Soi 11, Bangkok',
    scheduleHe: 'הלילה · 21:00 שעון בנגקוק',
    openingHoursHe: '19:00 – 02:30',
    openNow: true,
    rating: 4.8,
    musicVibeHe: 'האוס טרופי · קוקטיילים בקומה 42',
    titleHe: 'מפגש ישראלים ומטיילים על הגג של בנגקוק עם נוף 360°',
    descriptionHe:
      'אם נחתתם בבנגקוק או שאתם בדרך לאיים — זה המקום להתחיל בו את הערב עם נוף פנורמי וחבר׳ה מעולים.',
    imageUrl: GENERATED_ASSETS.nightlifeBangkokRooftop,
    baseGoing: 147,
    vibeTrackUrl: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
    vibeTrackLabel: 'Tropical Rooftop · בנגקוק',
    dressHintHe: 'קז׳ואל אלגנטי · נוף עירוני פתוח',
    lat: 13.7445,
    lng: 100.5559,
  },
  {
    id: 'spot-kohphangan-fullmoon',
    section: 'thailand',
    venueName: 'חוף האד-רין · מסיבת ירח וג׳ונגל',
    cityHe: 'קופנגן',
    countryHe: 'תאילנד',
    addressHe: 'Haad Rin Beach, Ko Pha-ngan',
    scheduleHe: 'הלילה · 22:00 עד הזריחה',
    openingHoursHe: '22:00 – 07:00',
    openNow: true,
    rating: 4.9,
    musicVibeHe: 'טראנס מלודי · האוס חופים · אש על החול',
    titleHe: 'לילה טרופי על החול: מופעי אש ומוזיקה עד הזריחה',
    descriptionHe:
      'רגליים יחפות בחול החם, קהל מכל העולם וחיבור ישראלי חם על קו המים.',
    imageUrl: GENERATED_ASSETS.nightlifeThailandFullmoon,
    baseGoing: 229,
    vibeTrackUrl: 'https://www.youtube.com/watch?v=DWcJFNfaw9c',
    vibeTrackLabel: 'לילה בקופנגן · Beach Sessions',
    dressHintHe: 'בגדי חוף זוהרים · יחפים על החול',
    lat: 9.6766,
    lng: 100.0686,
  },
  {
    id: 'spot-phuket-beachclub',
    section: 'thailand',
    venueName: 'קפה דל מאר · חוף קמאלה',
    cityHe: 'פוקט',
    countryHe: 'תאילנד',
    addressHe: 'Kamala Beach, Phuket',
    scheduleHe: 'הלילה · 18:30 – 02:00',
    openingHoursHe: '18:30 – 02:00',
    openNow: true,
    rating: 4.7,
    musicVibeHe: 'אורגניק האוס · שקיעה · בריכת אינפיניטי',
    titleHe: 'שקיעה בקמאלה עם DJ בינלאומי ובריכה מוארת על קו החוף',
    descriptionHe:
      'ביץ׳ קלאב מרשים במיוחד שמתחיל בשקיעה ונמשך למסיבת לילה קיצית מתחת לעצי הדקל.',
    imageUrl: GENERATED_ASSETS.partnersThailandBeach,
    baseGoing: 164,
    vibeTrackUrl: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
    vibeTrackLabel: 'Phuket Sunset Sessions',
    dressHintHe: 'ריזורט שיק · מומלץ להגיע לפני השקיעה',
    lat: 7.9597,
    lng: 98.2825,
  },
];

export const FALLBACK_TONIGHT_SPOTS: NightlifeTonightSpot[] = FALLBACK_SPOTS_RAW.map((s) => ({
  ...s,
  mapsUrl: buildMapsUrl(s.venueName, s.cityHe, s.lat, s.lng),
  wazeUrl: buildWazeUrl(s.venueName, s.cityHe, s.lat, s.lng),
}));

const DEFAULT_FALLBACK_IMAGES: Record<Exclude<NightlifeTonightCategory, 'all'>, string> = {
  parties: GENERATED_ASSETS.nightlifeTlvClub,
  dancebars: GENERATED_ASSETS.proudTelAviv,
  cafes: GENERATED_ASSETS.marketApt,
  thailand: GENERATED_ASSETS.nightlifeBangkokRooftop,
};

function normalizeSection(raw: unknown, fallback: NightlifeTonightCategory): Exclude<NightlifeTonightCategory, 'all'> {
  const s = String(raw || '').toLowerCase();
  if (s.includes('thailand') || s.includes('abroad') || s.includes('תאילנד')) return 'thailand';
  if (s.includes('cafe') || s.includes('coffee') || s.includes('bar') || s.includes('קפה')) return 'cafes';
  if (s.includes('dance') || s.includes('rooftop') || s.includes('דאנס') || s.includes('גג')) return 'dancebars';
  if (s.includes('part') || s.includes('club') || s.includes('מסיב') || s.includes('מועדון')) return 'parties';
  return fallback === 'all' ? 'parties' : fallback;
}

function normalizeRemoteSpot(
  item: Record<string, unknown>,
  idx: number,
  requestedCategory: NightlifeTonightCategory,
  fallbackCityHe: string,
): NightlifeTonightSpot | null {
  const venueName = String(item.venueName || item.name || item.title || '').trim();
  if (!venueName) return null;

  const section = normalizeSection(item.section || item.category || item.type, requestedCategory);
  const cityHe = String(item.cityHe || item.city || fallbackCityHe || 'תל אביב-יפו').trim();
  const countryHe = String(item.countryHe || item.country || (section === 'thailand' ? 'תאילנד' : 'ישראל')).trim();
  const lat = typeof item.lat === 'number' ? item.lat : typeof item.latitude === 'number' ? item.latitude : undefined;
  const lng = typeof item.lng === 'number' ? item.lng : typeof item.longitude === 'number' ? item.longitude : undefined;
  const rawRating = Number(item.rating);
  const rating = Number.isFinite(rawRating) && rawRating > 0 && rawRating <= 5 ? Math.round(rawRating * 10) / 10 : 4.6;
  const openNow =
    typeof item.openNow === 'boolean'
      ? item.openNow
      : typeof item.isOpen === 'boolean'
        ? item.isOpen
        : true;
  const openingHoursHe = String(item.openingHoursHe || item.openingHours || item.hours || '21:00 – 03:30').trim();
  const scheduleHe = String(item.scheduleHe || item.schedule || `הלילה · ${openingHoursHe}`).trim();
  const rawDistance = Number(item.distanceKm);
  const distanceKm = Number.isFinite(rawDistance) && rawDistance >= 0 ? Math.round(rawDistance * 10) / 10 : undefined;

  return {
    id: String(item.id || `live-spot-${section}-${idx}`),
    section,
    venueName,
    cityHe,
    countryHe,
    addressHe: typeof item.addressHe === 'string' ? item.addressHe : typeof item.address === 'string' ? item.address : undefined,
    scheduleHe,
    openingHoursHe,
    openNow,
    rating,
    musicVibeHe: String(item.musicVibeHe || item.vibe || item.music || 'מוזיקה חיה · וייב לילה').trim(),
    titleHe: String(item.titleHe || item.headline || item.tagline || `${venueName} · הלילה ב${cityHe}`).trim(),
    descriptionHe: String(
      item.descriptionHe || item.description || item.summary || `מקום מומלץ לערב ב${cityHe} עם אווירה מעולה.`,
    ).trim(),
    imageUrl:
      typeof item.imageUrl === 'string' && item.imageUrl.trim()
        ? item.imageUrl.trim()
        : typeof item.photoUrl === 'string' && item.photoUrl.trim()
          ? item.photoUrl.trim()
          : DEFAULT_FALLBACK_IMAGES[section],
    baseGoing: Number.isFinite(Number(item.baseGoing || item.goingCount))
      ? Math.max(12, Math.round(Number(item.baseGoing || item.goingCount)))
      : 68 + ((idx * 23) % 120),
    vibeTrackUrl:
      typeof item.vibeTrackUrl === 'string' && item.vibeTrackUrl.trim()
        ? item.vibeTrackUrl.trim()
        : 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    vibeTrackLabel: String(item.vibeTrackLabel || `סט לילה · ${venueName}`),
    dressHintHe: String(item.dressHintHe || item.dressCode || 'קז׳ואל ערב · כניסה חופשית'),
    lat,
    lng,
    distanceKm,
    mapsUrl:
      typeof item.mapsUrl === 'string' && item.mapsUrl.trim()
        ? item.mapsUrl.trim()
        : buildMapsUrl(venueName, cityHe, lat, lng),
    wazeUrl:
      typeof item.wazeUrl === 'string' && item.wazeUrl.trim()
        ? item.wazeUrl.trim()
        : buildWazeUrl(venueName, cityHe, lat, lng),
  };
}

function attachDistancesAndSort(
  spots: NightlifeTonightSpot[],
  lat?: number,
  lng?: number,
): NightlifeTonightSpot[] {
  if (typeof lat !== 'number' || typeof lng !== 'number') return spots;
  const enriched = spots.map((spot) => {
    if (typeof spot.distanceKm === 'number') return spot;
    if (typeof spot.lat === 'number' && typeof spot.lng === 'number') {
      return { ...spot, distanceKm: haversineDistanceKm(lat, lng, spot.lat, spot.lng) };
    }
    return spot;
  });
  return enriched.sort((a, b) => {
    const da = typeof a.distanceKm === 'number' ? a.distanceKm : 99999;
    const db = typeof b.distanceKm === 'number' ? b.distanceKm : 99999;
    return da - db;
  });
}

function buildFallbackResult(
  category: NightlifeTonightCategory,
  city: string,
  lat?: number,
  lng?: number,
  detectedCityHe = 'תל אביב-יפו',
): NightlifeTonightResult {
  let pool =
    category === 'all'
      ? [...FALLBACK_TONIGHT_SPOTS]
      : FALLBACK_TONIGHT_SPOTS.filter((s) => s.section === category);

  if (city && city !== 'הכל') {
    const cityMatches = pool.filter((s) => s.cityHe === city || s.cityHe.includes(city));
    if (cityMatches.length > 0) {
      pool = cityMatches;
    }
  }

  const sorted = attachDistancesAndSort(pool, lat, lng);
  const availableCities = Array.from(
    new Set(['הכל', detectedCityHe, ...FALLBACK_TONIGHT_SPOTS.map((s) => s.cityHe)]),
  );

  return {
    spots: sorted,
    detectedCityHe,
    availableCities,
    fromLiveApi: false,
  };
}

export async function fetchNightlifeTonight(params: {
  category: NightlifeTonightCategory;
  city?: string;
  lat?: number;
  lng?: number;
  signal?: AbortSignal;
}): Promise<NightlifeTonightResult> {
  const { category, city = 'הכל', lat, lng, signal } = params;
  const query = new URLSearchParams();
  query.set('category', category);
  if (city && city !== 'הכל') {
    query.set('city', city);
  }
  if (typeof lat === 'number' && typeof lng === 'number') {
    query.set('lat', lat.toFixed(5));
    query.set('lng', lng.toFixed(5));
  }

  try {
    const res = await fetch(`/api/nightlife/tonight?${query.toString()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
    if (!res.ok) {
      return buildFallbackResult(category, city, lat, lng);
    }

    const payload = (await res.json()) as Record<string, unknown>;
    const detectedCityHe = String(
      payload.detectedCity ||
        payload.cityHe ||
        payload.city ||
        (payload.location && typeof payload.location === 'object'
          ? (payload.location as Record<string, unknown>).city
          : '') ||
        'תל אביב-יפו',
    ).trim();

    const rawList = Array.isArray(payload.venues)
      ? payload.venues
      : Array.isArray(payload.spots)
        ? payload.spots
        : Array.isArray(payload.items)
          ? payload.items
          : Array.isArray(payload.events)
            ? payload.events
            : [];

    const normalized = rawList
      .map((entry, idx) =>
        entry && typeof entry === 'object'
          ? normalizeRemoteSpot(entry as Record<string, unknown>, idx, category, detectedCityHe)
          : null,
      )
      .filter((x): x is NightlifeTonightSpot => x !== null);

    if (normalized.length === 0) {
      return buildFallbackResult(category, city, lat, lng, detectedCityHe);
    }

    const sorted = attachDistancesAndSort(normalized, lat, lng);
    const availableCities = Array.from(
      new Set([
        'הכל',
        detectedCityHe,
        ...sorted.map((s) => s.cityHe),
        ...FALLBACK_TONIGHT_SPOTS.map((s) => s.cityHe),
      ]),
    );

    return {
      spots: sorted,
      detectedCityHe,
      availableCities,
      fromLiveApi: true,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return buildFallbackResult(category, city, lat, lng);
  }
}
