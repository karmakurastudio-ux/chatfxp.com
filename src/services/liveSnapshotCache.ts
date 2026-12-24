import type {
  BrokerCategory,
  BrokerFeedItem,
  BrokerForecastPayload,
  BrokerMarketQuote,
} from '../server/googleDataBroker';
import {
  fetchAirportBoard,
  type AirportBoardResponse,
  type AirportIataCode,
} from './airportBoardService';
import {
  FALLBACK_CRYPTO_QUOTES,
  FALLBACK_STOCK_QUOTES,
} from './marketsService';

export interface SnapshotEntry<T> {
  data: T;
  updatedAt: number;
}

export interface MarketsSnapshotData {
  quotes: BrokerMarketQuote[];
  noteHe: string;
}

export interface NextLaunchInfo {
  name: string;
  provider: string;
  netIso: string;
  padLocation: string;
  missionSummary: string;
  webcastUrl: string;
}

export interface ElaborationPrefetchParams {
  cityHe: string;
  coords: { lat: number; lng: number } | null;
  destLabelHe: string;
  destCoords: { lat: number; lng: number };
  airportIata?: AirportIataCode;
  brokerCategory?: BrokerCategory;
}

export const FORECAST_STALE_MS = 5 * 60 * 1000;
export const MARKETS_STALE_MS = 3 * 60 * 1000;
export const BROKER_STALE_MS = 4 * 60 * 1000;
export const LAUNCH_STALE_MS = 15 * 60 * 1000;
export const AIRPORT_STALE_MS = 5 * 60 * 1000;

const STORAGE_PREFIX = 'chatfxp_live_snap_v1:';
const memoryCache = new Map<string, SnapshotEntry<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();

export const DEFAULT_NEXT_LAUNCH: NextLaunchInfo = {
  name: 'SpaceX Falcon 9 · Starlink Mission',
  provider: 'SpaceX',
  netIso: new Date(Date.now() + 1000 * 60 * 60 * 14 + 1000 * 60 * 27).toISOString(),
  padLocation: 'Cape Canaveral / Vandenberg',
  missionSummary: 'שיגור משימת לוויינים למסלול נמוך כולל נחיתה אנכית של השלב הראשון.',
  webcastUrl: 'https://www.youtube.com/watch?v=21X5lGlDOfg',
};

function sanitizeCityKey(cityHe?: string | null): string {
  const clean = (cityHe || 'תל אביב-יפו').trim();
  return clean || 'תל אביב-יפו';
}

export function forecastCacheKey(cityHe?: string | null): string {
  return `forecast:${sanitizeCityKey(cityHe)}`;
}

export function marketsCacheKey(): string {
  return 'markets';
}

export function brokerCacheKey(category: BrokerCategory, cityHe?: string | null): string {
  return `broker:${category}:${sanitizeCityKey(cityHe)}`;
}

export function nextLaunchCacheKey(): string {
  return 'next_launch';
}

export function airportCacheKey(iata: AirportIataCode): string {
  return `airport:${iata}`;
}

export function readSnapshot<T>(key: string): SnapshotEntry<T> | null {
  const fromMem = memoryCache.get(key) as SnapshotEntry<T> | undefined;
  if (fromMem && typeof fromMem.updatedAt === 'number' && fromMem.data !== undefined) {
    return fromMem;
  }
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SnapshotEntry<T>>;
    if (!parsed || typeof parsed.updatedAt !== 'number' || parsed.data === undefined) {
      return null;
    }
    const entry: SnapshotEntry<T> = {
      data: parsed.data,
      updatedAt: parsed.updatedAt,
    };
    memoryCache.set(key, entry);
    return entry;
  } catch {
    return null;
  }
}

export function writeSnapshot<T>(key: string, data: T): SnapshotEntry<T> {
  const entry: SnapshotEntry<T> = {
    data,
    updatedAt: Date.now(),
  };
  memoryCache.set(key, entry);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(entry));
    } catch {
      // ignore quota / private browsing errors
    }
  }
  return entry;
}

