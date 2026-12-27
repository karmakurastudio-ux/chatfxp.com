import { ISRAEL_CITIES } from '../types/portal';
import { findLocationPresetByName, getCachedLocation } from './locationService';
import type {
  AirportLoadStatus,
  BabyNameEntry,
  BlessingEntry,
  BroadcastScheduleEntry,
  ChartLeaderboardEntry,
  DualDateHeaderInfo,
  HealthIndexEntry,
  LocalizedWeatherInfo,
  PriceDealEntry,
  ShabbatZmanimInfo,
  VacationScheduleEntry,
} from '../types/portalSuite';

const HEBREW_WEEKDAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'] as const;

const HEBREW_GEMATRIA_DAYS: Record<number, string> = {
  1: 'א׳', 2: 'ב׳', 3: 'ג׳', 4: 'ד׳', 5: 'ה׳', 6: 'ו׳', 7: 'ז׳', 8: 'ח׳', 9: 'ט׳', 10: 'י׳',
  11: 'י״א', 12: 'י״ב', 13: 'י״ג', 14: 'י״ד', 15: 'ט״ו', 16: 'ט״ז', 17: 'י״ז', 18: 'י״ח', 19: 'י״ט', 20: 'כ׳',
  21: 'כ״א', 22: 'כ״ב', 23: 'כ״ג', 24: 'כ״ד', 25: 'כ״ה', 26: 'כ״ו', 27: 'כ״ז', 28: 'כ״ח', 29: 'כ״ט', 30: 'ל׳',
};

function toHebrewYearLabel(yearNum: number): string {
  const known: Record<number, string> = {
    5785: 'תשפ״ה',
    5786: 'תשפ״ו',
    5787: 'תשפ״ז',
    5788: 'תשפ״ח',
    5789: 'תשפ״ט',
  };
  return known[yearNum] || `ה׳${yearNum}`;
}

export function getDualDateInfo(date: Date = new Date()): DualDateHeaderInfo {
  const dayOfWeekHe = HEBREW_WEEKDAYS[date.getDay()] || 'רביעי';
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yy = String(date.getFullYear()).slice(-2);
  const gregorianShort = `${dd}.${mm}.${yy}`;

  let hebrewDateHe = '';
  try {
    const parts = new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).formatToParts(date);
    const dayRaw = Number(parts.find((p) => p.type === 'day')?.value || '1');
    const monthRaw = parts.find((p) => p.type === 'month')?.value || 'טבת';
    const yearRaw = Number(parts.find((p) => p.type === 'year')?.value || '5787');
    const dayHe = HEBREW_GEMATRIA_DAYS[dayRaw] || `${dayRaw}`;
    const yearHe = toHebrewYearLabel(yearRaw);
    hebrewDateHe = `${dayHe} ${monthRaw} ${yearHe}`;
  } catch {
    hebrewDateHe = 'י״ג טבת תשפ״ז';
  }

  return {
    gregorianShort,
    dayOfWeekHe,
    hebrewDateHe,
    formattedStripHe: `${dayOfWeekHe} ${gregorianShort}, ${hebrewDateHe}`,
    isoDate: date.toISOString().slice(0, 10),
  };
}

function mapWmoCodeToHebrew(code: number): { conditionHe: string; icon: LocalizedWeatherInfo['icon'] } {
  if (code === 0) return { conditionHe: 'בהיר', icon: 'sun' };
  if (code === 1 || code === 2) return { conditionHe: 'מעונן חלקית', icon: 'partly' };
  if (code === 3 || code === 45 || code === 48) return { conditionHe: 'מעונן', icon: 'cloud' };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) {
    return { conditionHe: 'גשום', icon: 'rain' };
  }
  return { conditionHe: 'נאה עם רוח', icon: 'wind' };
}

const CITY_FALLBACK_TEMP: Record<string, { tempC: number; conditionHe: string; icon: LocalizedWeatherInfo['icon'] }> = {
  'תל אביב-יפו': { tempC: 19, conditionHe: 'בהיר ונעים', icon: 'sun' },
  'ירושלים': { tempC: 13, conditionHe: 'מעונן חלקית', icon: 'partly' },
  'חיפה': { tempC: 17, conditionHe: 'בריזה מהים', icon: 'partly' },
  'באר שבע': { tempC: 15, conditionHe: 'בהיר', icon: 'sun' },
  'אילת': { tempC: 24, conditionHe: 'שמשי וחמים', icon: 'sun' },
  'אשדוד': { tempC: 18, conditionHe: 'נאה', icon: 'sun' },
  'ראשון לציון': { tempC: 19, conditionHe: 'בהיר', icon: 'sun' },
  'רמת גן': { tempC: 19, conditionHe: 'בהיר', icon: 'sun' },
  'הרצליה': { tempC: 18, conditionHe: 'בריזת חוף', icon: 'partly' },
  'נתניה': { tempC: 18, conditionHe: 'בהיר', icon: 'sun' },
  'פתח תקווה': { tempC: 18, conditionHe: 'מעונן חלקית', icon: 'partly' },
  'מודיעין-מכבים-רעות': { tempC: 16, conditionHe: 'נעים', icon: 'partly' },
  'שנגחאי': { tempC: 14, conditionHe: 'מעונן חלקית', icon: 'partly' },
  'בייג׳ינג': { tempC: 8, conditionHe: 'בהיר וקריר', icon: 'sun' },
  'שנזן': { tempC: 22, conditionHe: 'נעים', icon: 'partly' },
  'הונג קונג': { tempC: 21, conditionHe: 'מעונן חלקית', icon: 'partly' },
  'טוקיו': { tempC: 12, conditionHe: 'בהיר', icon: 'sun' },
  'בנגקוק': { tempC: 31, conditionHe: 'חם ולח', icon: 'sun' },
  'לונדון': { tempC: 10, conditionHe: 'מעונן', icon: 'cloud' },
  'ניו יורק': { tempC: 9, conditionHe: 'בהיר וקריר', icon: 'partly' },
};

