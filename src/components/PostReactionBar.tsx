import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  Bookmark,
  Check,
  CornerDownLeft,
  Heart,
  Link2,
  MessageCircle,
  Send,
  Share2,
  ThumbsUp,
} from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { useChatContext } from '../contexts/ChatContext';
import { useSocialContext, type ReactionType } from '../contexts/SocialContext';
import { SYSTEM_SIMULATED_PROFILES_50 } from '../data/systemProfiles50';
import type { PortalPost, PublicProfile } from '../types/portal';
import { UserAvatar } from './PortalLogo';
import { PostViewStatsPill } from './PostViewStatsPill';

const REACTIONS: ReadonlyArray<{ id: ReactionType; emoji: string; labelHe: string }> = [
  { id: 'like', emoji: '👍', labelHe: 'לייק' },
  { id: 'love', emoji: '❤️', labelHe: 'אהבה' },
  { id: 'haha', emoji: '😂', labelHe: 'חהחה' },
  { id: 'wow', emoji: '😮', labelHe: 'וואו' },
  { id: 'applause', emoji: '👏', labelHe: 'כפיים' },
];

const INLINE_COMMENTS_STORAGE_KEY = 'chatfxp-inline-comments-v1';

export interface InlineCommentItem {
  id: string;
  parentId?: string | null;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  body: string;
  createdAtLabel: string;
  createdAtMs: number;
  likes: number;
  likedByMe?: boolean;
  source: 'firestore' | 'local' | 'community';
}

function isRealFirestorePostId(postId: string): boolean {
  return (
    Boolean(postId) &&
    !postId.startsWith('seed-') &&
    !postId.startsWith('sim-') &&
    !postId.startsWith('demo-') &&
    !postId.startsWith('editorial-') &&
    /^[a-zA-Z0-9_-]{4,128}$/.test(postId)
  );
}

function loadLocalCommentsForPost(postId: string): InlineCommentItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(INLINE_COMMENTS_STORAGE_KEY);
    if (!raw) return [];
    const map = JSON.parse(raw) as Record<string, InlineCommentItem[]>;
    return Array.isArray(map[postId]) ? map[postId] : [];
  } catch {
    return [];
  }
}

