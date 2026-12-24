import { ISRAEL_CITIES } from '../types/portal';
import { findNearestIsraelCity } from '../utils/formatters';
import { readTtlCache, writeTtlCache } from './ttlCache';

export interface HolidayInfo {
  titleHe: string;
  dateHe: string;
  dateIso?: string;
  daysUntil: number;
}

export interface LocationHolidays {
  nextHebrew?: HolidayInfo | null;
  nextLocal?: HolidayInfo | null;
}

export interface ResolvedLocation {
  city: string;
  displayLabel: string;
  cityAccurate?: boolean;
  region: string;
  country: string;
  countryCode: string;
  timeZone: string;
  locale: string;
  coords: { lat: number; lng: number };
  holidays?: LocationHolidays;
  source: 'default' | 'ip' | 'gps' | 'manual';
}

export interface LocationPreset {
  id: string;
  city: string;
  region: string;
  country: string;
  countryCode: string;
  timeZone: string;
  locale: string;
  lat: number;
  lng: number;
}

export const LOCATION_PRESETS: readonly LocationPreset[] = [
  ...ISRAEL_CITIES.map((c) => ({
    id: `il-${c.name}`,
    city: c.name,
    region: c.region,
    country: 'ישראל',
    countryCode: 'IL',
    timeZone: 'Asia/Jerusalem',
    locale: 'he-IL',
    lat: c.lat,
    lng: c.lng,
  })),
  {
    id: 'th-bangkok',
    city: 'בנגקוק',
    region: 'אסיה',
    country: 'תאילנד',
    countryCode: 'TH',
    timeZone: 'Asia/Bangkok',
    locale: 'he-IL',
    lat: 13.7563,
    lng: 100.5018,
  },
  {
    id: 'gb-london',
    city: 'לונדון',
    region: 'אירופה',
    country: 'בריטניה',
    countryCode: 'GB',
    timeZone: 'Europe/London',
    locale: 'en-GB',
    lat: 51.5074,
    lng: -0.1278,
  },
  {
    id: 'us-nyc',
    city: 'ניו יורק',
    region: 'אמריקה',
    country: 'ארצות הברית',
    countryCode: 'US',
    timeZone: 'America/New_York',
    locale: 'en-US',
    lat: 40.7128,
    lng: -74.006,
  },
  {
    id: 'us-la',
    city: 'לוס אנג׳לס',
    region: 'אמריקה',
    country: 'ארצות הברית',
    countryCode: 'US',
    timeZone: 'America/Los_Angeles',
    locale: 'en-US',
    lat: 34.0522,
    lng: -118.2437,
  },
];

export const DEFAULT_RESOLVED_LOCATION: ResolvedLocation = {
  city: 'ישראל',
  displayLabel: 'ישראל',
  cityAccurate: false,
  region: 'ישראל',
  country: 'ישראל',
  countryCode: 'IL',
  timeZone: 'Asia/Jerusalem',
  locale: 'he-IL',
  coords: { lat: 32.0853, lng: 34.7818 },
  source: 'default',
};

const CACHE_KEY = 'resolved-location';
const SESSION_CONTEXT_KEY = 'chatfxp_location_context_v1';
const SESSION_CONTEXT_TTL_MS = 15 * 60_000;
const IP_TTL_MS = 15 * 60_000;
const MANUAL_TTL_MS = 30 * 24 * 60 * 60_000;

const COUNTRY_NAME_HE: Record<string, string> = {
  IL: 'ישראל',
  US: 'ארצות הברית',
  GB: 'בריטניה',
  UK: 'בריטניה',
  CA: 'קנדה',
  FR: 'צרפת',
  DE: 'גרמניה',
  ES: 'ספרד',
  IT: 'איטליה',
  NL: 'הולנד',
  CH: 'שווייץ',
  AT: 'אוסטריה',
  GR: 'יוון',
  CY: 'קפריסין',
  TH: 'תאילנד',
  VN: 'וייטנאם',
  JP: 'יפן',
  CN: 'סין',
  AU: 'אוסטרליה',
  BR: 'ברזיל',
  AR: 'ארגנטינה',
  MX: 'מקסיקו',
  AE: 'איחוד האמירויות',
};

