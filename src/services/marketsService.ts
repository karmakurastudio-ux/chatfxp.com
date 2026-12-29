import { fetchApiMarkets, isApiConfigured } from './apiClient';
import { readTtlCache, writeTtlCache } from './ttlCache';

export interface MarketQuoteItem {
  id: string;
  symbol: string;
  nameHe: string;
  price: number;
  currency: 'USD' | 'ILS' | 'PTS';
  changePct24h: number;
  kind: 'crypto' | 'stock';
  updatedAt: number;
}

export type ForexCurrencyCode = 'USD' | 'EUR' | 'AED' | 'GBP' | 'CHF';

export interface ForexRateItem {
  id: string;
  code: ForexCurrencyCode;
  pair: string;
  symbol: string;
  nameHe: string;
  /** How many ILS (₪) equal 1 unit of this foreign currency */
  ilsPerUnit: number;
  /** How many units of this foreign currency equal 1 ILS (₪) */
  unitsPerIls: number;
  changePct24h?: number;
  tier: 'primary' | 'secondary';
  updatedAt: number;
}

export type ForexFeedSource = 'api_live' | 'public_live' | 'cache' | 'unavailable';

export interface ForexFeedSnapshot {
  base: 'ILS';
  rates: ForexRateItem[];
  source: ForexFeedSource;
  dateLabel: string;
  updatedAt: number;
}

const CRYPTO_CACHE_KEY = 'markets-crypto';
const STOCKS_CACHE_KEY = 'markets-stocks';
const FOREX_CACHE_KEY = 'markets-forex-ils-v1';
const MARKETS_TTL_MS = 60_000;
const FOREX_TTL_MS = 5 * 60_000;
const AED_PER_USD_PEG = 3.6725;

export const FALLBACK_CRYPTO_QUOTES: readonly MarketQuoteItem[] = [
  { id: 'bitcoin', symbol: 'BTC', nameHe: 'ביטקוין', price: 96420, currency: 'USD', changePct24h: 1.84, kind: 'crypto', updatedAt: Date.now() },
  { id: 'ethereum', symbol: 'ETH', nameHe: 'את׳ריום', price: 3420, currency: 'USD', changePct24h: 0.92, kind: 'crypto', updatedAt: Date.now() },
  { id: 'solana', symbol: 'SOL', nameHe: 'סולאנה', price: 214.5, currency: 'USD', changePct24h: -0.64, kind: 'crypto', updatedAt: Date.now() },
  { id: 'ripple', symbol: 'XRP', nameHe: 'ריפל', price: 2.28, currency: 'USD', changePct24h: 2.15, kind: 'crypto', updatedAt: Date.now() },
];

export const FALLBACK_STOCK_QUOTES: readonly MarketQuoteItem[] = [
  { id: 'ta35', symbol: 'TA-35', nameHe: 'ת״א 35', price: 2384.2, currency: 'PTS', changePct24h: 0.48, kind: 'stock', updatedAt: Date.now() },
  { id: 'sp500', symbol: 'S&P 500', nameHe: 'S&P 500', price: 5948.1, currency: 'PTS', changePct24h: 0.62, kind: 'stock', updatedAt: Date.now() },
  { id: 'nasdaq', symbol: 'NASDAQ', nameHe: 'נאסד״ק', price: 19620.4, currency: 'PTS', changePct24h: 0.91, kind: 'stock', updatedAt: Date.now() },
  { id: 'nvda', symbol: 'NVDA', nameHe: 'אנבידיה', price: 138.4, currency: 'USD', changePct24h: 1.45, kind: 'stock', updatedAt: Date.now() },
];

const FOREX_META: ReadonlyArray<{
  code: ForexCurrencyCode;
  symbol: string;
  nameHe: string;
  tier: 'primary' | 'secondary';
}> = [
  { code: 'USD', symbol: '$', nameHe: 'דולר ארה״ב', tier: 'primary' },
  { code: 'EUR', symbol: '€', nameHe: 'אירו', tier: 'primary' },
  { code: 'AED', symbol: 'د.إ', nameHe: 'דירהם (איחוד האמירויות)', tier: 'primary' },
  { code: 'GBP', symbol: '£', nameHe: 'ליש״ט', tier: 'secondary' },
  { code: 'CHF', symbol: 'CHF', nameHe: 'פרנק שוויצרי', tier: 'secondary' },
];

