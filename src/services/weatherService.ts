import { localizeCityNameHe, localizeCountryNameHe } from './locationService';
import { readTtlCache, writeTtlCache } from './ttlCache';

export interface DailyForecastDay {
  date: string;
  dayLabelHe: string;
  weatherCode: number;
  conditionHe: string;
  tempMax: number;
  tempMin: number;
  sunrise?: string;
  sunset?: string;
}

export type MoonPhaseKey =
  | 'new'
  | 'waxing_crescent'
  | 'first_quarter'
  | 'waxing_gibbous'
  | 'full'
  | 'waning_gibbous'
  | 'last_quarter'
  | 'waning_crescent';

export interface MoonPhaseInfo {
  fraction: number; // 0..1 (0 = new, 0.5 = full)
  illuminationPct: number; // 0..100
  ageDays: number; // 0..29.53
  phaseKey: MoonPhaseKey;
  nameHe: string;
  isWaxing: boolean;
}

export interface LiveWeatherSnapshot {
  tempC: number;
  weatherCode: number;
  conditionHe: string;
  humidity?: number;
  windKmh?: number;
  isDay?: boolean;
  timezone?: string;
  sunrise?: string;
  sunset?: string;
  sunriseIso?: string;
  sunsetIso?: string;
  moonPhase?: MoonPhaseInfo;
  resolvedCity?: string;
  resolvedDisplayLabel?: string;
  resolvedCountry?: string;
  resolvedCountryCode?: string;
  resolvedCoords?: { lat: number; lng: number };
  locationSource?: 'ip' | 'manual' | 'gps' | 'api';
  source?: 'api' | 'open_meteo' | 'cache';
  daily: DailyForecastDay[];
  fetchedAt: number;
}

export interface FetchCurrentWeatherOptions {
  mode: 'auto' | 'manual' | 'gps';
  city?: string;
  lat?: number;
  lng?: number;
  timeZone?: string;
  locale?: string;
  forceRefresh?: boolean;
}

export interface SolarArcProgress {
  isDaytime: boolean;
  /** 0..1 along the visible arc (sunrise->sunset during day, sunset->sunrise during night) */
  arcProgress: number;
  localTimeHHMM: string;
  daylightDurationHe: string;
  statusLabelHe: string;
}

const WEATHER_TTL_MS = 10 * 60_000;
const SYNODIC_MONTH_DAYS = 29.530588853;
// Known astronomical New Moon epoch: 2000-01-06 18:14 UTC
const KNOWN_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

export function wmoCodeToHebrew(code: number): string {
  if (code === 0) return 'בהיר';
  if (code === 1) return 'בהיר ברובו';
  if (code === 2) return 'מעונן חלקית';
  if (code === 3) return 'מעונן';
  if (code <= 48) return 'ערפל';
  if (code <= 57) return 'טפטוף';
  if (code <= 67) return 'גשם';
  if (code <= 77) return 'שלג';
  if (code <= 82) return 'ממטרים';
  if (code <= 86) return 'שלג כבד';
  return 'סופות רעמים';
}

export function computeMoonPhase(date: Date = new Date()): MoonPhaseInfo {
  const daysSince = (date.getTime() - KNOWN_NEW_MOON_MS) / 86_400_000;
  const rawCycles = daysSince / SYNODIC_MONTH_DAYS;
  const fraction = ((rawCycles % 1) + 1) % 1;
  const ageDays = Number((fraction * SYNODIC_MONTH_DAYS).toFixed(1));
  const illuminationPct = Math.round(((1 - Math.cos(fraction * 2 * Math.PI)) / 2) * 100);
  const isWaxing = fraction < 0.5;

  let phaseKey: MoonPhaseKey;
  let nameHe: string;
  if (fraction < 0.03 || fraction >= 0.97) {
    phaseKey = 'new';
    nameHe = 'מולד הירח';
  } else if (fraction < 0.22) {
    phaseKey = 'waxing_crescent';
    nameHe = 'סהר מתמלא';
  } else if (fraction < 0.28) {
    phaseKey = 'first_quarter';
    nameHe = 'רבע ראשון';
  } else if (fraction < 0.47) {
    phaseKey = 'waxing_gibbous';
    nameHe = 'ירח מתמלא';
  } else if (fraction < 0.53) {
    phaseKey = 'full';
    nameHe = 'ירח מלא';
  } else if (fraction < 0.72) {
    phaseKey = 'waning_gibbous';
    nameHe = 'ירח מתמעט';
  } else if (fraction < 0.78) {
    phaseKey = 'last_quarter';
    nameHe = 'רבע אחרון';
  } else {
    phaseKey = 'waning_crescent';
    nameHe = 'סהר מתמעט';
  }

  return {
    fraction,
    illuminationPct,
    ageDays,
    phaseKey,
    nameHe,
    isWaxing,
  };
}

