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
  const parsedTemp =
    typeof currentTempSource === 'number' && Number.isFinite(currentTempSource)
      ? Math.round(currentTempSource)
      : undefined;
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

  if (parsedTemp === undefined && hourlyRaw.length === 0 && dailyRaw.length === 0 && !calRaw) {
    return null;
  }

  const destTemp =
    typeof destRaw?.tempC === 'number' && Number.isFinite(destRaw.tempC)
      ? Math.round(destRaw.tempC)
      : undefined;

  return {
    ok: true,
    cityHe: typeof obj.cityHe === 'string' && obj.cityHe.trim() ? obj.cityHe : fallbackCityHe,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    current: {
      tempC: parsedTemp ?? Number.NaN,
      feelsLikeC:
        typeof (currentRaw?.feelsLikeC ?? currentRaw?.apparent_temperature) === 'number' &&
        Number.isFinite((currentRaw?.feelsLikeC ?? currentRaw?.apparent_temperature) as number)
          ? Math.round((currentRaw?.feelsLikeC ?? currentRaw?.apparent_temperature) as number)
          : (parsedTemp ?? Number.NaN),
      humidity:
        typeof (currentRaw?.humidity ?? currentRaw?.humidityPct ?? currentRaw?.relative_humidity_2m) === 'number' &&
        Number.isFinite(
          (currentRaw?.humidity ?? currentRaw?.humidityPct ?? currentRaw?.relative_humidity_2m) as number,
        )
          ? Math.round(
              (currentRaw?.humidity ?? currentRaw?.humidityPct ?? currentRaw?.relative_humidity_2m) as number,
            )
          : Number.NaN,
      windKmh:
        typeof (currentRaw?.windKmh ?? currentRaw?.wind_speed_10m) === 'number' &&
        Number.isFinite((currentRaw?.windKmh ?? currentRaw?.wind_speed_10m) as number)
          ? Math.round((currentRaw?.windKmh ?? currentRaw?.wind_speed_10m) as number)
          : Number.NaN,
      conditionHe:
        typeof currentRaw?.conditionHe === 'string' && currentRaw.conditionHe.trim()
          ? currentRaw.conditionHe
          : 'נתונים חלקיים',
      isDay: currentRaw?.isDay !== false,
    },
    hourly: hourlyRaw
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((h, i) => ({
        hour: typeof h.hour === 'string' ? h.hour : `${String(i).padStart(2, '0')}:00`,
        tempC:
          typeof h.tempC === 'number' && Number.isFinite(h.tempC) ? Math.round(h.tempC) : Number.NaN,
        rainProb:
          typeof h.rainProb === 'number' && Number.isFinite(h.rainProb) ? Math.round(h.rainProb) : 0,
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
        minC:
          typeof (d.minC ?? d.lowC) === 'number' && Number.isFinite(d.minC ?? d.lowC)
            ? Math.round((d.minC ?? d.lowC) as number)
            : Number.NaN,
        maxC:
          typeof (d.maxC ?? d.highC) === 'number' && Number.isFinite(d.maxC ?? d.highC)
            ? Math.round((d.maxC ?? d.highC) as number)
            : Number.NaN,
        rainProb:
          typeof d.rainProb === 'number' && Number.isFinite(d.rainProb) ? Math.round(d.rainProb) : 0,
        conditionHe: typeof d.conditionHe === 'string' ? d.conditionHe : '',
      })),
    destCurrent:
      destRaw && destTemp !== undefined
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

export async function prefetchMarketsSnapshot(
  force = false,
): Promise<SnapshotEntry<MarketsSnapshotData> | null> {
  const key = marketsCacheKey();
  const cached = readSnapshot<MarketsSnapshotData>(key);
  if (!force && !isSnapshotStale(cached, MARKETS_STALE_MS)) {
    return cached;
  }
  return dedupFetch(key, async () => {
    try {
      const res = await fetch(`/api/broker/markets${force ? '?refresh=1' : ''}`);
      if (!res.ok) return cached;
      const data = (await res.json()) as {
        ok?: boolean;
        quotes?: BrokerMarketQuote[];
        noteHe?: string;
      };
      const quotes = Array.isArray(data?.quotes)
        ? data.quotes.filter((q): q is BrokerMarketQuote => Boolean(q && typeof q === 'object' && q.symbol))
        : [];
      if (quotes.length === 0 && cached) return cached;
      return writeSnapshot<MarketsSnapshotData>(key, {
        quotes,
        noteHe: typeof data?.noteHe === 'string' ? data.noteHe : cached?.data?.noteHe || '',
      });
    } catch {
      return cached;
    }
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
