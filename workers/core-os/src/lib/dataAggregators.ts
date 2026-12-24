import type {
  DailyDigestSnapshot,
  FlightDestinationInfo,
  FlightsSnapshot,
  MarketsSnapshot,
  MediaQueueItem,
  MediaQueueSnapshot,
  NewsItem,
  NewsSnapshot,
  SiteCartridge,
  WeatherCityPoint,
  WeatherSnapshot,
} from '../types';
import { runGuardedLlm, sanitizeZeroTechHebrew } from './aiGateway';

// ── 1. Clocks & Date (/api/tools/time) ────────────────────────────────────────
const WORLD_CLOCK_CITIES = [
  { id: 'tlv', nameHe: 'תל אביב', tz: 'Asia/Jerusalem' },
  { id: 'lon', nameHe: 'לונדון', tz: 'Europe/London' },
  { id: 'nyc', nameHe: 'ניו יורק', tz: 'America/New_York' },
  { id: 'bkk', nameHe: 'בנגקוק', tz: 'Asia/Bangkok' },
  { id: 'tyo', nameHe: 'טוקיו', tz: 'Asia/Tokyo' },
  { id: 'lax', nameHe: 'לוס אנג׳לס', tz: 'America/Los_Angeles' },
  { id: 'bue', nameHe: 'בואנוס איירס', tz: 'America/Argentina/Buenos_Aires' },
] as const;

