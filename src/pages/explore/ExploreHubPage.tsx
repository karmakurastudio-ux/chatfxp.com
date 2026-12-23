import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Cpu,
  Globe,
  HelpCircle,
  Layers,
  Newspaper,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  EXPLORE_EXPERIENCE_MODES,
  EXPLORE_FAQS,
  EXPLORE_HOROSCOPE_FIXTURES,
  EXPLORE_MARKET_FIXTURES,
  EXPLORE_METRICS,
  EXPLORE_NEWS_FIXTURES,
  EXPLORE_SIDDUR_SAMPLE,
  EXPLORE_VERTICALS,
  type ExploreRoutePath,
} from '../../data/exploreData';

interface ExploreHubPageProps {
  onNavigate: (path: ExploreRoutePath, hash?: string) => void;
  onOpenLogin: () => void;
}

type HubPreviewTab = 'news' | 'horoscope' | 'siddur' | 'modes';

export const ExploreHubPage: React.FC<ExploreHubPageProps> = ({
  onNavigate,
  onOpenLogin,
}) => {
  const [previewTab, setPreviewTab] = useState<HubPreviewTab>('news');

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    path: ExploreRoutePath,
    hash?: string,
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path, hash);
  };

  return (
    <div className="space-y-10">
      {/* Hero Banner — Single H1 */}
      <section className="rounded-3xl bg-white dark:bg-[#0b1d17] border border-[#dfe5da] dark:border-[#1a352b] p-6 sm:p-8 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-6 items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0f5e43] dark:text-emerald-300">
              <Globe className="w-4 h-4 shrink-0" />
              <span>פורטל קהילות ישראלי פתוח · Hebrew &amp; English Showcase</span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-tight">
              גלו את chatfxp.com — פורומים, חדשות RSS, הורוסקופ, סידור מונחה וקהילות חיות
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              chatfxp.com מאחד במקום אחד את כל מה שהקהילה הישראלית צריכה ביום-יום: דיונים מדורגים,
              מבזקי חדשות ושווקים, הורוסקופ יומי ל-12 המזלות, סידור ותהילים בקריינות מונחית, חברותא
              ושידוכים ערכיים — בגישה מהירה, מותאמת למובייל ובעברית מלאה (RTL).
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onOpenLogin}
                className="h-11 px-5 rounded-xl bg-[#0f5e43] hover:bg-[#0a4632] text-white text-sm font-extrabold inline-flex items-center gap-2 shadow-sm transition-colors"
              >
                <span>התחברות / הצטרפות לפורטל</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </button>

              <a
                href="/explore/features"
                onClick={(e) => handleLinkClick(e, '/explore/features')}
                className="h-11 px-4 rounded-xl bg-[#f1f5ef] dark:bg-[#122b23] hover:bg-[#e5ede2] dark:hover:bg-[#193a2f] border border-[#d6e0d2] dark:border-[#214538] text-slate-900 dark:text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
              >
                <Layers className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300 shrink-0" />
                <span>תצוגות חיות ללא התחברות</span>
              </a>

              <a
                href="/explore/technology"
                onClick={(e) => handleLinkClick(e, '/explore/technology')}
                className="h-11 px-4 rounded-xl bg-white dark:bg-[#0e221b] hover:bg-slate-50 dark:hover:bg-[#132d24] border border-[#dfe5da] dark:border-[#1e3a30] text-slate-800 dark:text-slate-200 text-sm font-bold inline-flex items-center gap-2 transition-colors"
              >
                <Cpu className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300 shrink-0" />
                <span>ארכיטקטורה וטכנולוגיה</span>
              </a>
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 gap-3">
            {EXPLORE_METRICS.map((metric) => (
              <div
                key={metric.labelEn}
                className="rounded-2xl bg-[#f5f8f2] dark:bg-[#0f241d] border border-[#e2e8dd] dark:border-[#1c382e] p-4 flex flex-col justify-between"
              >
                <div className="font-mono text-2xl sm:text-3xl font-extrabold text-[#0f5e43] dark:text-emerald-300 tabular-nums">
                  {metric.value}
                </div>
                <div className="mt-2">
                  <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                    {metric.labelHe}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {metric.labelEn}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Live Preview Tabs (Static Local Fixtures — Zero API Calls) */}
      <section aria-labelledby="hub-live-preview-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="hub-live-preview-heading"
              className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white"
            >
              הצצה אינטראקטיבית למודולים המרכזיים
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              בחרו לשונית לצפייה מיידית במבנה הנתונים של chatfxp.com — ללא הרשמה וללא קריאות חיצוניות בטעינה.
            </p>
          </div>

          <a
            href="/explore/features"
            onClick={(e) => handleLinkClick(e, '/explore/features')}
            className="text-xs font-extrabold text-[#0f5e43] dark:text-emerald-300 hover:underline inline-flex items-center gap-1"
          >
            <span>לכל 5 התצוגות המלאות ב-/explore/features</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#0b1d17] border border-[#dfe5da] dark:border-[#1a352b] overflow-hidden shadow-xs">
          <div
            role="tablist"
            aria-label="תצוגות מקדימות בפורטל"
            className="p-2.5 border-b border-[#e8ece4] dark:border-[#163026] bg-[#f7f9f5] dark:bg-[#091713] flex flex-wrap gap-1.5"
          >
            {[
              { id: 'news' as const, labelHe: 'חדשות RSS ושווקים', icon: Newspaper },
              { id: 'horoscope' as const, labelHe: 'הורוסקופ 12 מזלות', icon: Sparkles },
              { id: 'siddur' as const, labelHe: 'סידור ותהילים', icon: BookOpen },
              { id: 'modes' as const, labelHe: '3 מצבי חוויה', icon: Users },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = previewTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPreviewTab(tab.id)}
                  className={`h-9 px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-[#0f5e43] text-white shadow-xs'
                      : 'bg-white dark:bg-[#0f241d] text-slate-700 dark:text-slate-300 border border-[#e0e6dc] dark:border-[#1b362c] hover:border-[#0f5e43]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.labelHe}</span>
                </button>
              );
            })}
          </div>

          <div className="p-5 sm:p-6">
            {previewTab === 'news' && (
              <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-5">
                <div className="space-y-2.5">
                  <div className="text-xs font-extrabold text-[#0f5e43] dark:text-emerald-300">
                    מבזקי חדשות RSS (דוגמת תצוגה)
                  </div>
                  {EXPLORE_NEWS_FIXTURES.slice(0, 3).map((item) => (
                    <article
                      key={item.id}
                      className="rounded-xl bg-[#f7f9f5] dark:bg-[#0f241d] border border-[#e5ebe0] dark:border-[#1a342a] p-3.5"
                    >
                      <div className="text-[11px] font-bold text-[#0f5e43] dark:text-emerald-300">
                        {item.categoryHe} · {item.sourceHe}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1 leading-snug">
                        {item.headlineHe}
                      </h3>
                    </article>
                  ))}
                </div>

                <div className="space-y-2.5">
                  <div className="text-xs font-extrabold text-[#0f5e43] dark:text-emerald-300">
                    שווקים ומט״ח (Frankfurter FX &amp; מדדים)
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {EXPLORE_MARKET_FIXTURES.map((m) => (
                      <div
                        key={m.symbol}
                        className="rounded-xl bg-[#f7f9f5] dark:bg-[#0f241d] border border-[#e5ebe0] dark:border-[#1a342a] p-3"
                      >
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                          {m.labelHe}
                        </div>
                        <div className="font-mono text-base font-extrabold text-slate-950 dark:text-white mt-0.5 tabular-nums">
                          {m.value}
                        </div>
                        <div
                          className={`font-mono text-xs font-bold tabular-nums ${
                            m.positive
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {m.changePct}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {previewTab === 'horoscope' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {EXPLORE_HOROSCOPE_FIXTURES.slice(0, 8).map((sign) => (
                  <div
                    key={sign.id}
                    className="rounded-xl bg-[#f7f9f5] dark:bg-[#0f241d] border border-[#e5ebe0] dark:border-[#1a342a] p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-slate-950 dark:text-white">
                        {sign.symbol} מזל {sign.nameHe}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[#0f5e43] dark:text-emerald-300">
                        {sign.energyScore}%
                      </span>
                    </div>
                    <p className="text-[11.5px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {sign.forecastHe}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {previewTab === 'siddur' && (
              <div className="rounded-2xl bg-[#fbfaf6] dark:bg-[#0f211b] border border-amber-200/80 dark:border-amber-700/30 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-amber-800 dark:text-amber-300">
                    {EXPLORE_SIDDUR_SAMPLE.titleHe}
                  </span>
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    {EXPLORE_SIDDUR_SAMPLE.nusachHe}
                  </span>
                </div>
                <p
                  dir="rtl"
                  className="biblical-prayer-text text-xl sm:text-2xl text-slate-950 dark:text-amber-50 leading-loose"
                >
                  {EXPLORE_SIDDUR_SAMPLE.words.map((word, idx) => (
                    <span
                      key={`${word}-${idx}`}
                      className={`inline-block mx-1 px-1.5 rounded-lg ${
                        idx === 0
                          ? 'bg-amber-200/80 dark:bg-amber-500/30 text-slate-950 dark:text-amber-100 font-bold'
                          : ''
                      }`}
                    >
                      {word}
                    </span>
                  ))}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {EXPLORE_SIDDUR_SAMPLE.whenToSayHe} — להפעלת מצב המיקוד האינטראקטיבי עברו ל-
                  <a
                    href="/explore/features#preview-siddur"
                    onClick={(e) => handleLinkClick(e, '/explore/features', 'preview-siddur')}
                    className="font-bold text-[#0f5e43] dark:text-emerald-300 underline mr-1"
                  >
                    תצוגת הסידור המלאה
                  </a>
                  .
                </p>
              </div>
            )}

            {previewTab === 'modes' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {EXPLORE_EXPERIENCE_MODES.map((mode) => (
                  <div
                    key={mode.id}
                    className="rounded-2xl bg-[#f7f9f5] dark:bg-[#0f241d] border border-[#e5ebe0] dark:border-[#1a342a] p-4 space-y-2"
                  >
                    <div className="text-sm font-extrabold text-slate-950 dark:text-white">
                      {mode.labelHe}{' '}
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        ({mode.labelEn})
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {mode.summaryHe}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Master Directory of All Public Portal Verticals */}
      <section aria-labelledby="hub-verticals-heading" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="hub-verticals-heading"
            className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white"
          >
            מתחמי הפורטל הציבוריים ב-chatfxp.com
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            סקירה מלאה של כל המתחמים, הכלים והקהילות — לחצו על כל כרטיס לתצוגה מעמיקה.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {EXPLORE_VERTICALS.map((card) => {
            const href = card.previewSectionId
              ? `${card.targetRoute}#${card.previewSectionId}`
              : card.targetRoute;
            return (
              <article
                key={card.id}
                className="rounded-2xl bg-white dark:bg-[#0b1d17] border border-[#dfe5da] dark:border-[#1a352b] p-5 flex flex-col justify-between gap-4 shadow-xs hover:border-[#0f5e43] dark:hover:border-emerald-400 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#0f5e43] dark:text-emerald-300">
                    <span>{card.badgeHe}</span>
                    <span className="text-slate-400 dark:text-slate-500 font-semibold">
                      {card.titleEn}
                    </span>
                  </div>

                  <h3 className="font-display text-base font-extrabold text-slate-950 dark:text-white leading-snug">
                    {card.titleHe}
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {card.descriptionHe}
                  </p>

                  <ul className="space-y-1.5 pt-1">
                    {card.highlightsHe.map((hl) => (
                      <li
                        key={hl}
                        className="text-xs text-slate-700 dark:text-slate-200 flex items-start gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={href}
                  onClick={(e) => handleLinkClick(e, card.targetRoute, card.previewSectionId)}
                  className="pt-3 border-t border-[#ecefe8] dark:border-[#163026] text-xs font-extrabold text-[#0f5e43] dark:text-emerald-300 inline-flex items-center justify-between gap-2 hover:underline"
                >
                  <span>פתח תצוגה מקדימה</span>
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                </a>
              </article>
            );
          })}
        </div>
      </section>

      {/* Public FAQ Block (Aligned 1:1 with FAQPage JSON-LD) */}
      <section aria-labelledby="hub-faq-heading" className="space-y-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-[#0f5e43] dark:text-emerald-300 shrink-0" />
          <h2
            id="hub-faq-heading"
            className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white"
          >
            שאלות נפוצות על chatfxp.com
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {EXPLORE_FAQS.map((faq) => (
            <article
              key={faq.questionHe}
              className="rounded-2xl bg-white dark:bg-[#0b1d17] border border-[#dfe5da] dark:border-[#1a352b] p-4 sm:p-5 space-y-1.5"
            >
              <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-950 dark:text-white">
                {faq.questionHe}
              </h3>
              <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                {faq.answerHe}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
