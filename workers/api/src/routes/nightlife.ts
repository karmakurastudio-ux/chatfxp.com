import { jsonResponse } from '../lib/http';
import { sanitizeText, sanitizeUrl } from '../../../shared/textNormalize';

export type NightlifeCategory = 'tonight' | 'clubs' | 'rooftops' | 'bars_cafes' | 'abroad';

interface CityPreset {
  slug: string;
  cityHe: string;
  country: string;
  lat: number;
  lng: number;
  aliases: string[];
}

export type NightlifeSection = 'parties' | 'dancebars' | 'cafes' | 'thailand';

interface ResolvedLocation {
  citySlug: string;
  city: string;
  cityHe: string;
  country: string;
  lat: number;
  lng: number;
  source: 'gps' | 'city_override' | 'cloudflare_ip' | 'default_tel_aviv';
}

export interface NightlifeVenue {
  id: string;
  name: string;
  category: NightlifeCategory;
  section: NightlifeSection;
  typeLabelHe: string;
  address: string;
  cityHe: string;
  lat: number;
  lng: number;
  rating: number | null;
  ratingCount: number | null;
  statusHe: string;
  scheduleHe: string;
  openingHoursHe: string;
  isOpenNow: boolean;
  openNow: boolean;
  distanceKm: number | null;
  vibeTags: string[];
  musicVibeHe: string;
  mapsUrl: string;
  source: 'google_places' | 'osm_overpass' | 'curated';
}

interface NightlifeSnapshot {
  category: NightlifeCategory;
  categoryLabelHe: string;
  detectedCity: string;
  cityHe: string;
  updatedAt: string;
  dataSource: 'google_places' | 'osm_overpass' | 'curated';
  location: ResolvedLocation;
  venues: NightlifeVenue[];
}

const KV_TTL_SEC = 21_600; // 6 hours
const EDGE_CACHE_CONTROL = 'public, max-age=300, stale-while-revalidate=1800';

const CATEGORY_META: Record<
  NightlifeCategory,
  { labelHe: string; googleTypes: string[]; osmRegex: string; defaultStartHe: string; defaultVibes: string[] }
> = {
  tonight: {
    labelHe: 'הלילה והסופ״ש',
    googleTypes: ['night_club', 'bar', 'event_venue'],
    osmRegex: 'nightclub|bar|pub',
    defaultStartHe: 'מתחיל ב-22:00',
    defaultVibes: ['חמשוש חם', 'סט חי', 'אווירת סופ״ש'],
  },
  clubs: {
    labelHe: 'מסיבות ומועדונים',
    googleTypes: ['night_club'],
    osmRegex: 'nightclub',
    defaultStartHe: 'פתיחת דלתות 23:00',
    defaultVibes: ['רחבה מלאה', 'DJ לייב', 'אפרו-האוס וטכנו'],
  },
  rooftops: {
    labelHe: 'דאנסבארים וגגות',
    googleTypes: ['bar', 'night_club'],
    osmRegex: 'bar|nightclub',
    defaultStartHe: 'נפתח ב-21:00',
    defaultVibes: ['גג פתוח', 'קוקטיילים', 'שקיעה ומוזיקה'],
  },
  bars_cafes: {
    labelHe: 'ברים ובתי קפה',
    googleTypes: ['bar', 'cafe', 'wine_bar'],
    osmRegex: 'bar|pub|cafe',
    defaultStartHe: 'פתוח הערב',
    defaultVibes: ['שיחה טובה', 'יין וקפה', 'ישיבה קלילה'],
  },
  abroad: {
    labelHe: 'תאילנד וחו״ל',
    googleTypes: ['night_club', 'bar'],
    osmRegex: 'nightclub|bar',
    defaultStartHe: 'מתחיל ב-22:00',
    defaultVibes: ['ישראלים בחו״ל', 'טיול גדול', 'רופטופים וחופים'],
  },
};

