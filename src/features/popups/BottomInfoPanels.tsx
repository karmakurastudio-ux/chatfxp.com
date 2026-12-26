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
import { GlobalLocationPicker } from '../../components/GlobalLocationPicker';
import { useDataFeedContext } from '../../contexts/DataFeedContext';
import { useLocationContext } from '../../contexts/LocationContext';
import { useLocale } from '../../core/locale/LocaleContext';
import { cleanDisplayText } from '../../core/text/cleanDisplayText';
import { formatMarketPrice } from '../../services/marketsService';
import { fetchShabbatAndZmanim, getDualDateInfo } from '../../services/portalUtilitiesService';
import { wmoCodeToHebrew } from '../../services/weatherService';
import { AnchoredPopover } from '../../shared/ui/AnchoredPopover';
import type { LocationPreset } from '../../services/locationService';
import type { ShabbatZmanimInfo } from '../../types/portalSuite';

export type BottomInfoPopupKind = 'stocks' | 'news' | 'weather' | 'calendar';

interface BottomInfoPanelsProps {
  activeKind: BottomInfoPopupKind | null;
  anchorEl: HTMLElement | null;
  onClose: () => void;
  onStartTopicFromHeadline: (headline: string, url: string) => void;
  onSelectLocationPreset?: (preset: LocationPreset) => void;
  onRequestBrowserGps?: () => void;
}

