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
import {
  ISRAEL_AIRPORTS,
  fetchAirportBoard,
  type AirportBoardResponse,
  type AirportIataCode,
  type FlightBoardDirection,
} from '../services/airportBoardService';

export type ElaborationTabId = 'calendar' | 'weather' | 'markets' | 'radar' | 'broker';

interface LiveElaborationModalProps {
  open: boolean;
  initialTab: ElaborationTabId;
  cityHe: string;
  coords: { lat: number; lng: number } | null;
  destLabelHe: string;
  destCoords: { lat: number; lng: number };
  onClose: () => void;
  onStartTopicFromHeadline?: (headline: string, url: string) => void;
  onJumpToFullHub?: (tab: ElaborationTabId) => void;
}

interface NextLaunchInfo {
  name: string;
  provider: string;
  netIso: string;
  padLocation: string;
  missionSummary: string;
  webcastUrl: string;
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

function buildCalendarMonthDays(year: number, monthIndex: number) {
  const firstDay = new Date(year, monthIndex, 1);
  const startDow = firstDay.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<{ day: number | null; isToday: boolean; isShabbat: boolean }> = [];
  const today = new Date();

  for (let i = 0; i < startDow; i += 1) {
    cells.push({ day: null, isToday: false, isShabbat: false });
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const dt = new Date(year, monthIndex, d);
    cells.push({
      day: d,
      isToday:
        dt.getDate() === today.getDate() &&
        dt.getMonth() === today.getMonth() &&
        dt.getFullYear() === today.getFullYear(),
      isShabbat: dt.getDay() === 6,
    });
  }
  return cells;
}

export function LiveElaborationModal({
  open,
  initialTab,
  cityHe,
  coords,
  destLabelHe,
  destCoords,
  onClose,
  onStartTopicFromHeadline,
  onJumpToFullHub,
}: LiveElaborationModalProps) {
  const [activeTab, setActiveTab] = useState<ElaborationTabId>(initialTab);
  const [radarMode, setRadarMode] = useState<'flight' | 'naval' | 'satellite' | 'spacex'>('flight');
  const [selectedAirport, setSelectedAirport] = useState<AirportIataCode>('TLV');
  const [boardDirection, setBoardDirection] = useState<FlightBoardDirection>('arrivals');
  const [airportBoard, setAirportBoard] = useState<AirportBoardResponse | null>(null);
  const [loadingBoard, setLoadingBoard] = useState(false);

  // Swipe-down-to-dismiss state for bottom-docked slide-up sheet
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [dragStartY, setDragStartY] = useState<number | null>(null);

  // Data states
  const [forecast, setForecast] = useState<BrokerForecastPayload | null>(null);
  const [loadingForecast, setLoadingForecast] = useState(false);

  const [markets, setMarkets] = useState<BrokerMarketQuote[]>([]);
  const [marketsNote, setMarketsNote] = useState('');
  const [loadingMarkets, setLoadingMarkets] = useState(false);

  const [brokerCat, setBrokerCat] = useState<BrokerCategory>('all');
  const [brokerItems, setBrokerItems] = useState<BrokerFeedItem[]>([]);
  const [loadingBroker, setLoadingBroker] = useState(false);

  const [nextLaunch, setNextLaunch] = useState<NextLaunchInfo>({
    name: 'SpaceX Falcon 9 · Starlink Mission',
    provider: 'SpaceX',
    netIso: new Date(Date.now() + 1000 * 60 * 60 * 14 + 1000 * 60 * 27).toISOString(),
    padLocation: 'Cape Canaveral / Vandenberg',
    missionSummary: 'שיגור משימת לוויינים למסלול נמוך כולל נחיתה אנכית של השלב הראשון.',
    webcastUrl: 'https://www.youtube.com/watch?v=21X5lGlDOfg',
  });
  const [countdownText, setCountdownText] = useState('14:27:00');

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

  const loadForecast = useCallback(async () => {
    setLoadingForecast(true);
    try {
      const qs = new URLSearchParams({
        city: cityHe || 'תל אביב-יפו',
        lat: String(coords?.lat ?? 32.0853),
        lng: String(coords?.lng ?? 34.7818),
        destLat: String(destCoords.lat),
        destLng: String(destCoords.lng),
        destLabel: destLabelHe,
      });
      const res = await fetch(`/api/broker/forecast?${qs.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as BrokerForecastPayload;
        if (data?.ok) setForecast(data);
      }
    } catch {
      // ignore transient error
    } finally {
      setLoadingForecast(false);
    }
  }, [cityHe, coords?.lat, coords?.lng, destCoords.lat, destCoords.lng, destLabelHe]);

  const loadMarkets = useCallback(async (force = false) => {
    setLoadingMarkets(true);
    try {
      const res = await fetch(`/api/broker/markets${force ? '?refresh=1' : ''}`);
      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          quotes?: BrokerMarketQuote[];
          noteHe?: string;
        };
        if (Array.isArray(data.quotes)) setMarkets(data.quotes);
        if (data.noteHe) setMarketsNote(data.noteHe);
      }
    } catch {
      // ignore
    } finally {
      setLoadingMarkets(false);
    }
  }, []);

  const loadBroker = useCallback(
    async (cat: BrokerCategory, force = false) => {
      setLoadingBroker(true);
      try {
        const qs = new URLSearchParams({
          category: cat,
          city: cityHe || 'תל אביב-יפו',
        });
        if (force) qs.set('refresh', '1');
        const res = await fetch(`/api/broker/live?${qs.toString()}`);
        if (res.ok) {
          const data = (await res.json()) as { items?: BrokerFeedItem[] };
          if (Array.isArray(data.items)) setBrokerItems(data.items);
        }
      } catch {
        // ignore
      } finally {
        setLoadingBroker(false);
      }
    },
    [cityHe],
  );

  // Fetch real next SpaceX/rocket launch via existing /api/geek-live endpoint
  const loadNextLaunch = useCallback(async () => {
    try {
      const res = await fetch('/api/geek-live');
      if (!res.ok) return;
      const data = (await res.json()) as {
        launches?: Array<{
          name?: string;
          provider?: string;
          net?: string;
          location?: string;
          mission?: string;
          webcastUrl?: string;
        }>;
      };
      const first = data.launches?.[0];
      if (first?.name && first?.net) {
        setNextLaunch({
          name: first.name,
          provider: first.provider || 'SpaceX',
          netIso: first.net,
          padLocation: first.location || 'אתר שיגור בינלאומי',
          missionSummary: first.mission || 'שיגור חי לחלל — עקבו אחרי הספירה לאחור.',
          webcastUrl:
            first.webcastUrl && first.webcastUrl.includes('youtube')
              ? first.webcastUrl
              : 'https://www.youtube.com/watch?v=21X5lGlDOfg',
        });
      }
    } catch {
      // fallback remains active
    }
  }, []);

  const loadAirportBoard = useCallback(async (iata: AirportIataCode) => {
    setLoadingBoard(true);
    try {
      const todayIso = new Date().toISOString().slice(0, 10);
      const data = await fetchAirportBoard(iata, todayIso);
      setAirportBoard(data);
    } finally {
      setLoadingBoard(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    if ((activeTab === 'weather' || activeTab === 'calendar') && !forecast) {
      void loadForecast();
    }
    if (activeTab === 'markets' && markets.length === 0) {
      void loadMarkets(false);
    }
    if (activeTab === 'broker') {
      void loadBroker(brokerCat, false);
    }
    if (activeTab === 'radar') {
      void loadNextLaunch();
      void loadAirportBoard(selectedAirport);
    }
  }, [
    open,
    activeTab,
    brokerCat,
    forecast,
    markets.length,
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

  const now = useMemo(() => new Date(), []);
  const monthLabelHe = useMemo(
    () =>
      new Intl.DateTimeFormat('he-IL', {
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Jerusalem',
      }).format(now),
    [now],
  );
  const calendarCells = useMemo(
    () => buildCalendarMonthDays(now.getFullYear(), now.getMonth()),
    [now],
  );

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
      className="fixed inset-x-0 top-0 bottom-[62px] md:bottom-[38px] z-40 bg-slate-950/38 backdrop-blur-[2px] flex items-end justify-center"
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
                  מרכז מידע חי ומורחב · {cityHe} והעולם
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  מעוגן לסרגל התחתון · החלק מטה או לחץ שוב על כפתור הסרגל לסגירה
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

          <div className="flex items-center gap-1.5 flex-wrap">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isAct = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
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
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* 1. CALENDAR & HOLIDAYS */}
          {activeTab === 'calendar' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-base font-extrabold text-slate-900 dark:text-white">
                      {monthLabelHe}
                    </div>
                    {forecast?.calendar.todayHebrewHe && (
                      <div className="text-xs font-semibold text-[#0f5e43] dark:text-emerald-400">
                        היום: {forecast.calendar.todayHebrewHe}
                      </div>
                    )}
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
                  <span>חגים ומועדים קרובים בישראל</span>
                </h3>
                <div className="space-y-2">
                  {(forecast?.calendar.upcomingHolidays || []).map((hol) => (
                    <div
                      key={hol.titleHe}
                      className="rounded-xl bg-[#f6f4ee] dark:bg-[#132922] px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {hol.titleHe}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {hol.dateHe}
                        </div>
                      </div>
                      <span className="text-xs font-mono font-bold text-[#0f5e43] dark:text-emerald-400 shrink-0">
                        {hol.daysUntil <= 0 ? 'עכשיו!' : `עוד ${hol.daysUntil} ימים`}
                      </span>
                    </div>
                  ))}
                  {loadingForecast && !forecast && (
                    <div className="text-xs text-slate-500 py-4 text-center">טוען לוח שנה עברי ולועזי...</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. FULL 7-DAY & HOURLY WEATHER FORECAST */}
          {activeTab === 'weather' && (
            <div className="space-y-4">
              {loadingForecast && !forecast ? (
                <div className="py-12 text-center text-sm text-slate-500">טוען תחזית מלאה ל-7 ימים...</div>
              ) : forecast ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2 rounded-2xl bg-gradient-to-l from-[#0f5e43] to-[#0a3c2b] text-white p-5 flex items-center justify-between gap-4 shadow-md">
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-emerald-200">{forecast.cityHe} · עכשיו</div>
                        <div className="text-4xl font-extrabold font-mono tabular-nums">
                          {forecast.current.tempC}°C
                        </div>
                        <div className="text-sm font-bold text-amber-300">{forecast.current.conditionHe}</div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-xs bg-white/10 rounded-2xl p-3.5">
                        <div className="flex items-center gap-1.5">
                          <Droplets className="w-4 h-4 text-sky-300" />
                          <span>לחות {forecast.current.humidity}%</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Wind className="w-4 h-4 text-emerald-200" />
                          <span>רוח {forecast.current.windKmh} קמ״ש</span>
                        </div>
                        <div className="col-span-2 text-emerald-100/90">
                          מרגיש כמו {forecast.current.feelsLikeC}°C
                        </div>
                      </div>
                    </div>

                    {forecast.destCurrent && (
                      <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-5 flex flex-col justify-between">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Globe className="w-3.5 h-3.5 text-[#c79236]" />
                            {forecast.destCurrent.labelHe}
                          </span>
                          <span>יעד טיול</span>
                        </div>
                        <div className="text-3xl font-extrabold font-mono text-slate-900 dark:text-white my-2">
                          {forecast.destCurrent.tempC}°C
                        </div>
                        <div className="text-xs font-semibold text-[#0f5e43] dark:text-emerald-400">
                          {forecast.destCurrent.conditionHe}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Hourly strip */}
                  <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 space-y-2.5">
                    <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                      תחזית שעתית להמשך היום
                    </h3>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {forecast.hourly.map((h) => (
                        <div
                          key={h.hour}
                          className="rounded-xl bg-[#f6f4ee] dark:bg-[#132922] p-2.5 text-center space-y-1"
                        >
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{h.hour}</div>
                          <div className="text-base font-extrabold font-mono text-slate-900 dark:text-white">
                            {h.tempC}°
                          </div>
                          <div className="text-[10px] text-sky-600 dark:text-sky-400 inline-flex items-center gap-0.5">
                            <CloudRain className="w-3 h-3" />
                            <span>{h.rainProb}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 7-day forecast */}
                  <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 space-y-2">
                    <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                      תחזית ל-7 ימים קרובים
                    </h3>
                    <div className="divide-y divide-slate-100 dark:divide-[#1c352c]">
                      {forecast.daily.map((d) => (
                        <div key={d.dateIso} className="py-2.5 flex items-center justify-between text-xs gap-3">
                          <div className="font-bold text-slate-900 dark:text-white w-28">{d.dayNameHe}</div>
                          <div className="text-slate-500 dark:text-slate-400 flex-1">{d.conditionHe}</div>
                          <div className="text-sky-600 dark:text-sky-400 font-mono w-12 text-center">
                            {d.rainProb}%
                          </div>
                          <div className="font-mono font-bold tabular-nums text-slate-900 dark:text-white w-20 text-left">
                            {d.maxC}° / <span className="text-slate-400">{d.minC}°</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          )}

          {/* 3. FULL LIVE MARKETS, STOCKS, FX & CRYPTO */}
          {activeTab === 'markets' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs text-slate-500 dark:text-slate-400">{marketsNote}</div>
                <button
                  type="button"
                  onClick={() => void loadMarkets(true)}
                  disabled={loadingMarkets}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-400"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingMarkets ? 'animate-spin' : ''}`} />
                  <span>רענן שערים</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {markets.map((q) => {
                  const up = q.changePct >= 0;
                  return (
                    <div
                      key={q.symbol}
                      className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {q.nameHe}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">{q.symbol}</div>
                      </div>
                      <div className="text-left">
                        <div className="text-base font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                          {q.priceDisplay}
                        </div>
                        <div
                          className={`text-xs font-mono font-bold inline-flex items-center gap-0.5 ${
                            up ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                          <span>
                            {up ? '+' : ''}
                            {q.changePct.toFixed(2)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. LIVE FLIGHT, NAVAL, SATELLITE RADARS & SPACEX COUNTDOWN */}
          {activeTab === 'radar' && (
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
                          onClick={() => void loadAirportBoard(selectedAirport)}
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
                          <span className="font-mono text-slate-500 dark:text-slate-400">
                            {airportBoard?.updatedAtHHMM ? `עודכן ${airportBoard.updatedAtHHMM}` : 'טוען...'}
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
                                  <td colSpan={5} className="py-8 text-center text-slate-500">
                                    טוען נתוני טיסות...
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
          )}

          {/* 5. AUTONOMOUS LIVE GOOGLE DATA BROKER FEED */}
          {activeTab === 'broker' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {BROKER_CATEGORY_CHIPS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setBrokerCat(c.id)}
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

              {loadingBroker && brokerItems.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  אוסף עדכונים חיים מכל המקורות ברשת...
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {brokerItems.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 flex flex-col justify-between gap-3 hover:shadow-md transition-shadow"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200">
                            <span className={`w-2 h-2 rounded-full ${BEAM_DOT[item.beamColor]}`} />
                            <span>{item.categoryLabelHe}</span>
                          </span>
                          <span className="text-slate-400">{item.publishedHintHe}</span>
                        </div>
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                          {item.titleHe}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {item.summaryHe}
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-slate-100 dark:border-[#1c352c] flex items-center justify-between gap-2 text-xs">
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#0f5e43] dark:text-emerald-400 hover:underline truncate"
                        >
                          <Flame className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{item.sourceName}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                        {onStartTopicFromHeadline && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onStartTopicFromHeadline(item.titleHe, item.sourceUrl);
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
          )}
        </div>
      </div>
    </div>
  );
}
