import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Clock,
  Cpu,
  ExternalLink,
  Globe,
  MessageSquarePlus,
  Newspaper,
  RefreshCw,
  Rocket,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  fetchMultiSourceLiveFeed,
  getCachedMultiSourceFeed,
  type LiveFeedSourceCategory,
  type LiveFetchedItem,
  type MultiSourceFeedSnapshot,
} from '../services/multiSourceFeedService';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { useDailyFeedNuggets } from '../hooks/useDailyFeedNuggets';
import { DailyNuggetCard } from './DailyNuggetCard';

interface MultiSourceLiveFeedProps {
  /** Optional real community posts to show inside the "קהילה" tab or blended sparingly */
  communityPostsCount?: number;
  userLocale?: string;
  userTimeZone?: string;
  activeCategory: LiveFeedSourceCategory;
  onChangeCategory: (cat: LiveFeedSourceCategory) => void;
  onStartDiscussion: (item: LiveFetchedItem) => void;
}

const SOURCE_FILTER_TABS: ReadonlyArray<{
  id: LiveFeedSourceCategory;
  labelHe: string;
  icon: typeof Globe;
}> = [
  { id: 'all', labelHe: 'הכל חי', icon: Sparkles },
  { id: 'israel_news', labelHe: 'חדשות ישראל', icon: Newspaper },
  { id: 'wiki_history', labelHe: 'ויקיפדיה והיסטוריה', icon: BookOpen },
  { id: 'space_science', labelHe: 'חלל ומדע', icon: Rocket },
  { id: 'tech_hn', labelHe: 'טק והייטק', icon: Cpu },
  { id: 'world_pulse', labelHe: 'מהעולם ושווקים', icon: TrendingUp },
  { id: 'community', labelHe: 'קהילה', icon: Users },
];

function LiveStoryCard({
  item,
  userLocale,
  userTimeZone,
  onStartDiscussion,
}: {
  item: LiveFetchedItem;
  userLocale?: string;
  userTimeZone?: string;
  onStartDiscussion: (item: LiveFetchedItem) => void;
}) {
  const [imgBroken, setImgBroken] = useState(false);

  return (
    <article className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] shadow-xs overflow-hidden transition-all hover:border-[var(--theme-accent)]/45">
      {/* Header Row: Source Badge + Metadata + Timestamp */}
      <div className="px-4 pt-3.5 pb-2 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold border whitespace-nowrap"
            style={{
              backgroundColor: `${item.accentHex}18`,
              borderColor: `${item.accentHex}44`,
              color: item.accentHex,
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: item.accentHex }}
            />
            <span>{item.sourceLabelHe}</span>
          </span>
          {item.metaBadge && (
            <span className="px-2 py-0.5 rounded-md bg-black/[0.04] dark:bg-white/[0.07] text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
              {item.metaBadge}
            </span>
          )}
        </div>

        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          <Clock className="w-3 h-3 opacity-75" />
          <span>{formatHebrewTimeAgo(item.publishedAt, { locale: userLocale, timeZone: userTimeZone })}</span>
        </span>
      </div>

      {/* Body + Optional Real Source Image */}
      <div className="px-4 pb-3 space-y-2.5">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          dir={item.isRtl ? 'rtl' : 'ltr'}
          className={`block group ${item.isRtl ? 'text-right' : 'text-left'}`}
        >
          <h3 className="font-display text-[15.5px] sm:text-[16.5px] font-extrabold text-slate-950 dark:text-white group-hover:text-[var(--theme-accent-text)] leading-snug break-words transition-colors">
            {item.title}
          </h3>
        </a>

        {item.summary && (
          <p
            dir={item.isRtl ? 'rtl' : 'ltr'}
            className={`text-xs sm:text-[13.5px] text-slate-700 dark:text-slate-300 leading-relaxed line-clamp-3 break-words ${
              item.isRtl ? 'text-right' : 'text-left'
            }`}
          >
            {item.summary}
          </p>
        )}

        {item.imageUrl && !imgBroken && (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl overflow-hidden bg-slate-900/80 border border-black/8 dark:border-white/10"
          >
            <img
              src={item.imageUrl}
              alt={item.title}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgBroken(true)}
              className="w-full max-h-[280px] object-cover hover:scale-[1.015] transition-transform duration-300"
            />
          </a>
        )}
      </div>

      {/* Footer Actions: Read Original + Discuss in Community */}
      <div className="px-4 py-2.5 border-t border-black/[0.06] dark:border-white/[0.08] bg-black/[0.015] dark:bg-white/[0.02] flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="h-8 px-3 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap hover:opacity-90 transition-opacity"
          >
            <span>קרא במקור</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
          <button
            type="button"
            onClick={() => onStartDiscussion(item)}
            className="h-8 px-3 rounded-xl bg-black/[0.045] dark:bg-white/[0.07] hover:bg-black/[0.09] dark:hover:bg-white/[0.13] text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
            <span>פתח דיון בקהילה</span>
          </button>
        </div>

        {item.domainLabel && (
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate max-w-[180px] hidden sm:inline">
            {item.domainLabel}
          </span>
        )}
      </div>
    </article>
  );
}

