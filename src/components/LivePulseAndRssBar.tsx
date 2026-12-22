import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Flame,
  Globe,
  MessageSquarePlus,
  Moon,
  RefreshCw,
  Sparkles,
  Sun,
  Ticket,
} from 'lucide-react';
import type { IsraelPulseData, RssArticle, RssTopicId, SubsiteId } from '../types/portal';

// Context-based RSS topic priority per active hub
const SUBSITE_RSS_PRIORITY: Record<SubsiteId, readonly RssTopicId[]> = {
  forum: ['tabloids', 'music_celebs', 'invest_tech', 'unboxing_influencers', 'economy'],
  meme: ['tabloids', 'unboxing_influencers', 'music_celebs', 'invest_tech'],
  nightlife: ['music_celebs', 'tabloids', 'unboxing_influencers'],
  dating: ['tabloids', 'music_celebs', 'unboxing_influencers'],
  girls: ['tabloids', 'music_celebs', 'unboxing_influencers'],
  proud: ['music_celebs', 'tabloids', 'unboxing_influencers'],
  stage: ['music_celebs', 'unboxing_influencers', 'tabloids', 'parasha_barmitzvah'],
  sector51: ['invest_tech', 'unboxing_influencers', 'economy'],
  marketplace: ['economy', 'invest_tech', 'unboxing_influencers'],
  jobs: ['economy', 'invest_tech'],
  news: ['economy', 'invest_tech', 'tabloids', 'music_celebs', 'unboxing_influencers', 'parasha_barmitzvah'],
  ask: ['tabloids', 'music_celebs', 'economy', 'unboxing_influencers'],
  tips: ['unboxing_influencers', 'invest_tech', 'music_celebs', 'tabloids'],
  schoolsux: ['invest_tech', 'unboxing_influencers', 'music_celebs', 'parasha_barmitzvah'],
  hevre: ['music_celebs', 'tabloids', 'economy'],
  mekusharim: ['unboxing_influencers', 'tabloids', 'music_celebs', 'economy'],
  partners: ['music_celebs', 'economy', 'tabloids'],
  shlish: ['parasha_barmitzvah', 'economy', 'music_celebs'],
  babylee: ['economy', 'tabloids', 'parasha_barmitzvah'],
};

const EXTRA_CONTEXT_HEADLINES: readonly RssArticle[] = [
  {
    id: 'ctx-auto-ev',
    sourceId: 'calcalist',
    sourceName: 'רכב וטכנולוגיה',
    topicId: 'economy',
    topicLabelHe: 'רכבים חדשים',
    title: 'דגמי הרכב החשמליים החדשים שמגיעים לישראל השנה — ומה ירד במחיר',
    summary: 'השוואת טווח נסיעה, טעינה מהירה ודגמי כניסה לצעירים בישראל.',
    link: '',
    publishedAt: new Date().toISOString(),
    categoryHe: 'רכבים חדשים',
  },
  {
    id: 'ctx-laptop-ai',
    sourceId: 'calcalist',
    sourceName: 'טק ולפטופים',
    topicId: 'invest_tech',
    topicLabelHe: 'לפטופים ו-AI',
    title: 'לפטופים חדשים ללימודים וגיימינג: אילו מעבדים וכרטיסי מסך שווים את הכסף עכשיו',
    summary: 'סקירת ביצועים וסוללה לדגמי 2026 הפופולריים בארץ.',
    link: '',
    publishedAt: new Date().toISOString(),
    categoryHe: 'לפטופים וטק',
  },
  {
    id: 'ctx-singers-live',
    sourceId: 'ynet',
    sourceName: 'מוזיקה וזמרים',
    topicId: 'music_celebs',
    topicLabelHe: 'זמרים והופעות',
    title: 'לוח ההופעות החם בישראל: סינגלים חדשים, פסטיבלים ומחירי כרטיסים לנוער',
    summary: 'כל השמות החמים על הבמה המרכזית וההשקות המפתיעות של השבוע.',
    link: '',
    publishedAt: new Date().toISOString(),
    categoryHe: 'זמרים והופעות',
  },
  {
    id: 'ctx-creators-trend',
    sourceId: 'walla',
    sourceName: 'יוצרים ורשת',
    topicId: 'unboxing_influencers',
    topicLabelHe: 'יוצרים ואמנות',
    title: 'היוצרים והאמנים הישראלים ששוברים את הרשת השבוע עם פורמט וידאו וסטנדאפ קצר',
    summary: 'הטרנדים הכי מדוברים בקרב צעירים ויוצרי תוכן בארץ.',
    link: '',
    publishedAt: new Date().toISOString(),
    categoryHe: 'יוצרים וטרנדים',
  },
  {
    id: 'ctx-gossip-buzz',
    sourceId: 'walla',
    sourceName: 'בידור ורכילות',
    topicId: 'tabloids',
    topicLabelHe: 'רכילות ובידור',
    title: 'מאחורי הקלעים של ההשקות והפרמיירות של השבוע — מה כולם מדברים עליו',
    summary: 'הרגעים הוויראליים, הפרידות והשיתופים הכי חמים בביצה.',
    link: '',
    publishedAt: new Date().toISOString(),
    categoryHe: 'רכילות ובידור',
  },
];

