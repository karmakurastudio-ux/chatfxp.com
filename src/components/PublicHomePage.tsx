import React, { useEffect, useState } from 'react';
import {
  CLEAN_PUBLIC_PAGES,
  PUBLIC_NEWS_ITEMS,
  PUBLIC_NIGHTLIFE_EVENTS,
  PUBLIC_THREADS,
  PUBLIC_TRAVEL_GUIDES,
  PUBLIC_WEEKLY_SHABBAT,
  filterThreadsByInterests,
  findCleanPublicPage,
  findPublicThreadBySlug,
  type PublicInterestId,
  type PublicNewsItem,
  type PublicShabbatCityTime,
  type PublicThreadEntry,
} from '../data/publicGrowthCatalog.ts';
import {
  PUBLIC_HOME_META,
  PUBLIC_HOME_SECTIONS,
} from '../data/publicHomeData.ts';
import {
  loadSelectedInterests,
  recordGrowthEvent,
  savePendingAuthReturn,
  savePendingInviteCode,
  saveSelectedInterests,
} from '../utils/growthClient.ts';
import {
  InterestPickerBanner,
  ReturningLoopsBar,
  ShareAndInviteBar,
} from './GrowthWidgets.tsx';

export interface PublicHomePageShabbatData {
  parashaHe: string;
  dateLabelHe: string;
  summaryHe: string;
  cities: readonly PublicShabbatCityTime[];
}

export interface PublicHomePageProps {
  /** Clean pathname (/, /forum, /threads/:slug, /news, /nightlife, /travel, /shabbat) */
  activePath?: string;
  /** Legacy optional section id (?subsite=...) */
  selectedSectionId?: string | null;
  /** Legacy optional approved post id (?article=...) */
  selectedPostId?: string | null;
  /** Optional SSR-injected live news links */
  liveNewsItems?: readonly PublicNewsItem[];
  /** Optional SSR-injected live Shabbat times */
  liveShabbat?: PublicHomePageShabbatData;
  /** Whether visitor is currently signed in */
  isSignedIn?: boolean;
  /** Client handler when clicking Sign up / Log in (falls back to real <a href> during SSR / no-JS) */
  onOpenAuth?: (mode: 'signin' | 'signup') => void;
  /** Client navigation handler for internal clean links */
  onNavigatePublicUrl?: (href: string) => void;
}

function InlineChatFxpMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" fill="#0f5e43" />
      <path
        d="M9 14.5C9 11.4624 11.4624 9 14.5 9H21.5C24.5376 9 27 11.4624 27 14.5V19.5C27 22.5376 24.5376 25 21.5 25H16.2L11.5 28.2C10.9 28.6 10.1 28.17 10.1 27.45V24.6C9.4 23.3 9 21.5 9 19.5V14.5Z"
        fill="white"
        fillOpacity="0.96"
      />
      <path
        d="M14.2 14.5H21.8M14.2 18.8H19.4"
        stroke="#0f5e43"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

const NAV_LINKS = [
  { href: '/forum', labelHe: 'פורומים' },
  { href: '/news', labelHe: 'חדשות' },
  { href: '/nightlife', labelHe: 'חיי לילה' },
  { href: '/travel', labelHe: 'טיולים' },
  { href: '/shabbat', labelHe: 'זמני שבת' },
] as const;

