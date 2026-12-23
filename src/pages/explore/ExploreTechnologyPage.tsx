import React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Cloud,
  Cpu,
  Globe,
  Lock,
  Mic,
  Radio,
} from 'lucide-react';
import {
  EXPLORE_TECH_LAYERS,
  type ExploreRoutePath,
} from '../../data/exploreData';

interface ExploreTechnologyPageProps {
  onNavigate: (path: ExploreRoutePath) => void;
  onOpenLogin: () => void;
}

const LAYER_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'frontend-rtl': Cpu,
  'cloudflare-edge': Cloud,
  'live-data-feeds': Radio,
  'speech-ai': Mic,
  'i18n-accessibility': Globe,
  'privacy-security': Lock,
};

export const ExploreTechnologyPage: React.FC<ExploreTechnologyPageProps> = ({
  onNavigate,
  onOpenLogin,
}) => {
  return (
    <div className="space-y-10">
      {/* Page Hero — Single H1 */}
      <section className="rounded-3xl bg-white dark:bg-[#0b1d17] border border-[#dfe5da] dark:border-[#1a352b] p-6 sm:p-8 shadow-xs space-y-4">
        <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0f5e43] dark:text-emerald-300">
          <Cpu className="w-4 h-4 shrink-0" />
          <span>Technical Architecture &amp; Stack Showcase · ארכיטקטורה וטכנולוגיה</span>
        </div>

        <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-tight">
          הטכנולוגיה מאחורי chatfxp.com — React RTL, Cloudflare Edge, Whisper STT, נגישות ואבטחה
        </h1>

        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
          סקירה טכנית מפורטת של מחסנית הפיתוח, תשתית הענן, מקורות הנתונים הפתוחים, יכולות הקול והשפה
          ובקרות הפרטיות שמניעים את פורטל הקהילות הישראלי chatfxp.com.
        </p>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onOpenLogin}
            className="h-10 px-4 rounded-xl bg-[#0f5e43] hover:bg-[#0a4632] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 transition-colors"
          >
            <span>התחברות / הצטרפות</span>
            <ArrowLeft className="w-4 h-4" />
          </button>

          <a
            href="/explore/features"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/explore/features');
            }}
            className="h-10 px-4 rounded-xl bg-[#f1f5ef] dark:bg-[#122b23] hover:bg-[#e5ede2] dark:hover:bg-[#193a2f] border border-[#d6e0d2] dark:border-[#214538] text-slate-900 dark:text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <span>חזרה לתצוגות החיות (/explore/features)</span>
          </a>
        </div>
      </section>

      {/* Architecture Layers Grid */}
      <section aria-labelledby="tech-layers-heading" className="space-y-4">
        <h2
          id="tech-layers-heading"
          className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white"
        >
          6 שכבות הליבה של המערכת
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EXPLORE_TECH_LAYERS.map((layer) => {
            const Icon = LAYER_ICONS[layer.id] || Cpu;
            return (
              <article
                key={layer.id}
                className="rounded-2xl bg-white dark:bg-[#0b1d17] border border-[#dfe5da] dark:border-[#1a352b] p-5 sm:p-6 space-y-3.5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-[11px] font-extrabold text-[#0f5e43] dark:text-emerald-300">
                      {layer.categoryHe} · {layer.categoryEn}
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-950 dark:text-white leading-snug">
                      {layer.titleHe}
                    </h3>
                  </div>
                  <span className="w-10 h-10 rounded-xl bg-[#eef4eb] dark:bg-[#112920] text-[#0f5e43] dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </span>
                </div>

                <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed">
                  {layer.summaryHe}
                </p>

                <p
                  dir="ltr"
                  className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-relaxed text-left border-t border-[#ecefe8] dark:border-[#163026] pt-2.5"
                >
                  {layer.summaryEn}
                </p>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                  {layer.specs.map((spec) => (
                    <li
                      key={spec}
                      className="rounded-lg bg-[#f6f8f4] dark:bg-[#0f241d] border border-[#e3e9de] dark:border-[#1b362c] px-2.5 py-1.5 text-[11px] font-mono font-semibold text-slate-800 dark:text-emerald-100 flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
                      <span className="truncate">{spec}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>

      {/* Crawlability, Performance & Security Spec Table */}
      <section
        aria-labelledby="tech-spec-matrix-heading"
        className="rounded-3xl bg-white dark:bg-[#0b1d17] border border-[#dfe5da] dark:border-[#1a352b] p-5 sm:p-7 space-y-4 shadow-xs"
      >
        <h2
          id="tech-spec-matrix-heading"
          className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white"
        >
          תקני איכות, SEO ופרטיות במערכת
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {[
            {
              title: 'Zero-Cloaking Public HTML',
              detail:
                'כל נתיבי /explore מגישים את אותו התוכן העשיר למבקרים אנושיים ולזחלני Google, Bing, DuckDuckGo ומנועי AI.',
            },
            {
              title: 'Structured Schema.org JSON-LD',
              detail:
                'הזרקת סכמות WebSite, WebApplication, BreadcrumbList ו-FAQPage תקניות לצד תגי OpenGraph ו-Twitter Card.',
            },
            {
              title: 'Zero External API Calls on Render',
              detail:
                'דפי מדריך הפורטל נטענים מיידית מנתוני הדגמה סטטיים מקומיים לציוני Core Web Vitals ו-LCP גבוהים.',
            },
            {
              title: 'Hebrew Speech Accessibility',
              detail:
                'שילוב תמלול Whisper Large v3 Turbo בעברית עם מנוע Web Speech איטי ונעים לקריאת תפילות ותהילים.',
            },
            {
              title: 'נגיש בקליק & Semantic Landmarks',
              detail:
                'כותרות היררכיות (H1 יחיד לכל מסך, H2 למקטעים), טקסט חלופי (alt) תיאורי, טעינה עצלה (loading=lazy) וניווט מקלדת.',
            },
            {
              title: 'GDPR, DMCA & HTTPS/HSTS',
              detail:
                'מחיקת חשבון בשליטת המשתמש, ערוץ זכויות יוצרים DMCA, קישורי מדיניות במסך ההתחברות והצפנת תעבורה מלאה.',
            },
          ].map((spec) => (
            <div
              key={spec.title}
              className="rounded-2xl bg-[#f7f9f5] dark:bg-[#0f241d] border border-[#e3e9de] dark:border-[#1b362c] p-4 space-y-1.5"
            >
              <h3 className="font-mono text-xs font-extrabold text-[#0f5e43] dark:text-emerald-300">
                {spec.title}
              </h3>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{spec.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
