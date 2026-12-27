import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  Calendar,
  CloudRain,
  CloudSun,
  Compass,
  Droplets,
  ExternalLink,
  Flame,
  Globe,
  MessageSquarePlus,
  Plane,
  Radar,
  RefreshCw,
  Rocket,
  Satellite,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wind,
  X,
} from 'lucide-react';
import type {
  BrokerCategory,
  BrokerFeedItem,
  BrokerForecastPayload,
  BrokerMarketQuote,
} from '../server/googleDataBroker';
import { ResilientYouTubeEmbed } from './ResilientYouTubeEmbed';
import { ErrorBoundary } from './ErrorBoundary';
import { getDeviceTimeZone, resolveUserTimeZone } from '../features/locale';
import {
  ISRAEL_AIRPORTS,
  type AirportBoardResponse,
  type AirportIataCode,
  type FlightBoardDirection,
} from '../services/airportBoardService';
import {
  DEFAULT_NEXT_LAUNCH,
  formatFreshnessHe,
  getCachedAirportBoard,
  getCachedBroker,
  getCachedForecast,
  getCachedMarkets,
  getCachedNextLaunch,
  prefetchAirportBoardSnapshot,
  prefetchBrokerSnapshot,
  prefetchForecastSnapshot,
  prefetchMarketsSnapshot,
  prefetchNextLaunchSnapshot,
  prefetchTabSnapshotOnIntent,
  type NextLaunchInfo,
} from '../services/liveSnapshotCache';

import { useLocationContext } from '../contexts/LocationContext';
import type { HolidayInfo, LocationHolidays } from '../services/locationService';

export type ElaborationTabId = 'calendar' | 'weather' | 'markets' | 'radar' | 'broker';

interface LiveElaborationModalProps {
  open: boolean;
  initialTab: ElaborationTabId;
  cityHe: string;
  displayLabel?: string;
  countryCode?: string;
  timeZone?: string;
  holidays?: LocationHolidays;
  coords: { lat: number; lng: number } | null;
  destLabelHe: string;
  destCoords: { lat: number; lng: number };
  onClose: () => void;
  onStartTopicFromHeadline?: (headline: string, url: string) => void;
  onJumpToFullHub?: (tab: ElaborationTabId) => void;
}

const BROKER_CATEGORY_CHIPS: Array<{ id: BrokerCategory; labelHe: string }> = [
  { id: 'all', labelHe: 'הכי חם עכשיו' },
  { id: 'breaking', labelHe: 'מבזקים' },
  { id: 'gossip', labelHe: 'בידור ורכילות' },
  { id: 'tech', labelHe: 'טק וגאדג׳טים' },
  { id: 'stocks', labelHe: 'כלכלה ושווקים' },
  { id: 'interesting', labelHe: 'מעניין' },
  { id: 'amazing', labelHe: 'וואו ומדהים' },
  { id: 'events', labelHe: 'אירועים והופעות' },
  { id: 'local', labelHe: 'מקומי לידך' },
  { id: 'holidays', labelHe: 'חגים ומסורת' },
  { id: 'opinions', labelHe: 'דעות ודיונים' },
];

const BEAM_DOT: Record<'red' | 'yellow' | 'blue' | 'emerald', string> = {
  red: 'bg-red-500',
  yellow: 'bg-amber-400',
  blue: 'bg-blue-500',
  emerald: 'bg-emerald-500',
};

function getDatePartsInTimeZone(date: Date, timeZone: string): {
  year: number;
  monthIndex: number;
  day: number;
} {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone || getDeviceTimeZone(),
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const year = Number(parts.find((p) => p.type === 'year')?.value ?? date.getFullYear());
    const month = Number(parts.find((p) => p.type === 'month')?.value ?? date.getMonth() + 1);
    const day = Number(parts.find((p) => p.type === 'day')?.value ?? date.getDate());
    return {
      year: Number.isFinite(year) ? year : date.getFullYear(),
      monthIndex: Number.isFinite(month) ? Math.max(0, Math.min(11, month - 1)) : date.getMonth(),
      day: Number.isFinite(day) ? day : date.getDate(),
    };
  } catch {
    return {
      year: date.getFullYear(),
      monthIndex: date.getMonth(),
      day: date.getDate(),
    };
  }
}

function buildCalendarMonthDays(year: number, monthIndex: number, todayDay: number) {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1, 12, 0, 0));
  const startDow = firstDay.getUTCDay(); // 0 = Sun
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0, 12, 0, 0)).getUTCDate();
  const cells: Array<{ day: number | null; isToday: boolean; isShabbat: boolean }> = [];

  for (let i = 0; i < startDow; i += 1) {
    cells.push({ day: null, isToday: false, isShabbat: false });
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const dt = new Date(Date.UTC(year, monthIndex, d, 12, 0, 0));
    cells.push({
      day: d,
      isToday: d === todayDay,
      isShabbat: dt.getUTCDay() === 6,
    });
  }
  return cells;
}

function formatTempDisplay(value: number | undefined | null, withUnit = false): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '--';
  return withUnit ? `${Math.round(value)}°C` : `${Math.round(value)}°`;
}

function formatMetricDisplay(value: number | undefined | null, suffix: string): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '--';
  return `${Math.round(value)}${suffix}`;
}

function formatHolidayCountdownHe(daysUntil: number | undefined | null): string {
  if (typeof daysUntil !== 'number' || !Number.isFinite(daysUntil)) return 'בקרוב';
  const rounded = Math.round(daysUntil);
  if (rounded <= 0) return 'היום!';
  if (rounded === 1) return 'בעוד יום';
  return `בעוד ${rounded} ימים`;
}

