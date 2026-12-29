import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CloudSun,
  Droplets,
  Flame,
  MapPin,
  MessageSquarePlus,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  TrendingDown,
  TrendingUp,
  Wind,
  X,
} from 'lucide-react';
import { AnchoredBottomPopover } from './AnchoredBottomPopover';
import { GlobalLocationPicker } from './GlobalLocationPicker';
import { WeatherCelestialWidget } from './WeatherCelestialWidget';
import { useDataFeedContext } from '../contexts/DataFeedContext';
import { useLocationContext } from '../contexts/LocationContext';
import {
  formatDatePartsDDMMYY,
  formatLocalClock,
  formatTimeZoneLabel,
  getDeviceTimeZone,
  getLocalDateParts,
  resolveUserTimeZone,
  type LocalDateParts,
} from '../features/locale';
import {
  getHolidayLabel,
  getHolidaysForGregorianDate,
  type CalendarHoliday,
} from '../features/popups';
import { formatIlsRate, formatMarketPrice } from '../services/marketsService';
import { fetchShabbatAndZmanim } from '../services/portalUtilitiesService';
import { wmoCodeToHebrew } from '../services/weatherService';
import { cleanDisplayText } from '../utils/cleanDisplayText';
import type { LocationPreset } from '../services/locationService';
import type { ShabbatZmanimInfo } from '../types/portalSuite';

export type BottomInfoPopupKind = 'stocks' | 'forex' | 'news' | 'weather' | 'calendar';

interface BottomBarInfoPopupsProps {
  activeKind: BottomInfoPopupKind | null;
  anchorEl: HTMLElement | null;
  onClose: () => void;
  onStartTopicFromHeadline: (headline: string, url: string) => void;
  onSelectLocationPreset?: (preset: LocationPreset) => void;
  onRequestBrowserGps?: () => void;
}

const WEEKDAYS_HE = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'] as const;

type CalendarDayKey = LocalDateParts;

function formatSelectedDateLabel(
  key: CalendarDayKey,
  bcp47: string,
  timeZone: string,
): string {
  try {
    const d = new Date(Date.UTC(key.year, key.month, key.day, 12, 0, 0));
    return new Intl.DateTimeFormat(bcp47, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      timeZone,
    }).format(d);
  } catch {
    return `${key.year}-${String(key.month + 1).padStart(2, '0')}-${String(key.day).padStart(2, '0')}`;
  }
}

