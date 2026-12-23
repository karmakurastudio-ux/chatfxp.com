import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BookOpen,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Copy,
  Flame,
  MapPin,
  MessageSquare,
  Plus,
  ScrollText,
  Search,
  Shuffle,
  Square,
  Sun,
  Trash2,
  Type,
} from 'lucide-react';
import { ISRAEL_CITIES } from '../types/portal';
import type { ShabbatZmanimInfo } from '../types/portalSuite';
import { BLESSINGS_DIRECTORY, fetchShabbatAndZmanim } from '../services/portalUtilitiesService';
import {
  addMinutesToHHMM,
  ALL_150_PSALMS,
  calculateBearingToKotel,
  computeNextZmanCountdown,
  estimateNextGregorianForHebrewDate,
  getCityCoordinates,
  getFastDayAlert,
  getOmerDayInfo,
  HEBREW_MONTHS_LIST,
  numberToHebrewLetters,
  SIDDUR_PRAYERS,
  type HebrewReminderEntry,
  type SiddurNusach,
  type SiddurOccasion,
} from '../services/spiritualityService';

type TraditionTabId =
  | 'zmanim'
  | 'siddur'
  | 'psalms'
  | 'blessings'
  | 'omer'
  | 'compass'
  | 'reminders';

const OMER_STORAGE_KEY = 'chatfxp-omer-checked-v1';
const REMINDERS_STORAGE_KEY = 'chatfxp-hebrew-reminders-v1';

interface PrayersTraditionSubmoduleProps {
  selectedCity: string;
  onChangeCity: (city: string) => void;
  onOpenParashaDiscussion: (parashaNameHe: string) => void;
  onNotify: (msg: string) => void;
}

