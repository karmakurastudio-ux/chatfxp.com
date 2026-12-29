import { getDeviceTimeZone } from '../features/locale';
import { ISRAEL_ONLY_CITIES, WORLD_CITIES, type IsraelCity } from '../types/portal';
import { findNearestGlobalCity, findNearestIsraelCity } from '../utils/formatters';
import { clearTtlCache, readTtlCache, writeTtlCache } from './ttlCache';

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
  isAbroad?: boolean;
  searchAliases?: readonly string[];
}

function cityToPreset(c: IsraelCity, index: number): LocationPreset {
  const code = (c.countryCode || (c.isAbroad ? 'INTL' : 'IL')).toLowerCase();
  return {
    id: `${code}-${c.name}-${index}`,
    city: c.name,
    region: c.region,
    country: c.country || (c.isAbroad ? 'עולמי' : 'ישראל'),
    countryCode: c.countryCode || (c.isAbroad ? 'INTL' : 'IL'),
    timeZone: c.timeZone || 'Asia/Jerusalem',
    locale: 'he-IL',
    lat: c.lat,
    lng: c.lng,
    isAbroad: Boolean(c.isAbroad),
    searchAliases: c.searchAliases,
  };
}

export const ISRAEL_LOCATION_PRESETS: readonly LocationPreset[] = ISRAEL_ONLY_CITIES.map((c, idx) =>
  cityToPreset(c, idx),
);

export const WORLD_LOCATION_PRESETS: readonly LocationPreset[] = WORLD_CITIES.map((c, idx) =>
  cityToPreset(c, idx),
);

export const LOCATION_PRESETS: readonly LocationPreset[] = [
  ...ISRAEL_LOCATION_PRESETS,
  ...WORLD_LOCATION_PRESETS,
];

export const DEFAULT_RESOLVED_LOCATION: ResolvedLocation = {
  city: '',
  displayLabel: '',
  cityAccurate: false,
  region: '',
  country: '',
  countryCode: '',
  timeZone: getDeviceTimeZone(),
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
  HK: 'הונג קונג',
  TW: 'טאיוואן',
  KR: 'דרום קוריאה',
  SG: 'סינגפור',
  IN: 'הודו',
  PH: 'הפיליפינים',
  ID: 'אינדונזיה',
  MY: 'מלזיה',
  AU: 'אוסטרליה',
  NZ: 'ניו זילנד',
  ZA: 'דרום אפריקה',
  BR: 'ברזיל',
  AR: 'ארגנטינה',
  MX: 'מקסיקו',
  AE: 'איחוד האמירויות',
  CZ: 'צ׳כיה',
  HU: 'הונגריה',
  PL: 'פולין',
  PT: 'פורטוגל',
  IE: 'אירלנד',
  SE: 'שוודיה',
  NO: 'נורווגיה',
  DK: 'דנמרק',
  BE: 'בלגיה',
  RO: 'רומניה',
  BG: 'בולגריה',
  UA: 'אוקראינה',
  TR: 'טורקיה',
  GE: 'גאורגיה',
};

export function localizeCountryNameHe(countryCode?: string, fallbackName?: string): string {
  const code = (countryCode || '').trim().toUpperCase();
  if (code && COUNTRY_NAME_HE[code]) return COUNTRY_NAME_HE[code];
  if (code && /^[A-Z]{2}$/.test(code) && typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
    try {
      const display = new Intl.DisplayNames(['he'], { type: 'region' }).of(code);
      if (display && display !== code) return display;
    } catch {
      // Ignore invalid region codes
    }
  }
  return (fallbackName || '').trim() || 'עולמי';
}

export function findLocationPresetByName(nameOrId: string): LocationPreset | undefined {
  const q = (nameOrId || '').trim().toLowerCase();
  if (!q) return undefined;
  return LOCATION_PRESETS.find((p) => {
    if (p.id.toLowerCase() === q || p.city.toLowerCase() === q) return true;
    const baseName = p.city.split('-')[0].trim().toLowerCase();
    if (baseName && baseName === q) return true;
    if (p.searchAliases?.some((alias) => alias.toLowerCase() === q)) return true;
    return false;
  });
}