function buildForexRateItem(
  code: ForexCurrencyCode,
  ilsPerUnit: number,
  now: number,
  changePct24h?: number,
): ForexRateItem {
  const meta = FOREX_META.find((m) => m.code === code) || FOREX_META[0];
  const safeRate = Number(ilsPerUnit.toFixed(4));
  const safeInverse = safeRate > 0 ? Number((1 / safeRate).toFixed(4)) : 0;
  return {
    id: `${code.toLowerCase()}-ils`,
    code,
    pair: `${code}/ILS`,
    symbol: meta.symbol,
    nameHe: meta.nameHe,
    ilsPerUnit: safeRate,
    unitsPerIls: safeInverse,
    changePct24h,
    tier: meta.tier,
    updatedAt: now,
  };
}

function buildForexListFromIlsPerUnitMap(
  ilsPerUnitMap: Partial<Record<ForexCurrencyCode, number>>,
  now: number,
  changeMap?: Partial<Record<ForexCurrencyCode, number>>,
): ForexRateItem[] {
  const resolved: Partial<Record<ForexCurrencyCode, number>> = { ...ilsPerUnitMap };
  // AED is officially pegged to USD at 3.6725 AED = 1 USD; derive AED/ILS if USD/ILS is available
  if ((!resolved.AED || resolved.AED <= 0) && resolved.USD && resolved.USD > 0) {
    resolved.AED = resolved.USD / AED_PER_USD_PEG;
  }

  const out: ForexRateItem[] = [];
  for (const meta of FOREX_META) {
    const val = resolved[meta.code];
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      out.push(buildForexRateItem(meta.code, val, now, changeMap?.[meta.code]));
    }
  }
  return out;
}

export function getCachedMarkets(): { crypto: MarketQuoteItem[]; stocks: MarketQuoteItem[] } {
  const c = readTtlCache<MarketQuoteItem[]>(CRYPTO_CACHE_KEY);
  const s = readTtlCache<MarketQuoteItem[]>(STOCKS_CACHE_KEY);
  return {
    crypto: c?.value?.length ? c.value : [...FALLBACK_CRYPTO_QUOTES],
    stocks: s?.value?.length ? s.value : [...FALLBACK_STOCK_QUOTES],
  };
}

export function getCachedForexSnapshot(): ForexFeedSnapshot {
  const cached = readTtlCache<ForexFeedSnapshot>(FOREX_CACHE_KEY);
  if (cached?.value?.rates?.length) {
    return {
      ...cached.value,
      source: cached.isStale ? 'cache' : cached.value.source,
    };
  }
  return {
    base: 'ILS',
    rates: [],
    source: 'unavailable',
    dateLabel: '',
    updatedAt: 0,
  };
}

