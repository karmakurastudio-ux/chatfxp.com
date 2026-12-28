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
  SendHorizontal,
  Share2,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { UserAvatar } from './PortalLogo';
import {
  fetchMultiSourceLiveFeed,
  getCachedMultiSourceFeed,
  type LiveFeedSourceCategory,
  type LiveFetchedItem,
  type MultiSourceFeedSnapshot,
} from '../services/multiSourceFeedService';
import {
  CURATED_COMEDY_PODCAST_CARDS,
  FAST_FEED_MEMES,
  FAST_FEED_POLLS,
  FAST_FEED_QUOTES,
  STARTER_COMMUNITY_POSTS,
  type CuratedComedyPodcastCard,
  type FastFeedMemeItem,
  type FastFeedPollItem,
  type FastFeedQuoteItem,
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
  currentUserName?: string;
  currentUserAvatar?: string;
  activeCategory: LiveFeedSourceCategory;
  onChangeCategory: (cat: LiveFeedSourceCategory) => void;
  onStartDiscussion: (item: LiveFetchedItem) => void;
}

interface InlineReplyItem {
  id: string;
  authorName: string;
  authorAvatar: string;
  text: string;
  createdAtMs: number;
}

const INLINE_REPLIES_STORAGE_KEY = 'chatfxp-feed-inline-replies-v1';

function loadInlineReplies(): Record<string, InlineReplyItem[]> {
  try {
    const raw = window.localStorage.getItem(INLINE_REPLIES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, InlineReplyItem[]>) : {};
  } catch {
    return {};
  }
}