export function isSnapshotStale<T>(
  entry: SnapshotEntry<T> | null | undefined,
  staleMs: number,
): boolean {
  if (!entry || typeof entry.updatedAt !== 'number') return true;
  return Date.now() - entry.updatedAt > staleMs;
}

export function formatFreshnessHe(updatedAtMs?: number | null): string {
  if (typeof updatedAtMs !== 'number' || !Number.isFinite(updatedAtMs) || updatedAtMs <= 0) {
    return '';
  }
  const diffSec = Math.max(0, Math.floor((Date.now() - updatedAtMs) / 1000));
  if (diffSec < 45) return 'עודכן הרגע';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 1) return 'עודכן לפני פחות מדקה';
  if (diffMin === 1) return 'עודכן לפני דקה';
  if (diffMin < 60) return `עודכן לפני ${diffMin} דק׳`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours === 1) return 'עודכן לפני שעה';
  if (diffHours < 24) return `עודכן לפני ${diffHours} שע׳`;
  return 'עודכן לאחרונה';
}

function toSafeRounded(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.round(value);
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return Math.round(parsed);
  }
  return null;
}

export function normalizeForecastPayload(
  raw: unknown,
  fallbackCityHe: string,
): BrokerForecastPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const currentRaw =
    (obj.current && typeof obj.current === 'object' ? (obj.current as Record<string, unknown>) : null) ||
    (obj.weather && typeof obj.weather === 'object' ? (obj.weather as Record<string, unknown>) : null);
  const currentTempSource =
    currentRaw?.tempC ??
    currentRaw?.temperature_2m ??
    currentRaw?.temperature ??
    obj.tempC;
  const parsedTemp = toSafeRounded(currentTempSource);
  const hourlyRaw = Array.isArray(obj.hourly) ? obj.hourly : [];
  const dailyRaw = Array.isArray(obj.daily)
    ? obj.daily
    : Array.isArray((obj.weather as Record<string, unknown> | undefined)?.forecast)
      ? ((obj.weather as Record<string, unknown>).forecast as unknown[])
      : [];
  const destRaw =
    obj.destCurrent && typeof obj.destCurrent === 'object'
      ? (obj.destCurrent as Record<string, unknown>)
      : null;
  const calRaw =
    obj.calendar && typeof obj.calendar === 'object'
      ? (obj.calendar as Record<string, unknown>)
      : null;

  if (parsedTemp === null && hourlyRaw.length === 0 && dailyRaw.length === 0 && !calRaw) {
    return null;
  }

  const destTemp = toSafeRounded(destRaw?.tempC);
  const feelsLikeVal = toSafeRounded(currentRaw?.feelsLikeC ?? currentRaw?.apparent_temperature);
  const humidityVal = toSafeRounded(
    currentRaw?.humidity ?? currentRaw?.humidityPct ?? currentRaw?.relative_humidity_2m,
  );
  const windVal = toSafeRounded(currentRaw?.windKmh ?? currentRaw?.wind_speed_10m);

  return {
    ok: true,
    cityHe: typeof obj.cityHe === 'string' && obj.cityHe.trim() ? obj.cityHe : fallbackCityHe,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    current: {
      tempC: (parsedTemp ?? null) as unknown as number,
      feelsLikeC: (feelsLikeVal ?? parsedTemp ?? null) as unknown as number,
      humidity: (humidityVal ?? null) as unknown as number,
      windKmh: (windVal ?? null) as unknown as number,
      conditionHe:
        typeof currentRaw?.conditionHe === 'string' && currentRaw.conditionHe.trim()
          ? currentRaw.conditionHe
          : parsedTemp === null
            ? 'נתונים חלקיים'
            : 'מעודכן',
      isDay: currentRaw?.isDay !== false,
    },
    hourly: hourlyRaw
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((h, i) => ({
        hour: typeof h.hour === 'string' ? h.hour : `${String(i).padStart(2, '0')}:00`,
        tempC: (toSafeRounded(h.tempC) ?? null) as unknown as number,
        rainProb: toSafeRounded(h.rainProb) ?? 0,
        conditionHe: typeof h.conditionHe === 'string' ? h.conditionHe : '',
      })),
    daily: dailyRaw
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((d, i) => ({
        dateIso: typeof d.dateIso === 'string' ? d.dateIso : `day-${i}`,
        dayNameHe:
          typeof d.dayNameHe === 'string'
            ? d.dayNameHe
            : typeof d.dayHe === 'string'
              ? d.dayHe
              : `יום ${i + 1}`,
        minC: (toSafeRounded(d.minC ?? d.lowC) ?? null) as unknown as number,
        maxC: (toSafeRounded(d.maxC ?? d.highC) ?? null) as unknown as number,
        rainProb: toSafeRounded(d.rainProb) ?? 0,
        conditionHe: typeof d.conditionHe === 'string' ? d.conditionHe : '',
      })),
    destCurrent:
      destRaw && destTemp !== null
        ? {
            labelHe: typeof destRaw.labelHe === 'string' ? destRaw.labelHe : 'יעד טיול',
            tempC: destTemp,
            conditionHe: typeof destRaw.conditionHe === 'string' ? destRaw.conditionHe : '',
          }
        : undefined,
    calendar: {
      todayGregorianHe: typeof calRaw?.todayGregorianHe === 'string' ? calRaw.todayGregorianHe : '',
      todayHebrewHe: typeof calRaw?.todayHebrewHe === 'string' ? calRaw.todayHebrewHe : '',
      upcomingHolidays: Array.isArray(calRaw?.upcomingHolidays)
        ? (calRaw.upcomingHolidays as BrokerForecastPayload['calendar']['upcomingHolidays'])
        : [],
    },
  };
}

