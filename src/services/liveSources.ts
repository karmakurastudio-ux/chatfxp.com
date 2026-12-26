/**
 * Free Data Source Service Stubs (Google-First + Open Endpoints)
 * Designed to be cached behind Cloudflare Workers / KV in production while
 * staying 100% resilient in the browser with local fallback fixtures.
 */

import { cleanDisplayText, cleanDisplayUrl } from '../core/text/cleanDisplayText';

export interface LiveRssHeadline {
  id: string;
  titleHe: string;
  sourceHe: string;
  category: 'news' | 'finance' | 'tech';
  url: string;
  publishedAtIso: string;
}

export interface ForexRateItem {
  pair: string;
  base: string;
  quote: string;
  rate: number;
  labelHe: string;
  changePct: number;
}

export interface ForexSnapshot {
  base: string;
  date: string;
  source: 'frankfurter_live' | 'fallback_cache';
  rates: ForexRateItem[];
}

export interface OpenMeteoWeatherSnapshot {
  city: string;
  tempC: number;
  windKmh: number;
  weatherCode: number;
  conditionHe: string;
  updatedAtIso: string;
  attribution: string;
  source: 'open_meteo_live' | 'fallback_cache';
}

export interface StockTickerItem {
  symbol: string;
  nameHe: string;
  price: number;
  currency: 'ILS' | 'USD' | 'PTS';
  changePct: number;
  headlineHe?: string;
  source: 'quote_endpoint' | 'rss_fallback';
}

export interface DiscoveryEntity {
  id: string;
  kind: 'group' | 'page' | 'forum' | 'channel';
  titleHe: string;
  subtitleHe: string;
  categoryHe: string;
  membersLabelHe: string;
  subsiteTarget: string;
  badgeHe?: string;
}

export interface DiscoveryPublicReel {
  id: string;
  titleHe: string;
  creatorHe: string;
  viewsLabel: string;
  durationLabel: string;
  tagHe: string;
  gradientClass: string;
}

export interface LiveRefreshPrefs {
  refreshIntervalSec: number;
  paused: boolean;
}

const LIVE_REFRESH_STORAGE_KEY = 'chatfxp-live-refresh-prefs-v1';
const DISCOVERY_JOINED_KEY = 'chatfxp-discovery-joined-ids-v1';

export const DEFAULT_LIVE_REFRESH_PREFS: LiveRefreshPrefs = {
  refreshIntervalSec: 90,
  paused: false,
};

export function loadLiveRefreshPrefs(): LiveRefreshPrefs {
  if (typeof window === 'undefined') return DEFAULT_LIVE_REFRESH_PREFS;
  try {
    const raw = window.localStorage.getItem(LIVE_REFRESH_STORAGE_KEY);
    if (!raw) return DEFAULT_LIVE_REFRESH_PREFS;
    const parsed = JSON.parse(raw) as Partial<LiveRefreshPrefs>;
    const sec =
      typeof parsed.refreshIntervalSec === 'number' &&
      parsed.refreshIntervalSec >= 60 &&
      parsed.refreshIntervalSec <= 180
        ? parsed.refreshIntervalSec
        : 90;
    return {
      refreshIntervalSec: sec,
      paused: Boolean(parsed.paused),
    };
  } catch {
    return DEFAULT_LIVE_REFRESH_PREFS;
  }
}