export function localizeCountryNameHe(countryCode?: string, fallbackName?: string): string {
  const code = (countryCode || '').trim().toUpperCase();
  if (code && COUNTRY_NAME_HE[code]) return COUNTRY_NAME_HE[code];
  if (code && typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
    try {
      const display = new Intl.DisplayNames(['he'], { type: 'region' }).of(code);
      if (display && display !== code) return display;
    } catch {
      // Ignore invalid region codes
    }
  }
  return (fallbackName || '').trim() || 'ישראל';
}

function normalizeHolidayEntry(raw: unknown): HolidayInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const titleHe =
    (typeof obj.titleHe === 'string' && obj.titleHe.trim()) ||
    (typeof obj.nameHe === 'string' && obj.nameHe.trim()) ||
    (typeof obj.name === 'string' && obj.name.trim()) ||
    (typeof obj.title === 'string' && obj.title.trim()) ||
    '';
  if (!titleHe) return null;
  const dateIso =
    (typeof obj.dateIso === 'string' && obj.dateIso.trim()) ||
    (typeof obj.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(obj.date.trim()) ? obj.date.trim().slice(0, 10) : undefined);
  let dateHe =
    (typeof obj.dateHe === 'string' && obj.dateHe.trim()) ||
    (typeof obj.formattedDate === 'string' && obj.formattedDate.trim()) ||
    (typeof obj.hebrewDate === 'string' && obj.hebrewDate.trim()) ||
    '';
  if (!dateHe && dateIso) {
    try {
      dateHe = new Intl.DateTimeFormat('he-IL', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date(`${dateIso}T12:00:00Z`));
    } catch {
      dateHe = dateIso;
    }
  }
  let daysUntil: number;
  if (typeof obj.daysUntil === 'number' && Number.isFinite(obj.daysUntil)) {
    daysUntil = Math.max(0, Math.round(obj.daysUntil));
  } else if (dateIso) {
    const diffMs = new Date(`${dateIso}T12:00:00Z`).getTime() - Date.now();
    daysUntil = Math.max(0, Math.ceil(diffMs / 86_400_000));
  } else {
    daysUntil = 0;
  }
  return {
    titleHe,
    dateHe: dateHe || 'בקרוב',
    dateIso,
    daysUntil,
  };
}

function readSessionLocationContext(): ResolvedLocation | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_CONTEXT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { value?: ResolvedLocation; expiresAt?: number };
    if (!parsed?.value || typeof parsed.expiresAt !== 'number' || Date.now() > parsed.expiresAt) {
      return null;
    }
    return parsed.value;
  } catch {
    return null;
  }
}

function writeSessionLocationContext(loc: ResolvedLocation): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      SESSION_CONTEXT_KEY,
      JSON.stringify({
        value: loc,
        expiresAt: Date.now() + SESSION_CONTEXT_TTL_MS,
      }),
    );
  } catch {
    // Ignore sessionStorage errors (private mode / quota)
  }
}

function buildDisplayLabel(
  city: string,
  countryCode: string,
  countryNameHe: string,
  cityAccurate?: boolean,
): string {
  const cleanCity = (city || '').trim();
  if (cityAccurate === false || !cleanCity || cleanCity === 'המיקום שלי') {
    return countryNameHe || localizeCountryNameHe(countryCode);
  }
  return cleanCity;
}