function saveLocalCommentsForPost(postId: string, items: InlineCommentItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(INLINE_COMMENTS_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, InlineCommentItem[]>) : {};
    map[postId] = items.slice(-40);
    window.localStorage.setItem(INLINE_COMMENTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function buildFallbackCommunityComments(post: PortalPost): InlineCommentItem[] {
  const hash = [...post.id].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const p1 = SYSTEM_SIMULATED_PROFILES_50[hash % SYSTEM_SIMULATED_PROFILES_50.length];
  const p2 = SYSTEM_SIMULATED_PROFILES_50[(hash + 7) % SYSTEM_SIMULATED_PROFILES_50.length];
  const p3 = SYSTEM_SIMULATED_PROFILES_50[(hash + 13) % SYSTEM_SIMULATED_PROFILES_50.length];

  const baseId = `comm-${post.id}`;
  return [
    {
      id: `${baseId}-1`,
      parentId: null,
      authorId: p1.uid,
      authorName: p1.displayName,
      authorAvatar: p1.avatarUrl,
      body: 'נקודה ממש טובה! בדיוק דיברנו על זה בקבוצה השבוע.',
      createdAtLabel: 'לפני 14 דק׳',
      createdAtMs: Date.now() - 14 * 60_000,
      likes: 4,
      source: 'community',
    },
    {
      id: `${baseId}-2`,
      parentId: `${baseId}-1`,
      authorId: p2.uid,
      authorName: p2.displayName,
      authorAvatar: p2.avatarUrl,
      body: 'לגמרי מסכים/ה איתך — שווה להמשיך לפתח את הדיון כאן.',
      createdAtLabel: 'לפני 8 דק׳',
      createdAtMs: Date.now() - 8 * 60_000,
      likes: 2,
      source: 'community',
    },
    {
      id: `${baseId}-3`,
      parentId: null,
      authorId: p3.uid,
      authorName: p3.displayName,
      authorAvatar: p3.avatarUrl,
      body: 'אהבתי את השיתוף, תודה שפרסמת!',
      createdAtLabel: 'לפני 4 דק׳',
      createdAtMs: Date.now() - 4 * 60_000,
      likes: 1,
      source: 'community',
    },
  ];
}

function parseReplyPrefix(body: string): { replyTo?: string; text: string } {
  const match = body.match(/^@([^\n:]{1,40}):\s*([\s\S]+)$/);
  if (!match) return { text: body };
  return { replyTo: match[1].trim(), text: match[2].trim() };
}

const QUICK_TALKBACK_REPLIES = [
  'מסכים/ה לגמרי',
  'נקודה מעולה!',
  'שווה לבדוק',
] as const;

interface PostReactionBarProps {
  post: PortalPost;
  isLikedFallback: boolean;
  isSignedIn?: boolean;
  currentUserProfile?: PublicProfile | null;
  onLikePost?: (postId: string) => void;
  onOpenPost: (post: PortalPost) => void;
  onSharePost?: (post: PortalPost) => void;
  onCommentAdded?: (postId: string) => void;
  onOpenProfilePeek?: (profile: PublicProfile) => void;
  onRequireLogin?: (reasonHe?: string) => void;
}

export function PostReactionBar({
  post,
  isLikedFallback,
  isSignedIn = true,
  currentUserProfile,
  onLikePost,
  onOpenPost,
  onSharePost,
  onCommentAdded,
  onOpenProfilePeek,
  onRequireLogin,
}: PostReactionBarProps) {
  const { postReactions, setPostReaction, isPostSaved, toggleSavePost } = useSocialContext();
  const { openDirectChat } = useChatContext();
  const [trayOpen, setTrayOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  // Inline Nested Comments state
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentSort, setCommentSort] = useState<'top' | 'newest'>('top');
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [firestoreComments, setFirestoreComments] = useState<InlineCommentItem[]>([]);
  const [localComments, setLocalComments] = useState<InlineCommentItem[]>(() =>
    loadLocalCommentsForPost(post.id),
  );
  const [draft, setDraft] = useState('');
  const [replyTarget, setReplyTarget] = useState<{ id: string; authorName: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedReaction = postReactions[post.id] || (isLikedFallback ? 'like' : null);
  const activeMeta = REACTIONS.find((r) => r.id === selectedReaction) || null;
  const saved = isPostSaved(post.id);
  const displayLikes = post.likesCount + (postReactions[post.id] && !isLikedFallback ? 1 : 0);

  const fallbackComments = useMemo(() => buildFallbackCommunityComments(post), [post]);

  const allComments = useMemo(() => {
    const base =
      firestoreComments.length > 0 ? firestoreComments : fallbackComments;
    const merged = [...base];
    const seenIds = new Set(merged.map((c) => c.id));
    for (const lc of localComments) {
      if (!seenIds.has(lc.id)) {
        merged.push(lc);
      }
    }
    return merged.sort((a, b) => a.createdAtMs - b.createdAtMs);
  }, [firestoreComments, fallbackComments, localComments]);

  const topLevelComments = useMemo(() => {
    const roots = allComments.filter((c) => !c.parentId);
    if (commentSort === 'newest') {
      return [...roots].sort((a, b) => b.createdAtMs - a.createdAtMs);
    }
    return [...roots].sort((a, b) => b.likes - a.likes || b.createdAtMs - a.createdAtMs);
  }, [allComments, commentSort]);

  const previewComment = topLevelComments[0] || null;

  const repliesByParent = useMemo(() => {
    const map = new Map<string, InlineCommentItem[]>();
    for (const c of allComments) {
      if (!c.parentId) continue;
      const list = map.get(c.parentId) || [];
      list.push(c);
      map.set(c.parentId, list);
    }
    return map;
  }, [allComments]);

  const displayCommentsCount = Math.max(
    post.commentsCount + localComments.length,
    allComments.length,
  );

  const fetchFirestoreComments = useCallback(async () => {
    if (!auth.currentUser || !isRealFirestorePostId(post.id)) return;
    setCommentsLoading(true);
    try {
      const q = query(
        collection(db, 'posts', post.id, 'comments'),
        orderBy('createdAt', 'asc'),
        limit(25),
      );
      const snap = await getDocs(q);
      const items: InlineCommentItem[] = [];
      snap.forEach((d) => {
        const data = d.data() as Record<string, unknown>;
        const rawBody = typeof data.body === 'string' ? data.body : '';
        const { replyTo, text } = parseReplyPrefix(rawBody);
        const ts = data.createdAt as { toMillis?: () => number } | undefined;
        const createdAtMs = typeof ts?.toMillis === 'function' ? ts.toMillis() : Date.now();
        // Match reply parent by author name if present
        const matchedParent = replyTo
          ? items.find((item) => !item.parentId && item.authorName === replyTo)?.id || null
          : null;
        items.push({
          id: d.id,
          parentId: matchedParent,
          authorId: typeof data.authorId === 'string' ? data.authorId : 'member',
          authorName: typeof data.authorName === 'string' ? data.authorName : 'חבר קהילה',
          authorAvatar: typeof data.authorAvatar === 'string' ? data.authorAvatar : '',
          body: text || rawBody,
          createdAtLabel: 'פורסם בקהילה',
          createdAtMs,
          likes: 0,
          source: 'firestore',
        });
      });
      setFirestoreComments(items);
    } catch (err) {
      // Hybrid fallback: keep UI smooth with community comments when offline or seeded
      handleFirestoreError(err, OperationType.LIST, `posts/${post.id}/comments`);
    } finally {
      setCommentsLoading(false);
    }
  }, [post.id]);

  useEffect(() => {
    if (commentsOpen) {
      void fetchFirestoreComments();
    }
  }, [commentsOpen, fetchFirestoreComments]);

  const syncReactionToFirestore = async (reaction: ReactionType | null) => {
    const uid = auth.currentUser?.uid;
    if (!uid || !auth.currentUser?.emailVerified || !reaction || !isRealFirestorePostId(post.id)) {
      return;
    }
    try {
      const mappedType: 'like' | 'flower' = reaction === 'applause' ? 'flower' : 'like';
      const batch = writeBatch(db);
      batch.set(doc(db, 'posts', post.id, 'reactions', uid), {
        postId: post.id,
        userId: uid,
        type: mappedType,
        voteIndex: -1,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'posts', post.id), {
        likesCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code && code !== 'already-exists' && code !== 'permission-denied') {
        handleFirestoreError(err, OperationType.WRITE, `posts/${post.id}/reactions/${uid}`);
      }
    }
  };

  const handleToggleCommentLike = (commentId: string) => {
    setLocalComments((prev) => {
      const exists = prev.some((c) => c.id === commentId);
      if (exists) {
        const next = prev.map((c) =>
          c.id === commentId
            ? { ...c, likedByMe: !c.likedByMe, likes: c.likedByMe ? Math.max(0, c.likes - 1) : c.likes + 1 }
            : c,
        );
        saveLocalCommentsForPost(post.id, next);
        return next;
      }
      return prev;
    });
    setFirestoreComments((prev) =>
      prev.map((c) =>
        c.id === commentId
          ? { ...c, likedByMe: !c.likedByMe, likes: c.likedByMe ? Math.max(0, c.likes - 1) : c.likes + 1 }
          : c,
      ),
    );
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean || submitting) return;

    const uid = auth.currentUser?.uid || currentUserProfile?.uid || 'guest-local';
    const authorName = (currentUserProfile?.displayName || auth.currentUser?.displayName || (isSignedIn ? 'את/ה' : 'חבר קהילה')).slice(0, 60);
    const authorAvatar = (currentUserProfile?.avatarUrl || auth.currentUser?.photoURL || '').slice(0, 500);
    const optimisticId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const parentId = replyTarget?.id || null;
    const storedBody = replyTarget ? `@${replyTarget.authorName}: ${clean}` : clean;

    const optimistic: InlineCommentItem = {
      id: optimisticId,
      parentId,
      authorId: uid,
      authorName,
      authorAvatar,
      body: clean,
      createdAtLabel: 'עכשיו',
      createdAtMs: Date.now(),
      likes: 0,
      likedByMe: false,
      source: 'local',
    };

    // Optimistic UI update + local persistence
    setLocalComments((prev) => {
      const next = [...prev, optimistic];
      saveLocalCommentsForPost(post.id, next);
      return next;
    });
    setDraft('');
    setReplyTarget(null);
    onCommentAdded?.(post.id);

    // Hybrid Firestore write when signed in & verified on a real Firestore post
    if (
      auth.currentUser &&
      auth.currentUser.emailVerified &&
      isRealFirestorePostId(post.id)
    ) {
      setSubmitting(true);
      try {
        const batch = writeBatch(db);
        const commentRef = doc(collection(db, 'posts', post.id, 'comments'));
        batch.set(commentRef, {
          postId: post.id,
          authorId: auth.currentUser.uid,
          authorName,
          authorAvatar,
          body: storedBody.slice(0, 1000),
          isAnonymous: false,
          createdAt: serverTimestamp(),
        });
        batch.update(doc(db, 'posts', post.id), {
          commentsCount: increment(1),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `posts/${post.id}/comments`);
      } finally {
        setSubmitting(false);
      }
    }
  };

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/?subsite=${encodeURIComponent(post.subsite)}&post=${encodeURIComponent(post.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
        setShareOpen(false);
      }, 1200);
    } catch {
      setShareOpen(false);
    }
  };

  const handleShareToDm = () => {
    const recipient = SYSTEM_SIMULATED_PROFILES_50.find((p) => p.isOnline) || SYSTEM_SIMULATED_PROFILES_50[0];
    openDirectChat({
      uid: recipient.uid,
      name: recipient.displayName,
      avatarUrl: recipient.avatarUrl,
      city: recipient.city,
      isOnline: recipient.isOnline,
      initialMessage: `שווה קריאה: "${post.title}"`,
    });
    setShareOpen(false);
  };

  return (
    <div className="border-t border-[#ecefe8] dark:border-[#193028]">
      {/* Subtle RTL Per-Post View Count & Country Breakdown Stat Row */}
      <div className="px-3 pt-1.5 pb-0.5 flex items-center justify-between gap-2">
        <PostViewStatsPill post={post} />
      </div>

      <div className="px-3.5 py-1.5 flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 relative">
        <div className="flex items-center gap-1">
          {/* Hoverable 5-Reaction Bar */}
          <div
            className="relative"
            onMouseEnter={() => setTrayOpen(true)}
            onMouseLeave={() => setTrayOpen(false)}
          >
            {trayOpen && (
              <div className="milk-glass-drawer absolute bottom-9 right-0 z-30 flex items-center gap-1 px-2 py-1 rounded-full border border-white/70 dark:border-emerald-200/20 shadow-xl">
                {REACTIONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      const next = selectedReaction === r.id ? null : r.id;
                      setPostReaction(post.id, next);
                      if (onLikePost) {
                        if (r.id === 'like' || (!selectedReaction && next)) onLikePost(post.id);
                      } else if (!selectedReaction && next) {
                        void syncReactionToFirestore(next);
                      }
                      setTrayOpen(false);
                    }}
                    title={r.labelHe}
                    aria-label={r.labelHe}
                    className="w-8 h-8 rounded-full hover:scale-125 transition-transform flex items-center justify-center text-base"
                  >
                    {r.emoji}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                const next = selectedReaction ? null : 'like';
                setPostReaction(post.id, next);
                if (onLikePost) {
                  onLikePost(post.id);
                } else if (next) {
                  void syncReactionToFirestore(next);
                }
              }}
              className={`h-8 px-2.5 rounded-xl inline-flex items-center gap-1.5 font-semibold transition-colors ${
                selectedReaction
                  ? 'text-[#0f5e43] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50'
                  : 'hover:bg-[#f2f4ef] dark:hover:bg-[#132922]'
              }`}
            >
              {activeMeta ? (
                <span className="text-sm leading-none">{activeMeta.emoji}</span>
              ) : (
                <ThumbsUp className="w-3.5 h-3.5" />
              )}
              <span className="font-mono tabular-nums">{displayLikes}</span>
              <span className="hidden sm:inline">{activeMeta ? activeMeta.labelHe : 'לייק'}</span>
            </button>
          </div>

          {/* Toggle Inline Nested Comments */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCommentsOpen((v) => !v);
            }}
            aria-expanded={commentsOpen}
            className={`h-8 px-2.5 rounded-xl inline-flex items-center gap-1.5 font-semibold transition-colors ${
              commentsOpen
                ? 'text-[#0f5e43] dark:text-emerald-300 bg-emerald-50/90 dark:bg-emerald-950/50'
                : 'hover:bg-[#f2f4ef] dark:hover:bg-[#132922]'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span className="font-mono tabular-nums">{displayCommentsCount}</span>
            <span className="hidden sm:inline">תגובות</span>
          </button>

          {/* Share Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShareOpen((v) => !v)}
              className="h-8 px-2.5 rounded-xl hover:bg-[#f2f4ef] dark:hover:bg-[#132922] inline-flex items-center gap-1.5 font-semibold transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">שתף</span>
            </button>

            {shareOpen && (
              <div className="milk-glass-drawer absolute bottom-9 right-0 z-30 w-44 rounded-xl border border-white/70 dark:border-emerald-200/20 shadow-xl p-1 space-y-0.5">
                <button
                  type="button"
                  onClick={handleShareToDm}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-right flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  <Send className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-300" />
                  <span>שלח בהודעה פרטית</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-right flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Link2 className="w-3.5 h-3.5" />}
                  <span>{copied ? 'הקישור הועתק!' : 'העתק קישור'}</span>
                </button>
                {onSharePost && (
                  <button
                    type="button"
                    onClick={() => {
                      onSharePost(post);
                      setShareOpen(false);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-right flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>שיתוף חיצוני</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleSavePost(post.id)}
            title={saved ? 'הסר מהמגירה שלי' : 'שמור למגירה שלי'}
            aria-label={saved ? 'הסר מהשמורים' : 'שמור למגירה שלי'}
            className={`h-8 w-8 rounded-xl flex items-center justify-center transition-colors ${
              saved
                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                : 'hover:bg-[#f2f4ef] dark:hover:bg-[#132922] text-slate-500'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => onOpenPost(post)}
            className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0f5e43] dark:hover:text-emerald-400 whitespace-nowrap"
          >
            פתח אשכול
          </button>
        </div>
      </div>

      {/* Quiet 1-Line Top Talkback Preview Strip (Collapsed State) */}
      {!commentsOpen && previewComment && (
        <button
          type="button"
          onClick={() => setCommentsOpen(true)}
          className="w-full px-3.5 py-2 border-t border-[#f0f3ed] dark:border-[#162b23] bg-[#fafbf9] dark:bg-[#091813]/70 hover:bg-[#f2f5ef] dark:hover:bg-[#0d2019] text-right flex items-center justify-between gap-2 transition-colors"
        >
          <div className="min-w-0 flex items-center gap-1.5 text-[11.5px] truncate">
            <span className="font-bold text-slate-800 dark:text-slate-100 shrink-0">
              {previewComment.authorName}:
            </span>
            <span className="text-slate-600 dark:text-slate-300 truncate">
              {previewComment.body}
            </span>
          </div>
          <span className="text-[11px] font-bold text-[#0f5e43] dark:text-emerald-400 whitespace-nowrap shrink-0">
            הצג {displayCommentsCount} תגובות
          </span>
        </button>
      )}

      {/* ── INLINE NESTED COMMENTS THREAD (Hybrid Firestore + Community Fallback) ── */}
      {commentsOpen && (
        <div
          dir="rtl"
          className="px-3.5 pb-3 pt-2 border-t border-[#ecefe8] dark:border-[#193028] bg-[#f7f9f5]/85 dark:bg-[#081611]/75 space-y-2.5"
        >
          {/* Thread Header & Sort Switcher */}
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-slate-700 dark:text-slate-200 font-mono tabular-nums">
              {displayCommentsCount} טוקבקים בשרשור
            </span>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white/80 dark:bg-[#0e211a] border border-[#e2e5dc] dark:border-[#1c352c]">
              <button
                type="button"
                onClick={() => setCommentSort('top')}
                className={`px-2 py-0.5 rounded-md font-bold transition-colors ${
                  commentSort === 'top'
                    ? 'bg-[#0f5e43] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                הכי מובילות
              </button>
              <button
                type="button"
                onClick={() => setCommentSort('newest')}
                className={`px-2 py-0.5 rounded-md font-bold transition-colors ${
                  commentSort === 'newest'
                    ? 'bg-[#0f5e43] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                הכי חדשות
              </button>
            </div>
          </div>

          {commentsLoading && (
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              טוען תגובות חיות...
            </div>
          )}

          <div className="space-y-2 max-h-[300px] overflow-y-auto no-scrollbar">
            {topLevelComments.map((comment, idx) => {
              const replies = repliesByParent.get(comment.id) || [];
              return (
                <div key={comment.id} className="space-y-1.5">
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const match = SYSTEM_SIMULATED_PROFILES_50.find(
                          (p) => p.uid === comment.authorId || p.displayName === comment.authorName,
                        );
                        if (match && onOpenProfilePeek) onOpenProfilePeek(match);
                      }}
                      className="shrink-0 mt-0.5"
                    >
                      <UserAvatar
                        src={comment.authorAvatar}
                        name={comment.authorName}
                        size="xs"
                      />
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="rounded-2xl rounded-tr-sm bg-white dark:bg-[#10241d] border border-[#e2e5dc] dark:border-[#1c352c] px-3 py-1.5 text-xs">
                        <span className="font-mono text-[10px] text-slate-400 ml-1.5 tabular-nums">
                          #{idx + 1}
                        </span>
                        <span className="font-bold text-slate-950 dark:text-white ml-1.5">
                          {comment.authorName}
                        </span>
                        <span className="text-slate-700 dark:text-slate-200 leading-relaxed break-words">
                          {comment.body}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 px-2 pt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                        <span>{comment.createdAtLabel}</span>
                        <button
                          type="button"
                          onClick={() => handleToggleCommentLike(comment.id)}
                          className={`font-semibold inline-flex items-center gap-0.5 hover:text-[#0f5e43] dark:hover:text-emerald-300 ${
                            comment.likedByMe ? 'text-rose-600 dark:text-rose-400' : ''
                          }`}
                        >
                          <Heart className={`w-2.5 h-2.5 ${comment.likedByMe ? 'fill-current' : ''}`} />
                          <span className="font-mono tabular-nums">{comment.likes > 0 ? comment.likes : 'אהבתי'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setReplyTarget({ id: comment.id, authorName: comment.authorName })}
                          className="font-semibold inline-flex items-center gap-0.5 hover:text-[#0f5e43] dark:hover:text-emerald-300"
                        >
                          <CornerDownLeft className="w-2.5 h-2.5" />
                          <span>הגב</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Nested Replies */}
                  {replies.length > 0 && (
                    <div className="mr-8 pr-2.5 border-r-2 border-emerald-500/25 space-y-1.5">
                      {replies.map((reply) => (
                        <div key={reply.id} className="flex items-start gap-2">
                          <UserAvatar
                            src={reply.authorAvatar}
                            name={reply.authorName}
                            size="xs"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="rounded-2xl rounded-tr-sm bg-white/90 dark:bg-[#0e2019] border border-[#e2e5dc]/80 dark:border-[#1c352c] px-2.5 py-1 text-[11.5px]">
                              <span className="font-bold text-slate-950 dark:text-white ml-1.5">
                                {reply.authorName}
                              </span>
                              <span className="text-slate-700 dark:text-slate-200 break-words">
                                {reply.body}
                              </span>
                            </div>
                            <div className="flex items-center gap-2.5 px-2 pt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                              <span>{reply.createdAtLabel}</span>
                              <button
                                type="button"
                                onClick={() => setReplyTarget({ id: comment.id, authorName: reply.authorName })}
                                className="font-semibold hover:text-[#0f5e43] dark:hover:text-emerald-300"
                              >
                                הגב
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Inline Comment / Reply Composer + Quick Reply Chips */}
          <form onSubmit={(e) => void handleSubmitComment(e)} className="space-y-1.5 pt-1">
            {replyTarget && (
              <div className="flex items-center justify-between text-[11px] px-2 py-1 rounded-lg bg-[#0f5e43]/10 dark:bg-emerald-500/15 text-[#0f5e43] dark:text-emerald-300">
                <span>משיב/ה ל-{replyTarget.authorName}</span>
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  className="font-bold hover:underline"
                >
                  ביטול
                </button>
              </div>
            )}
            {!draft && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {QUICK_TALKBACK_REPLIES.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDraft(preset)}
                    className="h-6.5 px-2 rounded-lg bg-white/85 dark:bg-[#10241d] border border-[#dfe5db] dark:border-[#1c352c] hover:border-[#0f5e43] text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 transition-colors"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2">
              <UserAvatar
                src={currentUserProfile?.avatarUrl || ''}
                name={currentUserProfile?.displayName || 'אורח'}
                size="xs"
              />
              <input
                type="text"
                maxLength={1000}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={
                  !isSignedIn
                    ? 'כתבו תגובה מהירה (התחברות מהירה בשליחה)...'
                    : replyTarget
                      ? `כתוב/י תשובה ל-${replyTarget.authorName}...`
                      : 'כתוב/י תגובה מהירה...'
                }
                className="flex-1 min-w-0 h-8.5 px-3 rounded-full bg-white dark:bg-[#10241d] border border-[#dce3d6] dark:border-[#1c352c] text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/35"
              />
              <button
                type="submit"
                disabled={!draft.trim() || submitting}
                aria-label={!isSignedIn ? 'התחבר ושלח תגובה' : 'שלח תגובה'}
                className="h-8.5 px-3 rounded-full theme-accent-btn text-xs font-bold inline-flex items-center gap-1 disabled:opacity-45 shrink-0 whitespace-nowrap"
              >
                <Send className="w-3 h-3" />
                <span className="hidden sm:inline">{!isSignedIn ? 'התחבר ושלח' : 'שלח'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