function dedupFetch<T>(key: string, runner: () => Promise<T>): Promise<T> {
  const existing = inFlight.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const promise = runner().finally(() => {
    inFlight.delete(key);
  });
  inFlight.set(key, promise);
  return promise;
}

export function getCachedForecast(cityHe?: string | null): SnapshotEntry<BrokerForecastPayload> | null {
  return readSnapshot<BrokerForecastPayload>(forecastCacheKey(cityHe));
}

export function getCachedMarkets(): SnapshotEntry<MarketsSnapshotData> | null {
  return readSnapshot<MarketsSnapshotData>(marketsCacheKey());
}

export function getCachedBroker(
  category: BrokerCategory,
  cityHe?: string | null,
): SnapshotEntry<BrokerFeedItem[]> | null {
  return readSnapshot<BrokerFeedItem[]>(brokerCacheKey(category, cityHe));
}

export function getCachedNextLaunch(): SnapshotEntry<NextLaunchInfo> | null {
  return readSnapshot<NextLaunchInfo>(nextLaunchCacheKey());
}

export function getCachedAirportBoard(iata: AirportIataCode): SnapshotEntry<AirportBoardResponse> | null {
  return readSnapshot<AirportBoardResponse>(airportCacheKey(iata));
}

export async function prefetchForecastSnapshot(
  params: Pick<ElaborationPrefetchParams, 'cityHe' | 'coords' | 'destLabelHe' | 'destCoords'>,
  force = false,
): Promise<SnapshotEntry<BrokerForecastPayload> | null> {
  const targetCity = sanitizeCityKey(params.cityHe);
  const key = forecastCacheKey(targetCity);
  const cached = readSnapshot<BrokerForecastPayload>(key);
  if (!force && !isSnapshotStale(cached, FORECAST_STALE_MS)) {
    return cached;
  }
  return dedupFetch(key, async () => {
    try {
      const qs = new URLSearchParams({
        city: targetCity,
        lat: String(params.coords?.lat ?? 32.0853),
        lng: String(params.coords?.lng ?? 34.7818),
        destLat: String(params.destCoords?.lat ?? 13.7563),
        destLng: String(params.destCoords?.lng ?? 100.5018),
        destLabel: params.destLabelHe || 'יעד',
      });
      const res = await fetch(`/api/broker/forecast?${qs.toString()}`);
      if (!res.ok) return cached;
      const raw = (await res.json()) as unknown;
      const normalized = normalizeForecastPayload(raw, targetCity);
      if (!normalized) return cached;
      return writeSnapshot(key, normalized);
    } catch {
      return cached;
    }
  });
}