function getDayLabelHe(isoDate: string, idx: number, locale = 'he-IL'): string {
  if (idx === 0) return 'היום';
  if (idx === 1) return 'מחר';
  try {
    const parsed = new Date(`${isoDate}T12:00:00Z`);
    return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(parsed);
  } catch {
    return isoDate.slice(5);
  }
}

export function extractHHMM(raw?: string | null, timeZone?: string): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  // Already HH:MM
  const directMatch = trimmed.match(/^(\d{1,2}):(\d{2})/);
  if (directMatch) {
    return `${directMatch[1].padStart(2, '0')}:${directMatch[2]}`;
  }
  // Open-Meteo local ISO string without Z, e.g. "2026-12-29T06:38"
  const localIsoMatch = trimmed.match(/T(\d{2}):(\d{2})(?::\d{2})?$/);
  if (localIsoMatch) {
    return `${localIsoMatch[1]}:${localIsoMatch[2]}`;
  }
  // Full ISO timestamp with offset or Z -> format into target timezone
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    try {
      return new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: timeZone || undefined,
      }).format(parsed);
    } catch {
      return parsed.toISOString().slice(11, 16);
    }
  }
  return undefined;
}

function hhmmToMinutes(hhmm?: string): number | null {
  if (!hhmm) return null;
  const m = hhmm.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = Number.parseInt(m[1], 10);
  const min = Number.parseInt(m[2], 10);
  if (!Number.isFinite(h) || !Number.isFinite(min)) return null;
  return h * 60 + min;
}