function normalizeApiLocationContext(raw: unknown): ResolvedLocation | null {
  if (!raw || typeof raw !== 'object') return null;
  const root = raw as Record<string, unknown>;
  const locObj =
    root.location && typeof root.location === 'object'
      ? (root.location as Record<string, unknown>)
      : root;

  const countryCodeRaw =
    (typeof locObj.countryCode === 'string' && locObj.countryCode) ||
    (typeof locObj.country_code === 'string' && locObj.country_code) ||
    '';
  const countryCode = countryCodeRaw.trim().toUpperCase() || 'IL';
  const countryRaw =
    (typeof locObj.countryHe === 'string' && locObj.countryHe) ||
    (typeof locObj.countryNameHe === 'string' && locObj.countryNameHe) ||
    (typeof locObj.country === 'string' && locObj.country) ||
    (typeof locObj.country_name === 'string' && locObj.country_name) ||
    '';
  const country = localizeCountryNameHe(countryCode, countryRaw);

  const rawCity =
    (typeof locObj.cityHe === 'string' && locObj.cityHe.trim()) ||
    (typeof locObj.city === 'string' && locObj.city.trim()) ||
    '';
  const cityAccurate =
    typeof locObj.cityAccurate === 'boolean'
      ? locObj.cityAccurate
      : typeof locObj.hasCityPrecision === 'boolean'
        ? locObj.hasCityPrecision
        : Boolean(rawCity);

  const apiDisplayLabel =
    (typeof locObj.displayLabel === 'string' && locObj.displayLabel.trim()) ||
    (typeof root.displayLabel === 'string' && root.displayLabel.trim()) ||
    '';
  const displayLabel = apiDisplayLabel || buildDisplayLabel(rawCity, countryCode, country, cityAccurate);
  const city = cityAccurate && rawCity ? rawCity : displayLabel;

  const coordsObj =
    locObj.coords && typeof locObj.coords === 'object'
      ? (locObj.coords as Record<string, unknown>)
      : locObj;
  const latRaw = Number(coordsObj.lat ?? coordsObj.latitude);
  const lngRaw = Number(coordsObj.lng ?? coordsObj.lon ?? coordsObj.longitude);
  const hasValidCoords = Number.isFinite(latRaw) && Number.isFinite(lngRaw);

  const timeZone =
    (typeof locObj.timezone === 'string' && locObj.timezone.trim()) ||
    (typeof locObj.timeZone === 'string' && locObj.timeZone.trim()) ||
    (typeof root.timezone === 'string' && root.timezone.trim()) ||
    (countryCode === 'IL'
      ? 'Asia/Jerusalem'
      : (typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'Asia/Jerusalem'));

  const locale =
    (typeof locObj.locale === 'string' && locObj.locale.trim()) ||
    (countryCode === 'IL' ? 'he-IL' : (typeof navigator !== 'undefined' ? navigator.language : 'he-IL') || 'he-IL');

  const holidaysRaw =
    (root.holidays && typeof root.holidays === 'object' ? (root.holidays as Record<string, unknown>) : null) ||
    (locObj.holidays && typeof locObj.holidays === 'object' ? (locObj.holidays as Record<string, unknown>) : null);

  const holidays: LocationHolidays | undefined = holidaysRaw
    ? {
        nextHebrew: normalizeHolidayEntry(holidaysRaw.nextHebrew),
        nextLocal: normalizeHolidayEntry(holidaysRaw.nextLocal),
      }
    : undefined;

  return {
    city,
    displayLabel,
    cityAccurate,
    region:
      (typeof locObj.region === 'string' && locObj.region.trim()) ||
      country,
    country,
    countryCode,
    timeZone,
    locale,
    coords: hasValidCoords
      ? { lat: latRaw, lng: lngRaw }
      : countryCode === 'IL'
        ? DEFAULT_RESOLVED_LOCATION.coords
        : { lat: 40.7128, lng: -74.006 },
    holidays,
    source: 'ip',
  };
}

async function fetchWithTimeout(url: string, timeoutMs = 4500): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchLocationContextFromApi(force = false): Promise<ResolvedLocation | null> {
  if (!force) {
    const cachedSession = readSessionLocationContext();
    if (cachedSession) return cachedSession;
  }
  try {
    const res = await fetchWithTimeout('/api/location/context', 4500);
    if (!res.ok) return null;
    const raw = (await res.json()) as unknown;
    const normalized = normalizeApiLocationContext(raw);
    if (!normalized) return null;
    writeSessionLocationContext(normalized);
    return normalized;
  } catch {
    return null;
  }
}