export const PublicHomePage: React.FC<PublicHomePageProps> = ({
  activePath = '/',
  selectedSectionId = null,
  liveNewsItems,
  liveShabbat,
  isSignedIn = false,
  onOpenAuth,
  onNavigatePublicUrl,
}) => {
  // Always initialize empty on SSR + first client render to avoid hydration mismatch
  const [selectedInterests, setSelectedInterests] = useState<PublicInterestId[]>([]);
  const [pollSelection, setPollSelection] = useState<number | null>(null);
  const [hydratedSnapshot, setHydratedSnapshot] = useState<{
    newsItems?: PublicNewsItem[];
    shabbat?: PublicHomePageShabbatData;
  } | null>(null);

  useEffect(() => {
    try {
      const el = document.getElementById('cfxp-ssr-snapshot');
      if (el?.textContent) {
        const parsed = JSON.parse(el.textContent) as {
          newsItems?: PublicNewsItem[];
          shabbat?: PublicHomePageShabbatData;
        };
        setHydratedSnapshot(parsed);
      }
    } catch {
      // keep safe catalog fallback
    }
  }, []);

  const newsToShow = liveNewsItems ?? hydratedSnapshot?.newsItems ?? PUBLIC_NEWS_ITEMS;
  const shabbatToShow = liveShabbat ?? hydratedSnapshot?.shabbat ?? PUBLIC_WEEKLY_SHABBAT;

  const normalizedPath = (activePath || '/').split('?')[0].replace(/\/+$/, '') || '/';
  const threadSlug = normalizedPath.startsWith('/threads/')
    ? normalizedPath.slice('/threads/'.length)
    : null;
  const activeThread: PublicThreadEntry | undefined = findPublicThreadBySlug(threadSlug);
  const cleanPage = findCleanPublicPage(normalizedPath) || CLEAN_PUBLIC_PAGES[0];

  useEffect(() => {
    setSelectedInterests(loadSelectedInterests());
    recordGrowthEvent('visit', { landingPath: normalizedPath });

    const params = new URLSearchParams(window.location.search);
    const inv = params.get('inv');
    if (inv && /^inv_[a-zA-Z0-9]{4,24}$/.test(inv)) {
      savePendingInviteCode(inv);
      recordGrowthEvent('invite_opened', { landingPath: normalizedPath, inviteCode: inv });
      void fetch(`/api/invites/${encodeURIComponent(inv)}`).catch(() => undefined);
    }
  }, [normalizedPath]);

  const handleApplyInterests = (next: PublicInterestId[]) => {
    const saved = saveSelectedInterests(next);
    setSelectedInterests(saved);
  };

  const triggerActionWithAuth = (
    e: React.MouseEvent<HTMLElement>,
    mode: 'signin' | 'signup',
    action?: 'reply' | 'follow' | 'message' | 'vote',
  ) => {
    savePendingAuthReturn({ returnPath: normalizedPath, pendingAction: action });
    if (!onOpenAuth) return;
    e.preventDefault();
    onOpenAuth(mode);
  };

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!onNavigatePublicUrl) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigatePublicUrl(href);
  };

  const rankedThreads = filterThreadsByInterests(selectedInterests, PUBLIC_THREADS);
  const forumThreads =
    selectedSectionId && selectedSectionId !== 'forum'
      ? rankedThreads.filter((t) => t.sectionId === selectedSectionId)
      : rankedThreads;

  const h1Text = activeThread ? activeThread.titleHe : cleanPage.h1He;
  const introText = activeThread ? activeThread.excerptHe : cleanPage.descriptionHe;
  const heroImageWebp = activeThread ? activeThread.uiImageWebp : cleanPage.uiImageWebp;
  const heroImageAlt = activeThread ? activeThread.imageAltHe : cleanPage.titleHe;

  const inviteLabelForThread =
    activeThread?.kind === 'trip' ? 'הזמן חבר/ה לטיול הזה' : 'הזמן חבר/ה לדיון הזה';

  return (
    <div
      dir="rtl"
      lang="he"
      className="min-h-dvh bg-gradient-to-b from-[#eaf3ed] via-[#f4f7f4] to-[#eef3ef] text-slate-900 flex flex-col"
    >
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#dce6df] shadow-[0_1px_8px_rgba(7,19,16,0.05)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="inline-flex items-center gap-2.5 text-slate-950 hover:opacity-90 transition-opacity"
          >
            <InlineChatFxpMark className="w-8 h-8 shrink-0" />
            <span className="font-display text-lg font-extrabold tracking-tight">chatfxp</span>
          </a>

          <nav aria-label="ניווט ראשי" className="hidden md:flex items-center gap-4 text-xs font-bold text-slate-700">
            {NAV_LINKS.map((item) => {
              const isCurrent = normalizedPath === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleLinkClick(e, item.href)}
                  className={`transition-colors ${
                    isCurrent ? 'text-[#0f5e43] underline underline-offset-4' : 'hover:text-[#0f5e43]'
                  }`}
                >
                  {item.labelHe}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/?auth=signin"
              onClick={(e) => triggerActionWithAuth(e, 'signin')}
              className="h-9 px-3.5 rounded-full border border-[#cddad2] bg-white hover:bg-[#f2f7f4] text-slate-800 text-xs font-bold inline-flex items-center justify-center transition-colors whitespace-nowrap"
            >
              התחברות
            </a>
            <a
              href="/?auth=signup"
              onClick={(e) => triggerActionWithAuth(e, 'signup')}
              className="h-9 px-4 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-bold inline-flex items-center justify-center shadow-xs transition-colors whitespace-nowrap"
            >
              הרשמה
            </a>
          </div>
        </div>
        {/* Compact mobile link strip */}
        <nav aria-label="ניווט מהיר לנייד" className="md:hidden flex items-center gap-3 overflow-x-auto px-4 py-1.5 border-t border-[#ebf2ed] text-[11px] font-bold text-slate-700">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleLinkClick(e, item.href)}
              className={`whitespace-nowrap ${normalizedPath === item.href ? 'text-[#0f5e43]' : ''}`}
            >
              {item.labelHe}
            </a>
          ))}
        </nav>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-8">
        {/* Hero Banner (Strictly ONE <h1> per page) */}
        <section className="rounded-3xl bg-gradient-to-bl from-[#082e21] via-[#0d4834] to-[#0f5e43] text-white p-6 sm:p-8 shadow-xl border border-emerald-200/20 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3.5">
              {(normalizedPath !== '/' || activeThread) && (
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-100/90">
                  <a href="/" onClick={(e) => handleLinkClick(e, '/')} className="hover:underline">
                    ראשי
                  </a>
                  <span aria-hidden="true">/</span>
                  {activeThread ? (
                    <a href="/forum" onClick={(e) => handleLinkClick(e, '/forum')} className="hover:underline">
                      {activeThread.sectionTitleHe}
                    </a>
                  ) : (
                    <span>{cleanPage.titleHe.split('|')[0].trim()}</span>
                  )}
                </div>
              )}

              <h1 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight tracking-tight text-white">
                {h1Text}
              </h1>

              <p className="text-sm sm:text-base text-emerald-50/92 leading-relaxed max-w-2xl">
                {introText}
              </p>

              {normalizedPath === '/' && (
                <p className="text-xs sm:text-[13.5px] text-emerald-100/85 leading-relaxed max-w-2xl">
                  פורטל קהילות חברתי בעברית מונע AI — ברוח הנוסטלגיה של תרבות האינטרנט הישראלית
                  (<span className="font-semibold text-white">fxp.co.il</span>,{' '}
                  <span className="font-semibold text-white">stage.co.il</span>,{' '}
                  <span className="font-semibold text-white">askp.co.il</span>,{' '}
                  <span className="font-semibold text-white">stips.co.il</span> ו-
                  <span className="font-semibold text-white">fresh.co.il</span>): פורומים, שאלות ותשובות,
                  במה יוצרת, קהילות מקומיות וצ׳אט חי בזמן אמת.
                </p>
              )}

              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                <a
                  href="/?auth=signup"
                  onClick={(e) => triggerActionWithAuth(e, 'signup', 'reply')}
                  className="h-10 px-5 rounded-full bg-white hover:bg-emerald-50 text-[#082e21] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center shadow-sm transition-colors"
                >
                  {activeThread ? 'הצטרפו כדי להגיב' : 'הרשמה בחינם'}
                </a>
                <a
                  href="/?auth=signin"
                  onClick={(e) => triggerActionWithAuth(e, 'signin')}
                  className="h-10 px-5 rounded-full bg-white/12 hover:bg-white/20 border border-white/30 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center transition-colors"
                >
                  התחברות
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-white/20 shadow-lg aspect-[16/10] bg-[#062117]">
                <img
                  src={heroImageWebp}
                  alt={heroImageAlt}
                  width={1200}
                  height={750}
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* First-Visit 3-Interest Picker (Home & Forum) */}
        {(normalizedPath === '/' || normalizedPath === '/forum') && (
          <InterestPickerBanner
            selectedInterests={selectedInterests}
            onApplyInterests={handleApplyInterests}
          />
        )}

        {/* SINGLE THREAD PAGE (/threads/:slug) */}
        {activeThread && (
          <article className="rounded-2xl bg-white border border-[#dce6df] p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 border-b border-[#ebf1ed] pb-3">
              <span className="font-bold text-[#0f5e43]">{activeThread.sectionTitleHe}</span>
              <span>
                {activeThread.publishedLabelHe}
                {activeThread.cityHe ? ` · ${activeThread.cityHe}` : ''}
              </span>
            </div>

            <div className="space-y-4 text-sm sm:text-base leading-relaxed text-slate-800">
              {activeThread.bodyParagraphsHe.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>

            {activeThread.poll && (
              <div className="rounded-2xl bg-[#f5f9f6] border border-[#d6e4db] p-5 space-y-3">
                <h2 className="font-display text-base font-extrabold text-slate-950">
                  סקר פתוח: {activeThread.poll.questionHe}
                </h2>
                <div className="space-y-2">
                  {activeThread.poll.options.map((opt, idx) => (
                    <button
                      key={opt.labelHe}
                      type="button"
                      onClick={(e) => {
                        setPollSelection(idx);
                        if (!isSignedIn) triggerActionWithAuth(e, 'signup', 'vote');
                      }}
                      className={`w-full text-right rounded-xl px-4 py-2.5 border text-xs sm:text-sm font-bold flex items-center justify-between gap-2 transition-colors ${
                        pollSelection === idx
                          ? 'bg-[#0f5e43] text-white border-[#0f5e43]'
                          : 'bg-white text-slate-800 border-[#d5e3da] hover:border-[#0f5e43]/60'
                      }`}
                    >
                      <span>{opt.labelHe}</span>
                      <span className="text-[11px] opacity-80">{opt.votesHintHe}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <ShareAndInviteBar
              titleHe={activeThread.titleHe}
              targetPath={`/threads/${activeThread.slug}`}
              inviteLabelHe={inviteLabelForThread}
            />

            {/* Open-first action strip (prompts sign-up only when interacting) */}
            <div className="pt-4 border-t border-[#ebf1ed] flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={(e) => triggerActionWithAuth(e, 'signup', 'reply')}
                className="h-9 px-4 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-bold"
              >
                כתיבת תגובה
              </button>
              <button
                type="button"
                onClick={(e) => triggerActionWithAuth(e, 'signup', 'follow')}
                className="h-9 px-4 rounded-full border border-[#cddad2] bg-white hover:bg-[#f2f7f4] text-slate-800 text-xs font-bold"
              >
                עקוב אחרי הדיון
              </button>
              <button
                type="button"
                onClick={(e) => triggerActionWithAuth(e, 'signup', 'message')}
                className="h-9 px-4 rounded-full border border-[#cddad2] bg-white hover:bg-[#f2f7f4] text-slate-800 text-xs font-bold"
              >
                שלח הודעה פרטית
              </button>
            </div>

            {/* Approved Public Replies */}
            {activeThread.replies.length > 0 && (
              <section className="pt-4 space-y-3">
                <h2 className="font-display text-base font-extrabold text-slate-950">
                  תגובות ציבוריות מאושרות
                </h2>
                <div className="space-y-2.5">
                  {activeThread.replies.map((reply) => (
                    <div
                      key={reply.id}
                      className="rounded-xl bg-[#f7faf8] border border-[#e0eae3] p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="font-bold text-[#0f5e43]">{reply.authorLabelHe}</span>
                        <span>{reply.timeLabelHe}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">{reply.bodyHe}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </article>
        )}

        {/* NEWS PAGE (/news) */}
        {normalizedPath === '/news' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950">
                קישורים ומקורות חדשות מובילים
              </h2>
              <ShareAndInviteBar
                compact
                titleHe="חדשות, כלכלה וטכנולוגיה בעברית — chatfxp"
                targetPath="/news"
                inviteLabelHe="הזמן חבר/ה"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {newsToShow.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl bg-white border border-[#dce6df] p-5 shadow-xs space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="font-bold text-[#0f5e43]">{item.topicLabelHe}</span>
                    <span>{item.sourceHe}</span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-950">{item.titleHe}</h3>
                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">{item.summaryHe}</p>
                  <a
                    href={item.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block pt-1 text-xs font-bold text-[#0f5e43] hover:underline"
                  >
                    למקור המלא ({item.sourceHe}) ←
                  </a>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* NIGHTLIFE PAGE (/nightlife) */}
        {normalizedPath === '/nightlife' && (
          <section className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950">
              אירועים ומוקדי בילוי מומלצים
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PUBLIC_NIGHTLIFE_EVENTS.map((ev) => (
                <article
                  key={ev.id}
                  className="rounded-2xl bg-white border border-[#dce6df] overflow-hidden shadow-xs flex flex-col"
                >
                  <img
                    src={ev.uiImageWebp}
                    alt={`${ev.cityHe} — ${ev.titleHe}`}
                    width={640}
                    height={360}
                    loading="lazy"
                    className="w-full h-44 object-cover"
                  />
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-bold text-[#0f5e43]">{ev.cityHe}</span>
                        <span>{ev.dateLabelHe}</span>
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-950">{ev.titleHe}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{ev.summaryHe}</p>
                    </div>
                    <div className="space-y-2 pt-2 border-t border-[#ebf2ed]">
                      <a
                        href={`/threads/${ev.threadSlug}`}
                        onClick={(e) => handleLinkClick(e, `/threads/${ev.threadSlug}`)}
                        className="text-xs font-bold text-[#0f5e43] hover:underline block"
                      >
                        לדיון המלא ←
                      </a>
                      <ShareAndInviteBar
                        compact
                        titleHe={`${ev.cityHe}: ${ev.titleHe}`}
                        targetPath={`/threads/${ev.threadSlug}`}
                        inviteLabelHe="הזמן חבר/ה"
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* TRAVEL GUIDES PAGE (/travel) */}
        {normalizedPath === '/travel' && (
          <section className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950">
              מדריכי טיולים ודיוני שותפים פתוחים
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PUBLIC_TRAVEL_GUIDES.map((guide) => (
                <article
                  key={guide.id}
                  className="rounded-2xl bg-white border border-[#dce6df] overflow-hidden shadow-xs flex flex-col"
                >
                  <img
                    src={guide.uiImageWebp}
                    alt={`${guide.destinationHe} — ${guide.titleHe}`}
                    width={640}
                    height={360}
                    loading="lazy"
                    className="w-full h-44 object-cover"
                  />
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-bold text-[#0f5e43]">{guide.destinationHe}</span>
                        <span>{guide.seasonHe}</span>
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-950">{guide.titleHe}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{guide.summaryHe}</p>
                      <ul className="text-[11px] text-slate-700 list-disc pr-4 space-y-0.5 pt-1">
                        {guide.highlightsHe.map((h) => (
                          <li key={h}>{h}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-2 pt-2 border-t border-[#ebf2ed]">
                      <a
                        href={`/threads/${guide.threadSlug}`}
                        onClick={(e) => handleLinkClick(e, `/threads/${guide.threadSlug}`)}
                        className="text-xs font-bold text-[#0f5e43] hover:underline block"
                      >
                        למסלול ולשותפים ←
                      </a>
                      <ShareAndInviteBar
                        compact
                        titleHe={`${guide.destinationHe} — ${guide.titleHe}`}
                        targetPath={`/threads/${guide.threadSlug}`}
                        inviteLabelHe="הזמן חבר/ה לטיול הזה"
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* SHABBAT TIMES PAGE (/shabbat) */}
        {normalizedPath === '/shabbat' && (
          <section className="rounded-2xl bg-white border border-[#dce6df] p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950">
                  {shabbatToShow.parashaHe}
                </h2>
                <p className="text-xs font-bold text-[#0f5e43] mt-0.5">
                  {shabbatToShow.dateLabelHe}
                </p>
              </div>
              <ShareAndInviteBar
                compact
                titleHe={`${shabbatToShow.parashaHe} וזמני הדלקת נרות — chatfxp`}
                targetPath="/shabbat"
                inviteLabelHe="שתף למשפחה"
              />
            </div>

            <p className="text-sm leading-relaxed text-slate-700">{shabbatToShow.summaryHe}</p>

            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#dce6df] text-xs text-slate-600">
                    <th className="py-2.5 px-3 font-extrabold">עיר</th>
                    <th className="py-2.5 px-3 font-extrabold">הדלקת נרות</th>
                    <th className="py-2.5 px-3 font-extrabold">צאת שבת / הבדלה</th>
                  </tr>
                </thead>
                <tbody>
                  {shabbatToShow.cities.map((row) => (
                    <tr key={row.cityHe} className="border-b border-[#eef3ef]">
                      <td className="py-2.5 px-3 font-bold text-slate-900">{row.cityHe}</td>
                      <td className="py-2.5 px-3 tabular-nums text-[#0f5e43] font-bold">
                        {row.candleLighting}
                      </td>
                      <td className="py-2.5 px-3 tabular-nums text-slate-700 font-semibold">
                        {row.havdalah}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* PUBLIC SECTIONS DIRECTORY (Home) */}
        {normalizedPath === '/' && (
          <section aria-labelledby="public-sections-heading" className="space-y-4">
            <div>
              <h2
                id="public-sections-heading"
                className="font-display text-xl sm:text-2xl font-extrabold text-slate-950"
              >
                מתחמי הקהילה הציבוריים
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                קריאה חופשית לכולם — התחברות נדרשת רק כשמגיבים, עוקבים או שולחים הודעה.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {CLEAN_PUBLIC_PAGES.filter((p) => p.path !== '/').map((page) => (
                <a
                  key={page.path}
                  href={page.path}
                  onClick={(e) => handleLinkClick(e, page.path)}
                  className="group rounded-2xl p-4 bg-white border border-[#dce6df] hover:border-[#0f5e43]/60 transition-all flex flex-col justify-between gap-2 shadow-xs hover:shadow-md"
                >
                  <div className="space-y-1.5">
                    <h3 className="text-sm sm:text-[15px] font-extrabold text-slate-950 group-hover:text-[#0f5e43] transition-colors">
                      {page.titleHe.split('|')[0].trim()}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600">{page.descriptionHe}</p>
                  </div>
                  <span className="text-xs font-bold text-[#0f5e43] pt-1">לעמוד הפתוח ←</span>
                </a>
              ))}
              {PUBLIC_HOME_SECTIONS.filter((s) => s.id === 'marketplace' || s.id === 'tips').map((sec) => (
                <a
                  key={sec.id}
                  href="/forum"
                  onClick={(e) => handleLinkClick(e, '/forum')}
                  className="group rounded-2xl p-4 bg-white border border-[#dce6df] hover:border-[#0f5e43]/60 transition-all flex flex-col justify-between gap-2 shadow-xs hover:shadow-md"
                >
                  <div className="space-y-1.5">
                    <h3 className="text-sm sm:text-[15px] font-extrabold text-slate-950 group-hover:text-[#0f5e43] transition-colors">
                      {sec.titleHe}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600">{sec.descriptionHe}</p>
                  </div>
                  <span className="text-xs font-bold text-[#0f5e43] pt-1">לדיונים הפתוחים ←</span>
                </a>
              ))}
            </div>

            {/* Classic Israeli Community Heritage & AI-Powered Portal Snapshot (Visible to Humans & Crawlers) */}
            <div className="rounded-2xl bg-gradient-to-l from-[#0a3627] via-[#0e4a35] to-[#0c3f2d] text-white p-5 sm:p-6 border border-emerald-300/20 shadow-md space-y-4">
              <div className="space-y-1">
                <h3 className="font-display text-lg sm:text-xl font-extrabold text-white">
                  תרבות הקהילות הישראלית הקלאסית — בדור חדש מונע AI
                </h3>
                <p className="text-xs sm:text-sm text-emerald-100/88 leading-relaxed max-w-3xl">
                  chatfxp.com מאחד במקום אחד את הרוח החמה והנוסטלגית של הקהילות הישראליות שגדלנו עליהן,
                  בשילוב כלי גילוי וסיכום מונעי בינה מלאכותית בעברית, צ׳אט חי ושיחות וידאו בחדרים.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 space-y-1">
                  <div className="font-extrabold text-emerald-200">פורומים וגיימינג · רוח FXP ו-Fresh</div>
                  <p className="text-emerald-50/85 leading-relaxed">
                    דיוני חומרה, מחשבים, טכנולוגיה, רכב, גיימינג וסקרים פתוחים עם קהילה פעילה בעברית.
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 space-y-1">
                  <div className="font-extrabold text-emerald-200">במה יוצרת · רוח Stage</div>
                  <p className="text-emerald-50/85 leading-relaxed">
                    מתחם שירה, סיפורים קצרים, הגיגים וכתיבה מקורית בעברית עם פידבק אמיתי מיוצרים.
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 space-y-1">
                  <div className="font-extrabold text-emerald-200">שאלות וייעוץ · רוח AskP ו-Stips</div>
                  <p className="text-emerald-50/85 leading-relaxed">
                    שאלות יומיומיות, טיפים, לימודים, עבודה וצבא עם מענה מהיר ואפשרות לכתיבה דיסקרטית.
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 space-y-1">
                  <div className="font-extrabold text-emerald-200">צ׳אט חי, מוזיקה וגילוי מונע AI</div>
                  <p className="text-emerald-50/85 leading-relaxed">
                    חדרי שיחה בזמן אמת, מדריכי טיולים, חיי לילה, רדיו חי ותקצירי חדשות חכמים בעברית.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* RANKED PUBLIC THREADS LIST (Home, Forum, and related below Thread) */}
        {(normalizedPath === '/' || normalizedPath === '/forum' || Boolean(activeThread)) && (
          <section aria-labelledby="public-posts-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2
                  id="public-posts-heading"
                  className="font-display text-xl sm:text-2xl font-extrabold text-slate-950"
                >
                  {activeThread
                    ? 'עוד דיונים ומדריכים פתוחים'
                    : selectedInterests.length > 0
                      ? 'מומלצים לפי תחומי העניין שבחרתם'
                      : 'דיונים, סקרים ומדריכי טיולים מאושרים'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  שתפו ב-WhatsApp או הזמינו חבר ישירות לדיון או למסלול הטיול.
                </p>
              </div>
              {activeThread && (
                <a
                  href="/forum"
                  onClick={(e) => handleLinkClick(e, '/forum')}
                  className="text-xs font-bold text-[#0f5e43] hover:underline"
                >
                  לכל הדיונים ←
                </a>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {forumThreads
                .filter((t) => t.slug !== activeThread?.slug)
                .slice(0, activeThread ? 4 : 8)
                .map((thread) => (
                  <article
                    key={thread.slug}
                    className="rounded-2xl bg-white border border-[#dce6df] p-5 shadow-xs hover:border-[#0f5e43]/60 transition-colors flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="font-bold text-[#0f5e43]">{thread.sectionTitleHe}</span>
                        <span>{thread.publishedLabelHe}</span>
                      </div>

                      <h3 className="text-base font-extrabold text-slate-950 leading-snug">
                        <a
                          href={`/threads/${thread.slug}`}
                          onClick={(e) => handleLinkClick(e, `/threads/${thread.slug}`)}
                          className="hover:text-[#0f5e43] transition-colors"
                        >
                          {thread.titleHe}
                        </a>
                      </h3>

                      <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600">
                        {thread.excerptHe}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-[#eef3ef] space-y-2">
                      <a
                        href={`/threads/${thread.slug}`}
                        onClick={(e) => handleLinkClick(e, `/threads/${thread.slug}`)}
                        className="text-xs font-bold text-[#0f5e43] hover:underline inline-block"
                      >
                        {thread.kind === 'poll' ? 'קראו והצביעו בסקר ←' : 'קראו את הדיון המלא ←'}
                      </a>
                      <ShareAndInviteBar
                        compact
                        titleHe={thread.titleHe}
                        targetPath={`/threads/${thread.slug}`}
                        inviteLabelHe={thread.kind === 'trip' ? 'הזמן חבר/ה לטיול' : 'הזמן חבר/ה לדיון'}
                      />
                    </div>
                  </article>
                ))}
            </div>
          </section>
        )}

        {/* Public Hebrew FAQ Section (Matches FAQPage JSON-LD 1:1 with Zero Cloaking) */}
        {normalizedPath === '/' && (
          <section
            aria-labelledby="public-faq-heading"
            className="rounded-2xl bg-white border border-[#dce6df] p-5 sm:p-7 shadow-xs space-y-4"
          >
            <div>
              <h2
                id="public-faq-heading"
                className="font-display text-xl sm:text-2xl font-extrabold text-slate-950"
              >
                שאלות נפוצות על chatfxp.com
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                מידע פתוח למבקרים ולמנועי חיפוש על מבנה הפורטל, הקהילות והפרטיות באתר.
              </p>
            </div>
            <div className="divide-y divide-[#e8f0eb]">
              <details className="py-3 group" open>
                <summary className="cursor-pointer font-bold text-sm text-slate-900 group-open:text-[#0f5e43]">
                  מהו אתר chatfxp.com?
                </summary>
                <p className="pt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  chatfxp.com הוא פורטל חברתי ישראלי בעברית מונע בינה מלאכותית (AI), המאחד פורומים פעילים,
                  שאלות ותשובות, במה יוצרת לשירה וספרות, חדשות חיות, חיי לילה, טיולים וצ׳אט בזמן אמת.
                </p>
              </details>
              <details className="py-3 group">
                <summary className="cursor-pointer font-bold text-sm text-slate-900 group-open:text-[#0f5e43]">
                  איך chatfxp מתחבר לתרבות הקהילות הישראלית הקלאסית?
                </summary>
                <p className="pt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  הפורטל נבנה בהשראת הנוסטלגיה והאווירה הקהילתית של אתרים ישראליים מיתולוגיים כמו
                  fxp.co.il (פורומים וגיימינג), stage.co.il (במה יוצרת וכתיבה), askp.co.il ו-stips.co.il
                  (שאלות, ייעוץ ועזרה הדדית) ו-fresh.co.il (דיוני עומק וטכנולוגיה) — במעטפת מודרנית, חכמה ומהירה.
                </p>
              </details>
              <details className="py-3 group">
                <summary className="cursor-pointer font-bold text-sm text-slate-900 group-open:text-[#0f5e43]">
                  האם אפשר לקרוא תכנים ציבוריים בלי להירשם?
                </summary>
                <p className="pt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  כן. עמודי התצוגה הציבוריים של הפורומים, החדשות, חיי הלילה, מדריכי הטיולים וזמני השבת
                  פתוחים לקריאה לכולם. ההתחברות נדרשת רק להשתתפות בצ׳אט החי, כתיבת תגובות, שיחות וידאו וגישה למתחמים הפרטיים.
                </p>
              </details>
              <details className="py-3 group">
                <summary className="cursor-pointer font-bold text-sm text-slate-900 group-open:text-[#0f5e43]">
                  כיצד נשמרת הפרטיות בקהילה?
                </summary>
                <p className="pt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  המרחב הפעיל של המשתמשים, ההודעות הפרטיות, ההיכרויות והחדרים הפנימיים יושבים מאחורי כניסה
                  מאובטחת ואינם מאונדקסים על ידי מנועי חיפוש.
                </p>
              </details>
            </div>
          </section>
        )}

        {/* Opt-In Returning Loops (Reply Alerts + ONE Weekly Digest) */}
        <ReturningLoopsBar
          selectedInterests={selectedInterests}
          isSignedIn={isSignedIn}
          onRequireSignIn={() => {
            savePendingAuthReturn({ returnPath: normalizedPath, pendingAction: 'follow' });
            onOpenAuth?.('signup');
          }}
        />
      </main>

      {/* Clean Footer */}
      <footer className="bg-white border-t border-[#dce6df] py-6 px-4 sm:px-6 text-xs text-slate-600">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <p className="font-bold text-slate-800">
              © {new Date().getFullYear()} chatfxp.com — פורומים וצ׳אט חי בעברית
            </p>
            <p className="text-[11px] text-slate-500">
              {PUBLIC_HOME_META.title} · פורטל קהילות ישראלי עצמאי. תוכן פרטי, היכרויות ונוער לעולם אינם מפורסמים לציבור או למנועי חיפוש.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] font-semibold">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.href)}
                className="hover:text-[#0f5e43] hover:underline"
              >
                {item.labelHe}
              </a>
            ))}
            <a href="/sitemap.xml" className="hover:text-[#0f5e43] hover:underline">
              מפת אתר
            </a>
            <a href="/rss.xml" className="hover:text-[#0f5e43] hover:underline">
              RSS
            </a>
            {/* Harmless anti-scraper honeypot link (disallowed in robots.txt; invisible & unclickable to humans) */}
            <a
              href="/_portal-archive-index"
              rel="nofollow noindex"
              aria-hidden="true"
              tabIndex={-1}
              className="sr-only pointer-events-none select-none"
            >
              אינדקס ארכיון מערכת פנימי
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