export function saveLiveRefreshPrefs(prefs: LiveRefreshPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LIVE_REFRESH_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDiscoveryJoinedIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DISCOVERY_JOINED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveDiscoveryJoinedIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DISCOVERY_JOINED_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

// ── 1. GOOGLE NEWS & FINANCE RSS ADAPTER (KV / WORKER STUB + LOCAL FALLBACK) ──
export const GOOGLE_RSS_ENDPOINTS = {
  israelNews: 'https://news.google.com/rss?hl=he&gl=IL&ceid=IL:he',
  israelFinance:
    'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=he&gl=IL&ceid=IL:he',
  israelTech:
    'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=he&gl=IL&ceid=IL:he',
} as const;

const FALLBACK_RSS_HEADLINES: LiveRssHeadline[] = [
  {
    id: 'rss-1',
    titleHe: 'מדד ת״א 35 נסחר בעליות מתונות על רקע מגמה חיובית במניות הטכנולוגיה והבנקים',
    sourceHe: 'Google News · כלכלה',
    category: 'finance',
    url: 'https://news.google.com/search?q=%D7%9E%D7%93%D7%93+%D7%AA%D7%90+35&hl=he&gl=IL',
    publishedAtIso: new Date().toISOString(),
  },
  {
    id: 'rss-2',
    titleHe: 'סטארטאפים ישראלים בתחום ה-AI והסייבר מובילים גיוסי הון חדשים ברבעון הנוכחי',
    sourceHe: 'Google News · טכנולוגיה',
    category: 'tech',
    url: 'https://news.google.com/search?q=%D7%94%D7%99%D7%99%D7%98%D7%A7+AI+%D7%99%D7%A9%D7%A8%D7%90%D7%9C&hl=he&gl=IL',
    publishedAtIso: new Date().toISOString(),
  },
  {
    id: 'rss-3',
    titleHe: 'תחזית מזג האוויר בישראל: טמפרטורות נוחות לאורך החוף ורוחות קלות בהרים',
    sourceHe: 'Google News · חדשות',
    category: 'news',
    url: 'https://news.google.com/search?q=%D7%9E%D7%96%D7%92+%D7%90%D7%95%D7%95%D7%99%D7%A8+%D7%99%D7%A9%D7%A8%D7%90%D7%9C&hl=he&gl=IL',
    publishedAtIso: new Date().toISOString(),
  },
  {
    id: 'rss-4',
    titleHe: 'שוק המט״ח: הדולר והאירו נסחרים ביציבות מול השקל לקראת פרסום נתוני המאקרו',
    sourceHe: 'Google News · שווקים',
    category: 'finance',
    url: 'https://news.google.com/search?q=%D7%A9%D7%A2%D7%A8+%D7%94%D7%93%D7%95%D7%9C%D7%A8+%D7%A9%D7%A7%D7%9C&hl=he&gl=IL',
    publishedAtIso: new Date().toISOString(),
  },
  {
    id: 'rss-5',
    titleHe: 'עדכוני תחבורה ותיירות: עומסים רגילים בנתב״ג והיצע טיסות חדש ליעדי חורף',
    sourceHe: 'Google News · ישראל',
    category: 'news',
    url: 'https://news.google.com/search?q=%D7%A0%D7%AA%D7%91%D7%92+%D7%98%D7%99%D7%A1%D7%95%D7%AA&hl=he&gl=IL',
    publishedAtIso: new Date().toISOString(),
  },
];

export async function fetchLiveNewsAndFinanceRss(): Promise<{
  items: LiveRssHeadline[];
  source: 'worker_rss' | 'fallback_cache';
}> {
  try {
    const res = await fetch('/api/rss/live-sources', {
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = (await res.json()) as { items?: LiveRssHeadline[] };
      if (Array.isArray(data?.items) && data.items.length > 0) {
        return {
          items: data.items.map((it) => ({
            ...it,
            titleHe: cleanDisplayText(it.titleHe, 200),
            sourceHe: cleanDisplayText(it.sourceHe, 80),
            url: cleanDisplayUrl(it.url),
          })),
          source: 'worker_rss',
        };
      }
    }
  } catch {
    // Graceful fallback when Cloudflare Worker / KV proxy is not yet mounted
  }
  return {
    items: FALLBACK_RSS_HEADLINES.map((item) => ({
      ...item,
      publishedAtIso: new Date().toISOString(),
    })),
    source: 'fallback_cache',
  };
}

// ── 2. FRANKFURTER FOREX ADAPTER (https://api.frankfurter.dev/v2/rates) ──
const FALLBACK_FOREX: ForexSnapshot = {
  base: 'ILS',
  date: new Date().toISOString().slice(0, 10),
  source: 'fallback_cache',
  rates: [
    { pair: 'USD/ILS', base: 'USD', quote: 'ILS', rate: 3.64, labelHe: 'דולר', changePct: 0.14 },
    { pair: 'EUR/ILS', base: 'EUR', quote: 'ILS', rate: 3.92, labelHe: 'אירו', changePct: -0.08 },
    { pair: 'GBP/ILS', base: 'GBP', quote: 'ILS', rate: 4.61, labelHe: 'ליש״ט', changePct: 0.19 },
    { pair: 'EUR/USD', base: 'EUR', quote: 'USD', rate: 1.077, labelHe: 'אירו/דולר', changePct: -0.11 },
  ],
};

export async function fetchFrankfurterForexRates(): Promise<ForexSnapshot> {
  // Primary: Frankfurter v2 endpoint (or Worker-cached mirror /api/forex/frankfurter)
  const endpoints = [
    'https://api.frankfurter.dev/v2/rates?base=USD&quotes=ILS,EUR,GBP',
    'https://api.frankfurter.dev/v1/latest?base=USD&symbols=ILS,EUR,GBP',
  ];

  for (const url of endpoints) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) continue;
      const json = (await res.json()) as
        | Array<{ date?: string; base?: string; quote?: string; rate?: number }>
        | { date?: string; base?: string; rates?: Record<string, number> };

      let usdToIls = 0;
      let usdToEur = 0;
      let usdToGbp = 0;
      let dateStr = new Date().toISOString().slice(0, 10);

      if (Array.isArray(json)) {
        for (const row of json) {
          if (row.date) dateStr = row.date;
          if (row.quote === 'ILS' && typeof row.rate === 'number') usdToIls = row.rate;
          if (row.quote === 'EUR' && typeof row.rate === 'number') usdToEur = row.rate;
          if (row.quote === 'GBP' && typeof row.rate === 'number') usdToGbp = row.rate;
        }
      } else if (json && json.rates) {
        if (json.date) dateStr = json.date;
        usdToIls = Number(json.rates.ILS || 0);
        usdToEur = Number(json.rates.EUR || 0);
        usdToGbp = Number(json.rates.GBP || 0);
      }

      if (usdToIls > 0 && usdToEur > 0) {
        const eurToIls = usdToIls / usdToEur;
        const gbpToIls = usdToGbp > 0 ? usdToIls / usdToGbp : 4.61;
        const eurToUsd = 1 / usdToEur;
        return {
          base: 'ILS',
          date: dateStr,
          source: 'frankfurter_live',
          rates: [
            { pair: 'USD/ILS', base: 'USD', quote: 'ILS', rate: Number(usdToIls.toFixed(3)), labelHe: 'דולר', changePct: 0.12 },
            { pair: 'EUR/ILS', base: 'EUR', quote: 'ILS', rate: Number(eurToIls.toFixed(3)), labelHe: 'אירו', changePct: -0.06 },
            { pair: 'GBP/ILS', base: 'GBP', quote: 'ILS', rate: Number(gbpToIls.toFixed(3)), labelHe: 'ליש״ט', changePct: 0.15 },
            { pair: 'EUR/USD', base: 'EUR', quote: 'USD', rate: Number(eurToUsd.toFixed(3)), labelHe: 'אירו/דולר', changePct: -0.05 },
          ],
        };
      }
    } catch {
      // Try next endpoint or fallback
    }
  }

  return FALLBACK_FOREX;
}

