import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Check,
  Cpu,
  ExternalLink,
  Globe,
  Headphones,
  Heart,
  MessageCircle,
  MessageSquarePlus,
  Newspaper,
  Play,
  RefreshCw,
  Rocket,
  Share2,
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
import {
  CURATED_COMEDY_PODCAST_CARDS,
  STARTER_COMMUNITY_POSTS,
  type CuratedComedyPodcastCard,
  type StarterCommunityPost,
} from '../data/trendingSeed';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { cleanDisplayText } from '../utils/cleanDisplayText';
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
  reaction,
  saved,
  onToggleReaction,
  onToggleSave,
  onStartDiscussion,
}: {
  item: LiveFetchedItem;
  userLocale?: string;
  userTimeZone?: string;
  reaction?: 'up' | 'wow';
  saved: boolean;
  onToggleReaction: (id: string, kind: 'up' | 'wow') => void;
  onToggleSave: (id: string) => void;
  onStartDiscussion: (item: LiveFetchedItem) => void;
}) {
  const [imgBroken, setImgBroken] = useState(false);
  const [copied, setCopied] = useState(false);

  const displayTitle = cleanDisplayText(item.title);
  const displaySummary = cleanDisplayText(item.summary);
  const displaySource = cleanDisplayText(item.sourceLabelHe);
  const displayMetaBadge = item.metaBadge ? cleanDisplayText(item.metaBadge) : '';

  const handleShare = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${displayTitle}\n${item.url}`);
      }
    } catch {
      // ignore clipboard errors
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <article className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-slate-200/90 dark:border-white/10 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.10)] overflow-hidden transition-all hover:border-[var(--theme-accent)]/45">
      {/* Clean Unboxed Metadata Header (Zero Pill Sandwiches) */}
      <div className="px-4 sm:px-5 pt-4 pb-2 flex items-center justify-between gap-2 text-[11.5px]">
        <div className="flex items-center gap-1.5 min-w-0 truncate">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: item.accentHex }}
            aria-hidden="true"
          />
          <span className="font-extrabold text-slate-800 dark:text-slate-100 whitespace-nowrap">
            {displaySource}
          </span>
          {displayMetaBadge && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <span className="text-slate-500 dark:text-slate-400 truncate">
                {displayMetaBadge}
              </span>
            </>
          )}
        </div>

        <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
          {formatHebrewTimeAgo(item.publishedAt, { locale: userLocale, timeZone: userTimeZone })}
        </span>
      </div>

      {/* Body + Optional Clean Rounded Thumbnail */}
      <div className="px-4 sm:px-5 pb-3.5 space-y-2.5">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          dir={item.isRtl ? 'rtl' : 'ltr'}
          className={`block group ${item.isRtl ? 'text-right' : 'text-left'}`}
        >
          <h3 className="font-display text-[16px] sm:text-[17.5px] font-extrabold text-slate-950 dark:text-white group-hover:text-[var(--theme-accent-text)] leading-snug break-words transition-colors">
            {displayTitle}
          </h3>
        </a>

        {displaySummary && (
          <p
            dir={item.isRtl ? 'rtl' : 'ltr'}
            className={`text-[13px] sm:text-[13.5px] text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3 break-words ${
              item.isRtl ? 'text-right' : 'text-left'
            }`}
          >
            {displaySummary}
          </p>
        )}

        {item.imageUrl && !imgBroken && (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-900/70 border border-black/[0.06] dark:border-white/10"
          >
            <img
              src={item.imageUrl}
              alt={displayTitle}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgBroken(true)}
              className="w-full max-h-[280px] object-cover hover:scale-[1.015] transition-transform duration-300"
            />
          </a>
        )}
      </div>

      {/* Footer: One-Tap Playful Reactions + Read / Discuss */}
      <div className="px-4 sm:px-5 py-2.5 border-t border-slate-100 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onToggleReaction(item.id, 'up')}
            aria-pressed={reaction === 'up'}
            aria-label="אהבתי"
            style={
              reaction === 'up'
                ? {
                    backgroundColor: 'var(--theme-accent-soft)',
                    color: 'var(--theme-accent-text)',
                    borderColor: 'color-mix(in srgb, var(--theme-accent) 40%, transparent)',
                  }
                : undefined
            }
            className={`h-8 px-2.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer ${
              reaction === 'up'
                ? ''
                : 'border-transparent hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-slate-600 dark:text-slate-300'
            }`}
          >
            <span aria-hidden="true">👍</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleReaction(item.id, 'wow')}
            aria-pressed={reaction === 'wow'}
            aria-label="מפתיע"
            style={
              reaction === 'wow'
                ? {
                    backgroundColor: 'var(--theme-accent-soft)',
                    color: 'var(--theme-accent-text)',
                    borderColor: 'color-mix(in srgb, var(--theme-accent) 40%, transparent)',
                  }
                : undefined
            }
            className={`h-8 px-2.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer ${
              reaction === 'wow'
                ? ''
                : 'border-transparent hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-slate-600 dark:text-slate-300'
            }`}
          >
            <span aria-hidden="true">😲</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleSave(item.id)}
            aria-pressed={saved}
            aria-label={saved ? 'נשמר' : 'שמור'}
            style={saved ? { color: 'var(--theme-accent-text)' } : undefined}
            className="h-8 px-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
          >
            {saved ? (
              <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Bookmark className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline text-[11.5px]">{saved ? 'נשמר' : 'שמור'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label="שתף כתבה"
            className="h-8 px-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 shrink-0 text-[var(--theme-accent)]" />
            ) : (
              <Share2 className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline text-[11.5px]">{copied ? 'הועתק' : 'שתף'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onStartDiscussion(item)}
            className="h-8 px-2.5 rounded-xl bg-black/[0.045] dark:bg-white/[0.07] hover:bg-black/[0.09] dark:hover:bg-white/[0.13] text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
            <span>פתח דיון</span>
          </button>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="h-8 px-3 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap hover:opacity-90 transition-opacity"
          >
            <span>קרא</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>
      </div>
    </article>
  );
}

function StarterCommunitySeedCard({
  post,
  liked,
  saved,
  onToggleLike,
  onToggleSave,
  onStartDiscussion,
}: {
  post: StarterCommunityPost;
  liked: boolean;
  saved: boolean;
  onToggleLike: (id: string) => void;
  onToggleSave: (id: string) => void;
  onStartDiscussion: (item: LiveFetchedItem) => void;
}) {
  const handleDiscuss = () => {
    onStartDiscussion({
      id: post.id,
      sourceId: 'israel_rss',
      category: 'israel_news',
      categoryLabelHe: 'קהילה',
      sourceLabelHe: post.roomTitleHe,
      accentHex: post.accentHex,
      title: post.titleHe,
      summary: `${post.bodyHe}\n\n${post.discussionPromptHe}`,
      url: '',
      publishedAt: new Date(Date.now() - post.minutesAgo * 60_000).toISOString(),
      isRtl: true,
      metaBadge: `${post.authorName} · ${post.authorCity}`,
    });
  };

  return (
    <article
      dir="rtl"
      className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-slate-200/90 dark:border-white/10 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.10)] overflow-hidden transition-all hover:border-[var(--theme-accent)]/45"
    >
      <div className="px-4 sm:px-5 pt-4 pb-2 flex items-center justify-between gap-2 text-[11.5px]">
        <div className="flex items-center gap-1.5 min-w-0 truncate">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: post.accentHex }}
            aria-hidden="true"
          />
          <span className="font-extrabold text-slate-800 dark:text-slate-100 whitespace-nowrap">
            {post.roomTitleHe}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
          <span className="text-slate-500 dark:text-slate-400 truncate">
            {post.authorName} · {post.authorCity}
          </span>
        </div>
        <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
          לפני {post.minutesAgo < 60 ? `${post.minutesAgo} דק׳` : `${Math.round(post.minutesAgo / 60)} שע׳`}
        </span>
      </div>

      <div className="px-4 sm:px-5 pb-3.5 space-y-2 text-right">
        <h3 className="font-display text-[16px] sm:text-[17.5px] font-extrabold text-slate-950 dark:text-white leading-snug break-words">
          {post.titleHe}
        </h3>
        <p className="text-[13px] sm:text-[13.5px] text-slate-600 dark:text-slate-300 leading-relaxed break-words">
          {post.bodyHe}
        </p>
      </div>

      <div className="px-4 sm:px-5 py-2.5 border-t border-slate-100 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleLike(post.id)}
            aria-pressed={liked}
            className={`h-8 px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              liked
                ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                : 'text-slate-600 dark:text-slate-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
            <span className="font-mono tabular-nums">{post.likesCount + (liked ? 1 : 0)}</span>
          </button>
          <span className="h-8 px-2 rounded-xl text-xs font-semibold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
            <MessageCircle className="w-3.5 h-3.5" />
            <span className="font-mono tabular-nums">{post.commentsCount}</span>
          </span>
          <button
            type="button"
            onClick={() => onToggleSave(post.id)}
            aria-pressed={saved}
            aria-label={saved ? 'נשמר' : 'שמור'}
            style={saved ? { color: 'var(--theme-accent-text)' } : undefined}
            className="h-8 px-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            {saved ? (
              <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Bookmark className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline text-[11.5px]">{saved ? 'נשמר' : 'שמור'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleDiscuss}
          className="h-8 px-3 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap hover:opacity-90 transition-opacity cursor-pointer"
        >
          <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
          <span>פתח דיון</span>
        </button>
      </div>
    </article>
  );
}