function resolveTargetCoordinates(cityName: string): {
  name: string;
  lat: number;
  lng: number;
  timeZone: string;
  isAbroad: boolean;
} {
  const clean = (cityName || '').trim();
  const preset = findLocationPresetByName(clean);
  if (preset) {
    return {
      name: preset.city,
      lat: preset.lat,
      lng: preset.lng,
      timeZone: preset.timeZone || 'Asia/Jerusalem',
      isAbroad: Boolean(preset.isAbroad),
    };
  }
  const cached = getCachedLocation();
  if (cached && (!clean || cached.city === clean || cached.displayLabel === clean)) {
    return {
      name: clean || cached.displayLabel || cached.city,
      lat: cached.coords.lat,
      lng: cached.coords.lng,
      timeZone: cached.timeZone || 'Asia/Jerusalem',
      isAbroad: cached.countryCode !== 'IL',
    };
  }
  const fallbackCity =
    ISRAEL_CITIES.find((c) => c.name === clean || (clean && clean.includes(c.name.split('-')[0]))) ||
    ISRAEL_CITIES[0];
  return {
    name: clean || fallbackCity.name,
    lat: fallbackCity.lat,
    lng: fallbackCity.lng,
    timeZone: fallbackCity.timeZone || 'Asia/Jerusalem',
    isAbroad: Boolean(fallbackCity.isAbroad),
  };
}

const weatherCache = new Map<string, { data: LocalizedWeatherInfo; ts: number }>();

export async function fetchLocalizedWeather(cityName: string): Promise<LocalizedWeatherInfo> {
  const normalizedCity = (cityName || '').trim() || 'תל אביב-יפו';
  const cached = weatherCache.get(normalizedCity);
  if (cached && Date.now() - cached.ts < 10 * 60 * 1000) {
    return cached.data;
  }

  const target = resolveTargetCoordinates(normalizedCity);

  const fallbackMeta = CITY_FALLBACK_TEMP[target.name] || {
    tempC: 18,
    conditionHe: 'בהיר ונעים',
    icon: 'sun' as const,
  };

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${target.lat}&longitude=${target.lng}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as {
        current?: {
          temperature_2m?: number;
          apparent_temperature?: number;
          relative_humidity_2m?: number;
          weather_code?: number;
          wind_speed_10m?: number;
        };
      };
      if (json.current && typeof json.current.temperature_2m === 'number') {
        const mapped = mapWmoCodeToHebrew(Number(json.current.weather_code ?? 0));
        const liveData: LocalizedWeatherInfo = {
          city: target.name,
          tempC: Math.round(json.current.temperature_2m),
          feelsLikeC: Math.round(json.current.apparent_temperature ?? json.current.temperature_2m),
          conditionHe: mapped.conditionHe,
          icon: mapped.icon,
          humidityPct: Math.round(json.current.relative_humidity_2m ?? 58),
          windKmh: Math.round(json.current.wind_speed_10m ?? 12),
          live: true,
          updatedAtIso: new Date().toISOString(),
        };
        weatherCache.set(normalizedCity, { data: liveData, ts: Date.now() });
        return liveData;
      }
    }
  } catch {
    // Graceful fallback
  }

  const fallback: LocalizedWeatherInfo = {
    city: target.name,
    tempC: fallbackMeta.tempC,
    feelsLikeC: fallbackMeta.tempC,
    conditionHe: fallbackMeta.conditionHe,
    icon: fallbackMeta.icon,
    humidityPct: 56,
    windKmh: 11,
    live: false,
    updatedAtIso: new Date().toISOString(),
  };
  weatherCache.set(normalizedCity, { data: fallback, ts: Date.now() });
  return fallback;
}

const HEBCAL_CITY_GEONAMES: Record<string, { geonameid: number; candleOffsetMin: number }> = {
  'ירושלים': { geonameid: 281184, candleOffsetMin: 40 },
  'תל אביב-יפו': { geonameid: 293397, candleOffsetMin: 18 },
  'חיפה': { geonameid: 294801, candleOffsetMin: 30 },
  'באר שבע': { geonameid: 295530, candleOffsetMin: 20 },
  'אילת': { geonameid: 295277, candleOffsetMin: 18 },
  'אשדוד': { geonameid: 295629, candleOffsetMin: 18 },
  'נתניה': { geonameid: 294071, candleOffsetMin: 18 },
  'פתח תקווה': { geonameid: 293918, candleOffsetMin: 18 },
  'ראשון לציון': { geonameid: 293703, candleOffsetMin: 18 },
};

function formatTimeIsoToHHMM(isoStr: string | undefined, fallback: string, timeZone = 'Asia/Jerusalem'): string {
  if (!isoStr) return fallback;
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return fallback;
  try {
    return parsed.toLocaleTimeString('he-IL', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone,
    });
  } catch {
    return parsed.toLocaleTimeString('he-IL', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }
}

export interface ShabbatLocationOverride {
  lat?: number;
  lng?: number;
  timeZone?: string;
}

/**
 * Lightweight NOAA solar sunset calculation (returns UTC Date of sunset for a given UTC date & lat/lng).
 * Used as a dynamic location/timezone-aware fallback whenever the Hebcal API is slow or unavailable.
 */
function computeSolarSunsetUtc(date: Date, lat: number, lng: number): Date | null {
  try {
    const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 0);
    const dayOfYear = Math.floor((date.getTime() - startOfYear) / 86_400_000);
    const rad = Math.PI / 180;
    const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);
    const eqTime =
      229.18 *
      (0.000075 +
        0.001868 * Math.cos(gamma) -
        0.032077 * Math.sin(gamma) -
        0.014615 * Math.cos(2 * gamma) -
        0.040849 * Math.sin(2 * gamma));
    const decl =
      0.006918 -
      0.399912 * Math.cos(gamma) +
      0.070257 * Math.sin(gamma) -
      0.006758 * Math.cos(2 * gamma) +
      0.000907 * Math.sin(2 * gamma) -
      0.002697 * Math.cos(3 * gamma) +
      0.00148 * Math.sin(3 * gamma);
    const zenith = 90.833 * rad;
    const cosHa =
      Math.cos(zenith) / (Math.cos(lat * rad) * Math.cos(decl)) -
      Math.tan(lat * rad) * Math.tan(decl);
    if (!Number.isFinite(cosHa) || cosHa < -1 || cosHa > 1) return null;
    const haDeg = Math.acos(cosHa) / rad;
    const sunsetMinutesUtc = 720 - 4 * (lng - haDeg) - eqTime;
    const midnightUtc = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
    return new Date(midnightUtc + Math.round(sunsetMinutesUtc * 60_000));
  } catch {
    return null;
  }
}

function getUpcomingFridayAndSaturdayUtc(now = new Date()): { friday: Date; saturday: Date } {
  const day = now.getUTCDay();
  const daysUntilFri = (5 - day + 7) % 7;
  const friday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysUntilFri, 12, 0, 0),
  );
  const saturday = new Date(friday.getTime() + 86_400_000);
  return { friday, saturday };
}