export function localizeCityNameHe(rawCity?: string, lat?: number, lng?: number): string {
  const clean = (rawCity || '').trim();
  if (clean) {
    const matched = findLocationPresetByName(clean);
    if (matched) return matched.city;
  }
  if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
    const { city, distanceKm } = findNearestGlobalCity(lat, lng);
    if (distanceKm <= 45) return city.name;
  }
  return clean;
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

  const coordsObj =
    locObj.coords && typeof locObj.coords === 'object'
      ? (locObj.coords as Record<string, unknown>)
      : locObj;
  const latRaw = Number(coordsObj.lat ?? coordsObj.latitude);
  const lngRaw = Number(coordsObj.lng ?? coordsObj.lon ?? coordsObj.longitude);
  const hasValidCoords = Number.isFinite(latRaw) && Number.isFinite(lngRaw);

  const rawCity =
    (typeof locObj.cityHe === 'string' && locObj.cityHe.trim()) ||
    (typeof locObj.city === 'string' && locObj.city.trim()) ||
    '';
  const localizedCity = localizeCityNameHe(
    rawCity,
    hasValidCoords ? latRaw : undefined,
    hasValidCoords ? lngRaw : undefined,
  );
  const cityAccurate =
    typeof locObj.cityAccurate === 'boolean'
      ? locObj.cityAccurate
      : typeof locObj.hasCityPrecision === 'boolean'
        ? locObj.hasCityPrecision
        : Boolean(localizedCity);

  const apiDisplayLabel =
    (typeof locObj.displayLabel === 'string' && locObj.displayLabel.trim()) ||
    (typeof root.displayLabel === 'string' && root.displayLabel.trim()) ||
    '';
  const displayLabel =
    localizeCityNameHe(apiDisplayLabel) ||
    buildDisplayLabel(localizedCity, countryCode, country, cityAccurate);
  const city = cityAccurate && localizedCity ? localizedCity : displayLabel;

  const matchedPreset = findLocationPresetByName(city);
  const timeZone =
    (typeof locObj.timezone === 'string' && locObj.timezone.trim()) ||
    (typeof locObj.timeZone === 'string' && locObj.timeZone.trim()) ||
    (typeof root.timezone === 'string' && root.timezone.trim()) ||
    matchedPreset?.timeZone ||
    (countryCode === 'IL' ? 'Asia/Jerusalem' : getDeviceTimeZone());

  const locale = 'he-IL';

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
      matchedPreset?.region ||
      country,
    country,
    countryCode,
    timeZone,
    locale,
    coords: hasValidCoords
      ? { lat: latRaw, lng: lngRaw }
      : matchedPreset
        ? { lat: matchedPreset.lat, lng: matchedPreset.lng }
        : DEFAULT_RESOLVED_LOCATION.coords,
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