function formatMarketPriceRaw(price: unknown, currency: string): string {
  const num = typeof price === 'number' ? price : Number(price);
  if (!Number.isFinite(num)) return '--';
  const cur = (currency || 'USD').toUpperCase();
  if (cur === 'USD') {
    const digits = num >= 100 ? 0 : num >= 10 ? 2 : 3;
    return `$${num.toLocaleString('en-US', { maximumFractionDigits: digits })}`;
  }
  if (cur === 'ILS') {
    return `₪${num.toFixed(num >= 10 ? 2 : 3)}`;
  }
  return num.toLocaleString('en-US', { maximumFractionDigits: 1 });
}

function classifyMarketGroup(
  symbol: string,
  hint?: string,
): BrokerMarketQuote['group'] {
  const h = (hint || '').toLowerCase();
  if (h === 'crypto' || h === 'fx' || h === 'indices' || h === 'stocks') {
    return h;
  }
  const s = symbol.toUpperCase();
  if (/(BTC|ETH|SOL|XRP|DOGE|ADA|BNB|AVAX|USDT)/.test(s)) return 'crypto';
  if (/(USD\/ILS|EUR\/ILS|GBP\/ILS|USDILS|EURILS|GBPILS|EUR\/USD|USD\/JPY)/.test(s)) return 'fx';
  if (/(TA-?35|TA-?125|TA-?90|S&P|SPX|NDX|NASDAQ|DJI|DOW|DAX|VIX|FTSE)/.test(s)) return 'indices';
  return 'stocks';
}

function normalizeGenericQuote(
  raw: unknown,
  defaultGroup: BrokerMarketQuote['group'],
  isLive: boolean,
): BrokerMarketQuote | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const symbol = typeof obj.symbol === 'string' ? obj.symbol.trim() : '';
  if (!symbol) return null;
  const nameHe =
    (typeof obj.nameHe === 'string' && obj.nameHe.trim()) ||
    (typeof obj.name === 'string' && obj.name.trim()) ||
    symbol;
  const group = classifyMarketGroup(
    symbol,
    typeof obj.group === 'string' ? obj.group : typeof obj.kind === 'string' ? obj.kind : defaultGroup,
  );
  const priceDisplay =
    (typeof obj.priceDisplay === 'string' && obj.priceDisplay.trim()) ||
    formatMarketPriceRaw(obj.price, typeof obj.currency === 'string' ? obj.currency : 'USD');
  const changeRaw = obj.changePct ?? obj.changePct24h ?? obj.change_pct ?? 0;
  const changePct = Number.isFinite(Number(changeRaw)) ? Number(changeRaw) : 0;
  return {
    symbol,
    nameHe,
    group,
    priceDisplay,
    changePct,
    isLive: typeof obj.isLive === 'boolean' ? obj.isLive : isLive,
  };
}

function buildFallbackBrokerQuotes(): BrokerMarketQuote[] {
  const fromStocks = FALLBACK_STOCK_QUOTES.map((item) =>
    normalizeGenericQuote(item, classifyMarketGroup(item.symbol), false),
  ).filter((q): q is BrokerMarketQuote => q !== null);
  const fromCrypto = FALLBACK_CRYPTO_QUOTES.map((item) =>
    normalizeGenericQuote(item, 'crypto', false),
  ).filter((q): q is BrokerMarketQuote => q !== null);
  const extraFx: BrokerMarketQuote[] = fromStocks.some((q) => q.symbol.toUpperCase().includes('EUR/ILS'))
    ? []
    : [{ symbol: 'EUR/ILS', nameHe: 'אירו/שקל', group: 'fx', priceDisplay: '₪3.92', changePct: 0.14, isLive: false }];
  return [...fromStocks, ...extraFx, ...fromCrypto];
}