export const PrayersTraditionSubmodule: React.FC<PrayersTraditionSubmoduleProps> = ({
  selectedCity,
  onChangeCity,
  onOpenParashaDiscussion,
  onNotify,
}) => {
  const [tab, setTab] = useState<TraditionTabId>('zmanim');

  // Zmanim & live countdown
  const [shabbatInfo, setShabbatInfo] = useState<ShabbatZmanimInfo | null>(null);
  const [tickNow, setTickNow] = useState(() => new Date());

  // Siddur state
  const [nusach, setNusach] = useState<SiddurNusach>('עדות המזרח');
  const [occasion, setOccasion] = useState<SiddurOccasion>('חול');
  const [siddurFontPx, setSiddurFontPx] = useState<number>(17);

  // Psalms state
  const [psalmFilterMode, setPsalmFilterMode] = useState<'week' | 'month' | 'all'>('week');
  const [psalmWeekday, setPsalmWeekday] = useState<number>(() => new Date().getDay());
  const [psalmMonthDay, setPsalmMonthDay] = useState<number>(1);
  const [psalmQuery, setPsalmQuery] = useState('');
  const [selectedPsalmChapter, setSelectedPsalmChapter] = useState<number>(121);

  // Blessings accordion state
  const [blessingQuery, setBlessingQuery] = useState('');
  const [openBlessingId, setOpenBlessingId] = useState<string>(BLESSINGS_DIRECTORY[0].id);

  // Omer tracker state
  const [selectedOmerDay, setSelectedOmerDay] = useState<number>(18);
  const [checkedOmerDays, setCheckedOmerDays] = useState<number[]>(() => {
    try {
      const raw = window.localStorage.getItem(OMER_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  });

  // Kotel Compass state
  const [liveCoords, setLiveCoords] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [compassLiveEnabled, setCompassLiveEnabled] = useState(false);

  // Personal Hebrew Date Reminders
  const [reminders, setReminders] = useState<HebrewReminderEntry[]>(() => {
    try {
      const raw = window.localStorage.getItem(REMINDERS_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as HebrewReminderEntry[];
    } catch {
      // ignore
    }
    return [
      {
        id: 'rem-sample-1',
        labelHe: 'יום הולדת עברי אישי (דוגמה)',
        kind: 'יום הולדת עברי',
        hebrewDay: 15,
        hebrewMonthHe: 'שבט',
        nextGregorianEstimateHe: estimateNextGregorianForHebrewDate(15, 'שבט'),
      },
    ];
  });
  const [remLabel, setRemLabel] = useState('');
  const [remKind, setRemKind] = useState<HebrewReminderEntry['kind']>('יום הולדת עברי');
  const [remDay, setRemDay] = useState<number>(15);
  const [remMonth, setRemMonth] = useState<string>('ניסן');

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
    if (tab !== 'zmanim') return;
    const id = window.setInterval(() => setTickNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [tab]);

  useEffect(() => {
    if (!compassLiveEnabled) return;
    const handler = (ev: DeviceOrientationEvent) => {
      const webkitHeading = (ev as DeviceOrientationEvent & { webkitCompassHeading?: number })
        .webkitCompassHeading;
      if (typeof webkitHeading === 'number') {
        setDeviceHeading(Math.round(webkitHeading));
      } else if (typeof ev.alpha === 'number') {
        setDeviceHeading(Math.round((360 - ev.alpha) % 360));
      }
    };
    window.addEventListener('deviceorientation', handler, true);
    return () => window.removeEventListener('deviceorientation', handler, true);
  }, [compassLiveEnabled]);

  const orderedZmanim = useMemo(() => {
    const z = shabbatInfo?.zmanim;
    const sunset = z?.sunset || '16:45';
    return [
      { labelHe: 'עלות השחר', timeHHMM: z?.alotHaShachar || '05:19' },
      { labelHe: 'הנץ החמה (זריחה)', timeHHMM: z?.sunrise || '06:36' },
      { labelHe: 'סוף זמן קריאת שמע', timeHHMM: z?.sofZmanShma || '09:14' },
      { labelHe: 'חצות היום', timeHHMM: z?.chatzot || '11:40' },
      { labelHe: 'מנחה גדולה', timeHHMM: z?.minchaGedola || '12:10' },
      { labelHe: 'פלג המנחה', timeHHMM: z?.plagHaMincha || '15:39' },
      { labelHe: 'שקיעת החמה', timeHHMM: sunset },
      { labelHe: 'צאת הכוכבים', timeHHMM: z?.tzeitHaKochavim || '17:12' },
      { labelHe: 'צאת שבת · רבינו תם (72 דק׳)', timeHHMM: addMinutesToHHMM(sunset, 72) },
    ];
  }, [shabbatInfo]);

  const nextZman = useMemo(
    () => computeNextZmanCountdown(orderedZmanim, tickNow),
    [orderedZmanim, tickNow],
  );
  const fastAlert = useMemo(() => getFastDayAlert(), []);

  const filteredSiddur = useMemo(
    () => SIDDUR_PRAYERS.filter((p) => p.occasion === occasion),
    [occasion],
  );

  const filteredPsalms = useMemo(() => {
    const q = psalmQuery.trim();
    return ALL_150_PSALMS.filter((p) => {
      if (q) {
        return (
          String(p.chapter) === q ||
          p.hebrewNum.includes(q) ||
          p.themeHe.includes(q) ||
          p.openingVerseHe.includes(q)
        );
      }
      if (psalmFilterMode === 'week') return p.weekdayIndex === psalmWeekday;
      if (psalmFilterMode === 'month') return p.monthDay === psalmMonthDay;
      return true;
    });
  }, [psalmFilterMode, psalmWeekday, psalmMonthDay, psalmQuery]);

  const activePsalm = useMemo(
    () => ALL_150_PSALMS.find((p) => p.chapter === selectedPsalmChapter) || ALL_150_PSALMS[120],
    [selectedPsalmChapter],
  );

  const filteredBlessings = useMemo(() => {
    const q = blessingQuery.trim();
    if (!q) return BLESSINGS_DIRECTORY;
    return BLESSINGS_DIRECTORY.filter(
      (b) => b.titleHe.includes(q) || b.textHe.includes(q) || b.categoryHe.includes(q),
    );
  }, [blessingQuery]);

  const omerInfo = useMemo(() => getOmerDayInfo(selectedOmerDay), [selectedOmerDay]);

  const compassResult = useMemo(() => {
    if (liveCoords) {
      return calculateBearingToKotel(liveCoords.lat, liveCoords.lng, liveCoords.label);
    }
    const cityCoords = getCityCoordinates(selectedCity);
    return calculateBearingToKotel(cityCoords.lat, cityCoords.lng, cityCoords.name);
  }, [liveCoords, selectedCity]);

  const needleRotationDeg =
    deviceHeading !== null
      ? (compassResult.bearingDeg - deviceHeading + 360) % 360
      : compassResult.bearingDeg;

  const toggleOmerDay = (day: number) => {
    setCheckedOmerDays((prev) => {
      const next = prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b);
      try {
        window.localStorage.setItem(OMER_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleRequestGpsForCompass = () => {
    if (!navigator.geolocation) {
      onNotify('הדפדפן אינו תומך במיקום GPS — המצפן מחושב לפי העיר שנבחרה.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLiveCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'המיקום הנוכחי שלך (GPS)',
        });
        setCompassLiveEnabled(true);
        onNotify('כיוון התפילה לירושלים עודכן לפי המיקום המדויק שלך');
      },
      () => {
        onNotify('לא התקבלה הרשאת מיקום — מציג חישוב מדויק לפי העיר הנבחרת');
      },
      { timeout: 5000 },
    );
  };

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    const label = remLabel.trim();
    if (!label) return;
    const entry: HebrewReminderEntry = {
      id: `rem-${Date.now().toString(36)}`,
      labelHe: label,
      kind: remKind,
      hebrewDay: remDay,
      hebrewMonthHe: remMonth,
      nextGregorianEstimateHe: estimateNextGregorianForHebrewDate(remDay, remMonth),
    };
    const next = [entry, ...reminders];
    setReminders(next);
    try {
      window.localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setRemLabel('');
    onNotify(`התזכורת "${label}" נשמרה בהצלחה!`);
  };

  const handleRemoveReminder = (id: string) => {
    const next = reminders.filter((r) => r.id !== id);
    setReminders(next);
    try {
      window.localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const SUB_NAV: { id: TraditionTabId; labelHe: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'zmanim', labelHe: 'זמני היום ופרשה', icon: Clock },
    { id: 'siddur', labelHe: 'סידור תפילה', icon: BookOpen },
    { id: 'psalms', labelHe: 'תהילים (150)', icon: ScrollText },
    { id: 'blessings', labelHe: 'ברכות ותפילות', icon: Sun },
    { id: 'omer', labelHe: 'ספירת העומר', icon: Flame },
    { id: 'compass', labelHe: 'מצפן לירושלים', icon: Compass },
    { id: 'reminders', labelHe: 'תזכורות עבריות', icon: Bell },
  ];

  return (
    <div dir="rtl" className="space-y-4">
      {/* Sub-Navigation Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {SUB_NAV.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[40px] px-3.5 rounded-2xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                active
                  ? 'spotlight-tab-crystal'
                  : 'bg-white/85 dark:bg-[#0d1f26] border border-slate-200/80 dark:border-sky-900/50 text-slate-700 dark:text-slate-200 hover:border-sky-500'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{item.labelHe}</span>
            </button>
          );
        })}
      </div>

      {/* 1. ZMANIM + LIVE COUNTDOWN + FAST DAY ALERT + WEEKLY PARASHA */}
      {tab === 'zmanim' && (
        <div className="space-y-4">
          {/* Automatic Fast-Day Alert Banner */}
          <div
            className={`rounded-2xl px-4 py-3 border flex flex-wrap items-center justify-between gap-2 text-xs ${
              fastAlert.isActiveSoon
                ? 'bg-amber-500/15 border-amber-500/35 text-amber-950 dark:text-amber-100'
                : 'bg-sky-500/10 border-sky-500/20 text-sky-950 dark:text-sky-100'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>זמני צומות: {fastAlert.titleHe}</span>
            </div>
            <span className="text-[11.5px] opacity-85">
              {fastAlert.hebrewDateHe} · כניסה: {fastAlert.startsHe} · צאת הצום: {fastAlert.endsHe}
            </span>
          </div>

          {/* Live Countdown + City Picker + Shabbat Cards */}
          <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-sky-700 dark:text-sky-300">
                  ספירה לאחור לזמן ההלכתי הבא · {shabbatInfo?.city || selectedCity}
                </div>
                <div className="mt-1 flex items-baseline gap-3 flex-wrap">
                  <span className="text-lg font-extrabold text-slate-950 dark:text-white">
                    {nextZman.nextLabelHe} ({nextZman.nextTimeHHMM})
                  </span>
                  <span className="font-mono text-xl font-extrabold text-sky-600 dark:text-sky-400 tabular-nums">
                    בעוד {nextZman.countdownHe}
                  </span>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-bold">
                <MapPin className="w-4 h-4 text-sky-600" />
                <select
                  value={selectedCity}
                  onChange={(e) => onChangeCity(e.target.value)}
                  className="h-9 px-3 rounded-xl bg-[#f4f7f2] dark:bg-[#0f242c] border border-slate-200 dark:border-sky-900/60 text-xs font-bold text-slate-900 dark:text-white"
                >
                  {ISRAEL_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300">הדלקת נרות שבת</div>
                <div className="font-mono text-2xl font-extrabold text-slate-950 dark:text-white mt-0.5">
                  {shabbatInfo?.candleLighting || '16:33'}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
                <div className="text-[11px] font-bold text-indigo-800 dark:text-indigo-300">צאת השבת (רגיל)</div>
                <div className="font-mono text-2xl font-extrabold text-slate-950 dark:text-white mt-0.5">
                  {shabbatInfo?.havdalah || '17:34'}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-purple-500/10 border border-purple-500/20">
                <div className="text-[11px] font-bold text-purple-800 dark:text-purple-300">צאת שבת · רבינו תם (72 דק׳)</div>
                <div className="font-mono text-2xl font-extrabold text-slate-950 dark:text-white mt-0.5">
                  {addMinutesToHHMM(shabbatInfo?.zmanim.sunset || '16:45', 72)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {orderedZmanim.map((z) => (
                <div
                  key={z.labelHe}
                  className="p-3 rounded-xl bg-slate-50/90 dark:bg-[#0e222a] border border-slate-200/70 dark:border-sky-900/40 flex items-center justify-between gap-2"
                >
                  <span className="text-[11.5px] font-semibold text-slate-600 dark:text-slate-300">{z.labelHe}</span>
                  <span className="font-mono text-xs font-extrabold text-slate-950 dark:text-white">{z.timeHHMM}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Compact Weekly Torah Portion Card + Forum Discussion Link */}
          <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-emerald-200/70 dark:border-emerald-500/25 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-extrabold text-[#0f5e43] dark:text-emerald-400">
                פרשת השבוע · {shabbatInfo?.shabbatDateHe || 'שבת קודש הקרובה'}
              </div>
              <h3 className="text-base font-extrabold text-slate-950 dark:text-white">
                {shabbatInfo?.parashaHe || 'פרשת השבוע'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                עיון שבועי בפרשה, מסר קצר לשולחן השבת ודיון פתוח עם חברי הקהילה בפורום פרשת השבוע והמסורת.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenParashaDiscussion(shabbatInfo?.parashaHe || 'פרשת השבוע')}
              className="h-10 px-4 rounded-xl bg-[#0f5e43] hover:bg-[#0c4d37] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
            >
              <MessageSquare className="w-4 h-4" />
              <span>לדיון הפרשה בפורום</span>
            </button>
          </section>
        </div>
      )}

      {/* 2. DIGITAL SIDDUR WITH NUSACH SELECTOR & FONT SIZE */}
      {tab === 'siddur' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200/70 dark:border-sky-900/40">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['עדות המזרח', 'ספרד', 'אשכנז'] as SiddurNusach[]).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setNusach(n)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    nusach === n
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-100 dark:bg-[#0f242c] text-slate-700 dark:text-slate-200'
                  }`}
                >
                  נוסח {n}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {(['חול', 'שבת', 'חגים ומועדים'] as SiddurOccasion[]).map((occ) => (
                <button
                  key={occ}
                  type="button"
                  onClick={() => setOccasion(occ)}
                  className={`px-2.5 py-1 rounded-xl text-xs font-bold ${
                    occasion === occ
                      ? 'bg-[#0f5e43] text-white'
                      : 'bg-slate-100 dark:bg-[#0f242c] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {occ}
                </button>
              ))}
              <div className="flex items-center gap-1 mr-1">
                <button
                  type="button"
                  aria-label="הקטן גופן בסידור"
                  onClick={() => setSiddurFontPx((s) => Math.max(14, s - 2))}
                  className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-[#0f242c] text-xs font-extrabold inline-flex items-center justify-center"
                >
                  א-
                </button>
                <button
                  type="button"
                  aria-label="הגדל גופן בסידור"
                  onClick={() => setSiddurFontPx((s) => Math.min(28, s + 2))}
                  className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-[#0f242c] text-xs font-extrabold inline-flex items-center justify-center"
                >
                  א+
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {filteredSiddur.map((prayer) => (
              <article
                key={prayer.id}
                className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 dark:bg-[#0e222a] border border-slate-200/70 dark:border-sky-900/40 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-950 dark:text-white">
                      {prayer.titleHe}
                    </h3>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      נוסח {nusach} · {prayer.timeHintHe}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.clipboard) {
                        void navigator.clipboard.writeText(prayer.nusachText[nusach]).catch(() => {});
                      }
                      onNotify(`נוסח "${prayer.titleHe}" הועתק`);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#132c35] border border-slate-200 dark:border-sky-800 text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>העתק</span>
                  </button>
                </div>
                <p
                  style={{ fontSize: `${siddurFontPx}px` }}
                  className="leading-loose font-serif whitespace-pre-line text-slate-950 dark:text-amber-50"
                >
                  {prayer.nusachText[nusach]}
                </p>
                <div className="text-[11.5px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5" />
                  <span>{prayer.noteHe}</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 3. BOOK OF PSALMS (ALL 150 CHAPTERS + RANDOM PEREK) */}
      {tab === 'psalms' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
                ספר תהילים המלא (א׳–ק״נ)
              </h2>
              <button
                type="button"
                onClick={() => {
                  const rand = Math.floor(Math.random() * 150) + 1;
                  setSelectedPsalmChapter(rand);
                  onNotify(`נבחר פרק תהילים ${numberToHebrewLetters(rand)} (${rand})`);
                }}
                className="h-8 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>פרק אקראי</span>
              </button>
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={psalmQuery}
                onChange={(e) => setPsalmQuery(e.target.value)}
                placeholder="חיפוש מספר פרק או נושא..."
                className="w-full h-9 pr-8 pl-3 rounded-xl bg-[#f4f7f2] dark:bg-[#0f242c] border border-slate-200 dark:border-sky-900/60 text-xs"
              />
            </div>
          </div>

          {/* Active Selected Psalm Reader Card */}
          <article className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-sky-50/90 to-indigo-50/70 dark:from-[#0e2430] dark:to-[#131d33] border border-sky-200/80 dark:border-sky-500/25 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-slate-950 dark:text-white">
                תהילים פרק {activePsalm.hebrewNum} ({activePsalm.chapter}) · {activePsalm.themeHe}
              </h3>
              <span className="text-xs font-bold text-sky-700 dark:text-sky-300 shrink-0">
                {activePsalm.weekdayHe} · יום {activePsalm.monthDay} בחודש
              </span>
            </div>
            <p className="text-base sm:text-lg leading-loose font-serif text-slate-950 dark:text-amber-50">
              {activePsalm.openingVerseHe}
            </p>
          </article>

          {/* Filter Mode: Day of Week / Day of Month / All 150 */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['week', 'לפי יום בשבוע'],
                ['month', 'לפי יום בחודש (1–30)'],
                ['all', 'כל 150 הפרקים'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPsalmFilterMode(id)}
                className={`px-3 py-1 rounded-xl text-xs font-bold ${
                  psalmFilterMode === id
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 dark:bg-[#0f242c] text-slate-700 dark:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {psalmFilterMode === 'week' && (
            <div className="flex flex-wrap gap-1.5">
              {['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'].map((dayHe, idx) => (
                <button
                  key={dayHe}
                  type="button"
                  onClick={() => setPsalmWeekday(idx)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                    psalmWeekday === idx
                      ? 'bg-[#0f5e43] text-white'
                      : 'bg-slate-100 dark:bg-[#0f242c] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  יום {dayHe}
                </button>
              ))}
            </div>
          )}

          {psalmFilterMode === 'month' && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {Array.from({ length: 30 }, (_, i) => i + 1).map((dayNum) => (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => setPsalmMonthDay(dayNum)}
                  className={`min-w-[34px] h-8 px-2 rounded-lg text-xs font-mono font-bold shrink-0 ${
                    psalmMonthDay === dayNum
                      ? 'bg-[#0f5e43] text-white'
                      : 'bg-slate-100 dark:bg-[#0f242c] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {dayNum}
                </button>
              ))}
            </div>
          )}

          {/* Compact Grid of Filtered Psalm Chapters */}
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-10 gap-1.5 max-h-60 overflow-y-auto pr-1">
            {filteredPsalms.map((p) => (
              <button
                key={p.chapter}
                type="button"
                onClick={() => setSelectedPsalmChapter(p.chapter)}
                className={`h-10 rounded-xl text-xs font-bold flex flex-col items-center justify-center transition-colors ${
                  selectedPsalmChapter === p.chapter
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-slate-50 dark:bg-[#0e222a] border border-slate-200/70 dark:border-sky-900/40 text-slate-800 dark:text-slate-100 hover:border-sky-500'
                }`}
              >
                <span>{p.hebrewNum}</span>
                <span className="text-[9.5px] opacity-70 font-mono">{p.chapter}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 4. BLESSINGS & PRAYERS ACCORDION */}
      {tab === 'blessings' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
              ברכות ותפילות יומיומיות ({filteredBlessings.length})
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={blessingQuery}
                onChange={(e) => setBlessingQuery(e.target.value)}
                placeholder="חיפוש תפילת הדרך, נרות, מזון..."
                className="w-full h-9 pr-8 pl-3 rounded-xl bg-[#f4f7f2] dark:bg-[#0f242c] border border-slate-200 dark:border-sky-900/60 text-xs"
              />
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
                    <div className="px-4 pb-4 pt-1 border-t border-slate-200/70 dark:border-sky-900/40 space-y-2">
                      <p className="text-base leading-loose font-serif text-slate-950 dark:text-amber-50">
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
                          className="px-2.5 py-1 rounded-lg bg-sky-600 text-white text-[11px] font-bold shrink-0"
                        >
                          העתק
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

      {/* 5. COUNTING THE OMER (49-DAY TRACKER) */}
      {tab === 'omer' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
                ספירת העומר — לוח 49 ימים אינטראקטיבי
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                נספרו {checkedOmerDays.length} מתוך 49 ימים (נשמר אוטומטית בפרופיל המקומי)
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleOmerDay(omerInfo.day)}
              className={`h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                checkedOmerDays.includes(omerInfo.day)
                  ? 'bg-emerald-600 text-white'
                  : 'bg-sky-600 text-white hover:bg-sky-700'
              }`}
            >
              {checkedOmerDays.includes(omerInfo.day) ? (
                <CheckSquare className="w-4 h-4" />
              ) : (
                <Square className="w-4 h-4" />
              )}
              <span>
                {checkedOmerDays.includes(omerInfo.day)
                  ? `יום ${omerInfo.day} סומן כנספר`
                  : `סמן שספרתי את יום ${omerInfo.day}`}
              </span>
            </button>
          </div>

          <article className="p-4 sm:p-5 rounded-2xl bg-amber-50/90 dark:bg-[#142029] border border-amber-200/80 dark:border-amber-500/25 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
              <span>יום {omerInfo.day} לעומר</span>
              <span>מידת היום: {omerInfo.sefirahHe}</span>
            </div>
            <p className="text-sm font-serif text-slate-700 dark:text-slate-200 leading-relaxed">
              {omerInfo.blessingHe}
            </p>
            <p className="text-lg font-extrabold text-slate-950 dark:text-white">
              {omerInfo.countTextHe}
            </p>
          </article>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: 49 }, (_, idx) => idx + 1).map((dayNum) => {
              const checked = checkedOmerDays.includes(dayNum);
              const selected = selectedOmerDay === dayNum;
              return (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => setSelectedOmerDay(dayNum)}
                  className={`h-10 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-0.5 transition-all ${
                    selected
                      ? 'bg-sky-600 text-white ring-2 ring-sky-300'
                      : checked
                      ? 'bg-emerald-500/20 text-emerald-900 dark:text-emerald-200 border border-emerald-500/40'
                      : 'bg-slate-50 dark:bg-[#0e222a] border border-slate-200/70 dark:border-sky-900/40 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span>{dayNum}</span>
                  {checked && <Check className="w-3 h-3" />}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 6. JERUSALEM / KOTEL COMPASS */}
      {tab === 'compass' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
                מצפן תפילה לירושלים (הכותל המערבי)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                מחשב זווית מדויקת מ-{compassResult.originLabel} · מרחק אווירי: {compassResult.distanceKm} ק״מ
              </p>
            </div>
            <button
              type="button"
              onClick={handleRequestGpsForCompass}
              className="h-9 px-3.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>עדכן לפי GPS וחיישן מצפן</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-3">
            {/* SVG Compass Dial */}
            <div className="relative w-48 h-48 rounded-full bg-gradient-to-br from-slate-50 to-sky-50 dark:from-[#0c1e26] dark:to-[#132936] border-4 border-sky-500/30 shadow-inner flex items-center justify-center">
              <span className="absolute top-2 text-[11px] font-extrabold text-slate-500">צפון</span>
              <span className="absolute bottom-2 text-[11px] font-extrabold text-slate-500">דרום</span>
              <span className="absolute right-2.5 text-[11px] font-extrabold text-slate-500">מזרח</span>
              <span className="absolute left-2.5 text-[11px] font-extrabold text-slate-500">מערב</span>

              <div
                style={{ transform: `rotate(${needleRotationDeg}deg)` }}
                className="transition-transform duration-300 flex flex-col items-center"
              >
                <div className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-b-[54px] border-b-amber-500 drop-shadow" />
                <div className="w-3 h-3 rounded-full bg-slate-900 dark:bg-white -my-1.5 z-10" />
                <div className="w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[40px] border-t-slate-400/70" />
              </div>
            </div>

            <div className="space-y-2 text-center sm:text-right max-w-xs">
              <div className="text-xs font-bold text-amber-700 dark:text-amber-300">כיוון הכותל המערבי</div>
              <div className="text-3xl font-mono font-extrabold text-slate-950 dark:text-white">
                {compassResult.bearingDeg}° ({compassResult.cardinalHe})
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {deviceHeading !== null
                  ? `חיישן המכשיר פעיל (${deviceHeading}°). החץ הזהוב מצביע ישירות לכיוון ירושלים.`
                  : 'במחשב שולחני החץ מציג את האזימוט הגיאוגרפי ביחס לצפון (0°). במובייל ניתן ללחוץ על GPS להפעלת סיבוב חי.'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 7. PERSONAL HEBREW DATE REMINDERS */}
      {tab === 'reminders' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
              תזכורות תאריכים עבריים אישיים
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              שמרו ימי הולדת עבריים, בר/בת מצווה או יארצייט עם המרה אוטומטית לתאריך הלועזי הקרוב
            </p>
          </div>

          <form onSubmit={handleAddReminder} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              required
              value={remLabel}
              onChange={(e) => setRemLabel(e.target.value)}
              placeholder="שם האירוע (למשל: יום הולדת לאמא / אזכרה לסבא)..."
              className="sm:col-span-4 h-10 px-3 rounded-xl bg-[#f4f7f2] dark:bg-[#0f242c] border border-slate-200 dark:border-sky-900/60 text-xs"
            />
            <select
              value={remKind}
              onChange={(e) => setRemKind(e.target.value as HebrewReminderEntry['kind'])}
              className="sm:col-span-3 h-10 px-2.5 rounded-xl bg-[#f4f7f2] dark:bg-[#0f242c] border border-slate-200 dark:border-sky-900/60 text-xs font-semibold"
            >
              <option value="יום הולדת עברי">יום הולדת עברי</option>
              <option value="בר/בת מצווה">בר/בת מצווה</option>
              <option value="יארצייט / אזכרה">יארצייט / אזכרה</option>
              <option value="יום נישואין">יום נישואין</option>
            </select>
            <select
              value={remDay}
              onChange={(e) => setRemDay(Number(e.target.value))}
              className="sm:col-span-1 h-10 px-2 rounded-xl bg-[#f4f7f2] dark:bg-[#0f242c] border border-slate-200 dark:border-sky-900/60 text-xs font-bold"
            >
              {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  {numberToHebrewLetters(d)}
                </option>
              ))}
            </select>
            <select
              value={remMonth}
              onChange={(e) => setRemMonth(e.target.value)}
              className="sm:col-span-2 h-10 px-2.5 rounded-xl bg-[#f4f7f2] dark:bg-[#0f242c] border border-slate-200 dark:border-sky-900/60 text-xs font-bold"
            >
              {HEBREW_MONTHS_LIST.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="sm:col-span-2 h-10 px-3 rounded-xl bg-[#0f5e43] hover:bg-[#0c4d37] text-white text-xs font-bold inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>הוסף</span>
            </button>
          </form>

          <div className="space-y-2">
            {reminders.map((r) => (
              <div
                key={r.id}
                className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-[#0e222a] border border-slate-200/70 dark:border-sky-900/40 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-extrabold text-slate-950 dark:text-white">{r.labelHe}</div>
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    {r.kind} · <strong>{numberToHebrewLetters(r.hebrewDay)} ב{r.hebrewMonthHe}</strong> · המועד הלועזי הקרוב:{' '}
                    <span className="font-bold text-sky-700 dark:text-sky-300">{r.nextGregorianEstimateHe}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveReminder(r.id)}
                  aria-label={`מחק תזכורת ${r.labelHe}`}
                  className="w-8 h-8 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 flex items-center justify-center shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