export function MultiSourceLiveFeed({
  communityPostsCount = 0,
  userLocale,
  userTimeZone,
  activeCategory,
  onChangeCategory,
  onStartDiscussion,
}: MultiSourceLiveFeedProps) {
  const [snapshot, setSnapshot] = useState<MultiSourceFeedSnapshot | null>(() =>
    getCachedMultiSourceFeed(),
  );
  const [loading, setLoading] = useState<boolean>(() => !getCachedMultiSourceFeed());
  const [refreshing, setRefreshing] = useState(false);
  const [visibleCount, setVisibleCount] = useState(14);
  const dailyNuggets = useDailyFeedNuggets();

  const loadFeed = useCallback(async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading((prev) => prev || !getCachedMultiSourceFeed());
    try {
      const next = await fetchMultiSourceLiveFeed(force);
      if (next.items.length > 0) {
        setSnapshot(next);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed(false);
    const interval = window.setInterval(() => {
      void loadFeed(false);
    }, 5 * 60_000);
    return () => window.clearInterval(interval);
  }, [loadFeed]);

  const filteredItems = useMemo(() => {
    const all = snapshot?.items ?? [];
    if (activeCategory === 'all') return all;
    if (activeCategory === 'community') return [];
    return all.filter((item) => item.category === activeCategory);
  }, [snapshot, activeCategory]);

  const categoryCounts = useMemo(() => {
    const all = snapshot?.items ?? [];
    const counts: Record<LiveFeedSourceCategory, number> = {
      all: all.length,
      israel_news: 0,
      wiki_history: 0,
      space_science: 0,
      tech_hn: 0,
      world_pulse: 0,
      community: communityPostsCount,
    };
    for (const item of all) {
      counts[item.category] += 1;
    }
    return counts;
  }, [snapshot, communityPostsCount]);

  return (
    <div className="space-y-3">
      {/* Multi-Source Filter Bar + Live Sources Counter & Refresh */}
      <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] shadow-xs p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <span>פיד חי מכל המקורות</span>
            </span>
            {snapshot && snapshot.loadedSources.length > 0 && (
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
                · {snapshot.loadedSources.join(' · ')}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => void loadFeed(true)}
            disabled={refreshing}
            className="h-7.5 px-2.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'מרענן...' : 'רענן מקורות'}</span>
          </button>
        </div>

        {/* Category Tabs */}
        <div
          role="tablist"
          aria-label="סינון לפי מקור מידע חי"
          className="flex items-center gap-1.5 flex-wrap"
        >
          {SOURCE_FILTER_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeCategory === tab.id;
            const count = categoryCounts[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  onChangeCategory(tab.id);
                  setVisibleCount(14);
                }}
                className={`h-8 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                  active
                    ? 'theme-accent-btn shadow-xs'
                    : 'bg-black/[0.04] dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 hover:bg-black/[0.08] dark:hover:bg-white/[0.12]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.labelHe}</span>
                {count > 0 && (
                  <span
                    className={`text-[10px] font-mono tabular-nums px-1.5 py-0.2 rounded-md ${
                      active
                        ? 'bg-white/20 text-current'
                        : 'bg-black/[0.06] dark:bg-white/[0.10] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Fetched Content Stream (Hidden only when user explicitly picked "קהילה") */}
      {activeCategory !== 'community' && (
        <>
          {loading && filteredItems.length === 0 ? (
            <div className="space-y-3" aria-label="טוען תכנים חיים ממקורות מרובים">
              {[0, 1, 2].map((skeleton) => (
                <div
                  key={skeleton}
                  className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 space-y-3 animate-pulse"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-5 w-32 rounded-lg bg-slate-200/80 dark:bg-slate-800/80" />
                    <div className="h-4 w-16 rounded-md bg-slate-200/70 dark:bg-slate-800/70" />
                  </div>
                  <div className="h-5 w-4/5 rounded-md bg-slate-200/90 dark:bg-slate-800/90" />
                  <div className="h-4 w-full rounded-md bg-slate-200/70 dark:bg-slate-800/70" />
                  <div className="h-4 w-2/3 rounded-md bg-slate-200/70 dark:bg-slate-800/70" />
                </div>
              ))}
            </div>
          ) : filteredItems.length > 0 ? (
            <div className="space-y-3">
              {filteredItems.slice(0, visibleCount).map((item, idx) => {
                const nugget = dailyNuggets.getNuggetAfterIndex(idx, {
                  firstAfterIndex: 2,
                  everyN: 5,
                });
                return (
                  <Fragment key={item.id}>
                    <LiveStoryCard
                      item={item}
                      userLocale={userLocale}
                      userTimeZone={userTimeZone}
                      onStartDiscussion={onStartDiscussion}
                    />
                    {nugget && (
                      <DailyNuggetCard
                        key={`nugget-${nugget.id}`}
                        item={nugget}
                        liked={Boolean(dailyNuggets.state.likedIds[nugget.id])}
                        saved={Boolean(dailyNuggets.state.savedIds[nugget.id])}
                        vote={dailyNuggets.state.votes[nugget.id]}
                        quizResult={dailyNuggets.state.quizResults[nugget.id]}
                        challengeAccepted={Boolean(
                          dailyNuggets.state.acceptedChallenges[nugget.id],
                        )}
                        canShowAnother={dailyNuggets.getPoolCount(nugget.category) > 1}
                        onToggleLike={dailyNuggets.toggleLike}
                        onToggleSave={dailyNuggets.toggleSave}
                        onVote={dailyNuggets.voteReaction}
                        onAnswerQuiz={dailyNuggets.answerQuiz}
                        onToggleChallenge={dailyNuggets.toggleChallengeAccepted}
                        onShowAnother={dailyNuggets.showAnotherInCategory}
                        onDismiss={dailyNuggets.dismissCategoryForToday}
                      />
                    )}
                  </Fragment>
                );
              })}

              {filteredItems.length > visibleCount && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((n) => n + 12)}
                  className="w-full py-3 rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] hover:border-[var(--theme-accent)] text-xs font-bold text-slate-800 dark:text-slate-100 transition-colors"
                >
                  טען עוד תכנים חיים ({filteredItems.length - visibleCount} נוספים)
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-6 text-center space-y-2.5">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                לא נמצאו כרגע כתבות בקטגוריה הזו
              </p>
              <button
                type="button"
                onClick={() => void loadFeed(true)}
                className="h-8 px-4 rounded-xl theme-accent-btn text-xs font-bold"
              >
                נסה לטעון שוב
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