function normalizeMarketsApiPayload(raw: unknown): {
  quotes: BrokerMarketQuote[];
  noteHe: string;
} {
  if (!raw || typeof raw !== 'object') return { quotes: [], noteHe: '' };
  const data = raw as Record<string, unknown>;
  const collected: BrokerMarketQuote[] = [];
  const seen = new Set<string>();
  const pushUnique = (q: BrokerMarketQuote | null) => {
    if (!q) return;
    const key = q.symbol.toUpperCase();
    if (seen.has(key)) return;
    seen.add(key);
    collected.push(q);
  };

  if (Array.isArray(data.quotes)) {
    data.quotes.forEach((item) => pushUnique(normalizeGenericQuote(item, 'stocks', true)));
  }
  if (Array.isArray(data.indices)) {
    data.indices.forEach((item) => pushUnique(normalizeGenericQuote(item, 'indices', true)));
  }
  if (Array.isArray(data.stocks)) {
    data.stocks.forEach((item) => pushUnique(normalizeGenericQuote(item, 'stocks', true)));
  }
  if (Array.isArray(data.fx)) {
    data.fx.forEach((item) => pushUnique(normalizeGenericQuote(item, 'fx', true)));
  }
  if (Array.isArray(data.crypto)) {
    data.crypto.forEach((item) => pushUnique(normalizeGenericQuote(item, 'crypto', true)));
  }
  if (Array.isArray(data.items)) {
    data.items.forEach((item) => pushUnique(normalizeGenericQuote(item, 'stocks', true)));
  }

  return {
    quotes: collected,
    noteHe: typeof data.noteHe === 'string' ? data.noteHe : '',
  };
}

export async function prefetchMarketsSnapshot(
  force = false,
): Promise<SnapshotEntry<MarketsSnapshotData> | null> {
  const key = marketsCacheKey();
  const cached = readSnapshot<MarketsSnapshotData>(key);
  if (!force && cached?.data?.quotes?.length && !isSnapshotStale(cached, MARKETS_STALE_MS)) {
    return cached;
  }
  return dedupFetch(key, async () => {
    // Tier 1: Direct GET /api/markets
    try {
      const res = await fetch(`/api/markets${force ? '?refresh=1' : ''}`);
      if (res.ok) {
        const raw = (await res.json()) as unknown;
        const { quotes, noteHe } = normalizeMarketsApiPayload(raw);
        if (quotes.length > 0) {
          return writeSnapshot<MarketsSnapshotData>(key, {
            quotes,
            noteHe: noteHe || 'מדדים, מט״ח וקריפטו חיים',
          });
        }
      }
    } catch {
      // Fallback to /api/stocks/quotes below
    }

    // Tier 2: Graceful fallback to GET /api/stocks/quotes
    try {
      const res = await fetch('/api/stocks/quotes');
      if (res.ok) {
        const raw = (await res.json()) as unknown;
        const { quotes, noteHe } = normalizeMarketsApiPayload(raw);
        if (quotes.length > 0) {
          // Ensure crypto/FX categories are never left empty when only stocks endpoint responded
          const hasCrypto = quotes.some((q) => q.group === 'crypto');
          const hasFx = quotes.some((q) => q.group === 'fx');
          const merged = [
            ...quotes,
            ...(hasFx
              ? []
              : [
                  { symbol: 'USD/ILS', nameHe: 'דולר/שקל', group: 'fx' as const, priceDisplay: '₪3.62', changePct: -0.18, isLive: false },
                  { symbol: 'EUR/ILS', nameHe: 'אירו/שקל', group: 'fx' as const, priceDisplay: '₪3.92', changePct: 0.14, isLive: false },
                ]),
            ...(hasCrypto
              ? []
              : FALLBACK_CRYPTO_QUOTES.map((c) => normalizeGenericQuote(c, 'crypto', false)).filter(
                  (q): q is BrokerMarketQuote => q !== null,
                )),
          ];
          return writeSnapshot<MarketsSnapshotData>(key, {
            quotes: merged,
            noteHe: noteHe || 'שערי מדדים ומניות מעודכנים',
          });
        }
      }
    } catch {
      // Fallback to cached / local snapshot below
    }

    if (cached?.data?.quotes?.length) {
      return cached;
    }

    const fallbackQuotes = buildFallbackBrokerQuotes();
    return writeSnapshot<MarketsSnapshotData>(key, {
      quotes: fallbackQuotes,
      noteHe: 'מוצגים שערי ייחוס מקומיים · אפשר לרענן בכל רגע',
    });
  });
}

