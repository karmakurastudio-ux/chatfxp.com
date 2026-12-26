import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  LOCALE_CHANGE_EVENT,
  LOCALE_REGION_LIST,
  getLocaleProfile,
  isValidLocaleRegion,
  type LocaleRegionId,
  type LocaleRegionProfile,
} from './localeConfig';
import {
  formatClockForRegion,
  formatCurrencyForRegion,
  formatDateForRegion,
  formatNumberForRegion,
  formatTemperatureForRegion,
  loadActiveLocaleRegion,
  persistLocaleRegion,
} from './localeStore';

export interface LocaleContextValue {
  region: LocaleRegionId;
  profile: LocaleRegionProfile;
  regions: readonly LocaleRegionProfile[];
  setRegion: (next: LocaleRegionId) => void;
  toggleRegion: () => void;
  formatCurrency: (amount: number) => string;
  formatTemp: (tempC: number | null | undefined) => string;
  formatClock: (date: Date, timeZoneOverride?: string) => string;
  formatDate: (date: Date, timeZoneOverride?: string) => string;
  formatNumber: (value: number) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [region, setRegionState] = useState<LocaleRegionId>(loadActiveLocaleRegion);

  useEffect(() => {
    const onRegionEvent = (ev: Event) => {
      const next = (ev as CustomEvent<LocaleRegionId>).detail;
      if (isValidLocaleRegion(next)) {
        setRegionState(next);
      }
    };
    window.addEventListener(LOCALE_CHANGE_EVENT, onRegionEvent);
    return () => window.removeEventListener(LOCALE_CHANGE_EVENT, onRegionEvent);
  }, []);

  const setRegion = useCallback((next: LocaleRegionId) => {
    setRegionState(next);
    persistLocaleRegion(next);
  }, []);

  const toggleRegion = useCallback(() => {
    setRegionState((curr) => {
      const next: LocaleRegionId = curr === 'IL' ? 'US' : 'IL';
      persistLocaleRegion(next);
      return next;
    });
  }, []);

  const profile = useMemo(() => getLocaleProfile(region), [region]);

  const value = useMemo<LocaleContextValue>(
    () => ({
      region,
      profile,
      regions: LOCALE_REGION_LIST,
      setRegion,
      toggleRegion,
      formatCurrency: (amount: number) => formatCurrencyForRegion(amount, region),
      formatTemp: (tempC: number | null | undefined) => formatTemperatureForRegion(tempC, region),
      formatClock: (date: Date, tz?: string) => formatClockForRegion(date, region, tz),
      formatDate: (date: Date, tz?: string) => formatDateForRegion(date, region, tz),
      formatNumber: (v: number) => formatNumberForRegion(v, region),
    }),
    [profile, region, setRegion, toggleRegion],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    const fallbackRegion = loadActiveLocaleRegion();
    const profile = getLocaleProfile(fallbackRegion);
    return {
      region: fallbackRegion,
      profile,
      regions: LOCALE_REGION_LIST,
      setRegion: persistLocaleRegion,
      toggleRegion: () => persistLocaleRegion(fallbackRegion === 'IL' ? 'US' : 'IL'),
      formatCurrency: (amount: number) => formatCurrencyForRegion(amount, fallbackRegion),
      formatTemp: (tempC: number | null | undefined) =>
        formatTemperatureForRegion(tempC, fallbackRegion),
      formatClock: (date: Date, tz?: string) => formatClockForRegion(date, fallbackRegion, tz),
      formatDate: (date: Date, tz?: string) => formatDateForRegion(date, fallbackRegion, tz),
      formatNumber: (v: number) => formatNumberForRegion(v, fallbackRegion),
    };
  }
  return ctx;
}