export function clearStoredLocationOverride(): void {
  clearTtlCache(CACHE_KEY);
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.removeItem(SESSION_CONTEXT_KEY);
    } catch {
      // Ignore storage errors
    }
  }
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
    countryCode.toUpperCase() === 'IL' ||
    (!countryCode && lat >= 29.4 && lat <= 33.4 && lng >= 34.2 && lng <= 35.9);
  const nearestGlobal = findNearestGlobalCity(lat, lng);
  const nearestIl = inIsrael ? findNearestIsraelCity(lat, lng) : null;

  const resolvedCode = inIsrael
    ? 'IL'
    : (countryCode || (nearestGlobal.distanceKm <= 120 ? nearestGlobal.city.countryCode : '') || 'INTL').toUpperCase();
  const country = inIsrael
    ? 'ישראל'
    : localizeCountryNameHe(
        resolvedCode,
        fallbackCountry || (nearestGlobal.distanceKm <= 120 ? nearestGlobal.city.country : ''),
      );

  const cleanedFallback =
    fallbackCity && fallbackCity !== 'המיקום שלי' ? localizeCityNameHe(fallbackCity, lat, lng) : '';
  const rawCity =
    cleanedFallback ||
    (nearestIl
      ? nearestIl.name
      : nearestGlobal.distanceKm <= 120
        ? nearestGlobal.city.name
        : '');

  const cityAccurate = Boolean(rawCity);
  const displayLabel = cityAccurate ? rawCity : country;
  const matchedPreset = findLocationPresetByName(rawCity);

  return {
    city: displayLabel,
    displayLabel,
    cityAccurate,
    region:
      nearestIl?.region ||
      matchedPreset?.region ||
      fallbackRegion ||
      country,
    country,
    countryCode: resolvedCode,
    timeZone:
      timeZone ||
      matchedPreset?.timeZone ||
      (inIsrael ? 'Asia/Jerusalem' : getDeviceTimeZone()) ||
      getDeviceTimeZone(),
    locale: 'he-IL',
    coords: { lat, lng },
    source,
  };
}

/**
 * Reverse-geocode any coordinates on Earth into Hebrew locality & country names.
 * Uses BigDataCloud client reverse geocoder (CORS-friendly, free, Hebrew localized)
 * and falls back gracefully to our global Hebrew city catalog.
 */
