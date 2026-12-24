import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Headphones,
  Heart,
  MessageCircle,
  Play,
  Send,
  Share2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useMediaPlayerContext } from '../contexts/MediaPlayerContext';
import { SYSTEM_SIMULATED_PROFILES_50 } from '../data/systemProfiles50';
import type { PublicProfile } from '../types/portal';
import { claimMediaFocus, parseZeroApiMediaUrl } from '../utils/zeroApiMedia';
import { UserAvatar } from './PortalLogo';

export interface VerticalReelItem {
  id: string;
  categoryHe: string;
  durationOrLive: string;
  isLive?: boolean;
  creatorUid: string;
  creatorName: string;
  creatorInitials: string;
  viewsLabel: string;
  titleHe: string;
  captionHe: string;
  likesBase: number;
  mediaUrl: string;
  posterImage: string;
}

interface ReelLiveComment {
  id: string;
  authorUid: string;
  authorName: string;
  authorAvatar: string;
  authorCity: string;
  text: string;
  createdAtMs: number;
  likes: number;
  isUser?: boolean;
}

interface VerticalReelsViewerModalProps {
  reels: readonly VerticalReelItem[];
  initialIndex: number;
  likedIds: string[];
  savedIds: string[];
  currentUserName?: string;
  currentUserAvatar?: string;
  onClose: () => void;
  onToggleLike: (id: string) => void;
  onToggleSave: (id: string) => void;
  onShareReel: (reel: VerticalReelItem) => void;
  onPlayInBackgroundDock: (reel: VerticalReelItem) => void;
  onOpenProfilePeek?: (profile: PublicProfile) => void;
  onCommentXp?: (labelHe: string) => void;
}

const REEL_COMMENTS_STORAGE_KEY = 'chatfxp-reel-comments-v1';

const LIVE_COMMENT_TEMPLATES_BY_CATEGORY: Record<string, readonly string[]> = {
  'הומור וסטנדאפ': [
    'חחח מתתי 😂 בדיוק מה שקרה לי בשישי האחרון ליד דיזנגוף!',
    'מי עוד שמע את זה בקול רם באוטובוס והתפקע? 🔥',
    'תזמון קומי של 10/10, שולח ישר לקבוצת החברים',
    'אין על סטנדאפ ישראלי טוב בסוף יום עבודה 👏',
    'לגמרי מזדהה, תמיד "יש חניה סודית" ובסוף חונים ביפו 😅',
  ],
  'טיולים וטבע': [
    'וואו הצבע של המים פשוט מטורף 🌊 מי בא איתי בחודש הבא?',
    'עושה חשק לסגור כרטיס טיסה עכשיו ולהשאיר את הלפטופ בבית ✈️',
    'הסאונד של הטבע פה מרגיע ברמות, שמתי ברקע תוך כדי עבודה',
    'הייתי שם שנה שעברה בשקיעה — במציאות זה עוד יותר יפה! 😍',
    'תודה על ה-60 שניות האלו של שקט לנשמה ✨',
  ],
  'מוזיקה ומגה-מיקס': [
    'המעבר בדקה הזאת אש!! 🔥🔥🔥 העברתי לנגן הרקע',
    'פסקול מושלם לערב שישי לפני שיוצאים 🎧',
    'סוף סוף סט אפרו-האוס נקי בלי פרסומות באמצע',
    'וייב של מסיבת שקיעה על הגג בתל אביב 🎶',
    'מישהו יודע מה שם הטראק השני? חובה לפלייליסט!',
  ],
  'טכנולוגיה וגיקים': [
    'מטורף כמה מהר התחום הזה זז ב-2026 🚀',
    'בדקתי עכשיו ברדאר בפורטל — איזה פיצ׳ר גאוני!',
    'תוכן איכותי בעברית בלי מריחות, תענוג לצפות 👏',
    'שמרתי לצפייה חוזרת, יש פה טיפים זהב',
    'מי עוד עוקב אחרי כל שיגור בשידור חי? 🛰️',
  ],
  default: [
    'רילס ברמה גבוהה! שמרתי למועדפים 🔥',
    'אהבתי את האנרגיה כאן, תמשיכו להעלות עוד כאלה 🙌',
    'בדיוק מה שהייתי צריך לראות עכשיו 😄',
    'שיתפתי בפיד הראשי, כולם חייבים לראות את זה!',
    'וייב מעולה, איזה כיף שהרילס כאן בעברית ✨',
  ],
};

