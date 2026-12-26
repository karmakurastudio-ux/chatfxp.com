import React from 'react';
import { ArrowLeft, ExternalLink, LogIn } from 'lucide-react';
import { EXPLORE_ITEMS, type ExploreItem } from '../../data/exploreItems';

interface ExploreOverviewProps {
  items?: ExploreItem[];
  loginHref?: string;
}

export const ExploreOverview: React.FC<ExploreOverviewProps> = ({
  items = EXPLORE_ITEMS,
  loginHref = '/login',
}) => {
  return (
    <section
      dir="rtl"
      aria-label="סקירת מדורים"
      className="w-full max-w-full overflow-x-hidden bg-[#f7f9f5] dark:bg-[#071310] text-slate-900 dark:text-slate-100 py-8 px-4 sm:px-6"
    >
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Row: Heading + Prominent Login CTA */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#dfe5da] dark:border-[#183128] pb-5">
          <div className="min-w-0 space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white">
              סקירת הפורטל
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              תצוגה מהירה של המדורים המרכזיים וגישה ישירה לחשבון שלך.
            </p>
          </div>

          <a
            href={loginHref}
            className="h-11 px-5 rounded-xl bg-[#0f5e43] hover:bg-[#0a4632] text-white text-sm font-extrabold inline-flex items-center gap-2 shadow-sm whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <LogIn className="w-4 h-4 shrink-0" />
            <span>התחברות</span>
          </a>
        </header>

        {/* Responsive 4-Card CSS Grid (Zero Horizontal Overflow) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {items.map((item) => (
            <article
              key={item.id}
              className="min-w-0 rounded-2xl bg-white dark:bg-[#0b1d17] border border-[#dfe5da] dark:border-[#1a352b] p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-[#0f5e43] dark:hover:border-emerald-400 transition-colors"
            >
              <div className="min-w-0 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/60 text-[11px] font-bold text-[#0f5e43] dark:text-emerald-300">
                    {item.category}
                  </span>

                  {item.sourceUrl && item.sourceLabel && (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0f5e43] dark:hover:text-emerald-300 truncate max-w-[60%] transition-colors"
                    >
                      <span className="truncate">מקור: {item.sourceLabel}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  )}
                </div>

                <h2 className="font-display text-lg font-extrabold text-slate-950 dark:text-white leading-snug truncate">
                  {item.title}
                </h2>

                <p className="text-sm text-slate-600 dark:text-slate-300 truncate">
                  {item.description}
                </p>
              </div>

              <div className="pt-3 border-t border-[#ecefe8] dark:border-[#163026] flex items-center justify-between gap-2">
                <a
                  href={item.actionHref}
                  className="text-xs sm:text-sm font-extrabold text-[#0f5e43] dark:text-emerald-300 hover:underline inline-flex items-center gap-1.5"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                </a>

                {item.sourceUrl && !item.sourceLabel && (
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0f5e43] dark:hover:text-emerald-300 inline-flex items-center gap-1"
                  >
                    <span>מקור חיצוני</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ExploreOverview;