export async function fetchShabbatAndZmanim(
  cityName: string,
  override?: ShabbatLocationOverride,
): Promise<ShabbatZmanimInfo> {
  const resolved = resolveTargetCoordinates(cityName);
  const target = {
    ...resolved,
    lat: typeof override?.lat === 'number' && Number.isFinite(override.lat) ? override.lat : resolved.lat,
    lng: typeof override?.lng === 'number' && Number.isFinite(override.lng) ? override.lng : resolved.lng,
    timeZone: override?.timeZone?.trim() || resolved.timeZone,
  };
  const geo =
    override?.lat != null && override?.lng != null ? undefined : HEBCAL_CITY_GEONAMES[target.name];
  const candleOffsetMin = geo?.candleOffsetMin ?? (target.name === 'ירושלים' ? 40 : 18);
  const todayIso = new Date().toISOString().slice(0, 10);
  const tzEncoded = encodeURIComponent(target.timeZone);

  // Dynamically compute solar sunset fallback for the exact location + timezone
  const { friday, saturday } = getUpcomingFridayAndSaturdayUtc();
  const friSunset = computeSolarSunsetUtc(friday, target.lat, target.lng);
  const satSunset = computeSolarSunsetUtc(saturday, target.lat, target.lng);
  const dynamicCandleFallback = friSunset
    ? formatTimeIsoToHHMM(
        new Date(friSunset.getTime() - candleOffsetMin * 60_000).toISOString(),
        '16:33',
        target.timeZone,
      )
    : target.name === 'ירושלים'
      ? '16:14'
      : '16:33';
  const dynamicHavdalahFallback = satSunset
    ? formatTimeIsoToHHMM(
        new Date(satSunset.getTime() + 42 * 60_000).toISOString(),
        '17:34',
        target.timeZone,
      )
    : '17:34';

  const fallback: ShabbatZmanimInfo = {
    city: target.name,
    parashaHe: 'פרשת השבוע',
    candleLighting: dynamicCandleFallback,
    havdalah: dynamicHavdalahFallback,
    shabbatDateHe: 'שבת קודש הקרובה',
    zmanim: {
      alotHaShachar: '05:19',
      sunrise: '06:36',
      sofZmanShma: '09:14',
      chatzot: '11:40',
      minchaGedola: '12:10',
      plagHaMincha: '15:39',
      sunset: friSunset ? formatTimeIsoToHHMM(friSunset.toISOString(), '16:45', target.timeZone) : '16:45',
      tzeitHaKochavim: satSunset
        ? formatTimeIsoToHHMM(new Date(satSunset.getTime() + 30 * 60_000).toISOString(), '17:12', target.timeZone)
        : '17:12',
    },
    live: false,
  };

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3800);
    const shabbatUrl = geo
      ? `https://www.hebcal.com/shabbat?cfg=json&geonameid=${geo.geonameid}&M=on&b=${candleOffsetMin}&lg=he`
      : `https://www.hebcal.com/shabbat?cfg=json&geo=pos&latitude=${target.lat}&longitude=${target.lng}&tzid=${tzEncoded}&M=on&b=${candleOffsetMin}&lg=he`;
    const [shabbatRes, zmanimRes] = await Promise.all([
      fetch(shabbatUrl, { signal: controller.signal }),
      fetch(
        `https://www.hebcal.com/zmanim?cfg=json&latitude=${target.lat}&longitude=${target.lng}&tzid=${tzEncoded}&date=${todayIso}`,
        { signal: controller.signal },
      ),
    ]);
    window.clearTimeout(timer);

    let candleLighting = fallback.candleLighting;
    let havdalah = fallback.havdalah;
    let parashaHe = fallback.parashaHe;
    let shabbatDateHe = fallback.shabbatDateHe;
    let live = false;

    if (shabbatRes.ok) {
      const shabbatJson = (await shabbatRes.json()) as {
        items?: { category?: string; title?: string; hebrew?: string; date?: string }[];
      };
      const items = shabbatJson.items || [];
      const candleItem = items.find((i) => i.category === 'candles');
      const havdalahItem = items.find((i) => i.category === 'havdalah');
      const parashaItem = items.find((i) => i.category === 'parashat');
      if (candleItem?.date) {
        candleLighting = formatTimeIsoToHHMM(candleItem.date, candleLighting, target.timeZone);
        live = true;
      }
      if (havdalahItem?.date) {
        havdalah = formatTimeIsoToHHMM(havdalahItem.date, havdalah, target.timeZone);
        shabbatDateHe = new Date(havdalahItem.date).toLocaleDateString('he-IL', {
          day: 'numeric',
          month: 'long',
        });
      }
      if (parashaItem?.hebrew) {
        parashaHe = parashaItem.hebrew;
      }
    }

    const zmanim = { ...fallback.zmanim };
    if (zmanimRes.ok) {
      const zJson = (await zmanimRes.json()) as { times?: Record<string, string> };
      const t = zJson.times || {};
      zmanim.alotHaShachar = formatTimeIsoToHHMM(t.alotHaShachar, zmanim.alotHaShachar, target.timeZone);
      zmanim.sunrise = formatTimeIsoToHHMM(t.sunrise, zmanim.sunrise, target.timeZone);
      zmanim.sofZmanShma = formatTimeIsoToHHMM(t.sofZmanShma, zmanim.sofZmanShma, target.timeZone);
      zmanim.chatzot = formatTimeIsoToHHMM(t.chatzot, zmanim.chatzot, target.timeZone);
      zmanim.minchaGedola = formatTimeIsoToHHMM(t.minchaGedola, zmanim.minchaGedola, target.timeZone);
      zmanim.plagHaMincha = formatTimeIsoToHHMM(t.plagHaMincha, zmanim.plagHaMincha, target.timeZone);
      zmanim.sunset = formatTimeIsoToHHMM(t.sunset, zmanim.sunset, target.timeZone);
      zmanim.tzeitHaKochavim = formatTimeIsoToHHMM(
        t.tzeit7083deg || t.tzeit85deg,
        zmanim.tzeitHaKochavim,
        target.timeZone,
      );
      live = true;
    }

    return {
      city: target.name,
      parashaHe,
      candleLighting,
      havdalah,
      shabbatDateHe,
      zmanim,
      live,
    };
  } catch {
    return fallback;
  }
}

