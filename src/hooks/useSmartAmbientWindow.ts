import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchLocalizedWeather } from '../services/portalUtilitiesService';
import type { LocalizedWeatherInfo } from '../types/portalSuite';

export type DayPhase = 'dawn' | 'day' | 'sunset' | 'night';
export type AmbientWeatherCue = 'calm' | 'rain' | 'frost' | 'heat' | 'transition';
export type AmbientTriggerReason =
  | null
  | 'temp-drop'
  | 'rain-start'
  | 'heat-spike'
  | 'day-transition';

export interface SmartAmbientSnapshot {
  dayPhase: DayPhase;
  weatherCue: AmbientWeatherCue;
  /** True only briefly when a notable outdoor change happens (smooth fade-in/out glimpse). */
  glimpseActive: boolean;
  /** Exact reason that triggered the temporary glimpse (calm/null in quiet default state). */
  triggerReason: AmbientTriggerReason;
  /** Safe nullable temperature in °C (never throws if weather data is missing). */
  tempC: number | null;
  conditionHe: string;
  city: string;
  isStormy: boolean;
  reducedMotion: boolean;
  /** User preference: Smart Ambient Window lighting & weather glimpses on/off. */
  enabled: boolean;
  toggleEnabled: () => void;
  setEnabled: (next: boolean) => void;
}

interface StoredWeatherState {
  tempC: number | null;
  icon: LocalizedWeatherInfo['icon'] | null;
  dayPhase: DayPhase;
  ts: number;
}

const ENABLED_STORAGE_KEY = 'chatfxp-smart-ambient-window-v1';
const LAST_WEATHER_KEY = 'chatfxp-smart-ambient-last-v1';
const GLIMPSE_DURATION_MS = 14_000;
const WEATHER_POLL_INTERVAL_MS = 10 * 60 * 1000; // 10 min

export function getDayPhaseForDate(date: Date = new Date()): DayPhase {
  let hour = date.getHours();
  try {
    const formatted = new Intl.DateTimeFormat('en-GB', {
      hour: 'numeric',
      hour12: false,
      timeZone: 'Asia/Jerusalem',
    }).format(date);
    const parsed = Number(formatted);
    if (Number.isFinite(parsed)) hour = parsed % 24;
  } catch {
    // fallback to device local hour
  }
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'sunset';
  return 'night';
}

function loadAmbientEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(ENABLED_STORAGE_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

function loadLastWeather(): StoredWeatherState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_WEATHER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredWeatherState>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      tempC: typeof parsed.tempC === 'number' && Number.isFinite(parsed.tempC) ? parsed.tempC : null,
      icon: parsed.icon ?? null,
      dayPhase:
        parsed.dayPhase === 'dawn' ||
        parsed.dayPhase === 'day' ||
        parsed.dayPhase === 'sunset' ||
        parsed.dayPhase === 'night'
          ? parsed.dayPhase
          : getDayPhaseForDate(),
      ts: typeof parsed.ts === 'number' ? parsed.ts : 0,
    };
  } catch {
    return null;
  }
}