function parseSameOriginForexPayload(payload: unknown, now: number): ForexFeedSnapshot | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as Record<string, unknown>;
  const ilsPerUnitMap: Partial<Record<ForexCurrencyCode, number>> = {};
  const changeMap: Partial<Record<ForexCurrencyCode, number>> = {};
  const dateLabel =
    typeof obj.date === 'string'
      ? obj.date
      : typeof obj.updatedAt === 'string'
        ? obj.updatedAt.slice(0, 10)
        : new Date(now).toISOString().slice(0, 10);

  // Shape A: { base: 'ILS', rates: { USD: 0.274, EUR: 0.252, AED: 1.007, ... } }
  // OR { base: 'USD', rates: { ILS: 3.64, EUR: 0.92, AED: 3.6725, ... } }
  if (obj.rates && typeof obj.rates === 'object' && !Array.isArray(obj.rates)) {
    const rawRates = obj.rates as Record<string, unknown>;
    const base = typeof obj.base === 'string' ? obj.base.toUpperCase() : 'ILS';
    if (base === 'ILS') {
      for (const meta of FOREX_META) {
        const directIls = Number(rawRates[`${meta.code}/ILS`] ?? rawRates[`${meta.code}_ILS`] ?? 0);
        const perIls = Number(rawRates[meta.code] ?? 0);
        if (directIls > 0) {
          ilsPerUnitMap[meta.code] = directIls;
        } else if (perIls > 0) {
          ilsPerUnitMap[meta.code] = 1 / perIls;
        }
      }
    } else if (base === 'USD') {
      const usdIls = Number(rawRates.ILS ?? 0);
      if (usdIls > 0) {
        ilsPerUnitMap.USD = usdIls;
        for (const code of ['EUR', 'AED', 'GBP', 'CHF'] as const) {
          const perUsd = Number(rawRates[code] ?? 0);
          if (perUsd > 0) ilsPerUnitMap[code] = usdIls / perUsd;
        }
      }
    }
  }

  // Shape B: { rates: [{ pair: 'USD/ILS', rate: 3.64, changePct: ... }] } or { pairs: [...] } or { fx: [...] }
  const arrayCandidate = Array.isArray(obj.rates)
    ? obj.rates
    : Array.isArray(obj.pairs)
      ? obj.pairs
      : Array.isArray(obj.fx)
        ? obj.fx
        : Array.isArray(obj.forex)
          ? obj.forex
          : null;

  if (arrayCandidate) {
    for (const row of arrayCandidate) {
      if (!row || typeof row !== 'object') continue;
      const r = row as Record<string, unknown>;
      const pairStr = String(r.pair ?? r.symbol ?? '').toUpperCase();
      const codeMatch = FOREX_META.find(
        (m) => pairStr === `${m.code}/ILS` || pairStr === m.code || String(r.base ?? '').toUpperCase() === m.code,
      );
      const val = Number(r.ilsPerUnit ?? r.rate ?? r.price ?? 0);
      if (codeMatch && Number.isFinite(val) && val > 0) {
        ilsPerUnitMap[codeMatch.code] = val;
        const ch = Number(r.changePct ?? r.changePct24h);
        if (Number.isFinite(ch)) changeMap[codeMatch.code] = ch;
      }
    }
  }

  const rates = buildForexListFromIlsPerUnitMap(ilsPerUnitMap, now, changeMap);
  if (rates.length === 0) return null;
  return {
    base: 'ILS',
    rates,
    source: 'api_live',
    dateLabel,
    updatedAt: now,
  };
}

export async function fetchLiveForexRates(forceRefresh = false): Promise<ForexFeedSnapshot> {
  const cached = readTtlCache<ForexFeedSnapshot>(FOREX_CACHE_KEY);
  if (cached && !cached.isStale && cached.value.rates.length > 0 && !forceRefresh) {
    return cached.value;
  }

  const now = Date.now();

  // Tier 1: Relative same-origin endpoints on chatfxp.com (zero subdomains)
  if (typeof window !== 'undefined') {
    for (const path of ['/api/forex', '/api/markets']) {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 4000);
      try {
        const res = await fetch(path, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          credentials: 'include',
          signal: controller.signal,
        });
        window.clearTimeout(timer);
        if (res.ok) {
          const json = (await res.json().catch(() => null)) as unknown;
          const parsed = parseSameOriginForexPayload(json, now);
          if (parsed && parsed.rates.length >= 2) {
            writeTtlCache(FOREX_CACHE_KEY, parsed, FOREX_TTL_MS);
            return parsed;
          }
        }
      } catch {
        window.clearTimeout(timer);
      }
    }
  }

  // Tier 2: Direct CORS-open public ILS exchange rates (includes USD, EUR, AED, GBP, CHF)
  const publicEndpoints = [
    { url: 'https://open.er-api.com/v6/latest/ILS', base: 'ILS' as const },
    { url: 'https://api.frankfurter.dev/v1/latest?base=USD&symbols=ILS,EUR,GBP,CHF', base: 'USD' as const },
  ];

  for (const ep of publicEndpoints) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch(ep.url, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      window.clearTimeout(timer);
      if (!res.ok) continue;
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!json) continue;
      const parsed = parseSameOriginForexPayload(
        {
          base: ep.base,
          date:
            typeof json.date === 'string'
              ? json.date
              : typeof json.time_last_update_utc === 'string'
                ? new Date(json.time_last_update_utc).toISOString().slice(0, 10)
                : new Date(now).toISOString().slice(0, 10),
          rates: json.rates,
        },
        now,
      );
      if (parsed && parsed.rates.length >= 3) {
        const snapshot: ForexFeedSnapshot = { ...parsed, source: 'public_live' };
        writeTtlCache(FOREX_CACHE_KEY, snapshot, FOREX_TTL_MS);
        return snapshot;
      }
    } catch {
      window.clearTimeout(timer);
    }
  }

  // Tier 3: Return cached snapshot if we have one, otherwise graceful unavailable state
  if (cached?.value?.rates?.length) {
    return { ...cached.value, source: 'cache' };
  }

  return {
    base: 'ILS',
    rates: [],
    source: 'unavailable',
    dateLabel: '',
    updatedAt: 0,
  };
}