const CITY_PRESETS: readonly CityPreset[] = [
  { slug: 'tel-aviv', cityHe: 'תל אביב-יפו', country: 'IL', lat: 32.0853, lng: 34.7818, aliases: ['tel aviv', 'tel-aviv', 'tlv', 'תל אביב', 'תל-אביב', 'תל אביב יפו', 'תל אביב-יפו', 'יפו'] },
  { slug: 'haifa', cityHe: 'חיפה', country: 'IL', lat: 32.794, lng: 34.9896, aliases: ['haifa', 'חיפה', 'הצפון', 'צפון'] },
  { slug: 'jerusalem', cityHe: 'ירושלים', country: 'IL', lat: 31.7683, lng: 35.2137, aliases: ['jerusalem', 'jlm', 'ירושלים'] },
  { slug: 'eilat', cityHe: 'אילת', country: 'IL', lat: 29.5577, lng: 34.9519, aliases: ['eilat', 'אילת', 'דרום'] },
  { slug: 'herzliya', cityHe: 'הרצליה', country: 'IL', lat: 32.1624, lng: 34.8447, aliases: ['herzliya', 'הרצליה'] },
  { slug: 'rishon-lezion', cityHe: 'ראשון לציון', country: 'IL', lat: 31.973, lng: 34.7925, aliases: ['rishon', 'rishon lezion', 'ראשון לציון', 'ראשלצ'] },
  { slug: 'beer-sheva', cityHe: 'באר שבע', country: 'IL', lat: 31.253, lng: 34.7915, aliases: ['beer sheva', 'beersheba', 'באר שבע'] },
  { slug: 'bangkok', cityHe: 'בנגקוק', country: 'TH', lat: 13.7563, lng: 100.5018, aliases: ['bangkok', 'bkk', 'בנגקוק', 'תאילנד', 'thailand'] },
  { slug: 'koh-phangan', cityHe: 'קופנגן', country: 'TH', lat: 9.7319, lng: 100.0136, aliases: ['koh phangan', 'phangan', 'קופנגן'] },
  { slug: 'phuket', cityHe: 'פוקט', country: 'TH', lat: 7.8804, lng: 98.3923, aliases: ['phuket', 'פוקט'] },
  { slug: 'athens', cityHe: 'אתונה', country: 'GR', lat: 37.9838, lng: 23.7275, aliases: ['athens', 'אתונה', 'יוון'] },
  { slug: 'berlin', cityHe: 'ברלין', country: 'DE', lat: 52.52, lng: 13.405, aliases: ['berlin', 'ברלין'] },
];

interface CuratedSeed {
  id: string;
  name: string;
  citySlug: string;
  cityHe: string;
  categories: NightlifeCategory[];
  typeLabelHe: string;
  address: string;
  lat: number;
  lng: number;
  rating: number;
  ratingCount: number;
  statusHe: string;
  vibeTags: string[];
}

