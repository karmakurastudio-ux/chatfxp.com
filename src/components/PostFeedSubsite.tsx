import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import { motion, useReducedMotion } from 'motion/react';
import { observePostInView } from '../lib/coreOsClient';
import { cleanDisplayText } from '../utils/cleanDisplayText';
import {
  ArrowBigDown,
  ArrowBigUp,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  AtSign,
  BarChart2,
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Eye,
  Film,
  Flame,
  Flower2,
  Hash,
  Heart,
  HelpCircle,
  Image as ImageIcon,
  LayoutList,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquare,
  PenLine,
  Pin,
  Plus,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Smile,
  Star,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  TrendingUp,
  Unlock,
  Upload,
  UserPlus,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { buildWhatsAppShareUrl, createFriendInviteLink } from '../utils/growthClient';
import { FeaturedHotRoomsStrip } from './FeaturedHotRoomsStrip';
import type { FeaturedHotRoom } from '../data/trendingSeed';
import type { RoomHubInitialPrefill } from './RoomHubSheetModal';
import { SEED_POST_COMMENTS } from '../data/portalSeed';
import { DailyNuggetCard } from './DailyNuggetCard';
import { useDailyFeedNuggets } from '../hooks/useDailyFeedNuggets';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  GENERATED_ASSETS,
  ISRAEL_CITIES,
  SUBSITES,
  VALIDATION_LIMITS,
  type NativeSlotCard,
  type PortalPost,
  type PostComment,
  type PostStat,
  type PostSubsiteId,
  type PublicProfile,
  type SubsiteId,
  type SystemPersona,
} from '../types/portal';
import { resolvePublicProfileForPeek } from '../utils/profileLookup';
import type { AuthorAnalyticsSummary } from '../hooks/usePostAnalytics';
import type { VoteDirection } from '../hooks/useUserStreak';
import type { UnifiedFeedSortMode } from '../config/interestsAndTravel';
import { PostAnalyticsBadge, UserPostStatsCard } from './PostAnalyticsBadge';
import { PostViewStatsPill } from './PostViewStatsPill';
import { NativeCommunityCard } from './NativeCommunityCard';
import {
  insertMentionIntoText,
  ProfileMentionPicker,
} from './ProfileMentionPicker';
import {
  distanceBetweenCitiesKm,
  formatHebrewTimeAgo,
  formatShekels,
} from '../utils/formatters';
import {
  compressImageFileToDataUrl,
  extractYouTubeRefs,
  parseRichMediaContent,
  resolveLocalImageSrc,
  saveLocalPhoto,
} from '../utils/richContent';
import { ResilientMedia, UserAvatar } from './PortalLogo';
import {
  EmojiPickerPopover,
  GifPickerPopover,
  LazyGifQuickBar,
  RichContentRenderer,
  RichTextToolbar,
} from './RichContentTools';
import {
  AnonymousConfessionCard,
  QuickAnonymousConfessionBox,
} from './AnonymousConfessionCard';

export interface NewPostDraft {
  subsite: PostSubsiteId;
  category: string;
  title: string;
  body: string;
  city: string;
  price: number;
  imageUrl: string;
  isAnonymous: boolean;
  pollOptions: string[];
  postedAsPersonaId?: string;
}

export interface EditPostPayload {
  title: string;
  body: string;
  category: string;
  city: string;
  price: number;
  imageUrl: string;
}

interface PostFeedSubsiteProps {
  subsite: PostSubsiteId;
  posts: PortalPost[];
  orchestratedComments?: Record<string, PostComment[]>;
  searchQuery: string;
  detectedCity: string;
  currentUid: string | null;
  isAdmin?: boolean;
  canModerateSubsite?: boolean;
  canUseEditorialPersonas?: boolean;
  systemPersonas?: SystemPersona[];
  hasAppliedForSubsite?: boolean;
  onApplyModerator?: () => void;
  onPinPost?: (post: PortalPost) => Promise<void>;
  likedPostIds: Set<string>;
  favoritePostIds: Set<string>;
  followedPostIds?: Set<string>;
  votedPollMap: Record<string, number>;
  votesMap: Record<string, VoteDirection>;
  highlightedArticleId?: string | null;
  prefillDraft?: Partial<NewPostDraft> | null;
  onClearPrefillDraft?: () => void;
  onCreatePost: (draft: NewPostDraft) => Promise<void>;
  onUpdatePost: (postId: string, updated: EditPostPayload) => Promise<void>;
  onDeletePost: (postId: string, reason?: 'author' | 'moderator') => Promise<void>;
  onSharePost: (post: PortalPost) => void;
  onReactPost: (post: PortalPost, voteIndex?: number) => Promise<void>;
  onVoteKarma: (targetKey: string, direction: 1 | -1, post?: PortalPost) => void;
  onToggleFavorite: (postId: string) => void;
  onToggleFollowPost?: (post: PortalPost) => void;
  onAddComment: (post: PortalPost, body: string, isAnonymous: boolean) => Promise<void>;
  onDeleteComment: (postId: string, commentId: string) => Promise<void>;
  onMessageAuthor: (post: PortalPost, initialPrompt?: string) => Promise<void>;
  onRequireLogin: () => void;
  getPostStat?: (post: PortalPost) => PostStat;
  onRecordView?: (post: PortalPost) => void;
  authorStatsSummary?: AuthorAnalyticsSummary;
  onNavigateSubsite?: (subsite: SubsiteId) => void;
  onOpenReadingTab?: (post: PortalPost) => void;
  onSyncWritingTab?: (info: { active: boolean; title: string; isTyping: boolean }) => void;
  focusComposerNonce?: number;
  liveTypingHint?: { memberName: string; textHe: string } | null;
  nativeSlotCards?: NativeSlotCard[];
  showNativeSlots?: boolean;
  canTrackNativeMetrics?: boolean;
  externalSortMode?: UnifiedFeedSortMode;
  onReportPost?: (post: PortalPost) => void;
  communityMembers?: PublicProfile[];
  onOpenProfilePeek?: (profile: PublicProfile) => void;
  blockedTags?: string[];
  onToggleBlockPolitical?: () => void;
  hasMoreRemotePosts?: boolean;
  loadingMoreRemotePosts?: boolean;
  onLoadMoreRemotePosts?: () => Promise<void>;
  onOpenRoomHub?: (room: FeaturedHotRoom, prefill?: RoomHubInitialPrefill) => void;
}

const IMAGE_PRESETS = [
  { label: 'ללא תמונה', url: '' },
  { label: 'עמדת טק בתל אביב', url: GENERATED_ASSETS.heroTech },
  { label: 'רכב ספורט בחוף', url: GENERATED_ASSETS.motorsRoad },
  { label: 'דירת באוהאוס', url: GENERATED_ASSETS.marketApt },
  { label: 'חתול מתכנת (מיים)', url: GENERATED_ASSETS.memeCat },
] as const;

interface QuickShortcutTemplate {
  label: string;
  category: string;
  title: string;
  body: string;
  tags: string[];
}

const FORUM_SHORTCUT_BANK: readonly QuickShortcutTemplate[] = [
  {
    label: 'עזרה בבגרות 5 יח"ל',
    category: 'תיכון ובגרויות',
    title: 'צריך עזרה מהירה בתרגיל לבגרות במתמטיקה / פיזיקה',
    body: 'היי כולם, נתקעתי בסעיף ב׳ של התרגיל לפני המתכונת. מישהו יכול להסביר בקצרה איזה משפט או נוסחה פותרים את זה?',
    tags: ['תיכון', 'בגרויות', '5יחל', 'עזרה'],
  },
  {
    label: 'שאלה על צו ראשון / יום המאה',
    category: 'צבא ומלש"בים',
    title: 'מלש"ב לפני צו ראשון / יום המאה — טיפים להצלחה ושיבוץ טוב?',
    body: 'יש לי זימון בקרוב ואני רוצה למקסם דפ"ר ונתונים כדי לקבל מיונים טובים. מה הכי חשוב לדעת לפני שמגיעים?',
    tags: ['מלשבים', 'צו_ראשון', 'יום_המאה', 'גיוס'],
  },
  {
    label: 'התלבטות קרבי או טכנולוגי',
    category: 'צבא ומלש"בים',
    title: 'מתלבט לקראת הגיוס: יחידה לוחמת או מסלול טכנולוגי/מודיעין?',
    body: 'קיבלתי מיונים לשני הכיוונים ואשמח לשמוע ממי שכבר עבר את השירות מה היתרונות והחסרונות בפועל.',
    tags: ['צבא', 'גיוס', 'קרבי', 'מודיעין'],
  },
  {
    label: 'ויכוח / דעה לא פופולרית',
    category: 'דיונים וויכוחים',
    title: 'דעה לא פופולרית לדיון: מה כולם מפספסים בנושא הזה?',
    body: 'בא לי לפתוח דיון מכבד — לדעתי רוב האנשים הולכים עם העדר כאן. מה הצד שלכם בעד ונגד?',
    tags: ['דיון', 'ויכוח', 'דעה'],
  },
  {
    label: 'המלצה לרכב / אופנוע',
    category: 'מוטוריקה ורכב',
    title: 'מחפש המלצה לרכב אמין או אופנוע A1 בתקציב שפוי',
    body: 'התקציב שלי הוא בערך 45,000 ₪, נסיעות בעיקר משולב עיר ובינעירוני. מה עדיף מבחינת אחזקה, דלק וביטוח?',
    tags: ['מוטוריקה', 'רכב_ראשון', 'אופנועים', 'ביטוח'],
  },
  {
    label: 'תיאוריה ורישיון נהיגה (16-18)',
    category: 'מוטוריקה ורכב',
    title: 'בן/בת 17 לפני טסט / תיאוריה — טיפים לעבור מכה ראשונה?',
    body: 'סיימתי 28 שיעורים ויש לי טסט פנימי השבוע. מה הטעויות הכי נפוצות שטסטרים פוסלים עליהן?',
    tags: ['רישיון', 'טסט', 'תיאוריה', 'נוער'],
  },
  {
    label: 'ציוד לטירונות ויציאות שבת',
    category: 'חיילים ומשוחררים',
    title: 'מתגייס/ת בקרוב — רשימת ציוד אמיתית לטירונות בלי לבזבז כסף',
    body: 'אילו דברים באמת חובה לקחת לבסיס (שעון, מטען נייד, גופיות, פנס) ועל מה אפשר לוותר לגמרי?',
    tags: ['טירונות', 'גיוס', 'חיילים', 'ציוד'],
  },
  {
    label: 'עבודה לנוער 14-18 / חיסכון',
    category: 'נוער ועבודה 14-18',
    title: 'איך מצאתם עבודה ראשונה בגיל 15–17 שמשתלבת עם בית ספר?',
    body: 'רוצה להתחיל לחסוך לרישיון / מחשב חדש / טיסה לפני גיוס. אילו עבודות משלמות טוב ולא דופקות בגרויות?',
    tags: ['עבודה_לנוער', 'תיכון', 'כסף', 'גיל16'],
  },
  {
    label: 'סקופ / סרטון יוטיוב חם',
    category: 'סקופים וחדשות',
    title: 'סקופ חם שחייבים לדבר עליו היום בקהילה',
    body: 'שמעתם מה קרה עכשיו? הדביקו כאן קישור יוטיוב או תמונת ייחוס כדי שכולם יראו!',
    tags: ['סקופ', 'חדשות', 'עכשיו'],
  },
];

const CATEGORY_TAGS_MAP: Record<string, readonly string[]> = {
  'תיכון ובגרויות': ['תיכון', 'בגרויות', 'מתמטיקה5יחל', 'אנגלית', 'מגן', 'סיכומים', 'עזרה'],
  'צבא ומלש"בים': ['מלשבים', 'צו_ראשון', 'יום_המאה', 'גיוס', 'טירונות', 'קרבי', 'מודיעין'],
  'חיילים ומשוחררים': ['חיילים', 'פזם', 'יציאות_שבת', 'שחרור', 'טיול_גדול', 'עבודה_מועדפת'],
  'נוער ועבודה 14-18': ['עבודה_לנוער', 'רישיון', 'כסף', 'תיכון', 'חיסכון', 'בייביסיטר'],
  'דיונים וויכוחים': ['דיון', 'ויכוח', 'בעד_ונגד', 'חברה', 'יוקר_המחיה'],
  'מוטוריקה ורכב': ['מוטוריקה', 'רכב_ראשון', 'חשמלי', 'אופנועים', 'מוסכים', 'ביטוח'],
  'סקופים וחדשות': ['סקופ', 'מבזק', 'טכנולוגיה', 'ישראל'],
  'טכנולוגיה וגיימינג': ['גיימינג', 'מפרט_מחשב', 'AI', 'אייפון', 'אנדרואיד'],
  'כסף וקריירה': ['הייטק', 'קריירה', 'משכורת', 'חיסכון', 'השקעות'],
  'תכנות ורשת': ['תכנות', 'React', 'Python', 'Cloudflare', 'סייבר'],
  דיבורים: ['דיבורים', 'המלצות', 'סופש', 'הופעות', 'סטנדאפ'],
};

interface PredictiveRule {
  keywords: readonly string[];
  suggestedCategory?: string;
  completions: readonly string[];
  tags: readonly string[];
}

const PREDICTIVE_RULES: readonly PredictiveRule[] = [
  {
    keywords: ['בגרות', 'מתמטיקה', 'מגן', 'תיכון', 'פיזיקה', 'מתכונת', 'יח"ל', 'שיעורים'],
    suggestedCategory: 'תיכון ובגרויות',
    completions: [
      'אשמח לדרך פתרון מסודרת שלב אחרי שלב.',
      'מישהו עשה את השאלון הזה במועד האחרון ויכול לשתף טיפים?',
      'האם עדיף ללמוד ממיקודית או לפתור בגרויות עבר?',
    ],
    tags: ['בגרויות', 'תיכון', 'עזרה'],
  },
  {
    keywords: ['צבא', 'גיוס', 'צו ראשון', 'יום המאה', 'מלש', 'טירונות', 'קרבי', 'מודיעין', 'פרופיל', 'קבא', 'דפר'],
    suggestedCategory: 'צבא ומלש"בים',
    completions: [
      'מתי מקבלים תשובה סופית לשיבוץ באזור האישי של מתגייסים?',
      'אשמח לרשימת ציוד מומלצת לטירונות בלי להיסחב סתם.',
      'איך הכי נכון להתכונן למבחנים ולראיון האישי?',
    ],
    tags: ['מלשבים', 'גיוס', 'צבא'],
  },
  {
    keywords: ['רכב', 'אוטו', 'אופנוע', 'ביטוח', 'מוסך', 'טסט', 'דלק', 'חשמלי', 'רישיון'],
    suggestedCategory: 'מוטוריקה ורכב',
    completions: [
      'חשוב לי במיוחד אמינות, צריכת דלק נמוכה ועלות טיפולים סבירה.',
      'אשמח להמלצה על מוסך אמין או בדיקה לפני קנייה באזור שלי.',
      'כמה יוצא לכם ביטוח חובה ומקיף לשנה לנהג צעיר?',
    ],
    tags: ['מוטוריקה', 'רכב', 'ביטוח'],
  },
  {
    keywords: ['מחשב', 'גיימינג', 'כרטיס מסך', 'אייפון', 'טלפון', 'לפטופ', 'תכנות', 'קוד'],
    suggestedCategory: 'טכנולוגיה וגיימינג',
    completions: [
      'התקציב שלי גמיש ב-500 ₪ אם יש קפיצה משמעותית בביצועים.',
      'האם שווה לקנות באילת בלי מע"מ או להזמין מאמזון?',
    ],
    tags: ['טכנולוגיה', 'גיימינג', 'המלצה'],
  },
];