function renderMarketQuoteCard(q: BrokerMarketQuote, idx: number) {
  const pct =
    typeof q?.changePct === 'number' && Number.isFinite(q.changePct) ? q.changePct : 0;
  const up = pct >= 0;
  return (
    <div
      key={q?.symbol || `quote-${idx}`}
      className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-3.5 flex items-center justify-between gap-3 transition-colors"
    >
      <div className="min-w-0">
        <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
          {q?.nameHe || q?.symbol || '--'}
        </div>
        <div className="text-[11px] font-mono text-slate-400 truncate">
          {q?.symbol || ''}
        </div>
      </div>
      <div className="text-left shrink-0 space-y-1">
        <div className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
          {q?.priceDisplay || '--'}
        </div>
        <div
          className={`text-[11px] font-mono font-bold tabular-nums inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg ${
            up
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
          }`}
        >
          {up ? (
            <TrendingUp className="w-3 h-3" />
          ) : (
            <TrendingDown className="w-3 h-3" />
          )}
          <span>
            {up ? '+' : ''}
            {pct.toFixed(2)}%
          </span>
        </div>
      </div>
    </div>
  );
}

export function LiveElaborationModal({
  open,
  initialTab,
  cityHe,
  displayLabel,
  countryCode,
  timeZone,
  holidays,
  coords,
  destLabelHe,
  destCoords,
  onClose,
  onStartTopicFromHeadline,
  onJumpToFullHub,
}: LiveElaborationModalProps) {
  const {
    location: ctxLocation,
    weather: locationWeather,
    clock,
  } = useLocationContext();

  const effectiveDisplayLabel =
    (displayLabel || ctxLocation.displayLabel || cityHe || ctxLocation.country || 'ישראל').trim();
  const effectiveCountryCode = (countryCode || ctxLocation.countryCode || 'IL').toUpperCase();
  const effectiveTimeZone = timeZone || resolveUserTimeZone(ctxLocation);
  const effectiveHolidays: LocationHolidays = holidays || ctxLocation.holidays || {};
  const effectiveCoords = coords || ctxLocation.coords;

  const [activeTab, setActiveTab] = useState<ElaborationTabId>(initialTab);
  const [radarMode, setRadarMode] = useState<'flight' | 'naval' | 'satellite' | 'spacex'>('flight');
  const [selectedAirport, setSelectedAirport] = useState<AirportIataCode>('TLV');
  const [boardDirection, setBoardDirection] = useState<FlightBoardDirection>('arrivals');
  const [airportBoard, setAirportBoard] = useState<AirportBoardResponse | null>(
    () => getCachedAirportBoard('TLV')?.data ?? null,
  );
  const [airportUpdatedAt, setAirportUpdatedAt] = useState<number | null>(
    () => getCachedAirportBoard('TLV')?.updatedAt ?? null,
  );
  const [loadingBoard, setLoadingBoard] = useState(false);

  // Swipe-down-to-dismiss state for bottom-docked slide-up sheet
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [dragStartY, setDragStartY] = useState<number | null>(null);

  // Data states — hydrated synchronously from memory/localStorage snapshot cache
  const [forecast, setForecast] = useState<BrokerForecastPayload | null>(
    () => getCachedForecast(cityHe)?.data ?? null,
  );
  const [forecastUpdatedAt, setForecastUpdatedAt] = useState<number | null>(
    () => getCachedForecast(cityHe)?.updatedAt ?? null,
  );
  const [loadingForecast, setLoadingForecast] = useState(false);
  const [forecastError, setForecastError] = useState<string | null>(null);

  const [markets, setMarkets] = useState<BrokerMarketQuote[]>(
    () => getCachedMarkets()?.data?.quotes ?? [],
  );
  const [marketsNote, setMarketsNote] = useState(
    () => getCachedMarkets()?.data?.noteHe ?? '',
  );
  const [marketsUpdatedAt, setMarketsUpdatedAt] = useState<number | null>(
    () => getCachedMarkets()?.updatedAt ?? null,
  );
  const [loadingMarkets, setLoadingMarkets] = useState(false);

  const [brokerCat, setBrokerCat] = useState<BrokerCategory>('all');
  const [brokerItems, setBrokerItems] = useState<BrokerFeedItem[]>(
    () => getCachedBroker('all', cityHe)?.data ?? [],
  );
  const [brokerUpdatedAt, setBrokerUpdatedAt] = useState<number | null>(
    () => getCachedBroker('all', cityHe)?.updatedAt ?? null,
  );
  const [loadingBroker, setLoadingBroker] = useState(false);

  const [nextLaunch, setNextLaunch] = useState<NextLaunchInfo>(
    () => getCachedNextLaunch()?.data ?? DEFAULT_NEXT_LAUNCH,
  );
  const [countdownText, setCountdownText] = useState('14:27:00');
  // Periodic minute tick so subtle freshness labels ("עודכן לפני 3 דק׳") stay current
  const [, setFreshnessTick] = useState(0);

  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => setFreshnessTick((n) => n + 1), 30000);
    return () => window.clearInterval(id);
  }, [open]);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const loadForecast = useCallback(
    async (force = false) => {
      setLoadingForecast(true);
      setForecastError(null);
      try {
        const entry = await prefetchForecastSnapshot(
          { cityHe: effectiveDisplayLabel, coords: effectiveCoords, destLabelHe, destCoords },
          force,
        );
        if (entry?.data) {
          setForecast(entry.data);
          setForecastUpdatedAt(entry.updatedAt);
        } else if (!getCachedForecast(effectiveDisplayLabel)?.data) {
          setForecastError('נתוני התחזית אינם זמינים כרגע.');
        }
      } catch {
        if (!getCachedForecast(effectiveDisplayLabel)?.data) {
          setForecastError('שגיאת חיבור בטעינת התחזית המלאה.');
        }
      } finally {
        setLoadingForecast(false);
      }
    },
    [effectiveDisplayLabel, effectiveCoords, destCoords, destLabelHe],
  );

  const loadMarkets = useCallback(async (force = false) => {
    setLoadingMarkets(true);
    try {
      const entry = await prefetchMarketsSnapshot(force);
      if (entry?.data) {
        if (Array.isArray(entry.data.quotes)) setMarkets(entry.data.quotes);
        if (typeof entry.data.noteHe === 'string') setMarketsNote(entry.data.noteHe);
        setMarketsUpdatedAt(entry.updatedAt);
      }
    } finally {
      setLoadingMarkets(false);
    }
  }, []);

  const loadBroker = useCallback(
    async (cat: BrokerCategory, force = false) => {
      const cached = getCachedBroker(cat, cityHe);
      if (cached?.data && !force) {
        setBrokerItems(cached.data);
        setBrokerUpdatedAt(cached.updatedAt);
      }
      setLoadingBroker(true);
      try {
        const entry = await prefetchBrokerSnapshot(cat, cityHe, force);
        if (entry?.data) {
          setBrokerItems(entry.data);
          setBrokerUpdatedAt(entry.updatedAt);
        }
      } finally {
        setLoadingBroker(false);
      }
    },
    [cityHe],
  );

  const loadNextLaunch = useCallback(async (force = false) => {
    const entry = await prefetchNextLaunchSnapshot(force);
    if (entry?.data) {
      setNextLaunch(entry.data);
    }
  }, []);

  const loadAirportBoard = useCallback(async (iata: AirportIataCode, force = false) => {
    const cached = getCachedAirportBoard(iata);
    if (cached?.data && !force) {
      setAirportBoard(cached.data);
      setAirportUpdatedAt(cached.updatedAt);
    }
    setLoadingBoard(true);
    try {
      const entry = await prefetchAirportBoardSnapshot(iata, force);
      if (entry?.data) {
        setAirportBoard(entry.data);
        setAirportUpdatedAt(entry.updatedAt);
      }
    } finally {
      setLoadingBoard(false);
    }
  }, []);

  // Re-hydrate city-scoped forecast synchronously when location changes
  useEffect(() => {
    const cachedForecast = getCachedForecast(effectiveDisplayLabel);
    if (cachedForecast?.data) {
      setForecast(cachedForecast.data);
      setForecastUpdatedAt(cachedForecast.updatedAt);
    }
  }, [effectiveDisplayLabel]);

  // Silent non-blocking refresh on open / tab change (instant cached render first!)
  useEffect(() => {
    if (!open) return;
    if (activeTab === 'weather' || activeTab === 'calendar') {
      void loadForecast(false);
    }
    if (activeTab === 'markets') {
      void loadMarkets(false);
    }
    if (activeTab === 'broker') {
      void loadBroker(brokerCat, false);
    }
    if (activeTab === 'radar') {
      void loadNextLaunch(false);
      void loadAirportBoard(selectedAirport, false);
    }
  }, [
    open,
    activeTab,
    brokerCat,
    selectedAirport,
    loadForecast,
    loadMarkets,
    loadBroker,
    loadNextLaunch,
    loadAirportBoard,
  ]);

  // Live 1-second SpaceX Launch Countdown ticker
  useEffect(() => {
    if (!open || activeTab !== 'radar') return;
    const tick = () => {
      const diffMs = Math.max(0, new Date(nextLaunch.netIso).getTime() - Date.now());
      const totalSec = Math.floor(diffMs / 1000);
      const d = Math.floor(totalSec / 86400);
      const h = Math.floor((totalSec % 86400) / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;
      const hms = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      setCountdownText(d > 0 ? `${d} ימים · ${hms}` : hms);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [open, activeTab, nextLaunch.netIso]);

  const nowDate = useMemo(() => new Date(clock.nowMs), [clock.nowMs]);
  const todayInZone = useMemo(
    () => getDatePartsInTimeZone(nowDate, effectiveTimeZone),
    [nowDate, effectiveTimeZone],
  );
  const monthLabelHe = useMemo(
    () =>
      new Intl.DateTimeFormat('he-IL', {
        month: 'long',
        year: 'numeric',
        timeZone: effectiveTimeZone,
      }).format(nowDate),
    [nowDate, effectiveTimeZone],
  );
  const calendarCells = useMemo(
    () => buildCalendarMonthDays(todayInZone.year, todayInZone.monthIndex, todayInZone.day),
    [todayInZone.year, todayInZone.monthIndex, todayInZone.day],
  );

  const nextHebrewHoliday: HolidayInfo | null = useMemo(() => {
    if (effectiveHolidays?.nextHebrew?.titleHe) {
      return effectiveHolidays.nextHebrew;
    }
    const firstUpcoming = forecast?.calendar?.upcomingHolidays?.[0];
    if (firstUpcoming?.titleHe) {
      return {
        titleHe: firstUpcoming.titleHe,
        dateHe: firstUpcoming.dateHe,
        daysUntil: firstUpcoming.daysUntil,
      };
    }
    return null;
  }, [effectiveHolidays?.nextHebrew, forecast?.calendar?.upcomingHolidays]);

  const nextLocalHoliday: HolidayInfo | null = useMemo(() => {
    if (effectiveCountryCode === 'IL') return null;
    return effectiveHolidays?.nextLocal?.titleHe ? effectiveHolidays.nextLocal : null;
  }, [effectiveCountryCode, effectiveHolidays?.nextLocal]);

  const groupedMarkets = useMemo(() => {
    const indicesAndStocks = markets.filter(
      (q) => q?.group === 'indices' || q?.group === 'stocks' || (!q?.group && q?.symbol),
    );
    const fx = markets.filter((q) => q?.group === 'fx');
    const crypto = markets.filter((q) => q?.group === 'crypto');
    return { indicesAndStocks, fx, crypto };
  }, [markets]);

  if (!open) return null;

  const tabs: Array<{ id: ElaborationTabId; labelHe: string; icon: typeof Calendar }> = [
    { id: 'calendar', labelHe: 'לוח שנה וחגים', icon: Calendar },
    { id: 'weather', labelHe: 'תחזית מלאה', icon: CloudSun },
    { id: 'markets', labelHe: 'שווקים ומניות', icon: TrendingUp },
    { id: 'radar', labelHe: 'מכ״מים ו-SpaceX', icon: Radar },
    { id: 'broker', labelHe: 'לייב מהעולם', icon: Globe },
  ];

  const activeAirportSpec =
    ISRAEL_AIRPORTS.find((a) => a.iata === selectedAirport) || ISRAEL_AIRPORTS[0];
  const activeBoardRows =
    boardDirection === 'arrivals'
      ? airportBoard?.arrivals || []
      : airportBoard?.departures || [];

  return (
    <div
      dir="rtl"
      className="fixed inset-x-0 top-0 bottom-[62px] md:bottom-[38px] z-40 bg-slate-950/38 flex items-end justify-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="false"
        aria-label="מרכז מידע חי ומורחב"
        style={
          dragOffsetY > 0
            ? { transform: `translateY(${dragOffsetY}px)`, transition: 'none' }
            : undefined
        }
        className="w-full max-w-[1440px] max-h-[82dvh] rounded-t-2xl bg-[#faf9f5] dark:bg-[#0a1915] border-t border-x border-[#dfe5da] dark:border-[#1c352c] shadow-[0_-16px_48px_rgba(7,19,16,0.28)] flex flex-col overflow-hidden transition-transform duration-200 ease-out"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Swipe-Down Handle + Header + Tabs */}
        <div
          onTouchStart={(e) => {
            setDragStartY(e.touches[0]?.clientY ?? null);
          }}
          onTouchMove={(e) => {
            if (dragStartY === null) return;
            const delta = (e.touches[0]?.clientY ?? dragStartY) - dragStartY;
            setDragOffsetY(delta > 0 ? Math.min(delta, 240) : 0);
          }}
          onTouchEnd={() => {
            if (dragOffsetY > 75) {
              setDragOffsetY(0);
              setDragStartY(null);
              onClose();
            } else {
              setDragOffsetY(0);
              setDragStartY(null);
            }
          }}
          className="px-4 sm:px-6 pt-2 pb-3 bg-white dark:bg-[#0d1e19] border-b border-[#e2e5dc] dark:border-[#1c352c] flex flex-col gap-2.5 select-none"
        >
          {/* Touch Swipe Handle */}
          <div className="flex justify-center pt-0.5 pb-1">
            <button
              type="button"
              onClick={onClose}
              aria-label="החלק מטה או לחץ לסגירת מרכז המידע"
              className="w-12 h-1.5 rounded-full bg-slate-300 dark:bg-emerald-700/60 hover:bg-emerald-500 transition-colors"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#0f5e43] to-[#c79236] text-white flex items-center justify-center shadow-sm shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                  מרכז מידע חי • {effectiveDisplayLabel}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  שעה מקומית <span className="font-mono font-bold tabular-nums">{clock.time}</span> · החלק מטה או לחץ שוב על כפתור הסרגל לסגירה
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="סגור מרכז מידע"
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#132922] hover:bg-slate-200 dark:hover:bg-[#1c352c] text-slate-600 dark:text-slate-200 flex items-center justify-center shrink-0 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isAct = activeTab === tab.id;
                const handleIntent = () =>
                  prefetchTabSnapshotOnIntent(tab.id, {
                    cityHe: effectiveDisplayLabel,
                    coords: effectiveCoords,
                    destLabelHe,
                    destCoords,
                    airportIata: selectedAirport,
                    brokerCategory: brokerCat,
                  });
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    onMouseEnter={handleIntent}
                    onFocus={handleIntent}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                      isAct
                        ? 'bg-[#0f5e43] text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.labelHe}</span>
                  </button>
                );
              })}
            </div>
            {(() => {
              const activeUpdatedAt =
                activeTab === 'weather' || activeTab === 'calendar'
                  ? forecastUpdatedAt
                  : activeTab === 'markets'
                    ? marketsUpdatedAt
                    : activeTab === 'radar'
                      ? airportUpdatedAt
                      : brokerUpdatedAt;
              const label = formatFreshnessHe(activeUpdatedAt);
              if (!label) return null;
              return (
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap px-2">
                  {label}
                </span>
              );
            })()}
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* 1. CALENDAR & HOLIDAYS */}
          {activeTab === 'calendar' && (
            <ErrorBoundary key="tab-calendar" compact fallbackTitle="שגיאה זמנית בטעינת לוח השנה והחגים">
            <div className="space-y-4">
              {/* Highlighted Next Hebrew Holiday (+ Secondary Local Holiday if abroad) */}
              {(nextHebrewHoliday || nextLocalHoliday) && (
                <div className={`grid grid-cols-1 ${nextLocalHoliday ? 'sm:grid-cols-2' : ''} gap-3`}>
                  {nextHebrewHoliday && (
                    <div className="rounded-2xl bg-gradient-to-l from-[#0f5e43] to-[#0b4430] text-white p-4 flex items-center justify-between gap-3 shadow-sm">
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[11px] font-bold text-amber-300 inline-flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>החג העברי הקרוב</span>
                        </div>
                        <div className="text-base font-extrabold truncate">
                          {nextHebrewHoliday.titleHe}
                        </div>
                        <div className="text-xs text-emerald-100/90 truncate">
                          {nextHebrewHoliday.dateHe}
                        </div>
                      </div>
                      <span className="px-3 py-1.5 rounded-xl bg-white/15 border border-white/20 text-xs font-extrabold font-mono whitespace-nowrap shrink-0">
                        {formatHolidayCountdownHe(nextHebrewHoliday.daysUntil)}
                      </span>
                    </div>
                  )}

                  {nextLocalHoliday && (
                    <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#dce4d8] dark:border-[#1c352c] p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[11px] font-bold text-[#0f5e43] dark:text-emerald-400 inline-flex items-center gap-1">
                          <Globe className="w-3.5 h-3.5 shrink-0" />
                          <span>חג מקומי קרוב · {ctxLocation.country}</span>
                        </div>
                        <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                          {nextLocalHoliday.titleHe}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {nextLocalHoliday.dateHe}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-xl bg-emerald-500/12 text-[#0f5e43] dark:text-emerald-300 text-xs font-bold font-mono whitespace-nowrap shrink-0">
                        {formatHolidayCountdownHe(nextLocalHoliday.daysUntil)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-base font-extrabold text-slate-900 dark:text-white">
                        {monthLabelHe}
                      </div>
                      <div className="text-xs font-semibold text-[#0f5e43] dark:text-emerald-400">
                        היום: {clock.hebrewDateStr || forecast?.calendar?.todayHebrewHe || clock.dateStr}
                      </div>
                    </div>
                    <Calendar className="w-5 h-5 text-[#c79236]" />
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-400 pb-1">
                    {['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'].map((d) => (
                      <div key={d}>{d}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1.5 text-center">
                    {calendarCells.map((cell, i) => (
                      <div
                        key={i}
                        className={`h-10 rounded-xl flex items-center justify-center text-xs font-bold font-mono tabular-nums ${
                          cell.day === null
                            ? 'bg-transparent'
                            : cell.isToday
                              ? 'bg-gradient-to-br from-[#0f5e43] to-[#c79236] text-white shadow-md'
                              : cell.isShabbat
                                ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/40'
                                : 'bg-slate-50 dark:bg-[#132922] text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {cell.day ?? ''}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 space-y-3">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#c79236]" />
                    <span>חגים ומועדים קרובים</span>
                  </h3>
                  <div className="space-y-2">
                    {(forecast?.calendar?.upcomingHolidays ?? []).map((hol, idx) => (
                      <div
                        key={hol?.titleHe || `hol-${idx}`}
                        className="rounded-xl bg-[#f6f4ee] dark:bg-[#132922] px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                            {hol?.titleHe || '--'}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {hol?.dateHe || ''}
                          </div>
                        </div>
                        <span className="text-xs font-mono font-bold text-[#0f5e43] dark:text-emerald-400 shrink-0">
                          {formatHolidayCountdownHe(hol?.daysUntil)}
                        </span>
                      </div>
                    ))}
                    {(forecast?.calendar?.upcomingHolidays ?? []).length === 0 && !nextHebrewHoliday && (
                      <div className="text-xs text-slate-500 py-3 text-center">
                        {loadingForecast ? 'מרענן מועדים ברקע...' : 'מוצגים נתוני לוח השנה המקומיים.'}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            </ErrorBoundary>
          )}

          {/* 2. FULL 7-DAY & HOURLY WEATHER FORECAST */}
          {activeTab === 'weather' && (
            <ErrorBoundary key="tab-weather" compact fallbackTitle="שגיאה זמנית בטעינת תחזית מזג האוויר">
            <div className="space-y-4">
              {(() => {
                const currentTemp =
                  typeof forecast?.current?.tempC === 'number' && Number.isFinite(forecast.current.tempC)
                    ? forecast.current.tempC
                    : typeof locationWeather?.tempC === 'number' && Number.isFinite(locationWeather.tempC)
                      ? locationWeather.tempC
                      : null;
                const currentFeelsLike =
                  typeof forecast?.current?.feelsLikeC === 'number' && Number.isFinite(forecast.current.feelsLikeC)
                    ? forecast.current.feelsLikeC
                    : currentTemp;
                const currentHumidity =
                  typeof forecast?.current?.humidity === 'number' && Number.isFinite(forecast.current.humidity)
                    ? forecast.current.humidity
                    : typeof locationWeather?.humidity === 'number' && Number.isFinite(locationWeather.humidity)
                      ? locationWeather.humidity
                      : null;
                const currentWind =
                  typeof forecast?.current?.windKmh === 'number' && Number.isFinite(forecast.current.windKmh)
                    ? forecast.current.windKmh
                    : typeof locationWeather?.windKmh === 'number' && Number.isFinite(locationWeather.windKmh)
                      ? locationWeather.windKmh
                      : null;
                const currentCondition =
                  forecast?.current?.conditionHe || locationWeather?.conditionHe || 'בהיר ונעים';
                const hasWeatherData =
                  Boolean(forecast?.current) || currentTemp !== null;

                if (loadingForecast && !hasWeatherData) {
                  return (
                    <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-8 text-center space-y-3">
                      <RefreshCw className="w-7 h-7 mx-auto text-[#0f5e43] dark:text-emerald-400 animate-spin" />
                      <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        טוען תחזית חיה עבור {effectiveDisplayLabel}...
                      </div>
                    </div>
                  );
                }

                if (!hasWeatherData) {
                  return (
                    <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-6 text-center space-y-3">
                      <CloudSun className="w-8 h-8 mx-auto text-amber-500" />
                      <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        {forecastError || 'נתוני התחזית המלאה אינם זמינים כרגע'}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        ייתכן ששרת מזג האוויר עמוס או שאין חיבור רגעי — אפשר לנסות שוב בלחיצה אחת.
                      </div>
                      <button
                        type="button"
                        onClick={() => void loadForecast(true)}
                        disabled={loadingForecast}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0f5e43] hover:bg-[#0b4934] text-white text-xs font-bold transition-colors disabled:opacity-60"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${loadingForecast ? 'animate-spin' : ''}`} />
                        <span>רענן תחזית</span>
                      </button>
                    </div>
                  );
                }

                return (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2 rounded-2xl bg-gradient-to-l from-[#0f5e43] to-[#0a3c2b] text-white p-5 flex items-center justify-between gap-4 shadow-md">
                        <div className="space-y-1">
                          <div className="text-xs font-semibold text-emerald-200">
                            {effectiveDisplayLabel} · עכשיו ({clock.time})
                          </div>
                          <div className="text-4xl font-extrabold font-mono tabular-nums">
                            {formatTempDisplay(currentTemp, true)}
                          </div>
                          <div className="text-sm font-bold text-amber-300">
                            {currentCondition}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-xs bg-white/10 rounded-2xl p-3.5">
                          <div className="flex items-center gap-1.5">
                            <Droplets className="w-4 h-4 text-sky-300" />
                            <span>לחות {formatMetricDisplay(currentHumidity, '%')}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Wind className="w-4 h-4 text-emerald-200" />
                            <span>רוח {formatMetricDisplay(currentWind, ' קמ״ש')}</span>
                          </div>
                          <div className="col-span-2 text-emerald-100/90">
                            מרגיש כמו {formatTempDisplay(currentFeelsLike, true)}
                          </div>
                        </div>
                      </div>

                      {forecast?.destCurrent && (
                        <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-5 flex flex-col justify-between">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <Globe className="w-3.5 h-3.5 text-[#c79236]" />
                              {forecast?.destCurrent?.labelHe || 'יעד טיול'}
                            </span>
                            <span>יעד טיול</span>
                          </div>
                          <div className="text-3xl font-extrabold font-mono text-slate-900 dark:text-white my-2">
                            {formatTempDisplay(forecast?.destCurrent?.tempC, true)}
                          </div>
                          <div className="text-xs font-semibold text-[#0f5e43] dark:text-emerald-400">
                            {forecast?.destCurrent?.conditionHe || '--'}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Hourly strip */}
                    {(forecast?.hourly ?? []).length > 0 && (
                      <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 space-y-2.5">
                        <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                          תחזית שעתית להמשך היום
                        </h3>
                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                          {(forecast?.hourly ?? []).map((h, idx) => (
                            <div
                              key={`${h?.hour ?? idx}-${idx}`}
                              className="rounded-xl bg-[#f6f4ee] dark:bg-[#132922] p-2.5 text-center space-y-1"
                            >
                              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                                {h?.hour || '--:--'}
                              </div>
                              <div className="text-base font-extrabold font-mono text-slate-900 dark:text-white">
                                {formatTempDisplay(h?.tempC)}
                              </div>
                              <div className="text-[10px] text-sky-600 dark:text-sky-400 inline-flex items-center gap-0.5">
                                <CloudRain className="w-3 h-3" />
                                <span>{formatMetricDisplay(h?.rainProb, '%')}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 7-day forecast */}
                    {(forecast?.daily ?? []).length > 0 ? (
                      <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 space-y-2">
                        <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                          תחזית ל-7 ימים קרובים
                        </h3>
                        <div className="divide-y divide-slate-100 dark:divide-[#1c352c]">
                          {(forecast?.daily ?? []).map((d, idx) => (
                            <div
                              key={`${d?.dateIso ?? idx}-${idx}`}
                              className="py-2.5 flex items-center justify-between text-xs gap-3"
                            >
                              <div className="font-bold text-slate-900 dark:text-white w-28">
                                {d?.dayNameHe || '--'}
                              </div>
                              <div className="text-slate-500 dark:text-slate-400 flex-1">
                                {d?.conditionHe || '--'}
                              </div>
                              <div className="text-sky-600 dark:text-sky-400 font-mono w-12 text-center">
                                {formatMetricDisplay(d?.rainProb, '%')}
                              </div>
                              <div className="font-mono font-bold tabular-nums text-slate-900 dark:text-white w-20 text-left">
                                {formatTempDisplay(d?.maxC)} /{' '}
                                <span className="text-slate-400">{formatTempDisplay(d?.minC)}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : Array.isArray(locationWeather?.daily) && locationWeather.daily.length > 0 ? (
                      <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 space-y-2">
                        <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                          תחזית לימים הקרובים · {effectiveDisplayLabel}
                        </h3>
                        <div className="divide-y divide-slate-100 dark:divide-[#1c352c]">
                          {locationWeather.daily.map((d, idx) => (
                            <div
                              key={d?.date || `lw-${idx}`}
                              className="py-2.5 flex items-center justify-between text-xs gap-3"
                            >
                              <div className="font-bold text-slate-900 dark:text-white w-28">
                                {d?.dayLabelHe || '--'}
                              </div>
                              <div className="text-slate-500 dark:text-slate-400 flex-1">
                                {d?.conditionHe || '--'}
                              </div>
                              <div className="font-mono font-bold tabular-nums text-slate-900 dark:text-white w-20 text-left">
                                {formatTempDisplay(d?.tempMax)} /{' '}
                                <span className="text-slate-400">{formatTempDisplay(d?.tempMin)}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </>
                );
              })()}
            </div>
            </ErrorBoundary>
          )}

          {/* 3. FULL LIVE MARKETS, STOCKS, FX & CRYPTO */}
          {activeTab === 'markets' && (
            <ErrorBoundary key="tab-markets" compact fallbackTitle="שגיאה זמנית בטעינת נתוני השווקים">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {marketsNote || 'מדדים מישראל ומהעולם, מט״ח וקריפטו'}
                </div>
                <button
                  type="button"
                  onClick={() => void loadMarkets(true)}
                  disabled={loadingMarkets}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#0f5e43] transition-colors disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingMarkets ? 'animate-spin' : ''}`} />
                  <span>רענן שערים</span>
                </button>
              </div>

              {markets.length === 0 ? (
                <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  {loadingMarkets
                    ? 'טוען שערי שוק ומדדים...'
                    : 'אין ציטוטי שוק זמינים כרגע. אפשר ללחוץ על רענן שערים.'}
                </div>
              ) : (
                <div className="space-y-5">
                  {groupedMarkets.indicesAndStocks.length > 0 && (
                    <section className="space-y-2.5">
                      <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
                        <span>מדדים ומניות · ישראל וגלובלי</span>
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {groupedMarkets.indicesAndStocks.map((q, idx) => renderMarketQuoteCard(q, idx))}
                      </div>
                    </section>
                  )}

                  {groupedMarkets.fx.length > 0 && (
                    <section className="space-y-2.5">
                      <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-[#c79236]" />
                        <span>מט״ח ושערי חליפין</span>
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {groupedMarkets.fx.map((q, idx) => renderMarketQuoteCard(q, idx))}
                      </div>
                    </section>
                  )}

                  {groupedMarkets.crypto.length > 0 && (
                    <section className="space-y-2.5">
                      <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                        <span>קריפטו</span>
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {groupedMarkets.crypto.map((q, idx) => renderMarketQuoteCard(q, idx))}
                      </div>
                    </section>
                  )}
                </div>
              )}
            </div>
            </ErrorBoundary>
          )}

          {/* 4. LIVE FLIGHT, NAVAL, SATELLITE RADARS & SPACEX COUNTDOWN */}
          {activeTab === 'radar' && (
            <ErrorBoundary key="tab-radar" compact fallbackTitle="שגיאה זמנית בטעינת המכ״מים ונתוני הטיסות">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { id: 'flight' as const, label: 'מכ״ם טיסות חי', icon: Plane },
                    { id: 'naval' as const, label: 'מכ״ם ימי וספינות', icon: Anchor },
                    { id: 'satellite' as const, label: 'מכ״ם לוויינים ו-ISS', icon: Satellite },
                    { id: 'spacex' as const, label: 'שיגור SpaceX חי', icon: Rocket },
                  ].map((r) => {
                    const Icon = r.icon;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setRadarMode(r.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                          radarMode === r.id
                            ? 'bg-cyan-600 text-white shadow-sm'
                            : 'bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{r.label}</span>
                      </button>
                    );
                  })}
                </div>
                {onJumpToFullHub && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onJumpToFullHub('radar');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0f5e43] dark:text-emerald-400 hover:underline"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>פתח את מתחם המכ״מים המלא</span>
                  </button>
                )}
              </div>

              {radarMode === 'flight' && (
                <div className="space-y-4">
                  {/* Airport Switcher + Same-Day Arrivals / Departures Toggle */}
                  <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="בחירת שדה תעופה">
                        {ISRAEL_AIRPORTS.map((ap) => {
                          const active = selectedAirport === ap.iata;
                          return (
                            <button
                              key={ap.iata}
                              type="button"
                              onClick={() => setSelectedAirport(ap.iata)}
                              onMouseEnter={() => void prefetchAirportBoardSnapshot(ap.iata, false)}
                              onFocus={() => void prefetchAirportBoardSnapshot(ap.iata, false)}
                              aria-pressed={active}
                              className={`h-8 px-3 rounded-xl text-xs font-extrabold transition-all ${
                                active
                                  ? 'bg-[#0f5e43] text-white shadow-xs'
                                  : 'bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                              }`}
                            >
                              {ap.labelHe}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-[#132922] p-0.5">
                          <button
                            type="button"
                            onClick={() => setBoardDirection('arrivals')}
                            aria-pressed={boardDirection === 'arrivals'}
                            className={`h-7 px-3 rounded-lg text-xs font-extrabold transition-colors ${
                              boardDirection === 'arrivals'
                                ? 'bg-cyan-600 text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            נחיתות
                          </button>
                          <button
                            type="button"
                            onClick={() => setBoardDirection('departures')}
                            aria-pressed={boardDirection === 'departures'}
                            className={`h-7 px-3 rounded-lg text-xs font-extrabold transition-colors ${
                              boardDirection === 'departures'
                                ? 'bg-cyan-600 text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            המראות
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => void loadAirportBoard(selectedAirport, true)}
                          disabled={loadingBoard}
                          aria-label="רענן לוח טיסות"
                          className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-[#132922] text-slate-600 dark:text-slate-200 hover:text-[#0f5e43] flex items-center justify-center transition-colors"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${loadingBoard ? 'animate-spin' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
                      {/* Same-Day Live Arrivals / Departures Table */}
                      <div className="xl:col-span-6 rounded-xl border border-[#e5ebe0] dark:border-[#1a342a] overflow-hidden flex flex-col bg-[#fafcf8] dark:bg-[#091814]">
                        <div className="px-3 py-2 bg-slate-50 dark:bg-[#0e221b] border-b border-[#e5ebe0] dark:border-[#1a342a] flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            {boardDirection === 'arrivals' ? 'לוח נחיתות היום' : 'לוח המראות היום'} · {activeAirportSpec.shortHe} ({activeAirportSpec.iata})
                          </span>
                          <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                            {airportBoard?.updatedAtHHMM
                              ? `עודכן ${airportBoard.updatedAtHHMM}`
                              : formatFreshnessHe(airportUpdatedAt) || 'מתעדכן ברקע'}
                          </span>
                        </div>

                        <div className="overflow-x-auto flex-1 max-h-[340px] overflow-y-auto">
                          <table className="w-full text-right text-xs">
                            <thead className="sticky top-0 bg-white dark:bg-[#0d1e19] text-[10.5px] text-slate-500 dark:text-slate-400 border-b border-[#e5ebe0] dark:border-[#1a342a]">
                              <tr>
                                <th className="py-2 px-2.5 font-bold">טיסה</th>
                                <th className="py-2 px-2.5 font-bold">
                                  {boardDirection === 'arrivals' ? 'מוצא' : 'יעד'}
                                </th>
                                <th className="py-2 px-2 font-bold">שעה</th>
                                <th className="py-2 px-2 font-bold">טרמינל</th>
                                <th className="py-2 px-2.5 font-bold">סטטוס</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#edf1e9] dark:divide-[#152d24]">
                              {activeBoardRows.map((row) => (
                                <tr
                                  key={row.id}
                                  className="hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 transition-colors"
                                >
                                  <td className="py-2 px-2.5 whitespace-nowrap">
                                    <div className="font-mono font-extrabold text-slate-900 dark:text-white">
                                      {row.flightNumber}
                                    </div>
                                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                      {row.airline}
                                    </div>
                                  </td>
                                  <td className="py-2 px-2.5">
                                    <div className="font-bold text-slate-800 dark:text-slate-100">
                                      {row.cityHe}
                                    </div>
                                    <div className="text-[10px] font-mono text-slate-400">
                                      {row.cityIata}
                                    </div>
                                  </td>
                                  <td className="py-2 px-2 font-mono tabular-nums whitespace-nowrap">
                                    <div className="font-bold text-slate-900 dark:text-white">
                                      {row.estimatedTime}
                                    </div>
                                    {row.estimatedTime !== row.scheduledTime && (
                                      <div className="text-[10px] line-through text-slate-400">
                                        {row.scheduledTime}
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-2 px-2 font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                    {row.terminal}
                                  </td>
                                  <td className="py-2 px-2.5 whitespace-nowrap">
                                    <span
                                      className={`inline-flex px-2 py-0.5 rounded-md text-[10.5px] font-extrabold ${
                                        row.statusKind === 'delayed'
                                          ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                          : row.statusKind === 'boarding'
                                            ? 'bg-cyan-500/15 text-cyan-800 dark:text-cyan-300'
                                            : row.statusKind === 'landed' || row.statusKind === 'departed'
                                              ? 'bg-slate-200/80 dark:bg-slate-700/60 text-slate-700 dark:text-slate-200'
                                              : 'bg-emerald-500/15 text-[#0f5e43] dark:text-emerald-300'
                                      }`}
                                    >
                                      {row.statusLabelHe}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                              {activeBoardRows.length === 0 && (
                                <tr>
                                  <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                                    {loadingBoard
                                      ? 'לוח הטיסות מתעדכן ברקע...'
                                      : 'אין טיסות מוצגות כרגע לשדה זה.'}
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* ADS-B Radar Map centered on selected airport */}
                      <div className="xl:col-span-6 rounded-xl overflow-hidden border border-cyan-500/30 bg-slate-950 min-h-[340px]">
                        <iframe
                          key={`${activeAirportSpec.iata}-radar`}
                          title={`מכ״ם טיסות חי סביב ${activeAirportSpec.labelHe}`}
                          src={`https://globe.adsbexchange.com/?lat=${activeAirportSpec.lat}&lon=${activeAirportSpec.lon}&zoom=${activeAirportSpec.radarZoom}`}
                          className="w-full h-[380px] border-0"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {radarMode === 'naval' && (
                <div className="rounded-2xl overflow-hidden border border-cyan-500/30 bg-slate-950">
                  <iframe
                    title="מכ״ם ימי חי בים התיכון ומפרץ אילת"
                    src="https://www.vesselfinder.com/aismap?zoom=7&lat=32.4&lon=34.5&names=true"
                    className="w-full h-[420px] border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}

              {radarMode === 'satellite' && (
                <div className="rounded-2xl overflow-hidden border border-indigo-500/30 bg-slate-950">
                  <iframe
                    title="מעקב לוויינים ותחנת החלל הבינלאומית"
                    src="https://isstracker.spaceflight.esa.int/"
                    className="w-full h-[420px] border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}

              {radarMode === 'spacex' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-gradient-to-l from-slate-950 via-[#0e1f2f] to-[#0a221c] text-white p-5 border border-cyan-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                        <Rocket className="w-4 h-4" />
                        <span>{nextLaunch.provider} · השיגור הקרוב לחלל</span>
                      </div>
                      <h3 className="text-lg font-extrabold">{nextLaunch.name}</h3>
                      <p className="text-xs text-slate-300 max-w-xl">{nextLaunch.missionSummary}</p>
                      <div className="text-[11px] text-amber-300">{nextLaunch.padLocation}</div>
                    </div>
                    <div className="rounded-2xl bg-white/10 border border-white/15 px-5 py-3 text-center shrink-0">
                      <div className="text-[10px] text-cyan-200 font-bold">ספירה לאחור לשיגור</div>
                      <div className="text-2xl font-mono font-extrabold tabular-nums text-white mt-0.5">
                        T- {countdownText}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl overflow-hidden border border-slate-800 bg-black w-full">
                    <ResilientYouTubeEmbed
                      channelId="UCtI0Hodo5o5dUb67FeUjDeA"
                      videoId="21X5lGlDOfg"
                      category="space"
                      title="שידור שיגור חלל חי / אחרון · SpaceX & NASA"
                      className="w-full"
                      iframeClassName="w-full aspect-video max-h-[380px] border-0"
                      showControlsStrip
                    />
                  </div>
                </div>
              )}
            </div>
            </ErrorBoundary>
          )}

          {/* 5. AUTONOMOUS LIVE GOOGLE DATA BROKER FEED */}
          {activeTab === 'broker' && (
            <ErrorBoundary key="tab-broker" compact fallbackTitle="שגיאה זמנית בטעינת פיד לייב מהעולם">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {BROKER_CATEGORY_CHIPS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setBrokerCat(c.id)}
                      onMouseEnter={() => void prefetchBrokerSnapshot(c.id, cityHe, false)}
                      onFocus={() => void prefetchBrokerSnapshot(c.id, cityHe, false)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                        brokerCat === c.id
                          ? 'bg-[#0f5e43] text-white'
                          : 'bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                      }`}
                    >
                      {c.labelHe}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void loadBroker(brokerCat, true)}
                  disabled={loadingBroker}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingBroker ? 'animate-spin' : ''}`} />
                  <span>רענן עכשיו</span>
                </button>
              </div>

              {brokerItems.length === 0 ? (
                <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] py-8 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
                  {loadingBroker
                    ? 'מרענן עדכונים חיים ברקע — התוצאות יוצגו מיד.'
                    : 'אין עדכונים להצגה בקטגוריה זו כרגע.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {brokerItems.map((item, idx) => (
                    <article
                      key={item?.id || `broker-${idx}`}
                      className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 flex flex-col justify-between gap-3 hover:shadow-md transition-shadow"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                BEAM_DOT[item?.beamColor] || 'bg-emerald-500'
                              }`}
                            />
                            <span>{item?.categoryLabelHe || 'עדכון'}</span>
                          </span>
                          <span className="text-slate-400">{item?.publishedHintHe || ''}</span>
                        </div>
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                          {item?.titleHe || '--'}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {item?.summaryHe || ''}
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-slate-100 dark:border-[#1c352c] flex items-center justify-between gap-2 text-xs">
                        <a
                          href={item?.sourceUrl || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#0f5e43] dark:text-emerald-400 hover:underline truncate"
                        >
                          <Flame className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{item?.sourceName || 'מקור'}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                        {onStartTopicFromHeadline && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onStartTopicFromHeadline(item?.titleHe || '', item?.sourceUrl || '');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#132922] hover:bg-emerald-100 dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-200 font-bold shrink-0"
                          >
                            <MessageSquarePlus className="w-3.5 h-3.5" />
                            <span>פתח דיון</span>
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
            </ErrorBoundary>
          )}
        </div>
      </div>
    </div>
  );
}
