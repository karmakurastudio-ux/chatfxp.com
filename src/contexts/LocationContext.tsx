import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  getDeviceTimeZone,
  resolveUserTimeZone,
  type ClockFormat,
} from '../features/locale';
import {
  DEFAULT_RESOLVED_LOCATION,
  detectIpLocation,
  getCachedLocation,
  persistLocation,
  presetToLocation,
  requestBrowserGpsLocation,
  resetLocationToAutoIp,
  type LocationPreset,
  type ResolvedLocation,
} from '../services/locationService';
import {
  fetchCurrentWeather,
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
  resetToAutoLocation: () => Promise<ResolvedLocation | null>;
  refreshWeather: (force?: boolean) => Promise<void>;
}

const LocationContext = createContext<LocationContextValue | null>(null);

export { getDeviceTimeZone };

export function resolveEffectiveTimeZone(location?: {
  source?: string;
  timeZone?: string;
} | null): string {
  return resolveUserTimeZone(location);
}

function buildClock(
  date: Date,
  timeZone: string,
  locale: string,
  clockFormat: ClockFormat = '24h',
): LiveClockSnapshot {
  const safeTz = timeZone || getDeviceTimeZone();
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

function mergeWeatherResolvedLocation(
  prev: ResolvedLocation,
  snap: LiveWeatherSnapshot,
): ResolvedLocation | null {
  // Never overwrite an explicit manual or GPS override with auto-IP metadata
  if (prev.source === 'manual' || prev.source === 'gps') return null;
  const label = snap.resolvedDisplayLabel || snap.resolvedCity;
  if (!label && !snap.resolvedCoords) return null;

  const nextCity = snap.resolvedCity || label || prev.city;
  const nextDisplay = label || nextCity || prev.displayLabel;
  const nextCountry = snap.resolvedCountry || prev.country;
  const nextCountryCode = snap.resolvedCountryCode || prev.countryCode;
  const nextTz = snap.timezone || prev.timeZone || getDeviceTimeZone();
  const nextCoords = snap.resolvedCoords || prev.coords;

  if (
    prev.source === 'ip' &&
    prev.displayLabel === nextDisplay &&
    prev.countryCode === nextCountryCode &&
    prev.timeZone === nextTz &&
    Math.abs(prev.coords.lat - nextCoords.lat) < 0.01 &&
    Math.abs(prev.coords.lng - nextCoords.lng) < 0.01
  ) {
    return null;
  }

  const next: ResolvedLocation = {
    ...prev,
    city: nextCity,
    displayLabel: nextDisplay,
    cityAccurate: Boolean(snap.resolvedCity || label),
    country: nextCountry,
    countryCode: nextCountryCode,
    region: prev.region || nextCountry || '',
    timeZone: nextTz,
    coords: nextCoords,
    source: 'ip',
  };
  persistLocation(next);
  return next;
}

export function LocationProvider({ children }: { children: ReactNode }) {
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
  const weatherReqSeqRef = useRef(0);

  const effectiveTimeZone = useMemo(
    () => weather?.timezone || resolveEffectiveTimeZone(location),
    [location, weather?.timezone],
  );

  const [clock, setClock] = useState<LiveClockSnapshot>(() => {
    const loc = getCachedLocation() || DEFAULT_RESOLVED_LOCATION;
    return buildClock(new Date(), resolveEffectiveTimeZone(loc), 'he-IL', '24h');
  });

  // Resilient IP geolocation on mount
  useEffect(() => {
    let active = true;
    detectIpLocation()
      .then((resolved) => {
        if (!active) return;
        setLocation((prev) => {
          if (prev.source === 'manual' || prev.source === 'gps') return prev;
          return resolved;
        });
      })
      .finally(() => {
        if (active) setLoadingLocation(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // 1-second live clock driven by effective IANA timezone (GPS/IP/manual or real device timezone)
  useEffect(() => {
    const sync = () => {
      setClock(buildClock(new Date(), effectiveTimeZone, 'he-IL', '24h'));
    };
    sync();
    const id = window.setInterval(sync, 1000);
    return () => window.clearInterval(id);
  }, [effectiveTimeZone]);

  const refreshWeatherForLocation = useCallback(
    async (target: ResolvedLocation, force = false) => {
      const seq = ++weatherReqSeqRef.current;
      setLoadingWeather(true);
      try {
        const mode: 'auto' | 'manual' | 'gps' =
          target.source === 'manual'
            ? 'manual'
            : target.source === 'gps'
              ? 'gps'
              : 'auto';

        const snap = await fetchCurrentWeather({
          mode,
          city: target.city || target.displayLabel || undefined,
          lat: target.coords.lat,
          lng: target.coords.lng,
          timeZone: target.timeZone,
          locale: target.locale,
          forceRefresh: force,
        });
        if (seq !== weatherReqSeqRef.current) return;
        if (snap) {
          setWeather(snap);
          if (mode === 'auto') {
            setLocation((prev) => mergeWeatherResolvedLocation(prev, snap) ?? prev);
          }
        }
      } finally {
        if (seq === weatherReqSeqRef.current) {
          setLoadingWeather(false);
        }
      }
    },
    [],
  );

  const refreshWeather = useCallback(
    async (force = false) => {
      await refreshWeatherForLocation(location, force);
    },
    [location, refreshWeatherForLocation],
  );

  // Live weather refresh on location change + every 10 minutes
  useEffect(() => {
    const cached = getCachedWeather(location.coords.lat, location.coords.lng);
    if (cached && location.source !== 'default') {
      setWeather(cached);
    }
    void refreshWeatherForLocation(location, false);
    const id = window.setInterval(() => void refreshWeatherForLocation(location, true), 10 * 60_000);
    return () => window.clearInterval(id);
  }, [
    location.coords.lat,
    location.coords.lng,
    location.city,
    location.source,
    refreshWeatherForLocation,
  ]);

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

  const resetToAutoLocation = useCallback(async () => {
    setLocationError(null);
    setLoadingLocation(true);
    try {
      // First query `/api/weather/current` in pure Auto (IP) mode AND refresh IP context
      const autoSnap = await fetchCurrentWeather({
        mode: 'auto',
        locale: 'he-IL',
        forceRefresh: true,
      });
      const resolvedIp = await resetLocationToAutoIp();
      const mergedFromWeather = autoSnap
        ? mergeWeatherResolvedLocation(
            { ...resolvedIp, source: resolvedIp.source === 'manual' ? 'ip' : resolvedIp.source },
            autoSnap,
          )
        : null;
      const finalLoc = mergedFromWeather || resolvedIp;
      setLocation(finalLoc);
      if (autoSnap) {
        setWeather(autoSnap);
      } else {
        await refreshWeatherForLocation(finalLoc, true);
      }
      return finalLoc;
    } catch {
      return null;
    } finally {
      setLoadingLocation(false);
    }
  }, [refreshWeatherForLocation]);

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
      resetToAutoLocation,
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
      resetToAutoLocation,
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