export interface CalendarCellInfo {
  day: number;
  isoDate: string;
  hebrewDayHe: string;
  hebrewMonthHe: string;
  isToday: boolean;
  isShabbat: boolean;
  holidayHe?: string;
}

const KNOWN_ISRAEL_HOLIDAYS_MM_DD: Record<string, string> = {
  '01-01': 'שנה אזרחית',
  '03-04': 'פורים',
  '04-02': 'ליל הסדר',
  '04-08': 'שביעי של פסח',
  '04-22': 'יום העצמאות',
  '05-22': 'שבועות',
  '09-12': 'ראש השנה',
  '09-21': 'יום כיפור',
  '09-26': 'סוכות',
  '12-05': 'חנוכה',
};

export function buildHebrewGregorianMonth(year: number, monthIndex0: number): {
  monthTitleHe: string;
  leadingEmptyCells: number;
  cells: CalendarCellInfo[];
} {
  const firstDay = new Date(year, monthIndex0, 1);
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const todayIso = new Date().toISOString().slice(0, 10);

  const monthTitleHe = firstDay.toLocaleDateString('he-IL', {
    month: 'long',
    year: 'numeric',
  });

  const cells: CalendarCellInfo[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, monthIndex0, d);
    const isoDate = `${year}-${String(monthIndex0 + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    let hebrewDayHe = '';
    let hebrewMonthHe = '';
    try {
      const parts = new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
        day: 'numeric',
        month: 'long',
      }).formatToParts(dt);
      const dayNum = Number(parts.find((p) => p.type === 'day')?.value || '1');
      hebrewDayHe = HEBREW_GEMATRIA_DAYS[dayNum] || String(dayNum);
      hebrewMonthHe = parts.find((p) => p.type === 'month')?.value || '';
    } catch {
      hebrewDayHe = String(d);
    }
    const mmdd = `${String(monthIndex0 + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({
      day: d,
      isoDate,
      hebrewDayHe,
      hebrewMonthHe,
      isToday: isoDate === todayIso,
      isShabbat: dt.getDay() === 6,
      holidayHe: KNOWN_ISRAEL_HOLIDAYS_MM_DD[mmdd],
    });
  }

  return {
    monthTitleHe,
    leadingEmptyCells: firstDay.getDay(),
    cells,
  };
}

export const ANNUAL_VACATION_SCHEDULE: readonly VacationScheduleEntry[] = [
  {
    id: 'vac-hanukkah',
    titleHe: 'חופשת חנוכה',
    hebrewDateHe: 'כ״ז בכסלו – ג׳ בטבת',
    gregorianRangeHe: 'דצמבר · 7 ימים',
    daysCount: 7,
    appliesTo: 'בתי ספר וגנים',
    notesHe: 'בתי ספר יסודיים וגנים מפעילים קייטנות חגים של משרד החינוך.',
  },
  {
    id: 'vac-purim',
    titleHe: 'חופשת פורים ושושן פורים',
    hebrewDateHe: 'י״ד–ט״ז באדר',
    gregorianRangeHe: 'מרץ · 3 ימים',
    daysCount: 3,
    appliesTo: 'בתי ספר וגנים',
    notesHe: 'יום ההתחפשות מתקיים ביום הלימודים האחרון לפני החופשה.',
  },
  {
    id: 'vac-pesach',
    titleHe: 'חופשת פסח',
    hebrewDateHe: 'ז׳–כ״ב בניסן',
    gregorianRangeHe: 'אפריל · 16 ימים',
    daysCount: 16,
    appliesTo: 'בתי ספר וגנים',
    notesHe: 'ערבי חג וחג ראשון/שביעי הם ימי שבתון במשק.',
  },
  {
    id: 'vac-independence',
    titleHe: 'יום העצמאות',
    hebrewDateHe: 'ה׳ באייר',
    gregorianRangeHe: 'אפריל/מאי · יום 1',
    daysCount: 1,
    appliesTo: 'שבתון ארצי',
    notesHe: 'יום שבתון רשמי בכלל המשק, מוסדות החינוך והשירות הציבורי.',
  },
  {
    id: 'vac-lagbaomer',
    titleHe: 'ל״ג בעומר',
    hebrewDateHe: 'י״ח באייר',
    gregorianRangeHe: 'מאי · יום 1',
    daysCount: 1,
    appliesTo: 'מועדי ישראל',
    notesHe: 'אירועי קהילה ומדורות בפיקוח רשויות מקומיות.',
  },
  {
    id: 'vac-shavuot',
    titleHe: 'חופשת שבועות',
    hebrewDateHe: 'ה׳–ז׳ בסיוון',
    gregorianRangeHe: 'מאי/יוני · 3 ימים',
    daysCount: 3,
    appliesTo: 'שבתון ארצי',
    notesHe: 'חופשת חג + אסרו חג במוסדות החינוך.',
  },
  {
    id: 'vac-summer',
    titleHe: 'החופש הגדול',
    hebrewDateHe: 'תמוז – אלול',
    gregorianRangeHe: '20.6 (תיכונים) / 1.7 (יסודי) עד 31.8',
    daysCount: 62,
    appliesTo: 'בתי ספר וגנים',
    notesHe: 'בתי הספר של החופש הגדול פועלים במהלך יולי לילדי הגן עד כיתה ג׳.',
  },
  {
    id: 'vac-rosh-hashanah',
    titleHe: 'ראש השנה, כיפור וסוכות',
    hebrewDateHe: 'א׳–כ״ג בתשרי',
    gregorianRangeHe: 'ספטמבר/אוקטובר · 18 ימים',
    daysCount: 18,
    appliesTo: 'שבתון ארצי',
    notesHe: 'גשר בין יום הכיפורים לסוכות בכל מוסדות החינוך.',
  },
];

export async function fetchBenGurionAirportLoad(): Promise<AirportLoadStatus> {
  // Check local /api/israel-pulse if available to derive real live flight volume from Ben Gurion board
  const now = new Date();
  const hourIl = Number(
    now.toLocaleTimeString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Jerusalem' }),
  );
  const isMorningPeak = hourIl >= 4 && hourIl <= 9;
  const isEveningPeak = hourIl >= 15 && hourIl <= 21;

  let liveFlightsCount = 0;
  let live = false;
  try {
    const res = await fetch('/api/israel-pulse?city=%D7%AA%D7%9C%20%D7%90%D7%91%D7%99%D7%91');
    if (res.ok) {
      const json = (await res.json()) as {
        tlvBoard?: { arrivals?: unknown[]; departures?: unknown[]; live?: boolean };
      };
      if (json.tlvBoard) {
        liveFlightsCount = (json.tlvBoard.arrivals?.length || 0) + (json.tlvBoard.departures?.length || 0);
        live = Boolean(json.tlvBoard.live);
      }
    }
  } catch {
    // Graceful fallback
  }

  const busyScore = isMorningPeak ? 3 : isEveningPeak ? 2 : 1;
  const terminal3Level: AirportLoadStatus['terminal3Level'] =
    busyScore === 3 ? 'גבוה' : busyScore === 2 ? 'בינוני' : 'נמוך';
  const terminal1Level: AirportLoadStatus['terminal1Level'] =
    busyScore >= 2 ? 'בינוני' : 'נמוך';

  return {
    terminal3Level,
    terminal1Level,
    securityWaitMin: busyScore === 3 ? 28 : busyScore === 2 ? 17 : 9,
    checkinWaitMin: busyScore === 3 ? 34 : busyScore === 2 ? 21 : 11,
    passportWaitMin: busyScore === 3 ? 16 : busyScore === 2 ? 10 : 5,
    departuresToday: liveFlightsCount > 0 ? Math.max(145, liveFlightsCount * 8) : 186,
    arrivalsToday: liveFlightsCount > 0 ? Math.max(140, liveFlightsCount * 7) : 179,
    passengersEstimate: busyScore === 3 ? 64200 : busyScore === 2 ? 53800 : 41500,
    recommendedArrivalHours: busyScore === 3 ? 3.5 : 3,
    updatedAtHe: now.toLocaleTimeString('he-IL', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    }),
    live,
    tipHe:
      busyScore === 3
        ? 'גל המראות בוקר פעיל — מומלץ לבצע צ׳ק-אין אונליין ולהגיע 3.5 שעות לפני ההמראה.'
        : 'תנועה זורמת בבידוק האוטומטי (W-Gate) — עמדות הדרכון הביומטרי פנויות יחסית.',
  };
}

