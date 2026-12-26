import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  Droplets,
  Flame,
  MapPin,
  MessageSquarePlus,
  Moon,
  RefreshCw,
  Sparkles,
  Sun,
  TrendingDown,
  TrendingUp,
  Wind,
  X,
} from 'lucide-react';
import { AnchoredBottomPopover } from './AnchoredBottomPopover';
import { GlobalLocationPicker } from './GlobalLocationPicker';
import { useDataFeedContext } from '../contexts/DataFeedContext';
import { useLocationContext } from '../contexts/LocationContext';
import { formatMarketPrice } from '../services/marketsService';
import { fetchShabbatAndZmanim, getDualDateInfo } from '../services/portalUtilitiesService';
import { wmoCodeToHebrew } from '../services/weatherService';
import { cleanDisplayText } from '../utils/cleanDisplayText';
import type { LocationPreset } from '../services/locationService';
import type { ShabbatZmanimInfo } from '../types/portalSuite';

export type BottomInfoPopupKind = 'stocks' | 'news' | 'weather' | 'calendar';

interface BottomBarInfoPopupsProps {
  activeKind: BottomInfoPopupKind | null;
  anchorEl: HTMLElement | null;
  onClose: () => void;
  onStartTopicFromHeadline: (headline: string, url: string) => void;
  onSelectLocationPreset?: (preset: LocationPreset) => void;
  onRequestBrowserGps?: () => void;
}