export async function prefetchBrokerSnapshot(
  category: BrokerCategory,
  cityHe?: string | null,
  force = false,
): Promise<SnapshotEntry<BrokerFeedItem[]> | null> {
  const targetCity = sanitizeCityKey(cityHe);
  const key = brokerCacheKey(category, targetCity);
  const cached = readSnapshot<BrokerFeedItem[]>(key);
  if (!force && !isSnapshotStale(cached, BROKER_STALE_MS)) {
    return cached;
  }
  return dedupFetch(key, async () => {
    try {
      const qs = new URLSearchParams({
        category,
        city: targetCity,
      });
      if (force) qs.set('refresh', '1');
      const res = await fetch(`/api/broker/live?${qs.toString()}`);
      if (!res.ok) return cached;
      const data = (await res.json()) as { items?: BrokerFeedItem[] };
      const items = Array.isArray(data?.items)
        ? data.items.filter((item): item is BrokerFeedItem => Boolean(item && typeof item === 'object' && item.id))
        : [];
      if (items.length === 0 && cached) return cached;
      return writeSnapshot(key, items);
    } catch {
      return cached;
    }
  });
}

export async function prefetchNextLaunchSnapshot(
  force = false,
): Promise<SnapshotEntry<NextLaunchInfo> | null> {
  const key = nextLaunchCacheKey();
  const cached = readSnapshot<NextLaunchInfo>(key);
  if (!force && !isSnapshotStale(cached, LAUNCH_STALE_MS)) {
    return cached;
  }
  return dedupFetch(key, async () => {
    try {
      const res = await fetch('/api/geek-live');
      if (!res.ok) return cached;
      const data = (await res.json()) as {
        launches?: Array<{
          name?: string;
          provider?: string;
          net?: string;
          location?: string;
          mission?: string;
          webcastUrl?: string;
        }>;
      };
      const first = data?.launches?.[0];
      if (!first?.name || !first?.net) return cached;
      const info: NextLaunchInfo = {
        name: first.name,
        provider: first.provider || 'SpaceX',
        netIso: first.net,
        padLocation: first.location || 'אתר שיגור בינלאומי',
        missionSummary: first.mission || 'שיגור חי לחלל — עקבו אחרי הספירה לאחור.',
        webcastUrl:
          first.webcastUrl && first.webcastUrl.includes('youtube')
            ? first.webcastUrl
            : 'https://www.youtube.com/watch?v=21X5lGlDOfg',
      };
      return writeSnapshot(key, info);
    } catch {
      return cached;
    }
  });
}

export async function prefetchAirportBoardSnapshot(
  iata: AirportIataCode,
  force = false,
): Promise<SnapshotEntry<AirportBoardResponse> | null> {
  const key = airportCacheKey(iata);
  const cached = readSnapshot<AirportBoardResponse>(key);
  if (!force && !isSnapshotStale(cached, AIRPORT_STALE_MS)) {
    return cached;
  }
  return dedupFetch(key, async () => {
    try {
      const todayIso = new Date().toISOString().slice(0, 10);
      const data = await fetchAirportBoard(iata, todayIso);
      if (!data) return cached;
      return writeSnapshot(key, data);
    } catch {
      return cached;
    }
  });
}

