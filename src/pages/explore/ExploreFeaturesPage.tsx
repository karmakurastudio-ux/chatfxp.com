import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Compass,
  Newspaper,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  EXPLORE_COMMUNITY_CIRCLES,
  EXPLORE_EXPERIENCE_MODES,
  EXPLORE_HOROSCOPE_FIXTURES,
  EXPLORE_MARKET_FIXTURES,
  EXPLORE_NEWS_FIXTURES,
  EXPLORE_SIDDUR_SAMPLE,
  type ExperienceModePreviewId,
  type ExploreRoutePath,
} from '../../data/exploreData';

interface ExploreFeaturesPageProps {
  onNavigate: (path: ExploreRoutePath) => void;
  onOpenLogin: () => void;
}

export const ExploreFeaturesPage: React.FC<ExploreFeaturesPageProps> = ({
  onNavigate,
  onOpenLogin,
}) => {
  const [selectedSignId, setSelectedSignId] = useState<string>(EXPLORE_HOROSCOPE_FIXTURES[0].id);
  const [activeModeId, setActiveModeId] = useState<ExperienceModePreviewId>('traditional');
  const [activeWordIdx, setActiveWordIdx] = useState<number>(0);
  const [isWordPlaying, setIsWordPlaying] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);

  const selectedSign =
    EXPLORE_HOROSCOPE_FIXTURES.find((s) => s.id === selectedSignId) ||
    EXPLORE_HOROSCOPE_FIXTURES[0];

  const selectedMode =
    EXPLORE_EXPERIENCE_MODES.find((m) => m.id === activeModeId) ||
    EXPLORE_EXPERIENCE_MODES[1];

  useEffect(() => {
    if (!isWordPlaying) {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = window.setInterval(() => {
      setActiveWordIdx((prev) => {
        if (prev >= EXPLORE_SIDDUR_SAMPLE.words.length - 1) {
          setIsWordPlaying(false);
          return 0;
        }
        return prev + 1;
      });
    }, 680);

    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isWordPlaying]);

  const handleToggleWordDemo = () => {
    setIsWordPlaying((prev) => !prev);
  };

  return (
    <div className="space-y-10">
      {/* Page Hero — Single H1 */}
      <section className="rounded-3xl bg-white dark:bg-[#0b1d17] border border-[#dfe5da] dark:border-[#1a352b] p-6 sm:p-8 shadow-xs space-y-4">
        <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0f5e43] dark:text-emerald-300">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Interactive Zero-Login Previews · תצוגות מקדימות אינטראקטיביות</span>
        </div>

        <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-tight">
          התנסו ביכולות chatfxp.com — חדשות, הורוסקופ, סידור מונחה, חברותא ומצבי חוויה
        </h1>

        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
          עמוד זה מציג 5 תצוגות אינטראקטיביות לקריאה בלבד על בסיס נתוני הדגמה מקומיים (ללא קריאות
          API חיצוניות בטעינה וללא חובת התחברות), כך שמבקרים ומנועי חיפוש יכולים לבחון כל מודול
          בצורה שקופה ומיידית.
        </p>

        {/* On-Page Section Jump Links */}
        <div className="flex flex-wrap gap-2 pt-1 text-xs font-bold">
          {[
            { href: '#preview-news', label: '1. חדשות ושווקים' },
            { href: '#preview-horoscope', label: '2. הורוסקופ 12 מזלות' },
            { href: '#preview-siddur', label: '3. סידור מונחה' },
            { href: '#preview-circles', label: '4. חברותא ושידוכים' },
            { href: '#preview-modes', label: '5. 3 מצבי חוויה' },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="h-8 px-3 rounded-lg bg-[#f2f6ef] dark:bg-[#10271f] hover:bg-[#e5eee0] dark:hover:bg-[#17362b] border border-[#dbe4d6] dark:border-[#1e3d31] text-slate-800 dark:text-emerald-100 inline-flex items-center transition-colors"
            >
              {link.label}
            </a>
          ))}
        </div>
      </section>

      {/* Preview 1: Live News RSS & Markets Overview */}
      <section
        id="preview-news"
        aria-labelledby="preview-news-heading"
        className="rounded-3xl bg-white dark:bg-[#0b1d17] border border-[#dfe5da] dark:border-[#1a352b] p-5 sm:p-7 space-y-5 shadow-xs scroll-mt-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0f5e43] dark:text-emerald-300">
              <Newspaper className="w-4 h-4 shrink-0" />
              <span>Preview 01 · Google News RSS &amp; Frankfurter FX</span>
            </div>
            <h2
              id="preview-news-heading"
              className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white"
            >
              חדשות RSS בזמן אמת ולוח שווקים ומט״ח
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            נתוני הדגמה סטטיים · בפורטל המחובר מתעדכן בזמן אמת
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-5">
          <div className="space-y-2.5">
            {EXPLORE_NEWS_FIXTURES.map((news) => (
              <article
                key={news.id}
                className="rounded-2xl bg-[#f7f9f5] dark:bg-[#0f241d] border border-[#e4eae0] dark:border-[#1a352b] p-4 space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-extrabold text-[#0f5e43] dark:text-emerald-300">
                    {news.categoryHe} · {news.sourceHe}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">{news.timeAgoHe}</span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                  {news.headlineHe}
                </h3>
              </article>
            ))}
          </div>

          <div className="rounded-2xl bg-[#f4f7f1] dark:bg-[#0e221b] border border-[#e2e8dd] dark:border-[#1b362c] p-4 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                מדדים מרכזיים ושערי מט״ח (תצוגה מקדימה)
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {EXPLORE_MARKET_FIXTURES.map((mkt) => (
                  <div
                    key={mkt.symbol}
                    className="rounded-xl bg-white dark:bg-[#0a1b15] border border-[#e3e9de] dark:border-[#193329] p-3"
                  >
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {mkt.labelHe}
                    </div>
                    <div className="font-mono text-base font-extrabold text-slate-950 dark:text-white mt-0.5 tabular-nums">
                      {mkt.value}
                    </div>
                    <div
                      className={`mt-1 inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums ${
                        mkt.positive
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {mkt.positive ? (
                        <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{mkt.changePct}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenLogin}
              className="w-full h-10 rounded-xl bg-[#0f5e43] hover:bg-[#0a4632] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>פתח את מרכז המידע החי בפורטל</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Preview 2: Daily Hebrew Horoscope (12-Sign Switcher) */}
      <section
        id="preview-horoscope"
        aria-labelledby="preview-horoscope-heading"
        className="rounded-3xl bg-white dark:bg-[#0b1d17] border border-[#dfe5da] dark:border-[#1a352b] p-5 sm:p-7 space-y-5 shadow-xs scroll-mt-24"
      >
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-purple-700 dark:text-purple-300">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Preview 02 · Daily &amp; Yearly Hebrew Horoscope</span>
          </div>
          <h2
            id="preview-horoscope-heading"
            className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white"
          >
            הורוסקופ יומי בעברית — בורר 12 המזלות
          </h2>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
          {EXPLORE_HOROSCOPE_FIXTURES.map((sign) => {
            const active = sign.id === selectedSign.id;
            return (
              <button
                key={sign.id}
                type="button"
                onClick={() => setSelectedSignId(sign.id)}
                aria-pressed={active}
                className={`p-2.5 rounded-xl border text-right transition-colors ${
                  active
                    ? 'bg-purple-700 text-white border-purple-700 shadow-xs'
                    : 'bg-[#f8f9fb] dark:bg-[#0f221c] text-slate-800 dark:text-slate-200 border-[#e2e7df] dark:border-[#1b362c] hover:border-purple-500'
                }`}
              >
                <div className="text-base leading-none">{sign.symbol}</div>
                <div className="text-xs font-extrabold mt-1">מזל {sign.nameHe}</div>
                <div
                  className={`text-[10px] font-mono ${
                    active ? 'text-purple-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {sign.dates}
                </div>
              </button>
            );
          })}
        </div>

        <article className="rounded-2xl bg-gradient-to-l from-purple-50/90 via-white to-emerald-50/70 dark:from-purple-950/35 dark:via-[#0d201a] dark:to-[#0d241d] border border-purple-200/70 dark:border-purple-500/30 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-extrabold text-slate-950 dark:text-white">
                {selectedSign.symbol} מזל {selectedSign.nameHe} ({selectedSign.nameEn})
              </h3>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                יסוד {selectedSign.elementHe} · תאריכים: {selectedSign.dates}
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#091814] border border-purple-200 dark:border-purple-700/40 px-3.5 py-2 text-center">
              <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">
                מדד אנרגיה יומי
              </div>
              <div className="font-mono text-lg font-extrabold text-purple-700 dark:text-purple-300 tabular-nums">
                {selectedSign.energyScore}%
              </div>
            </div>
          </div>

          <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            {selectedSign.forecastHe}
          </p>
          <p className="text-xs font-bold text-[#0f5e43] dark:text-emerald-300">
            טיפ היום: {selectedSign.tipHe}
          </p>
        </article>
      </section>

      {/* Preview 3: Guided Siddur & Tehillim Reader (Frank Ruhl Libre + Word-Focus Sample) */}
      <section
        id="preview-siddur"
        aria-labelledby="preview-siddur-heading"
        className="rounded-3xl bg-white dark:bg-[#0b1d17] border border-[#dfe5da] dark:border-[#1a352b] p-5 sm:p-7 space-y-5 shadow-xs scroll-mt-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-700 dark:text-amber-300">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Preview 03 · Frank Ruhl Libre Biblical Typography &amp; Word Focus</span>
            </div>
            <h2
              id="preview-siddur-heading"
              className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white"
            >
              קורא סידור ותהילים מונחה — תצוגת הדגשת מילה-אחר-מילה
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleWordDemo}
              className="h-9 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
            >
              {isWordPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isWordPlaying ? 'השהה הדגמת קריאה' : 'הפעל הדגמת מיקוד'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsWordPlaying(false);
                setActiveWordIdx(0);
              }}
              aria-label="אפס להדגמת המילה הראשונה"
              className="h-9 w-9 rounded-xl bg-[#f2f5ef] dark:bg-[#11271f] border border-[#dce4d7] dark:border-[#1d3b30] text-slate-700 dark:text-slate-200 flex items-center justify-center"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-[#fbfaf5] dark:bg-[#0e201a] border border-amber-200/80 dark:border-amber-700/30 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-amber-800 dark:text-amber-300">
              {EXPLORE_SIDDUR_SAMPLE.titleHe}
            </span>
            <span className="font-mono text-slate-500 dark:text-slate-400">
              {EXPLORE_SIDDUR_SAMPLE.nusachHe} · מילה {activeWordIdx + 1} מתוך{' '}
              {EXPLORE_SIDDUR_SAMPLE.words.length}
            </span>
          </div>

          <p
            dir="rtl"
            className="biblical-prayer-text text-2xl sm:text-3xl text-slate-950 dark:text-amber-50 leading-loose"
          >
            {EXPLORE_SIDDUR_SAMPLE.words.map((word, idx) => {
              const isActive = idx === activeWordIdx;
              const isUnread = idx > activeWordIdx;
              return (
                <button
                  key={`${word}-${idx}`}
                  type="button"
                  onClick={() => setActiveWordIdx(idx)}
                  className={`inline-block mx-1 my-0.5 px-2 py-0.5 rounded-xl transition-all duration-200 ${
                    isActive
                      ? 'bg-amber-300/75 dark:bg-amber-500/35 text-slate-950 dark:text-amber-50 font-bold scale-105 shadow-xs'
                      : isUnread
                        ? 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        : 'text-slate-900 dark:text-amber-100/90'
                  }`}
                >
                  {word}
                </button>
              );
            })}
          </p>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {EXPLORE_SIDDUR_SAMPLE.whenToSayHe} בפורטל המלא זמינים 4 טאבים מלאים (תפילות היום, ברכות
            הנהנין עם חיפוש ״העץ או האדמה?״, מועדים וראייה, ותפילות מיוחדות + 150 פרקי תהילים),
            החלפת נוסח (אשכנז / ספרד / עדות המזרח) וקריינות Web Speech עברית עמוקה.
          </p>
        </div>
      </section>

      {/* Preview 4: Hevruta Study Groups, Yeshiva Circles & Values-Oriented Shidduchim */}
      <section
        id="preview-circles"
        aria-labelledby="preview-circles-heading"
        className="rounded-3xl bg-white dark:bg-[#0b1d17] border border-[#dfe5da] dark:border-[#1a352b] p-5 sm:p-7 space-y-5 shadow-xs scroll-mt-24"
      >
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0f5e43] dark:text-emerald-300">
            <Users className="w-4 h-4 shrink-0" />
            <span>Preview 04 · Hevruta Study, Yeshiva Circles &amp; Values-Oriented Dating</span>
          </div>
          <h2
            id="preview-circles-heading"
            className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white"
          >
            חברותא, חוגי ישיבה ושידוכים ממוקדי ערכים (שליש)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {EXPLORE_COMMUNITY_CIRCLES.map((circle) => (
            <article
              key={circle.id}
              className="rounded-2xl bg-[#f7f9f5] dark:bg-[#0f241d] border border-[#e3e9de] dark:border-[#1a342a] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="text-[11px] font-extrabold text-[#0f5e43] dark:text-emerald-300">
                  {circle.tagHe}
                </div>
                <h3 className="font-display text-base font-extrabold text-slate-950 dark:text-white leading-snug">
                  {circle.titleHe}
                </h3>
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {circle.subtitleHe}
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {circle.descriptionHe}
                </p>
              </div>

              <div className="pt-3 border-t border-[#e4eae0] dark:border-[#1a352b] space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                <div className="font-bold text-slate-900 dark:text-white">
                  {circle.membersLabelHe}
                </div>
                <div>{circle.scheduleHe}</div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Preview 5: 3-Tier Experience Mode Switcher */}
      <section
        id="preview-modes"
        aria-labelledby="preview-modes-heading"
        className="rounded-3xl bg-white dark:bg-[#0b1d17] border border-[#dfe5da] dark:border-[#1a352b] p-5 sm:p-7 space-y-5 shadow-xs scroll-mt-24"
      >
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0f5e43] dark:text-emerald-300">
            <Compass className="w-4 h-4 shrink-0" />
            <span>Preview 05 · 3-Tier Adaptive Experience Mode</span>
          </div>
          <h2
            id="preview-modes-heading"
            className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white"
          >
            התאמת חוויית הפורטל: חופשי, מסורתי או דתי-תורני
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {EXPLORE_EXPERIENCE_MODES.map((mode) => {
            const active = mode.id === activeModeId;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setActiveModeId(mode.id)}
                aria-pressed={active}
                className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-extrabold border transition-colors ${
                  active
                    ? 'bg-[#0f5e43] text-white border-[#0f5e43] shadow-xs'
                    : 'bg-[#f6f8f4] dark:bg-[#0f241d] text-slate-800 dark:text-slate-200 border-[#dfe6db] dark:border-[#1c382e] hover:border-[#0f5e43]'
                }`}
              >
                {mode.labelHe} · {mode.labelEn}
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl bg-[#f7f9f5] dark:bg-[#0f241d] border border-[#e3e9de] dark:border-[#1a342a] p-5 space-y-3">
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-950 dark:text-white">
            מצב נבחר: {selectedMode.labelHe} ({selectedMode.labelEn})
          </h3>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {selectedMode.summaryHe}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {selectedMode.visibleModulesHe.map((mod) => (
              <div
                key={mod}
                className="rounded-xl bg-white dark:bg-[#0a1b15] border border-[#e5ebe0] dark:border-[#193329] px-3.5 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
                <span>{mod}</span>
              </div>
            ))}
          </div>
          <p className="text-xs font-semibold text-[#0f5e43] dark:text-emerald-300 pt-1">
            דגש דף הבית: {selectedMode.homeEmphasisHe}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <a
            href="/explore/technology"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/explore/technology');
            }}
            className="text-xs sm:text-sm font-extrabold text-[#0f5e43] dark:text-emerald-300 hover:underline inline-flex items-center gap-1.5"
          >
            <span>המשך לארכיטקטורה הטכנית ב-/explore/technology</span>
            <ArrowLeft className="w-4 h-4" />
          </a>

          <button
            type="button"
            onClick={onOpenLogin}
            className="h-10 px-4 rounded-xl bg-[#0f5e43] hover:bg-[#0a4632] text-white text-xs sm:text-sm font-extrabold transition-colors"
          >
            התחברות / הצטרפות
          </button>
        </div>
      </section>
    </div>
  );
};
