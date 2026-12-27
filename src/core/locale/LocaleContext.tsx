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
  getRegionPack,
  type RegionCode,
  type RegionFeatureFlags,
  type RegionPack,
  type RegionStrings,
} from '../../config/regions';

export type GlobalIsraeliHubId =
  | 'all'
  | 'tlv'
  | 'la'
  | 'nyc'
  | 'london'
  | 'berlin'
  | 'thailand';

export interface GlobalIsraeliHubMeta {
  id: GlobalIsraeliHubId;
  labelHe: string;
  shortHe: string;
  cityAliases: readonly string[];
}

export const GLOBAL_HUB_STORAGE_KEY = 'chatfxp_global_hub_v1';

export const GLOBAL_ISRAELI_HUBS: readonly GlobalIsraeliHubMeta[] = [
  {
    id: 'all',
    labelHe: 'הכל (גלובלי)',
    shortHe: 'הכל',
    cityAliases: [],
  },
  {
    id: 'tlv',
    labelHe: 'תל אביב והמרכז',
    shortHe: 'תל אביב',
    cityAliases: [
      'תל אביב',
      'תל אביב-יפו',
      'רמת גן',
      'גבעתיים',
      'הרצליה',
      'ראשון לציון',
      'כפר סבא',
      'פתח תקווה',
      'נתניה',
      'חיפה',
      'ירושלים',
      'באר שבע',
      'אילת',
      'רעננה',
      'חולון',
      'מודיעין',
      'ישראל',
    ],
  },
  {
    id: 'la',
    labelHe: 'לוס אנג׳לס',
    shortHe: 'לוס אנג׳לס',
    cityAliases: [
      'לוס אנג׳לס',
      "לוס אנג'לס",
      'los angeles',
      'la',
      'וואלי',
      'ווסטווד',
      'בוורלי הילס',
      'סנטה מוניקה',
    ],
  },
  {
    id: 'nyc',
    labelHe: 'ניו יורק',
    shortHe: 'ניו יורק',
    cityAliases: ['ניו יורק', 'ברוקלין', 'מנהטן', 'new york', 'nyc', 'קווינס'],
  },
  {
    id: 'london',
    labelHe: 'לונדון',
    shortHe: 'לונדון',
    cityAliases: ['לונדון', 'london', 'גולדרס גרין', 'שורדיץ׳'],
  },
  {
    id: 'berlin',
    labelHe: 'ברלין',
    shortHe: 'ברלין',
    cityAliases: ['ברלין', 'berlin', 'מיטה', 'קרויצברג', 'נוי קלן'],
  },
  {
    id: 'thailand',
    labelHe: 'תאילנד',
    shortHe: 'תאילנד',
    cityAliases: ['תאילנד', 'בנגקוק', 'קופנגן', 'צ׳אנג מאי', 'פוקט', 'קו טאו', 'thailand', 'bangkok'],
  },
] as const;

const VALID_HUB_IDS = new Set<GlobalIsraeliHubId>(GLOBAL_ISRAELI_HUBS.map((h) => h.id));

export function detectDeviceTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && typeof tz === 'string') return tz;
  } catch {
    // Fallback below
  }
  return 'Asia/Jerusalem';
}

