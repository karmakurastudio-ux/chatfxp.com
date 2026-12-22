import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Clock,
  Flame,
  Heart,
  LayoutList,
  MessageSquare,
  Pin,
  Rows3,
  Send,
  Share2,
  ShieldCheck,
  Trash2,
  TrendingUp,
  UserRoundCheck,
  VenetianMask,
  Zap,
} from 'lucide-react';
import type {
  NativeSlotCard,
  PortalPost,
  PostComment,
  SubsiteId,
} from '../types/portal';
import type { UniversalSectionSpec } from '../config/sectionRegistry';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { extractSpotifyRefs, extractYouTubeMediaRefs } from '../utils/zeroApiMedia';
import type { SpeechLang } from '../utils/webSpeech';
import { UserAvatar } from './PortalLogo';
import { InlineZeroApiMediaStrip, RichContentRenderer } from './RichContentTools';
import { ListenTtsButton, VoiceMicButton } from './SpeechControls';
import { NativeCommunityCard } from './NativeCommunityCard';

export type StreamSortMode = 'hot' | 'rising' | 'trending' | 'latest';
export type StreamDensityMode = 'card' | 'compact';

export interface PersonaAliasState {
  enabled: boolean;
  aliasName: string;
}

interface UniversalSectionEngineProps {
  section: UniversalSectionSpec;
  posts: PortalPost[];
  commentsMap: Record<string, PostComment[]>;
  searchQuery: string;
  currentUid: string | null;
  likedPostIds: Set<string>;
  favoritePostIds: Set<string>;
  canModerate: boolean;
  hasAppliedModerator: boolean;
  personaAlias: PersonaAliasState;
  onChangePersonaAlias: (next: PersonaAliasState) => void;
  activeReaderPostId: string | null;
  onOpenReader: (post: PortalPost) => void;
  onCloseReader: () => void;
  onToggleLike: (postId: string) => void;
  onToggleFavorite: (postId: string) => void;
  onAddComment: (postId: string, text: string) => Promise<void>;
  onDeletePost: (postId: string, mode: 'author' | 'moderator') => Promise<void>;
  onTogglePinPost: (postId: string, currentPinned: boolean) => Promise<void>;
  onApplyModerator: (subsite: SubsiteId) => void;
  onRequireLogin: () => void;
  onOpenComposer: () => void;
  nativeSlotCard?: NativeSlotCard | null;
  canTrackNativeMetrics?: boolean;
}

const TEXT_SIZE_STORAGE_KEY = 'chatfxp-reader-font-size';

function loadReaderFontSize(): number {
  if (typeof window === 'undefined') return 17;
  try {
    const raw = Number(window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY));
    if (Number.isFinite(raw) && raw >= 14 && raw <= 26) return raw;
  } catch {
    // ignore
  }
  return 17;
}

