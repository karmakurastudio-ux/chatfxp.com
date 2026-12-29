import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  BellOff,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  Flame,
  Globe,
  MapPin,
  MessageSquarePlus,
  Moon,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sun,
  TrendingDown,
  TrendingUp,
  Wind,
} from 'lucide-react';
import { useDataFeedContext } from '../contexts/DataFeedContext';
import { useLocationContext } from '../contexts/LocationContext';
import { getDeviceTimeZone, resolveUserTimeZone } from '../features/locale';
import { type LocationPreset } from '../services/locationService';
import { GlobalLocationPicker } from './GlobalLocationPicker';
import { WeatherCelestialWidget } from './WeatherCelestialWidget';
import { formatIlsRate, formatMarketPrice } from '../services/marketsService';
import { fetchShabbatAndZmanim, getDualDateInfo } from '../services/portalUtilitiesService';
import { computeActivePrayerAlert } from '../services/traditionModeService';
import { wmoCodeToHebrew } from '../services/weatherService';
import { cleanDisplayText } from '../utils/cleanDisplayText';
import type { IsraelPulseData, RssArticle, SubsiteId } from '../types/portal';
import type { ShabbatZmanimInfo, TraditionLevel } from '../types/portalSuite';

interface TopIsraelPulseBarProps {
  city: string;
  profileCity?: string;
  countryLabel?: string;
  userTimeZone?: string;
  userLocale?: string;
  coords: { lat: number; lng: number } | null;
  travelZoneLabelHe?: string;
  travelZoneTimeZone?: string;
  travelZoneCoords?: { lat: number; lng: number };
  compactOnScroll?: boolean;
  gpsBusy?: boolean;
  traditionLevel?: TraditionLevel;
  prayerAlertsEnabled?: boolean;
  onTogglePrayerAlerts?: () => void;
  onOpenSiddur?: (prayerContext?: 'shacharit' | 'mincha' | 'arvit') => void;
  onOpenZmanim?: () => void;
  onSelectLocationPreset?: (preset: LocationPreset) => void;
  onRequestBrowserGps?: () => void;
  onPulseEventsLoaded?: (events: IsraelPulseData['events']) => void;
  onOpenElaboration?: (tab: 'calendar' | 'weather' | 'markets' | 'radar' | 'broker') => void;
}

type PopoverMode = 'closed' | 'weather' | 'calendar' | 'prayer';

function formatHebrewDayNumber(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
      day: 'numeric',
      timeZone,
    }).format(date);
  } catch {
    return '';
  }
}

function formatHebrewMonthYear(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
      month: 'long',
      year: 'numeric',
      timeZone,
    }).format(date);
  } catch {
    return '';
  }
}

function getWorldClockTime(timeZone: string, locale = 'he-IL'): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone,
    }).format(new Date());
  } catch {
    return new Date().toTimeString().slice(0, 5);
  }
}

const WEEKDAYS_HE = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'] as const;

/**
 * Compact Inline Live Pulse Widget inside the single 48px Top Header.
 * Keeps exact frosted visual style while adding:
 * - Click Weather pill -> Frosted-glass 3-day Open-Meteo Forecast Popover + City/GPS switcher
 * - Click Date/Clock pill -> Interactive Hebrew + Gregorian Mini-Calendar Popover
 */
