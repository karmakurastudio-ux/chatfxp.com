import type { Timestamp } from 'firebase/firestore';
import {
  formatCurrencyForRegion,
  getDeviceTimeZone,
  type LocaleRegionId,
} from '../features/locale';
import { ISRAEL_CITIES, ISRAEL_ONLY_CITIES, type IsraelCity } from '../types/portal';

export interface FormatLocaleOptions {
  locale?: string;
  timeZone?: string;
}

export function formatHebrewTimeAgo(
  value?: Timestamp | string | Date | null,
  options?: FormatLocaleOptions,
): string {
  if (!value) return 'עכשיו';
  let date: Date;
  if (typeof value === 'string') {
    date = new Date(value);
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    date = value.toDate();
  } else {
    return 'עכשיו';
  }

  if (Number.isNaN(date.getTime())) return 'עכשיו';
  const locale = options?.locale || 'he-IL';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'עכשיו';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `לפני ${diffMin} דק׳`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `לפני ${diffHr} שע׳`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `לפני ${diffDay} ימים`;
  try {
    return date.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
      timeZone: options?.timeZone || getDeviceTimeZone(),
    });
  } catch {
    return date.toLocaleDateString('he-IL', { day: 'numeric', month: 'short' });
  }
}

export function formatLocalDateTime(
  value?: Timestamp | string | Date | null,
  options?: FormatLocaleOptions,
): string {
  if (!value) return '';
  const date =
    typeof value === 'string'
      ? new Date(value)
      : value instanceof Date
        ? value
        : typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function'
          ? value.toDate()
          : null;
  if (!date || Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(options?.locale || 'he-IL', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: options?.timeZone || getDeviceTimeZone(),
    }).format(date);
  } catch {
    return date.toLocaleString('he-IL');
  }
}

export function formatLocalNumber(value: number, locale = 'he-IL'): string {
  try {
    return new Intl.NumberFormat(locale).format(value);
  } catch {
    return value.toLocaleString('he-IL');
  }
}

export function formatCurrency(price: number, region?: LocaleRegionId): string {
  if (!price || price <= 0) return region === 'US' ? 'Free / Negotiable' : 'למסירה / גמיש';
  return formatCurrencyForRegion(price, region);
}

export function formatShekels(price: number): string {
  if (!price || price <= 0) return 'למסירה / גמיש';
  return `₪${price.toLocaleString('he-IL')}`;
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function findNearestIsraelCity(lat: number, lng: number): IsraelCity {
  let nearest = ISRAEL_ONLY_CITIES[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const city of ISRAEL_ONLY_CITIES) {
    const dist = haversineKm(lat, lng, city.lat, city.lng);
    if (dist < bestDist) {
      bestDist = dist;
      nearest = city;
    }
  }
  return nearest;
}

export function findNearestGlobalCity(
  lat: number,
  lng: number,
): { city: IsraelCity; distanceKm: number } {
  let nearest = ISRAEL_CITIES[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const city of ISRAEL_CITIES) {
    const dist = haversineKm(lat, lng, city.lat, city.lng);
    if (dist < bestDist) {
      bestDist = dist;
      nearest = city;
    }
  }
  return { city: nearest, distanceKm: bestDist };
}

export function distanceBetweenCitiesKm(cityA: string, cityB: string): number | null {
  const a = ISRAEL_CITIES.find((c) => c.name === cityA);
  const b = ISRAEL_CITIES.find((c) => c.name === cityB);
  if (!a || !b) return null;
  return haversineKm(a.lat, a.lng, b.lat, b.lng);
}

export function isSafeMediaUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/')) return true;
  if (url.startsWith('/api/gifs/card?') && !url.includes('..')) return true;
  if (/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(url)) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function clampText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function sanitizeHandle(value: string, fallback: string): string {
  const cleaned = value
    .trim()
    .replace(/[^a-zA-Z0-9_\u0590-\u05FF-]/g, '_')
    .slice(0, 32);
  return cleaned.length >= 2 ? cleaned : fallback;
}

/**
 * Produces a deterministic ASCII-safe Firestore document ID for a @handle
 * (case-insensitive for Latin letters, hex-encoded for Hebrew letters)
 * so two users can never claim the same handle.
 */
export function normalizeHandleKey(handle: string): string {
  const lowered = handle.trim().toLowerCase().slice(0, 32);
  let out = '';
  for (const ch of lowered) {
    if (/^[a-z0-9_-]$/.test(ch)) {
      out += ch;
    } else {
      out += `u${ch.codePointAt(0)?.toString(16) || '0'}`;
    }
  }
  const safe = out.replace(/[^a-z0-9_-]/g, '_').slice(0, 96);
  return safe.length >= 2 ? safe : `h_${safe || 'user'}`;
}