export function getCachedLocation(): ResolvedLocation | null {
  const cached = readTtlCache<ResolvedLocation>(CACHE_KEY);
  if (cached?.value) {
    return {
      ...cached.value,
      displayLabel:
        cached.value.displayLabel ||
        buildDisplayLabel(
          cached.value.city,
          cached.value.countryCode,
          cached.value.country,
          cached.value.cityAccurate,
        ),
    };
  }
  return readSessionLocationContext();
}

export function persistLocation(loc: ResolvedLocation): void {
  writeTtlCache(CACHE_KEY, loc, loc.source === 'manual' || loc.source === 'gps' ? MANUAL_TTL_MS : IP_TTL_MS);
}

function normalizeCoordsToLocation(
  lat: number,
  lng: number,
  fallbackCity: string,
  fallbackRegion: string,
  fallbackCountry: string,
  countryCode: string,
  timeZone: string,
  source: 'ip' | 'gps',
): ResolvedLocation {
  const inIsrael =
    countryCode === 'IL' || (lat >= 29.4 && lat <= 33.4 && lng >= 34.2 && lng <= 35.9);
  const resolvedCode = inIsrael ? 'IL' : (countryCode || 'INTL').toUpperCase();
  const country = inIsrael ? 'ישראל' : localizeCountryNameHe(resolvedCode, fallbackCountry);
  const nearestIl = inIsrael ? findNearestIsraelCity(lat, lng) : null;
  const rawCity = nearestIl ? nearestIl.name : (fallbackCity || '').trim();
  const cityAccurate = Boolean(rawCity && rawCity !== 'המיקום שלי');
  const displayLabel = cityAccurate ? rawCity : country;
  return {
    city: displayLabel,
    displayLabel,
    cityAccurate,
    region: nearestIl ? nearestIl.region : fallbackRegion || country,
    country,
    countryCode: resolvedCode,
    timeZone:
      timeZone ||
      (inIsrael
        ? 'Asia/Jerusalem'
        : (typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'Asia/Jerusalem')) ||
      'Asia/Jerusalem',
    locale: inIsrael ? 'he-IL' : (typeof navigator !== 'undefined' ? navigator.language : 'he-IL') || 'he-IL',
    coords: { lat, lng },
    source,
  };
}

/**
 * Resilient location context pipeline:
 * 1) Fresh manual/GPS location override (if set by user)
 * 2) Backend GET /api/location/context (cached in sessionStorage for 15 minutes)
 * 3) Primary IP fallback: https://ipapi.co/json/
 * 4) Secondary IP fallback: https://get.geojs.io/v1/ip/geo.json
 * 5) Graceful default (ישראל / Asia/Jerusalem)
 */