const LOCKED_THREADS_KEY = 'chatfxp-locked-threads';

function getTimestampMs(val: PortalPost['createdAt']): number {
  if (!val) return 0;
  if (typeof val === 'string') return new Date(val).getTime() || 0;
  if (typeof val === 'object' && 'toMillis' in val && typeof val.toMillis === 'function') {
    return val.toMillis();
  }
  return 0;
}

export function PostFeedSubsite({
  subsite,
  posts,
  orchestratedComments = {},
  searchQuery,
  detectedCity,
  currentUid,
  isAdmin = false,
  canModerateSubsite,
  canUseEditorialPersonas = false,
  systemPersonas = [],
  hasAppliedForSubsite = false,
  onApplyModerator,
  onPinPost,
  likedPostIds,
  favoritePostIds,
  followedPostIds,
  votedPollMap,
  votesMap,
  highlightedArticleId,
  prefillDraft,
  onClearPrefillDraft,
  onCreatePost,
  onUpdatePost,
  onDeletePost,
  onSharePost,
  onReactPost,
  onVoteKarma,
  onToggleFavorite,
  onToggleFollowPost,
  onAddComment,
  onDeleteComment,
  onMessageAuthor,
  onRequireLogin,
  getPostStat,
  onRecordView,
  authorStatsSummary,
  onNavigateSubsite,
  onOpenReadingTab,
  onSyncWritingTab,
  focusComposerNonce = 0,
  liveTypingHint = null,
  nativeSlotCards = [],
  showNativeSlots = true,
  canTrackNativeMetrics = true,
  externalSortMode,
  onReportPost,
  communityMembers = [],
  onOpenProfilePeek,
  blockedTags = [],
  onToggleBlockPolitical,
  hasMoreRemotePosts = false,
  loadingMoreRemotePosts = false,
  onLoadMoreRemotePosts,
  onOpenRoomHub,
}: PostFeedSubsiteProps) {
  const handlePeekAuthor = (uid?: string, name?: string, avatar?: string, city?: string) => {
    if (!onOpenProfilePeek) return;
    const resolved = resolvePublicProfileForPeek(
      { uid, displayName: name, avatarUrl: avatar, city },
      communityMembers,
    );
    if (resolved) onOpenProfilePeek(resolved);
  };
  const config = SUBSITES.find((s) => s.id === subsite)!;
  const shouldReduceMotion = useReducedMotion();
  const canModHere = Boolean(canModerateSubsite ?? isAdmin);
  const activePersonas = useMemo(
    () => systemPersonas.filter((p) => p.isActive),
    [systemPersonas],
  );
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>('');
  const [visibleCount, setVisibleCount] = useState(12);
  const [copiedInvitePostId, setCopiedInvitePostId] = useState<string | null>(null);
  const isPostShareablePublicly = (postSubsite?: string): boolean => {
    const blocked = new Set(['dating', 'shlish', 'babylee', 'girls', 'schoolsux']);
    if (blocked.has(subsite)) return false;
    if (postSubsite && blocked.has(postSubsite)) return false;
    return true;
  };
  const getPublicSharePath = (postSubsite?: string): string => {
    const target = postSubsite || subsite;
    if (target === 'partners' || target === 'travel') return '/travel';
    if (target === 'nightlife') return '/nightlife';
    if (target === 'news') return '/news';
    return '/forum';
  };
  const handleInviteFriendForPost = async (post: PortalPost) => {
    const targetPath = getPublicSharePath(post.subsite);
    const created = await createFriendInviteLink(targetPath, currentUid || undefined);
    try {
      await navigator.clipboard?.writeText(created.url);
    } catch {
      // clipboard API unavailable in restricted contexts
    }
    setCopiedInvitePostId(post.id);
    window.setTimeout(() => {
      setCopiedInvitePostId((prev) => (prev === post.id ? null : prev));
    }, 2200);
  };

  useEffect(() => {
    setVisibleCount(12);
  }, [subsite, searchQuery]);

  type FeedSortKey =
    | 'hot'
    | 'rising'
    | 'new'
    | 'karma'
    | 'discussed'
    | 'price_asc'
    | 'price_desc'
    | 'nearest'
    | 'unanswered'
    | 'polls'
    | 'helpful';

  const getDefaultSortForSubsite = (s: PostSubsiteId): FeedSortKey => {
    if (s === 'marketplace') return 'new';
    if (s === 'tips') return 'hot';
    return 'hot';
  };

  const [selectedCategory, setSelectedCategory] = useState('הכל');
  const [sortBy, setSortBy] = useState<FeedSortKey>(() => getDefaultSortForSubsite(subsite));
  const dailyNuggets = useDailyFeedNuggets();
  const [askAgeFilter, setAskAgeFilter] = useState<'all' | 'teens' | 'soldiers' | 'adults'>('all');
  const [viewMode, setViewMode] = useState<'notebook' | 'cards'>('notebook');
  const [activeTagFilter, setActiveTagFilter] = useState('');
  const [onlyNearCity, setOnlyNearCity] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerTab, setComposerTab] = useState<'write' | 'preview'>('write');
  const [showMobileShortcuts, setShowMobileShortcuts] = useState(false);
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const createMenuRef = useRef<HTMLDivElement | null>(null);
  const categoryScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!createMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (createMenuRef.current && !createMenuRef.current.contains(e.target as Node)) {
        setCreateMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [createMenuOpen]);

  // Authentic Stips (5-Flower Economy + Gratitude Wall) & AskPeople (Asker Updates) local persistence
  const [stipsFlowersByPost, setStipsFlowersByPost] = useState<Record<string, string[]>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem('chatfxp-stips-flowers-v1');
      return raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
    } catch {
      return {};
    }
  });
  const [gratitudeWallOpen, setGratitudeWallOpen] = useState(false);
  const [gratitudeInput, setGratitudeInput] = useState('');
  const [gratitudeNotes, setGratitudeNotes] = useState<{ id: string; author: string; text: string; timeHe: string }[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem('chatfxp-stips-gratitude-v1');
      if (raw) return JSON.parse(raw) as { id: string; author: string; text: string; timeHe: string }[];
    } catch {
      // fallback
    }
    return [
      { id: 'gn-1', author: 'אנונימית · בת 16', text: 'תודה ענקית לעומר על העזרה לפני הצו ראשון, הוצאתי דפ״ר 80!', timeHe: 'היום' },
      { id: 'gn-2', author: 'רועי · י״א', text: 'אין על הקהילה כאן, תוך 5 דקות עזרו לי עם החיבור באנגלית', timeHe: 'אתמול' },
    ];
  });
  const [askerUpdatesByPost, setAskerUpdatesByPost] = useState<Record<string, string>>(() => {
    const defaults: Record<string, string> = {
      'article-ask-teen-crush-class': 'עדכון מהשואלת: אמרתי לו היום היי בהפסקה בחיוך והוא הסמיק ודיברנו 20 דקות! תודה לכולם על האומץ!',
      'article-ask-soldier-weekend-choice': 'עדכון מהשואל: תיאמתי מראש ביום רביעי כמו שייעצתם, והיה הסופ״ש הכי רגוע מאז הגיוס.',
    };
    if (typeof window === 'undefined') return defaults;
    try {
      const raw = window.localStorage.getItem('chatfxp-ask-updates-v1');
      return raw ? { ...defaults, ...(JSON.parse(raw) as Record<string, string>) } : defaults;
    } catch {
      return defaults;
    }
  });
  const [askerUpdateDraft, setAskerUpdateDraft] = useState('');

  const totalFlowersGiven = useMemo(
    () => Object.values(stipsFlowersByPost).reduce((sum, arr) => sum + arr.length, 0),
    [stipsFlowersByPost],
  );

  const toggleAnswerFlower = (postId: string, commentId: string) => {
    setStipsFlowersByPost((prev) => {
      const current = prev[postId] || [];
      let nextList: string[];
      if (current.includes(commentId)) {
        nextList = current.filter((id) => id !== commentId);
      } else {
        if (current.length >= 5) return prev; // Stips rule: max 5 flowers per question
        nextList = [...current, commentId];
      }
      const next = { ...prev, [postId]: nextList };
      try {
        window.localStorage.setItem('chatfxp-stips-flowers-v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleAddGratitudeNote = () => {
    const clean = gratitudeInput.trim();
    if (!clean) return;
    const note = {
      id: `gn-${Date.now()}`,
      author: currentUid ? 'חבר קהילה' : 'אנונימי/ת',
      text: clean.slice(0, 180),
      timeHe: 'עכשיו',
    };
    const next = [note, ...gratitudeNotes].slice(0, 20);
    setGratitudeNotes(next);
    setGratitudeInput('');
    try {
      window.localStorage.setItem('chatfxp-stips-gratitude-v1', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSaveAskerUpdate = (postId: string) => {
    const clean = askerUpdateDraft.trim();
    if (!clean) return;
    const next = { ...askerUpdatesByPost, [postId]: clean.slice(0, 240) };
    setAskerUpdatesByPost(next);
    setAskerUpdateDraft('');
    try {
      window.localStorage.setItem('chatfxp-ask-updates-v1', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [commentInput, setCommentInput] = useState('');
  const [isTypingComment, setIsTypingComment] = useState(false);
  const [isTypingDraft, setIsTypingDraft] = useState(false);
  const [commentAnon, setCommentAnon] = useState(false);
  const [commentTool, setCommentTool] = useState<'none' | 'emoji' | 'gif' | 'mention'>('none');
  const [quickGifsOpen, setQuickGifsOpen] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const commentInputRef = useRef<HTMLInputElement | null>(null);
  const [localCommentsByPost, setLocalCommentsByPost] = useState<Record<string, PostComment[]>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem('chatfxp-thread-local-comments-v1');
      const parsed = raw ? (JSON.parse(raw) as Record<string, PostComment[]>) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  });

  // Composer form state
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftCategory, setDraftCategory] = useState(config.categoriesHe[1] || 'כללי');
  const [draftCity, setDraftCity] = useState(detectedCity);
  const [draftPrice, setDraftPrice] = useState('');
  const [draftImage, setDraftImage] = useState('');
  const [extraRefPhotos, setExtraRefPhotos] = useState<string[]>([]);
  const [draftTags, setDraftTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');
  const [draftAnon, setDraftAnon] = useState(subsite === 'ask');
  const [pollOpt1, setPollOpt1] = useState('');
  const [pollOpt2, setPollOpt2] = useState('');
  const [pollOpt3, setPollOpt3] = useState('');
  const [submittingPost, setSubmittingPost] = useState(false);
  const [formError, setFormError] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Self-moderation state (Edit / Delete / Lock own thread)
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editImage, setEditImage] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [lockedThreadIds, setLockedThreadIds] = useState<Set<string>>(() => {
    if (typeof window === 'undefined') return new Set();
    try {
      const raw = window.localStorage.getItem(LOCKED_THREADS_KEY);
      const arr = raw ? (JSON.parse(raw) as string[]) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    setSelectedCategory('הכל');
    setSortBy(getDefaultSortForSubsite(subsite));
    setActiveTagFilter('');
    setOnlyFavorites(false);
    setOnlyMine(false);
    setMaxPrice('');
    setDraftCategory(config.categoriesHe[1] || 'כללי');
    setDraftAnon(subsite === 'ask');
    setExpandedPostId(null);
    setEditingPostId(null);
    setConfirmDeleteId(null);
    setCommentTool('none');
  }, [subsite, config.categoriesHe]);

  useEffect(() => {
    if (!externalSortMode) return;
    if (externalSortMode === 'new' || externalSortMode === 'friends') setSortBy('new');
    else if (externalSortMode === 'rising' || externalSortMode === 'trending') setSortBy('rising');
    else if (externalSortMode === 'top') setSortBy('karma');
    else setSortBy('hot');
  }, [externalSortMode]);

  useEffect(() => {
    setDraftCity(detectedCity);
  }, [detectedCity]);

  useEffect(() => {
    if (prefillDraft && prefillDraft.subsite === subsite) {
      setDraftTitle(prefillDraft.title || '');
      setDraftBody(prefillDraft.body || '');
      if (prefillDraft.category) setDraftCategory(prefillDraft.category);
      setComposerOpen(true);
      onClearPrefillDraft?.();
    }
  }, [prefillDraft, subsite, onClearPrefillDraft]);

  useEffect(() => {
    if (highlightedArticleId && posts.some((p) => p.id === highlightedArticleId && p.subsite === subsite)) {
      setExpandedPostId(highlightedArticleId);
      const el = document.getElementById(`article-${highlightedArticleId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightedArticleId, posts, subsite]);

  // Re-open and scroll to composer when user clicks their Writing Tab in the bottom OS taskbar
  useEffect(() => {
    if (focusComposerNonce > 0) {
      setComposerOpen(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [focusComposerNonce]);

  // Live "writing..." debounce for draft composer
  useEffect(() => {
    if (!composerOpen || (!draftTitle.trim() && !draftBody.trim())) {
      setIsTypingDraft(false);
      return;
    }
    setIsTypingDraft(true);
    const id = window.setTimeout(() => setIsTypingDraft(false), 2200);
    return () => window.clearTimeout(id);
  }, [composerOpen, draftTitle, draftBody]);

  // Live "writing..." debounce for comment replies
  useEffect(() => {
    if (!commentInput.trim()) {
      setIsTypingComment(false);
      return;
    }
    setIsTypingComment(true);
    const id = window.setTimeout(() => setIsTypingComment(false), 2200);
    return () => window.clearTimeout(id);
  }, [commentInput]);

  const onSyncWritingTabRef = useRef(onSyncWritingTab);
  onSyncWritingTabRef.current = onSyncWritingTab;

  // Keep bottom OS taskbar synced whenever a post draft is open or being typed
  useEffect(() => {
    const syncFn = onSyncWritingTabRef.current;
    if (!syncFn) return;
    const hasDraft = composerOpen || Boolean(draftTitle.trim() || draftBody.trim());
    syncFn({
      active: hasDraft,
      title: draftTitle.trim() || `טיוטה · ${config.shortLabelHe}`,
      isTyping: isTypingDraft,
    });
  }, [composerOpen, draftTitle, draftBody, isTypingDraft, config.shortLabelHe]);

  // Press Esc to smoothly return a raised/focused topic back to the feed
  useEffect(() => {
    if (!expandedPostId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExpandedPostId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedPostId]);

  // Subscribe to comments when a post is expanded (live Firestore OR seed + orchestrated + optimistic local comments)
  useEffect(() => {
    if (!expandedPostId) {
      setComments((prev) => (prev.length === 0 ? prev : []));
      return;
    }
    const activePost = posts.find((p) => p.id === expandedPostId);
    if (!activePost) {
      setComments((prev) => (prev.length === 0 ? prev : []));
      return;
    }
    const localSaved = localCommentsByPost[activePost.id] || [];
    const mergeUnique = (baseList: PostComment[], extras: PostComment[]): PostComment[] => {
      const out: PostComment[] = [];
      for (const item of [...(baseList ?? []), ...(extras ?? [])]) {
        const dup = out.some(
          (existing) =>
            existing.id === item.id ||
            (existing.authorId === item.authorId && existing.body.trim() === item.body.trim()),
        );
        if (!dup) out.push(item);
      }
      return out;
    };

    if (activePost.isDemo) {
      const base = SEED_POST_COMMENTS[activePost.id] ?? [];
      const liveOrch = orchestratedComments[activePost.id] ?? [];
      setComments(mergeUnique([...base, ...liveOrch], localSaved));
      return;
    }

    // Immediately show any optimistic local replies while Firestore snapshot loads
    if (localSaved.length > 0) {
      setComments(localSaved);
    }

    if (!currentUid) {
      return;
    }

    const path = `posts/${expandedPostId}/comments`;
    const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(30));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const liveList = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PostComment, 'id'>),
        }));
        setComments(mergeUnique(liveList, localSaved));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
        setComments(localSaved);
      },
    );
    return unsub;
  }, [expandedPostId, posts, orchestratedComments, localCommentsByPost, currentUid]);

  // Predictive text suggestions based on title/body
  const activePrediction = useMemo(() => {
    const combined = `${draftTitle} ${draftBody}`.trim().toLowerCase();
    if (combined.length < 2) return null;
    for (const rule of PREDICTIVE_RULES) {
      if (rule.keywords.some((kw) => combined.includes(kw.toLowerCase()))) {
        return rule;
      }
    }
    return null;
  }, [draftTitle, draftBody]);

  const draftYouTubeRefs = useMemo(() => extractYouTubeRefs(draftBody), [draftBody]);

  const suggestedTagsForCategory = useMemo(() => {
    const fromCat = CATEGORY_TAGS_MAP[draftCategory] || ['דיון', 'שאלה', 'המלצה', 'דחוף', 'ישראל'];
    if (activePrediction) {
      return Array.from(new Set([...(activePrediction.tags ?? []), ...(fromCat ?? [])])).slice(0, 8);
    }
    return fromCat;
  }, [draftCategory, activePrediction]);

  const subsiteFavoriteCount = useMemo(
    () => posts.filter((p) => p.subsite === subsite && favoritePostIds.has(p.id)).length,
    [posts, subsite, favoritePostIds],
  );

  const mySubsitePostCount = useMemo(
    () => (currentUid ? posts.filter((p) => p.subsite === subsite && p.authorId === currentUid).length : 0),
    [posts, subsite, currentUid],
  );

  const getEffectiveKarma = (post: PortalPost) => {
    const localVote = votesMap[`post:${post.id}`] || 0;
    const alreadyLikedInFirestore = likedPostIds.has(post.id);
    if (alreadyLikedInFirestore && localVote === 1) return post.likesCount;
    return post.likesCount + localVote;
  };

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const maxPriceNum = Number(maxPrice);

    const matched = posts.filter((post) => {
      if (post.subsite !== subsite) return false;
      if (onlyFavorites && !favoritePostIds.has(post.id)) return false;
      if (onlyMine && (!currentUid || post.authorId !== currentUid)) return false;
      if (selectedCategory !== 'הכל' && post.category !== selectedCategory) return false;
      if (subsite === 'marketplace' && onlyNearCity && post.city !== detectedCity) return false;
      if (subsite === 'ask' && askAgeFilter !== 'all') {
        const hayAge = `${post.title} ${post.body} ${post.authorName}`.toLowerCase();
        if (askAgeFilter === 'teens' && !/(1[2-8]|מתבגר|תיכון|נוער|י״|שכבה|בית ספר)/.test(hayAge)) {
          return false;
        }
        if (askAgeFilter === 'soldiers' && !/(18|19|20|21|צבא|גיוס|חייל|מכינה|בסיס|חמשוש)/.test(hayAge)) {
          return false;
        }
        if (askAgeFilter === 'adults' && !/(2[2-9]|3[0-9]|משכנתא|שכר|עבודה|דירה|זוגיות|דייט)/.test(hayAge)) {
          return false;
        }
      }
      if (activeTagFilter) {
        const hayTag = `${post.title} ${post.body} ${post.category}`.toLowerCase();
        if (!hayTag.includes(activeTagFilter.toLowerCase())) return false;
      }
      if (subsite === 'marketplace' && maxPrice && !Number.isNaN(maxPriceNum) && maxPriceNum > 0) {
        if (post.price > maxPriceNum) return false;
      }
      if (q) {
        const hay = `${post.title} ${post.body} ${post.category} ${post.city} ${post.authorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const pinCompare = (a: PortalPost, b: PortalPost) =>
      Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned));

    if (sortBy === 'price_asc') {
      return [...matched].sort((a, b) => {
        const pinDiff = pinCompare(a, b);
        if (pinDiff !== 0) return pinDiff;
        const pA = a.price > 0 ? a.price : Number.MAX_SAFE_INTEGER;
        const pB = b.price > 0 ? b.price : Number.MAX_SAFE_INTEGER;
        return pA - pB || getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt);
      });
    }
    if (sortBy === 'price_desc') {
      return [...matched].sort(
        (a, b) => pinCompare(a, b) || (b.price || 0) - (a.price || 0),
      );
    }
    if (sortBy === 'nearest') {
      return [...matched].sort((a, b) => {
        const pinDiff = pinCompare(a, b);
        if (pinDiff !== 0) return pinDiff;
        const dA = distanceBetweenCitiesKm(detectedCity, a.city) ?? 9999;
        const dB = distanceBetweenCitiesKm(detectedCity, b.city) ?? 9999;
        return dA - dB || getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt);
      });
    }
    if (sortBy === 'unanswered') {
      return [...matched].sort((a, b) => {
        const pinDiff = pinCompare(a, b);
        if (pinDiff !== 0) return pinDiff;
        return a.commentsCount - b.commentsCount || getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt);
      });
    }
    if (sortBy === 'polls') {
      return [...matched].sort((a, b) => {
        const pinDiff = pinCompare(a, b);
        if (pinDiff !== 0) return pinDiff;
        const hasPollA = (a.pollOptions?.length || 0) >= 2 ? 1 : 0;
        const hasPollB = (b.pollOptions?.length || 0) >= 2 ? 1 : 0;
        return hasPollB - hasPollA || getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt);
      });
    }
    if (sortBy === 'discussed') {
      return [...matched].sort(
        (a, b) => pinCompare(a, b) || b.commentsCount - a.commentsCount,
      );
    }
    if (sortBy === 'karma' || sortBy === 'helpful') {
      return [...matched].sort((a, b) => pinCompare(a, b) || getEffectiveKarma(b) - getEffectiveKarma(a));
    }
    if (sortBy === 'rising') {
      const nowMs = Date.now();
      return [...matched].sort((a, b) => {
        const pinDiff = pinCompare(a, b);
        if (pinDiff !== 0) return pinDiff;
        const ageHrsA = Math.max(0.15, (nowMs - getTimestampMs(a.createdAt)) / 3_600_000);
        const ageHrsB = Math.max(0.15, (nowMs - getTimestampMs(b.createdAt)) / 3_600_000);
        const velA = (getEffectiveKarma(a) + a.commentsCount * 4) / Math.pow(ageHrsA + 1.5, 1.35);
        const velB = (getEffectiveKarma(b) + b.commentsCount * 4) / Math.pow(ageHrsB + 1.5, 1.35);
        return velB - velA;
      });
    }
    if (sortBy === 'new') {
      return [...matched].sort((a, b) => pinCompare(a, b) || getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt));
    }
    // 'hot': pinned posts first, then blend engagement + comments
    return [...matched].sort((a, b) => {
      const pinDiff = pinCompare(a, b);
      if (pinDiff !== 0) return pinDiff;
      const scoreA = getEffectiveKarma(a) * 1.4 + a.commentsCount * 2;
      const scoreB = getEffectiveKarma(b) * 1.4 + b.commentsCount * 2;
      return scoreB - scoreA;
    });
  }, [
    posts,
    subsite,
    selectedCategory,
    sortBy,
    askAgeFilter,
    activeTagFilter,
    onlyNearCity,
    onlyFavorites,
    onlyMine,
    currentUid,
    favoritePostIds,
    detectedCity,
    maxPrice,
    searchQuery,
    votesMap,
    likedPostIds,
  ]);

  const applyShortcutTemplate = (tpl: QuickShortcutTemplate) => {
    if (!currentUid) {
      onRequireLogin();
      return;
    }
    setDraftCategory(tpl.category);
    setDraftTitle(tpl.title);
    setDraftBody(tpl.body);
    setDraftTags(tpl.tags);
    setComposerOpen(true);
    setComposerTab('write');
  };

  const insertIntoDraftBody = (before: string, after = '', placeholder = '') => {
    const el = bodyTextareaRef.current;
    if (!el) {
      setDraftBody((prev) => `${prev}${before}${placeholder}${after}`);
      return;
    }
    const start = el.selectionStart ?? draftBody.length;
    const end = el.selectionEnd ?? draftBody.length;
    const selected = draftBody.slice(start, end) || placeholder;
    const next = `${draftBody.slice(0, start)}${before}${selected}${after}${draftBody.slice(end)}`;
    setDraftBody(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + before.length + selected.length + after.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const toggleDraftTag = (tag: string) => {
    setDraftTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : prev.length < 6 ? [...prev, tag] : prev,
    );
  };

  const addCustomTag = () => {
    const clean = customTagInput.trim().replace(/^#/, '').replace(/\s+/g, '_').slice(0, 24);
    if (!clean) return;
    if (!draftTags.includes(clean) && draftTags.length < 6) {
      setDraftTags((prev) => [...prev, clean]);
    }
    setCustomTagInput('');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingPhoto(true);
    setFormError('');
    try {
      for (const file of files.slice(0, 3)) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await compressImageFileToDataUrl(file);
        const token = saveLocalPhoto(dataUrl);
        if (!draftImage) {
          setDraftImage(token);
        } else {
          setExtraRefPhotos((prev) => (prev.length < 3 ? [...prev, token] : prev));
        }
      }
    } catch {
      setFormError('לא ניתן לעבד את התמונה. נסה תמונה אחרת או בחר מהגלריה.');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const buildComposedBody = () => {
    const extraPhotoTokens =
      extraRefPhotos.length > 0 ? `\n${extraRefPhotos.map((t) => `[img:${t}]`).join(' ')}` : '';
    const tagSuffix =
      draftTags.length > 0 ? `\n${draftTags.map((t) => `#${t}`).join(' ')}` : '';
    return `${draftBody.trim()}${extraPhotoTokens}${tagSuffix}`
      .trim()
      .slice(0, VALIDATION_LIMITS.bodyMax);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireLogin();
      return;
    }
    if (draftTitle.trim().length < 2) {
      setFormError('יש להזין כותרת באורך 2 תווים לפחות.');
      return;
    }
    setFormError('');
    setSubmittingPost(true);
    try {
      const pollOptions =
        subsite === 'ask'
          ? [pollOpt1, pollOpt2, pollOpt3]
              .map((o) => o.trim().slice(0, 80))
              .filter(Boolean)
          : [];
      const fullBody = buildComposedBody();

      await onCreatePost({
        subsite,
        category: draftCategory.slice(0, VALIDATION_LIMITS.categoryMax),
        title: draftTitle.trim().slice(0, VALIDATION_LIMITS.titleMax),
        body: fullBody,
        city: draftCity.slice(0, VALIDATION_LIMITS.cityMax),
        price: subsite === 'marketplace' ? Math.max(0, Number(draftPrice) || 0) : 0,
        imageUrl: draftImage.trim().slice(0, VALIDATION_LIMITS.avatarUrlMax),
        isAnonymous: (subsite === 'ask' || subsite === 'tips') && draftAnon,
        pollOptions,
        postedAsPersonaId:
          canUseEditorialPersonas && selectedPersonaId ? selectedPersonaId : undefined,
      });
      setDraftTitle('');
      setDraftBody('');
      setDraftPrice('');
      setDraftImage('');
      setExtraRefPhotos([]);
      setDraftTags([]);
      setPollOpt1('');
      setPollOpt2('');
      setPollOpt3('');
      setSelectedPersonaId('');
      setComposerOpen(false);
    } catch {
      setFormError('לא ניתן היה לפרסם כרגע. ודא שאתה מחובר ונסה שוב.');
    } finally {
      setSubmittingPost(false);
    }
  };

  const startEditingPost = (post: PortalPost) => {
    setEditingPostId(post.id);
    setEditTitle(post.title);
    setEditBody(post.body);
    setEditCategory(post.category);
    setEditCity(post.city);
    setEditPrice(String(post.price || ''));
    setEditImage(post.imageUrl || '');
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = async (post: PortalPost) => {
    if (editTitle.trim().length < 2) return;
    setSavingEdit(true);
    try {
      await onUpdatePost(post.id, {
        title: editTitle.trim().slice(0, VALIDATION_LIMITS.titleMax),
        body: editBody.trim().slice(0, VALIDATION_LIMITS.bodyMax),
        category: editCategory.slice(0, VALIDATION_LIMITS.categoryMax),
        city: editCity.slice(0, VALIDATION_LIMITS.cityMax),
        price: post.subsite === 'marketplace' ? Math.max(0, Number(editPrice) || 0) : 0,
        imageUrl: editImage.trim().slice(0, VALIDATION_LIMITS.avatarUrlMax),
      });
      setEditingPostId(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const toggleThreadLock = (postId: string) => {
    setLockedThreadIds((prev) => {
      const next = new Set(prev);
      if (next.has(postId)) next.delete(postId);
      else next.add(postId);
      try {
        window.localStorage.setItem(LOCKED_THREADS_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // ignore storage error
      }
      return next;
    });
  };

  const appendOptimisticLocalComment = (post: PortalPost, cleanBody: string, isAnon: boolean) => {
    const optimistic: PostComment = {
      id: `local-reply-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      postId: post.id,
      authorId: currentUid || 'local-member',
      authorName: isAnon ? 'מגיב אנונימי' : 'את/ה',
      authorAvatar: '',
      body: cleanBody,
      isAnonymous: isAnon,
      createdAt: new Date().toISOString(),
    };
    setLocalCommentsByPost((prev) => {
      const nextList = [...(prev[post.id] || []), optimistic].slice(-40);
      const nextMap = { ...prev, [post.id]: nextList };
      try {
        window.localStorage.setItem('chatfxp-thread-local-comments-v1', JSON.stringify(nextMap));
      } catch {
        // ignore storage quota errors
      }
      return nextMap;
    });
    setComments((prev) => [...prev, optimistic]);
  };

  const handleSendComment = async (post: PortalPost, overrideBody?: string) => {
    const clean = (overrideBody ?? commentInput).trim();
    if (!clean) return;
    setSubmittingComment(true);
    appendOptimisticLocalComment(post, clean, commentAnon);
    if (!overrideBody) setCommentInput('');
    setCommentTool('none');
    try {
      await onAddComment(post, clean, commentAnon);
    } catch {
      // Optimistic local comment remains visible even offline or in demo mode
    } finally {
      setSubmittingComment(false);
    }
  };

  const ctaLabel =
    subsite === 'forum'
      ? 'פתח אשכול חדש'
      : subsite === 'marketplace'
        ? 'פרסם מודעה'
        : subsite === 'tips'
          ? 'שתף טיפ חדש'
          : subsite === 'ask'
            ? 'שאל דילמה אנונימית'
            : 'העלה מיים חדש';

  const previewDraftImageSrc = resolveLocalImageSrc(draftImage);

  return (
    <div className="space-y-2">
      {/* Featured Hebrew Hot Rooms Strip at the top of Forums */}
      {subsite === 'forum' && (
        <FeaturedHotRoomsStrip
          compact
          onSelectRoom={(room: FeaturedHotRoom) => {
            if (onOpenRoomHub) {
              onOpenRoomHub(room, { tab: 'video' });
              return;
            }
            if (room.targetSubsite !== 'forum' && onNavigateSubsite) {
              onNavigateSubsite(room.targetSubsite);
              return;
            }
            if (config.categoriesHe.includes(room.categoryHe)) {
              setSelectedCategory(room.categoryHe);
            }
            if (!currentUid) {
              onRequireLogin();
              return;
            }
            setDraftCategory(
              config.categoriesHe.includes(room.categoryHe) ? room.categoryHe : draftCategory,
            );
            setDraftTitle(room.promptTitleHe);
            setDraftBody(room.promptBodyHe);
            setComposerOpen(true);
          }}
        />
      )}

      {/* Compact 2-Row Header Card (scrolls naturally with feed to maximize viewport height) */}
      <div className="bg-white/88 dark:bg-[var(--portal-surface)]/88 border border-white/55 dark:border-[var(--portal-border)] rounded-2xl p-3 space-y-2 shadow-xs">
        {/* ROW 1: Title on Right · Split-Button CTA + Compact Hub Pill on Left */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <h1 className="text-base sm:text-lg font-display font-extrabold text-slate-900 dark:text-white truncate">
            {config.titleHe}
          </h1>

          <div className="flex items-center gap-1.5 shrink-0">
            {subsite === 'forum' && onNavigateSubsite && (
              <button
                type="button"
                onClick={() => onNavigateSubsite('hevre')}
                title="מעבר למחזורי התיכון והאוניברסיטה"
                className="hidden sm:inline-flex h-8 px-2.5 rounded-lg bg-[var(--theme-accent-soft)] hover:brightness-95 text-[var(--theme-accent-text)] border border-emerald-500/25 text-[11px] font-bold items-center whitespace-nowrap transition-colors"
              >
                מתחם חבר׳ה
              </button>
            )}

            {/* Compact Split-Button: Primary CTA + Dropdown for View Mode / Templates / Mod Request */}
            <div ref={createMenuRef} className="relative inline-flex items-stretch shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (!currentUid) {
                    onRequireLogin();
                    return;
                  }
                  setComposerOpen((prev) => !prev);
                }}
                className="h-8 px-3 rounded-r-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                {composerOpen ? <X className="w-3.5 h-3.5" /> : <PenLine className="w-3.5 h-3.5" />}
                <span>{composerOpen ? 'סגור' : ctaLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => setCreateMenuOpen((v) => !v)}
                aria-label="אפשרויות תצוגה ותבניות"
                aria-expanded={createMenuOpen}
                className="h-8 px-2 rounded-l-xl bg-[#0b4b35] hover:bg-[#083a29] text-white border-r border-white/20 flex items-center justify-center transition-colors"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {createMenuOpen && (
                <div
                  dir="rtl"
                  className="absolute left-0 top-10 z-[110] w-56 rounded-2xl bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 shadow-[0_18px_44px_rgba(15,23,42,0.16)] p-1.5 space-y-0.5 text-xs"
                >
                  {subsite !== 'marketplace' && subsite !== 'meme' && (
                    <>
                      <div className="px-2.5 py-1.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                        מצב תצוגה
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setViewMode('notebook');
                          setCreateMenuOpen(false);
                        }}
                        className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-xl text-start flex items-center gap-2 font-medium transition-all duration-150 active:scale-[0.98] cursor-pointer ${
                          viewMode === 'notebook'
                            ? 'bg-neutral-100 dark:bg-white/12 text-neutral-950 dark:text-white font-semibold'
                            : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100/80 dark:hover:bg-white/[0.08]'
                        }`}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>תצוגת מחברת</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setViewMode('cards');
                          setCreateMenuOpen(false);
                        }}
                        className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-xl text-start flex items-center gap-2 font-medium transition-all duration-150 active:scale-[0.98] cursor-pointer ${
                          viewMode === 'cards'
                            ? 'bg-neutral-100 dark:bg-white/12 text-neutral-950 dark:text-white font-semibold'
                            : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100/80 dark:hover:bg-white/[0.08]'
                        }`}
                      >
                        <LayoutList className="w-3.5 h-3.5" />
                        <span>תצוגת כרטיסים מלאה</span>
                      </button>
                      <div className="my-1 border-t border-neutral-200/70 dark:border-white/10" />
                    </>
                  )}
                  {subsite === 'forum' && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMobileShortcuts((v) => !v);
                        setCreateMenuOpen(false);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg text-right flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                      <span>תבניות פתיחה מהירות</span>
                    </button>
                  )}
                  {currentUid && !canModHere && onApplyModerator && (
                    <button
                      type="button"
                      onClick={() => {
                        onApplyModerator();
                        setCreateMenuOpen(false);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg text-right flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[var(--theme-accent-text)]" />
                      <span>{hasAppliedForSubsite ? 'בקשת ניהול נשלחה' : 'בקשה לניהול קהילה'}</span>
                    </button>
                  )}
                  {onToggleBlockPolitical && (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleBlockPolitical();
                        setCreateMenuOpen(false);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg text-right flex items-center justify-between gap-2 font-semibold text-slate-800 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      <span className="inline-flex items-center gap-2">
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        <span>חסום תגיות: פוליטיקה</span>
                      </span>
                      <span className="text-[10px] font-bold text-[var(--theme-accent-text)]">
                        {blockedTags.includes('פוליטיקה') ? 'חסום ✓' : 'פתוח'}
                      </span>
                    </button>
                  )}
                  {subsite === 'forum' && onNavigateSubsite && (
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateSubsite('hevre');
                        setCreateMenuOpen(false);
                      }}
                      className="sm:hidden w-full px-2.5 py-1.5 rounded-lg text-right flex items-center gap-2 font-semibold text-[var(--theme-accent-text)] hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      <span>כניסה למתחם חבר׳ה</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Optional On-Demand Templates Strip (Hidden by default) */}
        {subsite === 'forum' && showMobileShortcuts && (
          <div className="pt-1.5 border-t border-black/5 dark:border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {FORUM_SHORTCUT_BANK.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => {
                  applyShortcutTemplate(tpl);
                  setShowMobileShortcuts(false);
                }}
                className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-[var(--theme-accent)] text-[11px] font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
              >
                + {tpl.label}
              </button>
            ))}
          </div>
        )}

        {/* ROW 2: Horizontally Scrollable Category Pills (Right, with Fade Masks + Chevrons) · Compact Sort Dropdown + Bookmark Icon (Left) */}
        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-black/5 dark:border-white/10 min-w-0">
          {/* Scrollable Category Pills with subtle fade edges & chevrons */}
          <div className="relative flex items-center flex-1 min-w-0">
            <button
              type="button"
              onClick={() => categoryScrollRef.current?.scrollBy({ left: 180, behavior: 'smooth' })}
              aria-label="גלול קטגוריות ימינה"
              className="hidden sm:flex w-6 h-6 rounded-full bg-white/90 dark:bg-[var(--theme-accent-soft)] border border-black/10 dark:border-white/10 items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 z-10 hover:border-[var(--theme-accent)]"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            <div className="relative flex-1 min-w-0 overflow-hidden mx-1">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-5 bg-gradient-to-l from-white/90 dark:from-[var(--portal-surface)]/90 to-transparent z-[1]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-white/90 dark:from-[var(--portal-surface)]/90 to-transparent z-[1]"
              />
              <div
                ref={categoryScrollRef}
                className="flex items-center gap-1 overflow-x-auto no-scrollbar px-2 py-0.5 scroll-smooth"
              >
                {config.categoriesHe.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`h-7 px-2.5 rounded-lg text-[11.5px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      selectedCategory === cat
                        ? 'theme-accent-btn shadow-xs'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => categoryScrollRef.current?.scrollBy({ left: -180, behavior: 'smooth' })}
              aria-label="גלול קטגוריות שמאלה"
              className="hidden sm:flex w-6 h-6 rounded-full bg-white/90 dark:bg-[var(--theme-accent-soft)] border border-black/10 dark:border-white/10 items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 z-10 hover:border-[var(--theme-accent)]"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Left Controls: Compact Sort Dropdown + Bookmark Icon + Optional Filter Chips */}
          <div className="flex items-center gap-1.5 shrink-0">
            {activeTagFilter && (
              <button
                type="button"
                onClick={() => setActiveTagFilter('')}
                className="h-7 px-2 rounded-lg theme-accent-btn text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap"
              >
                #{activeTagFilter} ×
              </button>
            )}
            {subsite === 'marketplace' && (
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="עד ₪"
                className="w-20 h-7 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] tabular-nums text-slate-900 dark:text-slate-100"
              />
            )}
            {subsite === 'marketplace' && (
              <button
                type="button"
                onClick={() => setOnlyNearCity((v) => !v)}
                className={`h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border whitespace-nowrap ${
                  onlyNearCity
                    ? 'theme-accent-soft border-current'
                    : 'bg-white/80 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                <MapPin className="w-3 h-3" />
                <span className="hidden md:inline">{detectedCity}</span>
              </button>
            )}

            {/* Compact Sort Select */}
            <select
              aria-label="מיין דיונים לפי"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as FeedSortKey)}
              className="h-7 px-2 rounded-lg bg-slate-100/90 dark:bg-[var(--theme-accent-soft)] border border-black/10 dark:border-white/10 text-[11px] font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[var(--theme-accent)] cursor-pointer"
            >
              {subsite === 'marketplace' ? (
                <>
                  <option value="new">חדש ביותר</option>
                  <option value="price_asc">מחיר: נמוך לגבוה</option>
                  <option value="price_desc">מחיר: גבוה לנמוך</option>
                  <option value="nearest">קרוב אליי</option>
                </>
              ) : subsite === 'ask' ? (
                <>
                  <option value="hot">הכי מדובר</option>
                  <option value="unanswered">מחכה למענה</option>
                  <option value="polls">סקרים</option>
                  <option value="new">חדש</option>
                </>
              ) : subsite === 'tips' ? (
                <>
                  <option value="hot">שאלות חמות</option>
                  <option value="new">חדשות</option>
                  <option value="unanswered">ללא מענה</option>
                  <option value="helpful">הכי הרבה פרחים</option>
                </>
              ) : subsite === 'meme' ? (
                <>
                  <option value="hot">חם</option>
                  <option value="rising">עולה</option>
                  <option value="new">חדש</option>
                </>
              ) : (
                <>
                  <option value="hot">חם</option>
                  <option value="new">חדש</option>
                  <option value="discussed">דיונים פעילים</option>
                  <option value="karma">קארמה</option>
                </>
              )}
            </select>

            {currentUid && mySubsitePostCount > 0 && (
              <button
                type="button"
                onClick={() => setOnlyMine((v) => !v)}
                title={subsite === 'marketplace' ? 'המודעות שלי' : 'הפוסטים שלי'}
                className={`h-7 px-2 rounded-lg text-[11px] font-semibold border whitespace-nowrap ${
                  onlyMine
                    ? 'theme-accent-btn border-transparent'
                    : 'bg-white/80 dark:bg-[var(--theme-accent-soft)] border-black/10 dark:border-white/10 text-slate-600 dark:text-slate-300'
                }`}
              >
                שלי ({mySubsitePostCount})
              </button>
            )}

            {/* Compact Bookmark / Saved Icon Button */}
            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              title={`שמורים${subsiteFavoriteCount > 0 ? ` (${subsiteFavoriteCount})` : ''}`}
              aria-label="שמורים"
              className={`h-7 w-7 rounded-lg inline-flex items-center justify-center border transition-colors relative ${
                onlyFavorites
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                  : 'bg-white/80 dark:bg-[var(--theme-accent-soft)] border-black/10 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
              {subsiteFavoriteCount > 0 && (
                <span className="absolute -top-1 -left-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-amber-500 text-white text-[8.5px] font-mono font-bold flex items-center justify-center">
                  {subsiteFavoriteCount}
                </span>
              )}
            </button>
          </div>
        </div>

          {/* Authentic Stips (tips) Reliability, Flower Economy & Gratitude Wall Strip */}
          {subsite === 'tips' && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-[var(--theme-accent-text)]">
                    מדד אמינות: 100%
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Flower2 className="w-3.5 h-3.5 text-[var(--theme-accent-text)]" />
                    <span>פרחים שחולקו: {totalFlowersGiven}</span>
                    <span className="text-slate-400">(עד 5 פרחים לשאלה)</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    דרגה:{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {totalFlowersGiven >= 5 ? 'חברים לעט' : 'עונה פעיל'}
                    </strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setGratitudeWallOpen((v) => !v)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold border transition-colors ${
                    gratitudeWallOpen
                      ? 'theme-accent-btn border-transparent'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  קיר תודות ({gratitudeNotes.length})
                </button>
              </div>

              {gratitudeWallOpen && (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={gratitudeInput}
                      onChange={(e) => setGratitudeInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddGratitudeNote();
                        }
                      }}
                      placeholder="השאר/י הודעת תודה ופרגון לקהילה על קיר התודות..."
                      className="flex-1 h-9 px-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={handleAddGratitudeNote}
                      disabled={!gratitudeInput.trim()}
                      className="h-9 px-3.5 rounded-lg theme-accent-btn text-xs font-semibold disabled:opacity-50"
                    >
                      פרגן
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {gratitudeNotes.slice(0, 4).map((note) => (
                      <div
                        key={note.id}
                        className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 text-xs space-y-1"
                      >
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{note.author}</span>
                          {' · '}
                          {note.timeHe}
                        </div>
                        <p className="text-slate-700 dark:text-slate-200">{note.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Authentic AskPeople (ask) Life-Stage Age Filter Strip */}
          {subsite === 'ask' && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar">
              <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">גילאים ושלב בחיים:</span>
              {(
                [
                  { id: 'all', label: 'כל הגילאים' },
                  { id: 'teens', label: 'מתבגרים ונוער (12–18)' },
                  { id: 'soldiers', label: 'חיילים וגיוס (18–21)' },
                  { id: 'adults', label: 'צעירים וקריירה (21+)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAskAgeFilter(opt.id)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    askAgeFilter === opt.id
                      ? 'theme-accent-soft border-current font-semibold'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
      </div>

      {/* Fast Inline Anonymous Question / Confession Box for Ask Hub */}
      {subsite === 'ask' && !composerOpen && (
        <QuickAnonymousConfessionBox
          detectedCity={detectedCity}
          onPublishAnonymous={async ({ mood, title, body, city }) => {
            if (!currentUid) {
              onRequireLogin();
              return;
            }
            const catMap = {
              confession: 'וידויים וסודות',
              dilemma: 'דילמות אישיות',
              advice: 'התייעצות כללית',
              secret_praise: 'פרגון ואהבה',
            } as const;
            await onCreatePost({
              subsite: 'ask',
              category: catMap[mood] || 'דילמות אישיות',
              title,
              body,
              city,
              price: 0,
              imageUrl: '',
              isAnonymous: true,
              pollOptions: [],
            });
          }}
        />
      )}

      {/* Next-Gen Smart Rich Composer (Formatting, Emojis, GIFs, YouTube Auto-Preview, Multi-Photo Ref) */}
      {composerOpen && (
        <form
          onSubmit={handlePublish}
          className="bg-white/92 dark:bg-[var(--portal-surface)]/92 border border-emerald-200/80 dark:border-[var(--portal-border)] rounded-2xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {ctaLabel} · <span className="text-xs font-normal text-slate-500">{config.shortLabelHe}</span>
            </h3>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--theme-accent-soft)] dark:bg-[var(--theme-accent-soft)] text-xs">
                <button
                  type="button"
                  onClick={() => setComposerTab('write')}
                  className={`px-2.5 py-1 rounded-md font-medium ${
                    composerTab === 'write'
                      ? 'bg-white dark:bg-[#17392e] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  עריכה
                </button>
                <button
                  type="button"
                  onClick={() => setComposerTab('preview')}
                  className={`px-2.5 py-1 rounded-md font-medium inline-flex items-center gap-1 ${
                    composerTab === 'preview'
                      ? 'bg-white dark:bg-[#17392e] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  תצוגה מקדימה
                </button>
              </div>
              {(subsite === 'ask' || subsite === 'tips') && (
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftAnon}
                    onChange={(e) => setDraftAnon(e.target.checked)}
                    className="rounded border-emerald-300 text-[var(--theme-accent-text)] focus:ring-emerald-500 accent-[var(--theme-accent)]"
                  />
                  אנונימי
                </label>
              )}
            </div>
          </div>

          {/* Official Editorial Alter-User Persona Selector */}
          {canUseEditorialPersonas && activePersonas.length > 0 && (
            <div className="p-2.5 rounded-xl bg-[var(--theme-accent-soft)] border border-emerald-200/80 dark:border-[var(--portal-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 text-[var(--theme-accent-text)] font-medium">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>פרסם בתור:</span>
              </div>
              <select
                value={selectedPersonaId}
                onChange={(e) => setSelectedPersonaId(e.target.value)}
                className="h-8 px-2.5 rounded-lg bg-white dark:bg-[var(--theme-accent-soft)] border border-emerald-200 dark:border-[var(--portal-border)] text-xs font-medium text-slate-900 dark:text-slate-100"
              >
                <option value="">הפרופיל האישי שלי</option>
                {activePersonas.map((p) => (
                  <option key={p.id} value={p.id}>
                    ✓ {p.displayName} ({p.badgeLabel})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 1-Click Predictive Mouse-First Intent Buttons (fewer steps, less typing) */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                {
                  label: '❓ שאלה מהירה',
                  title: 'שאלה לקהילה: ',
                  body: 'היי כולם, אשמח לדעת מה דעתכם או מה הניסיון שלכם לגבי ',
                  poll: false,
                },
                {
                  label: '💡 טיפ והמלצה',
                  title: 'טיפ שווה ששווה להכיר: ',
                  body: 'ניסיתי לאחרונה ורציתי לשתף אתכם בטיפ שעזר לי: ',
                  poll: false,
                },
                {
                  label: '✈️ חיפוש שותפים',
                  title: 'מחפש/ת שותפים ל',
                  body: 'מיקום / יעד: \nתקציב ותאריכים: \nמוזמנים להגיב או לשלוח הודעה בצ׳אט!',
                  poll: false,
                },
                {
                  label: '📊 סקר בקליק',
                  title: 'סקר מהיר: מה אתם מעדיפים?',
                  body: 'הצביעו בסקר וכתבו בתגובות למה:',
                  poll: true,
                },
                {
                  label: '🛍️ דיל / למכירה',
                  title: 'הזדמנות / למכירה: ',
                  body: 'מצב: מצוין\nאזור איסוף: ' + draftCity + '\nפרטים נוספים: ',
                  poll: false,
                },
              ] as const
            ).map((intent) => (
              <button
                key={intent.label}
                type="button"
                onClick={() => {
                  setDraftTitle(intent.title);
                  setDraftBody(intent.body);
                  if (intent.poll) {
                    setPollOpt1('אפשרות א׳');
                    setPollOpt2('אפשרות ב׳');
                  }
                  setComposerTab('write');
                }}
                className="h-8 px-2.5 rounded-lg bg-[var(--theme-accent-soft)] dark:bg-[var(--theme-accent-soft)]/85 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/60 text-slate-700 dark:text-slate-200 hover:text-[var(--theme-accent-text)] text-xs font-medium transition-colors whitespace-nowrap"
              >
                {intent.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                כותרת (הקלד בגרות / צו ראשון / רכב להשלמה אוטומטית)
              </label>
              <input
                type="text"
                required
                maxLength={VALIDATION_LIMITS.titleMax}
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder={
                  subsite === 'meme'
                    ? 'כתוב כותרת מצחיקה למיים...'
                    : subsite === 'marketplace'
                      ? 'לדוגמה: אייפון 16 פרו 256GB שמור כחדש'
                      : 'לדוגמה: שאלה על בגרות 5 יח״ל או יום המאה...'
                }
                className="w-full h-10 px-3 rounded-xl bg-[var(--theme-accent-soft)] dark:bg-[var(--theme-accent-soft)] border border-[var(--portal-border)] dark:border-[var(--portal-border)] text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                קטגוריה
              </label>
              <select
                value={draftCategory}
                onChange={(e) => setDraftCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--theme-accent-soft)] dark:bg-[var(--theme-accent-soft)] border border-[var(--portal-border)] dark:border-[var(--portal-border)] text-sm text-slate-900 dark:text-slate-100"
              >
                {config.categoriesHe
                  .filter((c) => c !== 'הכל')
                  .map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {/* Smart Predictive Text & Auto-Category Helper */}
          {activePrediction && composerTab === 'write' && (
            <div className="p-3 rounded-xl bg-[var(--theme-accent-soft)] border border-emerald-200/75 dark:border-[var(--portal-border)] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[var(--theme-accent-text)] inline-flex items-center gap-1.5">
                  <Wand2 className="w-3.5 h-3.5" />
                  השלמה חכמה לטקסט שלך:
                </span>
                {subsite === 'forum' &&
                  activePrediction.suggestedCategory &&
                  activePrediction.suggestedCategory !== draftCategory && (
                    <button
                      type="button"
                      onClick={() => setDraftCategory(activePrediction.suggestedCategory!)}
                      className="text-[11px] font-semibold text-[var(--theme-accent-text)] underline"
                    >
                      העבר לקטגוריית {activePrediction.suggestedCategory}
                    </button>
                  )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activePrediction.completions.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() =>
                      setDraftBody((prev) => (prev.trim() ? `${prev.trim()} ${phrase}` : phrase))
                    }
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-[var(--theme-accent-soft)] border border-emerald-200 dark:border-[var(--portal-border)] text-xs text-slate-700 dark:text-slate-200 hover:border-emerald-500 text-right transition-colors"
                  >
                    + {phrase}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Rich Editor Toolbar & Body / Live Preview */}
          {composerTab === 'write' ? (
            <div className="space-y-2">
              <RichTextToolbar
                onInsertSnippet={insertIntoDraftBody}
                onInsertEmoji={(emoji) => insertIntoDraftBody(emoji)}
                onInsertGif={(gifToken) => insertIntoDraftBody(`\n${gifToken}\n`)}
              />
              <textarea
                ref={bodyTextareaRef}
                rows={4}
                maxLength={VALIDATION_LIMITS.bodyMax}
                value={draftBody}
                onChange={(e) => setDraftBody(e.target.value)}
                placeholder="כתוב כאן... הדבק קישור YouTube לתצוגה מקדימה אוטומטית, השתמש בסרגל העריכה, או הוסף GIF ואימוג׳ים."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 resize-y"
              />
              {draftYouTubeRefs.length > 0 && (
                <div className="text-xs text-[var(--theme-accent-text)]">
                  זוהה קישור YouTube ({draftYouTubeRefs.length}) — תצוגה מקדימה אינטראקטיבית תוצג אוטומטית בפוסט!
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3 min-h-[120px]">
              <div className="text-xs font-medium text-slate-500">תצוגה מקדימה חיה:</div>
              <h4 className="text-base font-bold text-slate-900 dark:text-white">
                {draftTitle || 'כותרת הפוסט שלך...'}
              </h4>
              <RichContentRenderer text={buildComposedBody() || 'התוכן, ה-GIF והסרטונים יופיעו כאן...'} />
            </div>
          )}

          {/* 1-Click Tagging Bank */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              <Hash className="w-3.5 h-3.5" />
              תגיות מהירות (עד 6)
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {suggestedTagsForCategory.map((tag) => {
                const selected = draftTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleDraftTag(tag)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                      selected
                        ? 'bg-[var(--theme-accent)] border-[var(--theme-accent)] text-white'
                        : 'bg-[var(--theme-accent-soft)] dark:bg-[var(--theme-accent-soft)] border-[var(--portal-border)] dark:border-[var(--portal-border)] text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
              {draftTags
                .filter((t) => !suggestedTagsForCategory.includes(t))
                .map((custom) => (
                  <button
                    key={custom}
                    type="button"
                    onClick={() => toggleDraftTag(custom)}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--theme-accent)] border border-[var(--theme-accent)] text-white"
                  >
                    #{custom} ×
                  </button>
                ))}
              <div className="inline-flex items-center gap-1">
                <input
                  type="text"
                  maxLength={24}
                  value={customTagInput}
                  onChange={(e) => setCustomTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomTag();
                    }
                  }}
                  placeholder="+ תגית..."
                  className="w-24 h-7 px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                />
                {customTagInput.trim() && (
                  <button
                    type="button"
                    onClick={addCustomTag}
                    className="h-7 px-2 rounded-lg bg-slate-800 text-white text-[11px]"
                  >
                    הוסף
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                עיר / אזור
              </label>
              <select
                value={draftCity}
                onChange={(e) => setDraftCity(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              >
                {ISRAEL_CITIES.map((city) => (
                  <option key={city.name} value={city.name}>
                    {city.name}
                  </option>
                ))}
              </select>
            </div>

            {subsite === 'marketplace' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  מחיר בשקלים (₪)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50000000}
                  value={draftPrice}
                  onChange={(e) => setDraftPrice(e.target.value)}
                  placeholder="0 למסירה"
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
            )}

            <div className={subsite === 'marketplace' ? '' : 'sm:col-span-2'}>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                תמונות ייחוס מצורפות (עד 4 מהמכשיר / גלריה / קישור)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => void handlePhotoUpload(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="h-10 px-3 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingPhoto ? 'מעלה...' : 'העלה תמונות ייחוס'}
                </button>
                <select
                  value={IMAGE_PRESETS.some((p) => p.url === draftImage) ? draftImage : 'custom'}
                  onChange={(e) => {
                    if (e.target.value !== 'custom') setDraftImage(e.target.value);
                  }}
                  className="h-10 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                >
                  {IMAGE_PRESETS.map((preset) => (
                    <option key={preset.label} value={preset.url}>
                      {preset.label}
                    </option>
                  ))}
                  {!IMAGE_PRESETS.some((p) => p.url === draftImage) && (
                    <option value="custom">תמונה מותאמת</option>
                  )}
                </select>
                <div className="relative flex-1 min-w-[140px]">
                  <ImageIcon className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    dir="ltr"
                    value={draftImage.startsWith('local-img:') ? 'תמונה הועלתה מהמכשיר ✓' : draftImage}
                    onChange={(e) => setDraftImage(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-10 pr-8 pl-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {(previewDraftImageSrc || extraRefPhotos.length > 0) && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {previewDraftImageSrc && (
                    <div className="relative h-20 w-28 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                      <ResilientMedia
                        src={previewDraftImageSrc}
                        alt="תמונה ראשית"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setDraftImage('')}
                        aria-label="הסר תמונה ראשית"
                        className="absolute top-1 left-1 w-5 h-5 rounded-full bg-slate-950/75 text-white flex items-center justify-center"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                  {extraRefPhotos.map((token, i) => {
                    const src = resolveLocalImageSrc(token);
                    if (!src) return null;
                    return (
                      <div
                        key={token}
                        className="relative h-20 w-28 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700"
                      >
                        <ResilientMedia
                          src={src}
                          alt={`ייחוס ${i + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setExtraRefPhotos((prev) => prev.filter((item) => item !== token))
                          }
                          aria-label="הסר תמונת ייחוס"
                          className="absolute top-1 left-1 w-5 h-5 rounded-full bg-slate-950/75 text-white flex items-center justify-center"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {subsite === 'ask' && (
            <div className="space-y-2">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                אפשרויות סקר ייעוץ (אופציונלי — עד 3 אפשרויות)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  maxLength={80}
                  value={pollOpt1}
                  onChange={(e) => setPollOpt1(e.target.value)}
                  placeholder="אפשרות 1"
                  className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  maxLength={80}
                  value={pollOpt2}
                  onChange={(e) => setPollOpt2(e.target.value)}
                  placeholder="אפשרות 2"
                  className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  maxLength={80}
                  value={pollOpt3}
                  onChange={(e) => setPollOpt3(e.target.value)}
                  placeholder="אפשרות 3"
                  className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {formError && <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              ביטול
            </button>
            <button
              type="submit"
              disabled={submittingPost}
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold theme-accent-btn disabled:opacity-60 transition-opacity"
            >
              {submittingPost
                ? 'מפרסם...'
                : subsite === 'marketplace'
                  ? 'פרסם מודעה'
                  : subsite === 'tips'
                    ? 'שתף טיפ'
                    : 'פרסם עכשיו'}
            </button>
          </div>
        </form>
      )}

      {/* Collapsible User / Community Post Statistics Summary (Views, Regions & Viewer Ages) */}
      {authorStatsSummary && authorStatsSummary.totalPosts > 0 && (
        <UserPostStatsCard
          titleHe={onlyMine && currentUid ? 'סטטיסטיקות הפוסטים שלי' : `סטטיסטיקות צפייה · ${config.shortLabelHe}`}
          summary={authorStatsSummary}
        />
      )}

      {/* Feed Content — Scales smoothly with wider viewports */}
      {filteredPosts.length === 0 ? (
        <div className="bg-white/90 dark:bg-[var(--portal-surface)]/90 border border-[var(--portal-border)] dark:border-[var(--portal-border)] rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            עדיין אין פוסטים שמתאימים לסינון הזה
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            אפשר לנקות את הסינון או לפתוח פוסט חדש ב{config.shortLabelHe}.
          </p>
        </div>
      ) : (
        <div
          className={
            subsite === 'marketplace'
              ? 'grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4 lg:gap-5'
              : subsite === 'meme'
                ? 'max-w-xl lg:max-w-2xl mx-auto space-y-5'
                : 'space-y-4'
          }
        >
          {filteredPosts.slice(0, visibleCount).map((post, idx) => {
            const myPostVote = votesMap[`post:${post.id}`] || (likedPostIds.has(post.id) ? 1 : 0);
            const karmaScore = getEffectiveKarma(post);
            const myVote = votedPollMap[post.id];
            const isExpanded = expandedPostId === post.id;
            const isOwner = Boolean(currentUid && post.authorId === currentUid && !post.isDemo);
            const canModerate = Boolean(canModHere && !post.isDemo);
            const canModerateDeleteOther = Boolean(canModHere && !isOwner && !post.isDemo);
            const isEditing = editingPostId === post.id;
            const isLocked = lockedThreadIds.has(post.id);
            const distKm = distanceBetweenCitiesKm(detectedCity, post.city);
            const resolvedImg = resolveLocalImageSrc(post.imageUrl);
            const parsedRich = parseRichMediaContent(post.body || '');
            const extraOrchCount = post.isDemo ? (orchestratedComments[post.id]?.length || 0) : 0;
            const localReplyCount = localCommentsByPost[post.id]?.length || 0;
            const totalCommentsCount = post.commentsCount + extraOrchCount + localReplyCount;

            const openReading = () => {
              if (!isExpanded) {
                onRecordView?.(post);
                onOpenReadingTab?.(post);
                setExpandedPostId(post.id);
              } else {
                setExpandedPostId(null);
              }
            };
            const isNotebookCompact = viewMode === 'notebook' && subsite !== 'marketplace' && !isExpanded && !isEditing;

            const hasOtherFocused = Boolean(expandedPostId && !isExpanded);

            const nuggetAfterPost =
              subsite !== 'marketplace'
                ? dailyNuggets.getNuggetAfterIndex(idx, {
                    firstAfterIndex: 3,
                    everyN: 5,
                  })
                : null;
            const nuggetNode = nuggetAfterPost ? (
              <DailyNuggetCard
                key={`subsite-nugget-${nuggetAfterPost.id}`}
                item={nuggetAfterPost}
                liked={Boolean(dailyNuggets.state.likedIds[nuggetAfterPost.id])}
                saved={Boolean(dailyNuggets.state.savedIds[nuggetAfterPost.id])}
                vote={dailyNuggets.state.votes[nuggetAfterPost.id]}
                quizResult={dailyNuggets.state.quizResults[nuggetAfterPost.id]}
                pollChoice={dailyNuggets.state.pollVotes[nuggetAfterPost.id]}
                challengeAccepted={Boolean(
                  dailyNuggets.state.acceptedChallenges[nuggetAfterPost.id],
                )}
                canShowAnother={dailyNuggets.getPoolCount(nuggetAfterPost.category) > 1}
                onToggleLike={dailyNuggets.toggleLike}
                onToggleSave={dailyNuggets.toggleSave}
                onVote={dailyNuggets.voteReaction}
                onAnswerQuiz={dailyNuggets.answerQuiz}
                onVotePoll={dailyNuggets.votePoll}
                onToggleChallenge={dailyNuggets.toggleChallengeAccepted}
                onShowAnother={dailyNuggets.showAnotherInCategory}
                onDismiss={dailyNuggets.dismissCategoryForToday}
              />
            ) : null;

            if (subsite === 'ask' && !isExpanded && !isEditing && (!post.pollOptions || post.pollOptions.length === 0)) {
              return (
                <Fragment key={post.id}>
                  <div id={`article-${post.id}`}>
                    <AnonymousConfessionCard
                      post={post}
                      onOpenPost={() => openReading()}
                      onSharePost={onSharePost}
                      onReportPost={!isOwner ? onReportPost : undefined}
                    />
                  </div>
                  {nuggetNode}
                </Fragment>
              );
            }

            return (
              <Fragment key={post.id}>
              <article
                id={`article-${post.id}`}
                ref={(el) =>
                  observePostInView(el, {
                    postId: post.id,
                    title: post.title,
                    subsite: post.subsite,
                    authorName: post.authorName,
                  })
                }
                className={`bg-white dark:bg-[#0d1412] border rounded-[3px] overflow-hidden flex flex-col justify-between transition-colors duration-100 ${
                  isExpanded
                    ? 'border-[var(--theme-accent)]/80 dark:border-emerald-500/65'
                    : hasOtherFocused
                      ? 'border-slate-200/80 dark:border-slate-800/80 opacity-80 hover:opacity-100'
                      : highlightedArticleId === post.id
                        ? 'border-[var(--theme-accent)]/80 dark:border-emerald-500/65'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {isExpanded && (
                  <div className="px-3.5 sm:px-4 py-1 bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-slate-600 dark:text-slate-300">
                      אשכול פתוח
                    </span>
                    <button
                      type="button"
                      onClick={() => setExpandedPostId(null)}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-2 transition-colors duration-100"
                    >
                      <X className="w-3 h-3" />
                      <span>סגור אשכול</span>
                    </button>
                  </div>
                )}
                <div>
                  {/* Primary Image block — 9GAG memes render tall/narrow vertically (not wide!) */}
                  {resolvedImg && !isEditing && (
                    <div
                      onClick={openReading}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openReading();
                        }
                      }}
                      className={`relative overflow-hidden cursor-pointer border-b border-slate-200/70 dark:border-slate-800 ${
                        subsite === 'meme'
                          ? 'bg-slate-950/[0.04] dark:bg-black/45 flex items-center justify-center min-h-[280px] max-h-[680px]'
                          : isNotebookCompact
                            ? 'bg-slate-100 dark:bg-slate-900 max-h-[230px]'
                            : 'bg-slate-100 dark:bg-slate-900 aspect-[16/9]'
                      }`}
                    >
                      <ResilientMedia
                        src={resolvedImg}
                        alt={post.title}
                        priority={idx === 0}
                        className={`w-full ${
                          subsite === 'meme'
                            ? 'max-h-[680px] min-h-[280px] object-contain'
                            : isNotebookCompact
                              ? 'max-h-[230px] object-cover'
                              : 'h-full object-cover'
                        }`}
                      />
                      {subsite === 'marketplace' && (
                        <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-[3px] bg-slate-900/90 text-white text-xs font-bold font-mono tabular-nums border border-white/15">
                          {formatShekels(post.price)}
                        </div>
                      )}
                    </div>
                  )}

                  <div className={`${isNotebookCompact ? 'px-3.5 py-2.5 sm:px-4 sm:py-3 space-y-1.5' : 'px-3.5 py-3 sm:px-4 sm:py-3.5 space-y-2'}`}>
                    {/* Compact Inline Metadata + Self-Moderation Row */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {!post.isAnonymous && onOpenProfilePeek ? (
                          <button
                            type="button"
                            onClick={() =>
                              handlePeekAuthor(
                                post.authorId,
                                post.authorName,
                                post.authorAvatar,
                                post.city,
                              )
                            }
                            aria-label={`פתח כרטיס פרופיל של ${post.authorName}`}
                            className="shrink-0 hover:opacity-85 transition-opacity duration-100"
                          >
                            <UserAvatar
                              src={post.authorAvatar}
                              name={post.authorName}
                              size="xs"
                            />
                          </button>
                        ) : (
                          <div className="shrink-0">
                            <UserAvatar
                              src={post.isAnonymous ? '' : post.authorAvatar}
                              name={post.isAnonymous ? 'אנונימי' : post.authorName}
                              size="xs"
                            />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 text-right text-[11.5px] text-slate-500 dark:text-slate-400 leading-tight break-words">
                          {!post.isAnonymous && onOpenProfilePeek ? (
                            <button
                              type="button"
                              onClick={() =>
                                handlePeekAuthor(
                                  post.authorId,
                                  post.authorName,
                                  post.authorAvatar,
                                  post.city,
                                )
                              }
                              className="font-semibold text-slate-800 dark:text-slate-200 hover:text-[var(--theme-accent-text)] hover:underline underline-offset-2 transition-colors duration-100"
                            >
                              {post.authorName}
                            </button>
                          ) : (
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {post.isAnonymous ? 'חבר אנונימי' : post.authorName}
                            </span>
                          )}
                          {post.isOfficialEditorial && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[var(--theme-accent-text)]">
                                <ShieldCheck className="w-3 h-3 inline" />
                                מאומת
                              </span>
                            </>
                          )}
                          {post.isPinned && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                                <Pin className="w-3 h-3 inline" />
                                נעוץ
                              </span>
                            </>
                          )}
                          <span aria-hidden="true"> · </span>
                          <span>{post.category}</span>
                          {subsite === 'marketplace' && post.city && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>{post.city}</span>
                              {distKm !== null && distKm > 0 && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span className="tabular-nums">{distKm} ק"מ</span>
                                </>
                              )}
                            </>
                          )}
                          <span aria-hidden="true"> · </span>
                          <span className="tabular-nums">{formatHebrewTimeAgo(post.createdAt)}</span>
                          {isLocked && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="text-amber-600 dark:text-amber-400 font-medium">
                                תגובות נעולות
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {subsite === 'marketplace' && !resolvedImg && (
                          <span className="text-xs font-bold text-[var(--theme-accent-text)] font-mono tabular-nums">
                            {formatShekels(post.price)}
                          </span>
                        )}

                        {isOwner && !isEditing && (
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <button
                              type="button"
                              onClick={() => startEditingPost(post)}
                              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-2 inline-flex items-center gap-0.5 transition-colors duration-100"
                              title="ערוך פוסט"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>ערוך</span>
                            </button>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                            <button
                              type="button"
                              onClick={() => toggleThreadLock(post.id)}
                              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-2 inline-flex items-center gap-0.5 transition-colors duration-100"
                              title={isLocked ? 'פתח תגובות' : 'נעל תגובות (ניהול עצמי)'}
                            >
                              {isLocked ? (
                                <Unlock className="w-3 h-3 text-amber-600" />
                              ) : (
                                <Lock className="w-3 h-3" />
                              )}
                              <span>{isLocked ? 'פתח' : 'נעל'}</span>
                            </button>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                            {confirmDeleteId === post.id ? (
                              <span className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onDeletePost(post.id, 'author');
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-1.5 py-0.5 rounded-[2px] bg-rose-600 text-white font-medium"
                                >
                                  אשר מחיקה
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="hover:underline text-slate-500 dark:text-slate-400"
                                >
                                  ביטול
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(post.id)}
                                className="text-rose-600 dark:text-rose-400 hover:underline underline-offset-2 inline-flex items-center gap-0.5 transition-colors duration-100"
                                title="מחק פוסט"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>מחק</span>
                              </button>
                            )}
                          </div>
                        )}

                        {canModerate && !isEditing && (
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            {onPinPost && (
                              <button
                                type="button"
                                onClick={() => void onPinPost(post)}
                                className={`inline-flex items-center gap-0.5 hover:underline underline-offset-2 transition-colors duration-100 ${
                                  post.isPinned
                                    ? 'text-amber-700 dark:text-amber-300 font-medium'
                                    : 'hover:text-slate-900 dark:hover:text-slate-100'
                                }`}
                                title={post.isPinned ? 'בטל נעיצת פוסט' : 'נעץ פוסט בראש הקהילה'}
                              >
                                <Pin className="w-3 h-3" />
                                <span>{post.isPinned ? 'בטל נעיצה' : 'נעץ'}</span>
                              </button>
                            )}
                            {canModerateDeleteOther && (
                              confirmDeleteId === post.id ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await onDeletePost(post.id, 'moderator');
                                      setConfirmDeleteId(null);
                                    }}
                                    className="px-1.5 py-0.5 rounded-[2px] bg-rose-600 text-white font-medium"
                                  >
                                    אשר הסרת מנהל
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="hover:underline text-slate-500 dark:text-slate-400"
                                  >
                                    ביטול
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(post.id)}
                                  className="text-rose-600 dark:text-rose-400 hover:underline underline-offset-2 inline-flex items-center gap-0.5 transition-colors duration-100"
                                  title="הסר פוסט (מודרציה)"
                                >
                                  <ShieldAlert className="w-3 h-3" />
                                  <span>הסר כמנהל</span>
                                </button>
                              )
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Inline Self-Moderation Edit Form */}
                    {isEditing ? (
                      <div className="space-y-2.5 pt-1">
                        <input
                          type="text"
                          maxLength={VALIDATION_LIMITS.titleMax}
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-[3px] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100"
                        />
                        <RichTextToolbar
                          onInsertSnippet={(before, after = '', placeholder = '') =>
                            setEditBody((prev) => `${prev}${before}${placeholder}${after}`)
                          }
                          onInsertEmoji={(emoji) => setEditBody((prev) => `${prev}${emoji}`)}
                          onInsertGif={(token) => setEditBody((prev) => `${prev}\n${token}\n`)}
                        />
                        <textarea
                          rows={3}
                          maxLength={VALIDATION_LIMITS.bodyMax}
                          value={editBody}
                          onChange={(e) => setEditBody(e.target.value)}
                          className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <select
                              value={editCategory}
                              onChange={(e) => setEditCategory(e.target.value)}
                              className="h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                            >
                              {config.categoriesHe
                                .filter((c) => c !== 'הכל')
                                .map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                            </select>
                            <select
                              value={editCity}
                              onChange={(e) => setEditCity(e.target.value)}
                              className="h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                            >
                              {ISRAEL_CITIES.map((c) => (
                                <option key={c.name} value={c.name}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingPostId(null)}
                              className="h-8 px-3 rounded-lg text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              ביטול
                            </button>
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={() => void handleSaveEdit(post)}
                              className="h-8 px-4 rounded-lg theme-accent-btn text-xs font-medium transition-colors"
                            >
                              {savingEdit ? 'שומר...' : 'שמור עריכה'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={openReading}
                          className="block w-full text-right group/title focus-visible:outline-none"
                        >
                          <h3 className="text-[16px] sm:text-[17.5px] font-display font-bold tracking-[-0.01em] text-slate-900 dark:text-white group-hover/title:text-[var(--theme-accent-text)] leading-snug transition-colors duration-100">
                            {cleanDisplayText(post.title)}
                          </h3>
                        </button>

                        {post.body && (
                          isNotebookCompact ? (
                            <div
                              onClick={openReading}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  openReading();
                                }
                              }}
                              className="cursor-pointer space-y-1"
                            >
                              <p className="text-[13.5px] sm:text-[14.5px] text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                                {cleanDisplayText(post.body.replace(/\[(?:gif|img):[^\]]+\]/g, ''))}
                              </p>
                              {post.body.length > 130 && (
                                <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--theme-accent-text)] hover:underline underline-offset-2">
                                  <BookOpen className="w-3 h-3" />
                                  פתח לקריאה מלאה
                                </span>
                              )}
                            </div>
                          ) : (
                            <RichContentRenderer
                              text={post.body}
                              onTagClick={(tag) => setActiveTagFilter(tag === activeTagFilter ? '' : tag)}
                            />
                          )
                        )}

                        {parsedRich.tags.length > 0 && !isNotebookCompact && (
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px]">
                            {parsedRich.tags.map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => setActiveTagFilter(tag === activeTagFilter ? '' : tag)}
                                className="text-slate-500 dark:text-slate-400 hover:text-[var(--theme-accent-text)] hover:underline underline-offset-2 font-medium transition-colors duration-100"
                              >
                                #{tag}
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    )}

                    {/* Interactive Poll for Ask People */}
                    {subsite === 'ask' && post.pollOptions && post.pollOptions.length > 0 && (
                      <div className="pt-1 space-y-1.5">
                        {post.pollOptions.map((opt, optIdx) => {
                          const picked = myVote === optIdx;
                          const basePct = Math.round(
                            100 / post.pollOptions.length +
                              (optIdx === 0 ? 11 : optIdx === 1 ? -4 : -7),
                          );
                          const displayPct = picked
                            ? Math.min(82, basePct + 6)
                            : Math.max(10, basePct);

                          return (
                            <button
                              key={`${post.id}-opt-${optIdx}`}
                              type="button"
                              onClick={() => {
                                if (!currentUid) {
                                  onRequireLogin();
                                  return;
                                }
                                void onReactPost(post, optIdx);
                              }}
                              className={`w-full relative overflow-hidden text-right px-3 py-2 rounded-[3px] border text-xs font-medium transition-colors duration-100 flex items-center justify-between gap-3 ${
                                picked
                                  ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent-text)]'
                                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              <span className="relative z-10 flex items-center gap-2">
                                {picked && <Check className="w-3.5 h-3.5 text-[var(--theme-accent-text)]" />}
                                {opt}
                              </span>
                              {myVote !== undefined && (
                                <span className="relative z-10 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                  {displayPct}%
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Retro Typographic Action Bar: Compact Inline Votes + Text-Link Actions */}
                <div className="px-3.5 sm:px-4 py-1.5 border-t border-slate-200/75 dark:border-slate-800/90 flex items-center justify-between gap-x-3 gap-y-1 flex-wrap text-[11.5px]">
                  <div className="flex items-center gap-x-2.5 gap-y-1 flex-wrap">
                    {/* Context-Based Reaction Control: Marketplace = Heart, Tips = Flower, Forum/Meme/Ask = Compact Inline Arrows */}
                    {subsite === 'marketplace' ? (
                      <button
                        type="button"
                        onClick={() => onVoteKarma(`post:${post.id}`, 1, post)}
                        aria-label="מתעניין במודעה"
                        title="שמור עניין במודעה"
                        className={`inline-flex items-center gap-1 py-0.5 font-medium transition-colors duration-100 hover:underline underline-offset-2 ${
                          myPostVote === 1
                            ? 'text-rose-600 dark:text-rose-400 font-semibold'
                            : 'text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${myPostVote === 1 ? 'fill-current' : ''}`} />
                        <span className="font-mono tabular-nums">{Math.max(0, karmaScore)}</span>
                      </button>
                    ) : subsite === 'tips' ? (
                      <button
                        type="button"
                        onClick={() => onVoteKarma(`post:${post.id}`, 1, post)}
                        aria-label="הטיפ עזר לי"
                        title="תודה — הטיפ עזר לי"
                        className={`inline-flex items-center gap-1 py-0.5 font-medium transition-colors duration-100 hover:underline underline-offset-2 ${
                          myPostVote === 1
                            ? 'text-[var(--theme-accent-text)] font-semibold'
                            : 'text-slate-600 dark:text-slate-400 hover:text-[var(--theme-accent-text)]'
                        }`}
                      >
                        <Flower2 className="w-3.5 h-3.5" />
                        <span>עזר לי</span>
                        <span className="font-mono tabular-nums">({Math.max(0, karmaScore)})</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 select-none">
                        <button
                          type="button"
                          onClick={() => onVoteKarma(`post:${post.id}`, 1, post)}
                          aria-label="הצבעה למעלה / לייק"
                          title="הצבע למעלה"
                          className={`px-1 py-0.5 rounded-[2px] inline-flex items-center leading-none transition-colors duration-100 ${
                            myPostVote === 1
                              ? 'text-[var(--theme-accent-text)] font-bold'
                              : 'text-slate-500 dark:text-slate-400 hover:text-[var(--theme-accent-text)]'
                          }`}
                        >
                          {subsite === 'meme' ? (
                            <ThumbsUp className="w-3.5 h-3.5" />
                          ) : (
                            <span aria-hidden="true" className="text-[11px] leading-none">▲</span>
                          )}
                        </button>

                        <motion.span
                          key={karmaScore}
                          initial={shouldReduceMotion ? false : { opacity: 0.7 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.1 }}
                          className={`px-1 text-[12px] font-mono font-bold tabular-nums ${
                            myPostVote === 1
                              ? 'text-[var(--theme-accent-text)]'
                              : myPostVote === -1
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {karmaScore}
                        </motion.span>

                        <button
                          type="button"
                          onClick={() => onVoteKarma(`post:${post.id}`, -1, post)}
                          aria-label="הצבעה למטה / דיסלייק"
                          title="הצבע למטה"
                          className={`px-1 py-0.5 rounded-[2px] inline-flex items-center leading-none transition-colors duration-100 ${
                            myPostVote === -1
                              ? 'text-rose-600 dark:text-rose-400 font-bold'
                              : 'text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400'
                          }`}
                        >
                          {subsite === 'meme' ? (
                            <ThumbsDown className="w-3.5 h-3.5" />
                          ) : (
                            <span aria-hidden="true" className="text-[11px] leading-none">▼</span>
                          )}
                        </button>
                      </span>
                    )}

                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const willOpen = !isExpanded;
                        openReading();
                        if (willOpen) {
                          window.setTimeout(() => {
                            commentInputRef.current?.focus();
                          }, 60);
                        }
                      }}
                      title={isExpanded ? 'סגור דף פוסט' : `פתח קריאה ותגובות (${totalCommentsCount})`}
                      aria-label={`${totalCommentsCount} תגובות`}
                      aria-expanded={isExpanded}
                      className={`inline-flex items-center gap-1 py-0.5 hover:underline underline-offset-2 transition-colors duration-100 whitespace-nowrap ${
                        isExpanded
                          ? 'text-[var(--theme-accent-text)] font-semibold'
                          : 'text-slate-700 dark:text-slate-300 hover:text-[var(--theme-accent-text)] font-medium'
                      }`}
                    >
                      <span className="tabular-nums">{totalCommentsCount}</span>
                      <span>תגובות</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(post.id)}
                      aria-pressed={favoritePostIds.has(post.id)}
                      aria-label={favoritePostIds.has(post.id) ? 'הסר ממועדפים' : 'שמור למועדפים'}
                      title={favoritePostIds.has(post.id) ? 'הסר ממועדפים' : 'שמור למועדפים לחזרה מהירה'}
                      className={`inline-flex items-center gap-1 py-0.5 hover:underline underline-offset-2 transition-colors duration-100 whitespace-nowrap ${
                        favoritePostIds.has(post.id)
                          ? 'text-amber-700 dark:text-amber-300 font-semibold'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      <Star
                        className={`w-3 h-3 ${
                          favoritePostIds.has(post.id) ? 'fill-amber-400 text-amber-500' : ''
                        }`}
                      />
                      <span>{favoritePostIds.has(post.id) ? 'שמור' : 'שמור'}</span>
                    </button>

                    {onToggleFollowPost && (
                      <button
                        type="button"
                        onClick={() => onToggleFollowPost(post)}
                        aria-pressed={Boolean(followedPostIds?.has(post.id))}
                        aria-label={followedPostIds?.has(post.id) ? 'עוקב אחרי תגובות' : 'עקוב אחרי תגובות'}
                        title={
                          followedPostIds?.has(post.id)
                            ? 'עוקב אחרי תגובות חדשות (התראה אדומה פעילה) — לחץ לביטול'
                            : 'עקוב אחרי תגובות חדשות בדיון (נקודה אדומה בהתראות)'
                        }
                        className={`inline-flex items-center gap-1 py-0.5 hover:underline underline-offset-2 transition-colors duration-100 whitespace-nowrap ${
                          followedPostIds?.has(post.id)
                            ? 'text-rose-600 dark:text-rose-400 font-semibold'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        <span>{followedPostIds?.has(post.id) ? 'עוקב' : 'עקוב'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onSharePost(post)}
                      title="שתף קישור ישיר לפוסט"
                      aria-label="שתף פוסט"
                      className="inline-flex items-center gap-1 py-0.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-2 transition-colors duration-100 whitespace-nowrap"
                    >
                      <span>שתף</span>
                    </button>

                    {isPostShareablePublicly(post.subsite) && (
                      <>
                        <a
                          href={buildWhatsAppShareUrl(
                            post.title || 'דיון ב-chatfxp.com',
                            `${typeof window !== 'undefined' ? window.location.origin : 'https://chatfxp.com'}${getPublicSharePath(post.subsite)}?utm_source=whatsapp`,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="שתף בוואטסאפ"
                          aria-label="שתף בוואטסאפ"
                          className="inline-flex items-center gap-1 py-0.5 text-slate-500 dark:text-slate-400 hover:text-[var(--theme-accent-text)] hover:underline underline-offset-2 transition-colors duration-100 whitespace-nowrap"
                        >
                          <span>וואטסאפ</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => {
                            void handleInviteFriendForPost(post);
                          }}
                          title="הזמן חבר/ה לדיון זה (העתקת קישור אישי)"
                          aria-label="הזמן חבר/ה לדיון זה"
                          className={`inline-flex items-center gap-1 py-0.5 hover:underline underline-offset-2 transition-colors duration-100 whitespace-nowrap ${
                            copiedInvitePostId === post.id
                              ? 'text-[var(--theme-accent-text)] font-semibold'
                              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                          }`}
                        >
                          <span>{copiedInvitePostId === post.id ? 'הועתק!' : 'הזמן חבר/ה'}</span>
                        </button>
                      </>
                    )}

                    {onReportPost && !isOwner && (
                      <button
                        type="button"
                        onClick={() => onReportPost(post)}
                        title="דווח או חסום תוכן זה"
                        aria-label="דווח או חסום פוסט"
                        className="inline-flex items-center gap-1 py-0.5 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:underline underline-offset-2 transition-colors duration-100 whitespace-nowrap"
                      >
                        <span>דווח / חסום</span>
                      </button>
                    )}
                  </div>

                  {!post.isAnonymous && post.authorId !== currentUid && (
                    <div className="flex items-center gap-2.5 shrink-0">
                      {subsite === 'marketplace' && post.price > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!currentUid) {
                              onRequireLogin();
                              return;
                            }
                            void onMessageAuthor(
                              post,
                              `היי ${post.authorName}, לגבי "${post.title}" (${formatShekels(post.price)}) — האם עדיין רלוונטי?`,
                            );
                          }}
                          className="py-0.5 text-[11.5px] font-medium text-[var(--theme-accent-text)] hover:underline underline-offset-2 transition-colors duration-100 whitespace-nowrap"
                        >
                          הצע מחיר
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentUid) {
                            onRequireLogin();
                            return;
                          }
                          void onMessageAuthor(post);
                        }}
                        title={subsite === 'marketplace' ? 'הודעה למוכר' : 'צ׳אט עם הכותב'}
                        aria-label={subsite === 'marketplace' ? 'הודעה למוכר' : 'צ׳אט עם הכותב'}
                        className="inline-flex items-center gap-1 py-0.5 text-[11.5px] font-medium text-[var(--theme-accent-text)] hover:underline underline-offset-2 transition-colors duration-100 whitespace-nowrap"
                      >
                        <MessageCircle className="w-3 h-3 shrink-0" />
                        <span>
                          {subsite === 'marketplace' ? 'הודעה למוכר' : 'צ׳אט עם הכותב'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Quiet Muted Secondary Stats Line (De-emphasized Views & Region Toggle) */}
                <div className="px-3.5 sm:px-4 py-1 border-t border-slate-100 dark:border-slate-800/60">
                  {getPostStat ? (
                    <PostAnalyticsBadge
                      post={post}
                      stat={getPostStat(post)}
                      onRecordView={onRecordView}
                    />
                  ) : (
                    <PostViewStatsPill post={post} />
                  )}
                </div>

                {/* Slim Retro Thread Comments Area + Typographic Pagination + Minimal Fast Composer */}
                {isExpanded && (
                  <div className="px-3.5 sm:px-4 py-2.5 bg-slate-50/60 dark:bg-slate-950/35 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
                    {/* Compact Typographic Pagination Control */}
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/70 dark:border-slate-800/80 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-mono tabular-nums">
                        דף {idx + 1} מתוך {filteredPosts.length}
                      </span>
                      <div className="flex items-center gap-2">
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const prevPost = filteredPosts[idx - 1];
                              onRecordView?.(prevPost);
                              onOpenReadingTab?.(prevPost);
                              setExpandedPostId(prevPost.id);
                              document
                                .getElementById(`article-${prevPost.id}`)
                                ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            }}
                            className="inline-flex items-center gap-0.5 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-2 transition-colors duration-100"
                          >
                            <ChevronRight className="w-3 h-3" />
                            <span>הקודם</span>
                          </button>
                        )}
                        {idx > 0 && idx < filteredPosts.length - 1 && (
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                        )}
                        {idx < filteredPosts.length - 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextPost = filteredPosts[idx + 1];
                              onRecordView?.(nextPost);
                              onOpenReadingTab?.(nextPost);
                              setExpandedPostId(nextPost.id);
                              document
                                .getElementById(`article-${nextPost.id}`)
                                ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            }}
                            className="inline-flex items-center gap-0.5 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-2 transition-colors duration-100"
                          >
                            <span>הבא</span>
                            <ChevronLeft className="w-3 h-3" />
                          </button>
                        )}
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                        <button
                          type="button"
                          onClick={() => setExpandedPostId(null)}
                          aria-label="סגור דף פוסט"
                          title="סגור תצוגת דף"
                          className="text-slate-400 hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-2 transition-colors duration-100"
                        >
                          סגור
                        </button>
                      </div>
                    </div>

                    {/* AskPeople (ask) Asker Follow-Up Update ("עדכון מהשואל") */}
                    {subsite === 'ask' && (
                      <div className="space-y-1.5 pb-1.5 border-b border-slate-200/70 dark:border-slate-800">
                        {askerUpdatesByPost[post.id] && (
                          <div className="px-2.5 py-1.5 rounded-[3px] bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-900/50 text-xs text-slate-800 dark:text-amber-100">
                            <span className="font-semibold text-amber-800 dark:text-amber-300">
                              עדכון מהשואל/ת:{' '}
                            </span>
                            <span>{askerUpdatesByPost[post.id]}</span>
                          </div>
                        )}
                        {(!post.isDemo && currentUid === post.authorId) && (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={askerUpdateDraft}
                              onChange={(e) => setAskerUpdateDraft(e.target.value)}
                              placeholder="הוסף עדכון מהשואל (מה קרה בסוף?)..."
                              className="flex-1 h-7.5 px-2 rounded-[3px] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveAskerUpdate(post.id)}
                              disabled={!askerUpdateDraft.trim()}
                              className="h-7.5 px-2.5 rounded-[3px] theme-accent-btn text-xs font-medium disabled:opacity-50"
                            >
                              פרסם
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Stips (tips) 5-Flower Per-Question Counter */}
                    {subsite === 'tips' && comments.length > 0 && (
                      <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300 py-0.5 border-b border-slate-200/60 dark:border-slate-800">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <Flower2 className="w-3 h-3 text-[var(--theme-accent-text)]" />
                          <span>חלוקת פרחים לתשובות הטובות ביותר</span>
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-[var(--theme-accent-text)]">
                          {Math.max(0, 5 - (stipsFlowersByPost[post.id]?.length || 0))}/5 פרחים
                        </span>
                      </div>
                    )}

                    {comments.length === 0 ? (
                      <p className="text-[11.5px] text-slate-500 dark:text-slate-400 py-0.5">
                        עדיין אין תגובות. היה הראשון להגיב.
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-200/65 dark:divide-slate-800/75">
                        {comments.map((c) => {
                          const canDeleteComment = Boolean(
                            currentUid && c.authorId === currentUid && !post.isDemo,
                          );
                          const cVote = votesMap[`comment:${c.id}`] || 0;
                          const cKarma = 2 + cVote;
                          const postFlowers = stipsFlowersByPost[post.id] || [];
                          const hasFlower = postFlowers.includes(c.id);
                          const flowersLeft = Math.max(0, 5 - postFlowers.length);

                          return (
                            <li
                              key={c.id}
                              className={`flex items-start justify-between gap-2 text-xs py-1.5 first:pt-0.5 last:pb-0.5 transition-colors duration-100 ${
                                hasFlower || (subsite === 'ask' && cVote === 1)
                                  ? 'px-2 my-1 rounded-[3px] bg-[var(--theme-accent-soft)]/70 border border-emerald-200/70 dark:border-emerald-900/60'
                                  : ''
                              }`}
                            >
                              <div className="flex items-start gap-2 min-w-0 flex-1">
                                {!c.isAnonymous && onOpenProfilePeek ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handlePeekAuthor(c.authorId, c.authorName, c.authorAvatar)
                                    }
                                    aria-label={`פתח כרטיס פרופיל של ${c.authorName}`}
                                    className="shrink-0 mt-0.5 hover:opacity-85 transition-opacity duration-100"
                                  >
                                    <UserAvatar
                                      src={c.authorAvatar}
                                      name={c.authorName}
                                      size="xs"
                                    />
                                  </button>
                                ) : (
                                  <div className="shrink-0 mt-0.5">
                                    <UserAvatar
                                      src={c.isAnonymous ? '' : c.authorAvatar}
                                      name={c.isAnonymous ? 'אנונימי' : c.authorName}
                                      size="xs"
                                    />
                                  </div>
                                )}
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap leading-tight">
                                    {!c.isAnonymous && onOpenProfilePeek ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handlePeekAuthor(c.authorId, c.authorName, c.authorAvatar)
                                        }
                                        className="font-semibold text-slate-800 dark:text-slate-200 hover:text-[var(--theme-accent-text)] hover:underline underline-offset-2 transition-colors duration-100"
                                      >
                                        {c.authorName}
                                      </button>
                                    ) : (
                                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                                        {c.isAnonymous ? 'מגיב אנונימי' : c.authorName}
                                      </span>
                                    )}
                                    <span aria-hidden="true">·</span>
                                    <span className="tabular-nums">
                                      {formatHebrewTimeAgo(c.createdAt)}
                                    </span>
                                    {hasFlower && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="text-[var(--theme-accent-text)] font-medium">
                                          זכה בפרח
                                        </span>
                                      </>
                                    )}
                                    {subsite === 'ask' && cVote === 1 && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="text-[var(--theme-accent-text)] font-medium">
                                          עצה מומלצת
                                        </span>
                                      </>
                                    )}
                                  </div>
                                  <RichContentRenderer text={c.body} compact />
                                  <div className="flex items-center gap-2 pt-0.5 text-[10.5px] text-slate-400 dark:text-slate-500">
                                    {subsite === 'tips' ? (
                                      <button
                                        type="button"
                                        onClick={() => toggleAnswerFlower(post.id, c.id)}
                                        disabled={!hasFlower && flowersLeft === 0}
                                        className={`inline-flex items-center gap-1 hover:underline underline-offset-2 transition-colors duration-100 disabled:opacity-40 ${
                                          hasFlower
                                            ? 'text-[var(--theme-accent-text)] font-semibold'
                                            : 'hover:text-[var(--theme-accent-text)]'
                                        }`}
                                      >
                                        <Flower2 className="w-3 h-3" />
                                        <span>{hasFlower ? 'הוענק פרח' : 'הענק פרח'}</span>
                                      </button>
                                    ) : subsite === 'ask' ? (
                                      <button
                                        type="button"
                                        onClick={() => onVoteKarma(`comment:${c.id}`, 1)}
                                        className={`inline-flex items-center gap-1 hover:underline underline-offset-2 transition-colors duration-100 ${
                                          cVote === 1
                                            ? 'text-[var(--theme-accent-text)] font-semibold'
                                            : 'hover:text-slate-800 dark:hover:text-slate-200'
                                        }`}
                                      >
                                        <ThumbsUp className="w-3 h-3" />
                                        <span>עצה מומלצת ({cKarma})</span>
                                      </button>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 select-none">
                                        <button
                                          type="button"
                                          onClick={() => onVoteKarma(`comment:${c.id}`, 1)}
                                          aria-label="הצבע למעלה לתגובה"
                                          className={`hover:text-[var(--theme-accent-text)] transition-colors duration-100 ${
                                            cVote === 1 ? 'text-[var(--theme-accent-text)] font-bold' : ''
                                          }`}
                                        >
                                          ▲
                                        </button>
                                        <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                                          {cKarma}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => onVoteKarma(`comment:${c.id}`, -1)}
                                          aria-label="הצבע למטה לתגובה"
                                          className={`hover:text-rose-600 transition-colors duration-100 ${
                                            cVote === -1 ? 'text-rose-600 dark:text-rose-400 font-bold' : ''
                                          }`}
                                        >
                                          ▼
                                        </button>
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              {canDeleteComment && (
                                <button
                                  type="button"
                                  onClick={() => void onDeleteComment(post.id, c.id)}
                                  className="text-[11px] text-rose-600 dark:text-rose-400 hover:underline underline-offset-2 shrink-0"
                                >
                                  מחק
                                </button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    {isLocked ? (
                      <p className="text-[11px] text-amber-700 dark:text-amber-300 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                        כותב הפוסט נעל תגובות חדשות באשכול זה.
                      </p>
                    ) : (
                      <div className="space-y-1.5 pt-1.5 border-t border-slate-200/70 dark:border-slate-800/80">
                        {/* Collapsible Quick GIF / Reactions Drawer (Collapsed by default so thread reads cleanly) */}
                        {quickGifsOpen && (
                          <LazyGifQuickBar
                            onQuickSendGif={(token) => {
                              void handleSendComment(post, token);
                            }}
                            onOpenFullPicker={() =>
                              setCommentTool(commentTool === 'gif' ? 'none' : 'gif')
                            }
                          />
                        )}
                        {commentTool === 'emoji' && (
                          <EmojiPickerPopover
                            onSelect={(emoji) => setCommentInput((prev) => `${prev}${emoji}`)}
                            onClose={() => setCommentTool('none')}
                          />
                        )}
                        {commentTool === 'gif' && (
                          <GifPickerPopover
                            onSelectGif={(token) =>
                              setCommentInput((prev) => (prev.trim() ? `${prev} ${token}` : token))
                            }
                            onClose={() => setCommentTool('none')}
                          />
                        )}
                        {/* Subtle Live "Writing..." Indicator inside thread replies */}
                        {(isTypingComment || liveTypingHint) && (
                          <div
                            aria-live="polite"
                            className="flex items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-slate-400"
                          >
                            <span className="writing-dots text-[var(--theme-accent-text)] shrink-0" aria-hidden="true">
                              <span />
                              <span />
                              <span />
                            </span>
                            <span>
                              {isTypingComment
                                ? 'כותב/ת תגובה...'
                                : `${liveTypingHint?.memberName} כותב/ת עכשיו...`}
                            </span>
                          </div>
                        )}
                        {/* Fast, Minimal Keyboard-First Inline Reply Composer */}
                        <div className="relative flex items-center gap-1 rounded-[3px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0d1412] px-1.5 py-0.5 focus-within:border-[var(--theme-accent)] focus-within:ring-1 focus-within:ring-[var(--theme-accent)]/25 transition-colors duration-100">
                          <ProfileMentionPicker
                            value={commentInput}
                            forceOpen={commentTool === 'mention'}
                            onSelect={(profile) => {
                              setCommentInput((prev) =>
                                insertMentionIntoText(prev, profile.displayName).slice(
                                  0,
                                  VALIDATION_LIMITS.commentMax,
                                ),
                              );
                              setCommentTool('none');
                              commentInputRef.current?.focus();
                            }}
                            onClose={() => setCommentTool('none')}
                          />
                          <input
                            ref={commentInputRef}
                            type="text"
                            maxLength={VALIDATION_LIMITS.commentMax}
                            value={commentInput}
                            onChange={(e) => setCommentInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && (!e.shiftKey || e.ctrlKey || e.metaKey)) {
                                e.preventDefault();
                                void handleSendComment(post);
                              }
                            }}
                            placeholder="כתוב תגובה..."
                            className="flex-1 min-w-0 h-7.5 px-1.5 bg-transparent text-[12.5px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
                          />

                          {/* Subtle Inline Monochrome Tool Buttons */}
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setCommentTool(commentTool === 'mention' ? 'none' : 'mention')}
                              aria-label="תייג חבר/ה עם @"
                              title="תייג פרופיל (@)"
                              className={`h-6.5 w-6.5 rounded-[2px] flex items-center justify-center transition-colors duration-100 ${
                                commentTool === 'mention'
                                  ? 'text-[var(--theme-accent-text)] bg-slate-100 dark:bg-slate-800'
                                  : 'text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <AtSign className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setCommentTool(commentTool === 'emoji' ? 'none' : 'emoji')}
                              aria-label="הוסף אימוג׳י לתגובה"
                              title="אימוג׳י"
                              className={`h-6.5 w-6.5 rounded-[2px] flex items-center justify-center transition-colors duration-100 ${
                                commentTool === 'emoji'
                                  ? 'text-[var(--theme-accent-text)] bg-slate-100 dark:bg-slate-800'
                                  : 'text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <Smile className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setCommentTool(commentTool === 'gif' ? 'none' : 'gif')}
                              aria-label="הוסף GIF לתגובה"
                              title="חיפוש GIF"
                              className={`h-6.5 w-6.5 rounded-[2px] flex items-center justify-center transition-colors duration-100 ${
                                commentTool === 'gif'
                                  ? 'text-[var(--theme-accent-text)] bg-slate-100 dark:bg-slate-800'
                                  : 'text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <Film className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setQuickGifsOpen((v) => !v)}
                              aria-expanded={quickGifsOpen}
                              aria-label="פתח או סגור תגובות GIF מהירות"
                              title="GIF / תגובות מהירות"
                              className={`h-6.5 px-1.5 rounded-[2px] inline-flex items-center gap-0.5 text-[10.5px] font-medium transition-colors duration-100 whitespace-nowrap ${
                                quickGifsOpen
                                  ? 'text-[var(--theme-accent-text)] bg-slate-100 dark:bg-slate-800'
                                  : 'text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <Zap className="w-3 h-3" />
                              <span className="hidden sm:inline">תגובות</span>
                            </button>
                          </div>

                          {(subsite === 'ask' || subsite === 'tips') && (
                            <label className="text-[10.5px] text-slate-500 dark:text-slate-400 flex items-center gap-1 px-1 shrink-0 cursor-pointer border-r border-slate-200 dark:border-slate-800">
                              <input
                                type="checkbox"
                                checked={commentAnon}
                                onChange={(e) => setCommentAnon(e.target.checked)}
                              />
                              אנונימי
                            </label>
                          )}

                          <button
                            type="button"
                            disabled={submittingComment || !commentInput.trim()}
                            onClick={() => void handleSendComment(post)}
                            aria-label="שלח תגובה"
                            className="h-7 px-2.5 rounded-[2px] theme-accent-btn disabled:opacity-40 text-[11.5px] font-semibold inline-flex items-center gap-1 shrink-0 transition-opacity duration-100 active:opacity-80"
                          >
                            <Send className="w-3 h-3" />
                            <span>שלח</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
              {nuggetNode}
              </Fragment>
            );
          })}
          {showNativeSlots && nativeSlotCards.length > 0 && filteredPosts.length > 0 && (() => {
            // Content-interest matching: rank native affiliate cards against active subsite, category & visible titles
            const interestContext = `${subsite} ${selectedCategory} ${filteredPosts
              .slice(0, 6)
              .map((p) => `${p.category} ${p.title}`)
              .join(' ')}`.toLowerCase();
            const scoredCard = [...nativeSlotCards].sort((a, b) => {
              const score = (c: NativeSlotCard) => {
                const hay = `${c.headlineHe} ${c.summaryHe} ${c.partnerName} ${c.ctaHe} ${c.slug}`.toLowerCase();
                let s = 0;
                if (hay.includes(subsite)) s += 5;
                if (selectedCategory !== 'הכל' && hay.includes(selectedCategory.toLowerCase())) s += 4;
                const tokens = hay.split(/[\s\-_/.,]+/).filter((t) => t.length > 2);
                for (const tok of tokens) {
                  if (interestContext.includes(tok)) s += 1;
                }
                return s;
              };
              return score(b) - score(a);
            })[0];
            return (
              <div className="col-span-full">
                <NativeCommunityCard
                  card={scoredCard || nativeSlotCards[0]}
                  canTrackMetrics={canTrackNativeMetrics}
                />
              </div>
            );
          })()}
          {(filteredPosts.length > visibleCount || (hasMoreRemotePosts && onLoadMoreRemotePosts)) && (
            <div className="pt-2 flex justify-center col-span-full">
              <button
                type="button"
                disabled={loadingMoreRemotePosts}
                onClick={() => {
                  if (filteredPosts.length > visibleCount) {
                    setVisibleCount((prev) => prev + 12);
                  } else if (hasMoreRemotePosts && onLoadMoreRemotePosts) {
                    void onLoadMoreRemotePosts().then(() => {
                      setVisibleCount((prev) => prev + 12);
                    });
                  }
                }}
                className="px-5 py-2.5 rounded-xl border border-[var(--portal-border)] dark:border-[var(--portal-border)] bg-white/90 dark:bg-[var(--portal-surface)]/90 hover:border-emerald-500 hover:text-[var(--theme-accent-text)] text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50"
              >
                {loadingMoreRemotePosts
                  ? 'טוען דיונים נוספים...'
                  : filteredPosts.length > visibleCount
                    ? `טען עוד דיונים (${filteredPosts.length - visibleCount} נוספים)`
                    : 'טען דיונים נוספים מהארכיון'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
