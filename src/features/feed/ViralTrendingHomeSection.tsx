import { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  Flame,
  Globe,
  MessageCircle,
  MessageSquarePlus,
  Play,
  Shuffle,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { PortalPost, SubsiteId } from '../../types/portal';
import {
  buildWeightedViralFeed,
  FEATURED_TRENDING_ROOMS,
  fetchTrendingMedia,
  readCachedTrendingMedia,
  TRENDING_MEDIA_CATEGORY_META,
  type FeaturedTrendingRoomSpec,
  type TrendingMediaItem,
} from '../../services/trendingMediaService';
import { getRoomLiveUserCount } from '../../lib/portalPulseAndDrops';
import { formatHebrewTimeAgo } from '../../utils/formatters';
import { UserAvatar } from '../../components/PortalLogo';

function sanitizePublicText(value?: string): string {
  return String(value || '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#8226;/g, '•')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

interface ViralTrendingHomeSectionProps {
  posts: readonly PortalPost[];
  userLocale?: string;
  userTimeZone?: string;
  onEnterTopicRoom: (roomId: string, roomTitleHe?: string) => void;
  onOpenForumCategory: (categoryHe: string) => void;
  onStartVideoDiscussion: (video: TrendingMediaItem) => void;
  onOpenPost: (post: PortalPost) => void;
  onSelectSubsite: (subsite: SubsiteId) => void;
}

/**
 * Viral Hebrew-only interleaved Home Feed section combining:
 * 1) Featured hot live chat rooms quick-jump strip & room cards
 * 2) Cached YouTube comedy/podcast/finance video cards with one-click "פתח דיון"
 * 3) Global Israeli community posts (LA, NYC, London, Berlin, Thailand, TLV)
 * Uses opaque semantic surfaces (zero backdrop-blur).
 */
export function ViralTrendingHomeSection({
  posts,
  userLocale,
  userTimeZone,
  onEnterTopicRoom,
  onOpenForumCategory,
  onStartVideoDiscussion,
  onOpenPost,
  onSelectSubsite,
}: ViralTrendingHomeSectionProps) {
  const [videos, setVideos] = useState<TrendingMediaItem[]>(() => readCachedTrendingMedia());
  const [shuffleSeed, setShuffleSeed] = useState<number>(() => Math.floor(Date.now() / 1000));
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchTrendingMedia(false).then((res) => {
      if (active && Array.isArray(res.items) && res.items.length > 0) {
        setVideos(res.items);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const viralFeed = useMemo(
    () =>
      buildWeightedViralFeed({
        rooms: FEATURED_TRENDING_ROOMS,
        videos,
        posts,
        shuffleSeed,
        maxItems: 14,
      }),
    [videos, posts, shuffleSeed],
  );

  const handleReshuffle = () => {
    setShuffleSeed((prev) => (prev * 1103515245 + 12345) & 0x7fffffff);
    setIsRefreshing(true);
    void fetchTrendingMedia(true)
      .then((res) => {
        if (Array.isArray(res.items) && res.items.length > 0) {
          setVideos(res.items);
        }
      })
      .finally(() => setIsRefreshing(false));
  };

  return (
    <section className="space-y-3" aria-label="חדרים חמים, סטנדאפ, פודקאסטים ופיד קהילה">
      {/* Compact Hot Rooms Quick-Jump Strip */}
      <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <Flame className="w-4 h-4 text-orange-500 shrink-0" />
            <h2 className="text-[13px] sm:text-sm font-extrabold text-[var(--text-primary)] truncate">
              חדרים חמים עכשיו
            </h2>
          </div>
          <button
            type="button"
            onClick={handleReshuffle}
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-[11px] font-bold border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer shrink-0"
          >
            <Shuffle className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>ערבב פיד</span>
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {FEATURED_TRENDING_ROOMS.map((room) => {
            const liveCount = getRoomLiveUserCount(room.roomId);
            return (
              <button
                key={room.roomId}
                type="button"
                onClick={() => onEnterTopicRoom(room.roomId, room.titleHe)}
                className="shrink-0 inline-flex items-center gap-2 h-8 px-3 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] hover:border-[var(--accent)] text-[12px] font-bold text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                <span>{room.shortLabelHe}</span>
                <span className="text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300">
                  {liveCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interleaved Viral Stream */}
      <div className="space-y-3">
        {viralFeed.map((card) => {
          if (card.kind === 'room') {
            return (
              <HotRoomFeedCard
                key={card.key}
                room={card.room}
                liveCount={card.liveCount}
                onEnter={() => onEnterTopicRoom(card.room.roomId, card.room.titleHe)}
                onOpenForum={() => onOpenForumCategory(card.room.forumCategoryHe)}
              />
            );
          }

          if (card.kind === 'video') {
            const video = card.video;
            const catMeta = TRENDING_MEDIA_CATEGORY_META[video.category];
            const isPlaying = playingVideoId === video.id;
            return (
              <article
                key={card.key}
                className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] overflow-hidden shadow-sm"
              >
                <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold shrink-0 ${catMeta.badgeClass}`}
                    >
                      {video.category === 'finance' ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : (
                        <Play className="w-3 h-3" />
                      )}
                      {catMeta.labelHe}
                    </span>
                    <span className="text-[11.5px] font-bold text-[var(--text-secondary)] truncate">
                      {sanitizePublicText(video.channelTitle)}
                    </span>
                  </div>
                  <span className="text-[10.5px] text-[var(--text-secondary)] shrink-0">
                    {formatHebrewTimeAgo(video.publishedAt, {
                      locale: userLocale,
                      timeZone: userTimeZone,
                    })}
                  </span>
                </div>

                <div className="px-4 pb-2.5">
                  <h3 className="text-[15px] sm:text-[16px] font-extrabold text-[var(--text-primary)] leading-snug break-words">
                    {sanitizePublicText(video.title)}
                  </h3>
                </div>

                <div className="relative w-full aspect-video bg-black overflow-hidden">
                  {isPlaying ? (
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?autoplay=1&rel=0`}
                      title={sanitizePublicText(video.title)}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPlayingVideoId(video.id)}
                      className="group relative block w-full h-full cursor-pointer"
                      aria-label={`נגן ${sanitizePublicText(video.title)}`}
                    >
                      <img
                        src={video.thumbnail}
                        alt={sanitizePublicText(video.title)}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                      <span className="absolute inset-0 bg-black/25 group-hover:bg-black/35 transition-colors flex items-center justify-center">
                        <span className="w-14 h-14 rounded-full bg-rose-600 text-white shadow-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                          <Play className="w-6 h-6 fill-current ms-0.5" />
                        </span>
                      </span>
                    </button>
                  )}
                </div>

                <div className="px-4 py-2.5 flex items-center justify-between gap-2 bg-[var(--surface-elevated)] border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => onStartVideoDiscussion(video)}
                    className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[var(--accent)] text-white text-[12px] font-bold hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>פתח דיון</span>
                  </button>

                  <a
                    href={video.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <span>צפה ביוטיוב</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </article>
            );
          }

          const post = card.post;
          const cleanTitle = sanitizePublicText(post.title);
          const cleanAuthor = sanitizePublicText(post.authorName) || 'חבר/ת קהילה';
          return (
            <article
              key={card.key}
              className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-4 shadow-sm space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserAvatar src={post.authorAvatar || ''} name={cleanAuthor} size="sm" />
                  <div className="min-w-0 text-right">
                    <div className="text-[12.5px] font-bold text-[var(--text-primary)] truncate">
                      {cleanAuthor}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1">
                      <span>{post.city || 'ישראלים בעולם'}</span>
                      <span aria-hidden="true">·</span>
                      <Globe className="w-3 h-3 inline opacity-75 shrink-0" />
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectSubsite(post.subsite)}
                  className="text-[11px] font-bold text-[var(--accent)] hover:underline shrink-0 cursor-pointer"
                >
                  {sanitizePublicText(post.category)}
                </button>
              </div>

              <button
                type="button"
                onClick={() => onOpenPost(post)}
                className="block w-full text-right cursor-pointer group"
              >
                <h3 className="text-[15px] font-extrabold text-[var(--text-primary)] group-hover:text-[var(--accent)] leading-snug transition-colors">
                  {cleanTitle}
                </h3>
                <p className="mt-1 text-[13px] text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                  {sanitizePublicText(post.body)}
                </p>
              </button>

              <div className="pt-1 flex items-center justify-between text-[11.5px] text-[var(--text-secondary)]">
                <button
                  type="button"
                  onClick={() => onOpenPost(post)}
                  className="inline-flex items-center gap-1 font-bold text-[var(--accent)] hover:underline cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{post.commentsCount || 0} תגובות · הצטרף לדיון</span>
                </button>
                <span>
                  {formatHebrewTimeAgo(post.createdAt, {
                    locale: userLocale,
                    timeZone: userTimeZone,
                  })}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function HotRoomFeedCard({
  room,
  liveCount,
  onEnter,
  onOpenForum,
}: {
  room: FeaturedTrendingRoomSpec;
  liveCount: number;
  onEnter: () => void;
  onOpenForum: () => void;
}) {
  return (
    <article
      className={`rounded-2xl bg-[var(--surface)] border border-[var(--border)] overflow-hidden shadow-sm`}
    >
      <div className={`p-4 bg-gradient-to-l ${room.accentGradient} space-y-2.5`}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-orange-500/15 text-orange-700 dark:text-orange-300 border border-orange-500/25">
                <Flame className="w-3 h-3" />
                {room.badgeHe}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                <Users className="w-3 h-3" />
                {liveCount} פעילים עכשיו
              </span>
            </div>
            <h3 className="text-[16px] sm:text-[17px] font-extrabold text-[var(--text-primary)]">
              {room.titleHe}
            </h3>
            <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">
              {room.subtitleHe}
            </p>
          </div>
        </div>

        {/* Starter conversation preview */}
        <div className="space-y-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] p-2.5">
          {room.starterMessages.slice(0, 2).map((msg, idx) => (
            <div key={idx} className="text-[12.5px] leading-snug text-[var(--text-primary)]">
              <span className="font-extrabold text-[var(--accent)]">{msg.senderName}: </span>
              <span>{msg.text}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onEnter}
            className="inline-flex items-center gap-1.5 h-8 px-4 rounded-full bg-[var(--accent)] text-white text-[12px] font-bold hover:opacity-90 transition-opacity cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>הצטרף לחדר החי</span>
          </button>
          <button
            type="button"
            onClick={onOpenForum}
            className="inline-flex items-center gap-1 h-8 px-3 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] text-[12px] font-bold hover:border-[var(--accent)] transition-colors cursor-pointer"
          >
            <span>לפורום</span>
          </button>
        </div>
      </div>
    </article>
  );
}
