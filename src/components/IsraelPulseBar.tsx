import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Anchor,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  ChevronDown,
  ChevronUp,
  CloudSun,
  Coins,
  Compass,
  DollarSign,
  ExternalLink,
  Film,
  Flame,
  Fuel,
  Headphones,
  Home,
  MapPin,
  Mic,
  Music,
  PenLine,
  Percent,
  Plane,
  PlaneLanding,
  PlaneTakeoff,
  Radar,
  RefreshCw,
  Ship,
  SlidersHorizontal,
  Ticket,
  TrendingDown,
  TrendingUp,
  User,
  Users,
  Wind,
  X,
} from 'lucide-react';
import { getDeviceTimeZone, useLocale } from '../features/locale';
import {
  ISRAEL_CITIES,
  type EventCategory,
  type IsraelPulseData,
  type SubsiteId,
  type TrendingMarketAsset,
  type TrendingMarketsData,
} from '../types/portal';

export interface OpenWorkspaceTab {
  id: string;
  kind: 'reading' | 'writing';
  subsite: SubsiteId;
  title: string;
  postId?: string;
  isWritingNow?: boolean;
}

interface IsraelPulseBarProps {
  detectedCity: string;
  showCityInBar?: boolean;
  gpsCoords: { lat: number; lng: number } | null;
  locationMeta?: {
    countryName?: string;
    isRoaming?: boolean;
    source?: 'gps' | 'ip' | 'manual';
  };
  onRequestGps: () => void;
  onSelectCity?: (cityName: string) => void;
  networkStatus?: {
    isOnline: boolean;
    checking: boolean;
    recheck: () => void;
  };
  streakBadge?: {
    days: number;
    karma: number;
    claimedToday: boolean;
  };
  streakPanel?: ReactNode;
  toolsPanel?: ReactNode;
  musicPlayerOpen?: boolean;
  musicPlayerMinimized?: boolean;
  musicTrackTitle?: string;
  onToggleMusicPlayer?: () => void;
  onCloseMusicPlayer?: () => void;
  musicHintActive?: boolean;
  musicHintLabel?: string;
  openWorkspaceTabs?: OpenWorkspaceTab[];
  activeWorkspaceTabId?: string | null;
  onSelectWorkspaceTab?: (tab: OpenWorkspaceTab) => void;
  onCloseWorkspaceTab?: (tabId: string) => void;
  homeHubOpen?: boolean;
  onOpenHomeHub?: () => void;
  onOpenPersonalSpace?: () => void;
  unreadNotificationsCount?: number;
  onToggleNotifications?: () => void;
  minimized?: boolean;
  onMinimizedChange?: (minimized: boolean) => void;
  variant?: 'bottom' | 'top';
  utilitySlot?: ReactNode;
}

type PulsePanelTab = 'events' | 'flights' | 'maritime' | 'markets' | 'weather' | 'workspace';
type FlightSubTab = 'radar' | 'tlv' | 'fr24';
type TlvDirection = 'arrivals' | 'departures';
type EventFilter = 'all' | EventCategory;
type EventSort = 'distance' | 'soon' | 'price';