function getTimestampMs(val: PortalPost['createdAt']): number {
  if (!val) return 0;
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof (val as { toMillis?: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function scoreHot(p: PortalPost, now: number): number {
  const ts = getTimestampMs(p.createdAt) || now;
  const ageHrs = Math.max(0.5, (now - ts) / 3600000);
  const engagement = p.likesCount * 2.5 + p.commentsCount * 3.5;
  return (p.isPinned ? 250 : 0) + (engagement + 4) / Math.pow(ageHrs + 2, 1.15);
}

function scoreRising(p: PortalPost, now: number): number {
  const ts = getTimestampMs(p.createdAt) || now;
  const ageHrs = Math.max(0.25, (now - ts) / 3600000);
  return (p.likesCount + p.commentsCount * 2 + 2) / Math.pow(ageHrs + 0.5, 1.6);
}

function scoreTrending(p: PortalPost): number {
  return p.commentsCount * 6 + p.likesCount * 4 + (p.isPinned ? 30 : 0);
}

export function UniversalSectionEngine({
  section,
  posts,
  commentsMap,
  searchQuery,
  currentUid,
  likedPostIds,
  favoritePostIds,
  canModerate,
  hasAppliedModerator,
  personaAlias,
  onChangePersonaAlias,
  activeReaderPostId,
  onOpenReader,
  onCloseReader,
  onToggleLike,
  onToggleFavorite,
  onAddComment,
  onDeletePost,
  onTogglePinPost,
  onApplyModerator,
  onRequireLogin,
  onOpenComposer,
  nativeSlotCard,
  canTrackNativeMetrics = false,
}: UniversalSectionEngineProps) {
  const [sortMode, setSortMode] = useState<StreamSortMode>('hot');
  const [density, setDensity] = useState<StreamDensityMode>('card');
  const [visibleCount, setVisibleCount] = useState<number>(20);
  const [aliasEditorOpen, setAliasEditorOpen] = useState<boolean>(false);
  const [aliasDraft, setAliasDraft] = useState<string>(personaAlias.aliasName);

  useEffect(() => {
    setVisibleCount(20);
  }, [section.id, sortMode]);

  useEffect(() => {
    setAliasDraft(personaAlias.aliasName);
  }, [personaAlias.aliasName]);

  const filteredAndSortedPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = Date.now();

    const matched = posts.filter((p) => {
      if (section.id === 'media') {
        const text = `${p.title}\n${p.body}\n${p.imageUrl || ''}`;
        const hasZeroApiMedia =
          extractSpotifyRefs(text).length > 0 || extractYouTubeMediaRefs(text).length > 0;
        if (!hasZeroApiMedia && !p.category.includes('Spotify') && !p.category.includes('YouTube')) {
          return false;
        }
      } else if (section.id !== 'home') {
        if (!section.matchedSubsites.includes(p.subsite)) return false;
      }

      if (q) {
        const hay = `${p.title} ${p.body} ${p.authorName} ${p.category} ${p.city || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...matched].sort((a, b) => {
      if (sortMode === 'latest') return getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt);
      if (sortMode === 'rising') return scoreRising(b, now) - scoreRising(a, now);
      if (sortMode === 'trending') return scoreTrending(b) - scoreTrending(a);
      return scoreHot(b, now) - scoreHot(a, now);
    });

    return sorted;
  }, [posts, section, searchQuery, sortMode]);

  const activeReaderPost = useMemo(
    () => (activeReaderPostId ? posts.find((p) => p.id === activeReaderPostId) || null : null),
    [posts, activeReaderPostId],
  );

  const visiblePosts = filteredAndSortedPosts.slice(0, visibleCount);

  return (
    <div className={`w-full ${section.isRetroDos ? 'font-mono' : ''}`}>
      {/* Slim Stream Control Strip — Icon-Only Sort Pills + Card/Compact Density Toggle */}
      <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/70 backdrop-blur-sm">
        <div className="flex items-center gap-1 min-w-0">
          <h1 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white truncate">
            {section.labelHe}
          </h1>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono tabular-nums hidden sm:inline">
            · {filteredAndSortedPosts.length}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Icon-only Sort Controls: 🔥 Hot, 📈 Rising, ⚡ Trending, 🕒 Latest */}
          <div
            role="tablist"
            aria-label="מיון זרם"
            className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
          >
            {(
              [
                { id: 'hot' as const, icon: Flame, label: 'חם (Hot)' },
                { id: 'rising' as const, icon: TrendingUp, label: 'עולה (Rising)' },
                { id: 'trending' as const, icon: Zap, label: 'טרנדי (Trending)' },
                { id: 'latest' as const, icon: Clock, label: 'חדש (Latest)' },
              ] as const
            ).map(({ id, icon: Icon, label }) => {
              const active = sortMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={label}
                  title={label}
                  onClick={() => setSortMode(id)}
                  className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${
                    active
                      ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>

          {/* Card / Compact Density Toggle */}
          <button
            type="button"
            onClick={() => setDensity((d) => (d === 'card' ? 'compact' : 'card'))}
            aria-label={density === 'card' ? 'תצוגה דחוסה' : 'תצוגת כרטיסים'}
            title={density === 'card' ? 'עבור לתצוגה דחוסה' : 'עבור לתצוגת כרטיסים'}
            className="h-9 w-9 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white flex items-center justify-center transition-colors"
          >
            {density === 'card' ? <Rows3 className="w-4 h-4" /> : <LayoutList className="w-4 h-4" />}
          </button>

          {/* Subtle Moderator Application Icon for logged-in members (preserves self-serve governance) */}
          {currentUid && !canModerate && section.id !== 'home' && (
            <button
              type="button"
              onClick={() => onApplyModerator(section.writeSubsite)}
              title={hasAppliedModerator ? 'בקשתך לניהול קהילה בטיפול' : 'בקשה לניהול קהילה'}
              aria-label="בקשה לניהול קהילה"
              className={`h-9 w-9 rounded-xl border flex items-center justify-center transition-colors ${
                hasAppliedModerator
                  ? 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                  : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Discreet Persona Alias Bar (strictly inside 18+ Dating & Nightlife section) */}
      {section.supportsPersonaAlias && (
        <div className="px-3 sm:px-4 py-2 border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50/90 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <VenetianMask className="w-4 h-4 text-slate-700 dark:text-slate-300 shrink-0" />
            <span className="text-slate-700 dark:text-slate-200 truncate">
              {personaAlias.enabled
                ? `כינוי בדוי פעיל: ${personaAlias.aliasName || 'אורח לילה'}`
                : 'מצב זהות רגיל (ניתן לעבור לכינוי בדוי)'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                onChangePersonaAlias({
                  enabled: !personaAlias.enabled,
                  aliasName: personaAlias.aliasName || 'אורח לילה',
                })
              }
              className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold transition-colors ${
                personaAlias.enabled
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {personaAlias.enabled ? 'כינוי פעיל' : 'הפעל כינוי'}
            </button>
            <button
              type="button"
              onClick={() => setAliasEditorOpen((v) => !v)}
              className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800"
            >
              ערוך
            </button>
          </div>

          {aliasEditorOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cleaned = aliasDraft.trim().slice(0, 28) || 'אורח לילה';
                onChangePersonaAlias({ enabled: true, aliasName: cleaned });
                setAliasEditorOpen(false);
              }}
              className="w-full flex items-center gap-1.5 pt-1"
            >
              <input
                type="text"
                maxLength={28}
                value={aliasDraft}
                onChange={(e) => setAliasDraft(e.target.value)}
                placeholder="בחר כינוי בדוי ללילה..."
                className="flex-1 h-8 px-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="h-8 px-3 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium inline-flex items-center gap-1"
              >
                <UserRoundCheck className="w-3.5 h-3.5" />
                שמור
              </button>
            </form>
          )}
        </div>
      )}

      {/* Stream Feed */}
      {visiblePosts.length === 0 ? (
        <div className="px-4 py-14 text-center space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {searchQuery
              ? `לא נמצאו תוצאות עבור "${searchQuery}" במתחם ${section.labelHe}.`
              : `עדיין אין פוסטים במתחם ${section.labelHe}.`}
          </p>
          <button
            type="button"
            onClick={onOpenComposer}
            className="h-10 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            פרסם ראשון במתחם
          </button>
        </div>
      ) : (
        <div className={density === 'compact' ? 'divide-y divide-slate-200/80 dark:divide-slate-800/80' : 'divide-y divide-slate-200/75 dark:divide-slate-800/75'}>
          {visiblePosts.map((post, idx) => {
            const isLiked = likedPostIds.has(post.id);
            const isFav = favoritePostIds.has(post.id);
            const liveComments = commentsMap[post.id] || [];
            const commentsCount = Math.max(post.commentsCount || 0, liveComments.length);
            const mediaText = `${post.body}\n${post.imageUrl || ''}`;
            const hasMediaEmbeds =
              extractSpotifyRefs(mediaText).length > 0 || extractYouTubeMediaRefs(mediaText).length > 0;

            return (
              <div key={post.id}>
                {/* Native adblock-resilient monetization card injected seamlessly into stream */}
                {idx === 3 && nativeSlotCard && (
                  <div className="px-3 sm:px-4 py-3 border-b border-slate-200/75 dark:border-slate-800/75">
                    <NativeCommunityCard
                      card={nativeSlotCard}
                      canTrackMetrics={canTrackNativeMetrics}
                    />
                  </div>
                )}

                <article
                  onClick={() => onOpenReader(post)}
                  className={`group cursor-pointer bg-white dark:bg-[#0b1120] hover:bg-slate-50/90 dark:hover:bg-slate-900/60 transition-colors ${
                    density === 'compact' ? 'px-3 sm:px-4 py-2.5' : 'px-3.5 sm:px-5 py-4'
                  }`}
                >
                  {/* Clean Unboxed Metadata Row (Zero-Pill Discipline) */}
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      {density === 'card' && (
                        <UserAvatar
                          src={post.authorAvatar}
                          name={post.authorName}
                          size="xs"
                        />
                      )}
                      {post.isPinned && (
                        <Pin className="w-3 h-3 text-slate-700 dark:text-slate-300 shrink-0" />
                      )}
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {post.authorName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{post.category}</span>
                      {post.city && (
                        <>
                          <span aria-hidden="true" className="hidden sm:inline">·</span>
                          <span className="hidden sm:inline truncate">{post.city}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums whitespace-nowrap">
                        {formatHebrewTimeAgo(post.createdAt)}
                      </span>
                    </div>

                    {/* Subtle TTS Listen Icon right on every story/song/thread */}
                    <div className="flex items-center gap-0.5 shrink-0">
                      <ListenTtsButton
                        itemId={post.id}
                        title={post.title}
                        text={post.body}
                        compact
                      />
                    </div>
                  </div>

                  {/* Title & Price */}
                  <div className="mt-1 flex items-baseline justify-between gap-3">
                    <h2
                      className={`font-semibold text-slate-950 dark:text-white leading-snug text-balance ${
                        density === 'compact' ? 'text-sm line-clamp-1' : 'text-[16px] sm:text-[17px] line-clamp-2'
                      }`}
                    >
                      {post.title}
                    </h2>
                    {typeof post.price === 'number' && post.price > 0 && (
                      <span className="text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
                        ₪{post.price.toLocaleString('he-IL')}
                      </span>
                    )}
                  </div>

                  {/* Body Excerpt & Media (Card Density) */}
                  {density === 'card' && (
                    <>
                      <p className="mt-1.5 text-[14px] leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-3 whitespace-pre-line">
                        {post.body}
                      </p>

                      {post.imageUrl && !hasMediaEmbeds && (
                        <div className="mt-2.5 overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 max-h-72">
                          <img
                            src={post.imageUrl}
                            alt={post.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full max-h-72 object-cover"
                          />
                        </div>
                      )}

                      {hasMediaEmbeds && (
                        <div className="mt-2.5" onClick={(e) => e.stopPropagation()}>
                          <InlineZeroApiMediaStrip text={mediaText} compact />
                        </div>
                      )}
                    </>
                  )}

                  {/* Clean Icon-First Action Footer */}
                  <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleLike(post.id);
                        }}
                        aria-label="אהבתי"
                        className={`inline-flex items-center gap-1 min-h-[32px] transition-colors ${
                          isLiked
                            ? 'text-slate-950 dark:text-white font-semibold'
                            : 'hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                        <span className="font-mono tabular-nums">{post.likesCount || 0}</span>
                      </button>

                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span className="font-mono tabular-nums">{commentsCount}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(post.id);
                        }}
                        aria-label={isFav ? 'הסר משמורים' : 'שמור לקריאה'}
                        className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${
                          isFav
                            ? 'text-slate-950 dark:text-white'
                            : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}

          {visibleCount < filteredAndSortedPosts.length && (
            <div className="py-4 text-center bg-white dark:bg-[#0b1120]">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 20)}
                className="h-10 px-5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
              >
                טען עוד ({filteredAndSortedPosts.length - visibleCount})
              </button>
            </div>
          )}
        </div>
      )}

      {/* VIEW (b): Full-Screen Distraction-Free Stage / Reader View (~95% pure content) */}
      {activeReaderPost && (
        <FullScreenReaderView
          post={activeReaderPost}
          section={section}
          comments={commentsMap[activeReaderPost.id] || []}
          currentUid={currentUid}
          isLiked={likedPostIds.has(activeReaderPost.id)}
          isFavorited={favoritePostIds.has(activeReaderPost.id)}
          canModerate={canModerate}
          onClose={onCloseReader}
          onToggleLike={() => onToggleLike(activeReaderPost.id)}
          onToggleFavorite={() => onToggleFavorite(activeReaderPost.id)}
          onAddComment={(text) => onAddComment(activeReaderPost.id, text)}
          onDeletePost={(mode) => onDeletePost(activeReaderPost.id, mode)}
          onTogglePin={() => onTogglePinPost(activeReaderPost.id, Boolean(activeReaderPost.isPinned))}
          onRequireLogin={onRequireLogin}
        />
      )}
    </div>
  );
}

/* ============================================================================
   Full-Screen Stage / Reader View (Adjustable A- / A+, TTS, Voice Comments)
   ============================================================================ */

interface FullScreenReaderViewProps {
  post: PortalPost;
  section: UniversalSectionSpec;
  comments: PostComment[];
  currentUid: string | null;
  isLiked: boolean;
  isFavorited: boolean;
  canModerate: boolean;
  onClose: () => void;
  onToggleLike: () => void;
  onToggleFavorite: () => void;
  onAddComment: (text: string) => Promise<void>;
  onDeletePost: (mode: 'author' | 'moderator') => Promise<void>;
  onTogglePin: () => Promise<void>;
  onRequireLogin: () => void;
}

function FullScreenReaderView({
  post,
  section,
  comments,
  currentUid,
  isLiked,
  isFavorited,
  canModerate,
  onClose,
  onToggleLike,
  onToggleFavorite,
  onAddComment,
  onDeletePost,
  onTogglePin,
  onRequireLogin,
}: FullScreenReaderViewProps) {
  const [fontSizePx, setFontSizePx] = useState<number>(() => loadReaderFontSize());
  const [barHidden, setBarHidden] = useState<boolean>(false);
  const [replyText, setReplyText] = useState<string>('');
  const [interimDictation, setInterimDictation] = useState<string>('');
  const [speechLang, setSpeechLang] = useState<SpeechLang>('he-IL');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lastScrollTopRef = useRef<number>(0);

  const isAuthor = Boolean(currentUid && post.authorId === currentUid);

  const adjustFontSize = (delta: number) => {
    setFontSizePx((prev) => {
      const next = Math.min(26, Math.max(14, prev + delta));
      try {
        window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleReaderScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const top = el.scrollTop;
    const delta = top - lastScrollTopRef.current;
    if (top > 48 && delta > 10) {
      setBarHidden(true);
    } else if (delta < -10 || top <= 20) {
      setBarHidden(false);
    }
    lastScrollTopRef.current = top;
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/?section=${section.id}&article=${encodeURIComponent(post.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: post.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      // ignore cancelled share
    }
  };

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireLogin();
      return;
    }
    const clean = replyText.trim();
    if (!clean || submitting) return;
    setSubmitting(true);
    try {
      await onAddComment(clean);
      setReplyText('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={post.title}
      ref={scrollContainerRef}
      onScroll={handleReaderScroll}
      className="fixed inset-0 z-40 overflow-y-auto bg-white dark:bg-[#090e1a] text-slate-900 dark:text-slate-100"
    >
      {/* Auto-Hiding Ultra-Slim Reader Control Bar */}
      <header
        className={`sticky top-0 z-20 h-12 px-2.5 sm:px-5 bg-white/92 dark:bg-[#090e1a]/92 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-2 transition-transform duration-200 ${
          barHidden ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="חזרה לזרם"
            className="h-9 w-9 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center shrink-0 transition-colors"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {section.labelHe} · {post.category}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Adjustable Text Size (A- / A+) */}
          <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => adjustFontSize(-2)}
              aria-label="הקטן גופן"
              title="הקטן טקסט (A-)"
              className="h-8 px-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
            >
              A-
            </button>
            <span className="w-px h-4 bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
            <button
              type="button"
              onClick={() => adjustFontSize(2)}
              aria-label="הגדל גופן"
              title="הגדל טקסט (A+)"
              className="h-8 px-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
            >
              A+
            </button>
          </div>

          {/* Listen Mode (TTS 🔊) */}
          <ListenTtsButton itemId={post.id} title={post.title} text={post.body} />

          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label={isFavorited ? 'הסר משמורים' : 'שמור'}
            className={`h-9 w-9 rounded-xl flex items-center justify-center transition-colors ${
              isFavorited
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isFavorited ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label="שתף קישור"
            title={copiedNotice ? 'הקישור הועתק' : 'שתף'}
            className="h-9 w-9 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
          >
            <Share2 className="w-4 h-4" />
          </button>

          {canModerate && (
            <button
              type="button"
              onClick={() => void onTogglePin()}
              aria-label={post.isPinned ? 'בטל נעיצה' : 'נעץ פוסט'}
              className={`h-9 w-9 rounded-xl flex items-center justify-center transition-colors ${
                post.isPinned
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Pin className="w-4 h-4" />
            </button>
          )}

          {(isAuthor || canModerate) && (
            <button
              type="button"
              onClick={async () => {
                await onDeletePost(isAuthor ? 'author' : 'moderator');
                onClose();
              }}
              aria-label="מחק פוסט"
              className="h-9 w-9 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Tap-to-reveal floating button when reader bar is auto-hidden */}
      {barHidden && (
        <button
          type="button"
          onClick={() => setBarHidden(false)}
          aria-label="הצג סרגל קריאה"
          className="fixed top-3 right-3 z-30 h-9 w-9 rounded-full bg-slate-900/75 dark:bg-slate-100/85 text-white dark:text-slate-900 backdrop-blur-md shadow-lg flex items-center justify-center"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      )}

      {/* Distraction-Free Reading Surface */}
      <div
        onClick={() => {
          if (barHidden) setBarHidden(false);
        }}
        className={`max-w-3xl mx-auto px-4 sm:px-8 pt-6 pb-32 ${
          section.isRetroDos ? 'font-mono' : ''
        }`}
      >
        <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
          <UserAvatar src={post.authorAvatar} name={post.authorName} size="sm" />
          <div className="min-w-0">
            <div className="font-semibold text-slate-900 dark:text-white truncate">
              {post.authorName}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] truncate">
              <span>{post.category}</span>
              {post.city && (
                <>
                  <span>·</span>
                  <span>{post.city}</span>
                </>
              )}
              <span>·</span>
              <span>{formatHebrewTimeAgo(post.createdAt)}</span>
            </div>
          </div>
        </div>

        <h1 className="mt-4 text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white leading-tight text-balance">
          {post.title}
        </h1>

        {typeof post.price === 'number' && post.price > 0 && (
          <div className="mt-2 text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
            ₪{post.price.toLocaleString('he-IL')}
          </div>
        )}

        {post.imageUrl && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
            <img
              src={post.imageUrl}
              alt={post.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[60vh] object-cover"
            />
          </div>
        )}

        {/* Body Content with Adjustable Font Size */}
        <div
          style={{ fontSize: `${fontSizePx}px`, lineHeight: section.isLiteraryStage ? 1.85 : 1.7 }}
          className="mt-6 text-slate-800 dark:text-slate-200 break-words"
        >
          <RichContentRenderer text={post.body} />
        </div>

        {/* Minimal Action Row */}
        <div className="mt-8 pt-4 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <button
              type="button"
              onClick={onToggleLike}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border transition-colors ${
                isLiked
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent font-semibold'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900'
              }`}
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
              <span className="font-mono tabular-nums">{post.likesCount || 0}</span>
            </button>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <MessageSquare className="w-4 h-4" />
              {comments.length}
            </span>
          </div>

          {copiedNotice && (
            <span className="text-xs text-slate-600 dark:text-slate-300">הקישור הועתק</span>
          )}
        </div>

        {/* Comments Thread with Voice Write (STT) */}
        <section className="mt-8 space-y-4" aria-label="תגובות">
          <form onSubmit={handleSubmitReply} className="space-y-2">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={currentUid ? 'כתוב תגובה או הכתב בקול...' : 'התחבר עם Google כדי להגיב'}
                className="flex-1 h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400/40"
              />
              <VoiceMicButton
                lang={speechLang}
                onToggleLang={() => setSpeechLang((l) => (l === 'he-IL' ? 'en-US' : 'he-IL'))}
                onFinalTranscript={(chunk) =>
                  setReplyText((prev) => `${prev ? `${prev} ` : ''}${chunk}`)
                }
                onInterimChange={setInterimDictation}
              />
              <button
                type="submit"
                disabled={submitting || (Boolean(currentUid) && !replyText.trim())}
                aria-label="שלח תגובה"
                className="h-11 w-11 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 disabled:opacity-40 flex items-center justify-center shrink-0 transition-opacity"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            {interimDictation && (
              <p className="text-xs text-slate-500 dark:text-slate-400 px-1">
                מאזין: {interimDictation}...
              </p>
            )}
          </form>

          {comments.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
              אין תגובות עדיין — היה הראשון להגיב.
            </p>
          ) : (
            <div className="divide-y divide-slate-200/75 dark:divide-slate-800/75">
              {comments.map((c) => (
                <div key={c.id} className="py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-2 min-w-0">
                      <UserAvatar src={c.authorAvatar} name={c.authorName} size="xs" />
                      <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {c.authorName}
                      </span>
                      <span>·</span>
                      <span className="tabular-nums">{formatHebrewTimeAgo(c.createdAt)}</span>
                    </div>
                    <ListenTtsButton
                      itemId={`comment-${c.id}`}
                      title={`תגובה מאת ${c.authorName}`}
                      text={c.body}
                      compact
                    />
                  </div>
                  <div className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                    <RichContentRenderer text={c.body} compact />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