function CuratedComedyPodcastFeedCard({
  card,
  reaction,
  saved,
  onToggleReaction,
  onToggleSave,
  onStartDiscussion,
}: {
  card: CuratedComedyPodcastCard;
  reaction?: 'up' | 'wow';
  saved: boolean;
  onToggleReaction: (id: string, kind: 'up' | 'wow') => void;
  onToggleSave: (id: string) => void;
  onStartDiscussion: (item: LiveFetchedItem) => void;
}) {
  const [imgSrc, setImgSrc] = useState(card.thumbnailUrl);

  const handleDiscuss = () => {
    onStartDiscussion({
      id: card.id,
      sourceId: 'israel_rss',
      category: 'israel_news',
      categoryLabelHe: card.brandTagHe,
      sourceLabelHe: card.channelNameHe,
      accentHex: card.accentHex,
      title: card.discussionTitleHe,
      summary: card.discussionBodyHe,
      url: card.watchUrl,
      publishedAt: new Date().toISOString(),
      isRtl: true,
      metaBadge: card.brandTagHe,
    });
  };

  return (
    <article
      dir="rtl"
      className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-slate-200/90 dark:border-white/10 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.10)] overflow-hidden transition-all hover:border-[var(--theme-accent)]/45"
    >
      <div className="px-4 sm:px-5 pt-4 pb-2 flex items-center justify-between gap-2 text-[11.5px]">
        <div className="flex items-center gap-1.5 min-w-0 truncate">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: card.accentHex }}
            aria-hidden="true"
          />
          <span className="font-extrabold text-slate-800 dark:text-slate-100 whitespace-nowrap">
            {card.channelNameHe}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
          <span className="text-slate-500 dark:text-slate-400 truncate">
            {card.brandTagHe}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
          {card.kind === 'podcast' ? (
            <Headphones className="w-3 h-3 shrink-0" />
          ) : (
            <Play className="w-3 h-3 shrink-0" />
          )}
          <span>{card.roomTitleHe}</span>
        </span>
      </div>

      <div className="px-4 sm:px-5 pb-3.5 space-y-2.5 text-right">
        <a
          href={card.watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block group"
        >
          <h3 className="font-display text-[16px] sm:text-[17.5px] font-extrabold text-slate-950 dark:text-white group-hover:text-[var(--theme-accent-text)] leading-snug break-words transition-colors">
            {card.titleHe}
          </h3>
        </a>

        <p className="text-[13px] sm:text-[13.5px] text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2 break-words">
          {card.summaryHe}
        </p>

        <a
          href={card.watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="relative block rounded-xl overflow-hidden bg-slate-900 border border-black/[0.08] dark:border-white/10 group"
        >
          <img
            src={imgSrc}
            alt={card.titleHe}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => {
              if (imgSrc !== card.fallbackImageUrl) {
                setImgSrc(card.fallbackImageUrl);
              }
            }}
            className="w-full h-[200px] sm:h-[225px] object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent flex items-end justify-between p-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/75 text-white text-[11px] font-bold">
              <Play className="w-3 h-3 fill-current" />
              <span>{card.durationLabelHe}</span>
            </span>
          </div>
        </a>
      </div>

      <div className="px-4 sm:px-5 py-2.5 border-t border-slate-100 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onToggleReaction(card.id, 'up')}
            aria-pressed={reaction === 'up'}
            aria-label="מצחיק"
            style={
              reaction === 'up'
                ? {
                    backgroundColor: 'var(--theme-accent-soft)',
                    color: 'var(--theme-accent-text)',
                    borderColor: 'color-mix(in srgb, var(--theme-accent) 40%, transparent)',
                  }
                : undefined
            }
            className={`h-8 px-2.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1 transition-colors cursor-pointer ${
              reaction === 'up'
                ? ''
                : 'border-transparent hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-slate-600 dark:text-slate-300'
            }`}
          >
            <span aria-hidden="true">😂</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleReaction(card.id, 'wow')}
            aria-pressed={reaction === 'wow'}
            aria-label="אש"
            style={
              reaction === 'wow'
                ? {
                    backgroundColor: 'var(--theme-accent-soft)',
                    color: 'var(--theme-accent-text)',
                    borderColor: 'color-mix(in srgb, var(--theme-accent) 40%, transparent)',
                  }
                : undefined
            }
            className={`h-8 px-2.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1 transition-colors cursor-pointer ${
              reaction === 'wow'
                ? ''
                : 'border-transparent hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-slate-600 dark:text-slate-300'
            }`}
          >
            <span aria-hidden="true">🔥</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleSave(card.id)}
            aria-pressed={saved}
            aria-label={saved ? 'נשמר' : 'שמור'}
            style={saved ? { color: 'var(--theme-accent-text)' } : undefined}
            className="h-8 px-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            {saved ? (
              <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Bookmark className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline text-[11.5px]">{saved ? 'נשמר' : 'שמור'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleDiscuss}
            className="h-8 px-3 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap hover:opacity-90 transition-opacity cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
            <span>פתח דיון</span>
          </button>
          <a
            href={card.watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-8 px-2.5 rounded-xl bg-black/[0.045] dark:bg-white/[0.07] hover:bg-black/[0.09] dark:hover:bg-white/[0.13] text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <span>יוטיוב</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>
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
  const [storyReactions, setStoryReactions] = useState<Record<string, 'up' | 'wow'>>({});
  const [savedStoryIds, setSavedStoryIds] = useState<Record<string, boolean>>({});
  const [likedSeedIds, setLikedSeedIds] = useState<Record<string, boolean>>({});
  const dailyNuggets = useDailyFeedNuggets();

  const toggleStoryReaction = useCallback((id: string, kind: 'up' | 'wow') => {
    setStoryReactions((prev) => {
      const next = { ...prev };
      if (next[id] === kind) delete next[id];
      else next[id] = kind;
      return next;
    });
  }, []);

  const toggleSaveStory = useCallback((id: string) => {
    setSavedStoryIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const toggleSeedLike = useCallback((id: string) => {
    setLikedSeedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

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

  const interleavedAllEntries = useMemo(() => {
    if (activeCategory !== 'all') return [];
    type InterleavedEntry =
      | { kind: 'live'; id: string; item: LiveFetchedItem }
      | { kind: 'seed_post'; id: string; post: StarterCommunityPost }
      | { kind: 'comedy_card'; id: string; card: CuratedComedyPodcastCard };

    const entries: InterleavedEntry[] = [];
    const live = filteredItems;
    let seedIdx = 0;
    let comedyIdx = 0;

    if (live.length === 0) {
      const maxLen = Math.max(STARTER_COMMUNITY_POSTS.length, CURATED_COMEDY_PODCAST_CARDS.length);
      for (let i = 0; i < maxLen; i += 1) {
        const c = CURATED_COMEDY_PODCAST_CARDS[i];
        if (c) entries.push({ kind: 'comedy_card', id: c.id, card: c });
        const p = STARTER_COMMUNITY_POSTS[i];
        if (p) entries.push({ kind: 'seed_post', id: p.id, post: p });
      }
      return entries;
    }

    for (let i = 0; i < live.length; i += 1) {
      const liveItem = live[i];
      entries.push({ kind: 'live', id: liveItem.id, item: liveItem });

      if (i % 2 === 0 && comedyIdx < CURATED_COMEDY_PODCAST_CARDS.length) {
        const card = CURATED_COMEDY_PODCAST_CARDS[comedyIdx++];
        entries.push({ kind: 'comedy_card', id: card.id, card });
      } else if (i % 2 === 1 && seedIdx < STARTER_COMMUNITY_POSTS.length) {
        const post = STARTER_COMMUNITY_POSTS[seedIdx++];
        entries.push({ kind: 'seed_post', id: post.id, post });
      }
    }

    while (comedyIdx < CURATED_COMEDY_PODCAST_CARDS.length || seedIdx < STARTER_COMMUNITY_POSTS.length) {
      if (comedyIdx < CURATED_COMEDY_PODCAST_CARDS.length) {
        const card = CURATED_COMEDY_PODCAST_CARDS[comedyIdx++];
        entries.push({ kind: 'comedy_card', id: card.id, card });
      }
      if (seedIdx < STARTER_COMMUNITY_POSTS.length) {
        const post = STARTER_COMMUNITY_POSTS[seedIdx++];
        entries.push({ kind: 'seed_post', id: post.id, post });
      }
    }

    return entries;
  }, [activeCategory, filteredItems]);

  const categoryCounts = useMemo(() => {
    const all = snapshot?.items ?? [];
    const counts: Record<LiveFeedSourceCategory, number> = {
      all: all.length + STARTER_COMMUNITY_POSTS.length + CURATED_COMEDY_PODCAST_CARDS.length,
      israel_news: 0,
      wiki_history: 0,
      space_science: 0,
      tech_hn: 0,
      world_pulse: 0,
      community: Math.max(communityPostsCount, STARTER_COMMUNITY_POSTS.length),
    };
    for (const item of all) {
      counts[item.category] += 1;
    }
    return counts;
  }, [snapshot, communityPostsCount]);

  return (
    <div className="space-y-3">
      {/* Multi-Source Filter Bar + Refresh */}
      <div className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-slate-200/90 dark:border-white/10 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.08)] p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-extrabold text-slate-900 dark:text-white">
              <Sparkles className="w-3.5 h-3.5 text-[var(--theme-accent)] shrink-0" />
              <span>פיד חי מכל המקורות</span>
            </span>
            {snapshot && snapshot.loadedSources.length > 0 && (
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
                · {snapshot.loadedSources.map((s) => cleanDisplayText(s)).filter(Boolean).join(' · ')}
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

      {/* Starter Community Posts inside "קהילה" tab when live user posts are sparse */}
      {activeCategory === 'community' && communityPostsCount === 0 && (
        <div className="space-y-3.5">
          {STARTER_COMMUNITY_POSTS.map((post) => (
            <StarterCommunitySeedCard
              key={post.id}
              post={post}
              liked={Boolean(likedSeedIds[post.id])}
              saved={Boolean(savedStoryIds[post.id])}
              onToggleLike={toggleSeedLike}
              onToggleSave={toggleSaveStory}
              onStartDiscussion={onStartDiscussion}
            />
          ))}
        </div>
      )}

      {/* Live Fetched Content Stream (Interleaved with Starter Community Posts + Curated Comedy/Podcast Cards in "הכל חי") */}
      {activeCategory !== 'community' && (
        <>
          {activeCategory === 'all' ? (
            <div className="space-y-3.5">
              {interleavedAllEntries.slice(0, visibleCount).map((entry, idx) => {
                const nugget = dailyNuggets.getNuggetAfterIndex(idx, {
                  firstAfterIndex: 2,
                  everyN: 5,
                });
                return (
                  <Fragment key={entry.id}>
                    {entry.kind === 'live' ? (
                      <LiveStoryCard
                        item={entry.item}
                        userLocale={userLocale}
                        userTimeZone={userTimeZone}
                        reaction={storyReactions[entry.item.id]}
                        saved={Boolean(savedStoryIds[entry.item.id])}
                        onToggleReaction={toggleStoryReaction}
                        onToggleSave={toggleSaveStory}
                        onStartDiscussion={onStartDiscussion}
                      />
                    ) : entry.kind === 'comedy_card' ? (
                      <CuratedComedyPodcastFeedCard
                        card={entry.card}
                        reaction={storyReactions[entry.card.id]}
                        saved={Boolean(savedStoryIds[entry.card.id])}
                        onToggleReaction={toggleStoryReaction}
                        onToggleSave={toggleSaveStory}
                        onStartDiscussion={onStartDiscussion}
                      />
                    ) : (
                      <StarterCommunitySeedCard
                        post={entry.post}
                        liked={Boolean(likedSeedIds[entry.post.id])}
                        saved={Boolean(savedStoryIds[entry.post.id])}
                        onToggleLike={toggleSeedLike}
                        onToggleSave={toggleSaveStory}
                        onStartDiscussion={onStartDiscussion}
                      />
                    )}
                    {nugget && (
                      <DailyNuggetCard
                        key={`nugget-${nugget.id}`}
                        item={nugget}
                        liked={Boolean(dailyNuggets.state.likedIds[nugget.id])}
                        saved={Boolean(dailyNuggets.state.savedIds[nugget.id])}
                        vote={dailyNuggets.state.votes[nugget.id]}
                        quizResult={dailyNuggets.state.quizResults[nugget.id]}
                        pollChoice={dailyNuggets.state.pollVotes[nugget.id]}
                        challengeAccepted={Boolean(
                          dailyNuggets.state.acceptedChallenges[nugget.id],
                        )}
                        canShowAnother={dailyNuggets.getPoolCount(nugget.category) > 1}
                        onToggleLike={dailyNuggets.toggleLike}
                        onToggleSave={dailyNuggets.toggleSave}
                        onVote={dailyNuggets.voteReaction}
                        onAnswerQuiz={dailyNuggets.answerQuiz}
                        onVotePoll={dailyNuggets.votePoll}
                        onToggleChallenge={dailyNuggets.toggleChallengeAccepted}
                        onShowAnother={dailyNuggets.showAnotherInCategory}
                        onDismiss={dailyNuggets.dismissCategoryForToday}
                      />
                    )}
                  </Fragment>
                );
              })}

              {interleavedAllEntries.length > visibleCount && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((n) => n + 12)}
                  className="w-full py-3 rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] hover:border-[var(--theme-accent)] text-xs font-bold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
                >
                  טען עוד תכנים חיים ({interleavedAllEntries.length - visibleCount} נוספים)
                </button>
              )}
            </div>
          ) : loading && filteredItems.length === 0 ? (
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
            <div className="space-y-3.5">
              {filteredItems.slice(0, visibleCount).map((item, idx) => {
                const nugget = dailyNuggets.getNuggetAfterIndex(idx, {
                  firstAfterIndex: 1,
                  everyN: 4,
                });
                return (
                  <Fragment key={item.id}>
                    <LiveStoryCard
                      item={item}
                      userLocale={userLocale}
                      userTimeZone={userTimeZone}
                      reaction={storyReactions[item.id]}
                      saved={Boolean(savedStoryIds[item.id])}
                      onToggleReaction={toggleStoryReaction}
                      onToggleSave={toggleSaveStory}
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
                        pollChoice={dailyNuggets.state.pollVotes[nugget.id]}
                        challengeAccepted={Boolean(
                          dailyNuggets.state.acceptedChallenges[nugget.id],
                        )}
                        canShowAnother={dailyNuggets.getPoolCount(nugget.category) > 1}
                        onToggleLike={dailyNuggets.toggleLike}
                        onToggleSave={dailyNuggets.toggleSave}
                        onVote={dailyNuggets.voteReaction}
                        onAnswerQuiz={dailyNuggets.answerQuiz}
                        onVotePoll={dailyNuggets.votePoll}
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
                  className="w-full py-3 rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] hover:border-[var(--theme-accent)] text-xs font-bold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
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
