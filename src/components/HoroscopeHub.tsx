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
  MoonStar,
  Sparkles,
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

const SUB_TABS: readonly { id: HoroscopeSubTab; labelHe: string }[] = [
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

function ConstellationAccent() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 180 110"
      fill="none"
      className="pointer-events-none select-none absolute top-3 left-3 w-36 h-24 opacity-40 dark:opacity-55 text-indigo-400 dark:text-violet-300"
    >
      <path
        d="M16 74 L56 48 L96 62 L134 26 L164 42"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeDasharray="2.5 3"
      />
      <path d="M56 48 L74 18 L134 26" stroke="currentColor" strokeWidth="0.7" opacity="0.6" />
      <circle cx="16" cy="74" r="2.2" fill="currentColor" />
      <circle cx="56" cy="48" r="2.8" fill="currentColor" />
      <circle cx="74" cy="18" r="1.8" fill="currentColor" />
      <circle cx="96" cy="62" r="2.1" fill="currentColor" />
      <circle cx="134" cy="26" r="3.2" fill="currentColor" />
      <circle cx="164" cy="42" r="2" fill="currentColor" />
      <path
        d="M134 17 L135.4 24.6 L143 26 L135.4 27.4 L134 35 L132.6 27.4 L125 26 L132.6 24.6 Z"
        fill="currentColor"
        opacity="0.75"
      />
    </svg>
  );
}

