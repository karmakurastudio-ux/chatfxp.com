import { jsonResponse } from '../lib/http';
import { sanitizeText } from '../../../shared/textNormalize';

interface CfGeoProps {
  country?: string;
  city?: string;
  timezone?: string;
  latitude?: string | number;
  longitude?: string | number;
}

export interface LocationContextPayload {
  ok: true;
  location: {
    countryCode: string;
    countryNameHe: string;
    city: string | null;
    cityAccurate: boolean;
    displayLabel: string;
    precision: 'city' | 'country';
    coords: {
      lat: number;
      lng: number;
    };
    timezone: string;
    localTimeIso: string;
  };
  weather: {
    current: {
      tempC: number;
      conditionHe: string;
      code: number;
    };
    daily: Array<{
      date: string;
      minC: number;
      maxC: number;
      code: number;
    }>;
  };
  holidays: {
    nextHebrew: {
      nameHe: string;
      titleHe: string;
      dateIso: string;
      daysUntil: number;
    };
    nextLocal: {
      name: string;
      titleHe: string;
      dateIso: string;
      daysUntil: number;
    } | null;
  };
}

const COUNTRY_NAME_HE_OVERRIDES: Record<string, string> = {
  IL: 'ישראל',
  US: 'ארצות הברית',
  GB: 'בריטניה',
  CA: 'קנדה',
  AU: 'אוסטרליה',
  DE: 'גרמניה',
  FR: 'צרפת',
  ES: 'ספרד',
  IT: 'איטליה',
  NL: 'הולנד',
  CH: 'שווייץ',
  AT: 'אוסטריה',
  GR: 'יוון',
  CY: 'קפריסין',
  PT: 'פורטוגל',
  PL: 'פולין',
  CZ: 'צ׳כיה',
  HU: 'הונגריה',
  RO: 'רומניה',
  BG: 'בולגריה',
  SE: 'שוודיה',
  NO: 'נורווגיה',
  DK: 'דנמרק',
  FI: 'פינלנד',
  IE: 'אירלנד',
  BE: 'בלגיה',
  TH: 'תאילנד',
  SG: 'סינגפור',
  JP: 'יפן',
  KR: 'דרום קוריאה',
  IN: 'הודו',
  CN: 'סין',
  HK: 'הונג קונג',
  TW: 'טאיוואן',
  VN: 'וייטנאם',
  PH: 'הפיליפינים',
  ID: 'אינדונזיה',
  MY: 'מלזיה',
  AE: 'איחוד האמירויות',
  GE: 'גאורגיה',
  BR: 'ברזיל',
  AR: 'ארגנטינה',
  MX: 'מקסיקו',
  CO: 'קולומביה',
  CL: 'צ׳ילה',
  PE: 'פרו',
  CR: 'קוסטה ריקה',
  ZA: 'דרום אפריקה',
  NZ: 'ניו זילנד',
};

const CITY_NAME_HE_MAP: Record<string, string> = {
  'tel aviv': 'תל אביב-יפו',
  'tel aviv-yafo': 'תל אביב-יפו',
  'tel-aviv': 'תל אביב-יפו',
  jerusalem: 'ירושלים',
  haifa: 'חיפה',
  'rishon lezion': 'ראשון לציון',
  'rishon leẕiyyon': 'ראשון לציון',
  'petah tikva': 'פתח תקווה',
  'petaẖ tiqwa': 'פתח תקווה',
  ashdod: 'אשדוד',
  netanya: 'נתניה',
  'beer sheva': 'באר שבע',
  'beersheba': 'באר שבע',
  "be'er sheva": 'באר שבע',
  holon: 'חולון',
  'bnei brak': 'בני ברק',
  'ramat gan': 'רמת גן',
  ashkelon: 'אשקלון',
  rehovot: 'רחובות',
  'bat yam': 'בת ים',
  herzliya: 'הרצליה',
  'kfar saba': 'כפר סבא',
  hadera: 'חדרה',
  modiin: 'מודיעין',
  "modi'in-maccabim-re'ut": 'מודיעין',
  eilat: 'אילת',
  raanana: 'רעננה',
  "ra'anana": 'רעננה',
  ramla: 'רמלה',
  lod: 'לוד',
  nahariya: 'נהריה',
  tiberias: 'טבריה',
  'new york': 'ניו יורק',
  'los angeles': 'לוס אנג׳לס',
  miami: 'מיאמי',
  chicago: 'שיקגו',
  'san francisco': 'סן פרנסיסקו',
  london: 'לונדון',
  paris: 'פריז',
  berlin: 'ברלין',
  amsterdam: 'אמסטרדם',
  rome: 'רומא',
  madrid: 'מדריד',
  barcelona: 'ברצלונה',
  athens: 'אתונה',
  bangkok: 'בנגקוק',
  phuket: 'פוקט',
  singapore: 'סינגפור',
  tokyo: 'טוקיו',
  toronto: 'טורונטו',
  sydney: 'סידני',
};

