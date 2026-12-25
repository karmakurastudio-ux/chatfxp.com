import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Baby,
  BookOpen,
  Calendar,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  Flame,
  HeartPulse,
  Link2,
  MapPin,
  Minus,
  Plane,
  Radio,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
} from 'lucide-react';
import { ISRAEL_ONLY_CITIES, WORLD_CITIES } from '../types/portal';
import type {
  AirportLoadStatus,
  DailyUtilitySectionId,
  ShabbatZmanimInfo,
} from '../types/portalSuite';
import {
  ANNUAL_VACATION_SCHEDULE,
  BABY_NAMES_DIRECTORY,
  BLESSINGS_DIRECTORY,
  BROADCAST_EVENT_SCHEDULE,
  buildHebrewGregorianMonth,
  fetchBenGurionAirportLoad,
  fetchShabbatAndZmanim,
  HEALTH_INDEX_DIRECTORY,
  PRICE_DEALS_DIRECTORY,
  WEEKLY_HITLIST_CHART,
} from '../services/portalUtilitiesService';
import { ThreadedTalkbacksSection } from './ThreadedTalkbacksSection';

const UTILITY_TABS: {
  id: DailyUtilitySectionId;
  labelHe: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'shabbat', labelHe: 'זמני שבת והיום', icon: Sun },
  { id: 'calendar', labelHe: 'לוח עברי-לועזי', icon: Calendar },
  { id: 'vacations', labelHe: 'לוח חופשות', icon: CalendarDays },
  { id: 'airport', labelHe: 'מד עומס בנתב״ג', icon: Plane },
  { id: 'names', labelHe: 'פירוש שמות', icon: Baby },
  { id: 'blessings', labelHe: 'ברכות ותפילות', icon: BookOpen },
  { id: 'deals', labelHe: 'השוואת מחירים', icon: ShoppingBag },
  { id: 'health', labelHe: 'אינדקס מחלות', icon: HeartPulse },
  { id: 'charts', labelHe: 'היטליסט שבועי', icon: Flame },
  { id: 'schedule', labelHe: 'לוח שידורים', icon: Radio },
];

interface DailyUtilitiesHubProps {
  initialSection?: DailyUtilitySectionId;
  selectedCity: string;
  onChangeCity: (city: string) => void;
  currentUserName: string;
  onOpenHoroscope: () => void;
  onBackHome: () => void;
  onNotify: (msg: string) => void;
  onSelectAuthor?: (authorName: string) => void;
}