const CURATED_VENUES: readonly CuratedSeed[] = [
  // Tel Aviv
  { id: 'cur-tlv-teder', name: 'תדר · בית רומנו (Teder.fm)', citySlug: 'tel-aviv', cityHe: 'תל אביב-יפו', categories: ['tonight', 'rooftops', 'bars_cafes'], typeLabelHe: 'חצר מוזיקה ובר', address: 'דרך יפו 9, תל אביב-יפו', lat: 32.0617, lng: 34.7704, rating: 4.7, ratingCount: 4120, statusHe: 'פתוח עכשיו', vibeTags: ['פיצה ומוזיקה חיה', 'חצר פתוחה', 'אווירה תל אביבית'] },
  { id: 'cur-tlv-kuli', name: 'כולי עלמא (Kuli Alma)', citySlug: 'tel-aviv', cityHe: 'תל אביב-יפו', categories: ['tonight', 'clubs', 'rooftops'], typeLabelHe: 'מועדון ובר אמנות', address: 'מקווה ישראל 10, תל אביב-יפו', lat: 32.0619, lng: 34.7747, rating: 4.6, ratingCount: 5380, statusHe: 'מתחיל ב-21:00', vibeTags: ['רחבות DJ', 'גלריה וחצר', 'כניסה חופשית'] },
  { id: 'cur-tlv-shalvata', name: 'שלוותה נמל תל אביב (Shalvata)', citySlug: 'tel-aviv', cityHe: 'תל אביב-יפו', categories: ['tonight', 'clubs', 'rooftops'], typeLabelHe: 'דאנסבר ומסיבות חוף', address: 'נמל תל אביב, תל אביב-יפו', lat: 32.0972, lng: 34.7731, rating: 4.4, ratingCount: 2890, statusHe: 'מתחיל ב-22:00', vibeTags: ['על הים', 'חמשוש חם', 'מיינסטרים ואפרו-האוס'] },
  { id: 'cur-tlv-sputnik', name: 'ספוטניק (Sputnik Bar)', citySlug: 'tel-aviv', cityHe: 'תל אביב-יפו', categories: ['tonight', 'clubs', 'bars_cafes'], typeLabelHe: 'בר ומועדון', address: 'אלנבי 122, תל אביב-יפו', lat: 32.0628, lng: 34.7736, rating: 4.5, ratingCount: 1940, statusHe: 'נפתח ב-21:30', vibeTags: ['רחבת ריקודים', 'חצר אחורית', 'קוקטיילים'] },
  { id: 'cur-tlv-speakeasy', name: 'ספיקאיזי רופטופ (Speakeasy Rooftop)', citySlug: 'tel-aviv', cityHe: 'תל אביב-יפו', categories: ['tonight', 'rooftops'], typeLabelHe: 'רופטופ דאנסבר', address: 'שדרות רוטשילד 24, תל אביב-יפו', lat: 32.0631, lng: 34.7717, rating: 4.5, ratingCount: 1620, statusHe: 'נפתח ב-20:30', vibeTags: ['גג מעל רוטשילד', 'קוקטיילים', 'אווירת חמשוש'] },
  { id: 'cur-tlv-bellboy', name: 'בלבוי בר (Bellboy Cocktail Bar)', citySlug: 'tel-aviv', cityHe: 'תל אביב-יפו', categories: ['bars_cafes', 'tonight'], typeLabelHe: 'בר קוקטיילים', address: 'ברדיצ׳בסקי 14, תל אביב-יפו', lat: 32.0718, lng: 34.7779, rating: 4.7, ratingCount: 2410, statusHe: 'פתוח עכשיו', vibeTags: ['קוקטיילים יצירתיים', 'דייט מושלם', 'וייב אינטימי'] },
  // Haifa
  { id: 'cur-hfa-wunderbar', name: 'וונדרבר חיפה (Wunderbar)', citySlug: 'haifa', cityHe: 'חיפה', categories: ['tonight', 'clubs'], typeLabelHe: 'מועדון והופעות', address: 'חטיבת גולני 18, העיר התחתית, חיפה', lat: 32.8152, lng: 35.0044, rating: 4.4, ratingCount: 1350, statusHe: 'מתחיל ב-22:30', vibeTags: ['ליינים צפוניים', 'סאונד חזק', 'הופעות ו-DJ'] },
  { id: 'cur-hfa-sira', name: 'העוגן / העיר התחתית חיפה', citySlug: 'haifa', cityHe: 'חיפה', categories: ['tonight', 'rooftops', 'bars_cafes'], typeLabelHe: 'בר שכונתי ומוזיקה', address: 'שער פלמר 3, חיפה', lat: 32.8195, lng: 34.9998, rating: 4.6, ratingCount: 1840, statusHe: 'פתוח עכשיו', vibeTags: ['בירות מהחבית', 'חבר׳ה מהצפון', 'אווירה חמה'] },
  // Jerusalem
  { id: 'cur-jlm-shuk', name: 'מתחם הברים שוק מחנה יהודה', citySlug: 'jerusalem', cityHe: 'ירושלים', categories: ['tonight', 'rooftops', 'bars_cafes'], typeLabelHe: 'ברים וחיי לילה', address: 'אגריפס / עץ חיים, ירושלים', lat: 31.785, lng: 35.2121, rating: 4.8, ratingCount: 6200, statusHe: 'פתוח עכשיו', vibeTags: ['מוזיקה חיה', 'חמשוש ירושלמי', 'צ׳ייסרים ואוכל רחוב'] },
  { id: 'cur-jlm-haoman', name: 'האומן 17 ירושלים (Haoman 17)', citySlug: 'jerusalem', cityHe: 'ירושלים', categories: ['tonight', 'clubs'], typeLabelHe: 'מועדון לילה', address: 'האומן 17, תלפיות, ירושלים', lat: 31.7512, lng: 35.2153, rating: 4.4, ratingCount: 2150, statusHe: 'פתיחת דלתות 23:00', vibeTags: ['הפקות ענק', 'טכנו ומיינסטרים', 'לילה עד הבוקר'] },
  // Eilat
  { id: 'cur-elt-selina', name: 'סלינה / רופטופ חוף אילת', citySlug: 'eilat', cityHe: 'אילת', categories: ['tonight', 'clubs', 'rooftops', 'bars_cafes'], typeLabelHe: 'בר חוף ומועדון', address: 'טיילת אילת, אילת', lat: 29.5522, lng: 34.9585, rating: 4.5, ratingCount: 1480, statusHe: 'מתחיל ב-21:30', vibeTags: ['חופים ומסיבות', 'שמש ואילת', 'DJ שקיעה'] },
  // Abroad (Thailand & Europe)
  { id: 'cur-abr-bkk-tichuca', name: 'Tichuca Rooftop Bar (בנגקוק)', citySlug: 'bangkok', cityHe: 'בנגקוק, תאילנד', categories: ['abroad', 'tonight', 'rooftops'], typeLabelHe: 'רופטופ אייקוני', address: 'Sukhumvit 40, Bangkok, Thailand', lat: 13.7199, lng: 100.5855, rating: 4.6, ratingCount: 5400, statusHe: 'פתוח עכשיו', vibeTags: ['נוף מטורף', 'קוקטיילים', 'הכי חם בבנגקוק'] },
  { id: 'cur-abr-kpg-fullmoon', name: 'Haad Rin Beach & Full Moon (קופנגן)', citySlug: 'koh-phangan', cityHe: 'קופנגן, תאילנד', categories: ['abroad', 'tonight', 'clubs'], typeLabelHe: 'מסיבות חוף וטראנס', address: 'Haad Rin Beach, Koh Phangan, Thailand', lat: 9.6742, lng: 100.0683, rating: 4.7, ratingCount: 4820, statusHe: 'מתחיל ב-22:00', vibeTags: ['טיול אחרי צבא', 'מסיבת חוף', 'ישראלים באיים'] },
  { id: 'cur-abr-hkt-illuzion', name: 'Illuzion Phuket (פוקט)', citySlug: 'phuket', cityHe: 'פוקט, תאילנד', categories: ['abroad', 'clubs'], typeLabelHe: 'סופר-קלאב', address: 'Bangla Road, Patong, Phuket', lat: 7.8935, lng: 98.2968, rating: 4.5, ratingCount: 3910, statusHe: 'פתיחת דלתות 22:00', vibeTags: ['בנגלה רואד', 'DJ בינלאומי', 'לילה עד הבוקר'] },
  { id: 'cur-abr-ath-clumsies', name: 'The Clumsies & A for Athens (אתונה)', citySlug: 'athens', cityHe: 'אתונה, יוון', categories: ['abroad', 'rooftops', 'bars_cafes'], typeLabelHe: 'בר קוקטיילים ורופטופ', address: 'Praxitelous 30, Athens, Greece', lat: 37.9788, lng: 23.7306, rating: 4.7, ratingCount: 7800, statusHe: 'פתוח עכשיו', vibeTags: ['נוף לאקרופוליס', 'קפיצת סופ״ש', 'טופ 50 בעולם'] },
  { id: 'cur-abr-ber-sisyphos', name: 'Sisyphos & Watergate (ברלין)', citySlug: 'berlin', cityHe: 'ברלין, גרמניה', categories: ['abroad', 'clubs'], typeLabelHe: 'מועדון טכנו ואלקטרוני', address: 'Hauptstraße 15, Berlin, Germany', lat: 52.4932, lng: 13.492, rating: 4.6, ratingCount: 4650, statusHe: 'מתחיל ב-23:00', vibeTags: ['טכנו ברלינאי', 'מסיבת סופ״ש ארוכה', 'חצר ורחבות'] },
];