export async function detectIpLocation(): Promise<ResolvedLocation> {
  const cached = readTtlCache<ResolvedLocation>(CACHE_KEY);
  if (cached && (cached.value.source === 'manual' || cached.value.source === 'gps')) {
    // Still quietly fetch backend holiday context if missing
    if (!cached.value.holidays) {
      const apiCtx = await fetchLocationContextFromApi(false);
      if (apiCtx?.holidays) {
        return {
          ...cached.value,
          displayLabel: cached.value.displayLabel || cached.value.city || cached.value.country,
          holidays: apiCtx.holidays,
        };
      }
    }
    return {
      ...cached.value,
      displayLabel: cached.value.displayLabel || cached.value.city || cached.value.country,
    };
  }

  // Tier 1: Server-side localized context (15-min sessionStorage cache)
  const apiContext = await fetchLocationContextFromApi(false);
  if (apiContext) {
    persistLocation(apiContext);
    return apiContext;
  }

  if (cached && !cached.isStale) {
    return {
      ...cached.value,
      displayLabel: cached.value.displayLabel || cached.value.city || cached.value.country,
    };
  }

  // Tier 2: ipapi.co fallback
  try {
    const res = await fetchWithTimeout('https://ipapi.co/json/', 4200);
    if (res.ok) {
      const data = (await res.json()) as {
        city?: string;
        region?: string;
        country_name?: string;
        country_code?: string;
        timezone?: string;
        latitude?: number;
        longitude?: number;
      };
      if (typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        const resolved = normalizeCoordsToLocation(
          data.latitude,
          data.longitude,
          data.city || '',
          data.region || '',
          data.country_name || '',
          data.country_code || '',
          data.timezone || '',
          'ip',
        );
        persistLocation(resolved);
        writeSessionLocationContext(resolved);
        return resolved;
      }
    }
  } catch {
    // Fall through to geojs fallback
  }

  // Tier 3: get.geojs.io fallback
  try {
    const res = await fetchWithTimeout('https://get.geojs.io/v1/ip/geo.json', 4200);
    if (res.ok) {
      const data = (await res.json()) as {
        city?: string;
        region?: string;
        country?: string;
        country_code?: string;
        timezone?: string;
        latitude?: string | number;
        longitude?: string | number;
      };
      const lat = typeof data.latitude === 'string' ? Number.parseFloat(data.latitude) : data.latitude;
      const lng = typeof data.longitude === 'string' ? Number.parseFloat(data.longitude) : data.longitude;
      if (typeof lat === 'number' && Number.isFinite(lat) && typeof lng === 'number' && Number.isFinite(lng)) {
        const resolved = normalizeCoordsToLocation(
          lat,
          lng,
          data.city || '',
          data.region || '',
          data.country || '',
          data.country_code || '',
          data.timezone || '',
          'ip',
        );
        persistLocation(resolved);
        writeSessionLocationContext(resolved);
        return resolved;
      }
    }
  } catch {
    // Fall through to cached or default
  }

  return cached?.value
    ? {
        ...cached.value,
        displayLabel: cached.value.displayLabel || cached.value.city || cached.value.country,
      }
    : DEFAULT_RESOLVED_LOCATION;
}

export function requestBrowserGpsLocation(): Promise<ResolvedLocation> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('הדפדפן לא תומך בזיהוי מיקום GPS.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const resolved = normalizeCoordsToLocation(
          pos.coords.latitude,
          pos.coords.longitude,
          'המיקום שלי',
          'מקומי',
          'עולמי',
          '',
          typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'Asia/Jerusalem',
          'gps',
        );
        persistLocation(resolved);
        resolve(resolved);
      },
      () => reject(new Error('לא אושרה גישה למיקום — ניתן לבחור עיר ידנית.')),
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 5 * 60_000 },
    );
  });
}

export function presetToLocation(preset: LocationPreset | string): ResolvedLocation {
  const found =
    typeof preset === 'string'
      ? LOCATION_PRESETS.find((p) => p.city === preset || p.id === preset)
      : preset;
  if (!found) {
    const customCity = typeof preset === 'string' ? preset.trim() : '';
    const custom: ResolvedLocation = {
      ...DEFAULT_RESOLVED_LOCATION,
      city: customCity || DEFAULT_RESOLVED_LOCATION.country,
      displayLabel: customCity || DEFAULT_RESOLVED_LOCATION.country,
      cityAccurate: Boolean(customCity),
      source: 'manual',
    };
    persistLocation(custom);
    return custom;
  }
  const next: ResolvedLocation = {
    city: found.city,
    displayLabel: found.city,
    cityAccurate: true,
    region: found.region,
    country: found.country,
    countryCode: found.countryCode,
    timeZone: found.timeZone,
    locale: found.locale,
    coords: { lat: found.lat, lng: found.lng },
    source: 'manual',
  };
  persistLocation(next);
  return next;
}
