import {
  LOCALE_CHANGE_EVENT,
  LOCALE_STORAGE_KEY,
  getLocaleProfile,
  isValidLocaleRegion,
  type LocaleRegionId,
  type LocaleRegionProfile,
} from './localeConfig';

function detectDefaultRegionFromBrowser(): LocaleRegionId {
  if (typeof window === 'undefined') return 'IL';
  try {
    const params = new URLSearchParams(window.location.search);
    const paramRegion = (params.get('region') || params.get('locale') || '').trim().toUpperCase();
    if (paramRegion === 'US' || paramRegion === 'EN-US') return 'US';
    if (paramRegion === 'IL' || paramRegion === 'HE-IL') return 'IL';

    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isValidLocaleRegion(saved)) return saved;
  } catch {
    // Ignore storage/URL access errors in restricted environments
  }
  return 'IL';
}

export function loadActiveLocaleRegion(): LocaleRegionId {
  return detectDefaultRegionFromBrowser();
}

export function persistLocaleRegion(region: LocaleRegionId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, region);
    window.dispatchEvent(new CustomEvent<LocaleRegionId>(LOCALE_CHANGE_EVENT, { detail: region }));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatCurrencyForRegion(
  amount: number,
  region: LocaleRegionId = loadActiveLocaleRegion(),
): string {
  const profile = getLocaleProfile(region);
  if (!Number.isFinite(amount)) return `${profile.currencySymbol}--`;
  try {
    return new Intl.NumberFormat(profile.bcp47, {
      style: 'currency',
      currency: profile.currencyCode,
      maximumFractionDigits: Math.abs(amount) >= 100 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${profile.currencySymbol}${Math.round(amount)}`;
  }
}

export function formatTemperatureForRegion(
  tempC: number | null | undefined,
  region: LocaleRegionId = loadActiveLocaleRegion(),
): string {
  if (typeof tempC !== 'number' || !Number.isFinite(tempC)) return '--';
  const profile = getLocaleProfile(region);
  if (profile.temperatureUnit === 'F') {
    const tempF = Math.round((tempC * 9) / 5 + 32);
    return `${tempF}°F`;
  }
  return `${Math.round(tempC)}°C`;
}

export function formatClockForRegion(
  date: Date,
  region: LocaleRegionId = loadActiveLocaleRegion(),
  timeZoneOverride?: string,
): string {
  const profile: LocaleRegionProfile = getLocaleProfile(region);
  const timeZone = timeZoneOverride || profile.defaultTimeZone;
  try {
    return new Intl.DateTimeFormat(profile.bcp47, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: profile.clockFormat === '12h',
      timeZone,
    }).format(date);
  } catch {
    return date.toTimeString().slice(0, 5);
  }
}

export function formatDateForRegion(
  date: Date,
  region: LocaleRegionId = loadActiveLocaleRegion(),
  timeZoneOverride?: string,
): string {
  const profile = getLocaleProfile(region);
  const timeZone = timeZoneOverride || profile.defaultTimeZone;
  try {
    return new Intl.DateTimeFormat(profile.bcp47, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone,
    }).format(date);
  } catch {
    return date.toLocaleDateString(profile.bcp47);
  }
}

export function formatNumberForRegion(
  value: number,
  region: LocaleRegionId = loadActiveLocaleRegion(),
): string {
  const profile = getLocaleProfile(region);
  if (!Number.isFinite(value)) return '0';
  try {
    return new Intl.NumberFormat(profile.bcp47).format(value);
  } catch {
    return String(value);
  }
}