export function prefetchTabSnapshotOnIntent(
  tab: 'calendar' | 'weather' | 'markets' | 'radar' | 'broker',
  params: ElaborationPrefetchParams,
): void {
  if (tab === 'weather' || tab === 'calendar') {
    void prefetchForecastSnapshot(params, false);
  } else if (tab === 'markets') {
    void prefetchMarketsSnapshot(false);
  } else if (tab === 'radar') {
    void prefetchAirportBoardSnapshot(params.airportIata || 'TLV', false);
    void prefetchNextLaunchSnapshot(false);
  } else if (tab === 'broker') {
    void prefetchBrokerSnapshot(params.brokerCategory || 'all', params.cityHe, false);
  }
}

export async function prefetchEdgeMarketsSnapshot(
  force = false,
): Promise<SnapshotEntry<Record<string, unknown>> | null> {
  const key = 'edge_markets_metals';
  const cached = readSnapshot<Record<string, unknown>>(key);
  if (!force && !isSnapshotStale(cached, MARKETS_STALE_MS)) {
    return cached;
  }
  return dedupFetch(key, async () => {
    try {
      const res = await fetch('/api/markets');
      if (!res.ok) return cached;
      const data = (await res.json()) as Record<string, unknown>;
      if (!data || typeof data !== 'object') return cached;
      return writeSnapshot(key, data);
    } catch {
      return cached;
    }
  });
}

export async function prefetchIsraelPulseSnapshot(
  cityHe?: string | null,
  force = false,
): Promise<SnapshotEntry<Record<string, unknown>> | null> {
  const targetCity = sanitizeCityKey(cityHe);
  const key = `israel_pulse:${targetCity}`;
  const cached = readSnapshot<Record<string, unknown>>(key);
  if (!force && !isSnapshotStale(cached, FORECAST_STALE_MS)) {
    return cached;
  }
  return dedupFetch(key, async () => {
    try {
      const res = await fetch(`/api/israel-pulse?city=${encodeURIComponent(targetCity)}`);
      if (!res.ok) return cached;
      const data = (await res.json()) as Record<string, unknown>;
      if (!data || typeof data !== 'object') return cached;
      return writeSnapshot(key, data);
    } catch {
      return cached;
    }
  });
}

export function prefetchAllElaborationSnapshotsIdle(params: ElaborationPrefetchParams): () => void {
  let cancelled = false;
  const timers: number[] = [];
  let idleId: number | null = null;

  const scheduleTask = (delayMs: number, fn: () => void) => {
    const t = window.setTimeout(() => {
      if (!cancelled) fn();
    }, delayMs);
    timers.push(t);
  };

  const kickOff = () => {
    if (cancelled) return;
    // Stagger low-priority background prefetches so they never compete with initial render
    scheduleTask(0, () => {
      void prefetchForecastSnapshot(params, false);
    });
    scheduleTask(450, () => {
      void prefetchIsraelPulseSnapshot(params.cityHe, false);
    });
    scheduleTask(900, () => {
      void prefetchMarketsSnapshot(false);
    });
    scheduleTask(1350, () => {
      void prefetchEdgeMarketsSnapshot(false);
    });
    scheduleTask(1800, () => {
      void prefetchAirportBoardSnapshot(params.airportIata || 'TLV', false);
    });
    scheduleTask(2250, () => {
      void prefetchBrokerSnapshot(params.brokerCategory || 'all', params.cityHe, false);
    });
    scheduleTask(2700, () => {
      void prefetchNextLaunchSnapshot(false);
    });
  };

  if (typeof window !== 'undefined') {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      idleId = win.requestIdleCallback(() => kickOff(), { timeout: 2500 });
    } else {
      scheduleTask(1800, kickOff);
    }
  }

  return () => {
    cancelled = true;
    for (const t of timers) {
      window.clearTimeout(t);
    }
    if (idleId !== null && typeof window !== 'undefined') {
      const win = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
    }
  };
}