// Country centroids used ONLY for Open-Meteo weather coordinates when visitor IP has country-level precision
const COUNTRY_WEATHER_COORDS: Record<string, { lat: number; lng: number; tz: string; fallbackTempC: number }> = {
  IL: { lat: 32.09, lng: 34.78, tz: 'Asia/Jerusalem', fallbackTempC: 19 },
  US: { lat: 39.83, lng: -98.58, tz: 'America/New_York', fallbackTempC: 11 },
  GB: { lat: 51.51, lng: -0.13, tz: 'Europe/London', fallbackTempC: 9 },
  CA: { lat: 45.42, lng: -75.7, tz: 'America/Toronto', fallbackTempC: 2 },
  AU: { lat: -33.87, lng: 151.21, tz: 'Australia/Sydney', fallbackTempC: 24 },
  DE: { lat: 52.52, lng: 13.4, tz: 'Europe/Berlin', fallbackTempC: 6 },
  FR: { lat: 48.86, lng: 2.35, tz: 'Europe/Paris', fallbackTempC: 9 },
  ES: { lat: 40.42, lng: -3.7, tz: 'Europe/Madrid', fallbackTempC: 13 },
  IT: { lat: 41.9, lng: 12.5, tz: 'Europe/Rome', fallbackTempC: 13 },
  NL: { lat: 52.37, lng: 4.9, tz: 'Europe/Amsterdam', fallbackTempC: 8 },
  GR: { lat: 37.98, lng: 23.73, tz: 'Europe/Athens', fallbackTempC: 15 },
  CY: { lat: 35.19, lng: 33.38, tz: 'Asia/Nicosia', fallbackTempC: 18 },
  TH: { lat: 13.76, lng: 100.5, tz: 'Asia/Bangkok', fallbackTempC: 30 },
  SG: { lat: 1.35, lng: 103.82, tz: 'Asia/Singapore', fallbackTempC: 29 },
  JP: { lat: 35.68, lng: 139.65, tz: 'Asia/Tokyo', fallbackTempC: 10 },
  BR: { lat: -23.55, lng: -46.63, tz: 'America/Sao_Paulo', fallbackTempC: 25 },
  AR: { lat: -34.6, lng: -58.38, tz: 'America/Argentina/Buenos_Aires', fallbackTempC: 26 },
};

const FALLBACK_HEBREW_HOLIDAYS: readonly { nameHe: string; dateIso: string }[] = [
  { nameHe: 'עשרה בטבת', dateIso: '2026-12-20' },
  { nameHe: 'ט״ו בשבט', dateIso: '2027-01-23' },
  { nameHe: 'תענית אסתר', dateIso: '2027-03-22' },
  { nameHe: 'פורים', dateIso: '2027-03-23' },
  { nameHe: 'שושן פורים', dateIso: '2027-03-24' },
  { nameHe: 'ערב פסח', dateIso: '2027-04-21' },
  { nameHe: 'פסח', dateIso: '2027-04-22' },
  { nameHe: 'יום העצמאות', dateIso: '2027-05-12' },
  { nameHe: 'ל״ג בעומר', dateIso: '2027-05-25' },
  { nameHe: 'שבועות', dateIso: '2027-06-11' },
  { nameHe: 'ראש השנה', dateIso: '2027-10-02' },
  { nameHe: 'יום כיפור', dateIso: '2027-10-11' },
  { nameHe: 'סוכות', dateIso: '2027-10-16' },
  { nameHe: 'חנוכה', dateIso: '2027-12-25' },
];