function saveLastWeather(state: StoredWeatherState): void {
  try {
    window.localStorage.setItem(LAST_WEATHER_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Quiet-by-default Smart Ambient Window controller.
 * - Defaults to the calm existing glassmorphic theme (`glimpseActive: false`, `weatherCue: 'calm'`).
 * - Tracks local day/night phase softly (`dawn`, `day`, `sunset`, `night`).
 * - Reuses the cached `fetchLocalizedWeather` service with strict optional chaining and fallbacks.
 * - Only fires a brief, gentle ambient glimpse when a notable outdoor change is detected
 *   (sharp temperature drop, rain/storm starting, intense heat spike, or day/night transition).
 * - Respects `prefers-reduced-motion: reduce`.
 */
export function useSmartAmbientWindow(city?: string | null): SmartAmbientSnapshot {
  const safeCity = (city && city.trim()) || 'תל אביב-יפו';

  const [enabled, setEnabledState] = useState<boolean>(loadAmbientEnabled);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [dayPhase, setDayPhase] = useState<DayPhase>(() => getDayPhaseForDate());
  const [tempC, setTempC] = useState<number | null>(null);
  const [conditionHe, setConditionHe] = useState<string>('');
  const [isStormy, setIsStormy] = useState<boolean>(false);
  const [weatherCue, setWeatherCue] = useState<AmbientWeatherCue>('calm');
  const [triggerReason, setTriggerReason] = useState<AmbientTriggerReason>(null);
  const [glimpseActive, setGlimpseActive] = useState<boolean>(false);

  const lastStateRef = useRef<StoredWeatherState | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const initializedRef = useRef<boolean>(false);

  const setEnabled = useCallback((next: boolean) => {
    setEnabledState(next);
    try {
      window.localStorage.setItem(ENABLED_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // ignore
    }
    if (!next) {
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
      setGlimpseActive(false);
      setWeatherCue('calm');
      setTriggerReason(null);
    }
  }, []);

  const toggleEnabled = useCallback(() => {
    setEnabledState((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(ENABLED_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      if (!next) {
        if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
        setGlimpseActive(false);
        setWeatherCue('calm');
        setTriggerReason(null);
      }
      return next;
    });
  }, []);

  const fireTemporaryGlimpse = useCallback(
    (cue: AmbientWeatherCue, reason: AmbientTriggerReason) => {
      if (!enabled) return;
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
      setWeatherCue(cue);
      setTriggerReason(reason);
      setGlimpseActive(true);
      fadeTimerRef.current = window.setTimeout(() => {
        setGlimpseActive(false);
        setTriggerReason(null);
        setWeatherCue('calm');
      }, GLIMPSE_DURATION_MS);
    },
    [enabled],
  );

  // Track reduced-motion preference
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Cleanup glimpse fade timer on unmount
  useEffect(() => {
    return () => {
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
    };
  }, []);

  // Check day/night phase transition every 60s
  useEffect(() => {
    const interval = window.setInterval(() => {
      const nextPhase = getDayPhaseForDate();
      setDayPhase((prev) => {
        if (prev !== nextPhase) {
          if (enabled) {
            fireTemporaryGlimpse('transition', 'day-transition');
          }
          if (lastStateRef.current) {
            const updated: StoredWeatherState = {
              ...lastStateRef.current,
              dayPhase: nextPhase,
              ts: Date.now(),
            };
            lastStateRef.current = updated;
            saveLastWeather(updated);
          }
        }
        return nextPhase;
      });
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [enabled, fireTemporaryGlimpse]);

  // Safe weather polling & sudden-change detection
  useEffect(() => {
    let active = true;

    const evaluateWeather = async () => {
      try {
        const data = await fetchLocalizedWeather(safeCity);
        if (!active || !data) return;

        const safeTemp =
          typeof data?.tempC === 'number' && Number.isFinite(data.tempC)
            ? Math.round(data.tempC)
            : null;
        const safeCondition = typeof data?.conditionHe === 'string' ? data.conditionHe : '';
        const safeIcon: LocalizedWeatherInfo['icon'] | null = data?.icon ?? null;
        const nowPhase = getDayPhaseForDate();
        const rainingNow =
          safeIcon === 'rain' || /גשם|סופה|ממטרים|גשום|ברד|רעם/i.test(safeCondition);

        setTempC(safeTemp);
        setConditionHe(safeCondition);
        setIsStormy(rainingNow);
        setDayPhase(nowPhase);

        const prev = lastStateRef.current ?? (initializedRef.current ? null : loadLastWeather());
        initializedRef.current = true;

        const nextRecord: StoredWeatherState = {
          tempC: safeTemp,
          icon: safeIcon,
          dayPhase: nowPhase,
          ts: Date.now(),
        };

        if (enabled && prev) {
          const prevTemp = typeof prev?.tempC === 'number' ? prev.tempC : null;
          const prevRaining = prev?.icon === 'rain';
          const tempDelta = safeTemp !== null && prevTemp !== null ? safeTemp - prevTemp : 0;

          if (rainingNow && !prevRaining) {
            fireTemporaryGlimpse('rain', 'rain-start');
          } else if (safeTemp !== null && (tempDelta <= -4 || (safeTemp <= 9 && (prevTemp === null || prevTemp > 9)))) {
            fireTemporaryGlimpse('frost', 'temp-drop');
          } else if (safeTemp !== null && (tempDelta >= 4 || (safeTemp >= 32 && (prevTemp === null || prevTemp < 32)))) {
            fireTemporaryGlimpse('heat', 'heat-spike');
          } else if (prev.dayPhase && prev.dayPhase !== nowPhase) {
            fireTemporaryGlimpse('transition', 'day-transition');
          }
        } else if (enabled && !prev) {
          // Very first visit: stay quiet by default, only offer a brief gentle glimpse on notable conditions
          if (rainingNow) {
            fireTemporaryGlimpse('rain', 'rain-start');
          } else if (safeTemp !== null && safeTemp <= 8) {
            fireTemporaryGlimpse('frost', 'temp-drop');
          } else if (safeTemp !== null && safeTemp >= 33) {
            fireTemporaryGlimpse('heat', 'heat-spike');
          }
        }

        lastStateRef.current = nextRecord;
        saveLastWeather(nextRecord);
      } catch {
        // Safely stay in quiet default state if weather service is unavailable
      }
    };

    void evaluateWeather();
    const timer = window.setInterval(() => {
      void evaluateWeather();
    }, WEATHER_POLL_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [safeCity, enabled, fireTemporaryGlimpse]);

  // Expose active ambient phase/cue as clean root attributes for subtle top-bar & card-edge CSS cues
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.setAttribute('data-ambient-phase', enabled ? dayPhase : 'day');
    root.setAttribute('data-ambient-cue', enabled && glimpseActive ? weatherCue : 'calm');
  }, [enabled, dayPhase, glimpseActive, weatherCue]);

  useEffect(() => {
    return () => {
      if (typeof document === 'undefined') return;
      document.documentElement.removeAttribute('data-ambient-phase');
      document.documentElement.removeAttribute('data-ambient-cue');
    };
  }, []);

  return {
    dayPhase,
    weatherCue: enabled ? weatherCue : 'calm',
    glimpseActive: enabled ? glimpseActive : false,
    triggerReason: enabled ? triggerReason : null,
    tempC,
    conditionHe,
    city: safeCity,
    isStormy,
    reducedMotion,
    enabled,
    toggleEnabled,
    setEnabled,
  };
}
