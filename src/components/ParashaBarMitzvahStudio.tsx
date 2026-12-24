import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  CheckSquare,
  Clock,
  ScrollText,
  Share2,
} from 'lucide-react';
import type { BarMitzvahLookupResult, WeeklyParashaInfo } from '../types/portal';

interface ParashaBarMitzvahStudioProps {
  parasha: WeeklyParashaInfo | null;
  onShareParashaToForum: (parasha: WeeklyParashaInfo) => void;
}

type StudioTabId = 'parasha' | 'calculator' | 'checklist';

interface ChecklistTask {
  id: string;
  timeframeHe: string;
  titleHe: string;
  detailHe: string;
}

const TAB_ORDER: readonly StudioTabId[] = ['parasha', 'calculator', 'checklist'];

const BAR_MITZVAH_TASKS: readonly ChecklistTask[] = [
  {
    id: 'bm-date',
    timeframeHe: '6 חודשים לפני',
    titleHe: 'איתור תאריך עברי, פרשת הבר מצווה ושבת העלייה לתורה',
    detailHe: 'ודאו אם הלידה הייתה לפני או אחרי השקיעה ותאמו תאריך עם גבאי בית הכנסת או הכותל.',
  },
  {
    id: 'bm-teacher',
    timeframeHe: '5 חודשים לפני',
    titleHe: 'בחירת מורה לטעמי המקרא והתחלת תרגול שבועי',
    detailHe: 'קבעו נוסח קריאה משפחתי (ספרדי, אשכנזי או תימני) והקליטו את הפרשה לתרגול עצמאי.',
  },
  {
    id: 'bm-tefillin',
    timeframeHe: '3 חודשים לפני',
    titleHe: 'הזמנת תפילין מהודרות, טלית וכיפה',
    detailHe: 'רכשו מסופר סת״ם מוסמך עם תעודת כשרות והכינו תיק תפילין רקום בשם הילד.',
  },
  {
    id: 'bm-blessings',
    timeframeHe: 'חודשיים לפני',
    titleHe: 'שליטה מלאה בברכות התורה, הפטרה ומפטיר',
    detailHe: 'תרגלו קריאה בקול רם מול בני משפחה כדי לבנות ביטחון ושטף.',
  },
  {
    id: 'bm-speech',
    timeframeHe: 'חודש וחצי לפני',
    titleHe: 'כתיבת דרשת בר המצווה המחוברת לפרשה',
    detailHe: 'בחרו מסר אחד מרכזי מהפרשה, חברו אותו לסיפור אישי והוסיפו תודות להורים ולסבים.',
  },
  {
    id: 'bm-tefillin-start',
    timeframeHe: 'חודש לפני',
    titleHe: 'תחילת הנחת תפילין מדי בוקר (בימי חול)',
    detailHe: 'התרגלו לכריכת הרצועות ולקריאת שמע בבוקר ברוגע ובשמחה.',
  },
  {
    id: 'bm-shabbat',
    timeframeHe: '3 שבועות לפני',
    titleHe: 'סגירת קידוש בבית הכנסת, סוכריות ושבת חתן',
    detailHe: 'הזמינו סוכריות רכות לזריקה, כיבוד לקידוש והזמנות למשפחה ולחברים מהכיתה.',
  },
  {
    id: 'bm-rehearsal',
    timeframeHe: 'שבוע לפני',
    titleHe: 'חזרה גנרלית בבית הכנסת עם החזן וההורים',
    detailHe: 'בדיקת מיקום העמידה ליד הבימה, הגובה מול ספר התורה וקריאה אחרונה בביטחון.',
  },
];

const CHECKLIST_STORAGE_KEY = 'chatfxp-barmitzvah-checklist-v1';

function loadCheckedTasks(): Set<string> {
  if (typeof window === 'undefined') return new Set(['bm-date']);
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return new Set(['bm-date']);
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((x): x is string => typeof x === 'string'));
    }
  } catch {
    // ignore storage errors
  }
  return new Set(['bm-date']);
}