function resolveCountryNameHe(countryCode: string): string {
  const upper = countryCode.toUpperCase();
  if (COUNTRY_NAME_HE_OVERRIDES[upper]) {
    return COUNTRY_NAME_HE_OVERRIDES[upper];
  }
  try {
    const dn = new Intl.DisplayNames(['he'], { type: 'region' });
    const resolved = dn.of(upper);
    if (resolved && resolved !== upper) return resolved;
  } catch {
    // Fallback below
  }
  return upper === 'IL' ? 'ישראל' : upper;
}

function localizeCityHe(rawCity: string): string {
  const key = rawCity.trim().toLowerCase();
  return CITY_NAME_HE_MAP[key] || rawCity.trim();
}

function wmoCodeToConditionHe(code: number): string {
  if (code === 0) return 'בהיר';
  if (code === 1) return 'בהיר לרוב';
  if (code === 2) return 'מעונן חלקית';
  if (code === 3) return 'מעונן';
  if (code === 45 || code === 48) return 'ערפל';
  if (code >= 51 && code <= 57) return 'טפטוף קל';
  if (code >= 61 && code <= 67) return 'גשום';
  if (code >= 71 && code <= 77) return 'שלג';
  if (code >= 80 && code <= 82) return 'ממטרי גשם';
  if (code === 85 || code === 86) return 'ממטרי שלג';
  if (code >= 95) return 'סופות רעמים';
  return 'נאה';
}

function sanitizeTimezone(rawTz: string | null | undefined, countryCode: string): string {
  const candidate = (rawTz || '').trim();
  if (candidate) {
    try {
      new Intl.DateTimeFormat('en-CA', { timeZone: candidate }).format(new Date());
      return candidate;
    } catch {
      // Invalid IANA timezone; fall back to country default
    }
  }
  return COUNTRY_WEATHER_COORDS[countryCode]?.tz || 'Asia/Jerusalem';
}

function formatLocalTimeAndDate(timezone: string, now = new Date()): { localTimeIso: string; todayIso: string } {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'longOffset',
    });
    const parts = fmt.formatToParts(now);
    const get = (t: string) => parts.find((p) => p.type === t)?.value || '';
    const y = get('year');
    const m = get('month');
    const d = get('day');
    const hh = get('hour');
    const mm = get('minute');
    const ss = get('second');
    const tzName = get('timeZoneName'); // e.g. "GMT+02:00" or "GMT"
    const offsetMatch = tzName.match(/([+-]\d{2}:\d{2})/);
    const offset = offsetMatch ? offsetMatch[1] : 'Z';
    const todayIso = `${y}-${m}-${d}`;
    return {
      todayIso,
      localTimeIso: `${todayIso}T${hh}:${mm}:${ss}${offset}`,
    };
  } catch {
    const iso = now.toISOString();
    return { todayIso: iso.slice(0, 10), localTimeIso: iso };
  }
}

function computeDaysUntil(todayIso: string, targetIso: string): number {
  const t0 = Date.parse(`${todayIso}T00:00:00Z`);
  const t1 = Date.parse(`${targetIso}T00:00:00Z`);
  if (!Number.isFinite(t0) || !Number.isFinite(t1)) return 0;
  return Math.max(0, Math.round((t1 - t0) / 86_400_000));
}

function buildFallbackDailyForecast(todayIso: string, baseTempC: number): LocationContextPayload['weather']['daily'] {
  const startMs = Number.isFinite(Date.parse(`${todayIso}T00:00:00Z`))
    ? Date.parse(`${todayIso}T00:00:00Z`)
    : Date.now();
  const out: LocationContextPayload['weather']['daily'] = [];
  for (let i = 0; i < 5; i++) {
    const date = new Date(startMs + i * 86_400_000).toISOString().slice(0, 10);
    out.push({
      date,
      minC: Math.round((baseTempC - 4 + (i % 2)) * 10) / 10,
      maxC: Math.round((baseTempC + 3 + (i % 3)) * 10) / 10,
      code: i % 3 === 0 ? 0 : 1,
    });
  }
  return out;
}