export function buildTimePayload(cartridge: SiteCartridge) {
  const now = new Date();
  const tz = cartridge.timezone || 'Asia/Jerusalem';
  const localTime = new Intl.DateTimeFormat('he-IL', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(now);
  const localHour = Number(
    new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: '2-digit', hour12: false }).format(now),
  );
  const gregorianDateHe = new Intl.DateTimeFormat('he-IL', {
    timeZone: tz,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  let hebrewDateHe = '';
  try {
    hebrewDateHe = new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
      timeZone: tz,
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now);
  } catch {
    hebrewDateHe = gregorianDateHe;
  }

  const dayPartHe =
    localHour >= 5 && localHour < 12
      ? 'בוקר'
      : localHour >= 12 && localHour < 17
        ? 'צהריים'
        : localHour >= 17 && localHour < 21
          ? 'ערב'
          : 'לילה';

  const worldClocks = WORLD_CLOCK_CITIES.map((c) => ({
    id: c.id,
    nameHe: c.nameHe,
    timezone: c.tz,
    time: new Intl.DateTimeFormat('he-IL', {
      timeZone: c.tz,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(now),
  }));

  return {
    ok: true,
    siteId: cartridge.siteId,
    timezone: tz,
    lastUpdated: now.toISOString(),
    localTime,
    localHour: Number.isFinite(localHour) ? localHour : 12,
    dayPartHe,
    gregorianDateHe,
    hebrewDateHe,
    worldClocks,
  };
}

// ── 2. Weather & Extreme Hazards (/api/data/weather) ──────────────────────────
const WEATHER_CITIES: ReadonlyArray<{
  id: string;
  nameHe: string;
  nameEn: string;
  continent: WeatherCityPoint['continent'];
  lat: number;
  lng: number;
  fallbackTempC: number;
}> = [
  { id: 'tlv', nameHe: 'תל אביב-יפו', nameEn: 'Tel Aviv', continent: 'Israel', lat: 32.0853, lng: 34.7818, fallbackTempC: 21 },
  { id: 'jlm', nameHe: 'ירושלים', nameEn: 'Jerusalem', continent: 'Israel', lat: 31.7683, lng: 35.2137, fallbackTempC: 16 },
  { id: 'hfa', nameHe: 'חיפה', nameEn: 'Haifa', continent: 'Israel', lat: 32.794, lng: 34.9896, fallbackTempC: 19 },
  { id: 'eth', nameHe: 'אילת', nameEn: 'Eilat', continent: 'Israel', lat: 29.5577, lng: 34.9519, fallbackTempC: 24 },
  { id: 'lon', nameHe: 'לונדון', nameEn: 'London', continent: 'Europe', lat: 51.5072, lng: -0.1276, fallbackTempC: 9 },
  { id: 'ath', nameHe: 'אתונה', nameEn: 'Athens', continent: 'Europe', lat: 37.9838, lng: 23.7275, fallbackTempC: 15 },
  { id: 'bkk', nameHe: 'בנגקוק', nameEn: 'Bangkok', continent: 'Asia', lat: 13.7563, lng: 100.5018, fallbackTempC: 31 },
  { id: 'tyo', nameHe: 'טוקיו', nameEn: 'Tokyo', continent: 'Asia', lat: 35.6762, lng: 139.6503, fallbackTempC: 11 },
  { id: 'nyc', nameHe: 'ניו יורק', nameEn: 'New York', continent: 'North America', lat: 40.7128, lng: -74.006, fallbackTempC: 6 },
  { id: 'bue', nameHe: 'בואנוס איירס', nameEn: 'Buenos Aires', continent: 'South America', lat: -34.6037, lng: -58.3816, fallbackTempC: 27 },
  { id: 'syd', nameHe: 'סידני', nameEn: 'Sydney', continent: 'Oceania', lat: -33.8688, lng: 151.2093, fallbackTempC: 25 },
];

function weatherCodeToHebrew(code: number): string {
  if (code === 0) return 'בהיר';
  if (code <= 3) return 'מעונן חלקית';
  if (code === 45 || code === 48) return 'ערפל';
  if (code >= 51 && code <= 67) return 'גשם';
  if (code >= 71 && code <= 77) return 'שלג';
  if (code >= 80 && code <= 82) return 'ממטרים';
  if (code >= 95) return 'סופת רעמים';
  return 'נעים';
}

function detectHazard(tempC: number, windKmh: number, code: number): string | null {
  if (tempC >= 37) return 'עומס חום קיצוני — מומלץ לשתות הרבה מים';
  if (tempC <= 1) return 'קרה קיצונית — היערכו בהתאם';
  if (windKmh >= 55) return 'רוחות חזקות במיוחד';
  if (code >= 95) return 'אזהרת סופת ברקים ורעמים';
  return null;
}

export function buildFallbackWeatherSnapshot(siteId: string): WeatherSnapshot {
  const points: WeatherCityPoint[] = WEATHER_CITIES.map((c) => ({
    id: c.id,
    nameHe: c.nameHe,
    nameEn: c.nameEn,
    continent: c.continent,
    tempC: c.fallbackTempC,
    feelsLikeC: c.fallbackTempC,
    windKmh: 12,
    weatherCode: 1,
    conditionHe: 'בהיר ונעים',
    hazardHe: null,
  }));
  return groupWeatherPoints(siteId, points);
}

function groupWeatherPoints(siteId: string, points: WeatherCityPoint[]): WeatherSnapshot {
  const local = points.filter((p) => p.continent === 'Israel');
  const globalByContinent: Record<string, WeatherCityPoint[]> = {};
  const hazards: WeatherSnapshot['hazards'] = [];

  for (const pt of points) {
    if (pt.continent !== 'Israel') {
      if (!globalByContinent[pt.continent]) globalByContinent[pt.continent] = [];
      globalByContinent[pt.continent].push(pt);
    }
    if (pt.hazardHe) {
      hazards.push({
        cityHe: pt.nameHe,
        severity: pt.tempC >= 39 || pt.weatherCode >= 95 ? 'warning' : 'advisory',
        messageHe: pt.hazardHe,
      });
    }
  }
  return {
    siteId,
    lastUpdated: new Date().toISOString(),
    local,
    globalByContinent,
    hazards,
  };
}

export async function refreshWeatherSnapshot(env: Env, siteId: string): Promise<WeatherSnapshot> {
  const key = `weather:${siteId}`;
  try {
    const lats = WEATHER_CITIES.map((c) => c.lat).join(',');
    const lngs = WEATHER_CITIES.map((c) => c.lng).join(',');
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lngs}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto`,
      { signal: AbortSignal.timeout(4500) },
    );
    if (!res.ok) throw new Error(`open-meteo HTTP ${res.status}`);
    const payload = (await res.json()) as
      | Array<{ current?: { temperature_2m?: number; apparent_temperature?: number; weather_code?: number; wind_speed_10m?: number } }>
      | { current?: { temperature_2m?: number; apparent_temperature?: number; weather_code?: number; wind_speed_10m?: number } };

    const arr = Array.isArray(payload) ? payload : [payload];
    const points: WeatherCityPoint[] = WEATHER_CITIES.map((c, idx) => {
      const cur = arr[idx]?.current;
      const rawTemp = cur?.temperature_2m;
      const tempC = typeof rawTemp === 'number' && Number.isFinite(rawTemp) ? Math.round(rawTemp * 10) / 10 : c.fallbackTempC;
      const rawFeels = cur?.apparent_temperature;
      const feelsLikeC = typeof rawFeels === 'number' && Number.isFinite(rawFeels) ? Math.round(rawFeels * 10) / 10 : tempC;
      const rawWind = cur?.wind_speed_10m;
      const windKmh = typeof rawWind === 'number' && Number.isFinite(rawWind) ? Math.round(rawWind) : 12;
      const weatherCode = typeof cur?.weather_code === 'number' && Number.isFinite(cur.weather_code) ? cur.weather_code : 1;
      return {
        id: c.id,
        nameHe: c.nameHe,
        nameEn: c.nameEn,
        continent: c.continent,
        tempC,
        feelsLikeC,
        windKmh,
        weatherCode,
        conditionHe: weatherCodeToHebrew(weatherCode),
        hazardHe: detectHazard(tempC, windKmh, weatherCode),
      };
    });

    const snap = groupWeatherPoints(siteId, points);
    await env.SNAPSHOTS.put(key, JSON.stringify(snap), { expirationTtl: 7200 });
    return snap;
  } catch {
    // Never overwrite valid cached snapshot on upstream error
    const existing = await env.SNAPSHOTS.get(key);
    if (existing) {
      try {
        return JSON.parse(existing) as WeatherSnapshot;
      } catch {
        // fall through
      }
    }
    return buildFallbackWeatherSnapshot(siteId);
  }
}

export async function getWeatherSnapshot(env: Env, siteId: string): Promise<WeatherSnapshot> {
  const raw = await env.SNAPSHOTS.get(`weather:${siteId}`);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as WeatherSnapshot;
      if (Array.isArray(parsed.local) && parsed.local.every((c) => typeof c.tempC === 'number')) {
        return parsed;
      }
    } catch {
      // fall through
    }
  }
  return buildFallbackWeatherSnapshot(siteId);
}

// ── 3. Markets & Economy (/api/data/markets) ──────────────────────────────────
export function buildFallbackMarketsSnapshot(siteId: string): MarketsSnapshot {
  return {
    siteId,
    lastUpdated: new Date().toISOString(),
    fx: [
      { pair: 'USD/ILS', nameHe: 'דולר אמריקאי', rate: 3.63, changePct24h: -0.14 },
      { pair: 'EUR/ILS', nameHe: 'אירו', rate: 3.89, changePct24h: 0.11 },
      { pair: 'GBP/ILS', nameHe: 'לירה שטרלינג', rate: 4.58, changePct24h: 0.08 },
    ],
    stocks: [
      { symbol: 'TA-35', nameHe: 'ת״א 35', price: 2410.5, currency: 'PTS', changePct24h: 0.46 },
      { symbol: 'S&P 500', nameHe: 'S&P 500', price: 5985.2, currency: 'PTS', changePct24h: 0.58 },
      { symbol: 'NASDAQ', nameHe: 'נאסד״ק', price: 19740.8, currency: 'PTS', changePct24h: 0.84 },
      { symbol: 'NVDA', nameHe: 'אנבידיה', price: 138.4, currency: 'USD', changePct24h: 1.42 },
    ],
    metals: [
      { symbol: 'XAU', nameHe: 'זהב (אונקיה)', priceUsd: 2638.5, unit: 'oz', changePct24h: 0.35 },
      { symbol: 'XAG', nameHe: 'כסף (אונקיה)', priceUsd: 30.2, unit: 'oz', changePct24h: 0.51 },
    ],
    crypto: [
      { symbol: 'BTC', nameHe: 'ביטקוין', priceUsd: 96800, changePct24h: 1.4 },
      { symbol: 'ETH', nameHe: 'את׳ריום', priceUsd: 3440, changePct24h: 0.8 },
    ],
    fuelIsrael: {
      octane95IlsPerLiter: 7.18,
      selfServiceNoteHe: 'מחיר מירבי לליטר בנזין 95 אוקטן בשירות עצמי (כולל מע״מ)',
      updatedMonth: new Date().toISOString().slice(0, 7),
    },
  };
}

export async function refreshMarketsSnapshot(env: Env, siteId: string): Promise<MarketsSnapshot> {
  const key = `markets_v2:${siteId}`;
  const base = buildFallbackMarketsSnapshot(siteId);
  let gotLive = false;

  try {
    const fxRes = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(3500) });
    if (fxRes.ok) {
      const fxData = (await fxRes.json()) as { rates?: { ILS?: number; EUR?: number; GBP?: number } };
      const ils = fxData.rates?.ILS;
      const eur = fxData.rates?.EUR;
      const gbp = fxData.rates?.GBP;
      if (typeof ils === 'number' && ils > 0) {
        base.fx[0].rate = Number(ils.toFixed(3));
        if (typeof eur === 'number' && eur > 0) base.fx[1].rate = Number((ils / eur).toFixed(3));
        if (typeof gbp === 'number' && gbp > 0) base.fx[2].rate = Number((ils / gbp).toFixed(3));
        gotLive = true;
      }
    }
  } catch {
    // Keep base FX
  }

  try {
    const cgRes = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd&include_24hr_change=true',
      { headers: { 'User-Agent': 'chatfxp-core-os/1.0' }, signal: AbortSignal.timeout(3500) },
    );
    if (cgRes.ok) {
      const cg = (await cgRes.json()) as Record<string, { usd?: number; usd_24h_change?: number }>;
      if (typeof cg.bitcoin?.usd === 'number') {
        base.crypto[0] = {
          symbol: 'BTC',
          nameHe: 'ביטקוין',
          priceUsd: cg.bitcoin.usd,
          changePct24h: Number((cg.bitcoin.usd_24h_change ?? 0).toFixed(2)),
        };
        gotLive = true;
      }
      if (typeof cg.ethereum?.usd === 'number') {
        base.crypto[1] = {
          symbol: 'ETH',
          nameHe: 'את׳ריום',
          priceUsd: cg.ethereum.usd,
          changePct24h: Number((cg.ethereum.usd_24h_change ?? 0).toFixed(2)),
        };
      }
    }
  } catch {
    // Keep base crypto
  }

  if (gotLive) {
    base.lastUpdated = new Date().toISOString();
    await env.SNAPSHOTS.put(key, JSON.stringify(base), { expirationTtl: 7200 });
    return base;
  }

  const existing = await env.SNAPSHOTS.get(key);
  if (existing) {
    try {
      return JSON.parse(existing) as MarketsSnapshot;
    } catch {
      // fall through
    }
  }
  await env.SNAPSHOTS.put(key, JSON.stringify(base), { expirationTtl: 3600 });
  return base;
}

export async function getMarketsSnapshot(env: Env, siteId: string): Promise<MarketsSnapshot> {
  const raw = await env.SNAPSHOTS.get(`markets_v2:${siteId}`);
  if (raw) {
    try {
      return JSON.parse(raw) as MarketsSnapshot;
    } catch {
      // fall through
    }
  }
  return buildFallbackMarketsSnapshot(siteId);
}

// ── 4. Flights & Global Passport (/api/data/flights) ──────────────────────────
const DEFAULT_FLIGHTS: Record<string, FlightDestinationInfo> = {
  israel: {
    country: 'israel',
    labelHe: 'ישראל · חופשות בארץ ואילת',
    hubs: ['TLV (נתב״ג)', 'ETM (רמון אילת)'],
    avgFlightHoursFromTlv: 1,
    estRoundTripUsd: 110,
    bestSeasonHe: 'אביב וסתיו (מרץ–מאי, אוקטובר–נובמבר)',
    highlightsHe: ['אילת והים האדום', 'צימרים וגליל עליון', 'סופ״ש ים המלח'],
    statusNoteHe: 'תנועת טיסות פנים ושדות תעופה פעילים כסדרם.',
  },
  thailand: {
    country: 'thailand',
    labelHe: 'תאילנד · בנגקוק, צ׳אנג מאי והאיים',
    hubs: ['BKK (סוברנבומי)', 'HKT (פוקט)', 'CNX (צ׳אנג מאי)'],
    avgFlightHoursFromTlv: 10.5,
    estRoundTripUsd: 790,
    bestSeasonHe: 'נובמבר–מרץ (עונה יבשה ונעימה)',
    highlightsHe: ['קופנגן וקוסמוי', 'בתי קפה ונוודות בצ׳אנג מאי', 'רופטופים ואוכל רחוב בבנגקוק'],
    statusNoteHe: 'ביקוש גבוה לטיסות ישירות ועצירות ביניים נוחות.',
  },
  europe: {
    country: 'europe',
    labelHe: 'אירופה · יוון, ספרד, איטליה ולונדון',
    hubs: ['ATH (אתונה)', 'BCN (ברצלונה)', 'FCO (רומא)', 'LHR (לונדון)'],
    avgFlightHoursFromTlv: 3.5,
    estRoundTripUsd: 265,
    bestSeasonHe: 'אפריל–יוני וספטמבר–אוקטובר',
    highlightsHe: ['סופ״ש קצר באתונה', 'תרבות ואוכל ברומא', 'הופעות ושווקים בלונדון'],
    statusNoteHe: 'זמינות גבוהה של טיסות לואו-קוסט וישירות.',
  },
  japan: {
    country: 'japan',
    labelHe: 'יפן ואסיה · טוקיו, קיוטו ואוסקה',
    hubs: ['NRT / HND (טוקיו)', 'KIX (אוסקה)'],
    avgFlightHoursFromTlv: 13.5,
    estRoundTripUsd: 1020,
    bestSeasonHe: 'מרץ–מאי (פריחת הדובדבן) ואוקטובר–נובמבר',
    highlightsHe: ['שיבויה ואקיהברה בטוקיו', 'מקדשים וגנים בקיוטו', 'ראמן ולילה באוסקה'],
    statusNoteHe: 'מומלץ להזמין JR Pass ו-eSIM מראש.',
  },
  usa: {
    country: 'usa',
    labelHe: 'ארה״ב · ניו יורק, מיאמי ולוס אנג׳לס',
    hubs: ['JFK / EWR (ניו יורק)', 'MIA (מיאמי)', 'LAX (לוס אנג׳לס)'],
    avgFlightHoursFromTlv: 11.5,
    estRoundTripUsd: 920,
    bestSeasonHe: 'מאי–יוני וספטמבר–אוקטובר',
    highlightsHe: ['מנהטן וברוקלין', 'חופי מיאמי', 'רוד-טריפ בקליפורניה'],
    statusNoteHe: 'יש לוודא ESTA או ויזה בתוקף לפני היציאה.',
  },
  latam: {
    country: 'latam',
    labelHe: 'דרום ומרכז אמריקה · מקסיקו, ברזיל וארגנטינה',
    hubs: ['CUN (קנקון)', 'GRU (סאו פאולו)', 'EZE (בואנוס איירס)'],
    avgFlightHoursFromTlv: 16.5,
    estRoundTripUsd: 1180,
    bestSeasonHe: 'דצמבר–מרץ (קיץ בחצי הכדור הדרומי)',
    highlightsHe: ['טולום ומקסיקו סיטי', 'ריו דה ז׳ניירו', 'פטגוניה ובואנוס איירס'],
    statusNoteHe: 'השוואת קונקשנים דרך אירופה חוסכת זמן ועלות.',
  },
};

export async function refreshFlightsSnapshot(env: Env, siteId: string): Promise<FlightsSnapshot> {
  const snap: FlightsSnapshot = {
    siteId,
    lastUpdated: new Date().toISOString(),
    destinations: DEFAULT_FLIGHTS,
  };
  await env.SNAPSHOTS.put(`flights:${siteId}`, JSON.stringify(snap), { expirationTtl: 21600 });
  return snap;
}

export async function getFlightsForCountry(env: Env, siteId: string, rawCountry: string | null) {
  let snap: FlightsSnapshot = { siteId, lastUpdated: new Date().toISOString(), destinations: DEFAULT_FLIGHTS };
  const raw = await env.SNAPSHOTS.get(`flights:${siteId}`);
  if (raw) {
    try {
      snap = JSON.parse(raw) as FlightsSnapshot;
    } catch {
      // keep default
    }
  }
  const c = (rawCountry || '').trim().toLowerCase();
  if (c && c !== 'all' && snap.destinations[c]) {
    return { ok: true, siteId, lastUpdated: snap.lastUpdated, country: c, destination: snap.destinations[c] };
  }
  return { ok: true, siteId, lastUpdated: snap.lastUpdated, country: 'all', destinations: Object.values(snap.destinations) };
}

// ── 5. RSS News & Hot Topics Remix (/api/data/news) ───────────────────────────
const PUBLIC_RSS_FEEDS = [
  { url: 'https://www.ynet.co.il/Integration/StoryRss1854.xml', source: 'ynet מבזקים', category: 'חדשות' },
  { url: 'https://www.calcalist.co.il/GeneralRSS/0,16335,L-8,00.xml', source: 'כלכליסט', category: 'כלכלה וטק' },
  { url: 'https://www.geektime.co.il/feed/', source: 'גיקטיים', category: 'טכנולוגיה' },
  { url: 'https://rss.walla.co.il/feed/4', source: 'וואלה! תרבות', category: 'תרבות' },
] as const;

function decodeXml(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractXmlTag(block: string, tag: string): string {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return m ? decodeXml(m[1]) : '';
}

export async function refreshNewsAndPolls(env: Env, siteId: string): Promise<NewsSnapshot> {
  const key = `news:${siteId}`;
  const batches = await Promise.all(
    PUBLIC_RSS_FEEDS.map(async (src) => {
      try {
        const res = await fetch(src.url, {
          headers: { 'User-Agent': 'chatfxp-core-os/1.0 (+https://chatfxp.com)' },
          signal: AbortSignal.timeout(3500),
        });
        if (!res.ok) return [] as NewsItem[];
        const xml = (await res.text()).slice(0, 160_000);
        const items: NewsItem[] = [];
        const re = /<item\b[\s\S]*?<\/item>/gi;
        let m: RegExpExecArray | null;
        while ((m = re.exec(xml)) !== null && items.length < 6) {
          const b = m[0];
          const title = extractXmlTag(b, 'title').slice(0, 180);
          if (title.length < 5) continue;
          items.push({
            id: `news-${src.source.slice(0, 4)}-${items.length}-${Date.now().toString(36).slice(-4)}`,
            title,
            link: extractXmlTag(b, 'link').slice(0, 400),
            source: src.source,
            category: src.category,
            publishedAt: extractXmlTag(b, 'pubDate') || new Date().toISOString(),
            summary: extractXmlTag(b, 'description').slice(0, 220),
          });
        }
        return items;
      } catch {
        return [] as NewsItem[];
      }
    }),
  );

  const items = batches.flat().slice(0, 20);
  if (items.length === 0) {
    const existing = await env.SNAPSHOTS.get(key);
    if (existing) {
      try {
        return JSON.parse(existing) as NewsSnapshot;
      } catch {
        // fall through
      }
    }
  }

  // Remix top headline into a punchy Hebrew discussion starter + 2-choice micro-poll in D1
  const topHeadline = items[0];
  if (topHeadline) {
    const remix = await runGuardedLlm(
      env,
      `system-news-${siteId}`,
      [
        {
          role: 'system',
          content:
            'אתה עורך קהילה ישראלי שנון וידידותי. הפוך כותרת חדשותית לדיון קצר ולסקר 2 אפשרויות בעברית טבעית (ללא אזכור טכנולוגיה). החזר JSON בלבד: {"starter":"משפט פתיחה לדיון עד 18 מילים","pollQuestion":"שאלת סקר עד 10 מילים","optionA":"אפשרות א עד 5 מילים","optionB":"אפשרות ב עד 5 מילים"}',
        },
        { role: 'user', content: `כותרת: ${topHeadline.title}` },
      ],
      { maxTokens: 150, cacheTtl: 3600 },
    );

    let starter = `ראיתם את זה? "${topHeadline.title}" — מה הדעה האמיתית שלכם על הסיפור הזה?`;
    let pollQ = 'איך אתם רואים את הנושא החם של היום?';
    let optA = 'לגמרי בעד הכיוון הזה';
    let optB = 'עדיף לעצור ולחשוב שוב';

    if (remix) {
      const m = remix.match(/\{[\s\S]*\}/);
      if (m) {
        try {
          const parsed = JSON.parse(m[0]) as { starter?: string; pollQuestion?: string; optionA?: string; optionB?: string };
          if (parsed.starter && parsed.starter.length >= 6) starter = sanitizeZeroTechHebrew(parsed.starter).slice(0, 180);
          if (parsed.pollQuestion && parsed.pollQuestion.length >= 6) pollQ = sanitizeZeroTechHebrew(parsed.pollQuestion).slice(0, 120);
          if (parsed.optionA && parsed.optionA.length >= 2) optA = sanitizeZeroTechHebrew(parsed.optionA).slice(0, 50);
          if (parsed.optionB && parsed.optionB.length >= 2) optB = sanitizeZeroTechHebrew(parsed.optionB).slice(0, 50);
        } catch {
          // keep clean Hebrew defaults
        }
      }
    }

    topHeadline.discussionStarterHe = starter;
    const daySlot = new Date().toISOString().slice(0, 13); // hourly idempotency
    const pollId = `poll-hot-${daySlot.replace(/[^0-9]/g, '')}`;
    await env.DB.prepare(
      `INSERT OR IGNORE INTO micro_polls (id, site_id, group_id, question_he, option_a, option_b, votes_a, votes_b, source_url)
       VALUES (?, ?, 'grp-tech', ?, ?, ?, 7, 6, ?)`,
    )
      .bind(pollId, siteId, pollQ, optA, optB, topHeadline.link)
      .run()
      .catch(() => undefined);
  }

  const snap: NewsSnapshot = {
    siteId,
    lastUpdated: new Date().toISOString(),
    items,
  };
  await env.SNAPSHOTS.put(key, JSON.stringify(snap), { expirationTtl: 7200 });
  return snap;
}

export async function getNewsSnapshot(env: Env, siteId: string): Promise<NewsSnapshot> {
  const raw = await env.SNAPSHOTS.get(`news:${siteId}`);
  if (raw) {
    try {
      return JSON.parse(raw) as NewsSnapshot;
    } catch {
      // fall through
    }
  }
  return { siteId, lastUpdated: new Date().toISOString(), items: [] };
}

// ── 6. Media & Megamix Health Queue (/api/media/queue) ────────────────────────
const CURATED_MEDIA_SOURCES: ReadonlyArray<Omit<MediaQueueItem, 'healthy' | 'checkedAt'>> = [
  {
    id: 'yt-lofi-chill-live',
    provider: 'youtube',
    kind: 'megamix',
    titleHe: 'Lofi & Chillout Live · סט רקע נקי לגלישה',
    subtitleHe: 'שידור חי 24/7 ללא הפרעות',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    embedUrl: 'https://www.youtube-nocookie.com/embed/jfKfPfyJRdk',
  },
  {
    id: 'yt-deep-house-megamix',
    provider: 'youtube',
    kind: 'megamix',
    titleHe: 'Deep House & Sunset Megamix · אווירת קיץ',
    subtitleHe: 'מיקס רציף לערב ולסופ״ש',
    url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
    embedUrl: 'https://www.youtube-nocookie.com/embed/4xDzrJKXOOY',
  },
  {
    id: 'ext-1075fm-1342-193431',
    provider: 'radio1075',
    kind: 'live_radio',
    titleHe: 'מגה-מיקס סופ״ש · רדיו חיפה 107.5 FM',
    subtitleHe: 'תוכנית #1342 · פרק 193431 · שידור מיוחד',
    url: 'https://1075.fm/shows/1342/episode/193431',
    embedUrl: null,
  },
  {
    id: 'sp-chillout-lounge',
    provider: 'spotify',
    kind: 'chillout',
    titleHe: 'Spotify Chillout & Acoustic Lounge',
    subtitleHe: 'פלייליסט צ׳יל נקי לעבודה, לימודים וקפה',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DX4WYpdgoIcn6',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX4WYpdgoIcn6',
  },
  {
    id: 'sp-hebrew-standup',
    provider: 'spotify',
    kind: 'standup_podcast',
    titleHe: 'פודקאסטים וסטנדאפ ישראלי ב-Spotify',
    subtitleHe: 'צחוקים, סיפורים ושיחות קלילות בעברית',
    url: 'https://open.spotify.com/show/4rOoJ6Egrf8K2IrywzwOMk',
    embedUrl: 'https://open.spotify.com/embed/show/4rOoJ6Egrf8K2IrywzwOMk',
  },
  {
    id: 'sp-party-megamix',
    provider: 'spotify',
    kind: 'megamix',
    titleHe: 'Spotify Club & Party Megamix',
    subtitleHe: 'להיטי מסיבות, דאנס ואפרו-האוס',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DXaXB8fQg7xif',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DXaXB8fQg7xif',
  },
];

const SOMAFM_FALLBACK: Omit<MediaQueueItem, 'healthy' | 'checkedAt'> = {
  id: 'somafm-groove-salad',
  provider: 'somafm',
  kind: 'fallback_stream',
  titleHe: 'SomaFM Groove Salad · רדיו חי 24/7',
  subtitleHe: 'זרם גיבוי יציב ונקי בכל רגע',
  url: 'https://somafm.com/groovesalad/',
  embedUrl: null,
  streamUrl: 'https://ice2.somafm.com/groovesalad-128-mp3',
};

export async function refreshMediaQueue(env: Env, siteId: string): Promise<MediaQueueSnapshot> {
  const nowIso = new Date().toISOString();
  const quarantinedIds: string[] = [];
  const checkedItems: MediaQueueItem[] = [];

  for (const item of CURATED_MEDIA_SOURCES) {
    let healthy = true;
    if (item.provider === 'youtube') {
      try {
        const oembed = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(item.url)}&format=json`,
          { signal: AbortSignal.timeout(3000) },
        );
        if (!oembed.ok) {
          healthy = false;
          quarantinedIds.push(item.id);
        }
      } catch {
        // Keep healthy on transient network timeout so valid embeds aren't falsely quarantined
      }
    }
    if (healthy) {
      checkedItems.push({ ...item, healthy: true, checkedAt: nowIso });
    }
  }

  const snap: MediaQueueSnapshot = {
    siteId,
    lastUpdated: nowIso,
    primaryLane: checkedItems,
    quarantinedIds,
    fallbackStream: { ...SOMAFM_FALLBACK, healthy: true, checkedAt: nowIso },
  };
  await Promise.all([
    env.SNAPSHOTS.put(`media:queue:${siteId}`, JSON.stringify(snap), { expirationTtl: 14400 }),
    env.SNAPSHOTS.put(`media:quarantine:${siteId}`, JSON.stringify({ quarantinedIds, updatedAt: nowIso }), {
      expirationTtl: 86400,
    }),
  ]);
  return snap;
}