const USER_REPLY_RESPONSES = [
  'לגמרי מסכים איתך! 🙌',
  'חחח בדיוק מה שחשבתי כשצפיתי בזה 😂',
  'תגובה בול! שולח לך לייק על זה ❤️',
  'איזה כיף לראות אותך גם ברילס 🔥',
  'כןןן! הכי טוב שראיתי היום בפורטל ✨',
] as const;

function loadStoredReelComments(): Record<string, ReelLiveComment[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(REEL_COMMENTS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, ReelLiveComment[]>) : {};
  } catch {
    return {};
  }
}

function buildSeedCommentsForReel(reel: VerticalReelItem, reelIndex: number): ReelLiveComment[] {
  const bank =
    LIVE_COMMENT_TEMPLATES_BY_CATEGORY[reel.categoryHe] ||
    LIVE_COMMENT_TEMPLATES_BY_CATEGORY.default;
  const now = Date.now();
  return bank.slice(0, 4).map((text, idx) => {
    const profile =
      SYSTEM_SIMULATED_PROFILES_50[(reelIndex * 7 + idx * 5 + 3) % SYSTEM_SIMULATED_PROFILES_50.length];
    return {
      id: `seed-${reel.id}-${idx}`,
      authorUid: profile.uid,
      authorName: profile.displayName,
      authorAvatar: profile.avatarUrl,
      authorCity: profile.city,
      text,
      createdAtMs: now - (idx + 1) * 4 * 60_000,
      likes: 6 + ((reelIndex * 3 + idx * 7) % 29),
    };
  });
}

function formatShortMinutesAgo(ms: number): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60_000));
  if (diffMin < 1) return 'עכשיו';
  if (diffMin < 60) return `לפני ${diffMin} דק׳`;
  const hrs = Math.floor(diffMin / 60);
  return `לפני ${hrs} שע׳`;
}