export const BABY_NAMES_DIRECTORY: readonly BabyNameEntry[] = [
  { id: 'n1', nameHe: 'אריאל', gender: 'יוניסקס', origin: 'תנ״כי', firstLetter: 'א', meaningHe: 'אריה של אלוהים, כינוי מקראי לירושלים ולבית המקדש.', numerologyValue: 8, traitsHe: 'מנהיגות, חום לב ואומץ' },
  { id: 'n2', nameHe: 'אביגיל', gender: 'בנות', origin: 'תנ״כי', firstLetter: 'א', meaningHe: 'אבי שמח — גיל ושמחה, דמות מקראית חכמה ואמיצה.', numerologyValue: 5, traitsHe: 'חוכמה, שנינות ורגישות' },
  { id: 'n3', nameHe: 'אורי', gender: 'יוניסקס', origin: 'עברי מודרני', firstLetter: 'א', meaningHe: 'האור שלי — סמל לתקווה, בהירות ושמחת חיים.', numerologyValue: 7, traitsHe: 'אופטימיות, השראה ורוגע' },
  { id: 'n4', nameHe: 'איתן', gender: 'בנים', origin: 'תנ״כי', firstLetter: 'א', meaningHe: 'חזק, יציב ונצחי כמו נחל איתן שזורם כל השנה.', numerologyValue: 1, traitsHe: 'יציבות, נחישות ואמינות' },
  { id: 'n5', nameHe: 'בארי', gender: 'בנים', origin: 'תנ״כי', firstLetter: 'ב', meaningHe: 'הבאר שלי — מקור מים חיים, שורשיות וקהילתיות.', numerologyValue: 6, traitsHe: 'עומק, נתינה וחיבור לאדמה' },
  { id: 'n6', nameHe: 'גפן', gender: 'יוניסקס', origin: 'טבע ונוף', firstLetter: 'ג', meaningHe: 'אחד משבעת המינים, סמל לשמחה, צמיחה ושפע בארץ ישראל.', numerologyValue: 5, traitsHe: 'יצירתיות, חברתיות וטבעיות' },
  { id: 'n7', nameHe: 'דוד', gender: 'בנים', origin: 'תנ״כי', firstLetter: 'ד', meaningHe: 'אהוב ויקר — על שם דוד המלך, משורר תהילים ומנהיג.', numerologyValue: 5, traitsHe: 'כריזמה, מוזיקליות ורגש' },
  { id: 'n8', nameHe: 'הילה', gender: 'בנות', origin: 'עברי מודרני', firstLetter: 'ה', meaningHe: 'מעגל אור רך המקיף את הירח או השמש.', numerologyValue: 9, traitsHe: 'עדינות, חמלה ונוכחות מאירה' },
  { id: 'n9', nameHe: 'זוהר', gender: 'יוניסקס', origin: 'עברי מודרני', firstLetter: 'ז', meaningHe: 'בוהק, אור פנימי צלול והארה רוחנית.', numerologyValue: 7, traitsHe: 'מקוריות, עומק ואינטואיציה' },
  { id: 'n10', nameHe: 'טליה', gender: 'בנות', origin: 'טבע ונוף', firstLetter: 'ט', meaningHe: 'טל של בוקר ושפע עדין מן השמיים.', numerologyValue: 8, traitsHe: 'רעננות, טוב לב והרמוניה' },
  { id: 'n11', nameHe: 'יעל', gender: 'בנות', origin: 'תנ״כי', firstLetter: 'י', meaningHe: 'חיית המדבר האצילית והזריזה, ודמות אמיצה מספר שופטים.', numerologyValue: 1, traitsHe: 'עצמאות, חדות ואומץ' },
  { id: 'n12', nameHe: 'לביא', gender: 'בנים', origin: 'תנ״כי', firstLetter: 'ל', meaningHe: 'אריה צעיר ועוצמתי, סמל לגבורה ולהגנה.', numerologyValue: 9, traitsHe: 'ביטחון, נדיבות ומנהיגות' },
  { id: 'n13', nameHe: 'ליבי', gender: 'בנות', origin: 'עברי מודרני', firstLetter: 'ל', meaningHe: 'הלב שלי — שם מלא אהבה, חום וקירבה.', numerologyValue: 6, traitsHe: 'אמפתיה, שמחה ואנרגיה חמה' },
  { id: 'n14', nameHe: 'מאיה', gender: 'בנות', origin: 'בינלאומי', firstLetter: 'מ', meaningHe: 'מעיין מים חיים בעברית, וגם שם אהוב וקל להגייה בכל העולם.', numerologyValue: 7, traitsHe: 'חברותיות, גמישות וסקרנות' },
  { id: 'n15', nameHe: 'נועם', gender: 'יוניסקס', origin: 'תנ״כי', firstLetter: 'נ', meaningHe: 'נעימות, שלווה וטוב — "דרכיה דרכי נועם".', numerologyValue: 7, traitsHe: 'איזון, רוגע ודיפלומטיה' },
  { id: 'n16', nameHe: 'עומר', gender: 'יוניסקס', origin: 'טבע ונוף', firstLetter: 'ע', meaningHe: 'אלומת שיבולים וברכת הקציר והשפע.', numerologyValue: 3, traitsHe: 'מעשיות, חריצות ונאמנות' },
  { id: 'n17', nameHe: 'רומי', gender: 'בנות', origin: 'בינלאומי', firstLetter: 'ר', meaningHe: 'הגובה והרוממות שלי בעברית, בעל צליל מודרני ובינלאומי.', numerologyValue: 7, traitsHe: 'סטייל, חדות ואסרטיביות' },
  { id: 'n18', nameHe: 'שירה', gender: 'בנות', origin: 'עברי מודרני', firstLetter: 'ש', meaningHe: 'שיר, מנגינה ופיוט — ביטוי של הלב והנשמה.', numerologyValue: 4, traitsHe: 'יצירתיות, הבעה ורגישות' },
  { id: 'n19', nameHe: 'תמר', gender: 'בנות', origin: 'טבע ונוף', firstLetter: 'ת', meaningHe: 'עץ הדקל הזקוף והמתוק, אחד משבעת המינים.', numerologyValue: 6, traitsHe: 'אצילות, חוסן וחמימות' },
  { id: 'n20', nameHe: 'יהונתן', gender: 'בנים', origin: 'תנ״כי', firstLetter: 'י', meaningHe: 'מתנה מאלוהים — סמל לחברות אמת ונאמנות.', numerologyValue: 9, traitsHe: 'לב טוב, חוכמה ואחריות' },
];