async function reverseGeocodeCoordsHe(lat: number, lng: number): Promise<ResolvedLocation> {
  const browserTz = getDeviceTimeZone();
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
      lat.toFixed(4),
    )}&longitude=${encodeURIComponent(lng.toFixed(4))}&localityLanguage=he`;
    const res = await fetchWithTimeout(url, 4200);
    if (res.ok) {
      const data = (await res.json()) as {
        city?: string;
        locality?: string;
        principalSubdivision?: string;
        countryName?: string;
        countryCode?: string;
      };
      const code = (data.countryCode || '').trim().toUpperCase();
      const localityName = (data.city || data.locality || '').trim();
      const regionName = (data.principalSubdivision || '').trim();
      const countryName = localizeCountryNameHe(code, data.countryName);
      const matchedPreset = findLocationPresetByName(localityName);
      return normalizeCoordsToLocation(
        lat,
        lng,
        matchedPreset?.city || localityName,
        regionName || countryName,
        countryName,
        code,
        matchedPreset?.timeZone || browserTz,
        'gps',
      );
    }
  } catch {
    // Fall back to local global catalog
  }
  return normalizeCoordsToLocation(lat, lng, '', '', '', '', browserTz, 'gps');
}

/**
 * Global search for ANY city, town, settlement or village worldwide — in Hebrew or English.
 * Blends instant local Hebrew catalog matches with live Open-Meteo worldwide geocoding in Hebrew.
 */
export async function searchGlobalLocationsHe(
  query: string,
  options?: { includeRemote?: boolean },
): Promise<LocationPreset[]> {
  const clean = query.trim();
  const qLower = clean.toLowerCase();

  const localMatches = clean
    ? LOCATION_PRESETS.filter((p) => {
        if (p.city.toLowerCase().includes(qLower)) return true;
        if (p.country.toLowerCase().includes(qLower)) return true;
        if (p.region.toLowerCase().includes(qLower)) return true;
        if (p.searchAliases?.some((a) => a.toLowerCase().includes(qLower))) return true;
        return false;
      })
    : [...LOCATION_PRESETS];

  if (!clean || clean.length < 2 || options?.includeRemote === false) {
    return localMatches.slice(0, 24);
  }

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      clean,
    )}&count=8&language=he&format=json`;
    const res = await fetchWithTimeout(url, 3800);
    if (!res.ok) return localMatches.slice(0, 24);
    const json = (await res.json()) as {
      results?: Array<{
        id?: number;
        name?: string;
        admin1?: string;
        country?: string;
        country_code?: string;
        timezone?: string;
        latitude?: number;
        longitude?: number;
      }>;
    };
    const remoteItems: LocationPreset[] = [];
    for (const item of json.results || []) {
      const cityName = (item.name || '').trim();
      if (!cityName || typeof item.latitude !== 'number' || typeof item.longitude !== 'number') continue;
      const code = (item.country_code || 'INTL').toUpperCase();
      const countryHe = localizeCountryNameHe(code, item.country);
      const regionHe = (item.admin1 || countryHe).trim();
      const isAbroad = code !== 'IL';
      remoteItems.push({
        id: `geo-${item.id || `${code}-${cityName}-${item.latitude.toFixed(2)}`}`,
        city: cityName,
        region: regionHe,
        country: countryHe,
        countryCode: code,
        timeZone: item.timezone || (isAbroad ? 'UTC' : 'Asia/Jerusalem'),
        locale: 'he-IL',
        lat: item.latitude,
        lng: item.longitude,
        isAbroad,
      });
    }

    const seenKeys = new Set<string>();
    const merged: LocationPreset[] = [];
    for (const preset of [...localMatches, ...remoteItems]) {
      const key = `${preset.city.toLowerCase()}::${preset.countryCode.toLowerCase()}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      merged.push(preset);
    }
    return merged.slice(0, 24);
  } catch {
    return localMatches.slice(0, 24);
  }
}

/**
 * Resilient location context pipeline:
 * 1) Fresh manual/GPS location override (if set by user)
 * 2) Backend GET /api/location/context (cached in sessionStorage for 15 minutes)
 * 3) Primary IP fallback: https://ipapi.co/json/
 * 4) Secondary IP fallback: https://get.geojs.io/v1/ip/geo.json
 * 5) Graceful default (תל אביב-יפו / Asia/Jerusalem)
 */
export async function detectIpLocation(): Promise<ResolvedLocation> {
  const cached = readTtlCache<ResolvedLocation>(CACHE_KEY);
  if (cached && (cached.value.source === 'manual' || cached.value.source === 'gps')) {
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

/**
 * Clears any manual/GPS city override and re-detects visitor location via Auto (IP).
 */
export async function resetLocationToAutoIp(): Promise<ResolvedLocation> {
  clearStoredLocationOverride();
  const apiContext = await fetchLocationContextFromApi(true);
  if (apiContext) {
    persistLocation(apiContext);
    return apiContext;
  }
  return detectIpLocation();
}

export function requestBrowserGpsLocation(): Promise<ResolvedLocation> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('הדפדפן לא תומך בזיהוי מיקום GPS.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void reverseGeocodeCoordsHe(pos.coords.latitude, pos.coords.longitude).then((resolved) => {
          persistLocation(resolved);
          writeSessionLocationContext(resolved);
          resolve(resolved);
        });
      },
      () => reject(new Error('לא אושרה גישה למיקום — ניתן לחפש או לבחור כל עיר בעולם ידנית.')),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 5 * 60_000 },
    );
  });
}

export function presetToLocation(preset: LocationPreset | string): ResolvedLocation {
  const found = typeof preset === 'string' ? findLocationPresetByName(preset) : preset;
  if (!found) {
    const customCity = typeof preset === 'string' ? preset.trim() : '';
    const existing = getCachedLocation();
    const browserTz = getDeviceTimeZone();
    const custom: ResolvedLocation = {
      ...(existing || DEFAULT_RESOLVED_LOCATION),
      city: customCity || DEFAULT_RESOLVED_LOCATION.city,
      displayLabel: customCity || DEFAULT_RESOLVED_LOCATION.city,
      cityAccurate: Boolean(customCity),
      timeZone: existing?.timeZone || browserTz,
      locale: 'he-IL',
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
    locale: found.locale || 'he-IL',
    coords: { lat: found.lat, lng: found.lng },
    source: 'manual',
  };
  persistLocation(next);
  return next;
}