function saveInlineReplies(map: Record<string, InlineReplyItem[]>): void {
  try {
    window.localStorage.setItem(INLINE_REPLIES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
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

function InlineReplySection({
  replies,
  currentUserName,
  currentUserAvatar,
  onSubmitReply,
}: {
  replies: InlineReplyItem[];
  currentUserName: string;
  currentUserAvatar: string;
  onSubmitReply: (text: string) => void;
}) {
  const [replyDraft, setReplyDraft] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = replyDraft.trim();
    if (!clean) return;
    onSubmitReply(clean.slice(0, 400));
    setReplyDraft('');
  };

  return (
    <div className="px-4 pt-1 pb-3.5 space-y-2.5">
      {replies.length > 0 && (
        <div className="space-y-2 pt-1">
          {replies.map((reply) => (
            <div key={reply.id} className="flex items-start gap-2">
              <UserAvatar
                src={reply.authorAvatar}
                name={reply.authorName}
                size="xs"
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0 max-w-[88%] rounded-2xl bg-neutral-100 dark:bg-white/[0.08] px-3 py-2 text-start">
                <div className="flex items-center gap-1.5">
                  <span className="text-[12px] font-bold text-neutral-900 dark:text-white truncate">
                    {reply.authorName}
                  </span>
                  <span className="text-[10.5px] text-neutral-500 dark:text-neutral-400 shrink-0">
                    {formatHebrewTimeAgo(new Date(reply.createdAtMs).toISOString())}
                  </span>
                </div>
                <p className="text-[13px] leading-[1.45] text-neutral-800 dark:text-neutral-100 break-words mt-0.5">
                  {reply.text}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <UserAvatar
          src={currentUserAvatar}
          name={currentUserName}
          size="xs"
          className="shrink-0"
        />
        <div className="flex-1 min-w-0 h-9 rounded-full bg-neutral-100 dark:bg-white/[0.08] ps-3.5 pe-1 flex items-center gap-1.5">
          <input
            type="text"
            maxLength={400}
            value={replyDraft}
            onChange={(e) => setReplyDraft(e.target.value)}
            placeholder="כתוב תגובה או מחשבה..."
            className="flex-1 min-w-0 bg-transparent text-[13px] text-neutral-900 dark:text-white placeholder:text-neutral-500 dark:placeholder:text-neutral-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!replyDraft.trim()}
            aria-label="שלח תגובה"
            className="w-7 h-7 rounded-full theme-accent-btn disabled:bg-neutral-300 dark:disabled:bg-white/15 disabled:text-neutral-500 dark:disabled:text-neutral-400 disabled:bg-none flex items-center justify-center shrink-0 transition-colors duration-150 active:scale-95 cursor-pointer disabled:cursor-default"
          >
            <SendHorizontal className="w-3.5 h-3.5 rotate-180" />
          </button>
        </div>
      </form>
    </div>
  );
}

function LiveStoryCard({
  item,
  userLocale,
  userTimeZone,
  reaction,
  saved,
  replies,
  currentUserName,
  currentUserAvatar,
  onToggleReaction,
  onToggleSave,
  onAddReply,
  onStartDiscussion,
}: {
  item: LiveFetchedItem;
  userLocale?: string;
  userTimeZone?: string;
  reaction?: 'up' | 'wow';
  saved: boolean;
  replies: InlineReplyItem[];
  currentUserName: string;
  currentUserAvatar: string;
  onToggleReaction: (id: string, kind: 'up' | 'wow') => void;
  onToggleSave: (id: string) => void;
  onAddReply: (id: string, text: string) => void;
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

  const openLinkedDiscussion = (latestReplyText?: string) => {
    const safeReplies = replies ?? [];
    const contextReplies = latestReplyText
      ? [
          ...safeReplies,
          {
            id: 'pending',
            authorName: currentUserName,
            authorAvatar: currentUserAvatar,
            text: latestReplyText,
            createdAtMs: Date.now(),
          },
        ]
      : safeReplies;
    const replySnippet =
      contextReplies.length > 0
        ? `\n\nתגובות:\n${contextReplies.map((r) => `• ${r.authorName}: ${r.text}`).join('\n')}`
        : '';
    onStartDiscussion({
      ...item,
      summary: `${displaySummary}${replySnippet}`.trim(),
    });
  };

  const handleSubmitReply = (text: string) => {
    onAddReply(item.id, text);
    openLinkedDiscussion(text);
  };

  return (
    <article
      dir="rtl"
      className="rounded-3xl bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 shadow-[0_2px_16px_-4px_rgba(15,23,42,0.08)] overflow-hidden transition-colors duration-150"
    >
      {/* Source Metadata Header (Preserved) */}
      <div className="px-4 pt-4 pb-2 flex items-center justify-between gap-2 text-[11.5px]">
        <div className="flex items-center gap-1.5 min-w-0 truncate">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: item.accentHex }}
            aria-hidden="true"
          />
          <span className="font-extrabold text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
            {displaySource}
          </span>
          {displayMetaBadge && (
            <>
              <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-600">·</span>
              <span className="text-neutral-500 dark:text-neutral-400 truncate">
                {displayMetaBadge}
              </span>
            </>
          )}
        </div>

        <span className="text-neutral-500 dark:text-neutral-400 whitespace-nowrap shrink-0">
          {formatHebrewTimeAgo(item.publishedAt, { locale: userLocale, timeZone: userTimeZone })}
        </span>
      </div>

      {/* Headline, Summary & Optional Clean Rounded Thumbnail */}
      <div className="px-4 pb-3 space-y-2.5">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          dir={item.isRtl ? 'rtl' : 'ltr'}
          className={`block group ${item.isRtl ? 'text-right' : 'text-left'}`}
        >
          <h3 className="text-[15.5px] sm:text-[17px] font-bold text-neutral-950 dark:text-white group-hover:text-[var(--theme-accent-text)] leading-snug break-words transition-colors">
            {displayTitle}
          </h3>
        </a>

        {displaySummary && (
          <p
            dir={item.isRtl ? 'rtl' : 'ltr'}
            className={`text-[13px] sm:text-[13.5px] text-neutral-600 dark:text-neutral-300 leading-relaxed line-clamp-3 break-words ${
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
            className="block rounded-2xl overflow-hidden bg-neutral-100 dark:bg-neutral-900 border border-black/[0.06] dark:border-white/10"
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

      {/* Unified Action Bar (Matches CuratedComedyPodcastFeedCard) */}
      <div className="mx-4 py-1.5 border-t border-neutral-200/70 dark:border-white/10 grid grid-cols-5 gap-0.5 sm:gap-1 items-center">
        {/* Discuss / Open Thread */}
        <button
          type="button"
          onClick={() => openLinkedDiscussion()}
          className="h-9 px-1 sm:px-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-white/[0.08] text-[11.5px] sm:text-[12px] font-semibold text-neutral-700 dark:text-neutral-200 inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors duration-150 active:scale-[0.97] cursor-pointer min-w-0"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span className="truncate">פתח דיון</span>
        </button>

        {/* Reaction Emoji Pill */}
        <div className="flex items-center justify-center min-w-0">
          <div className="inline-flex items-center rounded-full bg-neutral-100/80 dark:bg-white/[0.07] p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => onToggleReaction(item.id, 'up')}
              aria-pressed={reaction === 'up'}
              aria-label="אהבתי"
              className={`h-7 w-7 rounded-full text-[13.5px] inline-flex items-center justify-center transition-colors duration-150 active:scale-95 cursor-pointer ${
                reaction === 'up'
                  ? 'bg-white dark:bg-[#2c2c2e] shadow-xs'
                  : 'hover:bg-white/70 dark:hover:bg-white/10'
              }`}
            >
              <span aria-hidden="true">👍</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleReaction(item.id, 'wow')}
              aria-pressed={reaction === 'wow'}
              aria-label="מפתיע"
              className={`h-7 w-7 rounded-full text-[13.5px] inline-flex items-center justify-center transition-colors duration-150 active:scale-95 cursor-pointer ${
                reaction === 'wow'
                  ? 'bg-white dark:bg-[#2c2c2e] shadow-xs'
                  : 'hover:bg-white/70 dark:hover:bg-white/10'
              }`}
            >
              <span aria-hidden="true">😲</span>
            </button>
          </div>
        </div>

        {/* Save */}
        <button
          type="button"
          onClick={() => onToggleSave(item.id)}
          aria-pressed={saved}
          aria-label={saved ? 'נשמר' : 'שמור'}
          className={`h-9 px-1 sm:px-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-white/[0.08] text-[11.5px] sm:text-[12px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors duration-150 active:scale-[0.97] cursor-pointer min-w-0 ${
            saved
              ? 'text-[var(--theme-accent-text)]'
              : 'text-neutral-700 dark:text-neutral-200'
          }`}
        >
          {saved ? (
            <BookmarkCheck className="w-4 h-4 shrink-0" />
          ) : (
            <Bookmark className="w-4 h-4 shrink-0" />
          )}
          <span className="hidden sm:inline truncate">{saved ? 'נשמר' : 'שמור'}</span>
        </button>

        {/* Share */}
        <button
          type="button"
          onClick={() => void handleShare()}
          aria-label="שתף כתבה"
          className={`h-9 px-1 sm:px-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-white/[0.08] text-[11.5px] sm:text-[12px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors duration-150 active:scale-[0.97] cursor-pointer min-w-0 ${
            copied
              ? 'text-[var(--theme-accent-text)]'
              : 'text-neutral-700 dark:text-neutral-200'
          }`}
        >
          {copied ? (
            <Check className="w-4 h-4 shrink-0" />
          ) : (
            <Share2 className="w-4 h-4 shrink-0" />
          )}
          <span className="hidden sm:inline truncate">{copied ? 'הועתק' : 'שתף'}</span>
        </button>

        {/* External Read Link */}
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="h-9 px-1 sm:px-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-white/[0.08] text-[11.5px] sm:text-[12px] font-semibold text-neutral-700 dark:text-neutral-200 inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors duration-150 active:scale-[0.97] min-w-0"
        >
          <span className="truncate">קרא</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-75" />
        </a>
      </div>

      {/* Unified Inline Comment Box & Replies */}
      <InlineReplySection
        replies={replies}
        currentUserName={currentUserName}
        currentUserAvatar={currentUserAvatar}
        onSubmitReply={handleSubmitReply}
      />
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

function getChannelMonogram(name: string): string {
  const clean = name.replace(/·.*$/, '').trim();
  return clean.slice(0, 1) || '▶';
}

function getPreferredVideoThumbnails(card: CuratedComedyPodcastCard): string[] {
  const candidates: string[] = [];
  if (card.youtubeId) {
    candidates.push(`https://i.ytimg.com/vi/${card.youtubeId}/maxresdefault.jpg`);
    candidates.push(`https://i.ytimg.com/vi/${card.youtubeId}/mqdefault.jpg`);
  }
  if (card.thumbnailUrl && !candidates.includes(card.thumbnailUrl)) {
    candidates.push(card.thumbnailUrl);
  }
  if (card.fallbackImageUrl && !candidates.includes(card.fallbackImageUrl)) {
    candidates.push(card.fallbackImageUrl);
  }
  return candidates;
}

function CuratedComedyPodcastFeedCard({
  card,
  reaction,
  saved,
  replies,
  currentUserName,
  currentUserAvatar,
  onToggleReaction,
  onToggleSave,
  onAddReply,
  onStartDiscussion,
}: {
  card: CuratedComedyPodcastCard;
  reaction?: 'up' | 'wow';
  saved: boolean;
  replies: InlineReplyItem[];
  currentUserName: string;
  currentUserAvatar: string;
  onToggleReaction: (id: string, kind: 'up' | 'wow') => void;
  onToggleSave: (id: string) => void;
  onAddReply: (id: string, text: string) => void;
  onStartDiscussion: (item: LiveFetchedItem) => void;
}) {
  const thumbCandidates = useMemo(() => getPreferredVideoThumbnails(card), [card]);
  const [thumbIdx, setThumbIdx] = useState(0);
  const activeThumb = thumbCandidates[Math.min(thumbIdx, thumbCandidates.length - 1)] || card.fallbackImageUrl;

  const advanceThumbFallback = () => {
    setThumbIdx((idx) => (idx + 1 < thumbCandidates.length ? idx + 1 : idx));
  };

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

  const handleSubmitReply = (text: string) => {
    onAddReply(card.id, text);
  };

  return (
    <article
      dir="rtl"
      className="rounded-3xl bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 shadow-[0_2px_16px_-4px_rgba(15,23,42,0.08)] overflow-hidden transition-colors duration-150"
    >
      {/* 1. CLEAN META / FACEBOOK-STYLE CARD HEADER */}
      <div className="px-4 pt-4 pb-2.5 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-white text-[14px] font-bold shadow-xs"
            style={{ backgroundColor: card.accentHex }}
            aria-hidden="true"
          >
            {card.kind === 'podcast' ? (
              <Headphones className="w-4 h-4" />
            ) : (
              <span>{getChannelMonogram(card.channelNameHe)}</span>
            )}
          </div>
          <div className="min-w-0 text-start">
            <div className="text-[14px] font-bold leading-tight text-neutral-950 dark:text-white truncate">
              {card.channelNameHe}
            </div>
            <div className="text-[12px] font-medium leading-tight text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
              {card.brandTagHe}
            </div>
          </div>
        </div>

        <span className="h-7 px-2.5 rounded-full bg-neutral-100 dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200 text-[11px] sm:text-[11.5px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0">
          {card.kind === 'podcast' ? (
            <Headphones className="w-3 h-3 shrink-0 opacity-75" />
          ) : (
            <Play className="w-3 h-3 shrink-0 opacity-75" />
          )}
          <span>{card.roomTitleHe}</span>
        </span>
      </div>

      {/* Title + 1-line description + True 16:9 Video Frame */}
      <div className="px-4 pb-3 space-y-2.5 text-start">
        <div className="space-y-1">
          <a
            href={card.watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block group"
          >
            <h3 className="text-[15.5px] sm:text-[17px] font-bold leading-snug text-neutral-950 dark:text-white group-hover:text-[var(--theme-accent-text)] break-words transition-colors">
              {card.titleHe}
            </h3>
          </a>
          <p className="text-[13px] sm:text-[13.5px] leading-[1.45] text-neutral-600 dark:text-neutral-300 line-clamp-1 break-words">
            {card.summaryHe}
          </p>
        </div>

        {/* 2. TRUE 16:9 VIDEO FRAME (Zero black sidebars, zero head cropping) */}
        <a
          href={card.watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="relative block aspect-video w-full rounded-2xl overflow-hidden bg-neutral-950 group"
        >
          <img
            src={activeThumb}
            alt={card.titleHe}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={advanceThumbFallback}
            onLoad={(e) => {
              // YouTube returns a 120x90 grey placeholder when maxresdefault.jpg is missing
              if (
                activeThumb.includes('maxresdefault.jpg') &&
                e.currentTarget.naturalWidth > 0 &&
                e.currentTarget.naturalWidth <= 120
              ) {
                advanceThumbFallback();
              }
            }}
            className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
          />

          {/* Subtle gradient scrim for corner pill contrast */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent pointer-events-none" />

          {/* Clean subtle center play affordance */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="w-12 h-12 rounded-full bg-black/70 text-white border border-white/25 flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-105">
              <Play className="w-5 h-5 fill-current ms-0.5" />
            </span>
          </div>

          {/* Subtle floating corner pill badge */}
          <span className="absolute bottom-2.5 start-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/78 text-white text-[11px] font-semibold">
            <Play className="w-3 h-3 fill-current shrink-0" />
            <span>{card.durationLabelHe}</span>
          </span>
        </a>
      </div>

      {/* 3. EVENLY SPACED ACTION BAR (1px hairline divider, clean ghost/pill buttons) */}
      <div className="mx-4 py-1.5 border-t border-neutral-200/70 dark:border-white/10 grid grid-cols-4 gap-1 items-center">
        {/* Discuss / Reply */}
        <button
          type="button"
          onClick={handleDiscuss}
          className="h-9 px-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-white/[0.08] text-[12px] font-semibold text-neutral-700 dark:text-neutral-200 inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors duration-150 active:scale-[0.97] cursor-pointer min-w-0"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span className="truncate">פתח דיון</span>
        </button>

        {/* Reaction Emoji Pill */}
        <div className="flex items-center justify-center min-w-0">
          <div className="inline-flex items-center rounded-full bg-neutral-100/80 dark:bg-white/[0.07] p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => onToggleReaction(card.id, 'up')}
              aria-pressed={reaction === 'up'}
              aria-label="מצחיק"
              className={`h-7 w-7 rounded-full text-[13.5px] inline-flex items-center justify-center transition-colors duration-150 active:scale-95 cursor-pointer ${
                reaction === 'up'
                  ? 'bg-white dark:bg-[#2c2c2e] shadow-xs'
                  : 'hover:bg-white/70 dark:hover:bg-white/10'
              }`}
            >
              <span aria-hidden="true">😂</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleReaction(card.id, 'wow')}
              aria-pressed={reaction === 'wow'}
              aria-label="אש"
              className={`h-7 w-7 rounded-full text-[13.5px] inline-flex items-center justify-center transition-colors duration-150 active:scale-95 cursor-pointer ${
                reaction === 'wow'
                  ? 'bg-white dark:bg-[#2c2c2e] shadow-xs'
                  : 'hover:bg-white/70 dark:hover:bg-white/10'
              }`}
            >
              <span aria-hidden="true">🔥</span>
            </button>
          </div>
        </div>

        {/* Save */}
        <button
          type="button"
          onClick={() => onToggleSave(card.id)}
          aria-pressed={saved}
          className={`h-9 px-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-white/[0.08] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors duration-150 active:scale-[0.97] cursor-pointer min-w-0 ${
            saved
              ? 'text-[var(--theme-accent-text)]'
              : 'text-neutral-700 dark:text-neutral-200'
          }`}
        >
          {saved ? (
            <BookmarkCheck className="w-4 h-4 shrink-0" />
          ) : (
            <Bookmark className="w-4 h-4 shrink-0" />
          )}
          <span className="truncate">{saved ? 'נשמר' : 'שמור'}</span>
        </button>

        {/* YouTube External Link */}
        <a
          href={card.watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="h-9 px-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-white/[0.08] text-[12px] font-semibold text-neutral-700 dark:text-neutral-200 inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors duration-150 active:scale-[0.97] min-w-0"
        >
          <span className="truncate">יוטיוב</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-75" />
        </a>
      </div>

      {/* 4. FACEBOOK-STYLE INLINE REPLIES + ROUNDISH PILL REPLY BOX */}
      <InlineReplySection
        replies={replies}
        currentUserName={currentUserName}
        currentUserAvatar={currentUserAvatar}
        onSubmitReply={handleSubmitReply}
      />
    </article>
  );
}

function FastPollCard({
  poll,
  selectedOptionId,
  onVote,
}: {
  poll: FastFeedPollItem;
  selectedOptionId?: string;
  onVote: (pollId: string, optionId: string) => void;
}) {
  const totalVotes =
    poll.options.reduce((sum, opt) => sum + opt.baseVotes, 0) + (selectedOptionId ? 1 : 0);

  return (
    <article
      dir="rtl"
      className="rounded-3xl bg-white dark:bg-[#141c1a] border border-neutral-200/75 dark:border-white/10 shadow-[0_2px_16px_-4px_rgba(15,23,42,0.08)] p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2 text-[12px]">
        <span className="font-semibold text-amber-600 dark:text-amber-400 truncate">
          {poll.roomTitleHe}
        </span>
        <span className="text-neutral-500 dark:text-neutral-400 tabular-nums shrink-0">
          {totalVotes} הצבעות
        </span>
      </div>

      <h3 className="text-[16px] sm:text-[17.5px] font-bold text-neutral-950 dark:text-white leading-snug">
        {poll.questionHe}
      </h3>

      <div className="space-y-2">
        {poll.options.map((opt) => {
          const isChosen = selectedOptionId === opt.id;
          const votes = opt.baseVotes + (isChosen ? 1 : 0);
          const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onVote(poll.id, opt.id)}
              aria-pressed={isChosen}
              className={`relative w-full min-h-[44px] px-3.5 py-2.5 rounded-2xl border text-right overflow-hidden transition-all duration-150 active:scale-[0.99] cursor-pointer flex items-center justify-between gap-3 ${
                isChosen
                  ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                  : 'border-neutral-200/80 dark:border-white/10 bg-neutral-50/80 dark:bg-white/[0.04] hover:border-[var(--theme-accent)]/60'
              }`}
            >
              {selectedOptionId && (
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 right-0 transition-all duration-300 ${
                    isChosen
                      ? 'bg-emerald-500/20 dark:bg-emerald-400/20'
                      : 'bg-neutral-200/60 dark:bg-white/[0.06]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              )}
              <span className="relative z-10 text-[13.5px] font-semibold text-neutral-900 dark:text-white">
                {opt.labelHe}
              </span>
              {selectedOptionId ? (
                <span className="relative z-10 text-[12.5px] font-bold tabular-nums text-neutral-700 dark:text-neutral-200 shrink-0">
                  {pct}%
                </span>
              ) : (
                <span className="relative z-10 text-[11.5px] font-medium text-neutral-400 dark:text-neutral-500 shrink-0">
                  הצבע
                </span>
              )}
            </button>
          );
        })}
      </div>
    </article>
  );
}

function FastMemePhotoCard({
  meme,
  liked,
  saved,
  onToggleLike,
  onToggleSave,
  onStartDiscussion,
}: {
  meme: FastFeedMemeItem;
  liked: boolean;
  saved: boolean;
  onToggleLike: (id: string) => void;
  onToggleSave: (id: string) => void;
  onStartDiscussion: (item: LiveFetchedItem) => void;
}) {
  return (
    <article
      dir="rtl"
      className="rounded-3xl bg-white dark:bg-[#16191d] border border-neutral-200/75 dark:border-white/10 shadow-[0_2px_16px_-4px_rgba(15,23,42,0.08)] overflow-hidden"
    >
      <div className="px-4 pt-3.5 pb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <UserAvatar src={meme.authorAvatar} name={meme.authorName} size="sm" />
          <div className="min-w-0 text-right">
            <div className="text-[13.5px] font-bold text-neutral-950 dark:text-white truncate">
              {meme.authorName}
            </div>
            <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400 truncate">
              {meme.roomTitleHe} · {meme.authorCity} · לפני {meme.minutesAgo} דק׳
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 pb-2.5 space-y-1 text-right">
        <h3 className="text-[16px] sm:text-[17px] font-bold text-neutral-950 dark:text-white leading-snug">
          {meme.captionHe}
        </h3>
        <p className="text-[13.5px] text-neutral-600 dark:text-neutral-300 leading-snug">
          {meme.punchlineHe}
        </p>
      </div>

      <div className="px-3 pb-2.5">
        <div className="relative rounded-2xl overflow-hidden bg-neutral-950 aspect-[16/10]">
          <img
            src={meme.imageUrl}
            alt={meme.captionHe}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="mx-4 py-2 border-t border-neutral-200/70 dark:border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleLike(meme.id)}
            aria-pressed={liked}
            className={`min-h-[40px] px-3 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors active:scale-95 cursor-pointer ${
              liked
                ? 'bg-rose-500/15 text-rose-500 dark:text-rose-400'
                : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/[0.08]'
            }`}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
            <span className="tabular-nums">{meme.likesBase + (liked ? 1 : 0)}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(meme.id)}
            aria-pressed={saved}
            className={`min-h-[40px] px-3 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors active:scale-95 cursor-pointer ${
              saved
                ? 'text-[var(--theme-accent-text)] bg-[var(--theme-accent-soft)]'
                : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/[0.08]'
            }`}
          >
            {saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            <span>{saved ? 'נשמר' : 'שמור'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            onStartDiscussion({
              id: meme.id,
              sourceId: 'israel_rss',
              category: 'israel_news',
              categoryLabelHe: 'מימים',
              sourceLabelHe: meme.roomTitleHe,
              accentHex: meme.accentHex,
              title: meme.captionHe,
              summary: meme.punchlineHe,
              url: '',
              publishedAt: new Date(Date.now() - meme.minutesAgo * 60_000).toISOString(),
              isRtl: true,
              metaBadge: `${meme.authorName} · ${meme.authorCity}`,
            })
          }
          className="min-h-[40px] px-3.5 rounded-full hover:bg-neutral-100 dark:hover:bg-white/[0.08] text-[12.5px] font-semibold text-neutral-700 dark:text-neutral-200 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <MessageCircle className="w-4 h-4" />
          <span>הגב</span>
        </button>
      </div>
    </article>
  );
}

function FastSpicyQuoteCard({
  item,
  reaction,
  onToggleReaction,
  onStartDiscussion,
}: {
  item: FastFeedQuoteItem;
  reaction?: 'up' | 'wow';
  onToggleReaction: (id: string, kind: 'up' | 'wow') => void;
  onStartDiscussion: (item: LiveFetchedItem) => void;
}) {
  return (
    <article
      dir="rtl"
      className="rounded-3xl bg-gradient-to-br from-slate-900 via-[#12201b] to-[#171821] text-white border border-white/12 shadow-[0_6px_24px_-8px_rgba(0,0,0,0.45)] p-4 sm:p-5 space-y-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <UserAvatar src={item.authorAvatar} name={item.authorName} size="sm" />
          <div className="min-w-0 text-right">
            <div className="text-[13.5px] font-bold text-white truncate">{item.authorName}</div>
            <div className="text-[11.5px] text-slate-300/80 truncate">
              {item.roomTitleHe} · {item.authorCity} · לפני {item.minutesAgo} דק׳
            </div>
          </div>
        </div>
        <span className="text-[11.5px] font-semibold text-amber-300 shrink-0">{item.tagHe}</span>
      </div>

      <p className="text-[17px] sm:text-[19px] font-bold leading-relaxed text-white text-right">
        ״{item.quoteHe}״
      </p>

      <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleReaction(item.id, 'up')}
            aria-pressed={reaction === 'up'}
            className={`min-h-[40px] px-3 rounded-full text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors active:scale-95 cursor-pointer ${
              reaction === 'up'
                ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                : 'bg-white/[0.07] text-slate-100 hover:bg-white/[0.13]'
            }`}
          >
            <span aria-hidden="true">🔥</span>
            <span>מדויק</span>
            <span className="tabular-nums opacity-85">
              {item.agreeBase + (reaction === 'up' ? 1 : 0)}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onToggleReaction(item.id, 'wow')}
            aria-pressed={reaction === 'wow'}
            className={`min-h-[40px] px-3 rounded-full text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors active:scale-95 cursor-pointer ${
              reaction === 'wow'
                ? 'bg-rose-500/25 text-rose-200 border border-rose-400/40'
                : 'bg-white/[0.07] text-slate-100 hover:bg-white/[0.13]'
            }`}
          >
            <span aria-hidden="true">🌶️</span>
            <span>חריף</span>
            <span className="tabular-nums opacity-85">
              {item.spicyBase + (reaction === 'wow' ? 1 : 0)}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            onStartDiscussion({
              id: item.id,
              sourceId: 'israel_rss',
              category: 'israel_news',
              categoryLabelHe: item.tagHe,
              sourceLabelHe: item.roomTitleHe,
              accentHex: item.accentHex,
              title: item.quoteHe,
              summary: `${item.authorName} (${item.authorCity}) פתח/ה דיון חם — מה דעתכם?`,
              url: '',
              publishedAt: new Date(Date.now() - item.minutesAgo * 60_000).toISOString(),
              isRtl: true,
              metaBadge: `${item.authorName} · ${item.authorCity}`,
            })
          }
          className="min-h-[40px] px-3 rounded-full bg-white/[0.07] hover:bg-white/[0.14] text-[12.5px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
        >
          <MessageCircle className="w-4 h-4" />
          <span>תגובה</span>
        </button>
      </div>
    </article>
  );
}

export function MultiSourceLiveFeed({
  communityPostsCount = 0,
  userLocale,
  userTimeZone,
  currentUserName = 'אורח/ת',
  currentUserAvatar = '',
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
  const [fastPollVotes, setFastPollVotes] = useState<Record<string, string>>({});
  const [inlineReplies, setInlineReplies] = useState<Record<string, InlineReplyItem[]>>(() =>
    loadInlineReplies(),
  );
  const dailyNuggets = useDailyFeedNuggets();

  const handleVoteFastPoll = useCallback((pollId: string, optionId: string) => {
    setFastPollVotes((prev) => ({ ...prev, [pollId]: optionId }));
  }, []);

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

  const handleAddInlineReply = useCallback(
    (cardId: string, text: string) => {
      setInlineReplies((prev) => {
        const nextList: InlineReplyItem[] = [
          ...(prev[cardId] || []),
          {
            id: `r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            authorName: currentUserName,
            authorAvatar: currentUserAvatar,
            text,
            createdAtMs: Date.now(),
          },
        ].slice(-20);
        const next = { ...prev, [cardId]: nextList };
        saveInlineReplies(next);
        return next;
      });
    },
    [currentUserName, currentUserAvatar],
  );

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
      | { kind: 'comedy_card'; id: string; card: CuratedComedyPodcastCard }
      | { kind: 'fast_poll'; id: string; poll: FastFeedPollItem }
      | { kind: 'fast_meme'; id: string; meme: FastFeedMemeItem }
      | { kind: 'fast_quote'; id: string; quote: FastFeedQuoteItem };

    const entries: InterleavedEntry[] = [];
    const live = filteredItems;
    let seedIdx = 0;
    let comedyIdx = 0;
    let pollIdx = 0;
    let memeIdx = 0;
    let quoteIdx = 0;

    // Entertainment-first opening rhythm: visual snippet -> 1-tap poll -> meme card -> spicy quote
    if (CURATED_COMEDY_PODCAST_CARDS[comedyIdx]) {
      const c = CURATED_COMEDY_PODCAST_CARDS[comedyIdx++];
      entries.push({ kind: 'comedy_card', id: c.id, card: c });
    }
    if (FAST_FEED_POLLS[pollIdx]) {
      const p = FAST_FEED_POLLS[pollIdx++];
      entries.push({ kind: 'fast_poll', id: p.id, poll: p });
    }
    if (FAST_FEED_MEMES[memeIdx]) {
      const m = FAST_FEED_MEMES[memeIdx++];
      entries.push({ kind: 'fast_meme', id: m.id, meme: m });
    }
    if (FAST_FEED_QUOTES[quoteIdx]) {
      const q = FAST_FEED_QUOTES[quoteIdx++];
      entries.push({ kind: 'fast_quote', id: q.id, quote: q });
    }

    for (let i = 0; i < live.length; i += 1) {
      const liveItem = live[i];
      entries.push({ kind: 'live', id: liveItem.id, item: liveItem });

      const slot = i % 5;
      if (slot === 0 && comedyIdx < CURATED_COMEDY_PODCAST_CARDS.length) {
        const card = CURATED_COMEDY_PODCAST_CARDS[comedyIdx++];
        entries.push({ kind: 'comedy_card', id: card.id, card });
      } else if (slot === 1 && pollIdx < FAST_FEED_POLLS.length) {
        const poll = FAST_FEED_POLLS[pollIdx++];
        entries.push({ kind: 'fast_poll', id: poll.id, poll });
      } else if (slot === 2 && memeIdx < FAST_FEED_MEMES.length) {
        const meme = FAST_FEED_MEMES[memeIdx++];
        entries.push({ kind: 'fast_meme', id: meme.id, meme });
      } else if (slot === 3 && quoteIdx < FAST_FEED_QUOTES.length) {
        const quote = FAST_FEED_QUOTES[quoteIdx++];
        entries.push({ kind: 'fast_quote', id: quote.id, quote });
      } else if (seedIdx < STARTER_COMMUNITY_POSTS.length) {
        const post = STARTER_COMMUNITY_POSTS[seedIdx++];
        entries.push({ kind: 'seed_post', id: post.id, post });
      }
    }

    while (
      comedyIdx < CURATED_COMEDY_PODCAST_CARDS.length ||
      pollIdx < FAST_FEED_POLLS.length ||
      memeIdx < FAST_FEED_MEMES.length ||
      quoteIdx < FAST_FEED_QUOTES.length ||
      seedIdx < STARTER_COMMUNITY_POSTS.length
    ) {
      if (pollIdx < FAST_FEED_POLLS.length) {
        const poll = FAST_FEED_POLLS[pollIdx++];
        entries.push({ kind: 'fast_poll', id: poll.id, poll });
      }
      if (memeIdx < FAST_FEED_MEMES.length) {
        const meme = FAST_FEED_MEMES[memeIdx++];
        entries.push({ kind: 'fast_meme', id: meme.id, meme });
      }
      if (quoteIdx < FAST_FEED_QUOTES.length) {
        const quote = FAST_FEED_QUOTES[quoteIdx++];
        entries.push({ kind: 'fast_quote', id: quote.id, quote });
      }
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
      all:
        all.length +
        STARTER_COMMUNITY_POSTS.length +
        CURATED_COMEDY_PODCAST_CARDS.length +
        FAST_FEED_POLLS.length +
        FAST_FEED_MEMES.length +
        FAST_FEED_QUOTES.length,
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
      {/* Sleek Single-Line Horizontal Scrollable Live Feed Strip (Zero Bulky Box, Feed Starts Immediately) */}
      <div className="flex items-center gap-1.5 px-0.5">
        <div
          role="tablist"
          aria-label="סינון לפי מקור מידע חי"
          className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar whitespace-nowrap py-0.5"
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
                className={`h-8 px-3 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'theme-accent-btn font-bold shadow-xs'
                    : 'bg-white/90 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-white/10 hover:border-[var(--theme-accent)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.labelHe}</span>
                {count > 0 && (
                  <span className="text-[10.5px] font-bold tabular-nums opacity-75">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => void loadFeed(true)}
          disabled={refreshing}
          title="רענן פיד חי"
          aria-label="רענן פיד חי"
          className="w-8 h-8 rounded-full bg-white/90 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 hover:border-[var(--theme-accent)] text-slate-700 dark:text-slate-200 inline-flex items-center justify-center shrink-0 transition-colors disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
        </button>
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
                        replies={inlineReplies[entry.item.id] || []}
                        currentUserName={currentUserName}
                        currentUserAvatar={currentUserAvatar}
                        onToggleReaction={toggleStoryReaction}
                        onToggleSave={toggleSaveStory}
                        onAddReply={handleAddInlineReply}
                        onStartDiscussion={onStartDiscussion}
                      />
                    ) : entry.kind === 'comedy_card' ? (
                      <CuratedComedyPodcastFeedCard
                        card={entry.card}
                        reaction={storyReactions[entry.card.id]}
                        saved={Boolean(savedStoryIds[entry.card.id])}
                        replies={inlineReplies[entry.card.id] || []}
                        currentUserName={currentUserName}
                        currentUserAvatar={currentUserAvatar}
                        onToggleReaction={toggleStoryReaction}
                        onToggleSave={toggleSaveStory}
                        onAddReply={handleAddInlineReply}
                        onStartDiscussion={onStartDiscussion}
                      />
                    ) : entry.kind === 'fast_poll' ? (
                      <FastPollCard
                        poll={entry.poll}
                        selectedOptionId={fastPollVotes[entry.poll.id]}
                        onVote={handleVoteFastPoll}
                      />
                    ) : entry.kind === 'fast_meme' ? (
                      <FastMemePhotoCard
                        meme={entry.meme}
                        liked={Boolean(likedSeedIds[entry.meme.id])}
                        saved={Boolean(savedStoryIds[entry.meme.id])}
                        onToggleLike={toggleSeedLike}
                        onToggleSave={toggleSaveStory}
                        onStartDiscussion={onStartDiscussion}
                      />
                    ) : entry.kind === 'fast_quote' ? (
                      <FastSpicyQuoteCard
                        item={entry.quote}
                        reaction={storyReactions[entry.quote.id]}
                        onToggleReaction={toggleStoryReaction}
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
                      replies={inlineReplies[item.id] || []}
                      currentUserName={currentUserName}
                      currentUserAvatar={currentUserAvatar}
                      onToggleReaction={toggleStoryReaction}
                      onToggleSave={toggleSaveStory}
                      onAddReply={handleAddInlineReply}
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