export function HeaderCompactPulseChip({
  city,
  profileCity,
  countryLabel = 'ישראל',
  userTimeZone,
  userLocale,
  travelZoneLabelHe = 'תאילנד',
  travelZoneTimeZone = 'Asia/Bangkok',
  compactOnScroll = false,
  gpsBusy: propGpsBusy = false,
  traditionLevel = 'secular',
  prayerAlertsEnabled = true,
  onTogglePrayerAlerts,
  onOpenSiddur,
  onOpenZmanim,
  onSelectLocationPreset,
  onRequestBrowserGps,
  onPulseEventsLoaded,
  onOpenElaboration,
}: TopIsraelPulseBarProps) {
  const { calendarEvents } = useDataFeedContext();
  const {
    location,
    loadingLocation,
    weather,
    loadingWeather,
    clock,
    gpsBusy: ctxGpsBusy,
    selectLocationPreset,
    upgradeToBrowserGps,
    resetToAutoLocation,
    refreshWeather,
  } = useLocationContext();

  const [popoverMode, setPopoverMode] = useState<PopoverMode>('closed');
  const [autoIpBusy, setAutoIpBusy] = useState(false);
  const [pulse, setPulse] = useState<IsraelPulseData | null>(null);
  const [shabbatInfo, setShabbatInfo] = useState<ShabbatZmanimInfo | null>(null);
  const [calMonthOffset, setCalMonthOffset] = useState(0);
  const [dismissedPrayerId, setDismissedPrayerId] = useState<string | null>(null);
  const [tempDelta, setTempDelta] = useState<{ key: number; dir: 'up' | 'down' | null }>({
    key: 0,
    dir: null,
  });
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prevTempRef = useRef<number | null>(null);

  const effectiveCity = location.city || weather?.resolvedCity || city || location.country || '';
  const effectiveCountry = location.country || weather?.resolvedCountry || countryLabel || '';
  const effectiveDisplayLabel =
    location.displayLabel ||
    weather?.resolvedDisplayLabel ||
    location.city ||
    weather?.resolvedCity ||
    city ||
    effectiveCountry ||
    (loadingLocation ? 'מזהה מיקום...' : 'מיקום אוטומטי');
  const effectiveTz =
    weather?.timezone ||
    (location.source === 'gps' || location.source === 'ip' || location.source === 'manual'
      ? resolveUserTimeZone(location)
      : userTimeZone || getDeviceTimeZone());
  const effectiveLocale = location.locale || userLocale || 'he-IL';
  const effectiveGpsBusy = propGpsBusy || ctxGpsBusy;
  const isWeatherDaytime =
    typeof weather?.isDay === 'boolean' ? weather.isDay : clock.isDaytime;
  const isManualOverride = location.source === 'manual' || location.source === 'gps';

  // Close popovers on outside click / Escape
  useEffect(() => {
    if (popoverMode === 'closed') return;
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPopoverMode('closed');
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPopoverMode('closed');
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [popoverMode]);

  // Refresh live same-origin `/api/weather/current` whenever the weather popover opens
  useEffect(() => {
    if (popoverMode !== 'weather') return;
    void refreshWeather(true);
  }, [popoverMode, refreshWeather]);

  // Supplementary holidays/events from relative /api/israel-pulse endpoint
  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams();
    qs.set('city', effectiveCity);
    qs.set('lat', String(location.coords.lat));
    qs.set('lng', String(location.coords.lng));
    fetch(`/api/israel-pulse?${qs.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: IsraelPulseData | null) => {
        if (!active || !data) return;
        setPulse(data);
        if (Array.isArray(data.events) && onPulseEventsLoaded) {
          onPulseEventsLoaded(data.events);
        }
      })
      .catch(() => {
        // Optional holiday enrichment only
      });
    return () => {
      active = false;
    };
  }, [effectiveCity, location.coords.lat, location.coords.lng, onPulseEventsLoaded]);

  useEffect(() => {
    let active = true;
    void fetchShabbatAndZmanim(effectiveCity).then((info) => {
      if (active) setShabbatInfo(info);
    });
    return () => {
      active = false;
    };
  }, [effectiveCity]);

  const dualDateInfo = useMemo(
    () => getDualDateInfo(new Date(clock.nowMs)),
    // Recompute once per calendar day change
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clock.shortDate],
  );

  const mergedDateZmanimTooltip = useMemo(() => {
    const parts = [dualDateInfo.formattedStripHe];
    if (shabbatInfo) {
      parts.push(
        `${shabbatInfo.parashaHe} · נרות ${shabbatInfo.candleLighting} · צאת שבת ${shabbatInfo.havdalah} · שקיעה ${shabbatInfo.zmanim.sunset}`,
      );
    }
    parts.push('לחץ ללוח שנה עברי-לועזי וזמני היום');
    return parts.join(' | ');
  }, [dualDateInfo.formattedStripHe, shabbatInfo]);

  const tempRounded = typeof weather?.tempC === 'number' ? Math.round(weather.tempC) : null;

  useEffect(() => {
    if (tempRounded === null) return;
    if (prevTempRef.current !== null && prevTempRef.current !== tempRounded) {
      setTempDelta((prev) => ({
        key: prev.key + 1,
        dir: tempRounded > prevTempRef.current! ? 'up' : 'down',
      }));
    }
    prevTempRef.current = tempRounded;
  }, [tempRounded]);

  // Build interactive month calendar grid (Gregorian + Hebrew dates) in user's local timezone
  const calendarModel = useMemo(() => {
    const base = new Date(clock.nowMs);
    let todayY = base.getFullYear();
    let todayM = base.getMonth();
    let todayD = base.getDate();
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: effectiveTz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(base);
      const y = Number(parts.find((p) => p.type === 'year')?.value);
      const m = Number(parts.find((p) => p.type === 'month')?.value);
      const d = Number(parts.find((p) => p.type === 'day')?.value);
      if (Number.isFinite(y) && Number.isFinite(m) && Number.isFinite(d)) {
        todayY = y;
        todayM = m - 1;
        todayD = d;
      }
    } catch {
      // keep browser date fallback
    }
    const target = new Date(todayY, todayM + calMonthOffset, 1, 12, 0, 0);
    const year = target.getFullYear();
    const month = target.getMonth();
    const firstWeekday = target.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthTitle = new Intl.DateTimeFormat('he-IL', {
      month: 'long',
      year: 'numeric',
      timeZone: effectiveTz,
    }).format(target);
    const hebrewRange = formatHebrewMonthYear(target, effectiveTz);

    const cells: Array<{
      key: string;
      day: number | null;
      hebrewDay: string;
      isToday: boolean;
      isWeekend: boolean;
    }> = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push({ key: `e-${i}`, day: null, hebrewDay: '', isToday: false, isWeekend: false });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const cellDate = new Date(year, month, d, 12, 0, 0);
      const wd = cellDate.getDay();
      cells.push({
        key: `d-${year}-${month}-${d}`,
        day: d,
        hebrewDay: formatHebrewDayNumber(cellDate, effectiveTz),
        isToday: year === todayY && month === todayM && d === todayD,
        isWeekend: wd === 5 || wd === 6,
      });
    }
    return { monthTitle, hebrewRange, cells };
  }, [clock.nowMs, calMonthOffset, effectiveTz]);

  const handleSelectPreset = (preset: LocationPreset) => {
    selectLocationPreset(preset);
    onSelectLocationPreset?.(preset);
  };

  const handleGpsClick = () => {
    if (onRequestBrowserGps) {
      onRequestBrowserGps();
    }
    void upgradeToBrowserGps();
  };

  const openFullTab = (tab: 'calendar' | 'weather' | 'markets' | 'radar' | 'broker') => {
    setPopoverMode('closed');
    onOpenElaboration?.(tab);
  };

  const worldTime = useMemo(
    () => getWorldClockTime(travelZoneTimeZone, effectiveLocale),
    [travelZoneTimeZone, effectiveLocale, clock.time],
  );

  const holiday = pulse?.nextHoliday;
  const conditionText = weather?.conditionHe || (weather ? wmoCodeToHebrew(weather.weatherCode) : '');
  const showPrayerChip = traditionLevel !== 'secular' && prayerAlertsEnabled;
  const prayerAlert = useMemo(
    () => (showPrayerChip ? computeActivePrayerAlert(effectiveCity, new Date(clock.nowMs)) : null),
    [showPrayerChip, effectiveCity, clock.nowMs],
  );
  const isPrayerPulsing =
    Boolean(prayerAlert?.isWindowActive) && dismissedPrayerId !== prayerAlert?.prayerId;

  return (
    <div
      ref={containerRef}
      data-viewport-widget="single-date-weather-pill"
      className="relative hidden lg:flex items-center shrink-0"
    >
      <div
        className={`h-8 px-1.5 rounded-xl bg-[#f4f3ee]/80 dark:bg-[#10241e]/80 border inline-flex items-center gap-1 text-[11px] text-slate-700 dark:text-slate-200 whitespace-nowrap transition-shadow ${
          isPrayerPulsing
            ? 'prayer-alert-luminous-pulse border-rose-500/90 dark:border-rose-400/85 ring-1 ring-rose-500/35'
            : 'border-[#e2e5dc]/80 dark:border-[#1c352c]'
        }`}
      >
        {/* Live Clock -> toggles Mini Calendar + Hebrew Date + Shabbat/Zmanim */}
        <button
          type="button"
          onClick={() => setPopoverMode((m) => (m === 'calendar' ? 'closed' : 'calendar'))}
          title={mergedDateZmanimTooltip}
          className={`h-6 px-1.5 rounded-lg inline-flex items-center gap-1 font-mono font-semibold tabular-nums transition-colors ${
            popoverMode === 'calendar'
              ? 'bg-white dark:bg-[#19352b] text-[#0f5e43] dark:text-emerald-300 shadow-xs'
              : 'hover:bg-white dark:hover:bg-[#19352b] text-[#0f5e43] dark:text-emerald-400'
          }`}
        >
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>{clock.time}</span>
        </button>

        {/* Live Weather Pill -> toggles 3-day Forecast & City Switcher */}
        <button
          type="button"
          onClick={() => setPopoverMode((m) => (m === 'weather' ? 'closed' : 'weather'))}
          title={`מזג אוויר חי · ${effectiveDisplayLabel} · לחץ לתחזית 3 ימים`}
          className={`h-6 px-1.5 rounded-lg inline-flex items-center gap-0.5 font-mono font-semibold tabular-nums transition-colors ${
            popoverMode === 'weather'
              ? 'bg-white dark:bg-[#19352b] text-[#8c621b] dark:text-[#e2b35b] shadow-xs'
              : 'hover:bg-white dark:hover:bg-[#19352b] text-[#8c621b] dark:text-[#e2b35b]'
          }`}
        >
          {isWeatherDaytime ? (
            <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          ) : (
            <Moon className="w-3.5 h-3.5 text-indigo-400 dark:text-sky-300 shrink-0" />
          )}
          <span>{tempRounded !== null ? `${tempRounded}°` : '--°'}</span>
          {tempDelta.dir === 'up' && <ArrowUp className="w-2.5 h-2.5 text-amber-500" />}
          {tempDelta.dir === 'down' && <ArrowDown className="w-2.5 h-2.5 text-sky-500" />}
        </button>

        {/* Live Prayer Countdown & Alert Button (Traditional / Observant Modes Only) */}
        {prayerAlert && (
          <button
            type="button"
            onClick={() => {
              if (isPrayerPulsing) {
                setPopoverMode('closed');
                const mappedContext =
                  prayerAlert.prayerId === 'maariv'
                    ? 'arvit'
                    : prayerAlert.prayerId === 'shacharit' || prayerAlert.prayerId === 'mincha'
                      ? prayerAlert.prayerId
                      : undefined;
                if (prayerAlert.prayerId === 'shabbat_candles') {
                  onOpenZmanim?.();
                } else {
                  onOpenSiddur?.(mappedContext);
                }
              } else {
                setPopoverMode((m) => (m === 'prayer' ? 'closed' : 'prayer'));
              }
            }}
            title={
              isPrayerPulsing
                ? `זמן ${prayerAlert.labelHe} כעת — לחץ לקפיצה ישירה לתפילת ${prayerAlert.labelHe}`
                : `זמן ${prayerAlert.labelHe} (${prayerAlert.timeHHMM}) · לחץ לקטע סידור`
            }
            className={`h-6 px-1.5 rounded-lg inline-flex items-center gap-1 font-bold transition-colors ${
              isPrayerPulsing
                ? 'bg-rose-500/20 text-rose-700 dark:text-rose-200 hover:bg-rose-500/30'
                : popoverMode === 'prayer'
                  ? 'bg-white dark:bg-[#19352b] text-amber-800 dark:text-amber-300 shadow-xs'
                  : 'hover:bg-white dark:hover:bg-[#19352b] text-amber-800 dark:text-amber-300'
            }`}
          >
            <Bell className={`w-3 h-3 shrink-0 ${isPrayerPulsing ? 'text-rose-600 dark:text-rose-300' : ''}`} />
            <span>{prayerAlert.labelHe}</span>
            <span className="font-mono text-[10px] tabular-nums">{prayerAlert.countdownHe}</span>
          </button>
        )}

        {/* Date Pill -> toggles Interactive Hebrew + Gregorian Mini-Calendar & Shabbat Zmanim */}
        {!compactOnScroll && !prayerAlert && (
          <button
            type="button"
            onClick={() => setPopoverMode((m) => (m === 'calendar' ? 'closed' : 'calendar'))}
            title={mergedDateZmanimTooltip}
            className={`hidden xl:inline-flex h-6 px-1.5 rounded-lg items-center gap-1 transition-colors ${
              popoverMode === 'calendar'
                ? 'bg-white dark:bg-[#19352b] text-slate-900 dark:text-white shadow-xs'
                : 'hover:bg-white dark:hover:bg-[#19352b] text-slate-600 dark:text-slate-300'
            }`}
          >
            <Calendar className="w-3 h-3 shrink-0" />
            <span>{clock.dayLabel}</span>
            <span className="font-mono tabular-nums">{clock.shortDate}</span>
          </button>
        )}
      </div>

      {/* ── Compact Prayer Time & Siddur Snippet Popover ── */}
      {popoverMode === 'prayer' && prayerAlert && (
        <div
          dir="rtl"
          className="milk-glass-drawer absolute right-0 top-10 z-50 w-80 rounded-2xl border border-amber-300/60 dark:border-amber-400/25 p-3.5 space-y-2.5 text-xs shadow-2xl"
        >
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-amber-500/20">
            <div>
              <div className="font-extrabold text-slate-950 dark:text-white flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
                <span>
                  זמן {prayerAlert.labelHe} · {effectiveDisplayLabel}
                </span>
              </div>
              <div className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold mt-0.5">
                {prayerAlert.isWindowActive ? 'חלון התפילה פתוח כעת' : `מתחיל בשעה ${prayerAlert.timeHHMM}`} ({prayerAlert.countdownHe})
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-200 font-mono font-bold">
              {prayerAlert.timeHHMM}
            </span>
          </div>

          <div className="rounded-xl bg-white/75 dark:bg-[#0d221c]/80 border border-amber-500/20 p-2.5 space-y-1">
            <div className="text-[11px] font-extrabold text-[#0f5e43] dark:text-emerald-300">
              {prayerAlert.snippetTitleHe}
            </div>
            <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-100">
              {prayerAlert.snippetTextHe}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setPopoverMode('closed');
                const mappedContext =
                  prayerAlert.prayerId === 'maariv'
                    ? 'arvit'
                    : prayerAlert.prayerId === 'shacharit' || prayerAlert.prayerId === 'mincha'
                      ? prayerAlert.prayerId
                      : undefined;
                if (prayerAlert.prayerId === 'shabbat_candles') {
                  onOpenZmanim?.();
                } else {
                  onOpenSiddur?.(mappedContext);
                }
              }}
              className="h-8 px-3 rounded-xl bg-[#0f5e43] hover:bg-[#0b4a34] text-white text-[11px] font-extrabold inline-flex items-center gap-1"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>קפוץ לתפילת {prayerAlert.labelHe} בסידור</span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setDismissedPrayerId(prayerAlert.prayerId);
                  setPopoverMode('closed');
                }}
                className="h-8 px-2.5 rounded-xl bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200 text-[11px] font-bold hover:bg-slate-200 dark:hover:bg-[#19352b]"
              >
                השתק להיום
              </button>
              {onTogglePrayerAlerts && (
                <button
                  type="button"
                  onClick={() => {
                    onTogglePrayerAlerts();
                    setPopoverMode('closed');
                  }}
                  title="כבה התראות תפילה"
                  className="h-8 w-8 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 flex items-center justify-center"
                >
                  <BellOff className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Weather & 3-Day Forecast Popover ── */}
      {popoverMode === 'weather' && (
        <div
          dir="rtl"
          className="milk-glass-drawer absolute right-0 top-10 z-50 w-80 rounded-2xl border border-white/60 dark:border-emerald-200/15 p-3.5 space-y-3 text-xs shadow-2xl"
        >
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-emerald-950/10 dark:border-emerald-200/15">
            <div className="min-w-0">
              <div className="font-bold text-slate-950 dark:text-white inline-flex items-center gap-1 truncate">
                <MapPin className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-300 shrink-0" />
                <span className="truncate">
                  {effectiveDisplayLabel}
                  {effectiveCountry &&
                  effectiveCountry !== 'ישראל' &&
                  effectiveDisplayLabel !== effectiveCountry
                    ? ` · ${effectiveCountry}`
                    : ''}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                <span>
                  {location.source === 'manual' ? 'בחירה ידנית' : location.source === 'gps' ? 'מיקום GPS' : 'אוטומטי (IP)'}
                </span>
                {profileCity && profileCity !== effectiveDisplayLabel && (
                  <span className="px-1.5 py-0.2 rounded bg-emerald-500/10 text-[#0f5e43] dark:text-emerald-300 font-semibold">
                    עיר בפרופיל: {profileCity}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                {conditionText || 'טוען תחזית חיה...'}
              </div>
              <div className="flex items-center gap-2.5 mt-1 text-[10px] text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-0.5">
                  <Droplets className="w-3 h-3 text-sky-500" />
                  {typeof weather?.humidity === 'number' ? `${weather.humidity}%` : '--'}
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <Wind className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  {typeof weather?.windKmh === 'number' ? `${weather.windKmh} קמ״ש` : '--'}
                </span>
              </div>
            </div>
            <div className="text-left shrink-0">
              <div dir="ltr" className="font-mono text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white">
                {tempRounded !== null ? `${tempRounded}°` : '--'}
              </div>
              <button
                type="button"
                onClick={() => void refreshWeather(true)}
                className="text-[10px] text-[#0f5e43] dark:text-emerald-300 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
              >
                <RefreshCw className={`w-2.5 h-2.5 ${loadingWeather ? 'animate-spin' : ''}`} />
                רענן
              </button>
            </div>
          </div>

          {/* Animated Day/Night Sun Arc, Sunrise/Sunset & Moon Phase */}
          <WeatherCelestialWidget
            sunrise={weather?.sunrise}
            sunset={weather?.sunset}
            nowMs={clock.nowMs}
            timeZone={effectiveTz}
            isDay={isWeatherDaytime}
            moonPhase={weather?.moonPhase}
            compact
          />

          {/* 3-Day Forecast */}
          {Array.isArray(weather?.daily) && weather.daily.length > 0 && (
            <div className="grid grid-cols-3 gap-1.5">
              {weather.daily.slice(0, 3).map((day, idx) => (
                <div
                  key={day?.date || `wday-${idx}`}
                  className="rounded-xl bg-white/65 dark:bg-[#0d221c]/70 border border-emerald-950/10 dark:border-emerald-200/15 p-2 text-center space-y-1"
                >
                  <div className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                    {day?.dayLabelHe ?? '--'}
                  </div>
                  <div className="text-[10px] text-slate-600 dark:text-slate-300 truncate">
                    {day?.conditionHe ?? '--'}
                  </div>
                  <div dir="ltr" className="font-mono text-[11px] font-bold tabular-nums text-slate-900 dark:text-white">
                    {day?.tempMax ?? '--'}°{' '}
                    <span className="font-normal text-slate-500 dark:text-slate-400">{day?.tempMin ?? '--'}°</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Global City Search + Auto (IP) Reset + GPS */}
          <div className="pt-2 border-t border-emerald-950/10 dark:border-emerald-200/15 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span className="font-bold text-slate-600 dark:text-slate-300">החלפת עיר</span>
              <button
                type="button"
                disabled={autoIpBusy}
                onClick={() => {
                  setAutoIpBusy(true);
                  void resetToAutoLocation().finally(() => setAutoIpBusy(false));
                }}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                  isManualOverride
                    ? 'bg-emerald-500/15 text-[#0f5e43] dark:text-emerald-300 hover:bg-emerald-500/25'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <RotateCcw className={`w-2.5 h-2.5 ${autoIpBusy ? 'animate-spin' : ''}`} />
                <span>{autoIpBusy ? 'מאתר...' : 'אוטומטי (IP)'}</span>
              </button>
            </div>
            <GlobalLocationPicker
              inline
              value={effectiveCity}
              gpsBusy={effectiveGpsBusy}
              onRequestGps={handleGpsClick}
              onChange={(cityName, preset) => {
                if (preset) {
                  handleSelectPreset(preset);
                } else {
                  const next = selectLocationPreset(cityName);
                  onSelectLocationPreset?.({
                    id: `custom-${next.city}`,
                    city: next.city,
                    region: next.region,
                    country: next.country,
                    countryCode: next.countryCode,
                    timeZone: next.timeZone,
                    locale: next.locale,
                    lat: next.coords.lat,
                    lng: next.coords.lng,
                  });
                }
              }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1">
              <Globe className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
              {travelZoneLabelHe}: <span className="font-mono font-semibold">{worldTime}</span>
            </span>
            {onOpenElaboration && (
              <button
                type="button"
                onClick={() => openFullTab('weather')}
                className="font-bold text-[#0f5e43] dark:text-emerald-300 hover:underline"
              >
                תחזית 7 ימים ←
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Interactive Hebrew + Gregorian Mini-Calendar Popover ── */}
      {popoverMode === 'calendar' && (
        <div
          dir="rtl"
          className="milk-glass-drawer absolute right-0 top-10 z-50 w-80 rounded-2xl border border-white/60 dark:border-emerald-200/15 p-3.5 space-y-2.5 text-xs shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-emerald-950/10 dark:border-emerald-200/15">
            <div className="min-w-0">
              <div className="font-bold text-slate-950 dark:text-white truncate">
                {dualDateInfo.formattedStripHe}
              </div>
              <div className="text-[11px] text-[#0f5e43] dark:text-emerald-300 font-medium">
                {effectiveDisplayLabel} · {clock.hebrewDateStr || dualDateInfo.hebrewDateHe}
              </div>
            </div>
            <div className="font-mono text-sm font-extrabold tabular-nums px-2 py-1 rounded-lg bg-[#0f5e43]/12 dark:bg-emerald-500/20 text-[#0f5e43] dark:text-emerald-300 shrink-0">
              {clock.timeWithSeconds}
            </div>
          </div>

          {/* Merged Shabbat & Daily Zmanim Summary (replaces removed duplicate top strip) */}
          {shabbatInfo && (
            <div className="rounded-xl bg-amber-50/75 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-700/35 px-2.5 py-2 space-y-1 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-amber-900 dark:text-amber-200">
                  {shabbatInfo.parashaHe}
                </span>
                <span className="text-[10px] font-mono text-amber-700 dark:text-amber-300">
                  שקיעה {shabbatInfo.zmanim.sunset}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[10.5px] text-slate-700 dark:text-slate-200">
                <span>נרות: <strong className="font-mono">{shabbatInfo.candleLighting}</strong></span>
                <span>צאת שבת: <strong className="font-mono">{shabbatInfo.havdalah}</strong></span>
                {onOpenZmanim && (
                  <button
                    type="button"
                    onClick={() => {
                      setPopoverMode('closed');
                      onOpenZmanim();
                    }}
                    className="font-bold text-[#0f5e43] dark:text-emerald-300 hover:underline"
                  >
                    זמני היום ←
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCalMonthOffset((o) => o - 1)}
              aria-label="חודש קודם"
              className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="text-center">
              <div className="font-bold text-slate-900 dark:text-white">{calendarModel.monthTitle}</div>
              <div className="text-[10px] text-slate-600 dark:text-slate-300">{calendarModel.hebrewRange}</div>
            </div>
            <button
              type="button"
              onClick={() => setCalMonthOffset((o) => o + 1)}
              aria-label="חודש הבא"
              className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-500 dark:text-slate-400">
            {WEEKDAYS_HE.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {calendarModel.cells.map((cell) =>
              cell.day === null ? (
                <div key={cell.key} />
              ) : (
                <div
                  key={cell.key}
                  className={`rounded-lg py-1 leading-tight ${
                    cell.isToday
                      ? 'bg-[#0f5e43] text-white font-bold shadow-xs'
                      : cell.isWeekend
                        ? 'bg-emerald-500/10 text-slate-800 dark:text-slate-200'
                        : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div className="text-[11px] font-mono tabular-nums">{cell.day}</div>
                  <div className={`text-[8px] ${cell.isToday ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'}`}>
                    {cell.hebrewDay}
                  </div>
                </div>
              ),
            )}
          </div>

          {(holiday || calendarEvents.length > 0 || (pulse?.events && pulse.events.length > 0)) && (
            <div className="pt-2 border-t border-emerald-950/10 dark:border-emerald-200/15 space-y-1">
              {holiday && (
                <div className="flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-100">
                    <Sparkles className="w-3.5 h-3.5 text-[#c79236]" />
                    {cleanDisplayText(holiday.titleHe)}
                  </span>
                  {typeof holiday.daysUntil === 'number' && holiday.daysUntil >= 0 && (
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      {holiday.daysUntil === 0 ? 'היום' : `בעוד ${holiday.daysUntil} י׳`}
                    </span>
                  )}
                </div>
              )}
              {calendarEvents.slice(0, 3).map((ev) => (
                <div key={ev.id} className="text-[11px] text-slate-700 dark:text-slate-200 truncate">
                  • {cleanDisplayText(ev.title)} ({cleanDisplayText(ev.city)} · {ev.event_date})
                </div>
              ))}
              {calendarEvents.length === 0 &&
                pulse?.events?.slice(0, 2).map((ev, i) => (
                  <div key={ev.id || i} className="text-[11px] text-slate-700 dark:text-slate-300 truncate">
                    • {cleanDisplayText(ev.titleHe)} {ev.cityHe ? `(${cleanDisplayText(ev.cityHe)})` : ''}
                  </div>
                ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => setCalMonthOffset(0)}
              className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:underline"
            >
              היום
            </button>
            {onOpenElaboration && (
              <button
                type="button"
                onClick={() => openFullTab('calendar')}
                className="text-[11px] font-bold text-[#0f5e43] dark:text-emerald-300 hover:underline"
              >
                פתח לוח שנה מלא ←
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface ContextRssAutoFlipBarProps {
  activeSubsite: SubsiteId;
  hotEvents?: IsraelPulseData['events'];
  compactOnScroll?: boolean;
  inlineBottom?: boolean;
  onStartTopicFromHeadline: (headline: string, url: string) => void;
  onOpenNewsHub: () => void;
  onOpenInfoPopup?: (kind: 'news' | 'stocks' | 'forex', triggerEl: HTMLElement | null) => void;
  compact?: boolean;
}

type TickerTab = 'news' | 'markets' | 'forex' | 'culture';

const TICKER_TABS: ReadonlyArray<{ id: TickerTab; labelHe: string }> = [
  { id: 'news', labelHe: 'חדשות' },
  { id: 'markets', labelHe: 'מניות וקריפטו' },
  { id: 'forex', labelHe: 'מט״ח' },
  { id: 'culture', labelHe: 'תרבות' },
];

/**
 * Bottom Multi-Tab Live Ticker:
 * - Tabs: חדשות / מניות וקריפטו / מט״ח (בסיס ₪ ILS) / תרבות
 * - Pause on hover
 * - Green/Red % change badges for consolidated Stocks & Crypto
 * - Compact ILS-based Forex strip (USD/ILS, EUR/ILS, AED/ILS + optional GBP/CHF)
 * - Clicking any headline opens the in-app ArticleReaderModal
 */
export function ContextRssAutoFlipBar({
  compactOnScroll = false,
  inlineBottom = false,
  onStartTopicFromHeadline,
  onOpenNewsHub,
  onOpenInfoPopup,
  compact = false,
}: ContextRssAutoFlipBarProps) {
  const {
    newsArticles,
    cultureArticles,
    cryptoQuotes,
    stockQuotes,
    forexSnapshot,
    openArticleReader,
    refreshAll,
  } = useDataFeedContext();

  const [tab, setTab] = useState<TickerTab>('news');
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [headlinesPopoverOpen, setHeadlinesPopoverOpen] = useState(false);

  const activeArticles: RssArticle[] = tab === 'culture' ? cultureArticles : newsArticles;
  const combinedMarkets = useMemo(() => {
    const pureStocks = stockQuotes.filter((q) => !q.symbol.toUpperCase().includes('/ILS'));
    return [...pureStocks, ...cryptoQuotes];
  }, [stockQuotes, cryptoQuotes]);
  const forexRates = forexSnapshot.rates;
  const isMarketsTab = tab === 'markets';
  const isForexTab = tab === 'forex';
  const isQuoteTab = isMarketsTab || isForexTab;
  const listLength = isMarketsTab
    ? combinedMarkets.length
    : isForexTab
      ? forexRates.length
      : activeArticles.length;
  const topHeadlines = activeArticles.slice(0, 8);

  useEffect(() => {
    setIndex(0);
  }, [tab]);

  useEffect(() => {
    if (paused || headlinesPopoverOpen || listLength <= 1) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % listLength);
    }, isQuoteTab ? 4500 : 6500);
    return () => window.clearInterval(id);
  }, [paused, headlinesPopoverOpen, listLength, isQuoteTab]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAll(true);
    } finally {
      window.setTimeout(() => setRefreshing(false), 300);
    }
  }, [refreshAll]);

  const currentArticle = !isQuoteTab && activeArticles.length > 0 ? activeArticles[index % activeArticles.length] : null;
  const currentSourceName = currentArticle ? cleanDisplayText(currentArticle.sourceName) : '';
  const currentHeadlineText = currentArticle ? cleanDisplayText(currentArticle.title) : '';

  return (
    <>
      <div
        dir="rtl"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className={`group/ticker relative flex items-center gap-2.5 min-w-0 overflow-hidden ${
          inlineBottom
            ? 'flex-1 h-11 px-1'
            : compact
              ? 'px-3 py-1.5 rounded-[4px] bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800/80'
              : 'px-3 sm:px-6 lg:px-8 h-10 border-b border-[#e2e5dc]/80 dark:border-[#1c352c]/80 bg-[#f8f7f2]/95 dark:bg-[#0a1915]/95'
        }`}
      >
        {/* Slim Retro Category Switcher */}
        <div className="hidden sm:flex items-center gap-0.5 shrink-0 bg-black/[0.03] dark:bg-white/[0.04] rounded-[4px] p-0.5 border border-black/[0.08] dark:border-white/10">
          {TICKER_TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-ticker-tab={t.id}
                onClick={() => setTab(t.id)}
                style={active ? { color: 'var(--theme-accent-text)' } : undefined}
                className={`h-7 px-2 rounded-[3px] text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#132922] border border-black/10 dark:border-white/12'
                    : 'border border-transparent text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {t.labelHe}
              </button>
            );
          })}
        </div>

        {/* Main Content Slot — gets 100% of remaining horizontal space at rest */}
        <div className="relative flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
          {isMarketsTab ? (
            <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto no-scrollbar px-1">
              {combinedMarkets.map((q) => {
                const up = q.changePct24h >= 0;
                return (
                  <button
                    key={q.id}
                    type="button"
                    data-dock-popover-trigger="stocks"
                    onClick={(e) => {
                      if (onOpenInfoPopup) {
                        onOpenInfoPopup('stocks', e.currentTarget);
                      } else {
                        onOpenNewsHub();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[3px] bg-white/90 dark:bg-[#10241e]/90 border border-black/10 dark:border-white/12 text-[11.5px] whitespace-nowrap shrink-0 hover:border-[var(--theme-accent)] transition-colors cursor-pointer"
                  >
                    <span className="font-bold text-slate-950 dark:text-white">{q.symbol}</span>
                    <span dir="ltr" className="font-mono tabular-nums text-slate-800 dark:text-slate-100">
                      {formatMarketPrice(q)}
                    </span>
                    <span
                      dir="ltr"
                      className={`inline-flex items-center gap-0.5 font-mono font-semibold tabular-nums text-[10.5px] ${
                        up
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {up ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                      {up ? '+' : ''}
                      {q.changePct24h.toFixed(2)}%
                    </span>
                  </button>
                );
              })}
              {combinedMarkets.length === 0 && (
                <span className="text-xs text-slate-600 dark:text-slate-300">טוען נתוני שוק...</span>
              )}
            </div>
          ) : isForexTab ? (
            <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto no-scrollbar px-1">
              <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 pe-1 border-e border-black/10 dark:border-white/10">
                בסיס ₪
              </span>
              {forexRates.length > 0 ? (
                forexRates.map((fx) => (
                  <button
                    key={fx.id}
                    type="button"
                    data-dock-popover-trigger="forex"
                    onClick={(e) => {
                      if (onOpenInfoPopup) {
                        onOpenInfoPopup('forex', e.currentTarget);
                      } else {
                        onOpenNewsHub();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[3px] bg-white/90 dark:bg-[#10241e]/90 border border-black/10 dark:border-white/12 text-[11.5px] whitespace-nowrap shrink-0 hover:border-[var(--theme-accent)] transition-colors cursor-pointer"
                  >
                    <span dir="ltr" className="font-mono font-bold text-slate-950 dark:text-white">
                      {fx.pair}
                    </span>
                    <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                      {fx.symbol}
                    </span>
                    <span dir="ltr" className="font-mono font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                      {formatIlsRate(fx.ilsPerUnit)}
                    </span>
                  </button>
                ))
              ) : (
                <button
                  type="button"
                  data-dock-popover-trigger="forex"
                  onClick={(e) => onOpenInfoPopup?.('forex', e.currentTarget)}
                  className="text-xs text-slate-600 dark:text-slate-300 hover:underline cursor-pointer truncate"
                >
                  שערי מט״ח מול השקל מתעדכנים — לחץ לפתיחת הלוח
                </button>
              )}
            </div>
          ) : currentArticle ? (
            <>
              <button
                type="button"
                data-dock-popover-trigger="news"
                onClick={(e) => {
                  if (onOpenInfoPopup) {
                    onOpenInfoPopup('news', e.currentTarget);
                  } else {
                    setHeadlinesPopoverOpen((v) => !v);
                  }
                }}
                aria-expanded={headlinesPopoverOpen}
                title="הצג רשימת הכותרות האחרונות"
                className="inline-flex items-center gap-1.5 px-3 py-1 h-8.5 rounded-xl text-xs lg:text-[13px] font-bold border whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--theme-accent-soft)',
                  color: 'var(--theme-accent-text)',
                  borderColor: 'color-mix(in srgb, var(--theme-accent) 26%, transparent)',
                }}
              >
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span>{currentSourceName}</span>
              </button>
              <button
                type="button"
                data-dock-popover-trigger="news"
                onClick={(e) => {
                  if (onOpenInfoPopup) {
                    onOpenInfoPopup('news', e.currentTarget);
                  } else {
                    setHeadlinesPopoverOpen((v) => !v);
                  }
                }}
                aria-expanded={headlinesPopoverOpen}
                className="flex-1 min-w-0 text-right py-1 px-1.5 cursor-pointer group/hl"
                title={`${currentHeadlineText} — לחץ לרשימת הכותרות האחרונות`}
              >
                <span
                  key={`${tab}-${currentArticle.id || index}`}
                  dir="auto"
                  className="block w-full truncate text-[13.5px] lg:text-[14.5px] font-semibold leading-snug text-slate-900 dark:text-[#eef5ee] group-hover/hl:text-[var(--theme-accent-text)] transition-colors"
                >
                  {currentHeadlineText}
                </span>
              </button>
            </>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400 px-1">
              טוען מבזקים חיים...
            </span>
          )}

          {/* Hover-only floating controls pill — occupies zero horizontal space at rest */}
          <div className="absolute left-0 inset-y-0 flex items-center gap-0.5 pl-0.5 pr-4 opacity-0 pointer-events-none group-hover/ticker:opacity-100 group-hover/ticker:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto transition-opacity duration-150 bg-gradient-to-r from-[#fbfaf6] via-[#fbfaf6]/95 to-transparent dark:from-[#071310] dark:via-[#071310]/95 dark:to-transparent">
            {currentArticle && !compactOnScroll && (
              <button
                type="button"
                onClick={() => onStartTopicFromHeadline(currentHeadlineText, currentArticle.link || '')}
                className="hidden lg:inline-flex items-center gap-1 h-6.5 px-2 rounded-md text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-[#0b4f38] dark:hover:text-emerald-300 hover:bg-emerald-500/12 whitespace-nowrap transition-colors"
                title="פתח דיון בקהילה על מבזק זה"
              >
                <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
                <span>דיון</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => listLength > 0 && setIndex((prev) => (prev - 1 + listLength) % listLength)}
              aria-label="כותרת קודמת"
              title="כותרת קודמת"
              className="w-6.5 h-6.5 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-emerald-500/12 transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => listLength > 0 && setIndex((prev) => (prev + 1) % listLength)}
              aria-label="כותרת הבאה"
              title="כותרת הבאה"
              className="w-6.5 h-6.5 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-emerald-500/12 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void handleRefresh()}
              aria-label="רענן מבזקים ושווקים"
              title="רענן מבזקים"
              className="w-6.5 h-6.5 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-emerald-500/12 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Viewport-Safe Latest Headlines Preview List */}
      {headlinesPopoverOpen && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[70] bg-slate-950/35 flex items-end sm:items-end justify-center sm:justify-start sm:p-4 sm:pb-14"
          onClick={() => setHeadlinesPopoverOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="רשימת הכותרות האחרונות"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:w-[460px] max-h-[82dvh] sm:max-h-[76dvh] rounded-t-3xl sm:rounded-2xl bg-[#f4f8f2]/[0.98] dark:bg-[#081c15]/[0.98] border border-[#c3dac0] dark:border-emerald-700/45 shadow-[0_22px_54px_rgba(2,12,9,0.58)] flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[#dde6da] dark:border-emerald-900/60 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Flame className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
                <h3 className="text-sm font-extrabold text-slate-950 dark:text-[#eef5ee] truncate">
                  {tab === 'culture' ? 'כותרות תרבות אחרונות' : 'הכותרות האחרונות'}
                </h3>
                <span className="text-[10.5px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-[#0b4f38] dark:text-emerald-300 tabular-nums">
                  {topHeadlines.length}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleRefresh()}
                  aria-label="רענן כותרות"
                  title="רענן כותרות"
                  className="w-8 h-8 rounded-xl text-slate-600 dark:text-emerald-200 hover:bg-emerald-500/12 flex items-center justify-center transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setHeadlinesPopoverOpen(false)}
                  aria-label="סגור חלון כותרות"
                  className="min-w-[36px] min-h-[36px] sm:min-w-[32px] sm:min-h-[32px] rounded-xl bg-black/[0.05] dark:bg-emerald-900/40 text-slate-700 dark:text-emerald-100 flex items-center justify-center shrink-0"
                >
                  <span aria-hidden="true" className="text-base leading-none">×</span>
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-[#e3ebe0] dark:divide-emerald-900/50">
              {topHeadlines.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-600 dark:text-slate-300">
                  אין כותרות זמינות כרגע — נסה לרענן בעוד רגע.
                </div>
              ) : (
                topHeadlines.map((art, i) => (
                  <div
                    key={art.id || `${art.title}-${i}`}
                    className="px-4 py-2.5 hover:bg-emerald-500/10 dark:hover:bg-emerald-400/10 flex items-start gap-2.5 transition-colors group/row"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setHeadlinesPopoverOpen(false);
                        openArticleReader(art);
                      }}
                      className="flex items-start gap-2.5 min-w-0 flex-1 text-right cursor-pointer"
                    >
                      <span className="w-6 h-6 rounded-lg bg-emerald-500/12 dark:bg-emerald-500/18 text-[#0b4f38] dark:text-emerald-300 text-[11px] font-mono font-bold tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p dir="auto" className="text-[13px] font-semibold text-slate-950 dark:text-[#f2f7f2] leading-snug">
                          {cleanDisplayText(art.title)}
                        </p>
                        {art.summary && (
                          <p dir="auto" className="text-[11px] text-slate-600 dark:text-slate-300/85 line-clamp-1">
                            {cleanDisplayText(art.summary)}
                          </p>
                        )}
                        <p className="text-[10.5px] font-bold text-[#0f5e43] dark:text-emerald-400/90">
                          {cleanDisplayText(art.sourceName)}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setHeadlinesPopoverOpen(false);
                        onStartTopicFromHeadline(cleanDisplayText(art.title), art.link || '');
                      }}
                      title="פתח דיון בקהילה על כתבה זו"
                      aria-label="פתח דיון בקהילה"
                      className="w-7 h-7 rounded-lg opacity-70 group-hover/row:opacity-100 hover:bg-emerald-500/20 text-[#0f5e43] dark:text-emerald-300 flex items-center justify-center shrink-0 mt-0.5 transition-all"
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
            <div className="p-3 border-t border-[#dde6da] dark:border-emerald-900/60 bg-[#ebf2e8]/80 dark:bg-[#061510] flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setHeadlinesPopoverOpen(false);
                  onOpenNewsHub();
                }}
                className="flex-1 min-h-[40px] sm:min-h-[36px] rounded-xl theme-accent-btn text-xs font-bold"
              >
                לכל המבזקים והשווקים
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