export function ParashaBarMitzvahStudio({
  parasha,
  onShareParashaToForum,
}: ParashaBarMitzvahStudioProps) {
  const [activeTab, setActiveTab] = useState<StudioTabId>('parasha');
  const [showBlessings, setShowBlessings] = useState(false);

  const [dob, setDob] = useState('2014-05-15');
  const [afterSunset, setAfterSunset] = useState(false);
  const [calcLoading, setCalcLoading] = useState(false);
  const [calcError, setCalcError] = useState('');
  const [calcResult, setCalcResult] = useState<BarMitzvahLookupResult | null>(null);

  const [checkedIds, setCheckedIds] = useState<Set<string>>(loadCheckedTasks);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(Array.from(checkedIds)));
    } catch {
      // ignore storage errors
    }
  }, [checkedIds]);

  const toggleTask = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const runBarMitzvahCalc = async (targetDob: string, sunsetFlag: boolean) => {
    if (!targetDob) return;
    setCalcLoading(true);
    setCalcError('');
    try {
      const res = await fetch(
        `/api/barmitzvah-calc?dob=${encodeURIComponent(targetDob)}&afterSunset=${sunsetFlag ? '1' : '0'}`,
      );
      const data = (await res.json()) as BarMitzvahLookupResult & { error?: string };
      if (!res.ok) {
        setCalcError(data.error || 'לא ניתן לחשב תאריך כרגע.');
        setCalcResult(null);
      } else {
        setCalcResult(data);
      }
    } catch {
      setCalcError('שגיאת חיבור לשרת החישוב. נסה שוב.');
    } finally {
      setCalcLoading(false);
    }
  };

  useEffect(() => {
    void runBarMitzvahCalc('2014-05-15', false);
  }, []);

  const completedCount = checkedIds.size;
  const progressPct = Math.round((completedCount / BAR_MITZVAH_TASKS.length) * 100);
  const activeTabIdx = TAB_ORDER.indexOf(activeTab);

  // Mobile horizontal swipe between the 3 RTL tabs
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    // In RTL, swiping right advances visually to the next tab on the left; swiping left returns right
    if (dx > 0 && activeTabIdx < TAB_ORDER.length - 1) {
      setActiveTab(TAB_ORDER[activeTabIdx + 1]);
    } else if (dx < 0 && activeTabIdx > 0) {
      setActiveTab(TAB_ORDER[activeTabIdx - 1]);
    }
  };

  const parashaTitle = parasha?.parashaHe || 'פרשת השבוע';
  const tlvTime = parasha?.candleLightingTlv || '16:22';
  const jlmTime = parasha?.candleLightingJlm || '16:01';

  return (
    <div
      dir="rtl"
      className="h-[calc(100dvh-140px)] min-h-[420px] flex flex-col overflow-hidden rounded-3xl bg-white/92 dark:bg-[#0d1e19]/92 backdrop-blur-md border border-[#e2e5dc] dark:border-[#1c352c] shadow-sm"
    >
      {/* ── 1. PINNED 1-LINE CONTEXT STRIP ── */}
      <header className="shrink-0 px-3.5 sm:px-5 py-2.5 border-b border-[#e8ebe3] dark:border-[#1c352c] bg-gradient-to-l from-indigo-50/80 via-white/90 to-amber-50/70 dark:from-indigo-950/35 dark:via-[#0d1e19] dark:to-amber-950/20 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 text-xs sm:text-sm">
          <span className="font-extrabold text-slate-900 dark:text-white truncate">
            {parashaTitle}
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">|</span>
          <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-amber-900 dark:text-amber-200 tabular-nums whitespace-nowrap">
            <span aria-hidden="true">🕯️</span>
            <span>ת״א {tlvTime}</span>
            <span aria-hidden="true">•</span>
            <span>ירושלים {jlmTime}</span>
          </span>
          {parasha?.havdalahTlv && (
            <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              <Clock className="w-3 h-3" />
              <span>צאת שבת {parasha.havdalahTlv}</span>
            </span>
          )}
        </div>

        {parasha && (
          <button
            type="button"
            onClick={() => onShareParashaToForum(parasha)}
            className="h-7 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Share2 className="w-3 h-3" />
            <span>שתף דבר תורה</span>
          </button>
        )}
      </header>

      {/* ── 2. RTL HORIZONTAL SUB-TABS STRIP ── */}
      <nav
        role="tablist"
        aria-label="מדורי פרשת השבוע ובר מצווה"
        className="shrink-0 px-3 sm:px-5 py-2 border-b border-[#ecefe8] dark:border-[#193028] bg-[#f8f9f5]/80 dark:bg-[#091814]/60"
      >
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100/90 dark:bg-[#122820] border border-[#e2e5dc] dark:border-[#1c352c]">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'parasha'}
            onClick={() => setActiveTab('parasha')}
            className={`h-9 px-2 sm:px-3 rounded-xl text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all truncate ${
              activeTab === 'parasha'
                ? 'bg-white dark:bg-[#0f5e43] text-indigo-800 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
            <span className="truncate">📖 הפרשה ודבר תורה</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'calculator'}
            onClick={() => setActiveTab('calculator')}
            className={`h-9 px-2 sm:px-3 rounded-xl text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all truncate ${
              activeTab === 'calculator'
                ? 'bg-white dark:bg-[#0f5e43] text-indigo-800 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
            <span className="truncate">📅 מחשבון בר מצווה</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'checklist'}
            onClick={() => setActiveTab('checklist')}
            className={`h-9 px-2 sm:px-3 rounded-xl text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all truncate ${
              activeTab === 'checklist'
                ? 'bg-white dark:bg-[#0f5e43] text-indigo-800 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
            <span className="truncate tabular-nums">
              ✅ צ&apos;קליסט הכנה ({completedCount}/{BAR_MITZVAH_TASKS.length})
            </span>
          </button>
        </div>
      </nav>

      {/* ── 3. VIEWPORT-FITTED SLIDING TAB PANELS ── */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="flex-1 min-h-0 overflow-hidden relative"
      >
        {/* TAB 1: PARASHA & DVAR TORAH */}
        {activeTab === 'parasha' && (
          <section
            key="tab-parasha"
            className="h-full overflow-y-auto px-4 sm:px-6 py-4 pb-8 animate-in fade-in slide-in-from-right-2 duration-200"
          >
            <div className="max-w-4xl mx-auto space-y-4">
              {parasha ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                        {parasha.bookHe} · שבת {parasha.hebrewDateHe} ({parasha.shabbatDateHe})
                      </div>
                      <h2 className="font-literary text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-tight">
                        {parasha.parashaHe}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        קריאה בתורה: {parasha.torahReadingHe} · הפטרה: {parasha.haftarahHe}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowBlessings((v) => !v)}
                      className="h-8 px-3 rounded-xl bg-slate-100 dark:bg-[#132922] hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      {showBlessings ? 'הסתר ברכות התורה' : 'ברכות העלייה לתורה'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    {/* Summary & Key Message */}
                    <div className="lg:col-span-7 rounded-2xl bg-[#FCFBF7] dark:bg-[#12241d] border border-[#e5e2d8] dark:border-[#1c352c] p-5 space-y-3">
                      <h3 className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300 uppercase tracking-wide">
                        תמצית הפרשה ודבר תורה לשולחן שבת
                      </h3>
                      <p className="font-literary text-base sm:text-[17px] text-slate-800 dark:text-slate-100 leading-8">
                        {parasha.summaryHe}
                      </p>
                      <div className="pt-2 border-t border-indigo-200/40 dark:border-slate-800 text-sm font-semibold text-indigo-900 dark:text-indigo-200 leading-relaxed">
                        מסר מרכזי: {parasha.keyMessageHe}
                      </div>
                    </div>

                    {/* Bar Mitzvah Speech Idea ("רעיון לדרשה") */}
                    <div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-indigo-50/85 via-white to-amber-50/75 dark:from-indigo-950/35 dark:via-[#11241d] dark:to-amber-950/25 border border-indigo-200/60 dark:border-indigo-700/35 p-5 flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <ScrollText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                          <span>רעיון לדרשה על הפרשה</span>
                        </h3>
                        <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                          {parasha.barMitzvahTipHe}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white/80 dark:bg-black/20 border border-indigo-100 dark:border-white/10 p-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        <strong className="text-indigo-700 dark:text-indigo-300 block mb-0.5">
                          פתיחה מוצעת לדרשה:
                        </strong>
                        ״בפרשה שלי ({parasha.parashaHe}) לומדים על אחריות, אומץ וערבות הדדית — את המסר הזה אני לוקח איתי אל גיל 13...״
                      </div>
                    </div>
                  </div>

                  {/* Collapsible Blessings Card (keeps default view ultra-airy & scroll-less) */}
                  {showBlessings && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      <div className="rounded-2xl bg-slate-50 dark:bg-[#132922] border border-slate-200/70 dark:border-[#1c352c] p-4 space-y-1.5">
                        <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                          ברכה לפני הקריאה בתורה
                        </div>
                        <p className="font-literary text-sm text-slate-800 dark:text-slate-100 leading-7">
                          בָּרְכוּ אֶת יְיָ הַמְבֹרָךְ · בָּרוּךְ יְיָ הַמְבֹרָךְ לְעוֹלָם וָעֶד · בָּרוּךְ אַתָּה יְיָ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם, אֲשֶׁר בָּחַר בָּנוּ מִכָּל הָעַמִּים וְנָתַן לָנוּ אֶת תּוֹרָתוֹ. בָּרוּךְ אַתָּה יְיָ, נוֹתֵן הַתּוֹרָה.
                        </p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 dark:bg-[#132922] border border-slate-200/70 dark:border-[#1c352c] p-4 space-y-1.5">
                        <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                          ברכה לאחר הקריאה בתורה
                        </div>
                        <p className="font-literary text-sm text-slate-800 dark:text-slate-100 leading-7">
                          בָּרוּךְ אַתָּה יְיָ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם, אֲשֶׁר נָתַן לָנוּ תּוֹרַת אֱמֶת, וְחַיֵּי עוֹלָם נָטַע בְּתוֹכֵנוּ. בָּרוּךְ אַתָּה יְיָ, נוֹתֵן הַתּוֹרָה.
                        </p>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
                  טוען את נתוני פרשת השבוע...
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 2: BAR MITZVAH CALCULATOR (Focused Center View — Zero Scrolling Needed) */}
        {activeTab === 'calculator' && (
          <section
            key="tab-calc"
            className="h-full overflow-y-auto px-4 sm:px-6 py-4 pb-8 flex items-start sm:items-center justify-center animate-in fade-in slide-in-from-right-2 duration-200"
          >
            <div className="w-full max-w-2xl rounded-2xl bg-[#FCFBF7] dark:bg-[#12241d] border border-[#e5e2d8] dark:border-[#1c352c] p-5 sm:p-6 space-y-4 shadow-xs">
              <div className="space-y-1">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>מחשבון פרשת בר מצווה לפי תאריך לידה</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  בחרו את תאריך הלידה הלועזי לקבלת התאריך העברי, שבת העלייה לתורה ופרשת הבר מצווה מיד.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runBarMitzvahCalc(dob, afterSunset);
                }}
                className="space-y-2.5"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    min="1960-01-01"
                    max="2026-12-31"
                    className="flex-1 h-10 px-3 rounded-xl bg-white dark:bg-[#0b1b16] border border-slate-200 dark:border-[#1c352c] text-sm font-mono text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                  <button
                    type="submit"
                    disabled={calcLoading}
                    className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-extrabold transition-colors whitespace-nowrap shrink-0"
                  >
                    {calcLoading ? 'מחשב...' : 'חשב פרשה'}
                  </button>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={afterSunset}
                    onChange={(e) => setAfterSunset(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>נולד לאחר שקיעת החמה (עובר ליום העברי הבא)</span>
                </label>
              </form>

              {calcError && (
                <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl px-3 py-2">
                  {calcError}
                </div>
              )}

              {calcResult && (
                <div className="space-y-3 pt-1">
                  {/* Hero Parasha Result Highlight */}
                  <div className="rounded-2xl bg-gradient-to-l from-indigo-600 to-indigo-700 text-white px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 shadow-sm">
                    <div>
                      <div className="text-[11px] text-indigo-100 font-semibold">פרשת הבר מצווה</div>
                      <div className="font-literary text-2xl font-bold">{calcResult.parashaHe}</div>
                    </div>
                    <div className="text-left">
                      <div className="text-[11px] text-indigo-100">תאריך לידה עברי</div>
                      <div className="text-sm font-bold">{calcResult.hebrewBirthDateHe}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="rounded-xl bg-white dark:bg-[#0d1e19] border border-[#e5e2d8] dark:border-[#1c352c] p-3">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">יום בר המצווה (13)</div>
                      <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                        {calcResult.barMitzvahHebrewDateHe}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {calcResult.barMitzvahGregorianDateHe}
                      </div>
                    </div>
                    <div className="rounded-xl bg-white dark:bg-[#0d1e19] border border-[#e5e2d8] dark:border-[#1c352c] p-3">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">שבת העלייה לתורה</div>
                      <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                        {calcResult.shabbatDateHe}
                      </div>
                    </div>
                    <div className="rounded-xl bg-white dark:bg-[#0d1e19] border border-[#e5e2d8] dark:border-[#1c352c] p-3">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">הפטרה משוערת</div>
                      <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                        {calcResult.haftarahHintHe}
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500 dark:text-slate-400 px-1">
                    {calcResult.tefillinStartHintHe}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 3: CHECKLIST WITH PINNED PROGRESS BAR & SMOOTH INTERNAL SCROLL */}
        {activeTab === 'checklist' && (
          <section
            key="tab-checklist"
            className="h-full flex flex-col overflow-hidden animate-in fade-in slide-in-from-right-2 duration-200"
          >
            {/* Pinned Checklist Progress Header */}
            <div className="shrink-0 px-4 sm:px-6 pt-3.5 pb-3 border-b border-[#ecefe8] dark:border-[#193028] bg-white/75 dark:bg-[#0d1e19]/80 space-y-2">
              <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    צ׳קליסט הכנה לבר מצווה
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    נשמר אוטומטית בדפדפן — סמנו כל שלב בדרך לעלייה לתורה
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-mono font-extrabold tabular-nums">
                  {completedCount}/{BAR_MITZVAH_TASKS.length} ({progressPct}%)
                </span>
              </div>
              <div className="max-w-3xl mx-auto h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-indigo-500 to-emerald-500 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Smooth Internal Scrolling List */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-3 pb-8">
              <div className="max-w-3xl mx-auto divide-y divide-slate-100 dark:divide-[#1c352c]">
                {BAR_MITZVAH_TASKS.map((task) => {
                  const done = checkedIds.has(task.id);
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      className="w-full py-3 text-right flex items-start gap-3 hover:bg-slate-50/80 dark:hover:bg-[#132922]/60 rounded-xl px-2.5 transition-colors"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          done
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-[#091814]'
                        }`}
                      >
                        {done && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span
                            className={`text-sm font-bold ${
                              done
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {task.titleHe}
                          </span>
                          <span className="text-[11px] font-mono text-indigo-700 dark:text-indigo-300 shrink-0">
                            {task.timeframeHe}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                          {task.detailHe}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
