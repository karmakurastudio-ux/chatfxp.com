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
  Navigation,
  RefreshCw,
  Sparkles,
  Sun,
  TrendingDown,
  TrendingUp,
  Wind,
} from 'lucide-react';
import { useDataFeedContext } from '../contexts/DataFeedContext';
import { useLocationContext } from '../contexts/LocationContext';
import { LOCATION_PRESETS, type LocationPreset } from '../services/locationService';
import { formatMarketPrice } from '../services/marketsService';
import { fetchShabbatAndZmanim, getDualDateInfo } from '../services/portalUtilitiesService';
import { computeActivePrayerAlert } from '../services/traditionModeService';
import { wmoCodeToHebrew } from '../services/weatherService';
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
    weather,
    clock,
    gpsBusy: ctxGpsBusy,
    selectLocationPreset,
    upgradeToBrowserGps,
    refreshWeather,
  } = useLocationContext();

  const [popoverMode, setPopoverMode] = useState<PopoverMode>('closed');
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

  const effectiveCity = location.city || city || 'תל אביב-יפו';
  const effectiveCountry = location.country || countryLabel || 'ישראל';
  const effectiveTz = location.timeZone || userTimeZone || 'Asia/Jerusalem';
  const effectiveLocale = location.locale || userLocale || 'he-IL';
  const effectiveGpsBusy = propGpsBusy || ctxGpsBusy;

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

  // Supplementary holidays/events from /api/israel-pulse only when legacy Express server is used
  useEffect(() => {
    const apiBase = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '').trim();
    if (apiBase) return;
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

  const tempRounded = weather ? Math.round(weather.tempC) : null;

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

  // Build interactive month calendar grid (Gregorian + Hebrew dates)
  const calendarModel = useMemo(() => {
    const base = new Date(clock.nowMs);
    const target = new Date(base.getFullYear(), base.getMonth() + calMonthOffset, 1, 12, 0, 0);
    const year = target.getFullYear();
    const month = target.getMonth();
    const firstWeekday = target.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthTitle = new Intl.DateTimeFormat('he-IL', { month: 'long', year: 'numeric' }).format(target);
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
    const todayY = base.getFullYear();
    const todayM = base.getMonth();
    const todayD = base.getDate();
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
          title={`מזג אוויר חי ב${effectiveCity} · לחץ לתחזית 3 ימים`}
          key={`w-${tempDelta.key}`}
          className={`h-6 px-1.5 rounded-lg inline-flex items-center gap-0.5 font-mono font-semibold tabular-nums transition-colors ${
            popoverMode === 'weather'
              ? 'bg-white dark:bg-[#19352b] text-[#8c621b] dark:text-[#e2b35b] shadow-xs'
              : 'hover:bg-white dark:hover:bg-[#19352b] text-[#8c621b] dark:text-[#e2b35b]'
          }`}
        >
          {clock.isDaytime ? (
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
                  זמן {prayerAlert.labelHe} · {effectiveCity}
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
                  {effectiveCity}
                  {effectiveCountry && effectiveCountry !== 'ישראל' ? ` · ${effectiveCountry}` : ''}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                <span>
                  {location.source === 'manual' ? 'מיקום נבחר ידנית' : location.source === 'gps' ? 'מיקום GPS מזוהה' : 'מיקום נוכחי מזוהה'}
                </span>
                {profileCity && profileCity !== effectiveCity && (
                  <span className="px-1.5 py-0.2 rounded bg-emerald-500/10 text-[#0f5e43] dark:text-emerald-300 font-semibold">
                    עיר בפרופיל: {profileCity}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                {conditionText || 'טוען תחזית חיה...'}
              </div>
              <div className="flex items-center gap-2.5 mt-1 text-[10px] text-slate-600 dark:text-slate-300">
                {typeof weather?.humidity === 'number' && (
                  <span className="inline-flex items-center gap-0.5">
                    <Droplets className="w-3 h-3 text-sky-500" />
                    {weather.humidity}%
                  </span>
                )}
                {typeof weather?.windKmh === 'number' && (
                  <span className="inline-flex items-center gap-0.5">
                    <Wind className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    {weather.windKmh} קמ״ש
                  </span>
                )}
              </div>
            </div>
            <div className="text-left shrink-0">
              <div className="font-mono text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white">
                {tempRounded !== null ? `${tempRounded}°` : '--'}
              </div>
              <button
                type="button"
                onClick={() => void refreshWeather(true)}
                className="text-[10px] text-[#0f5e43] dark:text-emerald-300 hover:underline inline-flex items-center gap-0.5"
              >
                <RefreshCw className="w-2.5 h-2.5" />
                רענן
              </button>
            </div>
          </div>

          {/* 3-Day Open-Meteo Forecast */}
          {weather?.daily && weather.daily.length > 0 && (
            <div className="grid grid-cols-3 gap-1.5">
              {weather.daily.slice(0, 3).map((day) => (
                <div
                  key={day.date}
                  className="rounded-xl bg-white/65 dark:bg-[#0d221c]/70 border border-emerald-950/10 dark:border-emerald-200/15 p-2 text-center space-y-1"
                >
                  <div className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                    {day.dayLabelHe}
                  </div>
                  <div className="text-[10px] text-slate-600 dark:text-slate-300 truncate">
                    {day.conditionHe}
                  </div>
                  <div className="font-mono text-[11px] font-bold tabular-nums text-slate-900 dark:text-white">
                    {day.tempMax}°{' '}
                    <span className="font-normal text-slate-500 dark:text-slate-400">{day.tempMin}°</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* City Switcher + GPS */}
          <div className="flex items-center gap-1.5 pt-2 border-t border-emerald-950/10 dark:border-emerald-200/15">
            <select
              aria-label="בחר עיר או מדינה"
              value={LOCATION_PRESETS.find((p) => p.city === effectiveCity)?.id || LOCATION_PRESETS[0].id}
              onChange={(e) => {
                const found = LOCATION_PRESETS.find((p) => p.id === e.target.value);
                if (found) handleSelectPreset(found);
              }}
              className="flex-1 min-w-0 h-8 px-2 rounded-lg bg-white/85 dark:bg-[#0d221c]/85 border border-emerald-950/12 dark:border-emerald-200/18 text-[11px] font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43]"
            >
              {LOCATION_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.city} ({preset.country})
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={effectiveGpsBusy}
              onClick={handleGpsClick}
              title="זהה מיקום מדויק עם GPS"
              className="h-8 px-2.5 rounded-lg bg-[#0f5e43]/12 hover:bg-[#0f5e43]/20 dark:bg-emerald-500/20 text-[#0f5e43] dark:text-emerald-300 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 disabled:opacity-50"
            >
              <Navigation className="w-3 h-3" />
              <span>{effectiveGpsBusy ? '...' : 'GPS'}</span>
            </button>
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
                {effectiveCity} · {clock.hebrewDateStr || dualDateInfo.hebrewDateHe}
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
                    {holiday.titleHe}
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
                  • {ev.title} ({ev.city} · {ev.event_date})
                </div>
              ))}
              {calendarEvents.length === 0 &&
                pulse?.events?.slice(0, 2).map((ev, i) => (
                  <div key={ev.id || i} className="text-[11px] text-slate-700 dark:text-slate-300 truncate">
                    • {ev.titleHe} {ev.cityHe ? `(${ev.cityHe})` : ''}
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
  compact?: boolean;
}

type TickerTab = 'news' | 'stocks' | 'crypto' | 'culture';

const TICKER_TABS: ReadonlyArray<{ id: TickerTab; labelHe: string }> = [
  { id: 'news', labelHe: 'חדשות' },
  { id: 'stocks', labelHe: 'מניות' },
  { id: 'crypto', labelHe: 'קריפטו' },
  { id: 'culture', labelHe: 'תרבות' },
];

/**
 * Bottom Multi-Tab Live Ticker:
 * - Tabs: חדשות / מניות / קריפטו / תרבות
 * - Pause on hover
 * - Green/Red % change badges for Crypto & Stocks (CoinGecko + markets refreshed every 60s)
 * - Clicking any headline opens the in-app frosted-glass ArticleReaderModal
 */
export function ContextRssAutoFlipBar({
  compactOnScroll = false,
  inlineBottom = false,
  onStartTopicFromHeadline,
  onOpenNewsHub,
  compact = false,
}: ContextRssAutoFlipBarProps) {
  const {
    newsArticles,
    cultureArticles,
    cryptoQuotes,
    stockQuotes,
    openArticleReader,
    refreshAll,
  } = useDataFeedContext();

  const [tab, setTab] = useState<TickerTab>('news');
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const activeArticles: RssArticle[] = tab === 'culture' ? cultureArticles : newsArticles;
  const activeMarkets = tab === 'crypto' ? cryptoQuotes : stockQuotes;
  const isMarketTab = tab === 'stocks' || tab === 'crypto';
  const listLength = isMarketTab ? activeMarkets.length : activeArticles.length;

  useEffect(() => {
    setIndex(0);
  }, [tab]);

  useEffect(() => {
    if (paused || listLength <= 1) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % listLength);
    }, isMarketTab ? 4500 : 6200);
    return () => window.clearInterval(id);
  }, [paused, listLength, isMarketTab]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAll(true);
    } finally {
      window.setTimeout(() => setRefreshing(false), 300);
    }
  }, [refreshAll]);

  const currentArticle = !isMarketTab && activeArticles.length > 0 ? activeArticles[index % activeArticles.length] : null;
  const currentQuote = isMarketTab && activeMarkets.length > 0 ? activeMarkets[index % activeMarkets.length] : null;

  return (
    <div
      dir="rtl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`flex items-center justify-between gap-2 min-w-0 overflow-hidden ${
        inlineBottom
          ? 'flex-1 h-8 px-1.5'
          : compact
            ? 'px-3 py-1.5 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800/80'
            : 'px-3 sm:px-6 lg:px-8 h-9 border-b border-[#e2e5dc]/80 dark:border-[#1c352c]/80 bg-[#f8f7f2]/95 dark:bg-[#0a1915]/95'
      }`}
    >
      {/* Compact Category Switcher */}
      <div className="hidden sm:flex items-center gap-0.5 shrink-0 bg-black/[0.04] dark:bg-white/[0.06] rounded-lg p-0.5">
        {TICKER_TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`h-6 px-2 rounded-md text-[10px] font-bold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-white dark:bg-[#143027] text-[#0f5e43] dark:text-emerald-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.labelHe}
            </button>
          );
        })}
      </div>

      {/* Main Content Slot */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {isMarketTab ? (
          <div className="flex items-center gap-2.5 min-w-0 overflow-x-auto no-scrollbar">
            {activeMarkets.map((q) => {
              const up = q.changePct24h >= 0;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={onOpenNewsHub}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white/75 dark:bg-[#10241e]/80 border border-black/5 dark:border-white/10 text-[11px] whitespace-nowrap shrink-0 hover:border-[#0f5e43] transition-colors"
                >
                  <span className="font-bold text-slate-900 dark:text-white">{q.symbol}</span>
                  <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                    {formatMarketPrice(q)}
                  </span>
                  <span
                    className={`inline-flex items-center gap-0.5 font-mono font-bold tabular-nums text-[10px] px-1 rounded ${
                      up
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {up ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                    {up ? '+' : ''}
                    {q.changePct24h.toFixed(2)}%
                  </span>
                </button>
              );
            })}
            {!currentQuote && (
              <span className="text-xs text-slate-500">טוען נתוני שוק...</span>
            )}
          </div>
        ) : currentArticle ? (
          <>
            <span className="w-2 h-2 rounded-full shrink-0 bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]" />
            <button
              type="button"
              onClick={onOpenNewsHub}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold text-[#0f5e43] dark:text-emerald-300 bg-emerald-500/10 whitespace-nowrap shrink-0"
            >
              <Flame className="w-3 h-3 shrink-0" />
              <span>{currentArticle.sourceName}</span>
            </button>
            <button
              type="button"
              onClick={() => openArticleReader(currentArticle)}
              className="text-xs font-medium text-slate-900 dark:text-slate-100 hover:underline truncate text-right min-w-0 flex-1"
              title={currentArticle.title}
            >
              {currentArticle.title}
            </button>
          </>
        ) : null}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-0.5 shrink-0">
        {currentArticle && !compactOnScroll && (
          <button
            type="button"
            onClick={() => onStartTopicFromHeadline(currentArticle.title, currentArticle.link || '')}
            className="hidden lg:inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-[#0f5e43] dark:hover:text-emerald-400 hover:bg-[#eff3ee] dark:hover:bg-[#132922] whitespace-nowrap transition-colors"
            title="פתח דיון בקהילה על מבזק זה"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden 2xl:inline">דיון</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => listLength > 0 && setIndex((prev) => (prev - 1 + listLength) % listLength)}
          aria-label="קודם"
          className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-[#eff3ee] dark:hover:bg-[#132922] transition-colors"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => listLength > 0 && setIndex((prev) => (prev + 1) % listLength)}
          aria-label="הבא"
          className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-[#eff3ee] dark:hover:bg-[#132922] transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => void handleRefresh()}
          aria-label="רענן מבזקים ושווקים"
          className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-[#eff3ee] dark:hover:bg-[#132922] transition-colors"
        >
          <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>
    </div>
  );
}