interface DualClockSnapshot {
  destTime: string;
  israelTime: string;
  israelHour: number;
  destHour: number;
  dayHe: string;
  dateHe: string;
  shortDate: string;
}

function getHourInTimeZone(date: Date, timeZone: string): number {
  try {
    const raw = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      hour12: false,
      timeZone,
    }).format(date);
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed % 24 : date.getHours();
  } catch {
    return date.getHours();
  }
}

function getDualClockNow(destTimeZone: string): DualClockSnapshot {
  const now = new Date();
  try {
    const israelTime = new Intl.DateTimeFormat('he-IL', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Jerusalem',
    }).format(now);
    const destTime = new Intl.DateTimeFormat('he-IL', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: destTimeZone,
    }).format(now);
    const dayHe = new Intl.DateTimeFormat('he-IL', {
      weekday: 'long',
      timeZone: 'Asia/Jerusalem',
    }).format(now);
    const dateHe = new Intl.DateTimeFormat('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'Asia/Jerusalem',
    }).format(now);
    const shortDate = dateHe.replace(/[./]\d{4}$/, '');
    return {
      destTime,
      israelTime,
      israelHour: getHourInTimeZone(now, 'Asia/Jerusalem'),
      destHour: getHourInTimeZone(now, destTimeZone),
      dayHe,
      dateHe,
      shortDate,
    };
  } catch {
    const fallback = now.toTimeString().slice(0, 5);
    const h = now.getHours();
    return {
      destTime: fallback,
      israelTime: fallback,
      israelHour: h,
      destHour: h,
      dayHe: 'היום',
      dateHe: '',
      shortDate: '',
    };
  }
}

interface TopIsraelPulseBarProps {
  city: string;
  coords: { lat: number; lng: number } | null;
  travelZoneLabelHe?: string;
  travelZoneTimeZone?: string;
  travelZoneCoords?: { lat: number; lng: number };
  compactOnScroll?: boolean;
  onPulseEventsLoaded?: (events: IsraelPulseData['events']) => void;
  onOpenElaboration?: (tab: 'calendar' | 'weather' | 'markets' | 'radar' | 'broker') => void;
}

type ExtendedPulseData = IsraelPulseData & {
  destWeather?: { tempC: number; conditionHe: string } | null;
  bangkokWeather?: { tempC: number; conditionHe: string } | null;
};

type TempDelta = 'up' | 'down' | null;

/**
 * Compact Inline Live Pulse Widget embedded cleanly INSIDE the single 48px Top Header.
 * Pressing any field elaborates into full Calendar, 7-Day Forecast, Live Markets, or Radars/SpaceX.
 */
