import React, { useEffect, useMemo, useState } from 'react';
import {
  Baby,
  Calculator,
  Calendar,
  Flame,
  HeartPulse,
  Plane,
  Radio,
  Search,
  ShoppingBag,
  Shuffle,
  Sparkles,
  Star,
} from 'lucide-react';
import type { DailyUtilitySectionId } from '../types/portalSuite';
import { BABY_NAMES_DIRECTORY } from '../services/portalUtilitiesService';
import {
  calculateHebrewGematria,
  DAILY_TAROT_DECK,
  fetchDailyTarotCard,
  type DailyTarotCardEntry,
} from '../services/spiritualityService';
import { DailyUtilitiesHub } from './DailyUtilitiesHub';

type MysticInnerToolId = 'tarot_gematria' | 'names_gematria' | 'everyday_widgets';

interface MysticAndToolsSubmoduleProps {
  initialUtilitySection?: DailyUtilitySectionId;
  selectedCity: string;
  onChangeCity: (city: string) => void;
  currentUserName: string;
  onOpenHoroscope: () => void;
  onOpenNews: () => void;
  onBackHome: () => void;
  onNotify: (msg: string) => void;
  onSelectAuthor?: (authorName: string) => void;
}

export const MysticAndToolsSubmodule: React.FC<MysticAndToolsSubmoduleProps> = ({
  initialUtilitySection,
  selectedCity,
  onChangeCity,
  currentUserName,
  onOpenHoroscope,
  onOpenNews,
  onBackHome,
  onNotify,
  onSelectAuthor,
}) => {
  const [innerTool, setInnerTool] = useState<MysticInnerToolId>(() =>
    initialUtilitySection ? 'everyday_widgets' : 'tarot_gematria',
  );
  const [utilitySection, setUtilitySection] = useState<DailyUtilitySectionId>(
    initialUtilitySection || 'calendar',
  );

  // Daily Tarot state
  const [dailyCard, setDailyCard] = useState<DailyTarotCardEntry>(DAILY_TAROT_DECK[0]);
  const [cardRevealed, setCardRevealed] = useState(false);
  const [isDealing, setIsDealing] = useState(false);

  // Gematria Calculator state (100% client-side)
  const [gematriaInput, setGematriaInput] = useState('אהבה ושלום');
  const gematriaResult = useMemo(() => calculateHebrewGematria(gematriaInput), [gematriaInput]);

  // Baby names with Gematria filter
  const [nameQuery, setNameQuery] = useState('');
  const [nameGender, setNameGender] = useState<'הכל' | 'בנים' | 'בנות' | 'יוניסקס'>('הכל');
  const [nameOrigin, setNameOrigin] = useState<'הכל' | 'תנ״כי' | 'עברי מודרני' | 'טבע ונוף' | 'בינלאומי'>('הכל');
  const [nameLetter, setNameLetter] = useState<string>('הכל');
  const [targetGematria, setTargetGematria] = useState<string>('');

  useEffect(() => {
    if (initialUtilitySection) {
      setInnerTool('everyday_widgets');
      setUtilitySection(initialUtilitySection);
    }
  }, [initialUtilitySection]);

  useEffect(() => {
    let active = true;
    void fetchDailyTarotCard().then((card) => {
      if (active) setDailyCard(card);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleDrawDailyCard = (randomBonus = false) => {
    setIsDealing(true);
    setCardRevealed(false);
    window.setTimeout(() => {
      if (randomBonus) {
        const picked = DAILY_TAROT_DECK[Math.floor(Math.random() * DAILY_TAROT_DECK.length)];
        setDailyCard({ ...picked, source: 'local_fallback' });
      }
      setIsDealing(false);
      setCardRevealed(true);
    }, 320);
  };

  const enrichedNames = useMemo(() => {
    const q = nameQuery.trim();
    const gemNum = targetGematria.trim() ? Number(targetGematria.trim()) : null;
    return BABY_NAMES_DIRECTORY.map((entry) => ({
      ...entry,
      exactGematria: calculateHebrewGematria(entry.nameHe).standardValue,
    })).filter((entry) => {
      if (nameGender !== 'הכל' && entry.gender !== nameGender) return false;
      if (nameOrigin !== 'הכל' && entry.origin !== nameOrigin) return false;
      if (nameLetter !== 'הכל' && entry.firstLetter !== nameLetter) return false;
      if (gemNum && Number.isFinite(gemNum) && entry.exactGematria !== gemNum) return false;
      if (q && !entry.nameHe.includes(q) && !entry.meaningHe.includes(q)) return false;
      return true;
    });
  }, [nameQuery, nameGender, nameOrigin, nameLetter, targetGematria]);

  const openEverydayWidget = (sec: DailyUtilitySectionId) => {
    setUtilitySection(sec);
    setInnerTool('everyday_widgets');
  };

  return (
    <div dir="rtl" className="space-y-4">
      {/* Sub-tool Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {(
            [
              ['tarot_gematria', 'טארוט יומי וגימטריה', Sparkles],
              ['names_gematria', 'פירוש שמות + גימטריה', Baby],
              ['everyday_widgets', 'לוח שנה, נתב״ג, דילים ובריאות', Calendar],
            ] as const
          ).map(([id, label, Icon]) => {
            const active = innerTool === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setInnerTool(id)}
                className={`min-h-[40px] px-3.5 rounded-2xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'spotlight-tab-purple'
                    : 'bg-white/85 dark:bg-[#0d1824] border border-slate-200/80 dark:border-purple-900/40 text-slate-700 dark:text-slate-200 hover:border-purple-500'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenNews}
          className="h-9 px-3 rounded-xl bg-rose-500/12 text-rose-700 dark:text-rose-300 hover:bg-rose-600 hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
        >
          <Radio className="w-3.5 h-3.5" />
          <span>מבזקים חיים (RSS)</span>
        </button>
      </div>

      {/* VIEW 1: DAILY TAROT DRAW + CLIENT-SIDE GEMATRIA CALCULATOR + QUICK WIDGET LAUNCHERS */}
      {innerTool === 'tarot_gematria' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Daily Tarot / Affirmation Card Draw */}
            <article className="rounded-3xl bg-white/92 dark:bg-[#0d1624]/92 backdrop-blur-xl border border-purple-200/70 dark:border-purple-500/25 p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-slate-950 dark:text-white flex items-center gap-1.5">
                    <Star className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <span>קלף טארוט והיגד יומי</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    נשלף ממטמון יומי אחד (Cloudflare KV · אפס קריאות AI למבקר)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDrawDailyCard(true)}
                  className="h-8 px-2.5 rounded-xl bg-purple-500/12 text-purple-800 dark:text-purple-200 hover:bg-purple-600 hover:text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>שלוף נוסף</span>
                </button>
              </div>

              {/* Animated Tarot Card */}
              <div className="flex justify-center py-2">
                <button
                  type="button"
                  onClick={() => (cardRevealed ? handleDrawDailyCard(true) : handleDrawDailyCard(false))}
                  className={`w-full max-w-sm rounded-3xl p-5 text-right transition-all duration-300 border ${
                    isDealing
                      ? 'scale-95 opacity-60 rotate-1'
                      : 'scale-100 opacity-100 rotate-0'
                  } ${
                    cardRevealed
                      ? 'bg-gradient-to-br from-purple-950 via-indigo-950 to-slate-900 text-white border-purple-400/40 shadow-xl'
                      : 'bg-gradient-to-br from-indigo-900 via-purple-900 to-fuchsia-950 text-white border-purple-300/35 shadow-lg hover:scale-[1.01]'
                  }`}
                >
                  {!cardRevealed ? (
                    <div className="py-8 flex flex-col items-center justify-center text-center gap-2.5">
                      <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/25 flex items-center justify-center text-2xl">
                        ✦
                      </div>
                      <div className="text-base font-extrabold">לחצו לשליפת הקלף היומי שלכם</div>
                      <div className="text-xs text-purple-200">
                        מסר יומי ממוקד + השראה מעשית ליום הקרוב
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-purple-200">
                        <span className="font-mono font-bold">{dailyCard.arcanaNum}</span>
                        <span>יסוד {dailyCard.elementHe}</span>
                      </div>
                      <div className="text-xl font-extrabold">
                        {dailyCard.cardNameHe}{' '}
                        <span className="text-xs font-normal text-purple-200">({dailyCard.cardNameEn})</span>
                      </div>
                      <p className="text-sm font-bold text-amber-200 leading-relaxed">
                        ״{dailyCard.affirmationHe}״
                      </p>
                      <p className="text-xs text-purple-100/90 leading-relaxed">
                        {dailyCard.interpretationHe}
                      </p>
                      <div className="pt-2 border-t border-white/15 text-[11.5px] text-emerald-200">
                        צעד קטן להיום: {dailyCard.actionTipHe}
                      </div>
                    </div>
                  )}
                </button>
              </div>
            </article>

            {/* 100% Client-Side Gematria & Numerology Calculator */}
            <article className="rounded-3xl bg-white/92 dark:bg-[#0d1624]/92 backdrop-blur-xl border border-sky-200/70 dark:border-sky-500/25 p-5 space-y-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-950 dark:text-white flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>מחשבון גימטריה ונומרולוגיה (מיידי)</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  הקלידו שם פרטי, צירוף מילים או משפט בעברית לחישוב גימטריה רגילה ומספר נומרולוגי
                </p>
              </div>

              <input
                type="text"
                value={gematriaInput}
                onChange={(e) => setGematriaInput(e.target.value)}
                maxLength={80}
                placeholder="הקלידו שם או מילה בעברית..."
                className="w-full h-11 px-4 rounded-2xl bg-[#f4f7f2] dark:bg-[#0f242c] border border-slate-200 dark:border-sky-900/60 text-sm font-bold text-slate-950 dark:text-white focus:outline-none focus:border-sky-500"
              />

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/20">
                  <div className="text-[11px] font-bold text-sky-800 dark:text-sky-300">גימטריה רגילה</div>
                  <div className="font-mono text-3xl font-extrabold text-slate-950 dark:text-white mt-0.5">
                    {gematriaResult.standardValue}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-purple-500/10 border border-purple-500/20">
                  <div className="text-[11px] font-bold text-purple-800 dark:text-purple-300">
                    מספר קטן (נומרולוגיה)
                  </div>
                  <div className="font-mono text-3xl font-extrabold text-slate-950 dark:text-white mt-0.5">
                    {gematriaResult.reducedNumber}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-[#10202b] border border-slate-200/70 dark:border-sky-900/40 space-y-1">
                <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                  פירוש נומרולוגי ({gematriaResult.reducedNumber}): {gematriaResult.numerologyTitleHe}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {gematriaResult.numerologyMeaningHe}
                </p>
                {gematriaResult.matchingWordsHe.length > 0 && (
                  <div className="pt-1 text-[11.5px] font-bold text-emerald-700 dark:text-emerald-300">
                    מילים קלאסיות באותה גימטריה: {gematriaResult.matchingWordsHe.join(' · ')}
                  </div>
                )}
              </div>

              {gematriaResult.lettersBreakdown.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {gematriaResult.lettersBreakdown.slice(0, 18).map((item, i) => (
                    <span
                      key={`${item.char}-${i}`}
                      className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-[#112430] text-[11px] font-bold text-slate-700 dark:text-slate-200"
                    >
                      {item.char}=<span className="font-mono text-sky-700 dark:text-sky-300">{item.value}</span>
                    </span>
                  ))}
                </div>
              )}
            </article>
          </div>

          {/* Fast Launch Grid into All High-Retention Everyday Mini-Widgets */}
          <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-4 sm:p-5">
            <h3 className="text-xs font-extrabold text-slate-600 dark:text-slate-300 mb-3">
              גישה מהירה לשאר הכלים השימושיים (חשוב לדעת)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {(
                [
                  ['calendar', 'לוח עברי-לועזי', Calendar],
                  ['vacations', 'לוח חופשות שנתי', Calendar],
                  ['airport', 'מד עומס בנתב״ג', Plane],
                  ['deals', 'סיילים ודילים', ShoppingBag],
                  ['health', 'אינדקס מחלות', HeartPulse],
                  ['charts', 'היטליסט ושידורים', Flame],
                ] as const
              ).map(([sec, label, Icon]) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => openEverydayWidget(sec)}
                  className="p-3 rounded-2xl bg-slate-50/90 dark:bg-[#0e222a] border border-slate-200/70 dark:border-sky-900/40 hover:border-sky-500 text-right flex flex-col gap-1.5 transition-colors"
                >
                  <Icon className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">{label}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* VIEW 2: BABY NAMES DIRECTORY WITH GEMATRIA FILTER */}
      {innerTool === 'names_gematria' && (
        <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/60 dark:border-sky-500/20 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
              פירוש שמות לתינוקות לפי מגדר, מקור, אות וגימטריה ({enrichedNames.length})
            </h2>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-52">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={nameQuery}
                  onChange={(e) => setNameQuery(e.target.value)}
                  placeholder="חיפוש שם או משמעות..."
                  className="w-full h-9 pr-8 pl-3 rounded-xl bg-[#f4f7f2] dark:bg-[#0f242c] border border-slate-200 dark:border-sky-900/60 text-xs"
                />
              </div>
              <input
                type="number"
                min={1}
                max={999}
                value={targetGematria}
                onChange={(e) => setTargetGematria(e.target.value)}
                placeholder="גימטריה"
                className="w-24 h-9 px-2.5 rounded-xl bg-[#f4f7f2] dark:bg-[#0f242c] border border-slate-200 dark:border-sky-900/60 text-xs font-mono"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['הכל', 'בנים', 'בנות', 'יוניסקס'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setNameGender(g)}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold ${
                  nameGender === g
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 dark:bg-[#0f242c] text-slate-700 dark:text-slate-200'
                }`}
              >
                {g}
              </button>
            ))}
            <span aria-hidden="true" className="text-slate-300">|</span>
            {(['הכל', 'תנ״כי', 'עברי מודרני', 'טבע ונוף', 'בינלאומי'] as const).map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => setNameOrigin(o)}
                className={`px-2.5 py-1 rounded-xl text-[11.5px] font-semibold ${
                  nameOrigin === o
                    ? 'bg-[#0f5e43] text-white'
                    : 'bg-slate-100 dark:bg-[#0f242c] text-slate-600 dark:text-slate-300'
                }`}
              >
                {o}
              </button>
            ))}
            <span aria-hidden="true" className="text-slate-300">|</span>
            {['הכל', 'א', 'ב', 'ג', 'ד', 'ה', 'ז', 'ט', 'י', 'ל', 'מ', 'נ', 'ע', 'ר', 'ש', 'ת'].map((ltr) => (
              <button
                key={ltr}
                type="button"
                onClick={() => setNameLetter(ltr)}
                className={`min-w-[28px] h-7 px-1.5 rounded-lg text-[11px] font-bold ${
                  nameLetter === ltr
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-100 dark:bg-[#0f242c] text-slate-600 dark:text-slate-300'
                }`}
              >
                {ltr}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {enrichedNames.map((entry) => (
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
                <div className="pt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>
                    גימטריה: <strong className="font-mono text-purple-700 dark:text-purple-300">{entry.exactGematria}</strong>
                  </span>
                  <span>נומרולוגיה: <strong className="font-mono">{entry.numerologyValue}</strong></span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* VIEW 3: EVERYDAY PORTAL WIDGETS (CALENDAR, VACATIONS, AIRPORT, DEALS, HEALTH, CHARTS, SCHEDULE) */}
      {innerTool === 'everyday_widgets' && (
        <DailyUtilitiesHub
          initialSection={utilitySection}
          selectedCity={selectedCity}
          onChangeCity={onChangeCity}
          currentUserName={currentUserName}
          onOpenHoroscope={onOpenHoroscope}
          onBackHome={onBackHome}
          onNotify={onNotify}
          onSelectAuthor={onSelectAuthor}
        />
      )}
    </div>
  );
};
