import { readTtlCache, writeTtlCache } from './ttlCache';

export interface DailyForecastDay {
  date: string;
  dayLabelHe: string;
  weatherCode: number;
  conditionHe: string;
  tempMax: number;
  tempMin: number;
}

export interface LiveWeatherSnapshot {
  tempC: number;
  weatherCode: number;
  conditionHe: string;
  humidity?: number;
  windKmh?: number;
  timezone?: string;
  daily: DailyForecastDay[];
  fetchedAt: number;
}

const WEATHER_TTL_MS = 10 * 60_000;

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

export function getCachedWeather(lat: number, lng: number): LiveWeatherSnapshot | null {
  const key = `weather:${lat.toFixed(2)}_${lng.toFixed(2)}`;
  return readTtlCache<LiveWeatherSnapshot>(key)?.value || null;
}

export async function fetchOpenMeteoWeather(
  lat: number,
  lng: number,
  locale = 'he-IL',
  forceRefresh = false,
): Promise<LiveWeatherSnapshot | null> {
  const key = `weather:${lat.toFixed(2)}_${lng.toFixed(2)}`;
  const cached = readTtlCache<LiveWeatherSnapshot>(key);
  if (cached && !cached.isStale && !forceRefresh) {
    return cached.value;
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5500);
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lng.toFixed(3)}` +
      `&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
      `&forecast_days=4&timezone=auto`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return cached?.value || null;
    const data = (await res.json()) as {
      timezone?: string;
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        weather_code?: number;
        wind_speed_10m?: number;
      };
      daily?: {
        time?: string[];
        weather_code?: number[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
      };
    };

    if (typeof data.current?.temperature_2m !== 'number') {
      return cached?.value || null;
    }

    const times = data.daily?.time || [];
    const codes = data.daily?.weather_code || [];
    const maxs = data.daily?.temperature_2m_max || [];
    const mins = data.daily?.temperature_2m_min || [];
    const daily: DailyForecastDay[] = times.slice(0, 3).map((d, i) => {
      const wCode = codes[i] ?? 0;
      return {
        date: d,
        dayLabelHe: getDayLabelHe(d, i, locale),
        weatherCode: wCode,
        conditionHe: wmoCodeToHebrew(wCode),
        tempMax: Math.round(maxs[i] ?? data.current!.temperature_2m!),
        tempMin: Math.round(mins[i] ?? data.current!.temperature_2m! - 4),
      };
    });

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
      timezone: data.timezone,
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
