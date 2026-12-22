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

const CRYPTO_CACHE_KEY = 'markets-crypto';
const STOCKS_CACHE_KEY = 'markets-stocks';
const MARKETS_TTL_MS = 60_000;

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
  { id: 'usdils', symbol: 'USD/ILS', nameHe: 'דולר/שקל', price: 3.62, currency: 'ILS', changePct24h: -0.18, kind: 'stock', updatedAt: Date.now() },
  { id: 'nvda', symbol: 'NVDA', nameHe: 'אנבידיה', price: 138.4, currency: 'USD', changePct24h: 1.45, kind: 'stock', updatedAt: Date.now() },
];

export function getCachedMarkets(): { crypto: MarketQuoteItem[]; stocks: MarketQuoteItem[] } {
  const c = readTtlCache<MarketQuoteItem[]>(CRYPTO_CACHE_KEY);
  const s = readTtlCache<MarketQuoteItem[]>(STOCKS_CACHE_KEY);
  return {
    crypto: c?.value?.length ? c.value : [...FALLBACK_CRYPTO_QUOTES],
    stocks: s?.value?.length ? s.value : [...FALLBACK_STOCK_QUOTES],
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