const WEEKDAYS_HE = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'] as const;
const WEEKDAYS_EN = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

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
  isEn,
}: {
  icon: React.ReactNode;
  title: string;
  badge?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  onClose: () => void;
  isEn: boolean;
}) {
  return (
    <div className="px-4 py-2.5 border-b border-[var(--border)] flex items-center justify-between gap-2 shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <span
          className="w-7 h-7 rounded-xl inline-flex items-center justify-center shrink-0"
          style={{
            backgroundColor: 'var(--accent-soft)',
            color: 'var(--theme-accent-text)',
          }}
        >
          {icon}
        </span>
        <h3 className="text-xs sm:text-[13px] font-extrabold text-[var(--text-primary)] truncate">
          {title}
        </h3>
        {badge && (
          <span
            className="text-[10.5px] font-bold px-1.5 py-0.5 rounded-md tabular-nums shrink-0"
            style={{
              backgroundColor: 'var(--accent-soft)',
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
            aria-label={isEn ? 'Refresh' : 'רענן נתונים'}
            title={isEn ? 'Refresh' : 'רענן נתונים'}
            className="w-7 h-7 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label={isEn ? 'Close' : 'סגור'}
          className="w-7 h-7 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

/**
 * Zero-blur, semantic-surface anchored popup shell.
 */
const POPUP_SHELL_CLASS =
  'rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] shadow-[0_20px_50px_rgba(15,23,42,0.22)] overflow-hidden text-[var(--text-primary)]';

export function BottomInfoPanels({
  activeKind,
  anchorEl,
  onClose,
  onStartTopicFromHeadline,
  onSelectLocationPreset,
  onRequestBrowserGps,
}: BottomInfoPanelsProps) {
  const { region, features } = useLocale();
  const isEn = region.language === 'en';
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

  const effectiveCity = location.city || location.country || region.defaultCity;
  const effectiveDisplayLabel =
    location.displayLabel || location.city || location.country || region.defaultCountryLabel;
  const effectiveTz = location.timeZone || region.timeZone;

  useEffect(() => {
    if (activeKind !== 'calendar' || !features.shabbatZmanim) {
      setShabbatInfo(null);
      return;
    }
    let active = true;
    void fetchShabbatAndZmanim(effectiveCity).then((info) => {
      if (active) setShabbatInfo(info);
    });
    return () => {
      active = false;
    };
  }, [activeKind, effectiveCity, features.shabbatZmanim]);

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
    const monthTitle = new Intl.DateTimeFormat(region.locale, {
      month: 'long',
      year: 'numeric',
      timeZone: effectiveTz,
    }).format(target);
    const hebrewRange = features.hebrewCalendar
      ? formatHebrewMonthYear(target, effectiveTz)
      : '';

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
        hebrewDay: features.hebrewCalendar ? formatHebrewDayNumber(cellDate, effectiveTz) : '',
        isToday: year === todayY && month === todayM && d === todayD,
        isWeekend: isEn ? wd === 0 || wd === 6 : wd === 5 || wd === 6,
      });
    }
    return { monthTitle, hebrewRange, cells };
  }, [clock.nowMs, calMonthOffset, effectiveTz, features.hebrewCalendar, isEn, region.locale]);

  const activeQuotes = marketTab === 'crypto' ? cryptoQuotes : stockQuotes;
  const activeHeadlines = (newsTab === 'culture' ? cultureArticles : newsArticles).slice(0, 8);
  const tempRounded = typeof weather?.tempC === 'number' ? Math.round(weather.tempC) : null;
  const conditionText =
    cleanDisplayText(weather?.conditionHe || (weather ? wmoCodeToHebrew(weather.weatherCode) : ''), 60) ||
    (isEn ? 'Updating...' : 'מתעדכן...');
  const weekdays = isEn ? WEEKDAYS_EN : WEEKDAYS_HE;

  return (
    <>
      {/* 1. Compact Stocks / Crypto Watchlist Popup */}
      <AnchoredPopover
        open={activeKind === 'stocks'}
        onClose={onClose}
        anchorEl={anchorEl}
        preferredWidth={340}
        ariaLabel={isEn ? 'Stocks & Crypto' : 'מניות וקריפטו'}
        className={POPUP_SHELL_CLASS}
      >
        <PopupHeader
          icon={<TrendingUp className="w-4 h-4" />}
          title={isEn ? 'Stocks & Crypto' : 'מניות וקריפטו'}
          badge={String(activeQuotes.length || '') || undefined}
          onRefresh={() => void handleRefreshAll()}
          refreshing={refreshing}
          onClose={onClose}
          isEn={isEn}
        />
        <div className="p-3 space-y-2.5 overflow-y-auto max-h-[380px]">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--surface-muted)]">
            {(
              [
                { id: 'stocks', label: isEn ? 'Stocks & Indices' : 'מניות ומדדים' },
                { id: 'crypto', label: isEn ? 'Crypto' : 'קריפטו' },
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
                      ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {activeQuotes.length === 0 ? (
            <div className="py-6 text-center text-xs text-[var(--text-secondary)]">
              {isEn ? 'Loading live quotes...' : 'טוען ציטוטים חיים...'}
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {activeQuotes.slice(0, 8).map((q) => {
                const up = q.changePct24h >= 0;
                return (
                  <div
                    key={q.id}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-extrabold text-[var(--text-primary)] truncate">
                        {cleanDisplayText(q.symbol, 24)}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                        {cleanDisplayText(q.nameHe, 60)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono tabular-nums font-bold text-[var(--text-primary)]">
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
      </AnchoredPopover>

      {/* 2. Short Scannable Headlines Popup */}
      <AnchoredPopover
        open={activeKind === 'news'}
        onClose={onClose}
        anchorEl={anchorEl}
        preferredWidth={380}
        ariaLabel={isEn ? 'News & Headlines' : 'חדשות ומבזקים'}
        className={POPUP_SHELL_CLASS}
      >
        <PopupHeader
          icon={<Flame className="w-4 h-4" />}
          title={isEn ? 'News & Headlines' : 'חדשות ומבזקים'}
          badge={String(activeHeadlines.length || '') || undefined}
          onRefresh={() => void handleRefreshAll()}
          refreshing={refreshing}
          onClose={onClose}
          isEn={isEn}
        />
        <div className="px-3 pt-2.5 shrink-0">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--surface-muted)]">
            {(
              [
                { id: 'news', label: isEn ? "Today's Headlines" : 'כותרות היום' },
                { id: 'culture', label: isEn ? 'Culture & Fun' : 'תרבות ובידור' },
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
                      ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="overflow-y-auto max-h-[380px] divide-y divide-[var(--border)] mt-1.5">
          {activeHeadlines.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--text-secondary)]">
              {isEn ? 'No headlines right now — try refreshing.' : 'אין כותרות זמינות כרגע — נסה לרענן בעוד רגע.'}
            </div>
          ) : (
            activeHeadlines.map((art, i) => {
              const safeTitle = cleanDisplayText(art.title, 200);
              const safeSource = cleanDisplayText(art.sourceName, 80);
              return (
                <div
                  key={art.id || `${safeTitle}-${i}`}
                  className="px-3.5 py-2.5 hover:bg-[var(--surface-muted)] flex items-start gap-2.5 transition-colors group/row"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      openArticleReader(art);
                    }}
                    className="flex items-start gap-2.5 min-w-0 flex-1 text-start cursor-pointer"
                  >
                    <span
                      className="w-5.5 h-5.5 rounded-lg text-[10.5px] font-mono font-bold tabular-nums inline-flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--theme-accent-text)',
                      }}
                    >
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[12.5px] font-semibold text-[var(--text-primary)] leading-snug line-clamp-2">
                        {safeTitle}
                      </p>
                      <p className="text-[10.5px] font-semibold text-[var(--text-secondary)]">
                        {safeSource}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onStartTopicFromHeadline(safeTitle, art.link || '');
                    }}
                    title={isEn ? 'Discuss in community' : 'פתח דיון בקהילה'}
                    aria-label={isEn ? 'Discuss in community' : 'פתח דיון בקהילה'}
                    className="w-7 h-7 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--surface-muted)] inline-flex items-center justify-center shrink-0 mt-0.5 transition-colors cursor-pointer"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </AnchoredPopover>

      {/* 3. Clean Mini Weather Forecast Popup */}
      <AnchoredPopover
        open={activeKind === 'weather'}
        onClose={onClose}
        anchorEl={anchorEl}
        preferredWidth={320}
        ariaLabel={isEn ? 'Weather Forecast' : 'תחזית מזג אוויר'}
        className={POPUP_SHELL_CLASS}
      >
        <PopupHeader
          icon={<CloudSun className="w-4 h-4" />}
          title={isEn ? 'Weather Forecast' : 'תחזית מזג אוויר'}
          onRefresh={() => void handleRefreshWeather()}
          refreshing={refreshing}
          onClose={onClose}
          isEn={isEn}
        />
        <div className="p-3.5 space-y-3 overflow-y-auto max-h-[400px]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="inline-flex items-center gap-1 text-xs font-extrabold text-[var(--text-primary)] truncate">
                <MapPin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span className="truncate">{cleanDisplayText(effectiveDisplayLabel, 60)}</span>
              </div>
              <p className="text-[11.5px] text-[var(--text-secondary)] truncate">
                {conditionText}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {clock.isDaytime ? (
                <Sun className="w-7 h-7 text-amber-500" />
              ) : (
                <Moon className="w-7 h-7 text-sky-400" />
              )}
              <span className="font-display text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
                {tempRounded !== null ? `${tempRounded}°` : '--'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-xl bg-[var(--surface-muted)] px-2.5 py-2 flex items-center gap-1.5 text-[var(--text-primary)]">
              <Droplets className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span>{isEn ? 'Humidity:' : 'לחות:'}</span>
              <strong className="font-mono tabular-nums ms-auto">
                {weather?.humidity != null ? `${Math.round(weather.humidity)}%` : '--'}
              </strong>
            </div>
            <div className="rounded-xl bg-[var(--surface-muted)] px-2.5 py-2 flex items-center gap-1.5 text-[var(--text-primary)]">
              <Wind className="w-3.5 h-3.5 text-teal-500 shrink-0" />
              <span>{isEn ? 'Wind:' : 'רוח:'}</span>
              <strong className="font-mono tabular-nums ms-auto">
                {weather?.windKmh != null
                  ? `${Math.round(weather.windKmh)} ${isEn ? 'km/h' : 'קמ״ש'}`
                  : '--'}
              </strong>
            </div>
          </div>

          {Array.isArray(weather?.daily) && weather.daily.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-[var(--border)]">
              <div className="text-[11px] font-bold text-[var(--text-secondary)]">
                {isEn ? 'Upcoming Forecast' : 'תחזית לימים הקרובים'}
              </div>
              <div className="space-y-1">
                {weather.daily.slice(0, 3).map((d, idx) => (
                  <div
                    key={d.date || idx}
                    className="flex items-center justify-between gap-2 text-xs py-1 px-2 rounded-lg bg-[var(--surface-muted)]"
                  >
                    <span className="font-bold text-[var(--text-primary)] w-16 shrink-0">
                      {idx === 0
                        ? isEn ? 'Today' : 'היום'
                        : idx === 1
                          ? isEn ? 'Tomorrow' : 'מחר'
                          : d.dayLabelHe || d.date.slice(5)}
                    </span>
                    <span className="text-[11px] text-[var(--text-secondary)] truncate flex-1">
                      {cleanDisplayText(d.conditionHe || wmoCodeToHebrew(d.weatherCode), 40)}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-[var(--text-primary)] shrink-0">
                      {Math.round(d.tempMax)}° / {Math.round(d.tempMin)}°
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-[var(--border)]">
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
      </AnchoredPopover>

      {/* 4. Compact Date & Holiday Calendar Widget Popup */}
      <AnchoredPopover
        open={activeKind === 'calendar'}
        onClose={onClose}
        anchorEl={anchorEl}
        preferredWidth={320}
        ariaLabel={isEn ? 'Calendar & Holidays' : 'לוח שנה וחגים'}
        className={POPUP_SHELL_CLASS}
      >
        <PopupHeader
          icon={<CalendarIcon className="w-4 h-4" />}
          title={isEn ? 'Calendar & Holidays' : 'לוח שנה וחגים'}
          onClose={onClose}
          isEn={isEn}
        />
        <div className="p-3.5 space-y-3 overflow-y-auto max-h-[420px]">
          <div className="rounded-xl bg-[var(--surface-muted)] px-3 py-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                {features.hebrewCalendar
                  ? dualDateInfo.hebrewDateHe
                  : new Intl.DateTimeFormat(region.locale, {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      timeZone: effectiveTz,
                    }).format(new Date(clock.nowMs))}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] truncate">
                {features.hebrewCalendar
                  ? `יום ${dualDateInfo.dayOfWeekHe} · ${dualDateInfo.gregorianShort}`
                  : effectiveTz}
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
              aria-label={isEn ? 'Previous month' : 'חודש קודם'}
              className="w-7 h-7 rounded-lg hover:bg-[var(--surface-muted)] inline-flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="text-center min-w-0">
              <div className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                {calendarModel.monthTitle}
              </div>
              {calendarModel.hebrewRange && (
                <div className="text-[10.5px] text-[var(--text-secondary)] truncate">
                  {calendarModel.hebrewRange}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setCalMonthOffset((o) => o + 1)}
              aria-label={isEn ? 'Next month' : 'חודש הבא'}
              className="w-7 h-7 rounded-lg hover:bg-[var(--surface-muted)] inline-flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Headers + Grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {weekdays.map((wd) => (
              <div
                key={wd}
                className="text-[10px] font-bold text-[var(--text-secondary)] pb-0.5"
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
                      ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }
                      : undefined
                  }
                  className={`rounded-lg py-1 leading-tight ${
                    cell.isToday
                      ? 'font-extrabold shadow-xs'
                      : cell.isWeekend
                        ? 'bg-[var(--surface-muted)] text-[var(--text-primary)]'
                        : 'text-[var(--text-primary)]'
                  }`}
                >
                  <div className="text-[11px] font-mono tabular-nums">{cell.day}</div>
                  {cell.hebrewDay && (
                    <div
                      className={`text-[8px] ${
                        cell.isToday ? 'text-white/90' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {cell.hebrewDay}
                    </div>
                  )}
                </div>
              ),
            )}
          </div>

          {/* Region-gated Shabbat / Parasha + Local Events */}
          {((features.shabbatZmanim && shabbatInfo) || calendarEvents.length > 0) && (
            <div className="pt-2 border-t border-[var(--border)] space-y-1.5 text-[11px]">
              {features.shabbatZmanim && shabbatInfo && (
                <div className="flex items-center justify-between gap-2 text-[var(--text-primary)]">
                  <span className="inline-flex items-center gap-1 font-bold truncate">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="truncate">{shabbatInfo.parashaHe}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[10.5px] text-[var(--text-secondary)] shrink-0">
                    נרות {shabbatInfo.candleLighting}
                  </span>
                </div>
              )}
              {calendarEvents.slice(0, 2).map((ev) => (
                <div key={ev.id} className="text-[var(--text-secondary)] truncate">
                  • {cleanDisplayText(ev.title, 80)} ({cleanDisplayText(ev.city, 40)})
                </div>
              ))}
            </div>
          )}

          {calMonthOffset !== 0 && (
            <button
              type="button"
              onClick={() => setCalMonthOffset(0)}
              className="w-full h-7.5 rounded-lg bg-[var(--surface-muted)] hover:opacity-90 text-[11px] font-bold text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {isEn ? 'Back to Today' : 'חזרה להיום'}
            </button>
          )}
        </div>
      </AnchoredPopover>
    </>
  );
}
