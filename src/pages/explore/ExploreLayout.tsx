import React, { useEffect } from 'react';
import {
  ArrowLeft,
  Compass,
  Cpu,
  Layers,
  LogIn,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { ExploreRoutePath } from '../../data/exploreData';
import { EXPLORE_FAQS } from '../../data/exploreData';

interface ExploreLayoutProps {
  activePath: ExploreRoutePath;
  pageTitle: string;
  pageDescription: string;
  canonicalUrl: string;
  breadcrumbNameHe: string;
  onNavigate: (path: ExploreRoutePath) => void;
  onOpenLogin: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  path: ExploreRoutePath;
  labelHe: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { path: '/explore', labelHe: 'סקירת הפורטל', labelEn: 'Hub', icon: Compass },
  { path: '/explore/features', labelHe: 'תצוגות חיות', labelEn: 'Features', icon: Layers },
  { path: '/explore/technology', labelHe: 'ארכיטקטורה וטכנולוגיה', labelEn: 'Tech Stack', icon: Cpu },
];

export const ExploreLayout: React.FC<ExploreLayoutProps> = ({
  activePath,
  pageTitle,
  pageDescription,
  canonicalUrl,
  breadcrumbNameHe,
  onNavigate,
  onOpenLogin,
  children,
}) => {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const prevTitle = document.title;
    document.title = pageTitle;

    const metaDesc = document.querySelector('meta[name="description"]');
    const prevDesc = metaDesc?.getAttribute('content') || '';
    if (metaDesc) metaDesc.setAttribute('content', pageDescription);

    const ogTitle = document.querySelector('meta[property="og:title"]');
    const prevOgTitle = ogTitle?.getAttribute('content') || '';
    if (ogTitle) ogTitle.setAttribute('content', pageTitle);

    const ogDesc = document.querySelector('meta[property="og:description"]');
    const prevOgDesc = ogDesc?.getAttribute('content') || '';
    if (ogDesc) ogDesc.setAttribute('content', pageDescription);

    const ogUrl = document.querySelector('meta[property="og:url"]');
    const prevOgUrl = ogUrl?.getAttribute('content') || '';
    if (ogUrl) ogUrl.setAttribute('content', canonicalUrl);

    let canonical = document.querySelector('link[rel="canonical"]');
    const prevCanonical = canonical?.getAttribute('href') || '';
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    const breadcrumbItems = [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'chatfxp.com',
        item: 'https://chatfxp.com/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'מדריך הפורטל (/explore)',
        item: 'https://chatfxp.com/explore',
      },
    ];
    if (activePath !== '/explore') {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 3,
        name: breadcrumbNameHe,
        item: canonicalUrl,
      });
    }

    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebApplication',
          name: 'chatfxp.com — פורטל הקהילות הישראלי',
          alternateName: 'chatfxp Israeli Community Portal',
          url: canonicalUrl,
          applicationCategory: 'SocialNetworkingApplication',
          operatingSystem: 'Web, iOS, Android',
          inLanguage: ['he-IL', 'en-US'],
          description: pageDescription,
          image: 'https://chatfxp.com/og-banner.jpg',
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'ILS',
          },
          featureList: [
            'Live Hebrew News RSS & Financial Markets',
            'Daily & Yearly 12-Sign Hebrew Horoscope',
            'Guided Siddur & Tehillim Reader with Frank Ruhl Libre & Hebrew TTS',
            'Hevruta Study Groups, Yeshiva Circles & Values-Oriented Shidduchim',
            '3-Tier Adaptive Experience Modes (Secular, Traditional, Observant)',
            '6-Language RTL/LTR i18n & Accessibility Suite',
          ],
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: breadcrumbItems,
        },
        {
          '@type': 'FAQPage',
          mainEntity: EXPLORE_FAQS.map((item) => ({
            '@type': 'Question',
            name: item.questionHe,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answerHe,
            },
          })),
        },
      ],
    };

    const scriptId = 'chatfxp-explore-jsonld';
    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify(jsonLd);

    return () => {
      document.title = prevTitle;
      if (metaDesc && prevDesc) metaDesc.setAttribute('content', prevDesc);
      if (ogTitle && prevOgTitle) ogTitle.setAttribute('content', prevOgTitle);
      if (ogDesc && prevOgDesc) ogDesc.setAttribute('content', prevOgDesc);
      if (ogUrl && prevOgUrl) ogUrl.setAttribute('content', prevOgUrl);
      if (canonical && prevCanonical) canonical.setAttribute('href', prevCanonical);
      const existing = document.getElementById(scriptId);
      if (existing) existing.remove();
    };
  }, [activePath, breadcrumbNameHe, canonicalUrl, pageDescription, pageTitle]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: ExploreRoutePath) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div
      dir="rtl"
      className="min-h-dvh w-full overflow-x-hidden bg-[#f7f9f5] dark:bg-[#071310] text-slate-900 dark:text-slate-100 flex flex-col"
    >
      {/* Top Public Showcase Header */}
      <header className="sticky top-0 z-30 border-b border-[#dfe5da] dark:border-[#183128] bg-white/95 dark:bg-[#091814]/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="/explore"
              onClick={(e) => handleLinkClick(e, '/explore')}
              className="inline-flex items-center gap-2.5 min-w-0 group"
              aria-label="chatfxp.com — מדריך הפורטל הציבורי"
            >
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0f5e43] to-[#0a3c2b] text-[#f3d189] flex items-center justify-center font-display font-extrabold text-sm shadow-sm shrink-0">
                FXP
              </span>
              <span className="min-w-0">
                <span className="block font-display font-extrabold text-sm sm:text-base tracking-tight text-slate-950 dark:text-white truncate">
                  chatfxp.com
                </span>
                <span className="block text-[10.5px] font-medium text-slate-500 dark:text-emerald-200/70 truncate">
                  פורטל הקהילות הישראלי · Public Showcase
                </span>
              </span>
            </a>
          </div>

          <nav
            aria-label="ניווט מדריך הפורטל הציבורי"
            className="hidden md:flex items-center gap-1 bg-[#f1f4ee] dark:bg-[#0e221c] p-1 rounded-xl border border-[#e0e6dc] dark:border-[#1b362c]"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePath === item.path;
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`h-9 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-[#0f5e43] text-white shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-[#143027]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.labelHe}</span>
                </a>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onOpenLogin}
            className="h-10 px-4 rounded-xl bg-[#0f5e43] hover:bg-[#0a4632] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0 transition-colors"
          >
            <LogIn className="w-4 h-4 shrink-0" />
            <span>התחברות / הצטרפות</span>
          </button>
        </div>

        {/* Mobile Secondary Route Strip (wrapping cleanly, zero horizontal scroll) */}
        <nav
          aria-label="ניווט מדריך הפורטל למובייל"
          className="md:hidden border-t border-[#e8ece4] dark:border-[#142a22] px-4 py-2 flex flex-wrap items-center gap-1.5 bg-[#fafcf8] dark:bg-[#081511]"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePath === item.path;
            return (
              <a
                key={`mobile-${item.path}`}
                href={item.path}
                onClick={(e) => handleLinkClick(e, item.path)}
                aria-current={isActive ? 'page' : undefined}
                className={`h-8 px-3 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1.5 transition-colors ${
                  isActive
                    ? 'bg-[#0f5e43] text-white'
                    : 'bg-white dark:bg-[#0f241d] text-slate-700 dark:text-slate-300 border border-[#dfe5da] dark:border-[#1c362c]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.labelHe}</span>
              </a>
            );
          })}
        </nav>
      </header>

      {/* Breadcrumb Bar */}
      <div className="border-b border-[#e8ece4] dark:border-[#132921] bg-white/70 dark:bg-[#0a1c17]/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-slate-600 dark:text-slate-400">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenLogin();
                }}
                className="hover:text-[#0f5e43] dark:hover:text-emerald-300 font-semibold"
              >
                chatfxp.com
              </a>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <a
                href="/explore"
                onClick={(e) => handleLinkClick(e, '/explore')}
                className={
                  activePath === '/explore'
                    ? 'font-bold text-[#0f5e43] dark:text-emerald-300'
                    : 'hover:text-[#0f5e43] dark:hover:text-emerald-300'
                }
              >
                מדריך הפורטל (/explore)
              </a>
            </li>
            {activePath !== '/explore' && (
              <>
                <li aria-hidden="true">/</li>
                <li className="font-bold text-[#0f5e43] dark:text-emerald-300">
                  {breadcrumbNameHe}
                </li>
              </>
            )}
          </ol>

          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>גישה ציבורית פתוחה · Open Public Directory</span>
          </span>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-10">
        {children}
      </main>

      {/* Clean HTML Internal Link Map & Conversion Footer */}
      <footer className="mt-10 border-t border-[#dfe5da] dark:border-[#183128] bg-white dark:bg-[#091814]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div className="rounded-2xl bg-gradient-to-l from-[#0f5e43] via-[#0c4d37] to-[#083526] text-white p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg sm:text-xl font-extrabold">
                מוכנים להצטרף לקהילת chatfxp.com?
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/90 max-w-xl">
                התחברו עם Google, קוד OTP באימייל או סריקת QR והיכנסו מיד לפורומים, לצ׳אט החי, לסידור המונחה ולמתחמי התוכן.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenLogin}
              className="h-11 px-5 rounded-xl bg-[#f0cb78] hover:bg-[#e5bc61] text-[#072117] text-sm font-extrabold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <span>התחברות / הצטרפות</span>
              <ArrowLeft className="w-4 h-4 shrink-0" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
            <div className="space-y-2">
              <div className="font-display font-extrabold text-sm text-slate-950 dark:text-white">
                מפת מדריך הפורטל (HTML)
              </div>
              <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                <li>
                  <a
                    href="/explore"
                    onClick={(e) => handleLinkClick(e, '/explore')}
                    className="hover:text-[#0f5e43] dark:hover:text-emerald-300 underline-offset-2 hover:underline"
                  >
                    /explore — סקירת הפורטל ומתחמי הקהילה
                  </a>
                </li>
                <li>
                  <a
                    href="/explore/features"
                    onClick={(e) => handleLinkClick(e, '/explore/features')}
                    className="hover:text-[#0f5e43] dark:hover:text-emerald-300 underline-offset-2 hover:underline"
                  >
                    /explore/features — תצוגות מקדימות אינטראקטיביות
                  </a>
                </li>
                <li>
                  <a
                    href="/explore/technology"
                    onClick={(e) => handleLinkClick(e, '/explore/technology')}
                    className="hover:text-[#0f5e43] dark:hover:text-emerald-300 underline-offset-2 hover:underline"
                  >
                    /explore/technology — ארכיטקטורה וטכנולוגיה
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <div className="font-display font-extrabold text-sm text-slate-950 dark:text-white">
                מתחמים מובילים
              </div>
              <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                <li>חדשות RSS, מזג אוויר Open-Meteo ושערי מט״ח</li>
                <li>הורוסקופ יומי ושנתי ל-12 המזלות + טארוט וגימטריה</li>
                <li>סידור, תהילים, עומר ומצפן בקריינות עברית מונחית</li>
                <li>חברותא, חוגי ישיבה ושידוכים ערכיים (שליש)</li>
              </ul>
            </div>

            <div className="space-y-2">
              <div className="font-display font-extrabold text-sm text-slate-950 dark:text-white inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
                <span>פרטיות, נגישות ואבטחה</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                תמיכה מלאה ב-6 שפות (RTL/LTR), תפריט נגישות ״נגיש בקליק״, עמידה בעקרונות GDPR, ערוץ DMCA והצפנת HTTPS/HSTS.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-[#e8ece4] dark:border-[#142a22] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span>© {new Date().getFullYear()} chatfxp.com — Israeli Hebrew Community Portal</span>
            <span>Public Indexable Directory · Identical HTML for Visitors &amp; Crawlers</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