export const BLESSINGS_DIRECTORY: readonly BlessingEntry[] = [
  {
    id: 'b-candles',
    categoryHe: 'שבת וחג',
    titleHe: 'ברכת הדלקת נרות שבת',
    whenToSayHe: '18–40 דקות לפני השקיעה בערב שבת',
    textHe: 'בָּרוּךְ אַתָּה ה׳ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם, אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ לְהַדְלִיק נֵר שֶׁל שַׁבָּת.',
    shortNoteHe: 'נוהגים לכסות את העיניים בזמן הברכה ואז לפקוח ולהביט בנרות באמירת "שבת שלום".',
  },
  {
    id: 'b-kiddush',
    categoryHe: 'שבת וחג',
    titleHe: 'קידוש ליל שבת (מקוצר)',
    whenToSayHe: 'על כוס יין או מיץ ענבים לפני סעודת ליל שבת',
    textHe: 'וַיְהִי עֶרֶב וַיְהִי בֹקֶר יוֹם הַשִּׁשִּׁי... בָּרוּךְ אַתָּה ה׳ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם בּוֹרֵא פְּרִי הַגָּפֶן. בָּרוּךְ אַתָּה ה׳ מְקַדֵּשׁ הַשַּׁבָּת.',
    shortNoteHe: 'פותחים בכוס מלאה ומכבדים את כל בני הבית והאורחים.',
  },
  {
    id: 'b-derech',
    categoryHe: 'דרך והגנה',
    titleHe: 'תפילת הדרך',
    whenToSayHe: 'ביציאה לנסיעה בינעירונית או טיסה',
    textHe: 'יְהִי רָצוֹן מִלְּפָנֶיךָ ה׳ אֱלֹהֵינוּ וֵאלֹהֵי אֲבוֹתֵינוּ, שֶׁתּוֹלִיכֵנוּ לְשָׁלוֹם וְתַצְעִידֵנוּ לְשָׁלוֹם וְתַדְרִיכֵנוּ לְשָׁלוֹם, וְתַגִּיעֵנוּ לִמְחוֹז חֶפְצֵנוּ לְחַיִּים וּלְשִׂמְחָה וּלְשָׁלוֹם. בָּרוּךְ אַתָּה ה׳ שׁוֹמֵעַ תְּפִלָּה.',
    shortNoteHe: 'אומרים לאחר היציאה מתחום העיר, רצוי בעצירה או כשהנוסע שליד הנהג קורא.',
  },
  {
    id: 'b-hamotzi',
    categoryHe: 'אוכל ושתייה',
    titleHe: 'המוציא לחם מן הארץ',
    whenToSayHe: 'לפני אכילת לחם או חלה (לאחר נטילת ידיים)',
    textHe: 'בָּרוּךְ אַתָּה ה׳ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם, הַמּוֹצִיא לֶחֶם מִן הָאָרֶץ.',
    shortNoteHe: 'נוהגים לטבול את הפרוסה הראשונה במעט מלח.',
  },
  {
    id: 'b-shehakol',
    categoryHe: 'אוכל ושתייה',
    titleHe: 'ברכת שהכל נהיה בדברו',
    whenToSayHe: 'לפני שתיית מים, קפה, משקאות או אכילת מוצרי חלב, בשר, דגים ושוקולד',
    textHe: 'בָּרוּךְ אַתָּה ה׳ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם, שֶׁהַכֹּל נִהְיָה בִּדְבָרוֹ.',
    shortNoteHe: 'הברכה הכללית הנפוצה ביותר ביום-יום.',
  },
  {
    id: 'b-modeh',
    categoryHe: 'בוקר ולילה',
    titleHe: 'מודה אני',
    whenToSayHe: 'מיד עם ההתעוררות בבוקר',
    textHe: 'מוֹדֶה אֲנִי לְפָנֶיךָ מֶלֶךְ חַי וְקַיָּם, שֶׁהֶחֱזַרְתָּ בִּי נִשְׁמָתִי בְּחֶמְלָה, רַבָּה אֱמוּנָתֶךָ.',
    shortNoteHe: 'נשים אומרות "מוֹדָה אֲנִי". רגע קצר של הכרת תודה לפתיחת היום.',
  },
  {
    id: 'b-shehecheyanu',
    categoryHe: 'אירועים מיוחדים',
    titleHe: 'ברכת שהחיינו',
    whenToSayHe: 'על בגד חדש, בית חדש, פרי חדש בעונה או בשורה משמחת',
    textHe: 'בָּרוּךְ אַתָּה ה׳ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם, שֶׁהֶחֱיָנוּ וְקִיְּמָנוּ וְהִגִּיעָנוּ לַזְּמַן הַזֶּה.',
    shortNoteHe: 'מברכים מתוך שמחה והתחדשות.',
  },
];

