export type LocaleRegionId = 'IL' | 'US';
export type TemperatureUnit = 'C' | 'F';
export type ClockFormat = '24h' | '12h';
export type CurrencyCode = 'ILS' | 'USD';

export interface LocaleRegionProfile {
  id: LocaleRegionId;
  labelHe: string;
  labelEn: string;
  shortLabel: string;
  flag: string;
  bcp47: string;
  defaultLang: 'he' | 'en';
  dir: 'rtl' | 'ltr';
  defaultTimeZone: string;
  defaultCity: string;
  defaultCountry: string;
  defaultCoords: { lat: number; lng: number };
  currencyCode: CurrencyCode;
  currencySymbol: string;
  temperatureUnit: TemperatureUnit;
  clockFormat: ClockFormat;
  defaultNewsRegion: 'il' | 'global';
  defaultMarketBenchmarks: readonly string[];
  defaultPhonePrefix: string;
}

export const LOCALE_REGION_PROFILES: Record<LocaleRegionId, LocaleRegionProfile> = {
  IL: {
    id: 'IL',
    labelHe: 'ישראל (עברית · ₪ · °C)',
    labelEn: 'Israel (Hebrew · ₪ · °C)',
    shortLabel: 'IL',
    flag: '🇮🇱',
    bcp47: 'he-IL',
    defaultLang: 'he',
    dir: 'rtl',
    defaultTimeZone: 'Asia/Jerusalem',
    defaultCity: 'תל אביב',
    defaultCountry: 'ישראל',
    defaultCoords: { lat: 32.0853, lng: 34.7818 },
    currencyCode: 'ILS',
    currencySymbol: '₪',
    temperatureUnit: 'C',
    clockFormat: '24h',
    defaultNewsRegion: 'il',
    defaultMarketBenchmarks: ['^TA125.TA', 'ILS=X', 'BTC-USD', 'NVDA'],
    defaultPhonePrefix: '+972',
  },
  US: {
    id: 'US',
    labelHe: 'ארה״ב (אנגלית · $ · °F)',
    labelEn: 'United States (English · $ · °F)',
    shortLabel: 'US',
    flag: '🇺🇸',
    bcp47: 'en-US',
    defaultLang: 'en',
    dir: 'ltr',
    defaultTimeZone: 'America/New_York',
    defaultCity: 'New York',
    defaultCountry: 'United States',
    defaultCoords: { lat: 40.7128, lng: -74.006 },
    currencyCode: 'USD',
    currencySymbol: '$',
    temperatureUnit: 'F',
    clockFormat: '12h',
    defaultNewsRegion: 'global',
    defaultMarketBenchmarks: ['^GSPC', '^IXIC', 'BTC-USD', 'AAPL'],
    defaultPhonePrefix: '+1',
  },
};

export const LOCALE_REGION_LIST: readonly LocaleRegionProfile[] = [
  LOCALE_REGION_PROFILES.IL,
  LOCALE_REGION_PROFILES.US,
];

export const LOCALE_STORAGE_KEY = 'chatfxp-locale-region-v2';
export const LOCALE_CHANGE_EVENT = 'chatfxp:locale-region-change';

export function isValidLocaleRegion(value: unknown): value is LocaleRegionId {
  return value === 'IL' || value === 'US';
}

export function getLocaleProfile(region: LocaleRegionId): LocaleRegionProfile {
  return LOCALE_REGION_PROFILES[region] || LOCALE_REGION_PROFILES.IL;
}