export function VerticalReelsViewerModal({
  reels,
  initialIndex,
  likedIds,
  savedIds,
  currentUserName = 'את/ה',
  currentUserAvatar = '',
  onClose,
  onToggleLike,
  onToggleSave,
  onShareReel,
  onPlayInBackgroundDock,
  onOpenProfilePeek,
  onCommentXp,
}: VerticalReelsViewerModalProps) {
  const { pauseForExternalMedia } = useMediaPlayerContext();
  const [activeIndex, setActiveIndex] = useState(
    Math.max(0, Math.min(initialIndex, reels.length - 1)),
  );
  const [muted, setMuted] = useState(false);

  // Auto-pause ALL background audio (YouTube, 107.5 FM, Spotify, SomaFM, Ambient) when Reels viewer opens
  useEffect(() => {
    claimMediaFocus('vertical_reels_viewer_modal', 'youtube');
    pauseForExternalMedia();
    return () => {
      claimMediaFocus('', 'none');
    };
  }, [pauseForExternalMedia]);

  useEffect(() => {
    if (!muted) {
      claimMediaFocus('vertical_reels_viewer_modal', 'youtube');
      pauseForExternalMedia();
    }
  }, [muted, pauseForExternalMedia]);
  const [commentsOpenMobile, setCommentsOpenMobile] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [heartBurstNonce, setHeartBurstNonce] = useState(0);
  const [likedCommentIds, setLikedCommentIds] = useState<Set<string>>(() => new Set());
  const [userCommentsByReel, setUserCommentsByReel] =
    useState<Record<string, ReelLiveComment[]>>(loadStoredReelComments);
  const [liveIncomingByReel, setLiveIncomingByReel] = useState<Record<string, ReelLiveComment[]>>(
    {},
  );

  const [showShortcuts, setShowShortcuts] = useState(false);

  const touchStartYRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const sheetTouchYRef = useRef<number | null>(null);
  const wheelLockRef = useRef<number>(0);
  const commentsEndRef = useRef<HTMLDivElement | null>(null);
  const commentInputRef = useRef<HTMLInputElement | null>(null);

  const activeReel = reels[activeIndex] || reels[0];
  const isLiked = likedIds.includes(activeReel.id);
  const isSaved = savedIds.includes(activeReel.id);

  const creatorProfile = useMemo<PublicProfile | null>(() => {
    return (
      SYSTEM_SIMULATED_PROFILES_50.find(
        (p) => p.uid === activeReel.creatorUid || p.displayName === activeReel.creatorName,
      ) ||
      SYSTEM_SIMULATED_PROFILES_50[activeIndex % SYSTEM_SIMULATED_PROFILES_50.length] ||
      null
    );
  }, [activeReel, activeIndex]);

  const embedUrl = useMemo(() => {
    const parsed = parseZeroApiMediaUrl(activeReel.mediaUrl);
    if (!parsed) return null;
    const sep = parsed.embedUrl.includes('?') ? '&' : '?';
    return `${parsed.embedUrl}${sep}autoplay=1&mute=${muted ? 1 : 0}&playsinline=1&loop=1`;
  }, [activeReel.mediaUrl, muted]);

  const activeComments = useMemo(() => {
    const seeds = buildSeedCommentsForReel(activeReel, activeIndex);
    const live = liveIncomingByReel[activeReel.id] || [];
    const mine = userCommentsByReel[activeReel.id] || [];
    return [...seeds, ...live, ...mine].sort((a, b) => a.createdAtMs - b.createdAtMs);
  }, [activeReel, activeIndex, liveIncomingByReel, userCommentsByReel]);

  const goPrev = () => {
    setActiveIndex((i) => (i > 0 ? i - 1 : reels.length - 1));
  };

  const goNext = () => {
    setActiveIndex((i) => (i < reels.length - 1 ? i + 1 : 0));
  };

  // Keyboard navigation (Escape, ArrowUp/Down, J/K, M mute, L like, B/S save, C comments, ? hints)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (e.key === 'Escape') {
          target.blur();
        }
        return;
      }
      if (e.key === 'Escape') {
        if (showShortcuts) {
          setShowShortcuts(false);
          return;
        }
        if (commentsOpenMobile) {
          setCommentsOpenMobile(false);
          return;
        }
        onClose();
      } else if (e.key === 'ArrowDown' || e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        setActiveIndex((i) => (i < reels.length - 1 ? i + 1 : 0));
      } else if (e.key === 'ArrowUp' || e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        setActiveIndex((i) => (i > 0 ? i - 1 : reels.length - 1));
      } else if (e.key === 'm' || e.key === 'M') {
        setMuted((v) => !v);
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        if (!isLiked) onToggleLike(activeReel.id);
        setHeartBurstNonce((n) => n + 1);
      } else if (e.key === 'b' || e.key === 'B' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        onToggleSave(activeReel.id);
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        setCommentsOpenMobile(true);
        window.setTimeout(() => commentInputRef.current?.focus(), 60);
      } else if (e.key === '?') {
        e.preventDefault();
        setShowShortcuts((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, reels.length, activeReel.id, isLiked, onToggleLike, onToggleSave, showShortcuts, commentsOpenMobile]);

  // Ambient live comment trickle from the 50 active profiles while watching a Reel
  useEffect(() => {
    const reelId = activeReel.id;
    const category = activeReel.categoryHe;
    const timer = window.setInterval(() => {
      setLiveIncomingByReel((prev) => {
        const currentList = prev[reelId] || [];
        if (currentList.length >= 4) return prev;
        const bank =
          LIVE_COMMENT_TEMPLATES_BY_CATEGORY[category] ||
          LIVE_COMMENT_TEMPLATES_BY_CATEGORY.default;
        const pickProfile =
          SYSTEM_SIMULATED_PROFILES_50[
            (Math.floor(Date.now() / 1000) + currentList.length * 11) %
              SYSTEM_SIMULATED_PROFILES_50.length
          ];
        const text = bank[(currentList.length + 4) % bank.length];
        const fresh: ReelLiveComment = {
          id: `live-${reelId}-${Date.now()}`,
          authorUid: pickProfile.uid,
          authorName: pickProfile.displayName,
          authorAvatar: pickProfile.avatarUrl,
          authorCity: pickProfile.city,
          text,
          createdAtMs: Date.now(),
          likes: 1 + (currentList.length % 5),
        };
        return { ...prev, [reelId]: [...currentList, fresh] };
      });
    }, 9500);
    return () => window.clearInterval(timer);
  }, [activeReel.id, activeReel.categoryHe]);

  // Scroll comments smoothly when new user/live comments arrive
  useEffect(() => {
    commentsEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeComments.length, activeReel.id]);

  const triggerHeartBurst = () => {
    if (!isLiked) onToggleLike(activeReel.id);
    setHeartBurstNonce((n) => n + 1);
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    const text = commentDraft.trim();
    if (!text) return;
    const reelId = activeReel.id;
    const myComment: ReelLiveComment = {
      id: `user-${Date.now()}`,
      authorUid: 'self',
      authorName: currentUserName,
      authorAvatar: currentUserAvatar,
      authorCity: 'ישראל',
      text,
      createdAtMs: Date.now(),
      likes: 1,
      isUser: true,
    };

    setUserCommentsByReel((prev) => {
      const next = {
        ...prev,
        [reelId]: [...(prev[reelId] || []), myComment].slice(-25),
      };
      try {
        window.localStorage.setItem(REEL_COMMENTS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });

    setCommentDraft('');
    onCommentXp?.('תגובה חיה ברילס');

    // Warm Hebrew reply from one of the 50 active profiles shortly after commenting
    const replier =
      SYSTEM_SIMULATED_PROFILES_50[
        (activeIndex * 9 + text.length * 3) % SYSTEM_SIMULATED_PROFILES_50.length
      ];
    const replyText =
      USER_REPLY_RESPONSES[(text.length + activeIndex) % USER_REPLY_RESPONSES.length];

    window.setTimeout(() => {
      const firstWord = currentUserName.split(' ')[0] || '';
      const prefix = firstWord && firstWord !== 'את/ה' ? `@${firstWord} ` : '';
      const simReply: ReelLiveComment = {
        id: `sim-reply-${Date.now()}`,
        authorUid: replier.uid,
        authorName: replier.displayName,
        authorAvatar: replier.avatarUrl,
        authorCity: replier.city,
        text: `${prefix}${replyText}`,
        createdAtMs: Date.now(),
        likes: 2,
      };
      setLiveIncomingByReel((prev) => ({
        ...prev,
        [reelId]: [...(prev[reelId] || []), simReply],
      }));
    }, 1900);
  };

  const handlePeekByUid = (uid: string, name: string) => {
    if (!onOpenProfilePeek || uid === 'self') return;
    const found = SYSTEM_SIMULATED_PROFILES_50.find(
      (p) => p.uid === uid || p.displayName === name,
    );
    if (found) onOpenProfilePeek(found);
  };

  const handleWheelSwitch = (e: React.WheelEvent) => {
    const now = Date.now();
    if (now - wheelLockRef.current < 520) return;
    if (Math.abs(e.deltaY) < 42) return;
    wheelLockRef.current = now;
    if (e.deltaY > 0) goNext();
    else goPrev();
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startY = touchStartYRef.current;
    const startX = touchStartXRef.current;
    touchStartYRef.current = null;
    touchStartXRef.current = null;
    if (startY === null || startX === null) return;
    const endY = e.changedTouches[0]?.clientY ?? startY;
    const endX = e.changedTouches[0]?.clientX ?? startX;
    const dy = startY - endY;
    const dx = endX - startX;
    if (Math.abs(dy) >= Math.abs(dx) && Math.abs(dy) > 54) {
      if (dy > 0) goNext();
      else goPrev();
    } else if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 72) {
      if (dx < 0) {
        setCommentsOpenMobile(true);
      } else if (commentsOpenMobile) {
        setCommentsOpenMobile(false);
      } else {
        onClose();
      }
    }
  };

  const toggleCommentLike = (commentId: string) => {
    setLikedCommentIds((prev) => {
      const next = new Set(prev);
      if (next.has(commentId)) next.delete(commentId);
      else next.add(commentId);
      return next;
    });
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={`נגן רילס אנכי · ${activeReel.titleHe}`}
      className="fixed inset-0 z-50 bg-[#050d0a]/95 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 lg:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-full sm:h-[min(90vh,820px)] max-w-[1060px] flex items-stretch justify-center gap-4"
      >
        {/* Top-Left Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="סגור צפייה ברילס"
          className="absolute top-3 left-3 sm:-top-2 sm:-left-2 z-30 min-w-[44px] min-h-[44px] rounded-full bg-black/60 hover:bg-black/85 border border-white/15 text-white flex items-center justify-center transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Desktop Prev/Next Vertical Step Controls */}
        <div className="hidden lg:flex flex-col items-center justify-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={goPrev}
            aria-label="רילס קודם"
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <div className="text-[11px] font-mono tabular-nums text-emerald-200/80">
            {activeIndex + 1}/{reels.length}
          </div>
          <button
            type="button"
            onClick={goNext}
            aria-label="רילס הבא"
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>

        {/* ── 9:16 VERTICAL VIDEO STAGE ── */}
        <div
          onWheel={handleWheelSwitch}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onDoubleClick={triggerHeartBurst}
          className="relative w-full sm:w-auto sm:aspect-[9/16] h-full bg-[#06120e] sm:rounded-3xl overflow-hidden border-0 sm:border sm:border-white/15 shadow-2xl flex flex-col justify-between shrink-0"
        >
          {/* Video Poster Fallback + Auto-Playing Vertical Embed */}
          <img
            src={activeReel.posterImage}
            alt={activeReel.titleHe}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          {embedUrl && (
            <iframe
              key={`${activeReel.id}-${muted ? 'm' : 'u'}`}
              src={embedUrl}
              title={activeReel.titleHe}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 w-full h-full border-0 scale-[1.02]"
            />
          )}

          {/* Measured Top & Bottom Contrast Scrims */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/80 via-black/35 to-transparent z-10" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-60 bg-gradient-to-t from-black/90 via-black/50 to-transparent z-10" />

          {/* Floating Heart Burst Animation */}
          {heartBurstNonce > 0 && (
            <div
              key={heartBurstNonce}
              className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center animate-ping"
              style={{ animationIterationCount: 1, animationDuration: '520ms' }}
            >
              <Heart className="w-20 h-20 text-rose-500 fill-rose-500 drop-shadow-2xl" />
            </div>
          )}

          {/* Compact Keyboard Shortcuts Pill Overlay */}
          {showShortcuts && (
            <div className="absolute inset-x-4 top-16 z-30 rounded-2xl bg-black/85 backdrop-blur-md border border-white/15 p-3.5 text-[11px] text-white space-y-1.5 shadow-2xl">
              <div className="flex items-center justify-between font-bold text-[#e2b35b]">
                <span>קיצורי מקלדת ומחוות</span>
                <button type="button" onClick={() => setShowShortcuts(false)} className="text-white/70 hover:text-white">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-white/90">
                <span>↑/↓ או J/K — הבא/קודם</span>
                <span>L — לייק + לב</span>
                <span>B / S — שמירה</span>
                <span>M — השתקה</span>
                <span>C — תגובות</span>
                <span>החלקה לצד — תגובות/סגור</span>
              </div>
            </div>
          )}

          {/* Top Bar Inside Stage */}
          <div className="relative z-20 p-3.5 flex items-center justify-between gap-2 text-white">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="text-[#e2b35b]">{activeReel.categoryHe}</span>
              <span aria-hidden="true" className="opacity-60">
                ·
              </span>
              <span className="font-mono tabular-nums opacity-90">{activeReel.durationOrLive}</span>
              <span aria-hidden="true" className="opacity-60 sm:hidden">
                ·
              </span>
              <span className="font-mono tabular-nums opacity-80 sm:hidden">
                {activeIndex + 1}/{reels.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5 ml-11 sm:ml-0">
              <button
                type="button"
                onClick={() => setMuted((v) => !v)}
                aria-label={muted ? 'הפעל שמע' : 'השתק שמע'}
                className="min-w-[38px] min-h-[38px] rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center transition-colors"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => onPlayInBackgroundDock(activeReel)}
                title="המשך האזנה בנגן הרקע"
                className="h-[38px] px-3 rounded-full bg-black/55 hover:bg-black/80 text-[#e2b35b] text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Headphones className="w-3.5 h-3.5" />
                <span>ברקע</span>
              </button>
            </div>
          </div>

          {/* Right/Left Side Action Stack (TikTok Ergonomics — RTL left edge for thumb reach) */}
          <div className="absolute left-3 bottom-24 z-20 flex flex-col items-center gap-3 text-white">
            <button
              type="button"
              onClick={triggerHeartBurst}
              aria-label="אהבתי"
              className="flex flex-col items-center gap-0.5 group"
            >
              <span
                className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-sm transition-transform active:scale-90 ${
                  isLiked ? 'bg-rose-600 text-white' : 'bg-black/55 hover:bg-black/75 text-white'
                }`}
              >
                <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
              </span>
              <span className="text-[11px] font-mono tabular-nums font-bold drop-shadow">
                {(activeReel.likesBase + (isLiked ? 1 : 0)).toLocaleString('he-IL')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCommentsOpenMobile((v) => !v)}
              aria-label="תגובות חיות"
              className="flex flex-col items-center gap-0.5 lg:hidden"
            >
              <span className="w-11 h-11 rounded-full bg-black/55 hover:bg-black/75 flex items-center justify-center backdrop-blur-sm">
                <MessageCircle className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-mono tabular-nums font-bold drop-shadow">
                {activeComments.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(activeReel.id)}
              aria-label={isSaved ? 'הסר מהשמורים' : 'שמור רילס'}
              className="flex flex-col items-center gap-0.5"
            >
              <span
                className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-sm transition-colors ${
                  isSaved
                    ? 'bg-[#c79236] text-slate-950'
                    : 'bg-black/55 hover:bg-black/75 text-white'
                }`}
              >
                <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
              </span>
              <span className="text-[10px] font-semibold drop-shadow">
                {isSaved ? 'נשמר' : 'שמור'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onShareReel(activeReel)}
              aria-label="שתף לפיד"
              className="flex flex-col items-center gap-0.5"
            >
              <span className="w-11 h-11 rounded-full bg-black/55 hover:bg-black/75 flex items-center justify-center backdrop-blur-sm">
                <Share2 className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-semibold drop-shadow">שתף</span>
            </button>

            {/* Mobile Step Up / Down */}
            <div className="flex flex-col gap-1.5 pt-1 lg:hidden">
              <button
                type="button"
                onClick={goPrev}
                aria-label="רילס קודם"
                className="w-10 h-10 rounded-full bg-black/55 text-white flex items-center justify-center"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="רילס הבא"
                className="w-10 h-10 rounded-full bg-black/55 text-white flex items-center justify-center"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom Creator Info & Caption */}
          <div className="relative z-20 p-4 pl-16 space-y-2 text-white">
            <button
              type="button"
              onClick={() => {
                if (creatorProfile && onOpenProfilePeek) {
                  onOpenProfilePeek(creatorProfile);
                }
              }}
              className="flex items-center gap-2.5 text-right group"
            >
              <UserAvatar
                src={creatorProfile?.avatarUrl || ''}
                name={activeReel.creatorName}
                size="sm"
              />
              <div className="min-w-0">
                <div className="text-xs font-extrabold truncate group-hover:text-[#e2b35b] transition-colors">
                  {activeReel.creatorName}
                </div>
                <div className="text-[11px] text-emerald-100/85">
                  {activeReel.viewsLabel} · לחץ לפרופיל
                </div>
              </div>
            </button>

            <h2 className="font-display text-sm sm:text-base font-extrabold leading-snug line-clamp-2">
              {activeReel.titleHe}
            </h2>
            <p className="text-xs text-white/85 leading-relaxed line-clamp-2">
              {activeReel.captionHe}
            </p>
          </div>
        </div>

        {/* ── LIVE COMMENTS RAIL (Desktop Side Panel + Mobile Slide-Up Sheet) ── */}
        <aside
          aria-label="תגובות חיות לרילס"
          className={`${
            commentsOpenMobile
              ? 'fixed inset-x-0 bottom-0 h-[62vh] z-30 flex rounded-t-3xl'
              : 'hidden'
          } lg:static lg:flex lg:h-full lg:w-[380px] lg:rounded-3xl bg-white dark:bg-[#0b1b16] border border-[#e2e5dc] dark:border-[#1c352c] flex-col overflow-hidden shadow-2xl shrink-0`}
        >
          {/* Mobile Sheet Handle (swipe down to close) */}
          <div
            onTouchStart={(e) => {
              sheetTouchYRef.current = e.touches[0]?.clientY ?? null;
            }}
            onTouchEnd={(e) => {
              const start = sheetTouchYRef.current;
              sheetTouchYRef.current = null;
              if (start !== null && (e.changedTouches[0]?.clientY ?? start) - start > 55) {
                setCommentsOpenMobile(false);
              }
            }}
            className="lg:hidden pt-2.5 pb-1.5 flex justify-center touch-none cursor-grab"
          >
            <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
          </div>

          {/* Comments Header */}
          <div className="px-4 py-3 border-b border-[#e2e5dc] dark:border-[#1c352c] flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-extrabold text-slate-950 dark:text-white flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
                <span>תגובות חיות ({activeComments.length})</span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                חברי הקהילה מגיבים בזמן אמת · לחץ על שם לפרופיל
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCommentsOpenMobile(false)}
              aria-label="סגור תגובות"
              className="lg:hidden min-w-[36px] min-h-[36px] rounded-full hover:bg-slate-100 dark:hover:bg-[#132922] flex items-center justify-center text-slate-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Reel Playlist Quick Strip */}
          <div className="px-3 py-2 border-b border-[#ecefe8] dark:border-[#173028] flex items-center gap-1.5 overflow-x-auto bg-[#f7f8f4] dark:bg-[#091612]">
            {reels.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors ${
                  idx === activeIndex
                    ? 'theme-accent-btn'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-[#122820]'
                }`}
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{idx + 1}. {item.categoryHe}</span>
              </button>
            ))}
          </div>

          {/* Scrollable Live Comments List */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {activeComments.map((c) => {
              const likedC = likedCommentIds.has(c.id);
              return (
                <div key={c.id} className="flex items-start gap-2.5 text-xs">
                  <button
                    type="button"
                    disabled={c.isUser}
                    onClick={() => handlePeekByUid(c.authorUid, c.authorName)}
                    className={c.isUser ? 'shrink-0' : 'shrink-0 hover:opacity-85 transition-opacity'}
                  >
                    <UserAvatar src={c.authorAvatar} name={c.authorName} size="xs" />
                  </button>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <button
                        type="button"
                        disabled={c.isUser}
                        onClick={() => handlePeekByUid(c.authorUid, c.authorName)}
                        className={`font-bold truncate ${
                          c.isUser
                            ? 'text-[#0f5e43] dark:text-emerald-400'
                            : 'text-slate-900 dark:text-white hover:text-[#0f5e43] dark:hover:text-emerald-400 hover:underline'
                        }`}
                      >
                        {c.authorName}
                      </button>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatShortMinutesAgo(c.createdAtMs)}</span>
                    </div>
                    <p className="text-slate-800 dark:text-slate-200 leading-relaxed break-words">
                      {c.text}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCommentLike(c.id)}
                    aria-label="לייק לתגובה"
                    className={`shrink-0 pt-1 flex flex-col items-center gap-0.5 text-[10px] font-mono tabular-nums transition-colors ${
                      likedC ? 'text-rose-500 font-bold' : 'text-slate-400 hover:text-rose-500'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${likedC ? 'fill-current' : ''}`} />
                    <span>{c.likes + (likedC ? 1 : 0)}</span>
                  </button>
                </div>
              );
            })}
            <div ref={commentsEndRef} />
          </div>

          {/* Comment Composer */}
          <form
            onSubmit={handleSubmitComment}
            className="p-3 border-t border-[#e2e5dc] dark:border-[#1c352c] bg-[#f8f9f5] dark:bg-[#091612] flex items-center gap-2"
          >
            <input
              ref={commentInputRef}
              type="text"
              value={commentDraft}
              onChange={(e) => setCommentDraft(e.target.value)}
              placeholder="הוסף תגובה חיה לרילס..."
              maxLength={220}
              className="flex-1 h-10 px-3.5 rounded-xl bg-white dark:bg-[#10241e] border border-[#e2e5dc] dark:border-[#1c352c] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0f5e43]"
            />
            <button
              type="submit"
              disabled={!commentDraft.trim()}
              aria-label="שלח תגובה"
              className="h-10 px-3.5 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1 disabled:opacity-45 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>שלח</span>
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