export const PRICE_DEALS_DIRECTORY: readonly PriceDealEntry[] = [
  {
    id: 'd1',
    categoryHe: 'אלקטרוניקה',
    titleHe: 'אוזניות ביטול רעשים Sony WH-1000XM5 (יבואן רשמי)',
    merchantHe: 'KSP / השוואת רשתות',
    originalPriceIls: 1490,
    dealPriceIls: 1129,
    discountPct: 24,
    couponCode: 'FXPSOUND',
    validUntilHe: 'עד סוף השבוע',
    cityOrOnline: 'אונליין + איסוף ארצי',
  },
  {
    id: 'd2',
    categoryHe: 'אלקטרוניקה',
    titleHe: 'מסך גיימינג 27״ QHD 180Hz IPS Fast',
    merchantHe: 'Ivory · סקטור 51',
    originalPriceIls: 1190,
    dealPriceIls: 849,
    discountPct: 29,
    validUntilHe: 'מלאי מוגבל',
    cityOrOnline: 'משלוח מהיר חינם',
  },
  {
    id: 'd3',
    categoryHe: 'בית ועיצוב',
    titleHe: 'מכונת אספרסו אוטומטית עם מטחנה מובנית ומקציף',
    merchantHe: 'אלקטרה / אייס אונליין',
    originalPriceIls: 1990,
    dealPriceIls: 1399,
    discountPct: 30,
    couponCode: 'COFFEE30',
    validUntilHe: '48 שעות',
    cityOrOnline: 'משלוח עד הבית',
  },
  {
    id: 'd4',
    categoryHe: 'טיסות ונופש',
    titleHe: 'חופשת סופ״ש באתונה (טיסה ישירה + 3 לילות 4★ במרכז)',
    merchantHe: 'דיל קהילת שותפים',
    originalPriceIls: 1680,
    dealPriceIls: 1190,
    discountPct: 29,
    validUntilHe: 'יציאות ינואר–מרץ',
    cityOrOnline: 'המראה מנתב״ג טרמינל 1',
  },
  {
    id: 'd5',
    categoryHe: 'אופנה ולייפסטייל',
    titleHe: 'נעלי ריצה Hoka Clifton 9 · קולקציה חדשה',
    merchantHe: 'טרמינל X / מגה ספורט',
    originalPriceIls: 679,
    dealPriceIls: 499,
    discountPct: 27,
    couponCode: 'RUN27',
    validUntilHe: 'סוף חודש',
    cityOrOnline: 'אונליין + החלפה חינם',
  },
  {
    id: 'd6',
    categoryHe: 'סופר ופארם',
    titleHe: 'סל קניות שבועי משפחתי — השוואת 5 רשתות זולות באזורך',
    merchantHe: 'רמי לוי / יוחננוף / אושר עד',
    originalPriceIls: 485,
    dealPriceIls: 378,
    discountPct: 22,
    validUntilHe: 'מתעדכן שבועי',
    cityOrOnline: 'סניפים בפריסה ארצית',
  },
];

export const HEALTH_INDEX_DIRECTORY: readonly HealthIndexEntry[] = [
  {
    id: 'h1',
    letter: 'א',
    titleHe: 'אלרגיה עונתית (נזלת אלרגית)',
    categoryHe: 'מחלות נפוצות',
    summaryHe: 'תגובת יתר של מערכת החיסון לאבקנים, קרדית אבק או פרווה, המתבטאת בעיטושים, גירוד בעיניים וגודש באף.',
    symptomsOrUsesHe: 'הקלה באמצעות אנטיהיסטמינים ללא מרשם, תרסיסי מי מלח והימנעות מאלרגנים.',
    whenToSeeDoctorHe: 'כאשר מופיע קוצר נשימה, צפצופים או הפרעה מתמשכת לשינה.',
  },
  {
    id: 'h2',
    letter: 'א',
    titleHe: 'איבופרופן (נורופן / אדוויל)',
    categoryHe: 'תרופות ותכשירים',
    summaryHe: 'תרופה ממשפחת נוגדי הדלקת שאינם סטרואידים (NSAIDs) לשיכוך כאבים, הורדת חום והפחתת דלקת.',
    symptomsOrUsesHe: 'כאבי ראש, כאבי שרירים, כאבי מחזור וחום. מומלץ ליטול לאחר אוכל.',
    whenToSeeDoctorHe: 'במקרה של רגישות בקיבה, מחלת כליות, הריון או נטילת מדללי דם.',
  },
  {
    id: 'h3',
    letter: 'ב',
    titleHe: 'בדיקת דם — ויטמין D ו-B12',
    categoryHe: 'בדיקות ומדדים',
    summaryHe: 'מדדים חיוניים לאנרגיה, מצב רוח, בריאות העצמות ומערכת העצבים — חוסר בהם נפוץ מאוד גם בישראל.',
    symptomsOrUsesHe: 'עייפות כרונית, חולשת שרירים, ירידה בריכוז או תזונה צמחונית/טבעונית.',
    whenToSeeDoctorHe: 'לפני התחלת תוספים במינון גבוה, כדי להתאים מינון לבדיקת מעבדה.',
  },
  {
    id: 'h4',
    letter: 'ד',
    titleHe: 'דלקת גרון (ויראלית מול חיידקית)',
    categoryHe: 'מחלות נפוצות',
    summaryHe: 'מרבית דלקות הגרון נגרמות מווירוסים וחולפות לבד, בעוד זיהום סטרפטוקוק A דורש אבחון במשטח גרון.',
    symptomsOrUsesHe: 'שתייה חמה, מנוחה, לכסניות להקלה ובדיקת משטח גרון בקופת חולים במידת הצורך.',
    whenToSeeDoctorHe: 'חום גבוה מעל 38.5°, קושי בבליעה או היעדר שיעול עם תפליט לבן על השקדים.',
  },
  {
    id: 'h5',
    letter: 'מ',
    titleHe: 'מיגרנה וכאב ראש מתחי',
    categoryHe: 'מחלות נפוצות',
    summaryHe: 'כאב ראש פועם (לרוב חד-צדדי) שיכול להיות מלווה ברגישות לאור, רעש או בחילה.',
    symptomsOrUsesHe: 'זיהוי טריגרים (חוסר שינה, התייבשות, סטרס), מנוחה בחדר חשוך וטיפול תרופתי ייעודי.',
    whenToSeeDoctorHe: 'כאב ראש פתאומי וחזק במיוחד ("רעם"), שינוי בראייה או תדירות עולה.',
  },
  {
    id: 'h6',
    letter: 'פ',
    titleHe: 'פרצטמול (אקמול / דקסמול)',
    categoryHe: 'תרופות ותכשירים',
    summaryHe: 'משכך כאבים ומוריד חום נפוץ ועדין יחסית לקיבה, בשימוש זהיר לפי המינון היומי המרבי.',
    symptomsOrUsesHe: 'חום, הצטננות וכאבים קלים עד בינוניים. יש לבדוק שאינו כלול במקביל בתכשיר משולב.',
    whenToSeeDoctorHe: 'אין לעבור את המינון המומלץ על האריזה; במחלת כבד יש להיוועץ ברופא.',
  },
  {
    id: 'h7',
    letter: 'ש',
    titleHe: 'שפעת עונתית וצינון',
    categoryHe: 'בריאות המשפחה',
    summaryHe: 'זיהום נגיפי בדרכי הנשימה המתבטא בחום, כאבי שרירים, צמרמורות וחולשה פתאומית.',
    symptomsOrUsesHe: 'מנוחה, נוזלים מרובים, אוורור הבית וחיסון שנתי בקופת החולים.',
    whenToSeeDoctorHe: 'קוצר נשימה, חום שאינו יורד לאחר 3–4 ימים או החמרה אצל תינוקות וקשישים.',
  },
];