function TarotCelestialEmblem({ symbol }: { symbol: string }) {
  return (
    <div className="relative mx-auto w-24 h-24 flex items-center justify-center">
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full bg-gradient-to-tr from-indigo-500/20 via-violet-400/20 to-amber-300/25 blur-md"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        fill="none"
        className="absolute inset-0 w-full h-full text-amber-500/75 dark:text-amber-300/75"
      >
        <circle cx="50" cy="50" r="44" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 3" />
        <circle cx="50" cy="50" r="34" stroke="currentColor" strokeWidth="0.8" opacity="0.65" />
        <path
          d="M50 4 L52 13 L50 15 L48 13 Z M50 96 L52 87 L50 85 L48 87 Z M4 50 L13 48 L15 50 L13 52 Z M96 50 L87 48 L85 50 L87 52 Z"
          fill="currentColor"
          opacity="0.8"
        />
        <circle cx="22" cy="22" r="1.4" fill="currentColor" />
        <circle cx="78" cy="22" r="1.4" fill="currentColor" />
        <circle cx="22" cy="78" r="1.4" fill="currentColor" />
        <circle cx="78" cy="78" r="1.4" fill="currentColor" />
      </svg>
      <span className="relative text-3xl leading-none text-indigo-900 dark:text-amber-200 drop-shadow-xs">
        {symbol}
      </span>
    </div>
  );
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
    const nextIdx =
      delta > 0 ? Math.min(SUB_TABS.length - 1, currentIdx + 1) : Math.max(0, currentIdx - 1);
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

  const segmentedTabs = (
    <div
      role="tablist"
      aria-label="סוג תחזית למזל"
      className="inline-flex items-center gap-1 p-1 rounded-xl bg-indigo-950/[0.05] dark:bg-white/[0.06] border border-indigo-200/50 dark:border-indigo-300/15 max-w-full overflow-x-auto no-scrollbar"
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
            className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              active
                ? 'bg-gradient-to-l from-indigo-600 to-violet-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-violet-200'
            }`}
          >
            {t.labelHe}
          </button>
        );
      })}
    </div>
  );

  return (
    <div
      dir="rtl"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="max-w-5xl mx-auto space-y-5 pb-28 md:pb-16"
    >
      {/* ── 1. UNIFIED CELESTIAL FROSTED-GLASS HEADER + 12-SIGN RESPONSIVE 2-ROW GRID ── */}
      <section className="relative overflow-hidden rounded-3xl bg-white/78 dark:bg-[#0c1124]/82 backdrop-blur-md border border-indigo-200/60 dark:border-indigo-400/20 p-4 sm:p-5 shadow-[0_12px_36px_rgba(49,46,129,0.08)] dark:shadow-[0_16px_42px_rgba(6,8,22,0.5)]">
        {/* Subtle Twilight Indigo-to-Violet Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -left-16 w-72 h-52 rounded-full bg-gradient-to-br from-indigo-500/18 via-violet-500/15 to-transparent blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-12 w-72 h-52 rounded-full bg-gradient-to-tl from-violet-500/14 via-indigo-400/10 to-transparent blur-3xl"
        />

        <div className="relative space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${signMeta.accentGradient} text-white flex items-center justify-center text-2xl shadow-md ring-1 ring-white/40 shrink-0`}
              >
                {signMeta.symbol}
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <h1 className="text-lg sm:text-xl font-bold text-slate-950 dark:text-white tracking-tight">
                    מזל {signMeta.nameHe}
                  </h1>
                  <span className="font-mono tabular-nums text-xs text-indigo-700 dark:text-violet-300">
                    {signMeta.dateRange}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  יסוד {signMeta.elementHe} · שליט: {signMeta.rulingPlanetHe} · {catalog.hebrewDateLabel}
                </p>
              </div>
            </div>

            {/* Subtle Compact Corner Action Pills */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleCopyForecastLink}
                className={`h-8 px-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                  copiedLink
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white/70 dark:bg-white/[0.06] border-indigo-200/70 dark:border-indigo-300/20 text-indigo-800 dark:text-violet-200 hover:bg-indigo-600 hover:text-white hover:border-indigo-600'
                }`}
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'הועתק' : 'שתף תחזית'}</span>
              </button>
              <button
                type="button"
                onClick={onBackHome}
                className="h-8 px-2.5 rounded-full bg-white/70 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-900 hover:text-white dark:hover:bg-white dark:hover:text-slate-950 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>חזרה לפורטל</span>
              </button>
            </div>
          </div>

          {/* All 12 Zodiac Signs in a Clean Responsive 2-Row Grid (Zero Clipping — דגים always visible) */}
          <div
            role="tablist"
            aria-label="בחירת מזל מתוך 12 המזלות"
            className="grid grid-cols-3 sm:grid-cols-6 gap-1.5"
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
                  className={`h-9 px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-l from-indigo-600 to-violet-600 text-white font-bold shadow-sm ring-1 ring-indigo-300/50'
                      : 'bg-white/65 dark:bg-white/[0.04] border border-indigo-200/45 dark:border-indigo-300/12 text-slate-700 dark:text-slate-200 hover:bg-indigo-50/90 dark:hover:bg-indigo-500/15 font-medium'
                  }`}
                >
                  <span className="text-sm leading-none" aria-hidden="true">
                    {sign.symbol}
                  </span>
                  <span className="truncate">{sign.nameHe}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 2. READING STAGE + FRAMED TAROT & CRYSTAL SHOWCASE ── */}
      {subTab === 'daily_weekly' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Elevated Main Reading Card */}
          <article className="lg:col-span-8 relative overflow-hidden rounded-3xl bg-white/86 dark:bg-[#0d1326]/86 backdrop-blur-md border border-indigo-200/55 dark:border-indigo-400/18 p-5 sm:p-7 flex flex-col justify-between gap-6 shadow-[0_8px_28px_rgba(30,27,75,0.06)]">
            <ConstellationAccent />

            <div className="relative space-y-6">
              {/* Integrated Slim Segmented Control directly inside the Reading Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-indigo-100/80 dark:border-indigo-400/15">
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-violet-300">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>תחזית יומית</span>
                  <span aria-hidden="true">·</span>
                  <span>מזל {signMeta.nameHe}</span>
                </div>
                {segmentedTabs}
              </div>

              {/* Daily Forecast Section */}
              <div className="space-y-3 max-w-2xl">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-950 dark:text-white leading-snug text-balance">
                  {forecast.dailyHeadlineHe}
                </h2>
                <p className="text-[15px] leading-[1.8] text-slate-700 dark:text-slate-200">
                  {forecast.dailySummaryHe}
                </p>
              </div>

              {/* Weekly Ahead Section — Clear Visual Separation */}
              <div className="pt-5 border-t border-indigo-100/80 dark:border-indigo-400/15 space-y-2.5 max-w-2xl">
                <div className="text-xs font-bold text-indigo-700 dark:text-violet-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span>מבט שבועי קדימה</span>
                </div>
                <p className="text-sm leading-[1.75] text-slate-600 dark:text-slate-300">
                  {forecast.weeklySummaryHe}
                </p>
              </div>
            </div>

            {/* Upgraded 4 Color-Coded Gradient Energy Meters */}
            <div className="relative pt-5 border-t border-indigo-100/80 dark:border-indigo-400/15 grid grid-cols-2 sm:grid-cols-4 gap-4">
              {(
                [
                  ['אהבה', forecast.dailyScores.love, 'from-rose-500 to-pink-400', 'text-rose-600 dark:text-rose-300'],
                  ['קריירה', forecast.dailyScores.career, 'from-sky-500 to-indigo-400', 'text-sky-600 dark:text-sky-300'],
                  ['אנרגיה', forecast.dailyScores.energy, 'from-amber-500 to-orange-400', 'text-amber-600 dark:text-amber-300'],
                  ['מזל', forecast.dailyScores.luck, 'from-violet-600 to-purple-400', 'text-violet-600 dark:text-violet-300'],
                ] as const
              ).map(([label, val, gradient, tone]) => (
                <div key={label} className="space-y-2">
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {label}
                    </span>
                    <span className={`font-mono tabular-nums text-sm font-bold ${tone}`}>
                      {val}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-indigo-950/[0.07] dark:bg-white/[0.08] overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-l ${gradient} transition-all duration-300`}
                      style={{ width: `${val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </article>

          {/* Left Column: Framed Vertical Tarot Card & Glowing Crystal Showcase */}
          <aside className="lg:col-span-4 flex flex-col gap-4">
            {/* Emblematic Framed Vertical Tarot Card */}
            <div className="relative flex-1 rounded-3xl p-[1.5px] bg-gradient-to-b from-amber-300/70 via-violet-400/45 to-indigo-500/60 shadow-[0_12px_32px_rgba(49,46,129,0.12)]">
              <div className="relative h-full rounded-[22.5px] bg-gradient-to-b from-[#fdfbf5] via-[#faf6ff] to-[#f4f1fc] dark:from-[#121631] dark:via-[#151838] dark:to-[#0f132b] p-5 flex flex-col justify-between gap-4 overflow-hidden">
                {/* Inner Ornate Hairline Frame */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-2.5 rounded-2xl border border-amber-400/35 dark:border-amber-300/20"
                />

                <div className="relative space-y-3 text-center pt-1">
                  <div className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    <MoonStar className="w-3.5 h-3.5" />
                    <span>קלף הטארוט המלווה</span>
                  </div>

                  <TarotCelestialEmblem symbol={signMeta.symbol} />

                  <div className="space-y-0.5">
                    <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                      {forecast.tarotCard.cardNameHe}
                    </h3>
                    <div className="text-[11px] font-medium text-indigo-600/80 dark:text-violet-300/80">
                      {forecast.tarotCard.cardNameEn}
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 px-1">
                    {forecast.tarotCard.symbolism}
                  </p>
                </div>

                {/* Editorial Pull-Quote Message */}
                <blockquote className="relative py-3 border-y border-amber-400/35 dark:border-amber-300/20 text-center">
                  <p className="text-xs sm:text-[13px] font-semibold italic leading-relaxed text-indigo-950 dark:text-amber-100">
                    ״{forecast.tarotCard.message}״
                  </p>
                </blockquote>
              </div>
            </div>

            {/* Crystal Showcase with Soft Glowing Gem Badge */}
            <div className="rounded-3xl bg-white/86 dark:bg-[#0d1326]/86 backdrop-blur-md border border-sky-200/60 dark:border-sky-400/20 p-5 space-y-3 shadow-[0_8px_24px_rgba(14,116,144,0.06)]">
              <div className="flex items-center gap-3">
                <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-400/25 via-indigo-400/20 to-violet-500/25 border border-sky-300/50 dark:border-sky-300/30 flex items-center justify-center shrink-0">
                  <span
                    aria-hidden="true"
                    className="absolute inset-1 rounded-xl bg-sky-400/25 dark:bg-sky-400/30 blur-md"
                  />
                  <Gem className="relative w-5 h-5 text-sky-600 dark:text-sky-300" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                    קריסטל המזל
                  </div>
                  <div className="text-sm font-bold text-slate-950 dark:text-white truncate">
                    {forecast.crystal.stoneNameHe}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {forecast.crystal.planetLinkHe}
                  </div>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {forecast.crystal.properties}
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* ── TAB 2: ANNUAL FORECAST ── */}
      {subTab === 'annual' && (
        <div className="space-y-4">
          <article className="relative overflow-hidden rounded-3xl bg-white/86 dark:bg-[#0d1326]/86 backdrop-blur-md border border-indigo-200/55 dark:border-indigo-400/18 p-5 sm:p-7 space-y-5">
            <ConstellationAccent />
            <div className="relative flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-indigo-100/80 dark:border-indigo-400/15">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-violet-300">
                <Sparkles className="w-4 h-4" />
                <span>סקירה שנתית כללית · מזל {signMeta.nameHe}</span>
              </div>
              {segmentedTabs}
            </div>
            <p className="relative text-[15px] leading-[1.8] text-slate-800 dark:text-slate-100 max-w-3xl">
              {forecast.overview}
            </p>
          </article>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <article className="rounded-3xl bg-white/86 dark:bg-[#0d1326]/86 backdrop-blur-md border border-rose-200/55 dark:border-rose-400/20 p-5 sm:p-6 space-y-3">
              <h3 className="text-sm font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                <Heart className="w-4 h-4" />
                <span>אהבה וזוגיות</span>
              </h3>
              <div className="space-y-2.5 text-xs sm:text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
                <p>
                  <span className="font-bold text-slate-950 dark:text-white">לפנויים ופנויות: </span>
                  {forecast.love.singles}
                </p>
                <p>
                  <span className="font-bold text-slate-950 dark:text-white">לנמצאים בזוגיות: </span>
                  {forecast.love.couples}
                </p>
              </div>
              <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 space-y-1 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">מזלות מתאימים: </span>
                  <span className="font-bold text-rose-700 dark:text-rose-300">
                    {forecast.love.compatibleSigns.join(' · ')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">חודשי שיא לאהבה: </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {forecast.love.bestMonthsForLove.join(', ')}
                  </span>
                </div>
              </div>
            </article>

            <article className="rounded-3xl bg-white/86 dark:bg-[#0d1326]/86 backdrop-blur-md border border-sky-200/55 dark:border-sky-400/20 p-5 sm:p-6 space-y-3">
              <h3 className="text-sm font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                <Briefcase className="w-4 h-4" />
                <span>קריירה, עבודה וכסף</span>
              </h3>
              <p className="text-xs sm:text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
                {forecast.careerAndMoney}
              </p>
              <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 space-y-1">
                <div className="text-xs font-bold text-amber-700 dark:text-amber-300">
                  דילמה רגשית מרכזית ושיעור השנה
                </div>
                <p className="text-xs sm:text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
                  {forecast.emotionalDilemma}
                </p>
              </div>
            </article>

            <article className="rounded-3xl bg-white/86 dark:bg-[#0d1326]/86 backdrop-blur-md border border-indigo-200/55 dark:border-indigo-400/20 p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                  <Hash className="w-4 h-4" />
                  <span>נומרולוגיה שנתית · {forecast.numerology.titleHe}</span>
                </h3>
                <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white font-mono tabular-nums text-base font-bold flex items-center justify-center shrink-0">
                  {forecast.numerology.annualNumber}
                </span>
              </div>
              <p className="text-xs sm:text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
                {forecast.numerology.explanation}
              </p>
              <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 space-y-1">
                <div className="text-xs font-bold text-violet-700 dark:text-violet-300">
                  קלף טארוט שנתי: {forecast.tarotCard.cardNameHe} ({forecast.tarotCard.cardNameEn})
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{forecast.tarotCard.symbolism}</p>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  מסר: {forecast.tarotCard.message}
                </p>
              </div>
            </article>

            <article className="rounded-3xl bg-white/86 dark:bg-[#0d1326]/86 backdrop-blur-md border border-emerald-200/55 dark:border-emerald-400/20 p-5 sm:p-6 space-y-3">
              <h3 className="text-sm font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <Compass className="w-4 h-4" />
                <span>ציר זמן שנתי וקריסטל מלווה</span>
              </h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-emerald-500/10 space-y-1">
                  <div className="font-bold text-emerald-800 dark:text-emerald-300">חודשי הזדמנות</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100">
                    {forecast.timeline.opportunityMonths.join(' · ')}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-amber-500/10 space-y-1">
                  <div className="font-bold text-amber-800 dark:text-amber-300">חודשים מאתגרים</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100">
                    {forecast.timeline.challengingMonths.join(' · ')}
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {forecast.timeline.peakMonthNoteHe}
              </p>
              <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 space-y-1">
                <div className="text-xs font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                  <Gem className="w-3.5 h-3.5" />
                  <span>
                    {forecast.crystal.stoneNameHe} · {forecast.crystal.planetLinkHe}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{forecast.crystal.properties}</p>
              </div>
            </article>
          </div>
        </div>
      )}

      {/* ── TAB 3: ZODIAC PROFILE & COMPATIBILITY MATRIX ── */}
      {subTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <article className="lg:col-span-7 relative overflow-hidden rounded-3xl bg-white/86 dark:bg-[#0d1326]/86 backdrop-blur-md border border-indigo-200/55 dark:border-indigo-400/18 p-5 sm:p-7 space-y-5">
            <ConstellationAccent />
            <div className="relative flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-indigo-100/80 dark:border-indigo-400/15">
              <h2 className="text-xs font-bold text-indigo-700 dark:text-violet-300 flex items-center gap-1.5">
                <UserCheck className="w-4 h-4" />
                <span>פרופיל אסטרולוגי · מזל {signMeta.nameHe}</span>
              </h2>
              {segmentedTabs}
            </div>

            <div className="relative grid grid-cols-3 gap-3 text-center text-xs">
              <div className="py-3 px-2 rounded-2xl bg-indigo-950/[0.04] dark:bg-white/[0.04]">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">יסוד</div>
                <div className="font-bold text-slate-950 dark:text-white mt-1">
                  {forecast.profile.elementHe}
                </div>
              </div>
              <div className="py-3 px-2 rounded-2xl bg-indigo-950/[0.04] dark:bg-white/[0.04]">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">כוכב שליט</div>
                <div className="font-bold text-slate-950 dark:text-white mt-1">
                  {forecast.profile.rulingPlanetHe}
                </div>
              </div>
              <div className="py-3 px-2 rounded-2xl bg-indigo-950/[0.04] dark:bg-white/[0.04]">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">איכות</div>
                <div className="font-bold text-slate-950 dark:text-white mt-1">
                  {forecast.profile.modalityHe}
                </div>
              </div>
            </div>

            <div className="relative space-y-1.5">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">חוזקות ליבה</div>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {forecast.profile.coreStrengths.join(' · ')}
              </p>
            </div>

            <div className="relative space-y-1.5 pt-3 border-t border-indigo-100/80 dark:border-indigo-400/15">
              <div className="text-xs font-bold text-amber-700 dark:text-amber-300">אתגרים וצדדי צל</div>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {forecast.profile.shadowTraits.join(' · ')}
              </p>
            </div>
          </article>

          <article className="lg:col-span-5 rounded-3xl bg-white/86 dark:bg-[#0d1326]/86 backdrop-blur-md border border-indigo-200/55 dark:border-indigo-400/18 p-5 sm:p-6 space-y-4">
            <h3 className="text-sm font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
              <Heart className="w-4 h-4" />
              <span>מטריצת התאמה זוגית</span>
            </h3>
            <div className="space-y-3.5">
              {forecast.profile.compatibilityMatrix.map((row) => (
                <div key={row.signNameHe} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {signMeta.nameHe} + {row.signNameHe}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-indigo-700 dark:text-violet-300">
                      {row.score}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-indigo-950/[0.07] dark:bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-indigo-500 via-violet-500 to-rose-500"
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

      {/* Threaded Community Talkbacks */}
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
