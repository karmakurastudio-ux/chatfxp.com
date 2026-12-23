import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Calendar,
  Check,
  Compass,
  Gem,
  Hash,
  Heart,
  Link2,
  Sparkles,
  Star,
  UserCheck,
} from 'lucide-react';
import type { HoroscopeCachePayload, HoroscopeSignId } from '../types/portalSuite';
import {
  fetchHoroscopeCatalog,
  getLocalHoroscopeFallback,
  HOROSCOPE_SIGNS,
} from '../services/horoscopeData';
import { ThreadedTalkbacksSection } from './ThreadedTalkbacksSection';

type HoroscopeSubTab = 'daily_weekly' | 'annual' | 'profile';

const SUB_TABS: { id: HoroscopeSubTab; labelHe: string }[] = [
  { id: 'daily_weekly', labelHe: 'תחזית יומית ושבועית' },
  { id: 'annual', labelHe: 'תחזית שנתית' },
  { id: 'profile', labelHe: 'פרופיל מזל' },
];

interface HoroscopeHubProps {
  initialSign?: HoroscopeSignId;
  currentUserName: string;
  currentUserCity: string;
  onBackHome: () => void;
  onNotify: (msg: string) => void;
  onSelectAuthor?: (authorName: string) => void;
}

export const HoroscopeHub: React.FC<HoroscopeHubProps> = ({
  initialSign = 'cancer',
  currentUserName,
  currentUserCity,
  onBackHome,
  onNotify,
  onSelectAuthor,
}) => {
  const [selectedSign, setSelectedSign] = useState<HoroscopeSignId>(initialSign);
  const [subTab, setSubTab] = useState<HoroscopeSubTab>('daily_weekly');
  const [catalog, setCatalog] = useState<HoroscopeCachePayload>(() => getLocalHoroscopeFallback());
  const [copiedLink, setCopiedLink] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setSelectedSign(initialSign);
  }, [initialSign]);

  useEffect(() => {
    let active = true;
    void fetchHoroscopeCatalog().then((data) => {
      if (active) setCatalog(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const signMeta = HOROSCOPE_SIGNS.find((s) => s.id === selectedSign) || HOROSCOPE_SIGNS[3];
  const forecast = catalog.signs[selectedSign] || catalog.signs.cancer;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 55) return;
    const currentIdx = SUB_TABS.findIndex((t) => t.id === subTab);
    // RTL swipe direction: swipe right -> next tab, swipe left -> previous tab
    const nextIdx = delta > 0 ? Math.min(SUB_TABS.length - 1, currentIdx + 1) : Math.max(0, currentIdx - 1);
    if (nextIdx !== currentIdx) {
      setSubTab(SUB_TABS[nextIdx].id);
    }
  };

  const handleCopyForecastLink = () => {
    const url = `${window.location.origin}/?horoscope=${selectedSign}&tab=${subTab}`;
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopiedLink(true);
    onNotify('הקישור הועתק');
    window.setTimeout(() => setCopiedLink(false), 2200);
  };

  return (
    <div
      dir="rtl"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="max-w-5xl mx-auto space-y-4"
    >
      {/* Top Compact Header Card */}
      <section className="rounded-3xl bg-white/92 dark:bg-[#0d1624]/92 backdrop-blur-xl border border-purple-200/70 dark:border-purple-500/25 p-4 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${signMeta.accentGradient} text-white flex items-center justify-center text-2xl shadow-md shrink-0`}
            >
              {signMeta.symbol}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white">
                  הורוסקופ מזל {signMeta.nameHe}
                </h2>
                <span className="font-mono text-xs font-bold text-purple-700 dark:text-purple-300">
                  {signMeta.dateRange}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                יסוד {signMeta.elementHe} · כוכב שליט: {signMeta.rulingPlanetHe} · עודכן ב-05:00 ({catalog.hebrewDateLabel})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyForecastLink}
              className={`h-9 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                copiedLink
                  ? 'bg-emerald-600 text-white'
                  : 'bg-purple-50 dark:bg-purple-950/50 text-purple-800 dark:text-purple-200 hover:bg-purple-600 hover:text-white'
              }`}
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'הקישור הועתק' : 'שתף תחזית'}</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="h-9 px-3 rounded-xl bg-slate-100 dark:bg-[#132620] text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-[#0f5e43] hover:text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>חזרה לפורטל</span>
            </button>
          </div>
        </div>

        {/* 12-Sign RTL Horizontal Switcher Bar */}
        <div
          role="tablist"
          aria-label="בחירת מזל מתוך 12 המזלות"
          className="mt-4 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        >
          {HOROSCOPE_SIGNS.map((sign) => {
            const active = sign.id === selectedSign;
            return (
              <button
                key={sign.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedSign(sign.id)}
                className={`min-h-[44px] px-3 py-1.5 rounded-2xl flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'spotlight-tab-purple font-extrabold'
                    : 'bg-slate-100/80 dark:bg-[#121f2e] text-slate-700 dark:text-slate-200 hover:bg-purple-500/15'
                }`}
              >
                <span className="text-base leading-none">{sign.symbol}</span>
                <span className="text-xs font-bold">{sign.nameHe}</span>
              </button>
            );
          })}
        </div>

        {/* Centered Luminous Spotlight Carousel Sub-Tabs (Swipeable on Mobile) */}
        <div className="mt-4 flex justify-center">
          <div
            role="tablist"
            aria-label="סוג תחזית למזל"
            className="inline-flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100/90 dark:bg-[#101c2a] border border-slate-200/70 dark:border-purple-500/20 overflow-x-auto max-w-full"
          >
            {SUB_TABS.map((t) => {
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSubTab(t.id)}
                  className={`min-h-[38px] px-4 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    active
                      ? 'spotlight-tab-purple'
                      : 'text-slate-600 dark:text-slate-300 hover:text-purple-700 dark:hover:text-purple-300'
                  }`}
                >
                  {t.labelHe}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* TAB 1: DAILY & WEEKLY FORECAST */}
      {subTab === 'daily_weekly' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <article className="lg:col-span-2 rounded-3xl bg-white/92 dark:bg-[#0d1624]/92 backdrop-blur-xl border border-purple-200/60 dark:border-purple-500/20 p-5 space-y-4">
            <div className="flex items-center gap-2 text-purple-700 dark:text-purple-300 text-xs font-extrabold">
              <Sparkles className="w-4 h-4" />
              <span>תחזית יומית · {signMeta.nameHe}</span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-950 dark:text-white">
              {forecast.dailyHeadlineHe}
            </h2>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {forecast.dailySummaryHe}
            </p>

            <div className="pt-3 border-t border-slate-200/70 dark:border-purple-900/40 space-y-2">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>מבט שבועי קדימה</span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {forecast.weeklySummaryHe}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
              {(
                [
                  ['אהבה', forecast.dailyScores.love, 'bg-rose-500'],
                  ['קריירה', forecast.dailyScores.career, 'bg-sky-500'],
                  ['אנרגיה', forecast.dailyScores.energy, 'bg-amber-500'],
                  ['מזל', forecast.dailyScores.luck, 'bg-purple-500'],
                ] as const
              ).map(([label, val, barColor]) => (
                <div
                  key={label}
                  className="p-3 rounded-2xl bg-slate-50/90 dark:bg-[#111e2e] border border-slate-200/60 dark:border-purple-900/40 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-600 dark:text-slate-300">{label}</span>
                    <span className="font-mono tabular-nums text-slate-950 dark:text-white">{val}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${val}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </article>

          {/* Daily Tarot & Crystal Spotlight Sidebar */}
          <aside className="rounded-3xl bg-white/92 dark:bg-[#0d1624]/92 backdrop-blur-xl border border-purple-200/60 dark:border-purple-500/20 p-5 space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-extrabold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                <Star className="w-4 h-4" />
                <span>קלף הטארוט המלווה</span>
              </div>
              <div className="text-base font-extrabold text-slate-950 dark:text-white">
                {forecast.tarotCard.cardNameHe}{' '}
                <span className="text-xs font-normal text-slate-400">({forecast.tarotCard.cardNameEn})</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {forecast.tarotCard.symbolism}
              </p>
              <p className="text-xs font-semibold text-purple-800 dark:text-purple-200 bg-purple-500/10 rounded-xl p-2.5">
                ״{forecast.tarotCard.message}״
              </p>
            </div>

            <div className="pt-3 border-t border-slate-200/70 dark:border-purple-900/40 space-y-1.5">
              <div className="text-xs font-extrabold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                <Gem className="w-4 h-4" />
                <span>קריסטל המזל</span>
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {forecast.crystal.stoneNameHe}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {forecast.crystal.planetLinkHe}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {forecast.crystal.properties}
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: ANNUAL FORECAST (ALL MODULAR JSON CARDS) */}
      {subTab === 'annual' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 1. Overview */}
          <article className="md:col-span-2 rounded-3xl bg-white/92 dark:bg-[#0d1624]/92 backdrop-blur-xl border border-purple-200/60 dark:border-purple-500/20 p-5 space-y-2">
            <h2 className="text-sm font-extrabold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>סקירה שנתית כללית · מזל {signMeta.nameHe}</span>
            </h2>
            <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">
              {forecast.overview}
            </p>
          </article>

          {/* 2. Love (Singles, Couples, Compatible Signs, Best Months) */}
          <article className="rounded-3xl bg-white/92 dark:bg-[#0d1624]/92 backdrop-blur-xl border border-rose-200/60 dark:border-rose-500/20 p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
              <Heart className="w-4 h-4" />
              <span>אהבה וזוגיות</span>
            </h3>
            <div className="space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              <div>
                <span className="font-extrabold text-slate-900 dark:text-white">לפנויים ופנויות: </span>
                {forecast.love.singles}
              </div>
              <div>
                <span className="font-extrabold text-slate-900 dark:text-white">לנמצאים בזוגיות: </span>
                {forecast.love.couples}
              </div>
            </div>
            <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px]">
              <span className="font-bold text-slate-500 dark:text-slate-400">מזלות מתאימים:</span>
              <span className="font-bold text-rose-700 dark:text-rose-300">
                {forecast.love.compatibleSigns.join(' · ')}
              </span>
            </div>
            <div className="text-[11.5px]">
              <span className="font-bold text-slate-500 dark:text-slate-400">חודשי שיא לאהבה: </span>
              <span className="font-bold text-slate-900 dark:text-white">
                {forecast.love.bestMonthsForLove.join(', ')}
              </span>
            </div>
          </article>

          {/* 3. Career & Money + Emotional Dilemma */}
          <article className="rounded-3xl bg-white/92 dark:bg-[#0d1624]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
              <Briefcase className="w-4 h-4" />
              <span>קריירה, עבודה וכסף</span>
            </h3>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              {forecast.careerAndMoney}
            </p>
            <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800 space-y-1">
              <div className="text-xs font-extrabold text-amber-700 dark:text-amber-300">
                דילמה רגשית מרכזית ושיעור השנה
              </div>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                {forecast.emotionalDilemma}
              </p>
            </div>
          </article>

          {/* 4. Numerology + Tarot */}
          <article className="rounded-3xl bg-white/92 dark:bg-[#0d1624]/92 backdrop-blur-xl border border-indigo-200/60 dark:border-indigo-500/20 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                <Hash className="w-4 h-4" />
                <span>נומרולוגיה שנתית · {forecast.numerology.titleHe}</span>
              </h3>
              <span className="w-9 h-9 rounded-xl bg-indigo-600 text-white font-mono text-base font-extrabold flex items-center justify-center shrink-0">
                {forecast.numerology.annualNumber}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              {forecast.numerology.explanation}
            </p>
            <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800 space-y-1">
              <div className="text-xs font-extrabold text-purple-700 dark:text-purple-300">
                קלף טארוט שנתי: {forecast.tarotCard.cardNameHe} ({forecast.tarotCard.cardNameEn})
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{forecast.tarotCard.symbolism}</p>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                מסר: {forecast.tarotCard.message}
              </p>
            </div>
          </article>

          {/* 5. Crystal + Timeline (Challenging vs Opportunity Months) */}
          <article className="rounded-3xl bg-white/92 dark:bg-[#0d1624]/92 backdrop-blur-xl border border-emerald-200/60 dark:border-emerald-500/20 p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
              <Compass className="w-4 h-4" />
              <span>ציר זמן שנתי וקריסטל מלווה</span>
            </h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-2xl bg-emerald-500/10 space-y-1">
                <div className="font-extrabold text-emerald-800 dark:text-emerald-300">חודשי הזדמנות</div>
                <div className="font-semibold text-slate-800 dark:text-slate-100">
                  {forecast.timeline.opportunityMonths.join(' · ')}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-amber-500/10 space-y-1">
                <div className="font-extrabold text-amber-800 dark:text-amber-300">חודשים מאתגרים</div>
                <div className="font-semibold text-slate-800 dark:text-slate-100">
                  {forecast.timeline.challengingMonths.join(' · ')}
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {forecast.timeline.peakMonthNoteHe}
            </p>
            <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800 space-y-1">
              <div className="text-xs font-extrabold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                <Gem className="w-3.5 h-3.5" />
                <span>{forecast.crystal.stoneNameHe} · {forecast.crystal.planetLinkHe}</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{forecast.crystal.properties}</p>
            </div>
          </article>
        </div>
      )}

      {/* TAB 3: ZODIAC PROFILE & COMPATIBILITY MATRIX */}
      {subTab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <article className="rounded-3xl bg-white/92 dark:bg-[#0d1624]/92 backdrop-blur-xl border border-purple-200/60 dark:border-purple-500/20 p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4" />
              <span>פרופיל אסטרולוגי · מזל {signMeta.nameHe}</span>
            </h2>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-[#111e2e]">
                <div className="text-[10.5px] text-slate-500">יסוד</div>
                <div className="font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {forecast.profile.elementHe}
                </div>
              </div>
              <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-[#111e2e]">
                <div className="text-[10.5px] text-slate-500">כוכב שליט</div>
                <div className="font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {forecast.profile.rulingPlanetHe}
                </div>
              </div>
              <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-[#111e2e]">
                <div className="text-[10.5px] text-slate-500">איכות</div>
                <div className="font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {forecast.profile.modalityHe}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300">חוזקות ליבה</div>
              <p className="text-xs text-slate-700 dark:text-slate-200">
                {forecast.profile.coreStrengths.join(' · ')}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-extrabold text-amber-700 dark:text-amber-300">אתגרים וצדדי צל</div>
              <p className="text-xs text-slate-700 dark:text-slate-200">
                {forecast.profile.shadowTraits.join(' · ')}
              </p>
            </div>
          </article>

          <article className="rounded-3xl bg-white/92 dark:bg-[#0d1624]/92 backdrop-blur-xl border border-purple-200/60 dark:border-purple-500/20 p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
              <Heart className="w-4 h-4" />
              <span>מטריצת התאמה זוגית</span>
            </h3>
            <div className="space-y-3">
              {forecast.profile.compatibilityMatrix.map((row) => (
                <div key={row.signNameHe} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-slate-900 dark:text-white">
                      {signMeta.nameHe} + {row.signNameHe}
                    </span>
                    <span className="font-mono font-bold text-purple-700 dark:text-purple-300">
                      {row.score}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-purple-600 to-rose-500"
                      style={{ width: `${row.score}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{row.noteHe}</div>
                </div>
              ))}
            </div>
          </article>
        </div>
      )}

      {/* Threaded Talkbacks & Typo Feedback on the Horoscope Sign */}
      <ThreadedTalkbacksSection
        key={`horoscope-${selectedSign}`}
        contextKey={`horoscope-${selectedSign}`}
        contextTitleHe={`הורוסקופ מזל ${signMeta.nameHe}`}
        shareUrl={
          typeof window !== 'undefined'
            ? `${window.location.origin}/?horoscope=${selectedSign}`
            : undefined
        }
        currentUserName={currentUserName}
        currentUserCity={currentUserCity}
        onNotify={onNotify}
        onSelectAuthor={onSelectAuthor}
      />
    </div>
  );
};