export function HeaderCompactPulseChip({
  city,
  coords,
  travelZoneLabelHe = 'תאילנד',
  travelZoneTimeZone = 'Asia/Bangkok',
  travelZoneCoords = { lat: 13.7563, lng: 100.5018 },
  compactOnScroll = false,
  onPulseEventsLoaded,
  onOpenElaboration,
}: TopIsraelPulseBarProps) {
  const [clock, setClock] = useState<DualClockSnapshot>(() => getDualClockNow(travelZoneTimeZone));
  const [pulse, setPulse] = useState<ExtendedPulseData | null>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);

  const [israelTimeBlink, setIsraelTimeBlink] = useState(0);
  const [dayBlink, setDayBlink] = useState(0);
  const [israelTempFlash, setIsraelTempFlash] = useState<{ key: number; dir: TempDelta }>({
    key: 0,
    dir: null,
  });

  const prevIsraelTimeRef = useRef(clock.israelTime);
  const prevDateRef = useRef(clock.dateHe);
  const prevIsraelTempRef = useRef<number | null>(null);

  useEffect(() => {
    const syncClock = () => {
      const next = getDualClockNow(travelZoneTimeZone);
      setClock((prev) => {
        if (
          prev.israelTime === next.israelTime &&
          prev.destTime === next.destTime &&
          prev.dateHe === next.dateHe &&
          prev.israelHour === next.israelHour &&
          prev.destHour === next.destHour
        ) {
          return prev;
        }
        return next;
      });
    };
    syncClock();
    const id = window.setInterval(syncClock, 1000);
    return () => window.clearInterval(id);
  }, [travelZoneTimeZone]);

  useEffect(() => {
    if (prevIsraelTimeRef.current && prevIsraelTimeRef.current !== clock.israelTime) {
      setIsraelTimeBlink((k) => k + 1);
    }
    prevIsraelTimeRef.current = clock.israelTime;
  }, [clock.israelTime]);

  useEffect(() => {
    if (prevDateRef.current && prevDateRef.current !== clock.dateHe) {
      setDayBlink((k) => k + 1);
    }
    prevDateRef.current = clock.dateHe;
  }, [clock.dateHe]);

  const loadPulse = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (city) qs.set('city', city);
      if (coords) {
        qs.set('lat', String(coords.lat));
        qs.set('lng', String(coords.lng));
      }
      qs.set('destLat', String(travelZoneCoords.lat));
      qs.set('destLng', String(travelZoneCoords.lng));
      const res = await fetch(`/api/israel-pulse?${qs.toString()}`);
      if (!res.ok) return;
      const data = (await res.json()) as ExtendedPulseData;
      setPulse(data);
      if (Array.isArray(data.events) && onPulseEventsLoaded) {
        onPulseEventsLoaded(data.events);
      }
    } catch {
      // retain existing snapshot
    }
  }, [city, coords, travelZoneCoords.lat, travelZoneCoords.lng, onPulseEventsLoaded]);

  useEffect(() => {
    void loadPulse();
    const id = window.setInterval(() => void loadPulse(), 3 * 60_000);
    return () => window.clearInterval(id);
  }, [loadPulse]);

  const weather = pulse?.weather;
  const destWeather = pulse?.destWeather ?? pulse?.bangkokWeather;
  const israelTempRounded = weather ? Math.round(weather.tempC) : null;
  const destTempRounded = destWeather ? Math.round(destWeather.tempC) : null;

  useEffect(() => {
    if (israelTempRounded === null) return;
    if (prevIsraelTempRef.current !== null && prevIsraelTempRef.current !== israelTempRounded) {
      const dir: TempDelta = israelTempRounded > prevIsraelTempRef.current ? 'up' : 'down';
      setIsraelTempFlash((prev) => ({ key: prev.key + 1, dir }));
    }
    prevIsraelTempRef.current = israelTempRounded;
  }, [israelTempRounded]);

  const israelIsDay = clock.israelHour >= 6 && clock.israelHour < 19;
  const destIsDay = clock.destHour >= 6 && clock.destHour < 19;
  const holiday = pulse?.nextHoliday;
  const fullDay = pulse?.dayOfWeekHe || clock.dayHe;
  const fullDate = pulse?.gregorianDateHe || clock.dateHe;

  const tempBlinkClass =
    israelTempFlash.dir === 'up'
      ? 'pulse-blink-temp-up'
      : israelTempFlash.dir === 'down'
        ? 'pulse-blink-temp-down'
        : '';

  const openTab = (tab: 'calendar' | 'weather' | 'markets' | 'radar' | 'broker') => {
    setPopoverOpen(false);
    onOpenElaboration?.(tab);
  };

  return (
    <div
      className="relative hidden lg:flex items-center shrink-0"
      onMouseEnter={() => setPopoverOpen(true)}
      onMouseLeave={() => setPopoverOpen(false)}
    >
      <div className="h-8 px-1.5 rounded-xl bg-[#f4f3ee]/80 dark:bg-[#10241e]/80 border border-[#e2e5dc]/80 dark:border-[#1c352c] inline-flex items-center gap-1 text-[11px] text-slate-700 dark:text-slate-200 whitespace-nowrap">
        {/* Press Time -> Calendar / World Clock */}
        <button
          type="button"
          onClick={() => openTab('calendar')}
          title="לחץ ללוח שנה מלא, תאריך עברי וחגים"
          className={`h-6 px-1.5 rounded-lg hover:bg-white dark:hover:bg-[#19352b] inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-[#0f5e43] dark:text-emerald-400 transition-colors ${
            israelTimeBlink > 0 ? 'pulse-blink-time' : ''
          }`}
          key={`il-t-${israelTimeBlink}`}
        >
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>{clock.israelTime}</span>
        </button>

        {/* Press Temp -> Full 7-Day & Hourly Forecast */}
        {israelTempRounded !== null && (
          <button
            type="button"
            onClick={() => openTab('weather')}
            title="לחץ לתחזית מלאה ל-7 ימים ושעתי"
            key={`il-w-${israelTempFlash.key}`}
            className={`h-6 px-1.5 rounded-lg hover:bg-white dark:hover:bg-[#19352b] inline-flex items-center gap-0.5 font-mono font-semibold tabular-nums text-[#8c621b] dark:text-[#e2b35b] transition-colors ${tempBlinkClass}`}
          >
            <span key={israelIsDay ? 'sun' : 'moon'} className="sun-moon-morph inline-flex">
              {israelIsDay ? (
                <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-indigo-400 dark:text-sky-300 shrink-0" />
              )}
            </span>
            <span>{israelTempRounded}°</span>
            {israelTempFlash.dir === 'up' && <ArrowUp className="w-2.5 h-2.5 text-amber-500" />}
            {israelTempFlash.dir === 'down' && <ArrowDown className="w-2.5 h-2.5 text-sky-500" />}
          </button>
        )}

        {/* Press Date -> Full Calendar */}
        {!compactOnScroll && (
          <button
            type="button"
            onClick={() => openTab('calendar')}
            title="לחץ ללוח שנה חודשי וחגים"
            key={`day-${dayBlink}`}
            className={`hidden xl:inline-flex h-6 px-1.5 rounded-lg hover:bg-white dark:hover:bg-[#19352b] items-center gap-1 text-slate-600 dark:text-slate-300 transition-colors ${
              dayBlink > 0 ? 'pulse-blink-day' : ''
            }`}
          >
            <Calendar className="w-3 h-3 shrink-0" />
            <span>{fullDay}</span>
            <span className="font-mono tabular-nums">{clock.shortDate}</span>
          </button>
        )}
      </div>

      {/* Hover/Click Popover with instant 1-click jump to every Elaboration Drawer */}
      {popoverOpen && (
        <div
          dir="rtl"
          className="absolute right-0 top-10 z-50 w-80 rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] shadow-2xl p-3.5 space-y-3 text-xs"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#e2e5dc] dark:border-[#1c352c]">
            <div className="space-y-0.5">
              <div className="font-bold text-slate-900 dark:text-white">{city || 'ישראל'}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {fullDay}, {fullDate}
              </div>
              {pulse?.hebrewDateHe && (
                <div className="text-[11px] text-[#0f5e43] dark:text-emerald-400 font-medium">
                  {pulse.hebrewDateHe}
                </div>
              )}
            </div>
            <div className="text-left">
              <div className="font-mono text-base font-bold tabular-nums text-slate-950 dark:text-white">
                {clock.israelTime}
              </div>
              {israelTempRounded !== null && (
                <div className="text-[11px] text-[#8c621b] dark:text-[#e2b35b] font-semibold inline-flex items-center gap-1">
                  {israelIsDay ? <Sun className="w-3 h-3 text-amber-500" /> : <Moon className="w-3 h-3 text-sky-400" />}
                  <span>
                    {israelTempRounded}° {weather?.conditionHe || ''}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-semibold">
              <Globe className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
              <span>{travelZoneLabelHe}</span>
            </div>
            <div className="inline-flex items-center gap-2 font-mono tabular-nums text-slate-700 dark:text-slate-200">
              <span>{clock.destTime}</span>
              {destTempRounded !== null && (
                <span className="inline-flex items-center gap-0.5 text-slate-500 dark:text-slate-400">
                  {destIsDay ? <Sun className="w-3 h-3 text-amber-500" /> : <Moon className="w-3 h-3 text-sky-400" />}
                  <span>{destTempRounded}°</span>
                </span>
              )}
            </div>
          </div>

          {holiday && (
            <div className="pt-2 border-t border-[#e2e5dc] dark:border-[#1c352c] flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-100">
                <Sparkles className="w-3.5 h-3.5 text-[#c79236]" />
                <span>{holiday.titleHe}</span>
              </span>
              {typeof holiday.daysUntil === 'number' && holiday.daysUntil >= 0 && (
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {holiday.daysUntil === 0 ? 'היום' : `בעוד ${holiday.daysUntil} ימים`}
                </span>
              )}
            </div>
          )}

          {onOpenElaboration && (
            <div className="pt-2 border-t border-[#e2e5dc] dark:border-[#1c352c] grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => openTab('calendar')}
                className="px-2.5 py-1.5 rounded-xl bg-[#f6f4ee] dark:bg-[#132922] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-800 dark:text-slate-100 font-bold text-[11px] text-right transition-colors"
              >
                לוח שנה וחגים
              </button>
              <button
                type="button"
                onClick={() => openTab('weather')}
                className="px-2.5 py-1.5 rounded-xl bg-[#f6f4ee] dark:bg-[#132922] hover:bg-amber-50 dark:hover:bg-amber-950/30 text-slate-800 dark:text-slate-100 font-bold text-[11px] text-right transition-colors"
              >
                תחזית 7 ימים
              </button>
              <button
                type="button"
                onClick={() => openTab('markets')}
                className="px-2.5 py-1.5 rounded-xl bg-[#f6f4ee] dark:bg-[#132922] hover:bg-blue-50 dark:hover:bg-blue-950/30 text-slate-800 dark:text-slate-100 font-bold text-[11px] text-right transition-colors"
              >
                שווקים ומניות
              </button>
              <button
                type="button"
                onClick={() => openTab('radar')}
                className="px-2.5 py-1.5 rounded-xl bg-[#f6f4ee] dark:bg-[#132922] hover:bg-cyan-50 dark:hover:bg-cyan-950/30 text-slate-800 dark:text-slate-100 font-bold text-[11px] text-right transition-colors"
              >
                מכ״מים ו-SpaceX
              </button>
              <button
                type="button"
                onClick={() => openTab('broker')}
                className="col-span-2 px-2.5 py-1.5 rounded-xl bg-[#0f5e43] hover:bg-[#0a4632] text-white font-bold text-[11px] text-center transition-colors"
              >
                מרכז עדכונים חי מהעולם →
              </button>
            </div>
          )}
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

type BreakingBeamColor = 'red' | 'yellow' | 'blue' | 'emerald';

interface UnifiedTickerItem {
  id: string;
  kind: 'breaking' | 'event';
  beamColor: BreakingBeamColor;
  categoryHe: string;
  title: string;
  link: string;
}

function resolveBeamColor(topicId?: string, title = '', kind: 'breaking' | 'event' = 'breaking'): BreakingBeamColor {
  if (kind === 'event') return 'emerald';
  const id = (topicId || '').toLowerCase();
  if (id === 'tabloids' || id === 'music_celebs') return 'yellow';
  if (id === 'economy' || id === 'invest_tech') return 'blue';
  if (id === 'parasha_barmitzvah' || id === 'unboxing_influencers') return 'emerald';
  const lower = title.toLowerCase();
  if (lower.includes('בורסה') || lower.includes('שקל') || lower.includes('דולר') || lower.includes('כלכל') || lower.includes('הייטק') || lower.includes('מניו')) {
    return 'blue';
  }
  if (lower.includes('רכילו') || lower.includes('סלב') || lower.includes('פפראצי') || lower.includes('השקה') || lower.includes('ריאליטי') || lower.includes('בידור')) {
    return 'yellow';
  }
  return 'red';
}

const BEAM_CLASS_MAP: Record<BreakingBeamColor, string> = {
  red: 'breaking-beam-wrap breaking-beam-red',
  yellow: 'breaking-beam-wrap breaking-beam-yellow',
  blue: 'breaking-beam-wrap breaking-beam-blue',
  emerald: 'breaking-beam-wrap breaking-beam-emerald',
};

const BEAM_PILL_LIT: Record<BreakingBeamColor, string> = {
  red: 'bg-red-600 text-white shadow-[0_0_12px_rgba(220,38,38,0.65)]',
  yellow: 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.65)]',
  blue: 'bg-blue-600 text-white shadow-[0_0_12px_rgba(37,99,235,0.65)]',
  emerald: 'bg-emerald-600 text-white shadow-[0_0_12px_rgba(16,185,129,0.60)]',
};

const BEAM_PILL_IDLE: Record<BreakingBeamColor, string> = {
  red: 'text-rose-600 dark:text-rose-400 hover:bg-rose-500/10',
  yellow: 'text-amber-600 dark:text-amber-300 hover:bg-amber-400/15',
  blue: 'text-blue-600 dark:text-sky-400 hover:bg-blue-500/10',
  emerald: 'text-[#0f5e43] dark:text-emerald-400 hover:bg-emerald-500/10',
};

const BEAM_DOT_COLOR: Record<BreakingBeamColor, string> = {
  red: 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.85)]',
  yellow: 'bg-amber-400 shadow-[0_0_8px_rgba(250,204,21,0.9)]',
  blue: 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.85)]',
  emerald: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.85)]',
};