export async function getMediaQueue(env: Env, siteId: string): Promise<MediaQueueSnapshot> {
  const raw = await env.SNAPSHOTS.get(`media:queue:${siteId}`);
  if (raw) {
    try {
      return JSON.parse(raw) as MediaQueueSnapshot;
    } catch {
      // fall through
    }
  }
  const nowIso = new Date().toISOString();
  return {
    siteId,
    lastUpdated: nowIso,
    primaryLane: CURATED_MEDIA_SOURCES.map((i) => ({ ...i, healthy: true, checkedAt: nowIso })),
    quarantinedIds: [],
    fallbackStream: { ...SOMAFM_FALLBACK, healthy: true, checkedAt: nowIso },
  };
}

// ── 7. Daily Digests (08:00 & 20:00 Asia/Jerusalem -> /api/digest/latest) ────
export async function compileDailyDigest(
  env: Env,
  siteId: string,
  edition: 'morning' | 'evening',
): Promise<DailyDigestSnapshot> {
  const [weather, markets, news, threadsRes] = await Promise.all([
    getWeatherSnapshot(env, siteId),
    getMarketsSnapshot(env, siteId),
    getNewsSnapshot(env, siteId),
    env.DB.prepare(
      'SELECT id, title_he, body_he, group_id FROM community_threads WHERE site_id = ? ORDER BY created_at DESC LIMIT 4',
    )
      .bind(siteId)
      .all<{ id: string; title_he: string; body_he: string; group_id: string }>(),
  ]);

  const tlv = weather.local[0];
  const usd = markets.fx[0];
  const weatherSummaryHe = tlv
    ? `${tlv.nameHe}: ${tlv.tempC}°C (${tlv.conditionHe})`
    : 'מזג אוויר נעים ברחבי הארץ';
  const marketsSummaryHe = usd
    ? `דולר: ₪${usd.rate} · בנזין 95: ₪${markets.fuelIsrael.octane95IlsPerLiter}`
    : 'שווקים יציבים היום';

  const bullets: DailyDigestSnapshot['bullets'] = [];
  for (const n of news.items.slice(0, 2)) {
    bullets.push({
      id: n.id,
      headlineHe: n.title,
      summaryHe: n.discussionStarterHe || n.summary || 'עדכון חם מהיום',
      subsite: 'news',
      sourceLabelHe: n.source,
    });
  }
  for (const t of threadsRes.results || []) {
    bullets.push({
      id: t.id,
      headlineHe: t.title_he,
      summaryHe: t.body_he.slice(0, 120),
      subsite: t.group_id.replace(/^grp-/, ''),
      sourceLabelHe: 'מהקהילה',
    });
  }

  const snap: DailyDigestSnapshot = {
    siteId,
    edition,
    lastUpdated: new Date().toISOString(),
    headlineHe: edition === 'morning' ? 'תקציר הבוקר של הקהילה — כל מה שחם עכשיו' : 'סיכום הערב של chatfxp — דיונים, חדשות ומזג אוויר',
    greetingHe: edition === 'morning' ? 'בוקר טוב! קפה לידך? הנה מה שמעניין היום.' : 'ערב טוב! הנה הדברים שהכי דיברו עליהם היום.',
    weatherSummaryHe,
    marketsSummaryHe,
    bullets: bullets.slice(0, 5),
  };

  await env.SNAPSHOTS.put(`digest:${siteId}:latest`, JSON.stringify(snap), { expirationTtl: 86400 });
  return snap;
}

export async function getLatestDigest(env: Env, siteId: string): Promise<DailyDigestSnapshot> {
  const raw = await env.SNAPSHOTS.get(`digest:${siteId}:latest`);
  if (raw) {
    try {
      return JSON.parse(raw) as DailyDigestSnapshot;
    } catch {
      // fall through
    }
  }
  const hourIl = Number(
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jerusalem', hour: '2-digit', hour12: false }).format(new Date()),
  );
  return compileDailyDigest(env, siteId, hourIl >= 16 ? 'evening' : 'morning');
}
