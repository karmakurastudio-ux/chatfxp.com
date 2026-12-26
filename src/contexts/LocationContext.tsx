import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocale, type ClockFormat } from '../features/locale';
import {
  DEFAULT_RESOLVED_LOCATION,
  detectIpLocation,
  getCachedLocation,
  presetToLocation,
  requestBrowserGpsLocation,
  type LocationPreset,
  type ResolvedLocation,
} from '../services/locationService';
import {
  fetchOpenMeteoWeather,
  getCachedWeather,
  type LiveWeatherSnapshot,
} from '../services/weatherService';

export interface LiveClockSnapshot {
  nowMs: number;
  time: string;
  timeWithSeconds: string;
  hour: number;
  dayLabel: string;
  dateStr: string;
  shortDate: string;
  hebrewDateStr: string;
  isDaytime: boolean;
}

interface LocationContextValue {
  location: ResolvedLocation;
  loadingLocation: boolean;
  gpsBusy: boolean;
  locationError: string | null;
  weather: LiveWeatherSnapshot | null;
  loadingWeather: boolean;
  clock: LiveClockSnapshot;
  selectLocationPreset: (preset: LocationPreset | string) => ResolvedLocation;
  upgradeToBrowserGps: () => Promise<ResolvedLocation | null>;
  refreshWeather: (force?: boolean) => Promise<void>;
}

const LocationContext = createContext<LocationContextValue | null>(null);

function buildClock(
  date: Date,
  timeZone: string,
  locale: string,
  clockFormat: ClockFormat = '24h',
): LiveClockSnapshot {
  const safeTz = timeZone || 'Asia/Jerusalem';
  const hour12 = clockFormat === '12h';
  try {
    const time = new Intl.DateTimeFormat(locale || 'he-IL', {
      hour: '2-digit',
      minute: '2-digit',
      hour12,
      timeZone: safeTz,
    }).format(date);
    const timeWithSeconds = new Intl.DateTimeFormat(locale || 'he-IL', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12,
      timeZone: safeTz,
    }).format(date);
    const hourRaw = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      hour12: false,
      timeZone: safeTz,
    }).format(date);
    const hour = Number.isFinite(Number.parseInt(hourRaw, 10)) ? Number.parseInt(hourRaw, 10) % 24 : date.getHours();
    const dayLabel = new Intl.DateTimeFormat('he-IL', { weekday: 'long', timeZone: safeTz }).format(date);
    const dateStr = new Intl.DateTimeFormat('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: safeTz,
    }).format(date);
    const shortDate = dateStr.replace(/[./]\d{4}$/, '');
    let hebrewDateStr = '';
    try {
      hebrewDateStr = new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: safeTz,
      }).format(date);
    } catch {
      hebrewDateStr = '';
    }
    return {
      nowMs: date.getTime(),
      time,
      timeWithSeconds,
      hour,
      dayLabel,
      dateStr,
      shortDate,
      hebrewDateStr,
      isDaytime: hour >= 6 && hour < 19,
    };
  } catch {
    const fallback = date.toTimeString().slice(0, 5);
    const h = date.getHours();
    return {
      nowMs: date.getTime(),
      time: fallback,
      timeWithSeconds: date.toTimeString().slice(0, 8),
      hour: h,
      dayLabel: 'היום',
      dateStr: date.toLocaleDateString('he-IL'),
      shortDate: `${date.getDate()}.${date.getMonth() + 1}`,
      hebrewDateStr: '',
      isDaytime: h >= 6 && h < 19,
    };
  }
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const localeEngine = useLocale();
  const [location, setLocation] = useState<ResolvedLocation>(
    () => getCachedLocation() || DEFAULT_RESOLVED_LOCATION,
  );
  const [loadingLocation, setLoadingLocation] = useState<boolean>(() => !getCachedLocation());
  const [gpsBusy, setGpsBusy] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [weather, setWeather] = useState<LiveWeatherSnapshot | null>(() => {
    const loc = getCachedLocation() || DEFAULT_RESOLVED_LOCATION;
    return getCachedWeather(loc.coords.lat, loc.coords.lng);
  });
  const [loadingWeather, setLoadingWeather] = useState(false);

  const [clock, setClock] = useState<LiveClockSnapshot>(() => {
    const loc = getCachedLocation() || DEFAULT_RESOLVED_LOCATION;
    return buildClock(new Date(), loc.timeZone, localeEngine.profile.bcp47, localeEngine.profile.clockFormat);
  });

  // Resilient IP geolocation on mount
  useEffect(() => {
    let active = true;
    detectIpLocation()
      .then((resolved) => {
        if (!active) return;
        setLocation(resolved);
      })
      .finally(() => {
        if (active) setLoadingLocation(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // 1-second live clock driven by IANA timezone + active IL/US clock format
  useEffect(() => {
    const sync = () => {
      setClock(
        buildClock(
          new Date(),
          location.timeZone,
          localeEngine.profile.bcp47,
          localeEngine.profile.clockFormat,
        ),
      );
    };
    sync();
    const id = window.setInterval(sync, 1000);
    return () => window.clearInterval(id);
  }, [location.timeZone, localeEngine.profile.bcp47, localeEngine.profile.clockFormat]);

  const refreshWeather = useCallback(
    async (force = false) => {
      setLoadingWeather(true);
      try {
        const snap = await fetchOpenMeteoWeather(
          location.coords.lat,
          location.coords.lng,
          location.locale,
          force,
        );
        if (snap) setWeather(snap);
      } finally {
        setLoadingWeather(false);
      }
    },
    [location.coords.lat, location.coords.lng, location.locale],
  );

  // Live weather refresh on location change + every 10 minutes
  useEffect(() => {
    const cached = getCachedWeather(location.coords.lat, location.coords.lng);
    if (cached) setWeather(cached);
    void refreshWeather(false);
    const id = window.setInterval(() => void refreshWeather(true), 10 * 60_000);
    return () => window.clearInterval(id);
  }, [location.coords.lat, location.coords.lng, refreshWeather]);

  const selectLocationPreset = useCallback((preset: LocationPreset | string) => {
    const next = presetToLocation(preset);
    setLocationError(null);
    setLocation(next);
    return next;
  }, []);

  const upgradeToBrowserGps = useCallback(async () => {
    setGpsBusy(true);
    setLocationError(null);
    try {
      const next = await requestBrowserGpsLocation();
      setLocation(next);
      return next;
    } catch (err) {
      setLocationError(err instanceof Error ? err.message : 'לא ניתן לזהות מיקום GPS.');
      return null;
    } finally {
      setGpsBusy(false);
    }
  }, []);

  const value = useMemo<LocationContextValue>(
    () => ({
      location,
      loadingLocation,
      gpsBusy,
      locationError,
      weather,
      loadingWeather,
      clock,
      selectLocationPreset,
      upgradeToBrowserGps,
      refreshWeather,
    }),
    [
      location,
      loadingLocation,
      gpsBusy,
      locationError,
      weather,
      loadingWeather,
      clock,
      selectLocationPreset,
      upgradeToBrowserGps,
      refreshWeather,
    ],
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocationContext(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useLocationContext must be used inside LocationProvider');
  }
  return ctx;
}