export async function fetchLiveCryptoQuotes(forceRefresh = false): Promise<MarketQuoteItem[]> {
  const cached = readTtlCache<MarketQuoteItem[]>(CRYPTO_CACHE_KEY);
  if (cached && !cached.isStale && cached.value.length > 0 && !forceRefresh) {
    return cached.value;
  }

  // Tier 1: Edge-cached Cloudflare Worker /api/markets snapshot
  if (isApiConfigured()) {
    const apiData = await fetchApiMarkets();
    if (apiData) {
      if (apiData.crypto.length > 0) writeTtlCache(CRYPTO_CACHE_KEY, apiData.crypto, MARKETS_TTL_MS);
      if (apiData.stocks.length > 0) writeTtlCache(STOCKS_CACHE_KEY, apiData.stocks, MARKETS_TTL_MS);
      if (apiData.crypto.length > 0) return apiData.crypto;
    }
  }

  // Tier 2: Direct public CoinGecko fallback if API base URL is unset
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  try {
    const url =
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,ripple&vs_currencies=usd&include_24hr_change=true';
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return cached?.value || [...FALLBACK_CRYPTO_QUOTES];
    const data = (await res.json()) as Record<string, { usd?: number; usd_24h_change?: number }>;
    const now = Date.now();
    const mapping: Array<{ id: string; symbol: string; nameHe: string }> = [
      { id: 'bitcoin', symbol: 'BTC', nameHe: 'ביטקוין' },
      { id: 'ethereum', symbol: 'ETH', nameHe: 'את׳ריום' },
      { id: 'solana', symbol: 'SOL', nameHe: 'סולאנה' },
      { id: 'ripple', symbol: 'XRP', nameHe: 'ריפל' },
    ];
    const quotes: MarketQuoteItem[] = mapping
      .filter((m) => typeof data[m.id]?.usd === 'number')
      .map((m) => ({
        id: m.id,
        symbol: m.symbol,
        nameHe: m.nameHe,
        price: data[m.id].usd!,
        currency: 'USD',
        changePct24h: Number((data[m.id].usd_24h_change ?? 0).toFixed(2)),
        kind: 'crypto',
        updatedAt: now,
      }));
    if (quotes.length > 0) {
      writeTtlCache(CRYPTO_CACHE_KEY, quotes, MARKETS_TTL_MS);
      return quotes;
    }
  } catch {
    // Graceful fallback below
  } finally {
    window.clearTimeout(timer);
  }
  return cached?.value || [...FALLBACK_CRYPTO_QUOTES];
}

export async function fetchLiveStockQuotes(forceRefresh = false): Promise<MarketQuoteItem[]> {
  const cached = readTtlCache<MarketQuoteItem[]>(STOCKS_CACHE_KEY);
  if (cached && !cached.isStale && cached.value.length > 0 && !forceRefresh) {
    return cached.value;
  }

  // Tier 1: Edge-cached Cloudflare Worker /api/markets snapshot
  if (isApiConfigured()) {
    const apiData = await fetchApiMarkets();
    if (apiData && apiData.stocks.length > 0) {
      writeTtlCache(STOCKS_CACHE_KEY, apiData.stocks, MARKETS_TTL_MS);
      return apiData.stocks;
    }
  }

  return cached?.value || [...FALLBACK_STOCK_QUOTES];
}

export function formatMarketPrice(item: MarketQuoteItem): string {
  if (item.currency === 'USD') {
    const digits = item.price >= 100 ? 0 : item.price >= 10 ? 2 : 3;
    return `$${item.price.toLocaleString('en-US', { maximumFractionDigits: digits })}`;
  }
  if (item.currency === 'ILS') {
    return `₪${item.price.toFixed(2)}`;
  }
  return item.price.toLocaleString('en-US', { maximumFractionDigits: 1 });
}

export function formatIlsRate(ilsPerUnit: number): string {
  if (!Number.isFinite(ilsPerUnit) || ilsPerUnit <= 0) return '—';
  const digits = ilsPerUnit < 1.5 ? 3 : 2;
  return `₪${ilsPerUnit.toFixed(digits)}`;
}