function PopupHeader({
  icon,
  title,
  badge,
  onRefresh,
  refreshing,
  onClose,
}: {
  icon: React.ReactNode;
  title: string;
  badge?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  onClose: () => void;
}) {
  return (
    <div className="px-4 py-2.5 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <span
          className="w-7 h-7 rounded-xl inline-flex items-center justify-center shrink-0"
          style={{
            backgroundColor: 'var(--theme-accent-soft)',
            color: 'var(--theme-accent-text)',
          }}
        >
          {icon}
        </span>
        <h3 className="text-xs sm:text-[13px] font-extrabold text-slate-900 dark:text-white truncate">
          {title}
        </h3>
        {badge && (
          <span
            className="text-[10.5px] font-bold px-1.5 py-0.5 rounded-md tabular-nums shrink-0"
            style={{
              backgroundColor: 'var(--theme-accent-soft)',
              color: 'var(--theme-accent-text)',
            }}
          >
            {badge}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            aria-label="רענן נתונים"
            title="רענן נתונים"
            className="w-7 h-7 rounded-lg text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="סגור"
          className="w-7 h-7 rounded-lg text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

const POPUP_SHELL_CLASS =
  'rounded-[20px] bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 shadow-[0_18px_48px_rgba(15,23,42,0.16)] dark:shadow-[0_20px_54px_rgba(0,0,0,0.52)] overflow-hidden';

const IOS_CALENDAR_SHELL_CLASS =
  'rounded-[20px] bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 shadow-[0_18px_48px_rgba(15,23,42,0.16)] dark:shadow-[0_20px_54px_rgba(0,0,0,0.52)] overflow-hidden';

export function BottomBarInfoPopups({
  activeKind,
  anchorEl,
  onClose,
  onStartTopicFromHeadline,
  onSelectLocationPreset,
  onRequestBrowserGps,
}: BottomBarInfoPopupsProps) {
  const {
    newsArticles,
    cultureArticles,
    stockQuotes,
    cryptoQuotes,
    forexSnapshot,
    openArticleReader,
    refreshAll,
  } = useDataFeedContext();

  const {
    location,
    loadingLocation,
    weather,
    loadingWeather,
    clock,
    gpsBusy,
    selectLocationPreset,
    upgradeToBrowserGps,
    resetToAutoLocation,
    refreshWeather,
  } = useLocationContext();

  const [marketTab, setMarketTab] = useState<'stocks' | 'crypto'>('stocks');
  const [newsTab, setNewsTab] = useState<'news' | 'culture'>('news');
  const [refreshing, setRefreshing] = useState(false);
  const [autoIpBusy, setAutoIpBusy] = useState(false);
  const [calMonthOffset, setCalMonthOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState<CalendarDayKey | null>(null);
  const [shabbatInfo, setShabbatInfo] = useState<ShabbatZmanimInfo | null>(null);

  const effectiveCity = location.city || weather?.resolvedCity || location.country || '';
  const effectiveCountry = location.country || weather?.resolvedCountry || '';
  const effectiveDisplayLabel =
    location.displayLabel ||
    weather?.resolvedDisplayLabel ||
    location.city ||
    weather?.resolvedCity ||
    effectiveCountry ||
    (loadingLocation ? 'מזהה מיקום...' : 'מיקום אוטומטי');
  const weatherTimeZone = weather?.timezone || location.timeZone || undefined;
  const isWeatherDaytime =
    typeof weather?.isDay === 'boolean' ? weather.isDay : clock.isDaytime;
  const isManualOverride = location.source === 'manual' || location.source === 'gps';

  // Always use the browser's live device timezone (`Intl.DateTimeFormat().resolvedOptions().timeZone`)
  const deviceTimeZone = useMemo(() => getDeviceTimeZone(), []);

  // Shabbat times follow explicit manual/GPS location if chosen, otherwise live device timezone
  const shabbatTarget = useMemo(() => {
    const hasExplicitLocation =
      location.source === 'manual' ||
      location.source === 'gps' ||
      (location.source === 'ip' && location.timeZone === deviceTimeZone);
    if (hasExplicitLocation) {
      const tz = resolveUserTimeZone(location);
      return {
        city: effectiveCity,
        lat: location.coords.lat,
        lng: location.coords.lng,
        timeZone: tz,
      };
    }
    // Map common global Israeli hub timezones or derive longitude from device UTC offset
    const tzCoordMap: Record<string, { city: string; lat: number; lng: number }> = {
      'Asia/Jerusalem': { city: 'תל אביב', lat: 32.0853, lng: 34.7818 },
      'America/Los_Angeles': { city: 'לוס אנג׳לס', lat: 34.0522, lng: -118.2437 },
      'America/New_York': { city: 'ניו יורק', lat: 40.7128, lng: -74.006 },
      'America/Chicago': { city: 'שיקגו', lat: 41.8781, lng: -87.6298 },
      'America/Denver': { city: 'דנוור', lat: 39.7392, lng: -104.9903 },
      'Europe/London': { city: 'לונדון', lat: 51.5072, lng: -0.1276 },
      'Europe/Berlin': { city: 'ברלין', lat: 52.52, lng: 13.405 },
      'Europe/Paris': { city: 'פריז', lat: 48.8566, lng: 2.3522 },
      'Asia/Bangkok': { city: 'בנגקוק', lat: 13.7563, lng: 100.5018 },
      'Asia/Tokyo': { city: 'טוקיו', lat: 35.6762, lng: 139.6503 },
      'Australia/Sydney': { city: 'סידני', lat: -33.8688, lng: 151.2093 },
    };
    const known = tzCoordMap[deviceTimeZone];
    if (known) {
      return { ...known, timeZone: deviceTimeZone };
    }
    const offsetHours = -new Date().getTimezoneOffset() / 60;
    const estLng = Math.max(-180, Math.min(180, offsetHours * 15));
    const fallbackCityName = deviceTimeZone.split('/').pop()?.replace(/_/g, ' ') || effectiveCity;
    return {
      city: fallbackCityName,
      lat: 32,
      lng: estLng,
      timeZone: deviceTimeZone,
    };
  }, [location, deviceTimeZone, effectiveCity]);

  const shabbatCity = shabbatTarget.city;

  useEffect(() => {
    if (activeKind !== 'calendar') return;
    let active = true;
    void fetchShabbatAndZmanim(shabbatTarget.city, {
      lat: shabbatTarget.lat,
      lng: shabbatTarget.lng,
      timeZone: shabbatTarget.timeZone,
    }).then((info) => {
      if (active) setShabbatInfo(info);
    });
    return () => {
      active = false;
    };
  }, [activeKind, shabbatTarget]);

  useEffect(() => {
    if (activeKind !== 'weather') return;
    void refreshWeather(true);
  }, [activeKind, refreshWeather]);

  const handleRefreshAll = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAll(true);
    } finally {
      window.setTimeout(() => setRefreshing(false), 300);
    }
  }, [refreshAll]);

  const handleRefreshWeather = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshWeather(true);
    } finally {
      window.setTimeout(() => setRefreshing(false), 300);
    }
  }, [refreshWeather]);

  const handleResetAutoIp = useCallback(async () => {
    setAutoIpBusy(true);
    try {
      await resetToAutoLocation();
    } finally {
      setAutoIpBusy(false);
    }
  }, [resetToAutoLocation]);

  const handleSelectPreset = (preset: LocationPreset) => {
    selectLocationPreset(preset);
    onSelectLocationPreset?.(preset);
  };

  const handleGpsClick = () => {
    onRequestBrowserGps?.();
    void upgradeToBrowserGps();
  };

  const nowMinute = Math.floor(clock.nowMs / 60_000);

  const todayKey = useMemo(
    () => getLocalDateParts(nowMinute * 60_000, deviceTimeZone),
    [nowMinute, deviceTimeZone],
  );

  const todayDateDDMMYY = useMemo(() => formatDatePartsDDMMYY(todayKey), [todayKey]);

  const localClockText = useMemo(
    () =>
      formatLocalClock(clock.nowMs, deviceTimeZone, {
        bcp47: 'he-IL',
        hour12: false,
      }),
    [clock.nowMs, deviceTimeZone],
  );

  const timeZoneLabel = useMemo(
    () => formatTimeZoneLabel(nowMinute * 60_000, deviceTimeZone),
    [nowMinute, deviceTimeZone],
  );

  const effectiveSelectedDay = selectedDay ?? todayKey;

  const calendarModel = useMemo(() => {
    const target = new Date(Date.UTC(todayKey.year, todayKey.month + calMonthOffset, 1, 12, 0, 0));
    const year = target.getUTCFullYear();
    const month = target.getUTCMonth();
    const firstWeekday = target.getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0, 12, 0, 0)).getUTCDate();
    let monthTitle = '';
    try {
      monthTitle = new Intl.DateTimeFormat('he-IL', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(target);
    } catch {
      monthTitle = `${month + 1}/${year}`;
    }

    const cells: Array<{
      key: string;
      year: number;
      month: number;
      day: number | null;
      isToday: boolean;
      isWeekend: boolean;
      holidays: CalendarHoliday[];
    }> = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push({
        key: `e-${i}`,
        year,
        month,
        day: null,
        isToday: false,
        isWeekend: false,
        holidays: [],
      });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const wd = new Date(Date.UTC(year, month, d, 12, 0, 0)).getUTCDay();
      cells.push({
        key: `d-${year}-${month}-${d}`,
        year,
        month,
        day: d,
        isToday: year === todayKey.year && month === todayKey.month && d === todayKey.day,
        isWeekend: wd === 5 || wd === 6,
        holidays: getHolidaysForGregorianDate(year, month, d, true),
      });
    }
    const monthHolidays: Array<{
      year: number;
      month: number;
      day: number;
      holiday: CalendarHoliday;
    }> = [];
    for (const cell of cells) {
      if (cell.day === null || cell.holidays.length === 0) continue;
      for (const holiday of cell.holidays) {
        monthHolidays.push({
          year: cell.year,
          month: cell.month,
          day: cell.day,
          holiday,
        });
      }
    }
    return { monthTitle, cells, monthHolidays };
  }, [todayKey, calMonthOffset]);

  const selectedDayHolidays = useMemo(
    () =>
      getHolidaysForGregorianDate(
        effectiveSelectedDay.year,
        effectiveSelectedDay.month,
        effectiveSelectedDay.day,
        true,
      ),
    [effectiveSelectedDay],
  );

  const selectedDateLabel = useMemo(
    () => formatSelectedDateLabel(effectiveSelectedDay, 'he-IL', 'UTC'),
    [effectiveSelectedDay],
  );

  const weekdayHeaders = WEEKDAYS_HE;
  const isViewingTodayMonth = calMonthOffset === 0;
  const isTodaySelected =
    effectiveSelectedDay.year === todayKey.year &&
    effectiveSelectedDay.month === todayKey.month &&
    effectiveSelectedDay.day === todayKey.day;

  const pureStockQuotes = useMemo(
    () => stockQuotes.filter((q) => !q.symbol.toUpperCase().includes('/ILS')),
    [stockQuotes],
  );
  const activeQuotes = marketTab === 'crypto' ? cryptoQuotes : pureStockQuotes;
  const primaryForexRates = useMemo(
    () => forexSnapshot.rates.filter((r) => r.tier === 'primary'),
    [forexSnapshot.rates],
  );
  const secondaryForexRates = useMemo(
    () => forexSnapshot.rates.filter((r) => r.tier === 'secondary'),
    [forexSnapshot.rates],
  );
  const forexSourceBadge =
    forexSnapshot.source === 'api_live' || forexSnapshot.source === 'public_live'
      ? 'חי'
      : forexSnapshot.source === 'cache'
        ? 'שמור'
        : undefined;
  const activeHeadlines = (newsTab === 'culture' ? cultureArticles : newsArticles).slice(0, 8);
  const tempRounded = typeof weather?.tempC === 'number' ? Math.round(weather.tempC) : null;
  const conditionText =
    weather?.conditionHe || (weather ? wmoCodeToHebrew(weather.weatherCode) : 'מתעדכן...');

  return (
    <>
      {/* 1. Consolidated Stocks & Crypto Watchlist Popup */}
      <AnchoredBottomPopover
        open={activeKind === 'stocks'}
        onClose={onClose}
        anchorEl={anchorEl}
        preferredWidth={340}
        ariaLabel="מניות וקריפטו"
        className="rounded-[6px] bg-white dark:bg-[#141716] border border-neutral-200/85 dark:border-white/12 shadow-[0_16px_40px_rgba(15,23,42,0.18)] overflow-hidden"
      >
        <PopupHeader
          icon={<TrendingUp className="w-4 h-4" />}
          title="מניות וקריפטו"
          badge={String(activeQuotes.length || '') || undefined}
          onRefresh={() => void handleRefreshAll()}
          refreshing={refreshing}
          onClose={onClose}
        />
        <div className="p-3 space-y-2 overflow-y-auto max-h-[360px]">
          {/* Slim Retro Tabs */}
          <div className="grid grid-cols-2 gap-1 p-0.5 rounded-[4px] bg-slate-100/90 dark:bg-white/[0.05] border border-slate-200/70 dark:border-white/10">
            {(
              [
                { id: 'stocks', label: 'מניות ומדדים' },
                { id: 'crypto', label: 'קריפטו' },
              ] as const
            ).map((t) => {
              const active = marketTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMarketTab(t.id)}
                  className={`h-7 rounded-[3px] text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#1b2924] text-slate-950 dark:text-white border border-slate-200/80 dark:border-white/12'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {activeQuotes.length === 0 ? (
            <div className="py-5 text-center text-xs text-slate-500 dark:text-slate-400">
              טוען ציטוטים חיים...
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-white/[0.08]">
              {activeQuotes.slice(0, 8).map((q) => {
                const up = q.changePct24h >= 0;
                return (
                  <div
                    key={q.id}
                    className="py-1.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <span className="font-mono font-bold text-slate-900 dark:text-white shrink-0">
                        {cleanDisplayText(q.symbol)}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {cleanDisplayText(q.nameHe)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span dir="ltr" className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                        {formatMarketPrice(q)}
                      </span>
                      <span
                        dir="ltr"
                        className={`inline-flex items-center gap-0.5 font-mono font-semibold tabular-nums text-[11px] min-w-[54px] justify-end ${
                          up
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {up ? '+' : ''}
                        {q.changePct24h.toFixed(2)}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </AnchoredBottomPopover>

      {/* 1b. Compact Retro Typographic Forex Popup — Base Currency: ILS (₪ שקל ישראלי) */}
      <AnchoredBottomPopover
        open={activeKind === 'forex'}
        onClose={onClose}
        anchorEl={anchorEl}
        preferredWidth={344}
        ariaLabel="מט״ח · בסיס שקל ישראלי"
        className="rounded-[6px] bg-white dark:bg-[#141716] border border-neutral-200/85 dark:border-white/12 shadow-[0_16px_40px_rgba(15,23,42,0.18)] overflow-hidden"
      >
        <PopupHeader
          icon={<span className="font-mono font-black text-sm leading-none">₪</span>}
          title="מט״ח · בסיס שקל ישראלי"
          badge={forexSourceBadge}
          onRefresh={() => void handleRefreshAll()}
          refreshing={refreshing}
          onClose={onClose}
        />
        <div dir="rtl" className="px-3.5 py-2.5 space-y-2 overflow-y-auto max-h-[360px]">
          {/* Compact Base Currency Strip */}
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/75 dark:border-white/10 text-[11px] text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              מטבע בסיס: שקל ישראלי (<span dir="ltr" className="font-mono">₪ ILS</span>)
            </span>
            {forexSnapshot.dateLabel && (
              <span dir="ltr" className="font-mono tabular-nums text-[10px] text-slate-400 dark:text-slate-500">
                {forexSnapshot.dateLabel}
              </span>
            )}
          </div>

          {primaryForexRates.length === 0 ? (
            <div className="py-5 text-center space-y-1.5">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                שערי המט״ח מול השקל אינם זמינים כרגע
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                השרת מתעדכן ברקע — לחץ על כפתור הרענון בעוד רגע לקבלת שערים חיים עבור USD, EUR ו-AED.
              </p>
            </div>
          ) : (
            <>
              {/* Primary Pairs: USD/ILS · EUR/ILS · AED/ILS */}
              <div className="divide-y divide-slate-200/70 dark:divide-white/[0.08]">
                {primaryForexRates.map((fx) => (
                  <div
                    key={fx.id}
                    data-forex-pair={fx.pair}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <span
                        dir="ltr"
                        className="font-mono font-bold text-slate-950 dark:text-white shrink-0"
                      >
                        {fx.pair}
                      </span>
                      <span className="text-slate-400 dark:text-slate-500 text-[11px] shrink-0">
                        ({fx.symbol})
                      </span>
                      <span className="text-[11.5px] text-slate-600 dark:text-slate-300 truncate">
                        {fx.nameHe}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2 shrink-0">
                      <span
                        dir="ltr"
                        className="font-mono tabular-nums text-[10px] text-slate-400 dark:text-slate-500 hidden sm:inline"
                      >
                        1₪ = {fx.unitsPerIls.toFixed(3)} {fx.code}
                      </span>
                      <span
                        dir="ltr"
                        className="font-mono tabular-nums font-extrabold text-[13px] text-emerald-800 dark:text-emerald-300 min-w-[54px] text-left"
                      >
                        {formatIlsRate(fx.ilsPerUnit)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Optional Compact Secondary Row: GBP/ILS & CHF/ILS */}
              {secondaryForexRates.length > 0 && (
                <div className="pt-2 border-t border-slate-200/75 dark:border-white/10 flex items-center justify-between gap-3 text-[11px] text-slate-600 dark:text-slate-300">
                  {secondaryForexRates.map((fx) => (
                    <div
                      key={fx.id}
                      data-forex-pair={fx.pair}
                      className="flex items-baseline gap-1.5 min-w-0"
                    >
                      <span dir="ltr" className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                        {fx.pair}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 truncate">
                        {fx.nameHe}
                      </span>
                      <span dir="ltr" className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                        {formatIlsRate(fx.ilsPerUnit)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Subtle cache/reference footer note */}
              <div className="pt-1.5 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500">
                <span>
                  {forexSnapshot.source === 'cache'
                    ? 'שערים שמורים מהעדכון האחרון · מתעדכן אוטומטית'
                    : 'שערים יציגים למטבע בסיס ₪ (ILS) — למידע כללי בלבד'}
                </span>
              </div>
            </>
          )}
        </div>
      </AnchoredBottomPopover>

      {/* 2. Short Scannable Headlines Popup */}
      <AnchoredBottomPopover
        open={activeKind === 'news'}
        onClose={onClose}
        anchorEl={anchorEl}
        preferredWidth={380}
        ariaLabel="חדשות ומבזקים"
        className={POPUP_SHELL_CLASS}
      >
        <PopupHeader
          icon={<Flame className="w-4 h-4" />}
          title="חדשות ומבזקים"
          badge={String(activeHeadlines.length || '') || undefined}
          onRefresh={() => void handleRefreshAll()}
          refreshing={refreshing}
          onClose={onClose}
        />
        <div className="px-3 pt-2.5 shrink-0">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.06]">
            {(
              [
                { id: 'news', label: 'כותרות היום' },
                { id: 'culture', label: 'תרבות ובידור' },
              ] as const
            ).map((t) => {
              const active = newsTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setNewsTab(t.id)}
                  className={`h-7.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#132922] text-slate-950 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="overflow-y-auto max-h-[380px] divide-y divide-slate-100 dark:divide-white/[0.07] mt-1.5">
          {activeHeadlines.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              אין כותרות זמינות כרגע — נסה לרענן בעוד רגע.
            </div>
          ) : (
            activeHeadlines.map((art, i) => (
              <div
                key={art.id || `${art.title}-${i}`}
                className="px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-white/[0.04] flex items-start gap-2.5 transition-colors group/row"
              >
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openArticleReader(art);
                  }}
                  className="flex items-start gap-2.5 min-w-0 flex-1 text-right cursor-pointer"
                >
                  <span
                    className="w-5.5 h-5.5 rounded-lg text-[10.5px] font-mono font-bold tabular-nums inline-flex items-center justify-center shrink-0 mt-0.5"
                    style={{
                      backgroundColor: 'var(--theme-accent-soft)',
                      color: 'var(--theme-accent-text)',
                    }}
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-[12.5px] font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
                      {cleanDisplayText(art.title)}
                    </p>
                    <p className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                      {cleanDisplayText(art.sourceName)}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartTopicFromHeadline(cleanDisplayText(art.title), art.link || '');
                  }}
                  title="פתח דיון בקהילה"
                  aria-label="פתח דיון בקהילה"
                  className="w-7 h-7 rounded-lg text-slate-400 hover:text-[var(--theme-accent-text)] hover:bg-slate-100 dark:hover:bg-white/10 inline-flex items-center justify-center shrink-0 mt-0.5 transition-colors cursor-pointer"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </AnchoredBottomPopover>

      {/* 3. Clean Mini Weather Forecast Popup */}
      <AnchoredBottomPopover
        open={activeKind === 'weather'}
        onClose={onClose}
        anchorEl={anchorEl}
        preferredWidth={336}
        ariaLabel="תחזית מזג אוויר"
        className={POPUP_SHELL_CLASS}
      >
        <PopupHeader
          icon={<CloudSun className="w-4 h-4" />}
          title="תחזית מזג אוויר"
          badge={
            location.source === 'manual'
              ? 'ידני'
              : location.source === 'gps'
                ? 'GPS'
                : 'אוטומטי (IP)'
          }
          onRefresh={() => void handleRefreshWeather()}
          refreshing={refreshing || loadingWeather || autoIpBusy}
          onClose={onClose}
        />
        <div dir="rtl" className="p-3.5 space-y-2.5 overflow-y-auto max-h-[460px]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-900 dark:text-white max-w-full">
                <MapPin className="w-3.5 h-3.5 text-[var(--theme-accent)] shrink-0" />
                <span className="truncate">
                  {effectiveDisplayLabel}
                  {effectiveCountry &&
                  effectiveCountry !== effectiveDisplayLabel &&
                  effectiveCountry !== 'ישראל'
                    ? ` · ${effectiveCountry}`
                    : ''}
                </span>
              </div>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                {cleanDisplayText(conditionText)}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {isWeatherDaytime ? (
                <Sun className="w-7 h-7 text-amber-500 transition-transform duration-500" />
              ) : (
                <Moon className="w-7 h-7 text-sky-400 transition-transform duration-500" />
              )}
              <span
                dir="ltr"
                className="font-display text-3xl font-extrabold tabular-nums text-slate-950 dark:text-white"
              >
                {tempRounded !== null ? `${tempRounded}°` : '--'}
              </span>
            </div>
          </div>

          {/* Humidity & Wind (always visible, never unmounts on refresh) */}
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-xl bg-slate-50 dark:bg-white/[0.05] px-2.5 py-2 flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
              <Droplets className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span>לחות:</span>
              <strong className="font-mono tabular-nums mr-auto">
                {weather?.humidity != null ? `${Math.round(weather.humidity)}%` : '--'}
              </strong>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-white/[0.05] px-2.5 py-2 flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
              <Wind className="w-3.5 h-3.5 text-teal-500 shrink-0" />
              <span>רוח:</span>
              <strong className="font-mono tabular-nums mr-auto">
                {weather?.windKmh != null ? `${Math.round(weather.windKmh)} קמ״ש` : '--'}
              </strong>
            </div>
          </div>

          {/* Animated Day/Night Sun Arc, Compact Sunrise/Sunset & Moon Phase Readout */}
          <WeatherCelestialWidget
            sunrise={weather?.sunrise}
            sunset={weather?.sunset}
            nowMs={clock.nowMs}
            timeZone={weatherTimeZone}
            isDay={isWeatherDaytime}
            moonPhase={weather?.moonPhase}
          />

          {Array.isArray(weather?.daily) && weather.daily.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-white/[0.08]">
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                תחזית לימים הקרובים
              </div>
              <div className="space-y-1">
                {weather.daily.slice(0, 3).map((d, idx) => (
                  <div
                    key={d.date || idx}
                    className="flex items-center justify-between gap-2 text-xs py-1 px-2 rounded-lg bg-slate-50/70 dark:bg-white/[0.03]"
                  >
                    <span className="font-bold text-slate-800 dark:text-slate-100 w-16 shrink-0">
                      {idx === 0 ? 'היום' : idx === 1 ? 'מחר' : d.dayLabelHe || d.date.slice(5)}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex-1">
                      {d.conditionHe || wmoCodeToHebrew(d.weatherCode)}
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono tabular-nums font-bold text-slate-900 dark:text-white shrink-0"
                    >
                      {Math.round(d.tempMax)}° / {Math.round(d.tempMin)}°
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Manual City Selector / Override + Explicit "Auto (IP)" Reset */}
          <div className="pt-2 border-t border-slate-100 dark:border-white/[0.08] space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-slate-600 dark:text-slate-300">בחירת עיר</span>
              <button
                type="button"
                disabled={autoIpBusy}
                onClick={() => void handleResetAutoIp()}
                title="אפס חזרה לזיהוי מיקום אוטומטי לפי IP"
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                  isManualOverride
                    ? 'bg-emerald-500/12 dark:bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <RotateCcw className={`w-3 h-3 ${autoIpBusy ? 'animate-spin' : ''}`} />
                <span>{autoIpBusy ? 'מאתר...' : 'אוטומטי (IP)'}</span>
              </button>
            </div>
            <GlobalLocationPicker
              value={effectiveCity}
              gpsBusy={gpsBusy}
              onChange={(cityName, preset) => {
                if (preset) {
                  handleSelectPreset(preset);
                } else if (cityName.trim()) {
                  selectLocationPreset(cityName);
                }
              }}
              onRequestGps={handleGpsClick}
              compact
            />
          </div>
        </div>
      </AnchoredBottomPopover>

      {/* 4. Native iOS-Style Calendar Popup (Hebrew-only UI, real device timezone) */}
      <AnchoredBottomPopover
        open={activeKind === 'calendar'}
        onClose={onClose}
        anchorEl={anchorEl}
        preferredWidth={336}
        ariaLabel="לוח שנה"
        className={IOS_CALENDAR_SHELL_CLASS}
      >
        <div dir="rtl" className="flex flex-col text-start select-none">
          {/* iOS Top Bar */}
          <div className="px-4 pt-3.5 pb-2 flex items-center justify-between gap-2">
            <h3 className="text-[17px] leading-tight font-bold tracking-[-0.02em] text-neutral-900 dark:text-white truncate">
              {calendarModel.monthTitle}
            </h3>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCalMonthOffset(0);
                  setSelectedDay(todayKey);
                }}
                aria-label="מעבר להיום"
                className={`h-6.5 px-2.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isViewingTodayMonth && isTodaySelected
                    ? 'bg-neutral-100 dark:bg-white/10 text-neutral-500 dark:text-neutral-400'
                    : 'bg-[#ff3b30]/10 dark:bg-[#ff453a]/18 text-[#ff3b30] dark:text-[#ff453a] hover:bg-[#ff3b30]/18 dark:hover:bg-[#ff453a]/28'
                }`}
              >
                היום
              </button>
              <button
                type="button"
                onClick={() => setCalMonthOffset((o) => o - 1)}
                aria-label="חודש קודם"
                className="w-7 h-7 rounded-full hover:bg-neutral-100 dark:hover:bg-white/10 inline-flex items-center justify-center text-[#ff3b30] dark:text-[#ff453a] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 stroke-[2.25]" />
              </button>
              <button
                type="button"
                onClick={() => setCalMonthOffset((o) => o + 1)}
                aria-label="חודש הבא"
                className="w-7 h-7 rounded-full hover:bg-neutral-100 dark:hover:bg-white/10 inline-flex items-center justify-center text-[#ff3b30] dark:text-[#ff453a] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 stroke-[2.25]" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="סגור"
                className="w-6.5 h-6.5 ms-0.5 rounded-full hover:bg-neutral-100 dark:hover:bg-white/10 inline-flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Slim Live Local Date + Clock + Timezone Strip */}
          <div className="px-4 pb-2.5 flex items-center justify-between gap-2 border-b border-neutral-200/70 dark:border-white/10 text-[11.5px]">
            <span className="font-mono tabular-nums font-semibold text-neutral-600 dark:text-neutral-300 shrink-0">
              {todayDateDDMMYY}
            </span>
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                title={deviceTimeZone}
                className="text-[10.5px] font-medium text-neutral-400 dark:text-neutral-500 truncate"
              >
                {timeZoneLabel}
              </span>
              <span className="font-mono tabular-nums font-bold text-neutral-900 dark:text-white shrink-0">
                {localClockText}
              </span>
            </div>
          </div>

          {/* Weekday Headers + Gregorian Grid */}
          <div className="px-3 pt-2.5 pb-3">
            <div className="grid grid-cols-7 text-center mb-1">
              {weekdayHeaders.map((wd) => (
                <div
                  key={wd}
                  className="text-[10px] font-medium uppercase tracking-[0.04em] text-neutral-400 dark:text-neutral-500 py-1"
                >
                  {wd}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-y-0.5 text-center">
              {calendarModel.cells.map((cell) => {
                if (cell.day === null) {
                  return <div key={cell.key} className="h-10" />;
                }

                const isSelected =
                  effectiveSelectedDay.year === cell.year &&
                  effectiveSelectedDay.month === cell.month &&
                  effectiveSelectedDay.day === cell.day;
                const dotItems = cell.holidays.slice(0, 2);

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() =>
                      setSelectedDay({
                        year: cell.year,
                        month: cell.month,
                        day: cell.day as number,
                      })
                    }
                    aria-pressed={isSelected}
                    aria-label={
                      cell.holidays.length > 0
                        ? `${cell.day} — ${cell.holidays
                            .map((h) => getHolidayLabel(h, true))
                            .join(', ')}`
                        : String(cell.day)
                    }
                    className="h-10 flex flex-col items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b30]/50 cursor-pointer group"
                  >
                    <span
                      className={`w-7.5 h-7.5 rounded-full inline-flex items-center justify-center text-[13.5px] tabular-nums transition-colors ${
                        cell.isToday
                          ? 'bg-[#ff3b30] dark:bg-[#ff453a] text-white font-semibold'
                          : isSelected
                            ? 'bg-[#ff3b30]/12 dark:bg-[#ff453a]/18 text-[#ff3b30] dark:text-[#ff453a] ring-1 ring-[#ff3b30]/45 dark:ring-[#ff453a]/50 font-semibold'
                            : cell.isWeekend
                              ? 'text-neutral-500 dark:text-neutral-400 group-hover:bg-neutral-100 dark:group-hover:bg-white/10 font-normal'
                              : 'text-neutral-900 dark:text-neutral-100 group-hover:bg-neutral-100 dark:group-hover:bg-white/10 font-normal'
                      }`}
                    >
                      {cell.day}
                    </span>
                    <span className="h-1.5 flex items-center justify-center gap-0.5 mt-0.5">
                      {dotItems.map((h) => (
                        <span
                          key={h.id}
                          style={{ backgroundColor: h.dotColor }}
                          className="w-1 h-1 rounded-full shrink-0"
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Tiny 1-line Holiday Color Legend */}
            <div className="mt-2 pt-1.5 border-t border-neutral-200/60 dark:border-white/10 flex items-center justify-center gap-3 text-[10.5px] font-medium text-neutral-500 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#007aff] shrink-0" aria-hidden="true" />
                <span>חג יהודי</span>
              </span>
              <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-600">·</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff9500] shrink-0" aria-hidden="true" />
                <span>חג בינלאומי</span>
              </span>
            </div>
          </div>

          {/* Selected-Day Row + Monthly Holiday Planner ("חגי החודש") + Expanded Shabbat Strip */}
          <div className="px-4 py-2.5 border-t border-neutral-200/70 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.03] space-y-2.5 overflow-y-auto">
            {/* Selected Day Details */}
            <div className="space-y-1">
              <div className="text-[12px] font-semibold text-neutral-900 dark:text-white truncate">
                {selectedDateLabel}
              </div>

              {selectedDayHolidays.length > 0 ? (
                <div className="flex flex-col gap-1">
                  {selectedDayHolidays.map((holiday) => (
                    <div
                      key={holiday.id}
                      className="flex items-center gap-2 text-[11.5px] font-medium text-neutral-700 dark:text-neutral-200 min-w-0"
                    >
                      <span
                        style={{ backgroundColor: holiday.dotColor }}
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                      />
                      <span className="truncate">{getHolidayLabel(holiday, true)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
                  אין חגים ביום זה
                </p>
              )}
            </div>

            {/* Monthly Holiday Planner ("חגי החודש") — Tap any item to jump selection on the grid */}
            <div className="pt-2 border-t border-neutral-200/70 dark:border-white/10 space-y-1">
              <div className="flex items-center justify-between text-[10.5px] font-semibold text-neutral-500 dark:text-neutral-400">
                <span>חגי החודש</span>
                <span className="tabular-nums">{calendarModel.monthHolidays.length}</span>
              </div>
              {calendarModel.monthHolidays.length > 0 ? (
                <div className="max-h-[92px] overflow-y-auto space-y-0.5 pe-0.5">
                  {calendarModel.monthHolidays.map((entry) => {
                    const isEntrySelected =
                      effectiveSelectedDay.year === entry.year &&
                      effectiveSelectedDay.month === entry.month &&
                      effectiveSelectedDay.day === entry.day;
                    const dayNumLabel = `${String(entry.day).padStart(2, '0')}.${String(entry.month + 1).padStart(2, '0')}`;
                    return (
                      <button
                        key={`${entry.year}-${entry.month}-${entry.day}-${entry.holiday.id}`}
                        type="button"
                        onClick={() =>
                          setSelectedDay({
                            year: entry.year,
                            month: entry.month,
                            day: entry.day,
                          })
                        }
                        className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded-lg text-start text-[11px] transition-colors duration-150 active:scale-[0.98] cursor-pointer ${
                          isEntrySelected
                            ? 'bg-[#ff3b30]/12 dark:bg-[#ff453a]/18 text-[#ff3b30] dark:text-[#ff453a] font-semibold'
                            : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/60 dark:hover:bg-white/10'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <span
                            style={{ backgroundColor: entry.holiday.dotColor }}
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                          />
                          <span className="truncate">{getHolidayLabel(entry.holiday, true)}</span>
                        </span>
                        <span className="font-mono tabular-nums text-[10.5px] text-neutral-400 dark:text-neutral-500 shrink-0">
                          {dayNumLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
                  אין חגים רשומים בחודש זה
                </p>
              )}
            </div>

            {/* Expanded Shabbat Entry + Exit (Havdalah) + Parasha Strip */}
            {shabbatInfo && (
              <div className="pt-2 border-t border-neutral-200/70 dark:border-white/10 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-neutral-800 dark:text-neutral-100 truncate">
                    {cleanDisplayText(shabbatInfo.parashaHe || 'פרשת השבוע')}
                  </span>
                  <span className="text-[10.5px] font-medium text-neutral-400 dark:text-neutral-500 truncate shrink-0">
                    {cleanDisplayText(shabbatInfo.city || shabbatCity)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="rounded-xl bg-white dark:bg-white/[0.05] border border-neutral-200/70 dark:border-white/10 px-2.5 py-1.5 flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
                      <Flame className="w-3 h-3 text-amber-500 shrink-0" />
                      <span>כניסת שבת</span>
                    </span>
                    <span className="font-mono tabular-nums text-[11.5px] font-bold text-neutral-900 dark:text-white shrink-0">
                      {cleanDisplayText(shabbatInfo.candleLighting)}
                    </span>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-white/[0.05] border border-neutral-200/70 dark:border-white/10 px-2.5 py-1.5 flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
                      <Moon className="w-3 h-3 text-indigo-500 dark:text-indigo-400 shrink-0" />
                      <span className="truncate">יציאת שבת / הבדלה</span>
                    </span>
                    <span className="font-mono tabular-nums text-[11.5px] font-bold text-neutral-900 dark:text-white shrink-0">
                      {cleanDisplayText(shabbatInfo.havdalah)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </AnchoredBottomPopover>
    </>
  );
}