export const WEEKLY_HITLIST_CHART: readonly ChartLeaderboardEntry[] = [
  { rank: 1, prevRank: 2, titleHe: 'שיר של בית (לייב בקיסריה)', artistOrCreatorHe: 'עומר אדם × אודיה', category: 'מוזיקה ישראלית', metricLabelHe: '1.4M האזנות', weeksOnChart: 6 },
  { rank: 2, prevRank: 1, titleHe: 'תל אביב לא נרדמת', artistOrCreatorHe: 'נועה קירל', category: 'מוזיקה ישראלית', metricLabelHe: '1.2M האזנות', weeksOnChart: 9 },
  { rank: 3, prevRank: 5, titleHe: 'לילה בדרום', artistOrCreatorHe: 'טונה ויסמין מועלם', category: 'מוזיקה ישראלית', metricLabelHe: '980K האזנות', weeksOnChart: 4 },
  { rank: 4, prevRank: 3, titleHe: 'כמעט הכל טוב', artistOrCreatorHe: 'עידן עמדי', category: 'מוזיקה ישראלית', metricLabelHe: '910K האזנות', weeksOnChart: 11 },
  { rank: 5, prevRank: 7, titleHe: 'בדרך לים (רמיקס 2026)', artistOrCreatorHe: 'סטטיק ואנה זק', category: 'מוזיקה ישראלית', metricLabelHe: '840K האזנות', weeksOnChart: 3 },
  { rank: 6, prevRank: 6, titleHe: 'חיות כיס — לאן נעלם הכסף?', artistOrCreatorHe: 'כאן הסכתים', category: 'פודקאסטים', metricLabelHe: '420K האזנות', weeksOnChart: 18 },
  { rank: 7, prevRank: 9, titleHe: 'גיקונומי — AI מקומי בישראל', artistOrCreatorHe: 'דורון ניר וראם שרמן', category: 'פודקאסטים', metricLabelHe: '310K האזנות', weeksOnChart: 8 },
  { rank: 8, prevRank: 4, titleHe: 'שיר אחד — מאחורי הלהיטים', artistOrCreatorHe: 'כאן תרבות', category: 'פודקאסטים', metricLabelHe: '295K האזנות', weeksOnChart: 22 },
  { rank: 9, prevRank: 10, titleHe: 'מפת הדילים החמה של סקטור 51', artistOrCreatorHe: 'קהילת chatfxp', category: 'טרנדים ברשת', metricLabelHe: '18.5K שיתופים', weeksOnChart: 2 },
  { rank: 10, prevRank: 8, titleHe: 'אתגר הטריוויה היומי בעברית', artistOrCreatorHe: 'זירת המשחקים', category: 'טרנדים ברשת', metricLabelHe: '14.2K שחקנים', weeksOnChart: 5 },
];

export const BROADCAST_EVENT_SCHEDULE: readonly BroadcastScheduleEntry[] = [
  { id: 'sc1', channelHe: 'כאן 11', timeHe: '19:00', titleHe: 'שבע עם איילה חסון', categoryHe: 'חדשות ואקטואליה', descriptionHe: 'סיכום אירועי היום, ראיונות ופרשנות כלכלית ופוליטית.' },
  { id: 'sc2', channelHe: 'קשת 12', timeHe: '20:00', titleHe: 'המהדורה המרכזית', categoryHe: 'חדשות ואקטואליה', isLiveNow: true, descriptionHe: 'חדשות היום בישראל ובעולם, תחקירים וכתבות מגזין.' },
  { id: 'sc3', channelHe: 'chatfxp LIVE', timeHe: '20:30', titleHe: 'סט DJ ישראלי + צ׳אט חי', categoryHe: 'אירועי קהילה LIVE', isLiveNow: true, descriptionHe: 'שידור ערב קהילתי עם בקשות שירים מהצ׳אט ודירוג להיטים.' },
  { id: 'sc4', channelHe: 'רשת 13', timeHe: '21:15', titleHe: 'משחקי השף — פרק הדחה', categoryHe: 'בידור וריאליטי', descriptionHe: 'משימת המטבח הישראלי העונתי בהשתתפות שפים אורחים.' },
  { id: 'sc5', channelHe: 'ספורט 5', timeHe: '21:30', titleHe: 'ליגת העל בכדורסל — המשחק המרכזי', categoryHe: 'ספורט', descriptionHe: 'שידור ישיר מהיכל מנורה מבטחים עם אולפן פרשנים.' },
  { id: 'sc6', channelHe: 'chatfxp Tech', timeHe: '22:00', titleHe: 'לייב חומרה ו-AI מקומי (סקטור 51)', categoryHe: 'אירועי קהילה LIVE', descriptionHe: 'בדיקת מחירי כרטיסי מסך, בניית מפרטים ושאלות מהקהילה.' },
];