/**
 * Unified Breaking News + Hot Events Auto-Flip Ticker.
 * Emits a color-coded sweeping light beam matching the headline category on every update.
 */
export function ContextRssAutoFlipBar({
  activeSubsite,
  hotEvents = [],
  compactOnScroll = false,
  inlineBottom = false,
  onStartTopicFromHeadline,
  onOpenNewsHub,
  compact = false,
}: ContextRssAutoFlipBarProps) {
  const [articles, setArticles] = useState<RssArticle[]>([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [beamFlashKey, setBeamFlashKey] = useState(0);
  const [isBeamLit, setIsBeamLit] = useState(false);
  const hasMountedRef = useRef(false);

  const triggerBeamFlash = useCallback(() => {
    setBeamFlashKey((k) => k + 1);
    setIsBeamLit(true);
  }, []);

  useEffect(() => {
    if (!isBeamLit) return;
    const id = window.setTimeout(() => setIsBeamLit(false), 1250);
    return () => window.clearTimeout(id);
  }, [isBeamLit, beamFlashKey]);

  const loadRss = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      try {
        const res = await fetch('/api/rss?source=all&topic=all');
        if (!res.ok) return;
        const data = (await res.json()) as { items?: RssArticle[] };
        if (Array.isArray(data.items) && data.items.length > 0) {
          setArticles(data.items);
          if (hasMountedRef.current) {
            triggerBeamFlash();
          }
        }
      } catch {
        // fallback headlines will be used
      } finally {
        if (manual) window.setTimeout(() => setRefreshing(false), 350);
      }
    },
    [triggerBeamFlash],
  );

  useEffect(() => {
    void loadRss(false);
    const id = window.setInterval(() => void loadRss(false), 3 * 60_000);
    return () => window.clearInterval(id);
  }, [loadRss]);

  const unifiedFeed = useMemo<UnifiedTickerItem[]>(() => {
    const priority = SUBSITE_RSS_PRIORITY[activeSubsite] || [
      'tabloids',
      'music_celebs',
      'invest_tech',
      'economy',
    ];
    const pool = [...articles, ...EXTRA_CONTEXT_HEADLINES];
    const seenTitles = new Set<string>();
    const deduped = pool.filter((item) => {
      const k = item.title.trim();
      if (!k || seenTitles.has(k)) return false;
      seenTitles.add(k);
      return true;
    });

    const scored = [...deduped]
      .sort((a, b) => {
        const aRank = priority.indexOf(a.topicId);
        const bRank = priority.indexOf(b.topicId);
        const aScore = aRank === -1 ? 99 : aRank;
        const bScore = bRank === -1 ? 99 : bRank;
        if (aScore !== bScore) return aScore - bScore;
        return (b.isLive ? 1 : 0) - (a.isLive ? 1 : 0);
      })
      .slice(0, 18)
      .map<UnifiedTickerItem>((item) => ({
        id: item.id,
        kind: 'breaking',
        beamColor: resolveBeamColor(item.topicId, item.title, 'breaking'),
        categoryHe: item.topicLabelHe || item.categoryHe || 'חדשות',
        title: item.title,
        link: item.link || '',
      }));

    const eventItems: UnifiedTickerItem[] = (hotEvents || []).slice(0, 6).map((ev, i) => ({
      id: `hot-ev-${ev.id || i}`,
      kind: 'event',
      beamColor: 'emerald',
      categoryHe: 'אירוע חם',
      title: `${ev.titleHe}${ev.cityHe ? ` · ${ev.cityHe}` : ''}`,
      link: '',
    }));

    const merged: UnifiedTickerItem[] = [];
    let evIdx = 0;
    for (let i = 0; i < scored.length; i += 1) {
      merged.push(scored[i]);
      if ((i + 1) % 2 === 0 && evIdx < eventItems.length) {
        merged.push(eventItems[evIdx]);
        evIdx += 1;
      }
    }
    while (evIdx < eventItems.length) {
      merged.push(eventItems[evIdx]);
      evIdx += 1;
    }

    return merged;
  }, [articles, activeSubsite, hotEvents]);

  useEffect(() => {
    setIndex(0);
  }, [activeSubsite]);

  useEffect(() => {
    if (paused || unifiedFeed.length <= 1) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % unifiedFeed.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, [paused, unifiedFeed.length]);

  const current = unifiedFeed[index % Math.max(1, unifiedFeed.length)];

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (current) {
      triggerBeamFlash();
    }
  }, [current?.id, triggerBeamFlash]);

  if (!current) return null;

  const goNext = () => setIndex((prev) => (prev + 1) % unifiedFeed.length);
  const goPrev = () => setIndex((prev) => (prev - 1 + unifiedFeed.length) % unifiedFeed.length);
  const isEvent = current.kind === 'event';
  const beamClass = isBeamLit ? BEAM_CLASS_MAP[current.beamColor] : '';

  return (
    <div
      key={`rss-flash-${beamFlashKey}`}
      dir="rtl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`flex items-center justify-between gap-2 min-w-0 overflow-hidden transition-colors duration-300 ${beamClass} ${
        inlineBottom
          ? 'flex-1 h-8 px-2'
          : compact
            ? 'px-3 py-1.5 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800/80'
            : 'px-3 sm:px-6 lg:px-8 h-9 border-b border-[#e2e5dc]/80 dark:border-[#1c352c]/80 bg-[#f8f7f2]/95 dark:bg-[#0a1915]/95'
      }`}
    >
      <div className="relative z-10 flex items-center gap-2 min-w-0 flex-1">
        <span
          aria-hidden="true"
          className={`w-2 h-2 rounded-full shrink-0 transition-all duration-300 ${BEAM_DOT_COLOR[current.beamColor]}`}
        />
        <button
          type="button"
          onClick={onOpenNewsHub}
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-all duration-300 ${
            isBeamLit ? BEAM_PILL_LIT[current.beamColor] : BEAM_PILL_IDLE[current.beamColor]
          }`}
        >
          {isEvent ? (
            <Ticket className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Flame className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{isEvent ? 'אירוע חם' : current.beamColor === 'yellow' ? 'בידור' : current.beamColor === 'blue' ? 'כלכלה' : 'מבזק'}</span>
        </button>

        {!compactOnScroll && (
          <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0 hidden xl:inline">
            {current.categoryHe}
          </span>
        )}

        {current.link ? (
          <a
            href={current.link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-slate-900 dark:text-slate-100 hover:underline truncate flex items-center gap-1 min-w-0"
            title={current.title}
          >
            <span className="truncate">{current.title}</span>
            <ExternalLink className="w-3 h-3 text-slate-400 shrink-0 hidden 2xl:inline" />
          </a>
        ) : (
          <button
            type="button"
            onClick={onOpenNewsHub}
            className="text-xs font-medium text-slate-900 dark:text-slate-100 hover:underline truncate text-right min-w-0"
            title={current.title}
          >
            {current.title}
          </button>
        )}
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onClick={() => onStartTopicFromHeadline(current.title, current.link)}
          className="hidden lg:inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-[#0f5e43] dark:hover:text-emerald-400 hover:bg-[#eff3ee] dark:hover:bg-[#132922] whitespace-nowrap transition-colors"
          title="פתח דיון בקהילה על מבזק זה"
        >
          <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
          {!compactOnScroll && <span className="hidden 2xl:inline">דיון</span>}
        </button>

        <button
          type="button"
          onClick={goPrev}
          aria-label="מבזק קודם"
          className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-[#eff3ee] dark:hover:bg-[#132922] transition-colors"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="מבזק הבא"
          className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-[#eff3ee] dark:hover:bg-[#132922] transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => void loadRss(true)}
          aria-label="רענן מבזקים"
          className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-[#eff3ee] dark:hover:bg-[#132922] transition-colors"
        >
          <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>
    </div>
  );
}
