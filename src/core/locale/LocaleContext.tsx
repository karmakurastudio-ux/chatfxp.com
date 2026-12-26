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
  AVAILABLE_REGIONS,
  detectInitialRegionCode,
  getRegionPack,
  REGION_STORAGE_KEY,
  type RegionCode,
  type RegionFeatureFlags,
  type RegionPack,
  type RegionStrings,
} from '../../config/regions';

export interface LocaleContextValue {
  region: RegionPack;
  regionCode: RegionCode;
  availableRegions: readonly RegionPack[];
  dir: 'rtl' | 'ltr';
  lang: string;
  locale: string;
  timeZone: string;
  currency: 'ILS' | 'USD';
  currencySymbol: string;
  features: RegionFeatureFlags;
  t: RegionStrings;
  setRegionCode: (code: RegionCode) => void;
  toggleRegion: () => void;
  formatCurrency: (amount: number) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [regionCode, setRegionCodeState] = useState<RegionCode>(detectInitialRegionCode);
  const region = useMemo(() => getRegionPack(regionCode), [regionCode]);

  const setRegionCode = useCallback((next: RegionCode) => {
    setRegionCodeState(next);
    try {
      window.localStorage.setItem(REGION_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleRegion = useCallback(() => {
    setRegionCode(regionCode === 'IL' ? 'US' : 'IL');
  }, [regionCode, setRegionCode]);

  // Synchronize <html dir> & <html lang> whenever the active RegionPack changes
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dir = region.dir;
    document.documentElement.lang = region.locale;
    document.documentElement.dataset.region = region.code;
  }, [region]);

  const formatCurrency = useCallback(
    (amount: number) => {
      if (!Number.isFinite(amount) || amount <= 0) {
        return region.language === 'he' ? 'למסירה / גמיש' : 'Free / Negotiable';
      }
      try {
        return new Intl.NumberFormat(region.locale, {
          style: 'currency',
          currency: region.currency,
          maximumFractionDigits: 0,
        }).format(amount);
      } catch {
        return `${region.currencySymbol}${Math.round(amount).toLocaleString()}`;
      }
    },
    [region],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({
      region,
      regionCode,
      availableRegions: AVAILABLE_REGIONS,
      dir: region.dir,
      lang: region.language,
      locale: region.locale,
      timeZone: region.timeZone,
      currency: region.currency,
      currencySymbol: region.currencySymbol,
      features: region.features,
      t: region.strings,
      setRegionCode,
      toggleRegion,
      formatCurrency,
    }),
    [region, regionCode, setRegionCode, toggleRegion, formatCurrency],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    // Graceful fallback so standalone components / tests never crash outside provider
    const fallback = getRegionPack('IL');
    return {
      region: fallback,
      regionCode: 'IL',
      availableRegions: AVAILABLE_REGIONS,
      dir: fallback.dir,
      lang: fallback.language,
      locale: fallback.locale,
      timeZone: fallback.timeZone,
      currency: fallback.currency,
      currencySymbol: fallback.currencySymbol,
      features: fallback.features,
      t: fallback.strings,
      setRegionCode: () => undefined,
      toggleRegion: () => undefined,
      formatCurrency: (n) => `${fallback.currencySymbol}${Math.round(n)}`,
    };
  }
  return ctx;
}