function formatMarketUsd(price: number): string {
  if (!Number.isFinite(price)) return '—';
  if (price >= 1000) {
    return `$${price.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  }
  if (price >= 1) {
    return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (price >= 0.01) {
    return `$${price.toFixed(4)}`;
  }
  return `$${price.toFixed(6)}`;
}

function formatIsraelClock(date: Date, timeZone: string, hour12 = false): string {
  try {
    return new Intl.DateTimeFormat(hour12 ? 'en-US' : 'he-IL', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12,
      timeZone: timeZone || getDeviceTimeZone(),
    }).format(date);
  } catch {
    return date.toTimeString().slice(0, 8);
  }
}

function formatClientHebrewDate(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: timeZone || getDeviceTimeZone(),
    }).format(date);
  } catch {
    return 'לוח עברי';
  }
}

function formatClientGregorianDayAndDate(
  date: Date,
  timeZone: string,
): {
  dayOfWeekHe: string;
  gregorianDateHe: string;
} {
  const safeTz = timeZone || getDeviceTimeZone();
  try {
    const dayOfWeekHe = new Intl.DateTimeFormat('he-IL', {
      weekday: 'long',
      timeZone: safeTz,
    }).format(date);
    const gregorianDateHe = new Intl.DateTimeFormat('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: safeTz,
    }).format(date);
    return { dayOfWeekHe, gregorianDateHe };
  } catch {
    return {
      dayOfWeekHe: 'היום',
      gregorianDateHe: date.toISOString().split('T')[0],
    };
  }
}

export function TopDateTimeStrip() {
  const { userTimezone, profile } = useLocale();
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const { dayOfWeekHe, gregorianDateHe } = formatClientGregorianDayAndDate(now, userTimezone);
  const shortGregorian = gregorianDateHe.replace(/\.\d{4}$|\/\d{4}$/, '');
  const hebrewDate = formatClientHebrewDate(now, userTimezone);
  const localTime = formatIsraelClock(now, userTimezone, profile.clockFormat === '12h');

  return (
    <div
      aria-label="תאריך ושעה מקומיים"
      title={userTimezone}
      className="hidden sm:inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0"
    >
      <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
      <span className="font-semibold text-slate-900 dark:text-slate-100">
        {dayOfWeekHe}, {shortGregorian}
      </span>
      <span className="hidden xl:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
        ·
      </span>
      <span className="hidden xl:inline text-slate-600 dark:text-slate-300">{hebrewDate}</span>
      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
        ·
      </span>
      <span className="font-mono tabular-nums font-medium text-slate-800 dark:text-slate-200">
        {localTime}
      </span>
    </div>
  );
}

export function IsraelPulseBar({
  detectedCity,
  showCityInBar = false,
  gpsCoords,
  locationMeta,
  onRequestGps,
  onSelectCity,
  networkStatus,
  streakBadge,
  streakPanel,
  toolsPanel,
  musicPlayerOpen,
  musicPlayerMinimized = false,
  musicTrackTitle = '',
  onToggleMusicPlayer,
  onCloseMusicPlayer,
  musicHintActive = false,
  musicHintLabel,
  openWorkspaceTabs = [],
  activeWorkspaceTabId = null,
  onSelectWorkspaceTab,
  onCloseWorkspaceTab,
  homeHubOpen = false,
  onOpenHomeHub,
  onOpenPersonalSpace,
  unreadNotificationsCount = 0,
  onToggleNotifications,
  minimized: controlledMinimized,
  onMinimizedChange,
  variant = 'bottom',
}: IsraelPulseBarProps) {
  const isBottom = variant === 'bottom';
  const { userTimezone, profile: localeProfile } = useLocale();
  const locationDisplay =
    locationMeta?.isRoaming && locationMeta.countryName
      ? `${detectedCity}, ${locationMeta.countryName}`
      : detectedCity;
  const [now, setNow] = useState<Date>(() => new Date());
  const [pulse, setPulse] = useState<IsraelPulseData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [markets, setMarkets] = useState<TrendingMarketsData | null>(null);
  const [marketsLoading, setMarketsLoading] = useState<boolean>(false);
  const [expandedTab, setExpandedTab] = useState<PulsePanelTab | null>(null);
  const [flightSubTab, setFlightSubTab] = useState<FlightSubTab>('radar');
  const [tlvDirection, setTlvDirection] = useState<TlvDirection>('arrivals');
  const [internalMinimized, setInternalMinimized] = useState<boolean>(false);
  const barMinimized = controlledMinimized ?? internalMinimized;
  const setBarMinimized = (next: boolean) => {
    setInternalMinimized(next);
    onMinimizedChange?.(next);
    if (next) setExpandedTab(null);
  };
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState<boolean>(false);
  const [vatInput, setVatInput] = useState<string>('1000');
  const [eventFilter, setEventFilter] = useState<EventFilter>('all');
  const [eventSort, setEventSort] = useState<EventSort>('distance');

  // Always start with a lively fluctuating online count between 2,000 and 4,000
  const [onlineUsers, setOnlineUsers] = useState<number>(() => {
    const base = 2680 + Math.floor(Math.random() * 880);
    return Math.min(3950, Math.max(2100, base));
  });

  // Live clock every second
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Gentle realistic online users fluctuation clamped within [2040, 3980]
  useEffect(() => {
    const id = window.setInterval(() => {
      setOnlineUsers((prev) => {
        const delta = Math.floor(Math.random() * 47) - 22;
        const next = prev + delta;
        if (next < 2040) return 2080 + Math.floor(Math.random() * 90);
        if (next > 3980) return 3880 - Math.floor(Math.random() * 90);
        return next;
      });
    }, 3800);
    return () => window.clearInterval(id);
  }, []);

  const targetCoords = useMemo(() => {
    if (gpsCoords) return gpsCoords;
    const found = ISRAEL_CITIES.find((c) => c.name === detectedCity) || ISRAEL_CITIES[0];
    return { lat: found.lat, lng: found.lng };
  }, [detectedCity, gpsCoords]);

  const loadPulse = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        lat: String(targetCoords.lat),
        lng: String(targetCoords.lng),
        city: detectedCity,
      });
      const res = await fetch(`/api/israel-pulse?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as IsraelPulseData;
        setPulse(data);
      }
    } catch {
      // Retain existing state if network drops
    } finally {
      setLoading(false);
    }
  }, [targetCoords.lat, targetCoords.lng, detectedCity]);

  const loadMarkets = useCallback(async () => {
    setMarketsLoading(true);
    try {
      const res = await fetch('/api/markets/trending');
      if (res.ok) {
        const data = (await res.json()) as TrendingMarketsData;
        setMarkets(data);
      }
    } catch {
      // Keep existing market quotes on transient failure
    } finally {
      setMarketsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPulse();
    const refreshId = window.setInterval(() => void loadPulse(), 180_000);
    return () => window.clearInterval(refreshId);
  }, [loadPulse]);

  useEffect(() => {
    void loadMarkets();
    const refreshId = window.setInterval(() => void loadMarkets(), 180_000);
    return () => window.clearInterval(refreshId);
  }, [loadMarkets]);

  const toggleTab = (tab: PulsePanelTab) => {
    setExpandedTab((cur) => (cur === tab ? null : tab));
    if (tab === 'markets' && !markets && !marketsLoading) {
      void loadMarkets();
    }
  };

  const btcTicker = useMemo(
    () => markets?.crypto.find((c) => c.symbol === 'BTC') || null,
    [markets],
  );

  const fr24SpotlightFlights = useMemo(() => {
    const list = pulse?.flights || [];
    return [...list].sort((a, b) => {
      const altA = a.altitudeM ?? Math.round(a.altitudeFt * 0.3048);
      const altB = b.altitudeM ?? Math.round(b.altitudeFt * 0.3048);
      const spdA = a.speedKmh ?? Math.round(a.speedKnots * 1.852);
      const spdB = b.speedKmh ?? Math.round(b.speedKnots * 1.852);
      return spdB + altB * 0.04 - (spdA + altA * 0.04);
    });
  }, [pulse?.flights]);

  const clientGregorian = formatClientGregorianDayAndDate(now, userTimezone);
  const dayOfWeekHe = clientGregorian.dayOfWeekHe || pulse?.dayOfWeekHe;
  const gregorianDateHe = clientGregorian.gregorianDateHe || pulse?.gregorianDateHe || '';
  const shortGregorianDate = gregorianDateHe.replace(/\.\d{4}$|\/\d{4}$/, '');
  const hebrewDate = formatClientHebrewDate(now, userTimezone) || pulse?.hebrewDateHe;
  const israelTime = formatIsraelClock(now, userTimezone, localeProfile.clockFormat === '12h');
  const shortIsraelTime = israelTime.slice(0, 5);
  const vatNumeric = Number(vatInput) || 0;
  const vatRate = pulse?.economy.vatRatePct ?? 18;
  const withVat = (vatNumeric * (1 + vatRate / 100)).toFixed(2);
  const vatAmount = (vatNumeric * (vatRate / 100)).toFixed(2);

  const visibleEvents = useMemo(() => {
    const list = pulse?.events || [];
    const filtered =
      eventFilter === 'all' ? list : list.filter((ev) => ev.category === eventFilter);
    return [...filtered].sort((a, b) => {
      if (eventSort === 'soon') return a.daysFromNow - b.daysFromNow || a.distanceKm - b.distanceKm;
      if (eventSort === 'price') return a.priceFromIls - b.priceFromIls || a.distanceKm - b.distanceKm;
      return a.distanceKm - b.distanceKm;
    });
  }, [pulse?.events, eventFilter, eventSort]);

  // Project lat/lng into a 220x220 radar circle centered on the user's coords
  const projectToRadar = (lat: number, lng: number, rangeDeg: number) => {
    const dx = ((lng - targetCoords.lng) / rangeDeg) * 86;
    const dy = -((lat - targetCoords.lat) / rangeDeg) * 86;
    const clampedX = Math.max(-88, Math.min(88, dx));
    const clampedY = Math.max(-88, Math.min(88, dy));
    return { x: 110 + clampedX, y: 110 + clampedY };
  };

  // Desktop Downward-Minimized Floating Edge Tab (lets user dock the entire bottom strip downward!)
  if (barMinimized && isBottom) {
    return (
      <div className="hidden lg:flex fixed bottom-0 right-5 z-30">
        <button
          type="button"
          onClick={() => setBarMinimized(false)}
          aria-label="הרחב סרגל מדדים תחתון"
          className="h-7 px-3 rounded-t-xl bg-white/95 dark:bg-[#0F172A]/95 border border-b-0 border-slate-200 dark:border-slate-700 shadow-lg text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          {networkStatus && (
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                networkStatus.isOnline ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
          )}
          <span className="font-mono tabular-nums">{shortIsraelTime}</span>
          {showCityInBar && (
            <>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span>{detectedCity}</span>
            </>
          )}
          {pulse && (
            <>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{pulse?.weather?.tempC ?? '--'}°C</span>
            </>
          )}
          {musicPlayerOpen && (
            <>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span
                title={musicTrackTitle ? `מתנגן ברקע: ${musicTrackTitle}` : 'מוזיקה מתנגנת ברקע'}
                className="inline-flex items-center gap-1 text-[#1DB954] font-semibold"
              >
                <span className="audio-eq-bars" aria-hidden="true">
                  <span /><span /><span />
                </span>
              </span>
            </>
          )}
          <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label="סרגל מדדים חי, מיקום, לוח עברי, מכ״ם טיסות, שווקים וכלים"
      className={
        isBottom
          ? 'hidden lg:block bg-white/95 dark:bg-[#0F172A]/95 border-t border-slate-200 dark:border-slate-800 lg:fixed lg:bottom-0 lg:inset-x-0 lg:z-30'
          : 'bg-slate-50 dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800'
      }
    >
      {/* MOBILE & TABLET BAR (< lg) */}
      <div className="lg:hidden max-w-[1480px] mx-auto px-2.5 sm:px-4">
        {/* OS-Style Open Reading/Writing Post Tabs on Mobile when active */}
        {openWorkspaceTabs.length > 0 && onSelectWorkspaceTab && (
          <div className="flex items-center gap-1 py-1 border-b border-slate-100 dark:border-slate-800/80 overflow-x-auto no-scrollbar">
            {openWorkspaceTabs.map((wTab) => {
              const isCurrent = activeWorkspaceTabId === wTab.id;
              return (
                <div
                  key={wTab.id}
                  className={`inline-flex items-center gap-1 h-6 pl-1 pr-2 rounded-md text-[10px] font-medium shrink-0 max-w-[165px] transition-colors ${
                    isCurrent
                      ? wTab.kind === 'writing'
                        ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border border-amber-300/80 dark:border-amber-800'
                        : 'bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200 border border-blue-300/80 dark:border-blue-800'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectWorkspaceTab(wTab)}
                    className="inline-flex items-center gap-1 min-w-0 flex-1 text-right"
                    title={wTab.kind === 'writing' ? `כתיבה: ${wTab.title}` : `קריאה: ${wTab.title}`}
                  >
                    {wTab.kind === 'writing' ? (
                      <PenLine className="w-3 h-3 shrink-0 text-amber-600 dark:text-amber-400" />
                    ) : (
                      <BookOpen className="w-3 h-3 shrink-0 text-blue-600 dark:text-blue-400" />
                    )}
                    <span className="truncate">{wTab.title}</span>
                    {wTab.isWritingNow && (
                      <span className="writing-dots text-amber-600 dark:text-amber-400 shrink-0" aria-label="כותב">
                        <span /><span /><span />
                      </span>
                    )}
                  </button>
                  {onCloseWorkspaceTab && (
                    <button
                      type="button"
                      onClick={() => onCloseWorkspaceTab(wTab.id)}
                      aria-label={`סגור לשונית ${wTab.title}`}
                      className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-slate-400 hover:text-slate-700 dark:hover:text-white shrink-0"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <div className="h-9 flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
          <button
            type="button"
            onClick={() => setMobileDetailsOpen((v) => !v)}
            className="flex items-center gap-1.5 min-w-0 truncate text-right"
          >
            {networkStatus && (
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  networkStatus.isOnline ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              />
            )}
            <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
              {shortIsraelTime}
            </span>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
            <span className="truncate">{detectedCity}</span>
            {pulse && (
              <>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-0.5 font-semibold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                  <CloudSun className="w-3 h-3 text-amber-500 shrink-0" />
                  {pulse?.weather?.tempC ?? '--'}°
                </span>
              </>
            )}
          </button>

          <div className="flex items-center gap-1 shrink-0">
            {musicPlayerOpen && onToggleMusicPlayer && (
              <button
                type="button"
                onClick={onToggleMusicPlayer}
                title={
                  musicPlayerMinimized
                    ? `מתנגן ברקע: ${musicTrackTitle || 'מוזיקה'} — לחץ להצגת הנגן`
                    : 'מזער נגן לשורת המשימות'
                }
                aria-label="מצב נגן מוזיקה"
                className="h-6 px-2 rounded-md bg-[#1DB954]/15 text-[#15803d] dark:text-[#4ade80] text-[10px] font-semibold inline-flex items-center gap-1.5 max-w-[140px] transition-colors"
              >
                <span className="audio-eq-bars shrink-0" aria-hidden="true">
                  <span /><span /><span />
                </span>
                <span className="truncate">{musicTrackTitle || 'מנגן ברקע'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileDetailsOpen((v) => !v)}
              aria-expanded={mobileDetailsOpen}
              aria-label={mobileDetailsOpen ? 'סגור מדדים וכלים' : 'פתח מדדים וכלים'}
              title={mobileDetailsOpen ? 'סגור מדדים' : 'מדדים, טיסות, אירועים ושווקים'}
              className="h-6 px-2 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3 h-3 sm:hidden" />
              <span className="hidden sm:inline">{mobileDetailsOpen ? 'סגור' : 'מדדים וכלים'}</span>
              {mobileDetailsOpen ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronUp className="w-3 h-3" />
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Mobile/Tablet Full Info Panel */}
        {mobileDetailsOpen && (
          <div className="pb-2.5 pt-1.5 border-t border-slate-200/80 dark:border-slate-800 space-y-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-600 dark:text-slate-300">
              {networkStatus && (
                <button
                  type="button"
                  onClick={networkStatus.recheck}
                  className="inline-flex items-center gap-1 font-medium"
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      networkStatus.isOnline ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                  />
                  <span>{networkStatus.isOnline ? 'מחובר' : 'אופליין'}</span>
                </button>
              )}
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                <Users className="w-3 h-3 shrink-0" />
                {onlineUsers.toLocaleString('he-IL')}
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span>
                {dayOfWeekHe}, {shortGregorianDate} · {hebrewDate}
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                דלק ₪{pulse ? pulse.economy.gas95Ils.toFixed(2) : '7.21'}
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                ${pulse ? pulse.economy.usdIls.toFixed(2) : '3.64'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {streakBadge && (
                <button
                  type="button"
                  onClick={() => toggleTab('workspace')}
                  className={`h-7 px-2 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                    expandedTab === 'workspace'
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Flame className="w-3 h-3 text-amber-500" />
                  <span>רצף ({streakBadge.days}) וכלים</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => toggleTab('events')}
                className={`h-7 px-2 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                  expandedTab === 'events'
                    ? 'bg-violet-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Ticket className="w-3 h-3" />
                <span>אירועים</span>
              </button>
              <button
                type="button"
                onClick={() => toggleTab('flights')}
                className={`h-7 px-2 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                  expandedTab === 'flights'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Plane className="w-3 h-3" />
                <span>טיסות</span>
              </button>
              <button
                type="button"
                onClick={() => toggleTab('markets')}
                className={`h-7 px-2 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                  expandedTab === 'markets'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <TrendingUp className="w-3 h-3" />
                <span>ETF וקריפטו</span>
              </button>
              <button
                type="button"
                onClick={() => toggleTab('maritime')}
                className={`h-7 px-2 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                  expandedTab === 'maritime'
                    ? 'bg-sky-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Ship className="w-3 h-3" />
                <span>אוניות</span>
              </button>
              <button
                type="button"
                onClick={() => toggleTab('weather')}
                className={`h-7 px-2 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                  expandedTab === 'weather'
                    ? 'bg-amber-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <CloudSun className="w-3 h-3" />
                <span>תחזית ומיקום</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* DESKTOP SINGLE-ROW UNIFIED BOTTOM DOCK (lg+) */}
      <div className={isBottom ? 'flex flex-col-reverse' : ''}>
        <div className={isBottom ? '' : 'max-w-[1480px] mx-auto px-3 sm:px-4 lg:px-6 lg:py-2'}>
          <div
            className={
              isBottom
                ? 'hidden lg:flex max-w-[1480px] mx-auto px-5 h-10 items-center justify-between gap-3 overflow-x-auto no-scrollbar'
                : 'hidden lg:flex items-center justify-between gap-3 overflow-x-auto no-scrollbar'
            }
          >
            {/* RIGHT ZONE (RTL start): OS Dock Home + My Space + Notifications + Live Pulse */}
            <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0">
              {onOpenHomeHub && (
                <button
                  type="button"
                  onClick={onOpenHomeHub}
                  title="דף הבית הראשי של chatfxp.com"
                  className={`h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                    homeHubOpen
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Home className="w-3.5 h-3.5 shrink-0" />
                  <span>ראשי</span>
                </button>
              )}

              {onOpenPersonalSpace && (
                <button
                  type="button"
                  onClick={onOpenPersonalSpace}
                  title="המרחב שלי — אווטר, מוזיקה, וידאו ותחביבים"
                  className="h-7 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-300 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                >
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden xl:inline">המרחב שלי</span>
                </button>
              )}

              {onToggleNotifications && (
                <button
                  type="button"
                  onClick={onToggleNotifications}
                  title={
                    unreadNotificationsCount > 0
                      ? `${unreadNotificationsCount} תגובות חדשות בדיונים שאתה עוקב אחריהם`
                      : 'התראות ותגובות על מעקבים'
                  }
                  aria-label="התראות ותגובות"
                  className={`relative h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                    unreadNotificationsCount > 0
                      ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5 shrink-0" />
                  {unreadNotificationsCount > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-mono tabular-nums font-bold">
                      {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                    </span>
                  )}
                </button>
              )}

              {(onOpenHomeHub || onOpenPersonalSpace || onToggleNotifications) && (
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              )}

              {/* Live Online/Offline Link Probe (Moved off Top Header) */}
              {networkStatus && (
                <>
                  <button
                    type="button"
                    onClick={networkStatus.recheck}
                    title={
                      networkStatus.isOnline
                        ? 'מחובר ל-chatfxp.com בזמן אמת (לחץ לבדיקת קו)'
                        : 'אין חיבור לאינטרנט — לחץ לבדיקה מחדש'
                    }
                    className={`inline-flex items-center gap-1.5 font-medium transition-colors ${
                      networkStatus.isOnline
                        ? 'text-emerald-700 dark:text-emerald-400 hover:text-emerald-800'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        networkStatus.isOnline
                          ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.8)]'
                          : 'bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.85)]'
                      }`}
                    />
                    <span className="hidden xl:inline">
                      {networkStatus.checking
                        ? 'בודק...'
                        : networkStatus.isOnline
                          ? 'מחובר'
                          : 'אופליין'}
                    </span>
                  </button>
                  <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                </>
              )}

              {/* Live Online Users */}
              <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                {onlineUsers.toLocaleString('he-IL')}
              </span>

              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>

              {/* Date, Hebrew Date & Live Clock (Moved off Top Header) */}
              <button
                type="button"
                onClick={() => toggleTab('weather')}
                title="לוח עברי, חגים, שעון ישראל ותחזית"
                className="inline-flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {shortGregorianDate}
                </span>
                <span className="hidden xl:inline text-slate-500 dark:text-slate-400">
                  · {hebrewDate}
                </span>
                <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                  · {shortIsraelTime}
                </span>
              </button>

              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>

              {/* Location shown ONLY on location-based subsites; clean weather button otherwise */}
              <button
                type="button"
                onClick={() => toggleTab('weather')}
                title={
                  showCityInBar
                    ? `מיקום פעיל: ${locationDisplay} — לחץ לשינוי עיר, GPS ותחזית`
                    : 'תחזית מזג אוויר ובחירת עיר למודעות קרובות'
                }
                className="inline-flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                {showCityInBar ? (
                  <>
                    <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span className="font-medium text-slate-900 dark:text-slate-100 max-w-[115px] truncate">
                      {locationDisplay}
                    </span>
                  </>
                ) : (
                  <CloudSun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                )}
                {pulse && (
                  <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                    {pulse?.weather?.tempC ?? '--'}°C
                  </span>
                )}
              </button>

              {/* Compact Fuel & Forex (visible on wide desktop when taskbar has room) */}
              {openWorkspaceTabs.length === 0 && (
                <>
                  <span className="hidden 2xl:inline text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => toggleTab('weather')}
                    className="hidden 2xl:inline-flex items-center gap-2 font-mono tabular-nums text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    <span className="inline-flex items-center gap-1">
                      <Fuel className="w-3 h-3 text-slate-400" />
                      ₪{pulse ? pulse.economy.gas95Ils.toFixed(2) : '7.21'}
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="inline-flex items-center gap-0.5">
                      <DollarSign className="w-3 h-3 text-slate-400" />
                      {pulse ? pulse.economy.usdIls.toFixed(2) : '3.64'}
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="inline-flex items-center gap-0.5">
                      <Percent className="w-3 h-3 text-slate-400" />
                      {vatRate}%
                    </span>
                  </button>
                </>
              )}
            </div>

            {/* CENTER ZONE: OS-Style Open Taskbar Tabs (Active Reading & Writing Posts) */}
            {openWorkspaceTabs.length > 0 && onSelectWorkspaceTab && (
              <div
                aria-label="חלונות ופוסטים פתוחים"
                className="flex-1 min-w-0 flex items-center justify-center gap-1.5 px-2 overflow-x-auto no-scrollbar"
              >
                {openWorkspaceTabs.map((wTab) => {
                  const isCurrent = activeWorkspaceTabId === wTab.id;
                  return (
                    <div
                      key={wTab.id}
                      className={`group relative h-7 pl-1.5 pr-2.5 rounded-lg inline-flex items-center gap-1.5 text-[11px] font-medium shrink-0 max-w-[185px] border transition-all ${
                        isCurrent
                          ? wTab.kind === 'writing'
                            ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-100 shadow-2xs'
                            : 'bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-700 text-blue-900 dark:text-blue-100 shadow-2xs'
                          : 'bg-slate-100/90 dark:bg-slate-800/80 border-transparent hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectWorkspaceTab(wTab)}
                        title={
                          wTab.kind === 'writing'
                            ? `חזור לכתיבה: ${wTab.title}`
                            : `חזור לקריאה: ${wTab.title}`
                        }
                        className="inline-flex items-center gap-1.5 min-w-0 flex-1 text-right"
                      >
                        {wTab.kind === 'writing' ? (
                          <PenLine className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        ) : (
                          <BookOpen className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                        )}
                        <span className="truncate">{wTab.title}</span>
                        {wTab.isWritingNow && (
                          <span
                            title="כותב עכשיו..."
                            className="writing-dots text-amber-600 dark:text-amber-400 shrink-0"
                          >
                            <span />
                            <span />
                            <span />
                          </span>
                        )}
                      </button>
                      {onCloseWorkspaceTab && (
                        <button
                          type="button"
                          onClick={() => onCloseWorkspaceTab(wTab.id)}
                          aria-label={`סגור לשונית ${wTab.title}`}
                          className="w-4 h-4 rounded flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/10 dark:hover:bg-white/10 shrink-0 transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      {isCurrent && (
                        <span
                          aria-hidden="true"
                          className={`absolute inset-x-2.5 bottom-0 h-[2px] rounded-full ${
                            wTab.kind === 'writing' ? 'bg-amber-500' : 'bg-blue-600'
                          }`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* LEFT ZONE (RTL end): Upward Expandable Modules + Streak/Tools + Music + Downward Minimize */}
            <div className="flex items-center gap-1 shrink-0">
              {streakBadge && (
                <button
                  type="button"
                  onClick={() => toggleTab('workspace')}
                  title="רצף יומי, קארמה, מועדפים וסרטונים"
                  className={`relative h-7 px-2 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                    expandedTab === 'workspace'
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700/80'
                  }`}
                >
                  <Flame className="w-3 h-3 text-amber-500" />
                  <span className="font-mono tabular-nums">{streakBadge.days}</span>
                  <span className="hidden xl:inline">· כלים</span>
                  {!streakBadge.claimedToday && (
                    <span
                      aria-label="בונוס יומי זמין"
                      className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
                    />
                  )}
                </button>
              )}

              {onToggleMusicPlayer && (
                <div className="inline-flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={onToggleMusicPlayer}
                    title={
                      musicPlayerOpen
                        ? musicPlayerMinimized
                          ? `מנגן ברקע (מוזער בשורת המשימות): ${musicTrackTitle || 'מוזיקה'} — לחץ לפתיחת הנגן`
                          : `נגן פתוח: ${musicTrackTitle || 'מוזיקה'} — לחץ למזעור שקט לשורת המשימות`
                        : musicHintLabel || 'נגן סטנדאפ, DJ, וידאו ו-Spotify מותאם לעמוד'
                    }
                    aria-label={
                      musicPlayerOpen
                        ? musicPlayerMinimized
                          ? 'פתח נגן מוזיקה מתוך שורת המשימות'
                          : 'מזער נגן מוזיקה לשורת המשימות'
                        : musicHintLabel || 'נגן מוזיקה ווידאו'
                    }
                    className={`relative h-7 px-2 ${
                      musicPlayerOpen && onCloseMusicPlayer ? 'rounded-r-lg' : 'rounded-lg'
                    } text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      musicPlayerOpen
                        ? musicPlayerMinimized
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 ring-1 ring-[#1DB954]/60'
                          : 'bg-[#1DB954] text-white'
                        : musicHintActive
                          ? 'tab-pop-hint bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 ring-1 ring-amber-400/70'
                          : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:text-[#1DB954]'
                    }`}
                  >
                    {musicPlayerOpen ? (
                      <span
                        className={`audio-eq-bars shrink-0 ${
                          musicPlayerMinimized ? 'text-[#1DB954]' : 'text-white'
                        }`}
                        aria-hidden="true"
                      >
                        <span /><span /><span />
                      </span>
                    ) : (
                      <Headphones className="w-3 h-3 shrink-0" />
                    )}
                    <span className="hidden xl:inline max-w-[120px] truncate">
                      {musicPlayerOpen
                        ? musicTrackTitle || (musicPlayerMinimized ? 'מנגן ברקע' : 'נגן פתוח')
                        : 'מוזיקה'}
                    </span>
                    {musicHintActive && !musicPlayerOpen && (
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"
                      />
                    )}
                  </button>
                  {musicPlayerOpen && onCloseMusicPlayer && (
                    <button
                      type="button"
                      onClick={onCloseMusicPlayer}
                      title="כבה נגן מוזיקה"
                      aria-label="כבה נגן מוזיקה"
                      className={`h-7 w-6 rounded-l-lg border-r flex items-center justify-center transition-colors shrink-0 ${
                        musicPlayerMinimized
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:text-rose-600'
                          : 'bg-[#1aa34a] border-white/20 text-white/90 hover:text-white'
                      }`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => toggleTab('events')}
                title="אירועים והופעות קרובים"
                aria-label="אירועים קרובים"
                className={`h-7 px-2 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                  expandedTab === 'events'
                    ? 'bg-violet-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-violet-950/40'
                }`}
              >
                <Ticket className="w-3 h-3" />
                <span className="hidden xl:inline">אירועים</span>
              </button>

              <button
                type="button"
                onClick={() => toggleTab('flights')}
                title="מכ״ם טיסות (מטרי), נתב״ג ו-FR24"
                aria-label="טיסות ונתב״ג"
                className={`h-7 px-2 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                  expandedTab === 'flights'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/40'
                }`}
              >
                <Plane className="w-3 h-3" />
                <span className="hidden xl:inline">טיסות</span>
              </button>

              <button
                type="button"
                onClick={() => toggleTab('markets')}
                title="טרנדינג · ETF, מניות וקריפטו"
                aria-label="ETF, מניות וקריפטו"
                className={`h-7 px-2 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                  expandedTab === 'markets'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                }`}
              >
                <TrendingUp className="w-3 h-3" />
                <span className="hidden xl:inline">ETF וקריפטו</span>
                {btcTicker && (
                  <span className="hidden 2xl:inline font-mono tabular-nums opacity-80">
                    · {formatMarketUsd(btcTicker.priceUsd)}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => toggleTab('maritime')}
                title="אוניות ונמלים"
                aria-label="אוניות ונמלים"
                className={`h-7 px-2 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                  expandedTab === 'maritime'
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-sky-950/40'
                }`}
              >
                <Ship className="w-3 h-3" />
                <span className="hidden xl:inline">אוניות</span>
              </button>

              {/* Minimize Bottom Dock Downward */}
              {isBottom && (
                <button
                  type="button"
                  onClick={() => setBarMinimized(true)}
                  title="מזער סרגל תחתון למטה"
                  aria-label="מזער סרגל תחתון למטה"
                  className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors shrink-0"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Expandable Interactive Upward Drawer */}
        {expandedTab && (
          <div
            className={
              isBottom
                ? 'border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1424] shadow-2xl max-h-[66vh] overflow-y-auto'
                : 'max-w-[1480px] mx-auto px-3 sm:px-4 lg:px-6 mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 pb-2'
            }
          >
            <div className={isBottom ? 'max-w-[1480px] mx-auto px-3 sm:px-4 lg:px-6 py-3' : ''}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 overflow-x-auto no-scrollbar">
                  {(
                    [
                      { id: 'workspace', label: 'רצף, קארמה וכלים', icon: SlidersHorizontal },
                      { id: 'events', label: 'אירועים קרובים', icon: Ticket },
                      { id: 'flights', label: 'טיסות (מטרי), נתב״ג ו-FR24', icon: Plane },
                      { id: 'markets', label: 'טרנדינג · ETF, מניות וקריפטו', icon: TrendingUp },
                      { id: 'maritime', label: 'אוניות ונמלים', icon: Ship },
                      { id: 'weather', label: 'מיקום, לוח עברי, תחזית ומט"ח', icon: CloudSun },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setExpandedTab(item.id);
                          if (item.id === 'markets' && !markets && !marketsLoading) {
                            void loadMarkets();
                          }
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                          expandedTab === item.id
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 text-xs">
                  {onSelectCity && (
                    <select
                      aria-label="בחירת עיר בישראל או בעולם"
                      value={
                        ISRAEL_CITIES.some((c) => c.name === detectedCity)
                          ? detectedCity
                          : '__roaming__'
                      }
                      onChange={(e) => {
                        if (e.target.value !== '__roaming__') onSelectCity(e.target.value);
                      }}
                      className="h-8 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 max-w-[175px]"
                    >
                      {!ISRAEL_CITIES.some((c) => c.name === detectedCity) && (
                        <option value="__roaming__">{locationDisplay}</option>
                      )}
                      {ISRAEL_CITIES.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.isAbroad && c.country ? `${c.name} (${c.country})` : c.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={onRequestGps}
                    className="h-8 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Compass className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    GPS
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void loadPulse();
                      if (expandedTab === 'markets') void loadMarkets();
                    }}
                    aria-label="רענן נתונים חיים"
                    className="h-8 w-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loading || marketsLoading ? 'animate-spin' : ''}`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedTab(null)}
                    aria-label="סגור פאנל מדדים"
                    className="h-8 w-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* TAB: STREAK, KARMA & PORTAL TOOLS (Offloaded from Top Header & Side Rail) */}
              {expandedTab === 'workspace' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {streakPanel && <div className="lg:col-span-5">{streakPanel}</div>}
                  {toolsPanel && (
                    <div className={streakPanel ? 'lg:col-span-7' : 'lg:col-span-12'}>
                      {toolsPanel}
                    </div>
                  )}
                </div>
              )}

            {/* TAB 0: UPCOMING EVENTS, CONCERTS, CONVENTIONS, MOVIES & STAND-UP NEAR ME */}
            {expandedTab === 'events' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-x-auto no-scrollbar">
                    {(
                      [
                        { id: 'all', label: 'הכל', icon: Ticket },
                        { id: 'concert', label: 'הופעות', icon: Music },
                        { id: 'convention', label: 'כנסים', icon: Building2 },
                        { id: 'standup', label: 'סטנדאפ', icon: Mic },
                        { id: 'movie', label: 'קולנוע', icon: Film },
                      ] as const
                    ).map((cat) => {
                      const Icon = cat.icon;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setEventFilter(cat.id)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                            eventFilter === cat.id
                              ? 'bg-violet-600 text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">מיון:</span>
                    {(
                      [
                        { id: 'distance', label: `קרוב ל${detectedCity}` },
                        { id: 'soon', label: 'הכי קרוב בתאריך' },
                        { id: 'price', label: 'מחיר' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setEventSort(s.id)}
                        className={`px-2.5 py-1 rounded-lg border text-xs transition-colors whitespace-nowrap ${
                          eventSort === s.id
                            ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100 font-medium'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {visibleEvents.map((ev) => (
                    <article
                      key={ev.id}
                      className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-medium text-violet-700 dark:text-violet-400">
                            {ev.categoryHe} · {ev.dateLabelHe}
                          </span>
                          <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {ev.distanceKm} ק"מ
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                          {ev.titleHe}
                        </h3>
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">
                            {ev.venueHe} · {ev.cityHe}
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        <div className="text-xs">
                          <span className="text-slate-500 dark:text-slate-400">החל מ-</span>
                          <strong className="font-mono tabular-nums text-slate-900 dark:text-white mr-0.5">
                            ₪{ev.priceFromIls}
                          </strong>
                          <span className="text-slate-400 mx-1">·</span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                            {ev.availabilityHe}
                          </span>
                        </div>

                        <a
                          href={ev.ticketUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-8 px-3 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>כרטיסים ({ev.ticketProviderHe})</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 1: METRIC FLIGHT TRACKER, BEN GURION TODAY/SOON BOARD & FLIGHTRADAR24 */}
            {expandedTab === 'flights' && (
              <div className="space-y-3">
                {/* Aviation Sub-Tabs + Direct FlightRadar24 Launch */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-x-auto no-scrollbar">
                    {(
                      [
                        { id: 'radar', label: 'מכ"ם מעליי (מ׳ / קמ״ש)', icon: Radar },
                        {
                          id: 'tlv',
                          label: `נחיתות והמראות נתב״ג · היום (${
                            (pulse?.tlvBoard?.arrivals.length || 0) +
                            (pulse?.tlvBoard?.departures.length || 0)
                          })`,
                          icon: PlaneLanding,
                        },
                        { id: 'fr24', label: 'FlightRadar24 · מעקב והכי נצפות', icon: Plane },
                      ] as const
                    ).map((sub) => {
                      const Icon = sub.icon;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => setFlightSubTab(sub.id)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                            flightSubTab === sub.id
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">
                      יחידות: מטרי (מטרים · קמ״ש · ק״מ)
                    </span>
                    <a
                      href="https://www.flightradar24.com/32.01,34.89/8"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-7 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <span>מפת FlightRadar24 חיה</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                {/* SUB-TAB A: METRIC RADAR ABOVE USER */}
                {flightSubTab === 'radar' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                    <div className="lg:col-span-4 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col items-center justify-between gap-2">
                      <div className="w-full flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          מכ"ם אווירי · {detectedCity}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {pulse?.flightsLive ? 'OpenSky חי' : 'מסדרון נתב"ג'}
                        </span>
                      </div>

                      <svg
                        viewBox="0 0 220 220"
                        className="w-48 h-48 sm:w-52 sm:h-52 text-slate-300 dark:text-slate-700"
                        role="img"
                        aria-label="מכ״ם טיסות סביב המיקום שלך"
                      >
                        <circle cx="110" cy="110" r="95" fill="none" stroke="currentColor" strokeWidth="1" />
                        <circle cx="110" cy="110" r="62" fill="none" stroke="currentColor" strokeDasharray="3 3" strokeWidth="1" />
                        <circle cx="110" cy="110" r="30" fill="none" stroke="currentColor" strokeDasharray="2 3" strokeWidth="1" />
                        <line x1="15" y1="110" x2="205" y2="110" stroke="currentColor" strokeWidth="0.75" />
                        <line x1="110" y1="15" x2="110" y2="205" stroke="currentColor" strokeWidth="0.75" />
                        <circle cx="110" cy="110" r="4" className="fill-blue-600 dark:fill-blue-400" />
                        {(pulse?.flights || []).map((f) => {
                          const pt = projectToRadar(f.lat, f.lng, 1.35);
                          return (
                            <g key={f.icao24} transform={`translate(${pt.x}, ${pt.y})`}>
                              <circle r="4" className="fill-sky-500" />
                              <text
                                x="6"
                                y="3"
                                className="fill-slate-700 dark:fill-slate-200 text-[8px] font-mono"
                              >
                                {f.callsign}
                              </text>
                            </g>
                          );
                        })}
                      </svg>

                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {targetCoords.lat.toFixed(2)}°N · {targetCoords.lng.toFixed(2)}°E
                      </div>
                    </div>

                    <div className="lg:col-span-8 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-right text-xs">
                          <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                            <tr>
                              <th className="py-2.5 px-3 font-medium">טיסה</th>
                              <th className="py-2.5 px-3 font-medium">נתיב / מקור</th>
                              <th className="py-2.5 px-3 font-medium">גובה (מ׳)</th>
                              <th className="py-2.5 px-3 font-medium">מהירות (קמ״ש)</th>
                              <th className="py-2.5 px-3 font-medium">מרחק</th>
                              <th className="py-2.5 px-3 font-medium">FR24</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                            {(pulse?.flights || []).map((f) => {
                              const altM = f.altitudeM ?? Math.round(f.altitudeFt * 0.3048);
                              const spdKmh = f.speedKmh ?? Math.round(f.speedKnots * 1.852);
                              const frUrl =
                                f.fr24Url ||
                                `https://www.flightradar24.com/${encodeURIComponent(f.callsign)}`;
                              return (
                                <tr
                                  key={f.icao24}
                                  className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors"
                                >
                                  <td className="py-2.5 px-3 font-mono font-semibold text-blue-700 dark:text-blue-400 whitespace-nowrap">
                                    {f.callsign}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-800 dark:text-slate-200">
                                    {f.routeHint}
                                  </td>
                                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                    {altM.toLocaleString('he-IL')} מ׳
                                  </td>
                                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                    {spdKmh.toLocaleString('he-IL')} קמ״ש
                                  </td>
                                  <td className="py-2.5 px-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                    {f.distanceKm} ק"מ
                                  </td>
                                  <td className="py-2.5 px-3 whitespace-nowrap">
                                    <a
                                      href={frUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 hover:underline font-medium"
                                    >
                                      <span>עקוב</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* SUB-TAB B: BEN GURION LIVE ARRIVALS & DEPARTURES (TODAY / SOON) */}
                {flightSubTab === 'tlv' && (
                  <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setTlvDirection('arrivals')}
                          className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                            tlvDirection === 'arrivals'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          <PlaneLanding className="w-3.5 h-3.5" />
                          <span>
                            נחיתות היום ובקרוב ({pulse?.tlvBoard?.arrivals.length || 0})
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTlvDirection('departures')}
                          className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                            tlvDirection === 'departures'
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          <PlaneTakeoff className="w-3.5 h-3.5" />
                          <span>
                            המראות היום ובקרוב ({pulse?.tlvBoard?.departures.length || 0})
                          </span>
                        </button>
                      </div>

                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        נתוני לוח טיסות רשות שדות התעופה · נתב״ג (TLV) ·{' '}
                        {pulse?.tlvBoard?.live ? 'עדכון חי' : 'מטמון'}
                      </div>
                    </div>

                    {(() => {
                      const rows =
                        tlvDirection === 'arrivals'
                          ? pulse?.tlvBoard?.arrivals || []
                          : pulse?.tlvBoard?.departures || [];
                      if (rows.length === 0) {
                        return (
                          <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                            <p>לא התקבלו כרגע טיסות מלוח נתב״ג. ניתן ללחוץ על רענון או לפתוח ישירות ב-FlightRadar24.</p>
                            <a
                              href="https://www.flightradar24.com/data/airports/tlv"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-medium hover:underline"
                            >
                              <span>פתח לוח TLV ב-FlightRadar24</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        );
                      }
                      return (
                        <div className="overflow-x-auto">
                          <table className="w-full text-right text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                              <tr>
                                <th className="py-2.5 px-3 font-medium">טיסה וחברה</th>
                                <th className="py-2.5 px-3 font-medium">
                                  {tlvDirection === 'arrivals' ? 'מגיעה מ-' : 'טסה ל-'}
                                </th>
                                <th className="py-2.5 px-3 font-medium">מתוכנן</th>
                                <th className="py-2.5 px-3 font-medium">משוער / בפועל</th>
                                <th className="py-2.5 px-3 font-medium">טרמינל</th>
                                <th className="py-2.5 px-3 font-medium">סטטוס</th>
                                <th className="py-2.5 px-3 font-medium">מעקב</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                              {rows.map((fl) => {
                                const isDone = /נחתה|המריאה|LANDED|DEPARTED/i.test(
                                  `${fl.statusHe} ${fl.statusEn}`,
                                );
                                return (
                                  <tr
                                    key={fl.id}
                                    className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors"
                                  >
                                    <td className="py-2.5 px-3 whitespace-nowrap">
                                      <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                                        {fl.flightCode}
                                      </span>
                                      <span className="text-slate-400 mx-1.5">·</span>
                                      <span className="text-slate-600 dark:text-slate-300 text-[11px]">
                                        {fl.airline}
                                      </span>
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-900 dark:text-slate-100 font-medium whitespace-nowrap">
                                      {fl.cityHe}
                                      {fl.cityCode ? (
                                        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 mr-1.5">
                                          ({fl.cityCode})
                                        </span>
                                      ) : null}
                                    </td>
                                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                      {fl.scheduledTimeHe}
                                    </td>
                                    <td
                                      className={`py-2.5 px-3 font-mono tabular-nums font-semibold whitespace-nowrap ${
                                        fl.isDelayed
                                          ? 'text-amber-700 dark:text-amber-400'
                                          : 'text-slate-900 dark:text-slate-100'
                                      }`}
                                    >
                                      {fl.estimatedTimeHe}
                                    </td>
                                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                      T{fl.terminal}
                                    </td>
                                    <td
                                      className={`py-2.5 px-3 font-medium whitespace-nowrap ${
                                        fl.isDelayed
                                          ? 'text-amber-700 dark:text-amber-400'
                                          : isDone
                                            ? 'text-emerald-700 dark:text-emerald-400'
                                            : 'text-sky-700 dark:text-sky-400'
                                      }`}
                                    >
                                      {fl.statusHe}
                                    </td>
                                    <td className="py-2.5 px-3 whitespace-nowrap">
                                      <a
                                        href={fl.fr24Url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 hover:underline font-medium"
                                      >
                                        <span>FR24</span>
                                        <ExternalLink className="w-3 h-3" />
                                      </a>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* SUB-TAB C: FLIGHTRADAR24 TOP WATCHED & AVIATION FAN HUB */}
                {flightSubTab === 'fr24' && (
                  <div className="space-y-3">
                    <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          FlightRadar24 · מעקב חובבי תעופה והטיסות הכי נצפות
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          פתיחה ישירה של דירוג הטיסות הכי נצפות בעולם, המכ״ם החי מעל ישראל ולוח נתב״ג — או קפיצה בלחיצה לכל טיסה פעילה במטרי.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <a
                          href="https://www.flightradar24.com/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-8 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                        >
                          <span>הכי נצפות ב-FR24</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <a
                          href="https://www.flightradar24.com/32.01,34.89/8"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-8 px-3 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                        >
                          <span>שמי ישראל בזמן אמת</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <a
                          href="https://www.flightradar24.com/data/airports/tlv"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-8 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500 font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                        >
                          <span>לוח נתב״ג (TLV)</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {/* Live High-Speed / High-Altitude Spotlight in Metric */}
                      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            טיסות בולטות באוויר כרגע (מטרי)
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            לחיצה פותחת מסלול חי ב-FR24
                          </span>
                        </div>
                        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                          {fr24SpotlightFlights.slice(0, 6).map((f) => {
                            const altM = f.altitudeM ?? Math.round(f.altitudeFt * 0.3048);
                            const spdKmh = f.speedKmh ?? Math.round(f.speedKnots * 1.852);
                            const frUrl =
                              f.fr24Url ||
                              `https://www.flightradar24.com/${encodeURIComponent(f.callsign)}`;
                            return (
                              <a
                                key={f.icao24}
                                href={frUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="py-2 flex items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-900/50 px-1.5 -mx-1.5 rounded-lg transition-colors"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                                      {f.callsign}
                                    </span>
                                    <span className="text-slate-400">·</span>
                                    <span className="text-slate-800 dark:text-slate-200 truncate">
                                      {f.routeHint}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0">
                                  <span>{altM.toLocaleString('he-IL')} מ׳</span>
                                  <span className="text-slate-300 dark:text-slate-700">·</span>
                                  <span>{spdKmh.toLocaleString('he-IL')} קמ״ש</span>
                                  <ExternalLink className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                </div>
                              </a>
                            );
                          })}
                        </div>
                      </div>

                      {/* Upcoming Ben Gurion Departures & Arrivals Ready to Track */}
                      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            מעקב מהיר מנתב״ג היום (נחיתות והמראות)
                          </span>
                          <button
                            type="button"
                            onClick={() => setFlightSubTab('tlv')}
                            className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                          >
                            ללוח המלא
                          </button>
                        </div>
                        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                          {[
                            ...(pulse?.tlvBoard?.arrivals.slice(0, 3) || []),
                            ...(pulse?.tlvBoard?.departures.slice(0, 3) || []),
                          ].map((fl) => (
                            <a
                              key={fl.id}
                              href={fl.fr24Url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="py-2 flex items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-900/50 px-1.5 -mx-1.5 rounded-lg transition-colors"
                            >
                              <div className="min-w-0 flex items-center gap-1.5">
                                {fl.direction === 'arrival' ? (
                                  <PlaneLanding className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                ) : (
                                  <PlaneTakeoff className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                                )}
                                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                                  {fl.flightCode}
                                </span>
                                <span className="text-slate-400">·</span>
                                <span className="text-slate-700 dark:text-slate-300 truncate">
                                  {fl.cityHe} ({fl.cityCode})
                                </span>
                              </div>
                              <div className="flex items-center gap-2 font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0">
                                <span>{fl.estimatedTimeHe}</span>
                                <span className="text-slate-400">·</span>
                                <span>{fl.statusHe}</span>
                                <ExternalLink className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                              </div>
                            </a>
                          ))}
                          {(pulse?.tlvBoard?.arrivals.length || 0) === 0 &&
                            (pulse?.tlvBoard?.departures.length || 0) === 0 && (
                              <div className="py-4 text-center text-slate-500 dark:text-slate-400">
                                טוען טיסות נתב״ג...
                              </div>
                            )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: TRENDING ETFs, TRENDING STOCKS & CRYPTO RATES */}
            {expandedTab === 'markets' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="text-slate-700 dark:text-slate-200 font-medium">
                    מדדי טרנדינג בזמן אמת · ETF מובילים, מניות חמות היום וקריפטו
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    מקור חי: Yahoo Finance + CoinGecko · דולר ארה״ב (USD)
                  </div>
                </div>

                {marketsLoading && !markets ? (
                  <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    טוען שערי ETF, מניות טרנדינג וקריפטו...
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {(
                      [
                        {
                          key: 'etfs',
                          title: 'ETF טרנדינג',
                          subtitle: 'קרנות סל בולטות היום',
                          icon: BarChart3,
                          iconColor: 'text-blue-600 dark:text-blue-400',
                          items: markets?.etfs || [],
                        },
                        {
                          key: 'stocks',
                          title: 'מניות טרנדינג היום',
                          subtitle: 'המניות הכי נסחרות ומחופשות',
                          icon: Flame,
                          iconColor: 'text-orange-600 dark:text-orange-400',
                          items: markets?.stocks || [],
                        },
                        {
                          key: 'crypto',
                          title: 'קריפטו טרנדינג (24 ש׳)',
                          subtitle: 'ביטקוין, מטבעות מובילים וחמים',
                          icon: Coins,
                          iconColor: 'text-emerald-600 dark:text-emerald-400',
                          items: markets?.crypto || [],
                        },
                      ] as Array<{
                        key: string;
                        title: string;
                        subtitle: string;
                        icon: typeof BarChart3;
                        iconColor: string;
                        items: TrendingMarketAsset[];
                      }>
                    ).map((col) => {
                      const ColIcon = col.icon;
                      return (
                        <div
                          key={col.key}
                          className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col gap-2.5"
                        >
                          <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-1.5">
                              <ColIcon className={`w-4 h-4 ${col.iconColor} shrink-0`} />
                              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {col.title}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              {col.subtitle}
                            </span>
                          </div>

                          {col.items.length === 0 ? (
                            <div className="py-5 text-center text-xs text-slate-500 dark:text-slate-400">
                              אין נתונים זמינים כרגע — נסה לרענן.
                            </div>
                          ) : (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                              {col.items.map((asset) => {
                                const isUp = asset.changePct >= 0;
                                return (
                                  <a
                                    key={`${col.key}-${asset.symbol}`}
                                    href={asset.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="py-2 flex items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-900/50 px-1.5 -mx-1.5 rounded-lg transition-colors"
                                  >
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                                          {asset.symbol}
                                        </span>
                                        {asset.tagHe && (
                                          <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                            · {asset.tagHe}
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                        {asset.name}
                                      </div>
                                    </div>

                                    <div className="text-left shrink-0 font-mono tabular-nums">
                                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                                        {formatMarketUsd(asset.priceUsd)}
                                      </div>
                                      <div
                                        className={`inline-flex items-center gap-0.5 text-[11px] font-medium ${
                                          isUp
                                            ? 'text-emerald-700 dark:text-emerald-400'
                                            : 'text-rose-600 dark:text-rose-400'
                                        }`}
                                      >
                                        {isUp ? (
                                          <TrendingUp className="w-3 h-3" />
                                        ) : (
                                          <TrendingDown className="w-3 h-3" />
                                        )}
                                        <span>
                                          {isUp ? '+' : ''}
                                          {asset.changePct.toFixed(2)}%
                                        </span>
                                      </div>
                                    </div>
                                  </a>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: NEAR-ME MARITIME TRACKER */}
            {expandedTab === 'maritime' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div className="lg:col-span-4 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col items-center justify-between gap-2">
                  <div className="w-full flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      <Anchor className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      מכ"ם ימי · חופי ישראל
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      AIS · חיפה · אשדוד · אילת
                    </span>
                  </div>

                  <svg
                    viewBox="0 0 220 220"
                    className="w-48 h-48 sm:w-52 sm:h-52 text-slate-300 dark:text-slate-700"
                    role="img"
                    aria-label="מכ״ם כלי שיט ונמלים בישראל"
                  >
                    <circle cx="110" cy="110" r="95" fill="none" stroke="currentColor" strokeWidth="1" />
                    <circle cx="110" cy="110" r="60" fill="none" stroke="currentColor" strokeDasharray="3 3" strokeWidth="1" />
                    <path
                      d="M 135 18 Q 124 105 112 202"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <circle cx="110" cy="110" r="4" className="fill-blue-600 dark:fill-blue-400" />
                    {(pulse?.vessels || []).map((v) => {
                      const pt = projectToRadar(v.lat, v.lng, 1.8);
                      return (
                        <g key={v.mmsi} transform={`translate(${pt.x}, ${pt.y})`}>
                          <rect x="-3" y="-3" width="6" height="6" rx="1.5" className="fill-teal-500" />
                          <text
                            x="6"
                            y="3"
                            className="fill-slate-700 dark:fill-slate-200 text-[7.5px] font-mono"
                          >
                            {v.name.split(' ')[0]}
                          </text>
                        </g>
                      );
                    })}
                  </svg>

                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    מסודר לפי מרחק ימי מהעיר {detectedCity}
                  </div>
                </div>

                <div className="lg:col-span-8 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <tr>
                          <th className="py-2.5 px-3 font-medium">כלי שיט</th>
                          <th className="py-2.5 px-3 font-medium">סוג ודגל</th>
                          <th className="py-2.5 px-3 font-medium">יעד / נמל</th>
                          <th className="py-2.5 px-3 font-medium">סטטוס ומהירות</th>
                          <th className="py-2.5 px-3 font-medium">מרחק</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {(pulse?.vessels || []).map((v) => (
                          <tr
                            key={v.mmsi}
                            className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors"
                          >
                            <td className="py-2.5 px-3 font-mono font-semibold text-teal-700 dark:text-teal-400 whitespace-nowrap">
                              {v.name}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              {v.typeHe} · {v.flag}
                            </td>
                            <td className="py-2.5 px-3 text-slate-900 dark:text-slate-100">
                              {v.destinationHe}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">
                              {v.statusHe} ({Math.round(v.speedKnots * 1.852)} קמ״ש)
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                              {v.distanceKm} ק"מ
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: WEATHER FORECAST, FOREX, GAS, VAT & HOLIDAYS */}
            {expandedTab === 'weather' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Weather 4-day card */}
                <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        תחזית מזג אוויר · {locationDisplay}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {pulse?.weather?.conditionHe || '--'} · מרגיש כמו {pulse?.weather?.feelsLikeC ?? '--'}°C
                      </div>
                    </div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                      {pulse?.weather?.tempC ?? '--'}°C
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Wind className="w-3.5 h-3.5" />
                      רוח {pulse?.weather?.windKmh ?? '--'} קמ"ש
                    </span>
                    <span>לחות {pulse?.weather?.humidityPct ?? '--'}%</span>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs pt-1">
                    {(pulse?.weather?.forecast ?? []).map((d, idx) => (
                      <div key={d?.dayHe || `day-${idx}`} className="py-1.5 flex items-center justify-between">
                        <span className="font-medium text-slate-800 dark:text-slate-200">{d?.dayHe ?? '--'}</span>
                        <span className="text-slate-500 dark:text-slate-400">{d?.conditionHe ?? '--'}</span>
                        <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {d?.highC ?? '--'}° / {d?.lowC ?? '--'}°
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Forex & Fuel card */}
                <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <span>שערי מט"ח ודלק בישראל</span>
                    <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                      {pulse?.economy?.forexLive ? 'שער חי' : 'שער יציג'}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-400">דולר ארה"ב (USD)</span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        ₪{typeof pulse?.economy?.usdIls === 'number' && Number.isFinite(pulse.economy.usdIls) ? pulse.economy.usdIls.toFixed(3) : '--'}
                      </span>
                    </div>
                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-400">אירו (EUR)</span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        ₪{pulse ? pulse.economy.eurIls.toFixed(3) : '3.860'}
                      </span>
                    </div>
                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-400">לירה שטרלינג (GBP)</span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        ₪{pulse ? pulse.economy.gbpIls.toFixed(3) : '4.610'}
                      </span>
                    </div>
                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-400">בנזין 95 (שירות עצמי)</span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        ₪{pulse ? pulse.economy.gas95Ils.toFixed(2) : '7.21'} / ליטר
                      </span>
                    </div>
                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-400">תוספת שירות מלא</span>
                      <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        +₪{pulse ? pulse.economy.gasFullServiceExtraIls.toFixed(2) : '0.24'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Hebrew Calendar, Holiday & VAT Calculator */}
                <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    תאריך לועזי ועברי, חגים ומחשבון מע"מ ({vatRate}%)
                  </div>
                  <div className="text-xs space-y-1 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="text-slate-900 dark:text-slate-100 font-semibold">
                      {dayOfWeekHe}, {gregorianDateHe} · {israelTime}
                    </div>
                    <div className="text-slate-700 dark:text-slate-300 font-medium">
                      תאריך עברי: {hebrewDate}
                    </div>
                    <div className="text-slate-600 dark:text-slate-400">
                      החג הבא: <strong className="text-slate-900 dark:text-slate-100">{pulse?.nextHoliday.titleHe || '—'}</strong>{' '}
                      {pulse?.nextHoliday.hebrewDate ? `(${pulse.nextHoliday.hebrewDate})` : ''} ·{' '}
                      <span className="tabular-nums">
                        {pulse?.nextHoliday.daysUntil === 0
                          ? 'חל היום'
                          : `בעוד ${pulse?.nextHoliday.daysUntil ?? '—'} ימים`}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <label className="block text-slate-600 dark:text-slate-400">
                      מחשבון מע"מ מהיר ({vatRate}% בישראל):
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        value={vatInput}
                        onChange={(e) => setVatInput(e.target.value)}
                        aria-label="סכום לפני מע״מ"
                        className="w-28 h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono tabular-nums text-slate-900 dark:text-slate-100"
                      />
                      <span className="text-slate-500 dark:text-slate-400">לפני מע"מ</span>
                    </div>
                    <div className="flex items-center justify-between pt-1 font-mono tabular-nums">
                      <span className="text-slate-600 dark:text-slate-400">מע"מ: ₪{vatAmount}</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        כולל מע"מ: ₪{withVat}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
