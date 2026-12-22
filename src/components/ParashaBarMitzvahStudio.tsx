import { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  Clock,
  Flame,
  ScrollText,
  Share2,
} from 'lucide-react';
import type { BarMitzvahLookupResult, WeeklyParashaInfo } from '../types/portal';

interface ParashaBarMitzvahStudioProps {
  parasha: WeeklyParashaInfo | null;
  onShareParashaToForum: (parasha: WeeklyParashaInfo) => void;
}

interface ChecklistTask {
  id: string;
  timeframeHe: string;
  titleHe: string;
  detailHe: string;
}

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
  const [dob, setDob] = useState('2014-05-15');
  const [afterSunset, setAfterSunset] = useState(false);
  const [calcLoading, setCalcLoading] = useState(false);
  const [calcError, setCalcError] = useState('');
  const [calcResult, setCalcResult] = useState<BarMitzvahLookupResult | null>(null);

  const [checkedIds, setCheckedIds] = useState<Set<string>>(loadCheckedTasks);
  const [guideTab, setGuideTab] = useState<'blessings' | 'speech'>('blessings');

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

  return (
    <div className="space-y-5">
      {/* Weekly Parasha Editorial Hero */}
      {parasha && (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="space-y-1.5">
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                <span className="font-semibold text-indigo-700 dark:text-indigo-400">
                  {parasha.bookHe}
                </span>
                <span aria-hidden="true">·</span>
                <span>שבת {parasha.hebrewDateHe}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{parasha.shabbatDateHe}</span>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight text-balance">
                {parasha.parashaHe}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                קריאה בתורה: {parasha.torahReadingHe} · הפטרה: {parasha.haftarahHe}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onShareParashaToForum(parasha)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" />
              שתף דבר תורה בפורום
            </button>
          </div>

          {/* Shabbat Times Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 px-4 py-3 flex items-center justify-between">
              <span className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                הדלקת נרות · תל אביב
              </span>
              <span className="text-sm font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {parasha.candleLightingTlv}
              </span>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 px-4 py-3 flex items-center justify-between">
              <span className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                הדלקת נרות · ירושלים
              </span>
              <span className="text-sm font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {parasha.candleLightingJlm}
              </span>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 px-4 py-3 flex items-center justify-between">
              <span className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                צאת שבת (ת״א)
              </span>
              <span className="text-sm font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {parasha.havdalahTlv}
              </span>
            </div>
          </div>

          {/* Dvar Torah & Bar Mitzvah Connection */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">
            <div className="lg:col-span-7 space-y-2">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                תמצית הפרשה ודבר תורה לשולחן שבת
              </h4>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {parasha.summaryHe}
              </p>
              <p className="text-sm font-medium text-indigo-800 dark:text-indigo-300 pt-1 leading-relaxed">
                מסר מרכזי: {parasha.keyMessageHe}
              </p>
            </div>
            <div className="lg:col-span-5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-4 space-y-1.5">
              <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <ScrollText className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                רעיון לדרשת בר מצווה על הפרשה
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {parasha.barMitzvahTipHe}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Bar Mitzvah Calculator + Interactive Checklist */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Calculator */}
        <section className="xl:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              מחשבון פרשת בר מצווה לפי תאריך לידה
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              הזינו את תאריך הלידה הלועזי של הנער לקבלת התאריך העברי, שבת העלייה לתורה והפרשה.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runBarMitzvahCalc(dob, afterSunset);
            }}
            className="space-y-3"
          >
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                min="1960-01-01"
                max="2026-12-31"
                className="flex-1 h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-600/30"
              />
              <button
                type="submit"
                disabled={calcLoading}
                className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                {calcLoading ? 'מחשב...' : 'חשב פרשה'}
              </button>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={afterSunset}
                onChange={(e) => setAfterSunset(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              נולד לאחר שקיעת החמה (יום עברי הבא)
            </label>
          </form>

          {calcError && (
            <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl px-3 py-2">
              {calcError}
            </div>
          )}

          {calcResult && (
            <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-xs pt-1">
              <div className="py-2 flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">תאריך לידה עברי</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 text-left">
                  {calcResult.hebrewBirthDateHe}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">יום בר המצווה (גיל 13)</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 text-left">
                  {calcResult.barMitzvahHebrewDateHe} · {calcResult.barMitzvahGregorianDateHe}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">שבת העלייה לתורה</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 text-left">
                  {calcResult.shabbatDateHe}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">פרשת בר המצווה</dt>
                <dd className="font-bold text-indigo-700 dark:text-indigo-400 text-sm text-left">
                  {calcResult.parashaHe}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">הפטרה משוערת</dt>
                <dd className="text-slate-700 dark:text-slate-300 text-left">
                  {calcResult.haftarahHintHe}
                </dd>
              </div>
              <div className="pt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                {calcResult.tefillinStartHintHe}
              </div>
            </dl>
          )}
        </section>

        {/* Interactive Checklist */}
        <section className="xl:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                צ׳קליסט הכנה לבר מצווה (נשמר אוטומטית)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                סמנו כל שלב שהושלם כדי לעקוב אחרי ההכנות בלי לחץ.
              </p>
            </div>
            <div className="text-xs font-mono font-semibold text-indigo-700 dark:text-indigo-400 tabular-nums">
              {completedCount}/{BAR_MITZVAH_TASKS.length} ({progressPct}%)
            </div>
          </div>

          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-indigo-600 dark:bg-indigo-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {BAR_MITZVAH_TASKS.map((task) => {
              const done = checkedIds.has(task.id);
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleTask(task.id)}
                  className="w-full py-2.5 text-right flex items-start gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-900/40 rounded-lg px-2 transition-colors"
                >
                  <span
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      done
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
                    }`}
                  >
                    {done && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span
                        className={`text-sm font-medium ${
                          done
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.titleHe}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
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
        </section>
      </div>

      {/* Blessings & Speech Template Quick Study */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            מדריך שינון מהיר לעלייה לתורה
          </h3>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setGuideTab('blessings')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                guideTab === 'blessings'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              ברכות התורה (לפני ואחרי)
            </button>
            <button
              type="button"
              onClick={() => setGuideTab('speech')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                guideTab === 'speech'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              שלד מהיר לדרשת בר מצווה
            </button>
          </div>
        </div>

        {guideTab === 'blessings' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-4 space-y-2">
              <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                01. ברכה לפני הקריאה בתורה
              </div>
              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                <strong>העולה אומר:</strong> בָּרְכוּ אֶת יְיָ הַמְבֹרָךְ.
                <br />
                <strong>הקהל עונה (והעולה חוזר):</strong> בָּרוּךְ יְיָ הַמְבֹרָךְ לְעוֹלָם וָעֶד.
                <br />
                <strong>העולה ממשיך:</strong> בָּרוּךְ אַתָּה יְיָ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם, אֲשֶׁר בָּחַר בָּנוּ מִכָּל הָעַמִּים וְנָתַן לָנוּ אֶת תּוֹרָתוֹ. בָּרוּךְ אַתָּה יְיָ, נוֹתֵן הַתּוֹרָה.
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-4 space-y-2">
              <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                02. ברכה לאחר הקריאה בתורה
              </div>
              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                <strong>העולה אומר:</strong> בָּרוּךְ אַתָּה יְיָ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם, אֲשֶׁר נָתַן לָנוּ תּוֹרַת אֱמֶת, וְחַיֵּי עוֹלָם נָטַע בְּתוֹכֵנוּ. בָּרוּךְ אַתָּה יְיָ, נוֹתֵן הַתּוֹרָה.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                טיפ: אוחזים בידיות עצי החיים של ספר התורה בזמן הברכה ומנשקים עם הטלית לפני ואחרי.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                step: '01. פתיחה והתרגשות',
                text: '״שבת שלום לכולם, תודה שהגעתם לחגוג איתי את היום המיוחד שבו אני הופך לבר מצווה...״',
              },
              {
                step: '02. קשר לפרשה',
                text: `״בפרשה שלי (${parasha?.parashaHe || 'פרשת השבוע'}) לומדים על אחריות, אומץ וערבות הדדית...״`,
              },
              {
                step: '03. חיבור אישי',
                text: '״בחרתי לקחת איתי מהפרשה את המסר הזה אל גיל 13 — בחטיבה, עם החברים ובמשפחה...״',
              },
              {
                step: '04. תודות חמות',
                text: '״תודה לאמא ולאבא, לאחים, לסבים ולסבתות ולמורה שלי לבר מצווה שליווה אותי בכל צעד.״',
              },
            ].map((part) => (
              <div
                key={part.step}
                className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-3.5 space-y-1.5"
              >
                <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                  {part.step}
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {part.text}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