function categoryToSection(category: NightlifeCategory): NightlifeSection {
  if (category === 'abroad') return 'thailand';
  if (category === 'rooftops') return 'dancebars';
  if (category === 'bars_cafes') return 'cafes';
  return 'parties';
}

function normalizeCategory(raw: string | null): NightlifeCategory {
  const c = (raw || 'tonight').trim().toLowerCase();
  if (c === 'clubs' || c === 'rooftops' || c === 'bars_cafes' || c === 'abroad' || c === 'tonight') return c;
  if (c.includes('club') || c.includes('part') || c.includes('מסיב') || c.includes('מועד')) return 'clubs';
  if (c.includes('roof') || c.includes('dance') || c.includes('גג') || c.includes('דאנס')) return 'rooftops';
  if (c.includes('bar') || c.includes('cafe') || c.includes('בר') || c.includes('קפה')) return 'bars_cafes';
  if (c.includes('abroad') || c.includes('thai') || c.includes('תאילנד') || c.includes('חו')) return 'abroad';
  return 'tonight';
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

function slugifyCity(raw: string): string {
  const clean = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return clean || 'tel-aviv';
}

function matchPresetByName(rawCity: string): CityPreset | null {
  const q = rawCity.trim().toLowerCase();
  if (!q) return null;
  return (
    CITY_PRESETS.find((c) => c.slug === q || c.aliases.some((a) => q.includes(a) || a.includes(q))) || null
  );
}

function findNearestPreset(lat: number, lng: number, maxKm = 35): CityPreset | null {
  let best: { preset: CityPreset; dist: number } | null = null;
  for (const preset of CITY_PRESETS) {
    const dist = haversineKm(lat, lng, preset.lat, preset.lng);
    if (dist <= maxKm && (!best || dist < best.dist)) {
      best = { preset, dist };
    }
  }
  return best ? best.preset : null;
}

function resolveLocation(request: Request, url: URL): ResolvedLocation {
  // 1. Browser GPS (lat & lng)
  const rawLat = url.searchParams.get('lat');
  const rawLng = url.searchParams.get('lng');
  if (rawLat !== null && rawLng !== null && rawLat.trim() !== '' && rawLng.trim() !== '') {
    const lat = Number(rawLat);
    const lng = Number(rawLng);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      const nearest = findNearestPreset(lat, lng, 35);
      const cityHe = nearest ? nearest.cityHe : `בקרבתך (${lat.toFixed(2)}, ${lng.toFixed(2)})`;
      return {
        citySlug: `gps_${lat.toFixed(2)}_${lng.toFixed(2)}`,
        city: cityHe,
        cityHe,
        country: nearest ? nearest.country : (request.headers.get('X-CF-Country') || 'IL').toUpperCase(),
        lat,
        lng,
        source: 'gps',
      };
    }
  }

  // 2. Explicit city override
  const rawCity = (url.searchParams.get('city') || '').trim();
  if (rawCity) {
    const matched = matchPresetByName(rawCity);
    if (matched) {
      return {
        citySlug: matched.slug,
        city: matched.cityHe,
        cityHe: matched.cityHe,
        country: matched.country,
        lat: matched.lat,
        lng: matched.lng,
        source: 'city_override',
      };
    }
  }

  // 3. Cloudflare Edge IP geolocation (direct request.cf or forwarded X-CF-* from chatfxp-portal)
  const cf = (request as Request & { cf?: { city?: string; country?: string; latitude?: string; longitude?: string } }).cf;
  const cfCity = String(cf?.city || request.headers.get('X-CF-City') || '').trim();
  const cfCountry = String(cf?.country || request.headers.get('X-CF-Country') || '').trim().toUpperCase();
  const cfLat = Number(cf?.latitude || request.headers.get('X-CF-Lat') || '');
  const cfLng = Number(cf?.longitude || request.headers.get('X-CF-Lng') || '');

  if (Number.isFinite(cfLat) && Number.isFinite(cfLng) && (cfLat !== 0 || cfLng !== 0)) {
    const matched = (cfCity ? matchPresetByName(cfCity) : null) || findNearestPreset(cfLat, cfLng, 35);
    if (matched) {
      return {
        citySlug: matched.slug,
        city: matched.cityHe,
        cityHe: matched.cityHe,
        country: matched.country,
        lat: cfLat,
        lng: cfLng,
        source: 'cloudflare_ip',
      };
    }
    const label = cfCity || (cfCountry === 'IL' ? 'ישראל' : cfCountry || 'בקרבתך');
    return {
      citySlug: slugifyCity(cfCity || cfCountry || 'nearby'),
      city: label,
      cityHe: label,
      country: cfCountry || 'IL',
      lat: cfLat,
      lng: cfLng,
      source: 'cloudflare_ip',
    };
  }

  // 4. Default to Tel Aviv
  const tlv = CITY_PRESETS[0];
  return {
    citySlug: tlv.slug,
    city: tlv.cityHe,
    cityHe: tlv.cityHe,
    country: tlv.country,
    lat: tlv.lat,
    lng: tlv.lng,
    source: 'default_tel_aviv',
  };
}