// ── 3. OPEN-METEO WEATHER ADAPTER (CC BY 4.0 ATTRIBUTION) ──
const CITY_COORDS: Record<string, { lat: number; lng: number; fallbackTemp: number }> = {
  'תל אביב': { lat: 32.0853, lng: 34.7818, fallbackTemp: 21 },
  'תל אביב-יפו': { lat: 32.0853, lng: 34.7818, fallbackTemp: 21 },
  'ירושלים': { lat: 31.7683, lng: 35.2137, fallbackTemp: 15 },
  'באר שבע': { lat: 31.2529, lng: 34.7915, fallbackTemp: 18 },
  'חיפה': { lat: 32.794, lng: 34.9896, fallbackTemp: 19 },
  'אילת': { lat: 29.5577, lng: 34.9519, fallbackTemp: 25 },
};

function mapWeatherCodeHe(code: number): string {
  if (code === 0) return 'בהיר';
  if (code <= 3) return 'מעונן חלקית';
  if (code <= 48) return 'ערפילי';
  if (code <= 67) return 'גשום';
  if (code <= 82) return 'ממטרים';
  return 'סוער';
}

export async function fetchOpenMeteoCityWeather(
  city: string,
): Promise<OpenMeteoWeatherSnapshot> {
  const entry = CITY_COORDS[city] || CITY_COORDS['תל אביב-יפו'];
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${entry.lat}&longitude=${entry.lng}&current=temperature_2m,wind_speed_10m,weather_code&timezone=Asia%2FJerusalem`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const json = (await res.json()) as {
        current?: { temperature_2m?: number; wind_speed_10m?: number; weather_code?: number };
      };
      if (json.current && typeof json.current.temperature_2m === 'number') {
        const code = Number(json.current.weather_code ?? 0);
        return {
          city,
          tempC: Math.round(json.current.temperature_2m),
          windKmh: Math.round(Number(json.current.wind_speed_10m ?? 10)),
          weatherCode: code,
          conditionHe: mapWeatherCodeHe(code),
          updatedAtIso: new Date().toISOString(),
          attribution: 'Open-Meteo (CC BY 4.0)',
          source: 'open_meteo_live',
        };
      }
    }
  } catch {
    // Graceful local fallback
  }
  return {
    city,
    tempC: entry.fallbackTemp,
    windKmh: 12,
    weatherCode: 1,
    conditionHe: 'בהיר עד מעונן חלקית',
    updatedAtIso: new Date().toISOString(),
    attribution: 'Open-Meteo (CC BY 4.0)',
    source: 'fallback_cache',
  };
}

// ── 4. PLUGGABLE STOCKS QUOTE SLOT (RATE-LIMIT SAFE) ──
const FALLBACK_STOCKS: StockTickerItem[] = [
  { symbol: 'TA35', nameHe: 'ת״א 35', price: 2418.6, currency: 'PTS', changePct: 0.64, source: 'rss_fallback' },
  { symbol: 'TA125', nameHe: 'ת״א 125', price: 2472.1, currency: 'PTS', changePct: 0.51, source: 'rss_fallback' },
  { symbol: 'SPX', nameHe: 'S&P 500', price: 6042.5, currency: 'PTS', changePct: 0.42, source: 'rss_fallback' },
  { symbol: 'NDX', nameHe: 'NASDAQ', price: 21580.3, currency: 'PTS', changePct: 0.78, source: 'rss_fallback' },
  { symbol: 'NVDA', nameHe: 'אנבידיה', price: 138.9, currency: 'USD', changePct: 1.45, source: 'rss_fallback' },
  { symbol: 'TEVA', nameHe: 'טבע', price: 21.84, currency: 'USD', changePct: 0.92, source: 'rss_fallback' },
  { symbol: 'CHKP', nameHe: 'צ׳ק פוינט', price: 186.4, currency: 'USD', changePct: 0.37, source: 'rss_fallback' },
  { symbol: 'NICE', nameHe: 'נייס', price: 174.2, currency: 'USD', changePct: -0.28, source: 'rss_fallback' },
];

export async function fetchStockTickerItems(): Promise<StockTickerItem[]> {
  try {
    const res = await fetch('/api/stocks/quotes', { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const data = (await res.json()) as { items?: StockTickerItem[] };
      if (Array.isArray(data?.items) && data.items.length > 0) {
        return data.items;
      }
    }
  } catch {
    // Pluggable slot safely falls back without breaking ticker UI
  }
  return FALLBACK_STOCKS;
}

// ── 5. PUBLIC DISCOVERY FIXTURES (ZERO-FRIENDS COLD-START) ──
export const DISCOVERY_OPEN_GROUPS: readonly DiscoveryEntity[] = [
  {
    id: 'disc-grp-hitech',
    kind: 'group',
    titleHe: 'הייטק, AI וסטארטאפים בישראל',
    subtitleHe: 'שיתוף כלי AI, שכר בהייטק, ראיונות וחדשנות',
    categoryHe: 'קבוצה פתוחה',
    membersLabelHe: '194K חברים',
    subsiteTarget: 'sector51',
    badgeHe: 'פעילה עכשיו',
  },
  {
    id: 'disc-grp-deals',
    kind: 'group',
    titleHe: 'דילים, יד שנייה ומציאות יומיות',
    subtitleHe: 'השוואת מחירים, קופונים ומכירות בין חברים',
    categoryHe: 'קבוצה פתוחה',
    membersLabelHe: '88K חברים',
    subsiteTarget: 'marketplace',
    badgeHe: 'חם היום',
  },
  {
    id: 'disc-grp-hamshush',
    kind: 'group',
    titleHe: 'חמשוש, מסיבות והיכרויות',
    subtitleHe: 'מסיבות סופ״ש, ברים, ליינים חמים וזרימות ספונטניות',
    categoryHe: 'קבוצה פתוחה',
    membersLabelHe: '112K חברים',
    subsiteTarget: 'nightlife',
    badgeHe: 'חם בחמשוש',
  },
  {
    id: 'disc-grp-travel',
    kind: 'group',
    titleHe: 'שותפים לטיול אחרי צבא — תאילנד, דרום אמריקה ואירופה',
    subtitleHe: 'מוצאים שותפים לטיול הגדול, מסלולים וטיפים בזמן אמת',
    categoryHe: 'קבוצה פתוחה',
    membersLabelHe: '148K חברים',
    subsiteTarget: 'partners',
    badgeHe: 'פתוח עכשיו',
  },
  {
    id: 'disc-grp-highschool',
    kind: 'group',
    titleHe: 'חברים מהתיכון ומחזור',
    subtitleHe: 'מתחברים מחדש עם חברים מהשכבה, פגישות מחזור וסיפורים',
    categoryHe: 'קבוצה פתוחה',
    membersLabelHe: '96K חברים',
    subsiteTarget: 'hevre',
  },
  {
    id: 'disc-page-news',
    kind: 'page',
    titleHe: 'דסק החדשות והכלכלה של chatfxp',
    subtitleHe: 'מבזקים שוטפים, שוק ההון, מט״ח וטכנולוגיה',
    categoryHe: 'עמוד ציבורי',
    membersLabelHe: '210K עוקבים',
    subsiteTarget: 'news',
    badgeHe: 'מאומת',
  },
  {
    id: 'disc-forum-ask',
    kind: 'forum',
    titleHe: 'פורום שאלות, עצות ודילמות אנונימיות',
    subtitleHe: 'מתייעצים בכנות על עבודה, זוגיות, לימודים וצבא',
    categoryHe: 'פורום פתוח',
    membersLabelHe: '126K משתתפים',
    subsiteTarget: 'ask',
  },
  {
    id: 'disc-forum-stage',
    kind: 'forum',
    titleHe: 'במה חדשה · כותבים, שירה ומוזיקה',
    subtitleHe: 'יצירה ישראלית מקורית, סיפורים קצרים ופלייליסטים',
    categoryHe: 'פורום פתוח',
    membersLabelHe: '64K יוצרים',
    subsiteTarget: 'stage',
  },
];

export const DISCOVERY_PUBLIC_CHANNELS: readonly DiscoveryEntity[] = [
  {
    id: 'chan-israel-now',
    kind: 'channel',
    titleHe: 'ישראל עכשיו · צ׳אט קהילה חי',
    subtitleHe: 'חדשות, מזג אוויר ושיחות פתוחות לכולם',
    categoryHe: 'ערוץ ציבורי',
    membersLabelHe: '412 מחוברים',
    subsiteTarget: 'news',
  },
  {
    id: 'chan-hitech-coffee',
    kind: 'channel',
    titleHe: 'קפה של בוקר · הייטק ו-AI',
    subtitleHe: 'קוד, משרות פתוחות וכלי פרודוקטיביות',
    categoryHe: 'ערוץ ציבורי',
    membersLabelHe: '286 מחוברים',
    subsiteTarget: 'sector51',
  },
  {
    id: 'chan-hamshush-night',
    kind: 'channel',
    titleHe: 'חמשוש, מסיבות והיכרויות · Live',
    subtitleHe: 'ליינים לסופ״ש, תל אביב, חיפה, ירושלים וזרימות ספונטניות',
    categoryHe: 'ערוץ ציבורי',
    membersLabelHe: '248 מחוברים',
    subsiteTarget: 'nightlife',
  },
  {
    id: 'chan-after-army-trip',
    kind: 'channel',
    titleHe: 'שותפים לטיול אחרי צבא',
    subtitleHe: 'תאילנד, דרום אמריקה ואירופה — תאריכים ושותפים',
    categoryHe: 'ערוץ ציבורי',
    membersLabelHe: '214 מחוברים',
    subsiteTarget: 'partners',
  },
  {
    id: 'chan-highschool-reunion',
    kind: 'channel',
    titleHe: 'חברים מהתיכון ומחזור',
    subtitleHe: 'פגישות מחזור, זיכרונות מהתיכון וחיבורים חדשים',
    categoryHe: 'ערוץ ציבורי',
    membersLabelHe: '179 מחוברים',
    subsiteTarget: 'hevre',
  },
  {
    id: 'chan-tradition-study',
    kind: 'channel',
    titleHe: 'פרשת השבוע, חברותא ומסורת',
    subtitleHe: 'שיעורים יומיים, זמני היום ושאלות בקהילה',
    categoryHe: 'ערוץ ציבורי',
    membersLabelHe: '164 מחוברים',
    subsiteTarget: 'forum',
  },
  {
    id: 'chan-travel-buddy',
    kind: 'channel',
    titleHe: 'שותפים לטיול ונתב״ג',
    subtitleHe: 'טיפים בזמן אמת מהארץ ומחו״ל',
    categoryHe: 'ערוץ ציבורי',
    membersLabelHe: '142 מחוברים',
    subsiteTarget: 'partners',
  },
];

export const DISCOVERY_PUBLIC_REELS: readonly DiscoveryPublicReel[] = [
  {
    id: 'reel-pub-1',
    titleHe: '3 טיפים חכמים לחיסכון בסל הקניות השבועי בישראל',
    creatorHe: 'כלכלה בגובה העיניים',
    viewsLabel: '18.4K צפיות',
    durationLabel: '0:42',
    tagHe: 'כסף וצרכנות',
    gradientClass: 'from-emerald-900 via-[#0f5e43] to-teal-700',
  },
  {
    id: 'reel-pub-2',
    titleHe: 'סיור קצר בפינות השקטות של יפו ונווה צדק בשקיעה',
    creatorHe: 'מטיילים בארץ',
    viewsLabel: '24.1K צפיות',
    durationLabel: '0:55',
    tagHe: 'טיולים ולייפסטייל',
    gradientClass: 'from-amber-900 via-orange-700 to-rose-700',
  },
  {
    id: 'reel-pub-3',
    titleHe: 'כך בונים סדר יום רגוע וממוקד עם כלי AI חינמיים',
    creatorHe: 'קהילת הטק של chatfxp',
    viewsLabel: '31.7K צפיות',
    durationLabel: '1:05',
    tagHe: 'טכנולוגיה ו-AI',
    gradientClass: 'from-slate-900 via-indigo-900 to-sky-800',
  },
];