async function fetchOpenMeteoWeatherCached(
  lat: number,
  lng: number,
  todayIso: string,
  fallbackTempC: number,
  ctx: ExecutionContext,
): Promise<LocationContextPayload['weather']> {
  const rLat = Number(lat.toFixed(2));
  const rLng = Number(lng.toFixed(2));
  const cacheReq = new Request(`https://cache.chatfxp.internal/open-meteo:v1:${rLat}:${rLng}`);

  try {
    const hit = await caches.default.match(cacheReq);
    if (hit) {
      const cached = (await hit.json()) as LocationContextPayload['weather'];
      if (cached && typeof cached.current?.tempC === 'number' && Number.isFinite(cached.current.tempC)) {
        return cached;
      }
    }
  } catch {
    // Proceed to live fetch
  }

  try {
    const apiUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${rLat}&longitude=${rLng}` +
      '&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto';
    const res = await fetch(apiUrl, {
      headers: { 'User-Agent': 'chatfxp-location-context/1.0 (+https://chatfxp.com)' },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const raw = (await res.json()) as {
        current?: { temperature_2m?: number; weather_code?: number };
        daily?: {
          time?: string[];
          temperature_2m_min?: number[];
          temperature_2m_max?: number[];
          weather_code?: number[];
        };
      };
      const rawTemp = Number(raw.current?.temperature_2m);
      const tempC = Number.isFinite(rawTemp) ? Math.round(rawTemp * 10) / 10 : fallbackTempC;
      const rawCode = Number(raw.current?.weather_code);
      const code = Number.isFinite(rawCode) ? rawCode : 0;

      const times = Array.isArray(raw.daily?.time) ? raw.daily!.time! : [];
      const mins = Array.isArray(raw.daily?.temperature_2m_min) ? raw.daily!.temperature_2m_min! : [];
      const maxs = Array.isArray(raw.daily?.temperature_2m_max) ? raw.daily!.temperature_2m_max! : [];
      const codes = Array.isArray(raw.daily?.weather_code) ? raw.daily!.weather_code! : [];

      const daily: LocationContextPayload['weather']['daily'] = [];
      for (let i = 0; i < Math.min(7, times.length); i++) {
        const dStr = String(times[i] || '').slice(0, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dStr)) continue;
        const minVal = Number(mins[i]);
        const maxVal = Number(maxs[i]);
        const cVal = Number(codes[i]);
        daily.push({
          date: dStr,
          minC: Number.isFinite(minVal) ? Math.round(minVal * 10) / 10 : Math.round((tempC - 4) * 10) / 10,
          maxC: Number.isFinite(maxVal) ? Math.round(maxVal * 10) / 10 : Math.round((tempC + 3) * 10) / 10,
          code: Number.isFinite(cVal) ? cVal : code,
        });
      }

      const weather: LocationContextPayload['weather'] = {
        current: {
          tempC,
          conditionHe: wmoCodeToConditionHe(code),
          code,
        },
        daily: daily.length > 0 ? daily : buildFallbackDailyForecast(todayIso, tempC),
      };

      ctx.waitUntil(
        caches.default.put(
          cacheReq,
          new Response(JSON.stringify(weather), {
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'public, max-age=900',
            },
          }),
        ),
      );
      return weather;
    }
  } catch {
    // Guaranteed non-null fallback below
  }

  return {
    current: {
      tempC: fallbackTempC,
      conditionHe: wmoCodeToConditionHe(0),
      code: 0,
    },
    daily: buildFallbackDailyForecast(todayIso, fallbackTempC),
  };
}

async function fetchHebcalYearItems(yearArg: string): Promise<Array<{ nameHe: string; dateIso: string }>> {
  const url = `https://www.hebcal.com/hebcal?v=1&cfg=json&maj=on&min=on&mod=on&nx=off&year=${encodeURIComponent(yearArg)}&month=x&lg=he`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'chatfxp-holidays/1.0 (+https://chatfxp.com)' },
    signal: AbortSignal.timeout(3500),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    items?: Array<{ title?: string; hebrew?: string; date?: string; category?: string }>;
  };
  const items = Array.isArray(data.items) ? data.items : [];
  const out: Array<{ nameHe: string; dateIso: string }> = [];
  for (const item of items) {
    if (item.category && item.category !== 'holiday') continue;
    const dateIso = String(item.date || '').slice(0, 10);
    const nameHe = sanitizeText(item.hebrew || item.title, 120);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso) || !nameHe) continue;
    out.push({ nameHe, dateIso });
  }
  return out;
}