function getLocalMinutesAndHHMM(nowMs: number, timeZone?: string): { minutes: number; hhmm: string } {
  const date = new Date(nowMs);
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: timeZone || undefined,
    }).formatToParts(date);
    const h = Number.parseInt(parts.find((p) => p.type === 'hour')?.value ?? '', 10);
    const m = Number.parseInt(parts.find((p) => p.type === 'minute')?.value ?? '', 10);
    if (Number.isFinite(h) && Number.isFinite(m)) {
      const safeH = h % 24;
      return {
        minutes: safeH * 60 + m,
        hhmm: `${String(safeH).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
      };
    }
  } catch {
    // fallback below
  }
  const h = date.getHours();
  const m = date.getMinutes();
  return {
    minutes: h * 60 + m,
    hhmm: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
  };
}

/**
 * Lightweight NOAA-style fallback sunrise/sunset estimator for coordinates when API omits them.
 */
function estimateSunTimesForCoords(
  lat: number,
  lng: number,
  timeZone?: string,
  date: Date = new Date(),
): { sunrise: string; sunset: string } {
  const rad = Math.PI / 180;
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - startOfYear) / 86_400_000);
  const decl = -23.44 * Math.cos(rad * ((360 / 365) * (dayOfYear + 10)));
  const latClamped = Math.max(-64, Math.min(64, lat));
  const cosH =
    (Math.cos(rad * 90.833) - Math.sin(rad * latClamped) * Math.sin(rad * decl)) /
    (Math.cos(rad * latClamped) * Math.cos(rad * decl));
  const clampedCos = Math.max(-0.98, Math.min(0.98, cosH));
  const halfDayHours = (Math.acos(clampedCos) / rad) / 15;

  // Approximate timezone offset in hours for target IANA timezone
  let tzOffsetHours = Math.round(lng / 15);
  if (timeZone) {
    try {
      const utcDate = new Date(date.toLocaleString('en-US', { timeZone: 'UTC' }));
      const tzDate = new Date(date.toLocaleString('en-US', { timeZone }));
      const diff = (tzDate.getTime() - utcDate.getTime()) / 3_600_000;
      if (Number.isFinite(diff)) tzOffsetHours = diff;
    } catch {
      // keep longitude-based estimate
    }
  }
  const solarNoonLocal = 12 + tzOffsetHours - lng / 15;
  const toHHMM = (hours: number) => {
    const normalized = ((hours % 24) + 24) % 24;
    const h = Math.floor(normalized);
    const m = Math.round((normalized - h) * 60) % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };
  return {
    sunrise: toHHMM(solarNoonLocal - halfDayHours),
    sunset: toHHMM(solarNoonLocal + halfDayHours),
  };
}

export function computeSolarArcProgress(
  sunriseHHMM: string | undefined,
  sunsetHHMM: string | undefined,
  nowMs: number,
  timeZone?: string,
  explicitIsDay?: boolean,
): SolarArcProgress {
  const { minutes: nowMin, hhmm: localTimeHHMM } = getLocalMinutesAndHHMM(nowMs, timeZone);
  const riseMin = hhmmToMinutes(sunriseHHMM) ?? 6 * 60 + 30;
  const setMin = hhmmToMinutes(sunsetHHMM) ?? 18 * 60 + 30;
  const dayLen = Math.max(60, setMin > riseMin ? setMin - riseMin : 12 * 60);
  const dayHours = Math.floor(dayLen / 60);
  const dayRemMins = dayLen % 60;
  const daylightDurationHe = `${dayHours} ש׳ ${String(dayRemMins).padStart(2, '0')} ד׳ אור`;

  const computedDay = nowMin >= riseMin && nowMin < setMin;
  const isDaytime = typeof explicitIsDay === 'boolean' ? explicitIsDay : computedDay;

  if (isDaytime) {
    const progress = Math.max(0.02, Math.min(0.98, (nowMin - riseMin) / dayLen));
    const minsLeft = Math.max(0, setMin - nowMin);
    const hLeft = Math.floor(minsLeft / 60);
    const mLeft = minsLeft % 60;
    const statusLabelHe =
      minsLeft <= 35
        ? 'לקראת שקיעה'
        : hLeft > 0
          ? `עוד ${hLeft}:${String(mLeft).padStart(2, '0')} לשקיעה`
          : `עוד ${mLeft} ד׳ לשקיעה`;
    return {
      isDaytime: true,
      arcProgress: progress,
      localTimeHHMM,
      daylightDurationHe,
      statusLabelHe,
    };
  }

  const nightLen = Math.max(60, 1440 - dayLen);
  const sinceSunset = nowMin >= setMin ? nowMin - setMin : nowMin + (1440 - setMin);
  const nightProgress = Math.max(0.04, Math.min(0.96, sinceSunset / nightLen));
  const minsToRise = nowMin < riseMin ? riseMin - nowMin : 1440 - nowMin + riseMin;
  const hToRise = Math.floor(minsToRise / 60);
  const mToRise = minsToRise % 60;
  const statusLabelHe =
    minsToRise <= 35
      ? 'לקראת זריחה'
      : hToRise > 0
        ? `עוד ${hToRise}:${String(mToRise).padStart(2, '0')} לזריחה`
        : `עוד ${mToRise} ד׳ לזריחה`;

  return {
    isDaytime: false,
    arcProgress: nightProgress,
    localTimeHHMM,
    daylightDurationHe,
    statusLabelHe,
  };
}

function normalizeMoonPhaseFromApi(raw: unknown): MoonPhaseInfo {
  const computed = computeMoonPhase();
  if (!raw || typeof raw !== 'object') return computed;
  const obj = raw as Record<string, unknown>;
  const fractionRaw = Number(obj.fraction ?? obj.phaseFraction ?? obj.phase);
  const fraction = Number.isFinite(fractionRaw) && fractionRaw >= 0 && fractionRaw <= 1
    ? fractionRaw
    : computed.fraction;
  const illumRaw = Number(obj.illuminationPct ?? obj.illumination ?? obj.illuminationPercent);
  const illuminationPct = Number.isFinite(illumRaw)
    ? Math.max(0, Math.min(100, Math.round(illumRaw <= 1 && illumRaw > 0 ? illumRaw * 100 : illumRaw)))
    : computed.illuminationPct;
  const ageRaw = Number(obj.ageDays ?? obj.age);
  const ageDays = Number.isFinite(ageRaw) ? Number(ageRaw.toFixed(1)) : computed.ageDays;
  const nameHe =
    (typeof obj.nameHe === 'string' && obj.nameHe.trim()) ||
    (typeof obj.phaseNameHe === 'string' && obj.phaseNameHe.trim()) ||
    (typeof obj.labelHe === 'string' && obj.labelHe.trim()) ||
    computed.nameHe;
  return {
    fraction,
    illuminationPct,
    ageDays,
    phaseKey: computed.phaseKey,
    nameHe,
    isWaxing: typeof obj.isWaxing === 'boolean' ? obj.isWaxing : fraction < 0.5,
  };
}

function normalizeDailyForecast(
  rawList: unknown,
  fallbackTemp: number,
  locale: string,
  timeZone?: string,
): DailyForecastDay[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.slice(0, 4).map((item, idx) => {
    const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const date = typeof obj.date === 'string' ? obj.date : '';
    const wCode = Number(obj.weatherCode ?? obj.weather_code ?? 0);
    const safeCode = Number.isFinite(wCode) ? wCode : 0;
    const maxRaw = Number(obj.tempMax ?? obj.tempMaxC ?? obj.maxTempC ?? obj.temperature_2m_max);
    const minRaw = Number(obj.tempMin ?? obj.tempMinC ?? obj.minTempC ?? obj.temperature_2m_min);
    const cond =
      (typeof obj.conditionHe === 'string' && obj.conditionHe.trim()) ||
      wmoCodeToHebrew(safeCode);
    const dayLabelHe =
      (typeof obj.dayLabelHe === 'string' && obj.dayLabelHe.trim()) ||
      (date ? getDayLabelHe(date, idx, locale) : idx === 0 ? 'היום' : idx === 1 ? 'מחר' : `יום ${idx + 1}`);
    return {
      date,
      dayLabelHe,
      weatherCode: safeCode,
      conditionHe: cond,
      tempMax: Number.isFinite(maxRaw) ? Math.round(maxRaw) : Math.round(fallbackTemp),
      tempMin: Number.isFinite(minRaw) ? Math.round(minRaw) : Math.round(fallbackTemp - 4),
      sunrise: extractHHMM(typeof obj.sunrise === 'string' ? obj.sunrise : undefined, timeZone),
      sunset: extractHHMM(typeof obj.sunset === 'string' ? obj.sunset : undefined, timeZone),
    };
  });
}

function normalizeWeatherCurrentApiPayload(
  raw: unknown,
  fallbackOptions: FetchCurrentWeatherOptions,
): LiveWeatherSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const root = raw as Record<string, unknown>;
  const weatherObj =
    (root.weather && typeof root.weather === 'object'
      ? (root.weather as Record<string, unknown>)
      : null) ||
    (root.current && typeof root.current === 'object'
      ? (root.current as Record<string, unknown>)
      : null) ||
    root;
  const locObj =
    (root.location && typeof root.location === 'object'
      ? (root.location as Record<string, unknown>)
      : null) || root;
  const astroObj =
    (root.astronomy && typeof root.astronomy === 'object'
      ? (root.astronomy as Record<string, unknown>)
      : null) ||
    (root.sun && typeof root.sun === 'object'
      ? (root.sun as Record<string, unknown>)
      : null) ||
    weatherObj;

  const tempRaw = Number(
    weatherObj.tempC ??
      weatherObj.temperature ??
      weatherObj.temperatureC ??
      weatherObj.temperature_2m ??
      root.tempC,
  );
  if (!Number.isFinite(tempRaw)) return null;

  const codeRaw = Number(
    weatherObj.weatherCode ?? weatherObj.weather_code ?? weatherObj.code ?? root.weatherCode ?? 0,
  );
  const weatherCode = Number.isFinite(codeRaw) ? codeRaw : 0;

  const humidityRaw = Number(
    weatherObj.humidity ??
      weatherObj.humidityPct ??
      weatherObj.relative_humidity_2m ??
      root.humidity,
  );
  const windRaw = Number(
    weatherObj.windKmh ??
      weatherObj.windSpeedKmh ??
      weatherObj.windSpeed ??
      weatherObj.wind_speed_10m ??
      root.windKmh,
  );

  const timeZone =
    (typeof locObj.timezone === 'string' && locObj.timezone.trim()) ||
    (typeof locObj.timeZone === 'string' && locObj.timeZone.trim()) ||
    (typeof weatherObj.timezone === 'string' && weatherObj.timezone.trim()) ||
    (typeof root.timezone === 'string' && root.timezone.trim()) ||
    fallbackOptions.timeZone;

  const latRaw = Number(
    (locObj.coords && typeof locObj.coords === 'object'
      ? (locObj.coords as Record<string, unknown>).lat
      : undefined) ??
      locObj.lat ??
      locObj.latitude ??
      root.lat ??
      fallbackOptions.lat,
  );
  const lngRaw = Number(
    (locObj.coords && typeof locObj.coords === 'object'
      ? (locObj.coords as Record<string, unknown>).lng ??
        (locObj.coords as Record<string, unknown>).lon
      : undefined) ??
      locObj.lng ??
      locObj.lon ??
      locObj.longitude ??
      root.lng ??
      root.lon ??
      fallbackOptions.lng,
  );
  const hasCoords = Number.isFinite(latRaw) && Number.isFinite(lngRaw);

  const countryCodeRaw =
    (typeof locObj.countryCode === 'string' && locObj.countryCode.trim()) ||
    (typeof locObj.country_code === 'string' && locObj.country_code.trim()) ||
    (typeof root.countryCode === 'string' && root.countryCode.trim()) ||
    '';
  const resolvedCountryCode = countryCodeRaw.toUpperCase() || undefined;
  const rawCountry =
    (typeof locObj.countryHe === 'string' && locObj.countryHe.trim()) ||
    (typeof locObj.country === 'string' && locObj.country.trim()) ||
    (typeof root.country === 'string' && root.country.trim()) ||
    '';
  const resolvedCountry =
    resolvedCountryCode || rawCountry
      ? localizeCountryNameHe(resolvedCountryCode, rawCountry)
      : undefined;

  const rawCity =
    (typeof locObj.cityHe === 'string' && locObj.cityHe.trim()) ||
    (typeof locObj.city === 'string' && locObj.city.trim()) ||
    (typeof root.cityHe === 'string' && root.cityHe.trim()) ||
    (typeof root.city === 'string' && root.city.trim()) ||
    '';
  const localizedCity = rawCity
    ? localizeCityNameHe(rawCity, hasCoords ? latRaw : undefined, hasCoords ? lngRaw : undefined)
    : undefined;
  const rawDisplayLabel =
    (typeof locObj.displayLabel === 'string' && locObj.displayLabel.trim()) ||
    (typeof root.displayLabel === 'string' && root.displayLabel.trim()) ||
    '';
  const resolvedDisplayLabel =
    (rawDisplayLabel ? localizeCityNameHe(rawDisplayLabel) : '') ||
    localizedCity ||
    resolvedCountry ||
    undefined;

  const dailyRaw = root.daily ?? weatherObj.daily ?? root.forecast ?? weatherObj.forecast;
  const daily = normalizeDailyForecast(dailyRaw, tempRaw, fallbackOptions.locale || 'he-IL', timeZone);

  const rawSunrise =
    (typeof astroObj.sunrise === 'string' && astroObj.sunrise) ||
    (typeof astroObj.sunriseIso === 'string' && astroObj.sunriseIso) ||
    (typeof root.sunrise === 'string' && root.sunrise) ||
    daily[0]?.sunrise;
  const rawSunset =
    (typeof astroObj.sunset === 'string' && astroObj.sunset) ||
    (typeof astroObj.sunsetIso === 'string' && astroObj.sunsetIso) ||
    (typeof root.sunset === 'string' && root.sunset) ||
    daily[0]?.sunset;

  let sunrise = extractHHMM(rawSunrise, timeZone);
  let sunset = extractHHMM(rawSunset, timeZone);
  if ((!sunrise || !sunset) && hasCoords) {
    const est = estimateSunTimesForCoords(latRaw, lngRaw, timeZone);
    sunrise = sunrise || est.sunrise;
    sunset = sunset || est.sunset;
  }

  const isDayRaw = weatherObj.isDay ?? weatherObj.is_day ?? root.isDay ?? root.is_day;
  const isDay =
    typeof isDayRaw === 'boolean'
      ? isDayRaw
      : typeof isDayRaw === 'number'
        ? isDayRaw === 1
        : undefined;

  const moonRaw = root.moonPhase ?? root.moon ?? astroObj.moonPhase ?? astroObj.moon ?? weatherObj.moonPhase;
  const moonPhase = normalizeMoonPhaseFromApi(moonRaw);

  const conditionHe =
    (typeof weatherObj.conditionHe === 'string' && weatherObj.conditionHe.trim()) ||
    (typeof root.conditionHe === 'string' && root.conditionHe.trim()) ||
    wmoCodeToHebrew(weatherCode);

  const sourceHint =
    (typeof locObj.source === 'string' ? locObj.source : undefined) ||
    (typeof root.source === 'string' ? root.source : undefined);
  const locationSource: LiveWeatherSnapshot['locationSource'] =
    fallbackOptions.mode === 'manual'
      ? 'manual'
      : fallbackOptions.mode === 'gps'
        ? 'gps'
        : sourceHint === 'ip' || sourceHint === 'cf' || sourceHint === 'auto'
          ? 'ip'
          : 'api';

  return {
    tempC: tempRaw,
    weatherCode,
    conditionHe,
    humidity: Number.isFinite(humidityRaw) ? Math.round(humidityRaw) : undefined,
    windKmh: Number.isFinite(windRaw) ? Math.round(windRaw) : undefined,
    isDay,
    timezone: timeZone,
    sunrise,
    sunset,
    sunriseIso: typeof rawSunrise === 'string' ? rawSunrise : undefined,
    sunsetIso: typeof rawSunset === 'string' ? rawSunset : undefined,
    moonPhase,
    resolvedCity: localizedCity,
    resolvedDisplayLabel,
    resolvedCountry,
    resolvedCountryCode,
    resolvedCoords: hasCoords ? { lat: latRaw, lng: lngRaw } : undefined,
    locationSource,
    source: 'api',
    daily,
    fetchedAt: Date.now(),
  };
}

function buildWeatherCacheKey(options: { mode?: string; lat?: number; lng?: number; city?: string }): string {
  if (options.mode === 'auto' && !options.city && (typeof options.lat !== 'number' || typeof options.lng !== 'number')) {
    return 'weather:auto_ip';
  }
  if (typeof options.lat === 'number' && typeof options.lng === 'number') {
    return `weather:${options.lat.toFixed(2)}_${options.lng.toFixed(2)}`;
  }
  return `weather:city:${(options.city || 'auto').toLowerCase()}`;
}

export function getCachedWeather(lat: number, lng: number): LiveWeatherSnapshot | null {
  const key = `weather:${lat.toFixed(2)}_${lng.toFixed(2)}`;
  const cached = readTtlCache<LiveWeatherSnapshot>(key)?.value || null;
  if (cached && !cached.moonPhase) {
    return { ...cached, moonPhase: computeMoonPhase() };
  }
  return cached;
}

export async function fetchOpenMeteoWeather(
  lat: number,
  lng: number,
  locale = 'he-IL',
  forceRefresh = false,
): Promise<LiveWeatherSnapshot | null> {
  const key = `weather:${lat.toFixed(2)}_${lng.toFixed(2)}`;
  const cached = readTtlCache<LiveWeatherSnapshot>(key);
  if (cached && !cached.isStale && !forceRefresh && cached.value.sunrise && cached.value.sunset) {
    return {
      ...cached.value,
      moonPhase: cached.value.moonPhase || computeMoonPhase(),
    };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5500);
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lng.toFixed(3)}` +
      `&current=temperature_2m,relative_humidity_2m,is_day,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset` +
      `&forecast_days=4&timezone=auto`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return cached?.value || null;
    const data = (await res.json()) as {
      timezone?: string;
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        is_day?: number;
        weather_code?: number;
        wind_speed_10m?: number;
      };
      daily?: {
        time?: string[];
        weather_code?: number[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        sunrise?: string[];
        sunset?: string[];
      };
    };

    if (typeof data.current?.temperature_2m !== 'number') {
      return cached?.value || null;
    }

    const times = data.daily?.time || [];
    const codes = data.daily?.weather_code || [];
    const maxs = data.daily?.temperature_2m_max || [];
    const mins = data.daily?.temperature_2m_min || [];
    const sunrises = data.daily?.sunrise || [];
    const sunsets = data.daily?.sunset || [];
    const daily: DailyForecastDay[] = times.slice(0, 3).map((d, i) => {
      const wCode = codes[i] ?? 0;
      return {
        date: d,
        dayLabelHe: getDayLabelHe(d, i, locale),
        weatherCode: wCode,
        conditionHe: wmoCodeToHebrew(wCode),
        tempMax: Math.round(maxs[i] ?? data.current!.temperature_2m!),
        tempMin: Math.round(mins[i] ?? data.current!.temperature_2m! - 4),
        sunrise: extractHHMM(sunrises[i], data.timezone),
        sunset: extractHHMM(sunsets[i], data.timezone),
      };
    });

    const est = estimateSunTimesForCoords(lat, lng, data.timezone);
    const sunrise = extractHHMM(sunrises[0], data.timezone) || est.sunrise;
    const sunset = extractHHMM(sunsets[0], data.timezone) || est.sunset;

    const snapshot: LiveWeatherSnapshot = {
      tempC: data.current.temperature_2m,
      weatherCode: data.current.weather_code ?? 0,
      conditionHe: wmoCodeToHebrew(data.current.weather_code ?? 0),
      humidity:
        typeof data.current.relative_humidity_2m === 'number'
          ? Math.round(data.current.relative_humidity_2m)
          : undefined,
      windKmh:
        typeof data.current.wind_speed_10m === 'number'
          ? Math.round(data.current.wind_speed_10m)
          : undefined,
      isDay: typeof data.current.is_day === 'number' ? data.current.is_day === 1 : undefined,
      timezone: data.timezone,
      sunrise,
      sunset,
      sunriseIso: sunrises[0],
      sunsetIso: sunsets[0],
      moonPhase: computeMoonPhase(),
      resolvedCoords: { lat, lng },
      source: 'open_meteo',
      daily,
      fetchedAt: Date.now(),
    };
    writeTtlCache(key, snapshot, WEATHER_TTL_MS);
    return snapshot;
  } catch {
    return cached?.value || null;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Primary weather loader wired to same-origin `/api/weather/current` (no subdomains).
 * - In `auto` mode, calls `/api/weather/current` so edge IP geolocation detects visitor city (Haifa, LA, China, etc.).
 * - In `manual` / `gps` mode, passes query params `?city=...&lat=...&lng=...&tz=...`.
 * - Supplements missing sunrise/sunset/daily or falls back seamlessly to Open-Meteo if `/api/weather/current` is unavailable.
 */
export async function fetchCurrentWeather(
  options: FetchCurrentWeatherOptions,
): Promise<LiveWeatherSnapshot | null> {
  const locale = options.locale || 'he-IL';
  const cacheKey = buildWeatherCacheKey(options);
  const cached = readTtlCache<LiveWeatherSnapshot>(cacheKey);

  // Build same-origin `/api/weather/current` URL (never subdomain)
  const params = new URLSearchParams();
  if (options.mode === 'manual' || options.mode === 'gps') {
    if (options.city && options.city.trim()) {
      params.set('city', options.city.trim());
    }
    if (typeof options.lat === 'number' && Number.isFinite(options.lat)) {
      params.set('lat', options.lat.toFixed(4));
    }
    if (typeof options.lng === 'number' && Number.isFinite(options.lng)) {
      params.set('lng', options.lng.toFixed(4));
    }
    if (options.timeZone) {
      params.set('tz', options.timeZone);
    }
  }
  const qs = params.toString();
  const apiUrl = qs ? `/api/weather/current?${qs}` : '/api/weather/current';

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  let apiSnapshot: LiveWeatherSnapshot | null = null;
  try {
    const res = await fetch(apiUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: options.forceRefresh ? 'no-store' : 'default',
      signal: controller.signal,
    });
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const json = (await res.json()) as unknown;
        apiSnapshot = normalizeWeatherCurrentApiPayload(json, options);
      }
    }
  } catch {
    apiSnapshot = null;
  } finally {
    window.clearTimeout(timer);
  }

  // If same-origin `/api/weather/current` succeeded, optionally enrich missing 3-day forecast / humidity / wind
  if (apiSnapshot) {
    const needsEnrichment =
      apiSnapshot.daily.length === 0 ||
      apiSnapshot.humidity == null ||
      apiSnapshot.windKmh == null ||
      !apiSnapshot.sunrise ||
      !apiSnapshot.sunset;

    const coords =
      apiSnapshot.resolvedCoords ||
      (typeof options.lat === 'number' && typeof options.lng === 'number'
        ? { lat: options.lat, lng: options.lng }
        : null);

    if (needsEnrichment && coords) {
      const supplemental = await fetchOpenMeteoWeather(coords.lat, coords.lng, locale, false);
      if (supplemental) {
        apiSnapshot = {
          ...apiSnapshot,
          humidity: apiSnapshot.humidity ?? supplemental.humidity,
          windKmh: apiSnapshot.windKmh ?? supplemental.windKmh,
          isDay: apiSnapshot.isDay ?? supplemental.isDay,
          timezone: apiSnapshot.timezone || supplemental.timezone,
          sunrise: apiSnapshot.sunrise || supplemental.sunrise,
          sunset: apiSnapshot.sunset || supplemental.sunset,
          sunriseIso: apiSnapshot.sunriseIso || supplemental.sunriseIso,
          sunsetIso: apiSnapshot.sunsetIso || supplemental.sunsetIso,
          daily: apiSnapshot.daily.length > 0 ? apiSnapshot.daily : supplemental.daily,
          moonPhase: apiSnapshot.moonPhase || supplemental.moonPhase || computeMoonPhase(),
        };
      }
    }

    writeTtlCache(cacheKey, apiSnapshot, WEATHER_TTL_MS);
    if (apiSnapshot.resolvedCoords) {
      writeTtlCache(
        `weather:${apiSnapshot.resolvedCoords.lat.toFixed(2)}_${apiSnapshot.resolvedCoords.lng.toFixed(2)}`,
        apiSnapshot,
        WEATHER_TTL_MS,
      );
    }
    return apiSnapshot;
  }

  // Graceful fallback to Open-Meteo using current coords so the popover always stays populated
  if (typeof options.lat === 'number' && typeof options.lng === 'number') {
    const fallback = await fetchOpenMeteoWeather(
      options.lat,
      options.lng,
      locale,
      Boolean(options.forceRefresh),
    );
    if (fallback) {
      return fallback;
    }
  }

  return cached?.value
    ? {
        ...cached.value,
        moonPhase: cached.value.moonPhase || computeMoonPhase(),
        source: 'cache',
      }
    : null;
}