function buildMapsUrl(name: string, address: string, lat?: number, lng?: number): string {
  if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`.trim() || `${lat},${lng}`)}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`.trim())}`;
}

async function fetchGooglePlacesVenues(
  apiKey: string,
  category: NightlifeCategory,
  loc: ResolvedLocation,
): Promise<NightlifeVenue[]> {
  const meta = CATEGORY_META[category];
  try {
    const res = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask':
          'places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.currentOpeningHours,places.googleMapsUri,places.primaryTypeDisplayName,places.location',
      },
      body: JSON.stringify({
        includedTypes: meta.googleTypes,
        maxResultCount: 12,
        rankPreference: 'POPULARITY',
        languageCode: 'he',
        locationRestriction: {
          circle: {
            center: { latitude: loc.lat, longitude: loc.lng },
            radius: 5000,
          },
        },
      }),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      places?: Array<{
        id?: string;
        displayName?: { text?: string };
        formattedAddress?: string;
        rating?: number;
        userRatingCount?: number;
        currentOpeningHours?: { openNow?: boolean };
        googleMapsUri?: string;
        primaryTypeDisplayName?: { text?: string };
        location?: { latitude?: number; longitude?: number };
      }>;
    };
    const list = data.places || [];
    return list
      .filter((p) => p.displayName?.text)
      .map((p, idx) => {
        const name = sanitizeText(p.displayName?.text, 120);
        const address = sanitizeText(p.formattedAddress, 180) || loc.cityHe;
        const pLat = p.location?.latitude;
        const pLng = p.location?.longitude;
        const isOpenNow = Boolean(p.currentOpeningHours?.openNow);
        const statusHe = isOpenNow ? 'פתוח עכשיו' : meta.defaultStartHe;
        const vibeTags = [...meta.defaultVibes];
        return {
          id: `gp-${p.id || idx}`,
          name,
          category,
          section: categoryToSection(category),
          typeLabelHe: sanitizeText(p.primaryTypeDisplayName?.text, 80) || meta.labelHe,
          address,
          cityHe: loc.cityHe,
          lat: typeof pLat === 'number' ? pLat : loc.lat,
          lng: typeof pLng === 'number' ? pLng : loc.lng,
          rating: typeof p.rating === 'number' ? Number(p.rating.toFixed(1)) : null,
          ratingCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : null,
          statusHe,
          scheduleHe: statusHe,
          openingHoursHe: statusHe,
          isOpenNow,
          openNow: isOpenNow,
          distanceKm:
            typeof pLat === 'number' && typeof pLng === 'number'
              ? haversineKm(loc.lat, loc.lng, pLat, pLng)
              : null,
          vibeTags,
          musicVibeHe: vibeTags.join(' · '),
          mapsUrl: sanitizeUrl(p.googleMapsUri, 400) || buildMapsUrl(name, address, pLat, pLng),
          source: 'google_places' as const,
        };
      });
  } catch {
    return [];
  }
}

async function fetchOsmOverpassVenues(
  category: NightlifeCategory,
  loc: ResolvedLocation,
): Promise<NightlifeVenue[]> {
  const meta = CATEGORY_META[category];
  try {
    const query = `[out:json][timeout:3];(node["amenity"~"^(${meta.osmRegex})$"]["name"](around:3500,${loc.lat.toFixed(4)},${loc.lng.toFixed(4)});way["amenity"~"^(${meta.osmRegex})$"]["name"](around:3500,${loc.lat.toFixed(4)},${loc.lng.toFixed(4)}););out center 12;`;
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'chatfxp-nightlife/1.0 (+https://chatfxp.com)',
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: AbortSignal.timeout(3200),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      elements?: Array<{
        id: number;
        lat?: number;
        lon?: number;
        center?: { lat?: number; lon?: number };
        tags?: Record<string, string>;
      }>;
    };
    const seen = new Set<string>();
    const venues: NightlifeVenue[] = [];
    for (const el of data.elements || []) {
      const tags = el.tags || {};
      const name = sanitizeText(tags['name:he'] || tags.name, 120);
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      const eLat = el.lat ?? el.center?.lat;
      const eLng = el.lon ?? el.center?.lon;
      const street = sanitizeText([tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' '), 140);
      const address = street ? `${street}, ${loc.cityHe}` : loc.cityHe;
      const amenity = tags.amenity || 'bar';
      const typeLabelHe =
        amenity === 'nightclub'
          ? 'מועדון לילה'
          : amenity === 'cafe'
            ? 'בית קפה ובר'
            : amenity === 'pub'
              ? 'פאב ובר'
              : 'בר ודאנסבר';
      const statusHe = meta.defaultStartHe;
      const vibeTags = [...meta.defaultVibes];
      venues.push({
        id: `osm-${el.id}`,
        name,
        category,
        section: amenity === 'cafe' ? 'cafes' : categoryToSection(category),
        typeLabelHe,
        address,
        cityHe: loc.cityHe,
        lat: typeof eLat === 'number' ? eLat : loc.lat,
        lng: typeof eLng === 'number' ? eLng : loc.lng,
        rating: null,
        ratingCount: null,
        statusHe,
        scheduleHe: statusHe,
        openingHoursHe: statusHe,
        isOpenNow: false,
        openNow: false,
        distanceKm:
          typeof eLat === 'number' && typeof eLng === 'number'
            ? haversineKm(loc.lat, loc.lng, eLat, eLng)
            : null,
        vibeTags,
        musicVibeHe: vibeTags.join(' · '),
        mapsUrl: buildMapsUrl(name, address, eLat, eLng),
        source: 'osm_overpass',
      });
      if (venues.length >= 10) break;
    }
    return venues;
  } catch {
    return [];
  }
}

function inferCuratedSection(v: (typeof CURATED_VENUES)[number], requestedCategory: NightlifeCategory): NightlifeSection {
  if (v.categories.includes('abroad')) return 'thailand';
  if (requestedCategory === 'rooftops' || (requestedCategory === 'tonight' && v.categories.includes('rooftops') && !v.categories.includes('clubs'))) return 'dancebars';
  if (requestedCategory === 'bars_cafes' || (requestedCategory === 'tonight' && v.categories.includes('bars_cafes') && !v.categories.includes('clubs'))) return 'cafes';
  return 'parties';
}

function getCuratedFallbackVenues(
  category: NightlifeCategory,
  loc: ResolvedLocation,
  includeAllSections = false,
): NightlifeVenue[] {
  const mapCurated = (v: (typeof CURATED_VENUES)[number], cat: NightlifeCategory): NightlifeVenue => {
    const isOpenNow = v.statusHe.includes('פתוח');
    const isAbroad = v.categories.includes('abroad');
    const vibeTags = [...v.vibeTags];
    return {
      id: v.id,
      name: v.name,
      category: isAbroad ? 'abroad' : cat,
      section: inferCuratedSection(v, cat),
      typeLabelHe: v.typeLabelHe,
      address: v.address,
      cityHe: v.cityHe,
      lat: v.lat,
      lng: v.lng,
      rating: v.rating,
      ratingCount: v.ratingCount,
      statusHe: v.statusHe,
      scheduleHe: v.statusHe,
      openingHoursHe: v.statusHe,
      isOpenNow,
      openNow: isOpenNow,
      distanceKm:
        !isAbroad && (loc.source === 'gps' || v.citySlug === loc.citySlug)
          ? haversineKm(loc.lat, loc.lng, v.lat, v.lng)
          : null,
      vibeTags,
      musicVibeHe: vibeTags.join(' · '),
      mapsUrl: buildMapsUrl(v.name, v.address, v.lat, v.lng),
      source: 'curated',
    };
  };

  if (category === 'abroad') {
    return CURATED_VENUES.filter((v) => v.categories.includes('abroad')).map((v) => mapCurated(v, 'abroad'));
  }

  if (includeAllSections) {
    const localCity = CURATED_VENUES.filter((v) => !v.categories.includes('abroad') && v.citySlug === loc.citySlug);
    const localOther = CURATED_VENUES.filter((v) => !v.categories.includes('abroad') && v.citySlug !== loc.citySlug);
    const abroad = CURATED_VENUES.filter((v) => v.categories.includes('abroad')).slice(0, 3);
    const merged = [...localCity, ...localOther.slice(0, 4), ...abroad].slice(0, 12);
    return merged.map((v) => mapCurated(v, 'tonight'));
  }

  const cityMatches = CURATED_VENUES.filter(
    (v) => v.citySlug === loc.citySlug && v.categories.includes(category),
  );
  const categoryMatches = CURATED_VENUES.filter(
    (v) => !v.categories.includes('abroad') && v.categories.includes(category),
  );
  const base = cityMatches.length >= 2 ? cityMatches : categoryMatches.length > 0 ? categoryMatches : CURATED_VENUES.slice(0, 6);
  return base.map((v) => mapCurated(v, category));
}

export async function handleNightlifeRoutes(
  request: Request,
  url: URL,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response | null> {
  if (url.pathname !== '/api/nightlife/tonight' || request.method !== 'GET') {
    return null;
  }

  const rawCategory = (url.searchParams.get('category') || 'tonight').trim().toLowerCase();
  const isAllMode = rawCategory === 'all';
  const category = normalizeCategory(rawCategory);
  const loc = resolveLocation(request, url);
  const kvKey = `nightlife:v2:${category === 'abroad' ? 'abroad' : loc.citySlug}:${isAllMode ? 'all' : category}`;
  const cacheReq = new Request(`https://nightlife-cache.chatfxp.internal/${encodeURIComponent(kvKey)}`);

  const edgeHit = await caches.default.match(cacheReq);
  if (edgeHit) {
    return edgeHit;
  }

  const kvRaw = await env.FEED_CACHE.get(kvKey);
  if (kvRaw) {
    const parsed = JSON.parse(kvRaw) as NightlifeSnapshot;
    const resp = jsonResponse(request, env, { ok: true, ...parsed }, { cacheControl: EDGE_CACHE_CONTROL });
    ctx.waitUntil(caches.default.put(cacheReq, resp.clone()).catch(() => undefined));
    return resp;
  }

  let venues: NightlifeVenue[] = [];
  let dataSource: NightlifeSnapshot['dataSource'] = 'curated';

  if (category !== 'abroad' && env.GOOGLE_PLACES_API_KEY) {
    venues = await fetchGooglePlacesVenues(env.GOOGLE_PLACES_API_KEY, category, loc);
    if (venues.length > 0) dataSource = 'google_places';
  }

  if (category !== 'abroad' && venues.length < 3) {
    const osmVenues = await fetchOsmOverpassVenues(category, loc);
    if (osmVenues.length > 0) {
      venues = [...venues, ...osmVenues].slice(0, 12);
      if (dataSource === 'curated') dataSource = 'osm_overpass';
    }
  }

  if (venues.length < 3 || isAllMode) {
    const curated = getCuratedFallbackVenues(category, loc, isAllMode);
    const existingNames = new Set(venues.map((v) => v.name.toLowerCase()));
    for (const c of curated) {
      if (!existingNames.has(c.name.toLowerCase())) {
        venues.push(c);
        existingNames.add(c.name.toLowerCase());
      }
      if (venues.length >= 12) break;
    }
  }

  const snapshot: NightlifeSnapshot = {
    category,
    categoryLabelHe: CATEGORY_META[category].labelHe,
    detectedCity: loc.cityHe,
    cityHe: loc.cityHe,
    updatedAt: new Date().toISOString(),
    dataSource,
    location: loc,
    venues,
  };

  const resp = jsonResponse(request, env, { ok: true, ...snapshot }, { cacheControl: EDGE_CACHE_CONTROL });
  ctx.waitUntil(
    Promise.all([
      env.FEED_CACHE.put(kvKey, JSON.stringify(snapshot), { expirationTtl: KV_TTL_SEC }),
      caches.default.put(cacheReq, resp.clone()),
    ]).catch(() => undefined),
  );
  return resp;
}
