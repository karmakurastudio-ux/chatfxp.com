import { ISRAEL_CITIES } from '../types/portal';
import { findNearestIsraelCity } from '../utils/formatters';
import { readTtlCache, writeTtlCache } from './ttlCache';

export interface ResolvedLocation {
  city: string;
  region: string;
  country: string;
  countryCode: string;
  timeZone: string;
  locale: string;
  coords: { lat: number; lng: number };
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
    country: 'ארה״ב',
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
    country: 'ארה״ב',
    countryCode: 'US',
    timeZone: 'America/Los_Angeles',
    locale: 'en-US',
    lat: 34.0522,
    lng: -118.2437,
  },
];

export const DEFAULT_RESOLVED_LOCATION: ResolvedLocation = {
  city: 'תל אביב-יפו',
  region: 'תל אביב והמרכז',
  country: 'ישראל',
  countryCode: 'IL',
  timeZone: 'Asia/Jerusalem',
  locale: 'he-IL',
  coords: { lat: 32.0853, lng: 34.7818 },
  source: 'default',
};

const CACHE_KEY = 'resolved-location';
const IP_TTL_MS = 30 * 60_000;
const MANUAL_TTL_MS = 30 * 24 * 60 * 60_000;

async function fetchWithTimeout(url: string, timeoutMs = 4500): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export function getCachedLocation(): ResolvedLocation | null {
  const cached = readTtlCache<ResolvedLocation>(CACHE_KEY);
  return cached?.value || null;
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
  const nearestIl = inIsrael ? findNearestIsraelCity(lat, lng) : null;
  return {
    city: nearestIl ? nearestIl.name : fallbackCity || DEFAULT_RESOLVED_LOCATION.city,
    region: nearestIl ? nearestIl.region : fallbackRegion || DEFAULT_RESOLVED_LOCATION.region,
    country: inIsrael ? 'ישראל' : fallbackCountry || DEFAULT_RESOLVED_LOCATION.country,
    countryCode: inIsrael ? 'IL' : countryCode || 'INTL',
    timeZone:
      timeZone ||
      (typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'Asia/Jerusalem') ||
      'Asia/Jerusalem',
    locale: inIsrael ? 'he-IL' : (typeof navigator !== 'undefined' ? navigator.language : 'he-IL') || 'he-IL',
    coords: { lat, lng },
    source,
  };
}

/**
 * Resilient IP geolocation pipeline:
 * 1) TTL-cached manual/GPS/fresh-IP location
 * 2) Primary: https://ipapi.co/json/
 * 3) Fallback: https://get.geojs.io/v1/ip/geo.json
 * 4) Graceful default (Tel Aviv / Asia/Jerusalem)
 */
export async function detectIpLocation(): Promise<ResolvedLocation> {
  const cached = readTtlCache<ResolvedLocation>(CACHE_KEY);
  if (cached && (cached.value.source === 'manual' || cached.value.source === 'gps' || !cached.isStale)) {
    return cached.value;
  }

  // Primary provider: ipapi.co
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
        return resolved;
      }
    }
  } catch {
    // Fall through to geojs fallback
  }

  // Fallback provider: get.geojs.io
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
        return resolved;
      }
    }
  } catch {
    // Fall through to cached or default
  }

  return cached?.value || DEFAULT_RESOLVED_LOCATION;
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
    const custom: ResolvedLocation = {
      ...DEFAULT_RESOLVED_LOCATION,
      city: typeof preset === 'string' ? preset : DEFAULT_RESOLVED_LOCATION.city,
      source: 'manual',
    };
    persistLocation(custom);
    return custom;
  }
  const next: ResolvedLocation = {
    city: found.city,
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