async function resolveNextHebrewHoliday(
  todayIso: string,
  env: Env,
): Promise<LocationContextPayload['holidays']['nextHebrew']> {
  const currentYear = Number(todayIso.slice(0, 4)) || new Date().getUTCFullYear();
  const kvKey = `holidays:hebcal:v1:${currentYear}`;

  let list: Array<{ nameHe: string; dateIso: string }> = [];
  try {
    const cached = await env.FEED_CACHE.get(kvKey);
    if (cached) {
      const parsed = JSON.parse(cached) as Array<{ nameHe: string; dateIso: string }>;
      if (Array.isArray(parsed)) list = parsed;
    }
  } catch {
    list = [];
  }

  let upcoming = list.find((h) => h.dateIso >= todayIso);
  if (!upcoming) {
    try {
      const nowItems = await fetchHebcalYearItems('now');
      let merged = [...nowItems];
      if (!merged.some((h) => h.dateIso >= todayIso)) {
        const nextYearItems = await fetchHebcalYearItems(String(currentYear + 1));
        merged = [...merged, ...nextYearItems];
      }
      merged.sort((a, b) => a.dateIso.localeCompare(b.dateIso));
      if (merged.length > 0) {
        await env.FEED_CACHE.put(kvKey, JSON.stringify(merged), { expirationTtl: 86_400 });
        upcoming = merged.find((h) => h.dateIso >= todayIso);
      }
    } catch {
      // Fallback below
    }
  }

  if (!upcoming) {
    upcoming =
      FALLBACK_HEBREW_HOLIDAYS.find((h) => h.dateIso >= todayIso) ||
      FALLBACK_HEBREW_HOLIDAYS[FALLBACK_HEBREW_HOLIDAYS.length - 1];
  }

  const cleanNameHe = sanitizeText(upcoming.nameHe, 120) || upcoming.nameHe;
  return {
    nameHe: cleanNameHe,
    titleHe: cleanNameHe,
    dateIso: upcoming.dateIso,
    daysUntil: computeDaysUntil(todayIso, upcoming.dateIso),
  };
}

async function resolveNextLocalHoliday(
  countryCode: string,
  todayIso: string,
  env: Env,
): Promise<LocationContextPayload['holidays']['nextLocal']> {
  if (!countryCode || countryCode === 'IL') {
    return null;
  }

  const kvKey = `holidays:nager:v1:${countryCode}`;
  let list: Array<{ name: string; dateIso: string }> | null = null;
  try {
    const cached = await env.FEED_CACHE.get(kvKey);
    if (cached) {
      const parsed = JSON.parse(cached) as Array<{ name: string; dateIso: string }>;
      if (Array.isArray(parsed)) list = parsed;
    }
  } catch {
    list = null;
  }

  if (!list || (list.length > 0 && !list.some((h) => h.dateIso >= todayIso))) {
    try {
      const res = await fetch(
        `https://date.nager.at/api/v3/NextPublicHolidays/${encodeURIComponent(countryCode)}`,
        {
          headers: { 'User-Agent': 'chatfxp-holidays/1.0 (+https://chatfxp.com)' },
          signal: AbortSignal.timeout(3500),
        },
      );
      if (res.ok) {
        const raw = (await res.json()) as Array<{ date?: string; localName?: string; name?: string }>;
        list = (Array.isArray(raw) ? raw : [])
          .map((item) => ({
            name: sanitizeText(item.localName || item.name, 120),
            dateIso: String(item.date || '').slice(0, 10),
          }))
          .filter((item) => item.name.length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(item.dateIso));
        await env.FEED_CACHE.put(kvKey, JSON.stringify(list), { expirationTtl: 86_400 });
      } else if (res.status === 404 || res.status === 204) {
        list = [];
        await env.FEED_CACHE.put(kvKey, '[]', { expirationTtl: 86_400 });
      }
    } catch {
      // Non-fatal: return null on upstream timeout
    }
  }

  const upcoming = (list || []).find((h) => h.dateIso >= todayIso);
  if (!upcoming) return null;
  const cleanName = sanitizeText(upcoming.name, 120) || upcoming.name;
  return {
    name: cleanName,
    titleHe: cleanName,
    dateIso: upcoming.dateIso,
    daysUntil: computeDaysUntil(todayIso, upcoming.dateIso),
  };
}