export const DailyUtilitiesHub: React.FC<DailyUtilitiesHubProps> = ({
  initialSection = 'shabbat',
  selectedCity,
  onChangeCity,
  currentUserName,
  onOpenHoroscope,
  onBackHome,
  onNotify,
  onSelectAuthor,
}) => {
  const [section, setSection] = useState<DailyUtilitySectionId>(initialSection);
  const [shabbatInfo, setShabbatInfo] = useState<ShabbatZmanimInfo | null>(null);
  const [airportInfo, setAirportInfo] = useState<AirportLoadStatus | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Interactive Calendar state
  const now = useMemo(() => new Date(), []);
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());

  // Mini-directory filter states
  const [nameQuery, setNameQuery] = useState('');
  const [nameGender, setNameGender] = useState<'הכל' | 'בנים' | 'בנות' | 'יוניסקס'>('הכל');
  const [nameOrigin, setNameOrigin] = useState<'הכל' | 'תנ״כי' | 'עברי מודרני' | 'טבע ונוף' | 'בינלאומי'>('הכל');
  const [openBlessingId, setOpenBlessingId] = useState<string>(BLESSINGS_DIRECTORY[0].id);
  const [blessingCat, setBlessingCat] = useState<string>('הכל');
  const [dealCat, setDealCat] = useState<string>('הכל');
  const [healthQuery, setHealthQuery] = useState('');
  const [healthLetter, setHealthLetter] = useState<string>('הכל');
  const [chartCat, setChartCat] = useState<'הכל' | 'מוזיקה ישראלית' | 'פודקאסטים' | 'טרנדים ברשת'>('הכל');

  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    let active = true;
    void fetchShabbatAndZmanim(selectedCity).then((data) => {
      if (active) setShabbatInfo(data);
    });
    return () => {
      active = false;
    };
  }, [selectedCity]);

  useEffect(() => {
    if (section !== 'airport') return;
    let active = true;
    void fetchBenGurionAirportLoad().then((data) => {
      if (active) setAirportInfo(data);
    });
    return () => {
      active = false;
    };
  }, [section]);

  const calendarMonthData = useMemo(
    () => buildHebrewGregorianMonth(calYear, calMonth),
    [calYear, calMonth],
  );

  const filteredNames = useMemo(() => {
    const q = nameQuery.trim();
    return BABY_NAMES_DIRECTORY.filter((n) => {
      if (nameGender !== 'הכל' && n.gender !== nameGender) return false;
      if (nameOrigin !== 'הכל' && n.origin !== nameOrigin) return false;
      if (q && !n.nameHe.includes(q) && !n.meaningHe.includes(q)) return false;
      return true;
    });
  }, [nameQuery, nameGender, nameOrigin]);

  const filteredBlessings = useMemo(
    () =>
      blessingCat === 'הכל'
        ? BLESSINGS_DIRECTORY
        : BLESSINGS_DIRECTORY.filter((b) => b.categoryHe === blessingCat),
    [blessingCat],
  );

  const filteredDeals = useMemo(
    () =>
      dealCat === 'הכל'
        ? PRICE_DEALS_DIRECTORY
        : PRICE_DEALS_DIRECTORY.filter((d) => d.categoryHe === dealCat),
    [dealCat],
  );

  const filteredHealth = useMemo(() => {
    const q = healthQuery.trim();
    return HEALTH_INDEX_DIRECTORY.filter((h) => {
      if (healthLetter !== 'הכל' && h.letter !== healthLetter) return false;
      if (q && !h.titleHe.includes(q) && !h.summaryHe.includes(q)) return false;
      return true;
    });
  }, [healthQuery, healthLetter]);

  const filteredChart = useMemo(
    () =>
      chartCat === 'הכל'
        ? WEEKLY_HITLIST_CHART
        : WEEKLY_HITLIST_CHART.filter((c) => c.category === chartCat),
    [chartCat],
  );

  const activeTabMeta = UTILITY_TABS.find((t) => t.id === section) || UTILITY_TABS[0];

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 60) return;
    const idx = UTILITY_TABS.findIndex((t) => t.id === section);
    const nextIdx = delta > 0 ? Math.min(UTILITY_TABS.length - 1, idx + 1) : Math.max(0, idx - 1);
    if (nextIdx !== idx) setSection(UTILITY_TABS[nextIdx].id);
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/?utility=${section}`;
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopiedLink(true);
    onNotify('הקישור הועתק');
    window.setTimeout(() => setCopiedLink(false), 2200);
  };

  const shiftCalendarMonth = (dir: -1 | 1) => {
    const next = new Date(calYear, calMonth + dir, 1);
    setCalYear(next.getFullYear());
    setCalMonth(next.getMonth());
  };

  return (
    <div
      dir="rtl"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="max-w-5xl mx-auto space-y-4"
    >
      {/* Top Spotlight Header + Horizontal Scrollable Utility Switcher */}
      <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/70 dark:border-sky-500/25 p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
              <activeTabMeta.icon className="w-5 h-5 text-sky-600 dark:text-sky-400" />
              <span>חשוב לדעת · {activeTabMeta.labelHe}</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              כלי עזר יומיים לישראל — זמני שבת, לוח עברי, מד נתב״ג, שמות, ברכות, דילים ואינדקס בריאות
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onOpenHoroscope}
              className="h-9 px-3 rounded-xl bg-purple-500/12 text-purple-800 dark:text-purple-200 hover:bg-purple-600 hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>הורוסקופ</span>
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className={`h-9 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                copiedLink
                  ? 'bg-emerald-600 text-white'
                  : 'bg-sky-500/12 text-sky-800 dark:text-sky-200 hover:bg-sky-600 hover:text-white'
              }`}
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'הקישור הועתק' : 'העתק קישור'}</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="h-9 px-3 rounded-xl bg-slate-100 dark:bg-[#11282e] text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-[#0f5e43] hover:text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>חזרה</span>
            </button>
          </div>
        </div>

        {/* Luminous Spotlight Carousel Tabs */}
        <div
          role="tablist"
          aria-label="כלי חשוב לדעת"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        >
          {UTILITY_TABS.map((t) => {
            const Icon = t.icon;
            const active = section === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSection(t.id)}
                className={`min-h-[40px] px-3.5 rounded-2xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'spotlight-tab-crystal'
                    : 'bg-slate-100/85 dark:bg-[#0f242c] text-slate-700 dark:text-slate-200 hover:bg-sky-500/15'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.labelHe}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 1. SHABBAT & DAILY ZMANIM */}
      {section === 'shabbat' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
                זמני כניסת שבת וזמני היום · {shabbatInfo?.city || selectedCity}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {shabbatInfo?.parashaHe || 'פרשת השבוע'} · {shabbatInfo?.shabbatDateHe || 'שבת קודש הקרובה'}
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
              <MapPin className="w-4 h-4 text-sky-600" />
              <select
                value={selectedCity}
                onChange={(e) => onChangeCity(e.target.value)}
                className="h-9 px-3 rounded-xl bg-[#f4f7f2] dark:bg-[#0f242c] border border-slate-200 dark:border-sky-900/60 text-xs font-bold text-slate-900 dark:text-white"
              >
                {!ISRAEL_ONLY_CITIES.some((c) => c.name === selectedCity) &&
                  !WORLD_CITIES.some((c) => c.name === selectedCity) &&
                  selectedCity && <option value={selectedCity}>{selectedCity} (מקומי)</option>}
                <optgroup label="ישראל ויישובים">
                  {ISRAEL_ONLY_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="ערים בעולם">
                  {WORLD_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.country})
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
              <div className="text-xs font-bold text-amber-800 dark:text-amber-300">הדלקת נרות</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-slate-950 dark:text-white">
                {shabbatInfo?.candleLighting || '16:33'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">ערב שבת לפי שעון מקומי</div>
            </div>
            <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
              <div className="text-xs font-bold text-indigo-800 dark:text-indigo-300">צאת השבת (הבדלה)</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-slate-950 dark:text-white">
                {shabbatInfo?.havdalah || '17:34'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">מוצאי שבת קודש</div>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
              <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">פרשת השבוע</div>
              <div className="mt-1 text-xl font-extrabold text-slate-950 dark:text-white">
                {shabbatInfo?.parashaHe || 'פרשת השבוע'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                מקור: Hebcal {shabbatInfo?.live ? '· מעודכן חי' : '· מטמון מקומי'}
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-sky-600" />
              <span>זמני היום ההלכתיים להיום</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  ['עלות השחר', shabbatInfo?.zmanim.alotHaShachar || '05:19'],
                  ['הנץ החמה (זריחה)', shabbatInfo?.zmanim.sunrise || '06:36'],
                  ['סוף זמן ק״ש (גר״א)', shabbatInfo?.zmanim.sofZmanShma || '09:14'],
                  ['חצות היום', shabbatInfo?.zmanim.chatzot || '11:40'],
                  ['מנחה גדולה', shabbatInfo?.zmanim.minchaGedola || '12:10'],
                  ['פלג המנחה', shabbatInfo?.zmanim.plagHaMincha || '15:39'],
                  ['שקיעת החמה', shabbatInfo?.zmanim.sunset || '16:45'],
                  ['צאת הכוכבים', shabbatInfo?.zmanim.tzeitHaKochavim || '17:12'],
                ] as const
              ).map(([label, time]) => (
                <div
                  key={label}
                  className="p-3 rounded-xl bg-slate-50/90 dark:bg-[#0e222a] border border-slate-200/70 dark:border-sky-900/40 flex items-center justify-between gap-2"
                >
                  <span className="text-[11.5px] font-semibold text-slate-600 dark:text-slate-300">{label}</span>
                  <span className="font-mono text-xs font-extrabold text-slate-950 dark:text-white">{time}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 2. INTERACTIVE HEBREW-GREGORIAN CALENDAR */}
      {section === 'calendar' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => shiftCalendarMonth(-1)}
              className="h-9 px-3 rounded-xl bg-slate-100 dark:bg-[#0f242c] text-xs font-bold inline-flex items-center gap-1"
            >
              <ChevronRight className="w-4 h-4" />
              <span>חודש קודם</span>
            </button>
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
              {calendarMonthData.monthTitleHe}
            </h2>
            <button
              type="button"
              onClick={() => shiftCalendarMonth(1)}
              className="h-9 px-3 rounded-xl bg-slate-100 dark:bg-[#0f242c] text-xs font-bold inline-flex items-center gap-1"
            >
              <span>חודש הבא</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
            {['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'שבת'].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: calendarMonthData.leadingEmptyCells }).map((_, idx) => (
              <div key={`empty-${idx}`} className="min-h-[62px] rounded-xl bg-slate-50/40 dark:bg-[#0b1b22]/40" />
            ))}
            {calendarMonthData.cells.map((cell) => (
              <div
                key={cell.isoDate}
                className={`min-h-[66px] p-1.5 sm:p-2 rounded-xl border flex flex-col justify-between transition-colors ${
                  cell.isToday
                    ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                    : cell.isShabbat
                    ? 'bg-indigo-50/90 dark:bg-indigo-950/35 border-indigo-200/70 dark:border-indigo-800/40'
                    : 'bg-slate-50/90 dark:bg-[#0e222a] border-slate-200/70 dark:border-sky-900/40'
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="font-mono text-xs sm:text-sm font-extrabold">{cell.day}</span>
                  <span
                    className={`text-[10.5px] font-bold ${
                      cell.isToday ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {cell.hebrewDayHe}
                  </span>
                </div>
                <div className="truncate text-[10px] font-semibold">
                  {cell.holidayHe ? (
                    <span className={cell.isToday ? 'text-amber-200' : 'text-rose-600 dark:text-rose-400'}>
                      {cell.holidayHe}
                    </span>
                  ) : (
                    <span className={cell.isToday ? 'text-sky-100' : 'text-slate-400'}>
                      {cell.hebrewMonthHe}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. ANNUAL VACATION & SCHOOL BREAK SCHEDULE */}
      {section === 'vacations' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-3">
          <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
            לוח חופשות שנתי — מערכת החינוך וימי שבתון בישראל
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ANNUAL_VACATION_SCHEDULE.map((v) => (
              <article
                key={v.id}
                className="p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0e222a] border border-slate-200/70 dark:border-sky-900/40 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">{v.titleHe}</h3>
                  <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300 shrink-0">
                    {v.appliesTo}
                  </span>
                </div>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {v.hebrewDateHe} · {v.gregorianRangeHe}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{v.notesHe}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 4. BEN GURION AIRPORT LOAD METER */}
      {section === 'airport' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
                מד עומס בנתב״ג (נמל התעופה בן גוריון · TLV)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                עודכן לשעה {airportInfo?.updatedAtHe || '--:--'} · מומלץ להגיע {airportInfo?.recommendedArrivalHours || 3} שעות לפני הטיסה
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-xl text-xs font-extrabold ${
                airportInfo?.terminal3Level === 'גבוה' || airportInfo?.terminal3Level === 'עמוס מאוד'
                  ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  : 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
              }`}
            >
              טרמינל 3: עומס {airportInfo?.terminal3Level || 'בינוני'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ['בידוק ביטחוני', `${airportInfo?.securityWaitMin ?? 16} דק׳`],
              ['צ׳ק-אין ומסירת כבודה', `${airportInfo?.checkinWaitMin ?? 22} דק׳`],
              ['ביקורת דרכונים', `${airportInfo?.passportWaitMin ?? 10} דק׳`],
              ['טרמינל 1', `עומס ${airportInfo?.terminal1Level || 'נמוך'}`],
            ].map(([label, val]) => (
              <div
                key={label}
                className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-[#0e222a] border border-slate-200/70 dark:border-sky-900/40"
              >
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{label}</div>
                <div className="mt-1 text-lg font-extrabold text-slate-950 dark:text-white font-mono">
                  {val}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-sky-500/10 text-sky-900 dark:text-sky-200 font-semibold">
              המראות מתוכננות היום: <strong className="font-mono">{airportInfo?.departuresToday ?? 186}</strong>
            </div>
            <div className="p-3 rounded-xl bg-sky-500/10 text-sky-900 dark:text-sky-200 font-semibold">
              נחיתות היום: <strong className="font-mono">{airportInfo?.arrivalsToday ?? 179}</strong>
            </div>
            <div className="p-3 rounded-xl bg-sky-500/10 text-sky-900 dark:text-sky-200 font-semibold">
              אומדן נוסעים יומי: <strong className="font-mono">{(airportInfo?.passengersEstimate ?? 53800).toLocaleString()}</strong>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#0e222a] p-3 rounded-xl">
            💡 טיפ לנוסעים: {airportInfo?.tipHe}
          </p>
        </section>
      )}

      {/* 5. BABY NAME MEANINGS DIRECTORY */}
      {section === 'names' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
              פירוש שמות לתינוקות ({filteredNames.length})
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={nameQuery}
                onChange={(e) => setNameQuery(e.target.value)}
                placeholder="חפשו שם או פירוש..."
                className="w-full h-9 pr-8 pl-3 rounded-xl bg-[#f4f7f2] dark:bg-[#0f242c] border border-slate-200 dark:border-sky-900/60 text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['הכל', 'בנים', 'בנות', 'יוניסקס'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setNameGender(g)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-colors ${
                  nameGender === g
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 dark:bg-[#0f242c] text-slate-700 dark:text-slate-200'
                }`}
              >
                {g}
              </button>
            ))}
            <span aria-hidden="true" className="text-slate-300">|</span>
            {(['הכל', 'תנ״כי', 'עברי מודרני', 'טבע ונוף', 'בינלאומי'] as const).map((orig) => (
              <button
                key={orig}
                type="button"
                onClick={() => setNameOrigin(orig)}
                className={`px-2.5 py-1 rounded-xl text-[11.5px] font-semibold transition-colors ${
                  nameOrigin === orig
                    ? 'bg-[#0f5e43] text-white'
                    : 'bg-slate-100 dark:bg-[#0f242c] text-slate-600 dark:text-slate-300'
                }`}
              >
                {orig}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredNames.map((entry) => (
              <article
                key={entry.id}
                className="p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0e222a] border border-slate-200/70 dark:border-sky-900/40 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold text-slate-950 dark:text-white">{entry.nameHe}</h3>
                  <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300">
                    {entry.gender} · {entry.origin}
                  </span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{entry.meaningHe}</p>
                <div className="pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  נומרולוגיה: <strong className="font-mono">{entry.numerologyValue}</strong> · {entry.traitsHe}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 6. BLESSINGS & PRAYERS ACCORDION */}
      {section === 'blessings' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
              ברכות, תפילות ותפילת הדרך
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {['הכל', 'שבת וחג', 'אוכל ושתייה', 'דרך והגנה', 'בוקר ולילה', 'אירועים מיוחדים'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setBlessingCat(cat)}
                  className={`px-2.5 py-1 rounded-xl text-[11.5px] font-bold ${
                    blessingCat === cat
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-100 dark:bg-[#0f242c] text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {filteredBlessings.map((b) => {
              const isOpen = openBlessingId === b.id;
              return (
                <div
                  key={b.id}
                  className="rounded-2xl bg-slate-50/90 dark:bg-[#0e222a] border border-slate-200/70 dark:border-sky-900/40 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenBlessingId(isOpen ? '' : b.id)}
                    aria-expanded={isOpen}
                    className="w-full px-4 py-3 text-right flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-sm font-extrabold text-slate-950 dark:text-white">{b.titleHe}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {b.categoryHe} · {b.whenToSayHe}
                      </div>
                    </div>
                    {isOpen ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 pt-1 border-t border-slate-200/70 dark:border-sky-900/40 space-y-2.5">
                      <p className="text-base leading-loose font-serif text-slate-950 dark:text-amber-100">
                        {b.textHe}
                      </p>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{b.shortNoteHe}</span>
                        <button
                          type="button"
                          onClick={() => {
                            if (navigator.clipboard) void navigator.clipboard.writeText(b.textHe).catch(() => {});
                            onNotify(`נוסח "${b.titleHe}" הועתק`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-sky-600 text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
                        >
                          <Copy className="w-3 h-3" />
                          <span>העתק נוסח</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 7. PRICE COMPARISON / DEALS GRID */}
      {section === 'deals' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
              השוואת מחירים וסיילים חמים
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {['הכל', 'אלקטרוניקה', 'בית ועיצוב', 'אופנה ולייפסטייל', 'סופר ופארם', 'טיסות ונופש'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setDealCat(cat)}
                  className={`px-2.5 py-1 rounded-xl text-[11.5px] font-bold ${
                    dealCat === cat
                      ? 'bg-[#0f5e43] text-white'
                      : 'bg-slate-100 dark:bg-[#0f242c] text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredDeals.map((deal) => (
              <article
                key={deal.id}
                className="p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0e222a] border border-slate-200/70 dark:border-sky-900/40 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-sky-700 dark:text-sky-300">{deal.categoryHe}</span>
                    <span className="font-mono font-extrabold text-rose-600 dark:text-rose-400">
                      -{deal.discountPct}%
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-950 dark:text-white leading-snug">
                    {deal.titleHe}
                  </h3>
                  <div className="text-[11.5px] text-slate-500 dark:text-slate-400">
                    {deal.merchantHe} · {deal.cityOrOnline}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/70 dark:border-sky-900/40 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-lg font-extrabold text-[#0f5e43] dark:text-emerald-400">
                      ₪{deal.dealPriceIls.toLocaleString()}
                    </span>{' '}
                    <span className="font-mono text-xs line-through text-slate-400">
                      ₪{deal.originalPriceIls.toLocaleString()}
                    </span>
                  </div>
                  {deal.couponCode ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (navigator.clipboard) void navigator.clipboard.writeText(deal.couponCode!).catch(() => {});
                        onNotify(`קוד קופון ${deal.couponCode} הועתק!`);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 text-amber-800 dark:text-amber-200 hover:bg-amber-500 hover:text-white text-[11px] font-mono font-bold transition-colors"
                    >
                      קופון: {deal.couponCode}
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-500">{deal.validUntilHe}</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 8. DISEASE & MEDICATION A-Z INDEX (WITH DISCLAIMER) */}
      {section === 'health' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-4">
          <div className="p-3 rounded-2xl bg-amber-500/12 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-100">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p>
              <strong>הבהרה רפואית:</strong> המידע באינדקס זה הינו אינפורמטיבי וכללי בלבד ואינו מהווה תחליף
              לייעוץ רפואי, אבחון או מרשם מרופא/ה או רוקח/ת מוסמכים. במקרה חירום חייגו 101 למד״א.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {['הכל', 'א', 'ב', 'ד', 'מ', 'פ', 'ש'].map((ltr) => (
                <button
                  key={ltr}
                  type="button"
                  onClick={() => setHealthLetter(ltr)}
                  className={`min-w-[34px] h-8 px-2.5 rounded-xl text-xs font-extrabold ${
                    healthLetter === ltr
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-100 dark:bg-[#0f242c] text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {ltr}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={healthQuery}
                onChange={(e) => setHealthQuery(e.target.value)}
                placeholder="חיפוש מחלה, תרופה או בדיקה..."
                className="w-full h-9 pr-8 pl-3 rounded-xl bg-[#f4f7f2] dark:bg-[#0f242c] border border-slate-200 dark:border-sky-900/60 text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredHealth.map((h) => (
              <article
                key={h.id}
                className="p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0e222a] border border-slate-200/70 dark:border-sky-900/40 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">{h.titleHe}</h3>
                  <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300 shrink-0">
                    {h.categoryHe}
                  </span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{h.summaryHe}</p>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  <strong>שימושים / הקלה:</strong> {h.symptomsOrUsesHe}
                </div>
                <div className="text-[11.5px] text-rose-700 dark:text-rose-300 font-semibold">
                  מתי לפנות לרופא: {h.whenToSeeDoctorHe}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 9. WEEKLY CHARTS / HITLIST LEADERBOARD */}
      {section === 'charts' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
              היטליסט שבועי · מצעד המוזיקה, הפודקאסטים והטרנדים
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(['הכל', 'מוזיקה ישראלית', 'פודקאסטים', 'טרנדים ברשת'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setChartCat(cat)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold ${
                    chartCat === cat
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-100 dark:bg-[#0f242c] text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <ol className="divide-y divide-slate-200/70 dark:divide-sky-900/40">
            {filteredChart.map((row) => {
              const delta = row.prevRank - row.rank;
              return (
                <li key={row.rank} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-[#0f242c] font-mono text-sm font-extrabold text-slate-900 dark:text-white flex items-center justify-center shrink-0">
                      {row.rank}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-slate-950 dark:text-white truncate">
                        {row.titleHe}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {row.artistOrCreatorHe} · {row.category} · {row.weeksOnChart} שבועות במצעד
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline font-mono text-xs font-bold text-slate-700 dark:text-slate-200">
                      {row.metricLabelHe}
                    </span>
                    <span
                      className={`inline-flex items-center gap-0.5 text-xs font-mono font-bold ${
                        delta > 0
                          ? 'text-emerald-600'
                          : delta < 0
                          ? 'text-rose-500'
                          : 'text-slate-400'
                      }`}
                    >
                      {delta > 0 ? (
                        <ArrowUp className="w-3.5 h-3.5" />
                      ) : delta < 0 ? (
                        <ArrowDown className="w-3.5 h-3.5" />
                      ) : (
                        <Minus className="w-3.5 h-3.5" />
                      )}
                      {delta !== 0 ? Math.abs(delta) : ''}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* 10. BROADCAST & EVENT SCHEDULE */}
      {section === 'schedule' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-3">
          <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
            לוח שידורים ואירועי LIVE להערב
          </h2>
          <div className="divide-y divide-slate-200/70 dark:divide-sky-900/40">
            {BROADCAST_EVENT_SCHEDULE.map((item) => (
              <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start gap-3">
                  <span className="font-mono text-sm font-extrabold text-sky-700 dark:text-sky-300 w-14 shrink-0">
                    {item.timeHe}
                  </span>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-extrabold text-slate-950 dark:text-white">
                        {item.titleHe}
                      </span>
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        {item.channelHe}
                      </span>
                      {item.isLiveNow && (
                        <span className="text-[10.5px] font-extrabold text-rose-600 dark:text-rose-400">
                          ● משודר כעת
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{item.descriptionHe}</p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-slate-500 shrink-0">{item.categoryHe}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Threaded Talkbacks & Typo Report */}
      <ThreadedTalkbacksSection
        key={`utility-${section}`}
        contextKey={`utility-${section}`}
        contextTitleHe={activeTabMeta.labelHe}
        shareUrl={
          typeof window !== 'undefined' ? `${window.location.origin}/?utility=${section}` : undefined
        }
        currentUserName={currentUserName}
        currentUserCity={selectedCity}
        onNotify={onNotify}
        onSelectAuthor={onSelectAuthor}
      />
    </div>
  );
};