const WEEKDAYS_HE = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'] as const;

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
  'rounded-2xl bg-white/[0.98] dark:bg-[#0b1815]/[0.98] backdrop-blur-xl border border-slate-200/90 dark:border-white/15 shadow-[0_20px_50px_rgba(15,23,42,0.20)] overflow-hidden';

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
    calendarEvents,
    openArticleReader,
    refreshAll,
  } = useDataFeedContext();

  const {
    location,
    weather,
    clock,
    gpsBusy,
    selectLocationPreset,
    upgradeToBrowserGps,
    refreshWeather,
  } = useLocationContext();

  const [marketTab, setMarketTab] = useState<'stocks' | 'crypto'>('stocks');
  const [newsTab, setNewsTab] = useState<'news' | 'culture'>('news');
  const [refreshing, setRefreshing] = useState(false);
  const [calMonthOffset, setCalMonthOffset] = useState(0);
  const [shabbatInfo, setShabbatInfo] = useState<ShabbatZmanimInfo | null>(null);

  const effectiveCity = location.city || location.country || 'תל אביב';
  const effectiveDisplayLabel =
    location.displayLabel || location.city || location.country || 'ישראל';
  const effectiveTz = location.timeZone || 'Asia/Jerusalem';

  useEffect(() => {
    if (activeKind !== 'calendar') return;
    let active = true;
    void fetchShabbatAndZmanim(effectiveCity).then((info) => {
      if (active) setShabbatInfo(info);
    });
    return () => {
      active = false;
    };
  }, [activeKind, effectiveCity]);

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
      await refreshWeather();
    } finally {
      window.setTimeout(() => setRefreshing(false), 300);
    }
  }, [refreshWeather]);

  const handleSelectPreset = (preset: LocationPreset) => {
    selectLocationPreset(preset);
    onSelectLocationPreset?.(preset);
  };

  const handleGpsClick = () => {
    onRequestBrowserGps?.();
    void upgradeToBrowserGps();
  };

  const dualDateInfo = useMemo(
    () => getDualDateInfo(new Date(clock.nowMs)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clock.shortDate],
  );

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
      // keep fallback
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

  const activeQuotes = marketTab === 'crypto' ? cryptoQuotes : stockQuotes;
  const activeHeadlines = (newsTab === 'culture' ? cultureArticles : newsArticles).slice(0, 8);
  const tempRounded = typeof weather?.tempC === 'number' ? Math.round(weather.tempC) : null;
  const conditionText =
    weather?.conditionHe || (weather ? wmoCodeToHebrew(weather.weatherCode) : 'מתעדכן...');

  return (
    <>
      {/* 1. Compact Stocks / Crypto Watchlist Popup */}
      <AnchoredBottomPopover
        open={activeKind === 'stocks'}
        onClose={onClose}
        anchorEl={anchorEl}
        preferredWidth={340}
        ariaLabel="מניות וקריפטו"
        className={POPUP_SHELL_CLASS}
      >
        <PopupHeader
          icon={<TrendingUp className="w-4 h-4" />}
          title="מניות וקריפטו"
          badge={String(activeQuotes.length || '') || undefined}
          onRefresh={() => void handleRefreshAll()}
          refreshing={refreshing}
          onClose={onClose}
        />
        <div className="p-3 space-y-2.5 overflow-y-auto max-h-[380px]">
          {/* Segmented Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.06]">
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
                  className={`h-8 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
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

          {activeQuotes.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              טוען ציטוטים חיים...
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/[0.07]">
              {activeQuotes.slice(0, 8).map((q) => {
                const up = q.changePct24h >= 0;
                return (
                  <div
                    key={q.id}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-extrabold text-slate-900 dark:text-white truncate">
                        {cleanDisplayText(q.symbol)}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {cleanDisplayText(q.nameHe)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                        {formatMarketPrice(q)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-0.5 font-mono font-bold tabular-nums text-[11px] px-1.5 py-0.5 rounded-lg min-w-[60px] justify-center ${
                          up
                            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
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
        preferredWidth={320}
        ariaLabel="תחזית מזג אוויר"
        className={POPUP_SHELL_CLASS}
      >
        <PopupHeader
          icon={<CloudSun className="w-4 h-4" />}
          title="תחזית מזג אוויר"
          onRefresh={() => void handleRefreshWeather()}
          refreshing={refreshing}
          onClose={onClose}
        />
        <div className="p-3.5 space-y-3 overflow-y-auto max-h-[400px]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-900 dark:text-white truncate">
                <MapPin className="w-3.5 h-3.5 text-[var(--theme-accent)] shrink-0" />
                <span className="truncate">{effectiveDisplayLabel}</span>
              </div>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                {cleanDisplayText(conditionText)}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {clock.isDaytime ? (
                <Sun className="w-7 h-7 text-amber-500" />
              ) : (
                <Moon className="w-7 h-7 text-sky-400" />
              )}
              <span className="font-display text-3xl font-extrabold tabular-nums text-slate-950 dark:text-white">
                {tempRounded !== null ? `${tempRounded}°` : '--'}
              </span>
            </div>
          </div>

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
                    <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white shrink-0">
                      {Math.round(d.tempMax)}° / {Math.round(d.tempMin)}°
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 dark:border-white/[0.08]">
            <GlobalLocationPicker
              value={effectiveCity}
              gpsBusy={gpsBusy}
              onChange={(_cityName, preset) => {
                if (preset) handleSelectPreset(preset);
              }}
              onRequestGps={handleGpsClick}
              compact
            />
          </div>
        </div>
      </AnchoredBottomPopover>

      {/* 4. Compact Date & Holiday Calendar Widget Popup */}
      <AnchoredBottomPopover
        open={activeKind === 'calendar'}
        onClose={onClose}
        anchorEl={anchorEl}
        preferredWidth={320}
        ariaLabel="לוח שנה וחגים"
        className={POPUP_SHELL_CLASS}
      >
        <PopupHeader
          icon={<CalendarIcon className="w-4 h-4" />}
          title="לוח שנה וחגים"
          onClose={onClose}
        />
        <div className="p-3.5 space-y-3 overflow-y-auto max-h-[420px]">
          <div className="rounded-xl bg-slate-50 dark:bg-white/[0.05] px-3 py-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                {dualDateInfo.hebrewDateHe}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                יום {dualDateInfo.dayOfWeekHe} · {dualDateInfo.gregorianShort}
              </div>
            </div>
            <span className="font-mono text-sm font-extrabold tabular-nums text-[var(--theme-accent-text)] shrink-0">
              {clock.time}
            </span>
          </div>

          {/* Month Navigation */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setCalMonthOffset((o) => o - 1)}
              aria-label="חודש קודם"
              className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="text-center min-w-0">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                {calendarModel.monthTitle}
              </div>
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                {calendarModel.hebrewRange}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCalMonthOffset((o) => o + 1)}
              aria-label="חודש הבא"
              className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Headers + Grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS_HE.map((wd) => (
              <div
                key={wd}
                className="text-[10px] font-bold text-slate-500 dark:text-slate-400 pb-0.5"
              >
                {wd}
              </div>
            ))}
            {calendarModel.cells.map((cell) =>
              cell.day === null ? (
                <div key={cell.key} />
              ) : (
                <div
                  key={cell.key}
                  style={
                    cell.isToday
                      ? { backgroundColor: 'var(--theme-accent)', color: '#ffffff' }
                      : undefined
                  }
                  className={`rounded-lg py-1 leading-tight ${
                    cell.isToday
                      ? 'font-extrabold shadow-xs'
                      : cell.isWeekend
                        ? 'bg-slate-100/80 dark:bg-white/[0.05] text-slate-800 dark:text-slate-200'
                        : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <div className="text-[11px] font-mono tabular-nums">{cell.day}</div>
                  <div
                    className={`text-[8px] ${
                      cell.isToday ? 'text-white/90' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {cell.hebrewDay}
                  </div>
                </div>
              ),
            )}
          </div>

          {/* Compact Shabbat / Parasha / Events */}
          {(shabbatInfo || calendarEvents.length > 0) && (
            <div className="pt-2 border-t border-slate-100 dark:border-white/[0.08] space-y-1.5 text-[11px]">
              {shabbatInfo && (
                <div className="flex items-center justify-between gap-2 text-slate-700 dark:text-slate-200">
                  <span className="inline-flex items-center gap-1 font-bold truncate">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="truncate">{cleanDisplayText(shabbatInfo.parashaHe)}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[10.5px] text-slate-500 dark:text-slate-400 shrink-0">
                    נרות {shabbatInfo.candleLighting}
                  </span>
                </div>
              )}
              {calendarEvents.slice(0, 2).map((ev) => (
                <div key={ev.id} className="text-slate-600 dark:text-slate-300 truncate">
                  • {cleanDisplayText(ev.title)} ({cleanDisplayText(ev.city)})
                </div>
              ))}
            </div>
          )}

          {calMonthOffset !== 0 && (
            <button
              type="button"
              onClick={() => setCalMonthOffset(0)}
              className="w-full h-7.5 rounded-lg bg-slate-100 dark:bg-white/[0.07] hover:bg-slate-200/80 dark:hover:bg-white/[0.12] text-[11px] font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              חזרה להיום
            </button>
          )}
        </div>
      </AnchoredBottomPopover>
    </>
  );
}