export async function handleLocationContextRoute(
  request: Request,
  url: URL,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response | null> {
  if (url.pathname !== '/api/location/context' || request.method !== 'GET') {
    return null;
  }

  const cf = ((request as Request & { cf?: CfGeoProps }).cf || {}) as CfGeoProps;

  // Read Cloudflare edge geo properties (either forwarded via internal Service Binding headers or direct request.cf)
  const rawCountry = (request.headers.get('X-CF-Country') || cf.country || 'IL').trim().toUpperCase();
  const countryCode = /^[A-Z]{2}$/.test(rawCountry) && rawCountry !== 'XX' && rawCountry !== 'T1' ? rawCountry : 'IL';
  const countryNameHe = resolveCountryNameHe(countryCode);

  const rawCityCandidate = (request.headers.get('X-CF-City') ?? String(cf.city ?? '')).trim();
  const cleanRawCity =
    rawCityCandidate && !/^(unknown|undefined|null|-)$/i.test(rawCityCandidate) ? rawCityCandidate : '';

  const latStr = (request.headers.get('X-CF-Lat') ?? String(cf.latitude ?? '')).trim();
  const lngStr = (request.headers.get('X-CF-Lng') ?? String(cf.longitude ?? '')).trim();
  const parsedLat = latStr !== '' ? Number(latStr) : NaN;
  const parsedLng = lngStr !== '' ? Number(lngStr) : NaN;
  const hasValidCoords =
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180;

  // Accuracy Rule: ONLY expose a city label when BOTH city AND latitude/longitude exist on request.cf
  const hasCityPrecision = Boolean(cleanRawCity && hasValidCoords);
  const localizedCity = hasCityPrecision ? localizeCityHe(cleanRawCity) : null;
  const precision: 'city' | 'country' = hasCityPrecision ? 'city' : 'country';
  const displayLabel =
    hasCityPrecision && localizedCity
      ? countryCode === 'IL' || localizedCity === countryNameHe
        ? localizedCity
        : `${localizedCity}, ${countryNameHe}`
      : countryNameHe;

  const rawTz = request.headers.get('X-CF-Timezone') || cf.timezone || '';
  const timezone = sanitizeTimezone(rawTz, countryCode);
  const { localTimeIso, todayIso } = formatLocalTimeAndDate(timezone);

  const centroid = COUNTRY_WEATHER_COORDS[countryCode] || COUNTRY_WEATHER_COORDS.IL;
  const weatherLat = hasValidCoords ? parsedLat : centroid.lat;
  const weatherLng = hasValidCoords ? parsedLng : centroid.lng;

  const [weather, nextHebrew, nextLocal] = await Promise.all([
    fetchOpenMeteoWeatherCached(weatherLat, weatherLng, todayIso, centroid.fallbackTempC, ctx),
    resolveNextHebrewHoliday(todayIso, env),
    resolveNextLocalHoliday(countryCode, todayIso, env),
  ]);

  const payload: LocationContextPayload = {
    ok: true,
    location: {
      countryCode,
      countryNameHe,
      city: localizedCity,
      cityAccurate: hasCityPrecision,
      displayLabel,
      precision,
      coords: {
        lat: Number(weatherLat.toFixed(4)),
        lng: Number(weatherLng.toFixed(4)),
      },
      timezone,
      localTimeIso,
    },
    weather,
    holidays: {
      nextHebrew,
      nextLocal,
    },
  };

  return jsonResponse(request, env, payload, {
    cacheControl: 'public, max-age=300, stale-while-revalidate=900',
  });
}