function loadInitialHub(): GlobalIsraeliHubId {
  if (typeof window === 'undefined') return 'all';
  try {
    const saved = window.localStorage.getItem(GLOBAL_HUB_STORAGE_KEY) as GlobalIsraeliHubId | null;
    if (saved && VALID_HUB_IDS.has(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'all';
}

export function matchesGlobalIsraeliHub(
  hubId: GlobalIsraeliHubId,
  city?: string | null,
  explicitHubId?: GlobalIsraeliHubId,
): boolean {
  if (hubId === 'all') return true;
  if (explicitHubId && explicitHubId === hubId) return true;
  const normalizedCity = (city || '').trim().toLowerCase();
  if (!normalizedCity) return false;
  const meta = GLOBAL_ISRAELI_HUBS.find((h) => h.id === hubId);
  if (!meta) return true;
  return meta.cityAliases.some((alias) => normalizedCity.includes(alias.toLowerCase()));
}

export interface LocaleContextValue {
  region: RegionPack;
  regionCode: RegionCode;
  availableRegions: readonly RegionPack[];
  dir: 'rtl' | 'ltr';
  lang: string;
  locale: string;
  timeZone: string;
  userTimezone: string;
  activeHub: GlobalIsraeliHubId;
  activeHubMeta: GlobalIsraeliHubMeta;
  globalHubs: readonly GlobalIsraeliHubMeta[];
  setActiveHub: (hub: GlobalIsraeliHubId) => void;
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
  // Hebrew-only RTL UI for global Israelis; device timezone always reflects user's real clock
  const region = useMemo(() => getRegionPack('IL'), []);
  const userTimezone = useMemo(() => detectDeviceTimezone(), []);
  const [activeHub, setActiveHubState] = useState<GlobalIsraeliHubId>(loadInitialHub);

  const activeHubMeta = useMemo(
    () => GLOBAL_ISRAELI_HUBS.find((h) => h.id === activeHub) || GLOBAL_ISRAELI_HUBS[0],
    [activeHub],
  );

  const setActiveHub = useCallback((next: GlobalIsraeliHubId) => {
    const safeNext: GlobalIsraeliHubId = VALID_HUB_IDS.has(next) ? next : 'all';
    setActiveHubState(safeNext);
    try {
      window.localStorage.setItem(GLOBAL_HUB_STORAGE_KEY, safeNext);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Backwards-compatible no-ops (Hebrew-only UI; no English UI flip)
  const setRegionCode = useCallback((_code: RegionCode) => undefined, []);
  const toggleRegion = useCallback(() => undefined, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'he-IL';
    document.documentElement.dataset.region = 'IL';
    document.documentElement.dataset.hub = activeHub;
  }, [activeHub]);

  const formatCurrency = useCallback(
    (amount: number) => {
      if (!Number.isFinite(amount) || amount <= 0) {
        return 'למסירה / גמיש';
      }
      try {
        return new Intl.NumberFormat('he-IL', {
          style: 'currency',
          currency: 'ILS',
          maximumFractionDigits: 0,
        }).format(amount);
      } catch {
        return `₪${Math.round(amount).toLocaleString()}`;
      }
    },
    [],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({
      region,
      regionCode: 'IL',
      availableRegions: AVAILABLE_REGIONS,
      dir: 'rtl',
      lang: 'he',
      locale: 'he-IL',
      timeZone: userTimezone,
      userTimezone,
      activeHub,
      activeHubMeta,
      globalHubs: GLOBAL_ISRAELI_HUBS,
      setActiveHub,
      currency: 'ILS',
      currencySymbol: '₪',
      features: region.features,
      t: region.strings,
      setRegionCode,
      toggleRegion,
      formatCurrency,
    }),
    [
      region,
      userTimezone,
      activeHub,
      activeHubMeta,
      setActiveHub,
      setRegionCode,
      toggleRegion,
      formatCurrency,
    ],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    const fallback = getRegionPack('IL');
    const tz = detectDeviceTimezone();
    return {
      region: fallback,
      regionCode: 'IL',
      availableRegions: AVAILABLE_REGIONS,
      dir: 'rtl',
      lang: 'he',
      locale: 'he-IL',
      timeZone: tz,
      userTimezone: tz,
      activeHub: 'all',
      activeHubMeta: GLOBAL_ISRAELI_HUBS[0],
      globalHubs: GLOBAL_ISRAELI_HUBS,
      setActiveHub: () => undefined,
      currency: 'ILS',
      currencySymbol: '₪',
      features: fallback.features,
      t: fallback.strings,
      setRegionCode: () => undefined,
      toggleRegion: () => undefined,
      formatCurrency: (n) => `₪${Math.round(n)}`,
    };
  }
  return ctx;
}
