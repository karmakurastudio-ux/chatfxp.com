import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Ban,
  BookOpen,
  Bookmark,
  Check,
  Edit3,
  Feather,
  Flag,
  Hash,
  Headphones,
  Heart,
  MessageCircle,
  MessageSquareHeart,
  Music2,
  Palette,
  PenTool,
  Send,
  Share2,
  Sparkles,
  Star,
  Trash2,
  Type,
  User,
  Archive,
} from 'lucide-react';
import { UserAvatar } from './PortalLogo';
import { InlineZeroApiMediaStrip } from './RichContentTools';
import stageBannerImg from '../assets/images/banner_stage_literature_1797438177504.webp';
import {
  PEER_REVIEW_LENSES,
  STAGE_DEFAULT_AUTHOR_SPACES,
  STAGE_DEPARTMENTS,
  STAGE_EDITORS_PICK_IDS,
  STAGE_EMOTION_TAGS,
  STAGE_ENDORSEMENTS,
  STAGE_PAPER_THEMES,
  STAGE_SEED_PEER_REVIEWS,
  estimateReadingMinutes,
  parsePeerReviewComment,
  resolveStageDepartment,
  type PeerReviewLensId,
  type StageAuthorSpace,
  type StageDepartmentId,
  type StageEndorsementKey,
  type StagePaperThemeId,
} from '../data/stageSeed';
import {
  ISRAEL_CITIES,
  SUBSITES,
  VALIDATION_LIMITS,
  type PortalPost,
  type PostComment,
  type PublicProfile,
} from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';

interface StageSubsiteProps {
  posts: PortalPost[];
  commentsByPost: Record<string, PostComment[]>;
  likedIds: Set<string>;
  favoriteIds: Set<string>;
  currentUid: string | null;
  currentUserProfile: PublicProfile | null;
  isAdmin: boolean;
  activeCategory: string;
  onSelectCategory: (cat: string) => void;
  searchQuery: string;
  deepLinkedPostId?: string | null;
  onClearDeepLink?: () => void;
  onCreatePost: (payload: {
    title: string;
    body: string;
    category: string;
    city: string;
    isAnonymous: boolean;
    imageUrl?: string;
  }) => Promise<void>;
  onDeletePost: (post: PortalPost) => Promise<void>;
  onLikePost: (post: PortalPost) => Promise<void>;
  onToggleFavorite: (postId: string) => void;
  onAddComment: (postId: string, body: string, isAnonymous?: boolean) => Promise<void>;
  onDeleteComment: (postId: string, commentId: string) => Promise<void>;
  onSharePost: (post: PortalPost) => void | Promise<void>;
  onShareToChat?: (text: string) => void;
  onMessageAuthor: (uid: string, displayName: string, avatarUrl: string) => void;
  onPlaySpotifySoundtrack: (url: string, title: string) => void;
  onSelectContextTag?: (tag: string) => void;
  onBlockTag?: (tag: string) => void;
  onRequireLogin: () => void;
  onNotify: (msg: string) => void;
}

type StageViewMode = 'anthology' | 'heart-stage' | 'drawer' | 'desk';

interface StagePrivateDraft {
  id: string;
  title: string;
  genre: string;
  dedication: string;
  body: string;
  savedAtIso: string;
}

const ENDORSEMENTS_STORAGE_KEY = 'chatfxp-stage-endorsements-v1';
const AUTHOR_ENDORSEMENTS_KEY = 'chatfxp-stage-author-endorsements-v1';
const MY_STAGE_SPACE_KEY = 'chatfxp-stage-my-space-v1';
const STAGE_RATINGS_KEY = 'chatfxp-stage-ratings-v1';
const STAGE_DRAWER_KEY = 'chatfxp-stage-private-drawer-v1';

type WorkEndorsementStore = Record<string, Partial<Record<StageEndorsementKey, boolean>>>;

function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function deriveContextTagsForWork(post: PortalPost): string[] {
  const tags: string[] = [];
  const cleanCategory = (post.category || '').split('·')[0].trim();
  if (cleanCategory && cleanCategory !== 'הכל') {
    tags.push(cleanCategory);
  }
  const combined = `${post.title} ${post.body}`.toLowerCase();
  const candidates: Array<{ pattern: RegExp; tag: string }> = [
    { pattern: /שירה|פואמה|חרוז|שיר/, tag: 'שירה עברית' },
    { pattern: /סיפור|נובלה|פרק|גיבור/, tag: 'סיפורת' },
    { pattern: /מוזיקה|מנגינה|גיטרה|פסקול/, tag: 'מוזיקה' },
    { pattern: /אהבה|לב|געגוע|פרידה/, tag: 'רגש ויחסים' },
    { pattern: /תל אביב|ירושלים|חיפה|לילה|ים/, tag: 'ישראליות' },
    { pattern: /צילום|איור|אמנות|ציור/, tag: 'אמנות חזותית' },
  ];
  for (const c of candidates) {
    if (tags.length >= 3) break;
    if (c.pattern.test(combined) && !tags.includes(c.tag)) {
      tags.push(c.tag);
    }
  }
  if (tags.length < 2 && !tags.includes('במה ויצירה')) {
    tags.push('במה ויצירה');
  }
  return tags.slice(0, 3);
}

export function StageSubsite({
  posts,
  commentsByPost,
  likedIds,
  favoriteIds,
  currentUid,
  currentUserProfile,
  isAdmin,
  activeCategory,
  onSelectCategory,
  searchQuery,
  deepLinkedPostId,
  onClearDeepLink,
  onCreatePost,
  onDeletePost,
  onLikePost,
  onToggleFavorite,
  onAddComment,
  onDeleteComment,
  onSharePost,
  onShareToChat,
  onMessageAuthor,
  onPlaySpotifySoundtrack,
  onSelectContextTag,
  onBlockTag,
  onRequireLogin,
  onNotify,
}: StageSubsiteProps) {
  const stageConfig = SUBSITES.find((s) => s.id === 'stage') || SUBSITES[0];
  const genres = useMemo(() => {
    const base = stageConfig?.categoriesHe || ['הכל', 'שירה ופואמה', 'סיפור קצר ונובלה'];
    const extras = ['ויז׳ואל · צילום ואיור', 'סאונד · מוזיקה והקלטות', 'קול-נוע · וידאו ותסריטים'];
    return [...base, ...extras.filter((x) => !base.includes(x))];
  }, [stageConfig]);

  const [viewMode, setViewMode] = useState<StageViewMode>('anthology');
  const [activeDepartment, setActiveDepartment] = useState<StageDepartmentId>('all');
  const [activeEmotionTag, setActiveEmotionTag] = useState<string>('');
  const [readingPostId, setReadingPostId] = useState<string | null>(deepLinkedPostId || null);
  const [selectedAuthorId, setSelectedAuthorId] = useState<string>('seed-stage-noa');
  const [editingMySpace, setEditingMySpace] = useState(false);

  // Reading Room preferences & contextual footer controls
  const [readingFontSize, setReadingFontSize] = useState<'base' | 'lg' | 'xl'>('lg');
  const [warmPaper, setWarmPaper] = useState(true);
  const [typoReportOpen, setTypoReportOpen] = useState(false);
  const [typoReportNote, setTypoReportNote] = useState('');
  const [blockTagPickerOpen, setBlockTagPickerOpen] = useState(false);

  // Endorsements, 1-5 Ratings & Private Draft Drawer persisted locally
  const [workEndorsements, setWorkEndorsements] = useState<WorkEndorsementStore>(() =>
    loadJson<WorkEndorsementStore>(ENDORSEMENTS_STORAGE_KEY, {}),
  );
  const [endorsedAuthors, setEndorsedAuthors] = useState<Record<string, boolean>>(() =>
    loadJson<Record<string, boolean>>(AUTHOR_ENDORSEMENTS_KEY, {}),
  );
  const [workRatings, setWorkRatings] = useState<Record<string, number>>(() =>
    loadJson<Record<string, number>>(STAGE_RATINGS_KEY, {}),
  );
  const [privateDrafts, setPrivateDrafts] = useState<StagePrivateDraft[]>(() =>
    loadJson<StagePrivateDraft[]>(STAGE_DRAWER_KEY, []),
  );

  // User's own MySpace Heart Stage profile
  const [savedSpaces, setSavedSpaces] = useState<Record<string, StageAuthorSpace>>(() =>
    loadJson<Record<string, StageAuthorSpace>>(MY_STAGE_SPACE_KEY, {}),
  );

  // Peer Review Composer inside Reading Room
  const [reviewLens, setReviewLens] = useState<PeerReviewLensId>('loved');
  const [reviewBody, setReviewBody] = useState('');
  const [reviewAnon, setReviewAnon] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);

  // Writing Desk Composer
  const [draftTitle, setDraftTitle] = useState('');
  const [draftGenre, setDraftGenre] = useState<string>('שירה ופואמה');
  const [draftDedication, setDraftDedication] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftCity, setDraftCity] = useState<string>(currentUserProfile?.city || 'תל אביב-יפו');
  const [draftAnon, setDraftAnon] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // Edit Heart Stage form
  const [spaceForm, setSpaceForm] = useState<{
    penName: string;
    paperTheme: StagePaperThemeId;
    writingMood: string;
    heartDedication: string;
    aboutStage: string;
    spotifyUrl: string;
    spotifyTitle: string;
  }>({
    penName: '',
    paperTheme: 'parchment',
    writingMood: '',
    heartDedication: '',
    aboutStage: '',
    spotifyUrl: '',
    spotifyTitle: '',
  });

  // Sync deep-linked post if passed from URL
  useEffect(() => {
    if (deepLinkedPostId) {
      setReadingPostId(deepLinkedPostId);
      setViewMode('anthology');
    }
  }, [deepLinkedPostId]);

  const stagePosts = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    const tagQ = activeEmotionTag.trim().toLowerCase();
    return posts.filter((p) => {
      if (p.subsite !== 'stage') return false;
      if (activeDepartment !== 'all' && resolveStageDepartment(p) !== activeDepartment) return false;
      if (activeCategory !== 'הכל' && p.category !== activeCategory) return false;
      if (tagQ) {
        const hay = `${p.title} ${p.body} ${p.category}`.toLowerCase();
        if (!hay.includes(tagQ)) return false;
      }
      if (
        q &&
        !(p.title || '').toLowerCase().includes(q) &&
        !(p.body || '').toLowerCase().includes(q) &&
        !(p.authorName || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [posts, activeDepartment, activeCategory, activeEmotionTag, searchQuery]);

  const allStagePosts = useMemo(
    () => posts.filter((p) => p.subsite === 'stage'),
    [posts],
  );

  const editorsPickPosts = useMemo(
    () =>
      allStagePosts
        .filter((p) => STAGE_EDITORS_PICK_IDS.includes(p.id) || p.likesCount >= 70)
        .slice(0, 4),
    [allStagePosts],
  );

  const readingPost = useMemo(
    () => (readingPostId ? allStagePosts.find((p) => p.id === readingPostId) || null : null),
    [allStagePosts, readingPostId],
  );

  const handleRateWork = (postId: string, stars: number) => {
    const next = { ...workRatings, [postId]: stars };
    setWorkRatings(next);
    try {
      window.localStorage.setItem(STAGE_RATINGS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    onNotify(`דירגת את היצירה ב-${stars}/5 כוכבים`);
  };

  const handleSaveToPrivateDrawer = () => {
    const title = draftTitle.trim() || 'טיוטה ללא כותרת';
    const body = draftBody.trim();
    if (!body) {
      onNotify('כתוב/י כמה שורות לפני השמירה במגירה.');
      return;
    }
    const item: StagePrivateDraft = {
      id: `draft_${Date.now()}`,
      title,
      genre: draftGenre,
      dedication: draftDedication.trim(),
      body,
      savedAtIso: new Date().toISOString(),
    };
    const next = [item, ...privateDrafts].slice(0, 30);
    setPrivateDrafts(next);
    try {
      window.localStorage.setItem(STAGE_DRAWER_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    onNotify('הטיוטה נשמרה ב״מגירה שלי״ לשימוש עתידי');
  };

  const handleOpenDraftFromDrawer = (draft: StagePrivateDraft) => {
    setDraftTitle(draft.title);
    setDraftGenre(draft.genre);
    setDraftDedication(draft.dedication);
    setDraftBody(draft.body);
    setViewMode('desk');
  };

  const handleDeletePrivateDraft = (draftId: string) => {
    const next = privateDrafts.filter((d) => d.id !== draftId);
    setPrivateDrafts(next);
    try {
      window.localStorage.setItem(STAGE_DRAWER_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // Build unified catalog of author Heart Stages (defaults + saved + current user + any live post authors)
  const authorSpacesMap = useMemo(() => {
    const map: Record<string, StageAuthorSpace> = {
      ...STAGE_DEFAULT_AUTHOR_SPACES,
      ...savedSpaces,
    };

    if (currentUid && currentUserProfile) {
      const existing = map[currentUid];
      map[currentUid] = {
        authorId: currentUid,
        displayName: currentUserProfile.displayName,
        penName: existing?.penName || currentUserProfile.handle || currentUserProfile.displayName,
        avatarUrl: currentUserProfile.avatarUrl,
        city: currentUserProfile.city || 'ישראל',
        paperTheme: existing?.paperTheme || 'parchment',
        writingMood: existing?.writingMood || 'כותב/ת מהלב בבמה',
        heartDedication: existing?.heartDedication || currentUserProfile.bio || 'ברוכים הבאים לבמה האישית שלי — כל יצירה כאן נכתבה מהלב.',
        aboutStage:
          existing?.aboutStage ||
          currentUserProfile.bio ||
          'יוצר/ת בקהילת הבמה. אשמח למשוב עמיתים בונה ולהמלצות.',
        favoriteGenres: existing?.favoriteGenres || ['שירה ופואמה', 'סיפור קצר ונובלה'],
        spotifyUrl: existing?.spotifyUrl || 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO',
        spotifyTitle: existing?.spotifyTitle || 'Peaceful Piano',
        endorsementsCount: existing?.endorsementsCount ?? 1,
      };
    }

    for (const p of allStagePosts) {
      if (!p.isAnonymous && !map[p.authorId]) {
        map[p.authorId] = {
          authorId: p.authorId,
          displayName: p.authorName,
          penName: p.authorName,
          avatarUrl: p.authorAvatar,
          city: p.city || 'ישראל',
          paperTheme: 'parchment',
          writingMood: 'כתיבה חדשה באוויר',
          heartDedication: 'תודה שקפצתם לקרוא בבמה שלי.',
          aboutStage: 'כותב/ת במתחם במה, שירה וספרות.',
          favoriteGenres: [p.category],
          spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn',
          spotifyTitle: 'lofi beats',
          endorsementsCount: Math.max(1, Math.round(p.likesCount / 3)),
        };
      }
    }

    return map;
  }, [allStagePosts, currentUid, currentUserProfile, savedSpaces]);

  const activeAuthorSpace = useMemo(() => {
    if (authorSpacesMap[selectedAuthorId]) return authorSpacesMap[selectedAuthorId];
    if (currentUid && authorSpacesMap[currentUid]) return authorSpacesMap[currentUid];
    return (
      STAGE_DEFAULT_AUTHOR_SPACES['seed-stage-noa'] ||
      Object.values(STAGE_DEFAULT_AUTHOR_SPACES)[0]
    );
  }, [authorSpacesMap, currentUid, selectedAuthorId]);

  const authorDirectory = useMemo(() => Object.values(authorSpacesMap), [authorSpacesMap]);

  const authorWorks = useMemo(
    () => allStagePosts.filter((p) => p.authorId === activeAuthorSpace.authorId && !p.isAnonymous),
    [allStagePosts, activeAuthorSpace.authorId],
  );

  const openAuthorHeartStage = (authorId: string) => {
    setSelectedAuthorId(authorId);
    setEditingMySpace(false);
    setViewMode('heart-stage');
    setReadingPostId(null);
    onClearDeepLink?.();
  };

  const openMyHeartStage = () => {
    if (!currentUid) {
      onRequireLogin();
      return;
    }
    setSelectedAuthorId(currentUid);
    setEditingMySpace(false);
    setViewMode('heart-stage');
    setReadingPostId(null);
  };

  const startEditingMySpace = () => {
    if (!currentUid) {
      onRequireLogin();
      return;
    }
    const mine = authorSpacesMap[currentUid];
    if (!mine) return;
    setSpaceForm({
      penName: mine.penName,
      paperTheme: mine.paperTheme,
      writingMood: mine.writingMood,
      heartDedication: mine.heartDedication,
      aboutStage: mine.aboutStage,
      spotifyUrl: mine.spotifyUrl,
      spotifyTitle: mine.spotifyTitle,
    });
    setEditingMySpace(true);
  };

  const handleSaveMySpace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid || !currentUserProfile) return;
    const base =
      authorSpacesMap[currentUid] ||
      STAGE_DEFAULT_AUTHOR_SPACES['seed-stage-noa'] ||
      Object.values(STAGE_DEFAULT_AUTHOR_SPACES)[0];
    const updated: StageAuthorSpace = {
      ...base,
      authorId: currentUid,
      displayName: currentUserProfile.displayName,
      avatarUrl: currentUserProfile.avatarUrl,
      penName: spaceForm.penName.trim() || currentUserProfile.displayName,
      paperTheme: spaceForm.paperTheme,
      writingMood: spaceForm.writingMood.trim() || 'כותב/ת מהלב',
      heartDedication: spaceForm.heartDedication.trim(),
      aboutStage: spaceForm.aboutStage.trim(),
      spotifyUrl: spaceForm.spotifyUrl.trim(),
      spotifyTitle: spaceForm.spotifyTitle.trim() || 'פסקול הבמה שלי',
    };
    const next = { ...savedSpaces, [currentUid]: updated };
    setSavedSpaces(next);
    try {
      window.localStorage.setItem(MY_STAGE_SPACE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    setEditingMySpace(false);
    onNotify('הבמה האישית שלך עודכנה ונשמרה!');
  };

  const handleToggleWorkEndorsement = async (post: PortalPost, key: StageEndorsementKey) => {
    const prevPostMap = workEndorsements[post.id] || {};
    const willActivate = !prevPostMap[key];
    const nextStore: WorkEndorsementStore = {
      ...workEndorsements,
      [post.id]: {
        ...prevPostMap,
        [key]: willActivate,
      },
    };
    setWorkEndorsements(nextStore);
    try {
      window.localStorage.setItem(ENDORSEMENTS_STORAGE_KEY, JSON.stringify(nextStore));
    } catch {
      // ignore
    }

    // Sync primary heart endorsement with real Firestore like if signed in
    if (key === 'heart' && willActivate && !likedIds.has(post.id)) {
      await onLikePost(post);
    }
    const label = STAGE_ENDORSEMENTS.find((item) => item.key === key)?.labelHe || 'המלצה';
    if (willActivate) {
      onNotify(`הענקת "${label}" ליצירה "${post.title}"`);
    }
  };

  const handleToggleAuthorEndorse = (authorId: string, authorName: string) => {
    const nextState = !endorsedAuthors[authorId];
    const next = { ...endorsedAuthors, [authorId]: nextState };
    setEndorsedAuthors(next);
    try {
      window.localStorage.setItem(AUTHOR_ENDORSEMENTS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    if (nextState) {
      onNotify(`המלצת מהלב על הבמה של ${authorName}!`);
    }
  };

  const handleSubmitPeerReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!readingPost) return;
    if (!currentUid) {
      onRequireLogin();
      return;
    }
    const trimmed = reviewBody.trim();
    if (!trimmed) return;
    const lensObj = PEER_REVIEW_LENSES.find((l) => l.id === reviewLens);
    const formatted = `[משוב: ${lensObj?.labelHe || 'ביקורת בונה מהלב'}] ${trimmed}`;
    setSubmittingReview(true);
    try {
      await onAddComment(readingPost.id, formatted, reviewAnon);
      setReviewBody('');
      onNotify('משוב העמיתים שלך פורסם ליוצר/ת!');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handlePublishWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireLogin();
      return;
    }
    const title = draftTitle.trim();
    const rawBody = draftBody.trim();
    if (!title || !rawBody) {
      onNotify('יש למלא כותרת ואת טקסט היצירה לפני הפרסום.');
      return;
    }
    const finalBody = draftDedication.trim()
      ? `הקדשה: ${draftDedication.trim()}\n\n${rawBody}`
      : rawBody;
    setPublishing(true);
    try {
      await onCreatePost({
        title: title.slice(0, VALIDATION_LIMITS.titleMax),
        body: finalBody.slice(0, VALIDATION_LIMITS.bodyMax),
        category: draftGenre,
        city: draftCity,
        isAnonymous: draftAnon,
      });
      setDraftTitle('');
      setDraftDedication('');
      setDraftBody('');
      setDraftAnon(false);
      setViewMode('anthology');
      onSelectCategory('הכל');
      onNotify('היצירה שלך עלתה לבמה! הקהילה יכולה כעת לקרוא, להמליץ ולתת משוב.');
    } finally {
      setPublishing(false);
    }
  };

  const draftWordCount = useMemo(
    () => draftBody.trim().split(/\s+/).filter(Boolean).length,
    [draftBody],
  );

  // Reading Room view
  if (readingPost) {
    const firestoreComments = commentsByPost[readingPost.id] || [];
    const seedReviews = STAGE_SEED_PEER_REVIEWS[readingPost.id] || [];
    const totalReviewsCount = firestoreComments.length + seedReviews.length;
    const postEndorseMap = workEndorsements[readingPost.id] || {};
    const authorSpace = !readingPost.isAnonymous ? authorSpacesMap[readingPost.authorId] : null;
    const readMins = estimateReadingMinutes(readingPost.body);
    const activeLensDef = PEER_REVIEW_LENSES.find((l) => l.id === reviewLens) || PEER_REVIEW_LENSES[0];
    const canDeleteWork = Boolean(currentUid && (readingPost.authorId === currentUid || isAdmin) && !readingPost.isDemo);

    const fontSizeClass =
      readingFontSize === 'xl'
        ? 'text-lg sm:text-xl leading-9'
        : readingFontSize === 'lg'
          ? 'text-base sm:text-[17px] leading-8'
          : 'text-sm sm:text-[15px] leading-7';

    return (
      <div className="space-y-4 font-sans">
        {/* Top Reading Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setReadingPostId(null);
              onClearDeepLink?.();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-400 transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            חזרה לבימת היצירות
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setReadingFontSize((cur) => (cur === 'base' ? 'lg' : cur === 'lg' ? 'xl' : 'base'))
              }
              title="שנה גודל אותיות לקריאה"
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
            >
              <Type className="w-3.5 h-3.5" />
              {readingFontSize === 'xl' ? 'גדול' : readingFontSize === 'lg' ? 'בינוני' : 'קומפקטי'}
            </button>
            <button
              type="button"
              onClick={() => setWarmPaper((v) => !v)}
              className={`h-8 px-2.5 rounded-lg border text-xs inline-flex items-center gap-1 transition-colors ${
                warmPaper
                  ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              {warmPaper ? 'נייר קריאה חם' : 'רקע נקי'}
            </button>
            <button
              type="button"
              onClick={() => void onSharePost(readingPost)}
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
            >
              <Share2 className="w-3.5 h-3.5" />
              שתף יצירה
            </button>
          </div>
        </div>

        {/* Literary Sheet */}
        <article
          className={`rounded-2xl border p-5 sm:p-8 transition-colors shadow-[0_12px_36px_rgba(68,40,12,0.12)] ${
            warmPaper
              ? 'bg-[#FCF7EE]/94 dark:bg-[#1a1410]/90 border-amber-900/20 dark:border-amber-400/25'
              : 'bg-[#FFFDF9]/92 dark:bg-[#151210]/90 border-amber-900/12 dark:border-amber-300/15'
          }`}
        >
          <div className="max-w-2xl mx-auto space-y-6">
            <header className="space-y-3 border-b border-amber-200/50 dark:border-slate-800 pb-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E] dark:text-[#E7E5E4]">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full bg-amber-900/[0.08] dark:bg-amber-400/15 font-medium text-amber-900 dark:text-amber-200 whitespace-nowrap shrink-0">
                    {readingPost.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap shrink-0">{readMins} דק׳ קריאה</span>
                  {readingPost.city && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="whitespace-nowrap shrink-0">{readingPost.city}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap shrink-0">{formatHebrewTimeAgo(readingPost.createdAt)}</span>
                </div>
                {canDeleteWork && (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeletePost(readingPost);
                      setReadingPostId(null);
                    }}
                    className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    מחק יצירה
                  </button>
                )}
              </div>

              <h1 className="font-literary text-2xl sm:text-[34px] font-bold text-[#2b1a0c] dark:text-[#f8ebd2] leading-[1.35] tracking-[-0.01em]">
                {readingPost.title}
              </h1>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2.5">
                  <UserAvatar
                    src={readingPost.isAnonymous ? '' : readingPost.authorAvatar}
                    name={readingPost.isAnonymous ? 'יוצר/ת אנונימי/ת' : readingPost.authorName}
                    size="sm"
                  />
                  <div>
                    <div className="text-sm font-medium text-[#292524] dark:text-[#F5F5F4]">
                      {readingPost.isAnonymous ? 'יוצר/ת אנונימי/ת' : readingPost.authorName}
                    </div>
                    {authorSpace && (
                      <button
                        type="button"
                        onClick={() => openAuthorHeartStage(authorSpace.authorId)}
                        className="text-xs text-amber-700 dark:text-amber-400 hover:underline"
                      >
                        לעמוד הבמה האישית של {authorSpace.penName} ←
                      </button>
                    )}
                  </div>
                </div>

                {authorSpace?.spotifyUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onPlaySpotifySoundtrack(authorSpace.spotifyUrl, `${authorSpace.penName} · ${authorSpace.spotifyTitle}`)
                    }
                    className="h-8 px-3 rounded-lg bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Headphones className="w-3.5 h-3.5" />
                    פסקול הקריאה: {authorSpace.spotifyTitle}
                  </button>
                )}
              </div>
            </header>

            {/* Work Body — stanza & line-break preserving + auto-detected Spotify/YouTube embeds */}
            <div
              className={`whitespace-pre-line font-literary font-normal text-[#2c1d11] dark:text-[#f2e8d8] ${fontSizeClass}`}
            >
              {readingPost.body}
            </div>
            <InlineZeroApiMediaStrip text={readingPost.body} />

            {/* Contextual Bottom-of-Article Tags (Strictly 2-3 Context-Matched Tags + Mute Tags + Report Typo) */}
            {(() => {
              const contextTags = deriveContextTagsForWork(readingPost);
              return (
                <div className="pt-4 border-t border-amber-200/40 dark:border-slate-800/80 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        תגיות היצירה:
                      </span>
                      {contextTags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            if (onSelectContextTag) onSelectContextTag(tag);
                            else onNotify(`מסנן לפי #${tag}`);
                          }}
                          className="h-7 px-2.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-[11px] font-semibold text-amber-900 dark:text-amber-200 inline-flex items-center gap-1 transition-colors"
                        >
                          <Hash className="w-3 h-3 opacity-70" />
                          <span>{tag}</span>
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {onBlockTag && (
                        <button
                          type="button"
                          onClick={() => {
                            setTypoReportOpen(false);
                            setBlockTagPickerOpen((v) => !v);
                          }}
                          className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 transition-colors"
                        >
                          <Ban className="w-3 h-3" />
                          <span>חסום תגיות</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setBlockTagPickerOpen(false);
                          setTypoReportOpen((v) => !v);
                        }}
                        className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 transition-colors"
                      >
                        <Flag className="w-3 h-3" />
                        <span>מצאתם טעות לשון?</span>
                      </button>
                    </div>
                  </div>

                  {blockTagPickerOpen && onBlockTag && (
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-semibold text-slate-600 dark:text-slate-300">
                        לחץ לחסימת תגית מהפיד:
                      </span>
                      {contextTags.map((tag) => (
                        <button
                          key={`mute-${tag}`}
                          type="button"
                          onClick={() => {
                            onBlockTag(tag);
                            setBlockTagPickerOpen(false);
                          }}
                          className="px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 font-bold hover:bg-rose-100"
                        >
                          חסום #{tag}
                        </button>
                      ))}
                    </div>
                  )}

                  {typoReportOpen && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!typoReportNote.trim()) return;
                        setTypoReportNote('');
                        setTypoReportOpen(false);
                        onNotify('דיווח על טעות לשון נשלח לעורכי הבמה — תודה על תשומת הלב!');
                      }}
                      className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-2.5 flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={typoReportNote}
                        onChange={(e) => setTypoReportNote(e.target.value)}
                        placeholder="ציין את המילה או השורה שבה מצאת טעות לשון..."
                        className="flex-1 h-8 px-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="submit"
                        className="h-8 px-3 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shrink-0"
                      >
                        שלח דיווח
                      </button>
                    </form>
                  )}
                </div>
              );
            })()}

            {/* Heartfelt Endorsements Bar */}
            <div className="pt-5 border-t border-amber-200/50 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  המלצות מהלב ליצירה ({readingPost.likesCount} אהבו)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(readingPost.id)}
                    className={`h-8 px-2.5 rounded-lg border text-xs inline-flex items-center gap-1 transition-colors ${
                      favoriteIds.has(readingPost.id)
                        ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    {favoriteIds.has(readingPost.id) ? 'שמור בספרייה' : 'שמור לקריאה'}
                  </button>
                  {onShareToChat && (
                    <button
                      type="button"
                      onClick={() => {
                        onShareToChat(
                          `ממליץ/ה בחום על היצירה "${readingPost.title}" מאת ${readingPost.isAnonymous ? 'יוצר/ת אנונימי/ת' : readingPost.authorName} במתחם במה, שירה וספרות`,
                        );
                        onNotify('ההמלצה שותפה לצ׳אט הקהילה!');
                      }}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                      שתף לצ׳אט
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STAGE_ENDORSEMENTS.map((item) => {
                  const active = Boolean(postEndorseMap[item.key]);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => void handleToggleWorkEndorsement(readingPost, item.key)}
                      className={`h-9 px-3 rounded-xl border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all ${
                        active
                          ? 'border-amber-600 dark:border-amber-400 bg-amber-700 dark:bg-amber-500 text-white dark:text-slate-950 shadow-sm'
                          : 'border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:border-amber-400 dark:hover:border-amber-600'
                      }`}
                    >
                      {item.key === 'heart' && <Heart className="w-3.5 h-3.5" />}
                      {item.key === 'craft' && <Feather className="w-3.5 h-3.5" />}
                      {item.key === 'inspire' && <Sparkles className="w-3.5 h-3.5" />}
                      {item.key === 'recommend' && <Award className="w-3.5 h-3.5" />}
                      <span>{item.labelHe}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </article>

        {/* Structured Peer Review Section */}
        <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <MessageSquareHeart className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                משוב עמיתים וביקורת בונה ({totalReviewsCount})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                בחר/י זווית משוב וכתוב/י ליוצר/ת תגובה אמיתית שתעזור ליצירה לצמוח.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmitPeerReview} className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {PEER_REVIEW_LENSES.map((lens) => (
                <button
                  key={lens.id}
                  type="button"
                  onClick={() => setReviewLens(lens.id)}
                  className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors border ${
                    reviewLens === lens.id
                      ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {lens.labelHe}
                </button>
              ))}
            </div>

            <textarea
              value={reviewBody}
              onChange={(e) => setReviewBody(e.target.value)}
              rows={3}
              maxLength={VALIDATION_LIMITS.commentMax}
              placeholder={activeLensDef.placeholderHe}
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reviewAnon}
                  onChange={(e) => setReviewAnon(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600"
                />
                פרסם משוב באנונימיות
              </label>

              <button
                type="submit"
                disabled={submittingReview || !reviewBody.trim()}
                className="h-9 px-4 rounded-xl bg-amber-700 hover:bg-amber-800 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                {submittingReview ? 'שולח משוב...' : 'שלח משוב עמיתים'}
              </button>
            </div>
          </form>

          {/* Comments List (Live Firestore + Seed Peer Reviews) */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {firestoreComments.map((c) => {
              const parsed = parsePeerReviewComment(c.body);
              const canDel = Boolean(currentUid && (c.authorId === currentUid || isAdmin));
              return (
                <div key={c.id} className="py-3.5 flex items-start gap-3">
                  <UserAvatar
                    src={c.isAnonymous ? '' : c.authorAvatar}
                    name={c.isAnonymous ? 'קורא/ת אנונימי/ת' : c.authorName}
                    size="sm"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {c.isAnonymous ? 'קורא/ת אנונימי/ת' : c.authorName}
                        </span>
                        {parsed.lensHe && (
                          <>
                            {' · '}
                            <span className="font-medium text-amber-700 dark:text-amber-400">
                              {parsed.lensHe}
                            </span>
                          </>
                        )}
                        {' · '}
                        {formatHebrewTimeAgo(c.createdAt)}
                      </div>
                      {canDel && (
                        <button
                          type="button"
                          onClick={() => void onDeleteComment(readingPost.id, c.id)}
                          className="text-[11px] text-slate-400 hover:text-rose-500"
                        >
                          מחק
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                      {parsed.text}
                    </p>
                  </div>
                </div>
              );
            })}

            {seedReviews.map((rev) => (
              <div key={rev.id} className="py-3.5 flex items-start gap-3">
                <UserAvatar src={rev.authorAvatar} name={rev.authorName} size="sm" />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <button
                      type="button"
                      onClick={() => openAuthorHeartStage(rev.authorId)}
                      className="font-semibold text-slate-900 dark:text-slate-100 hover:text-amber-700 dark:hover:text-amber-400"
                    >
                      {rev.authorName}
                    </button>
                    {' · '}
                    <span className="font-medium text-amber-700 dark:text-amber-400">
                      {rev.lensHe}
                    </span>
                    {' · '}
                    {formatHebrewTimeAgo(rev.createdAt)}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {rev.body}
                  </p>
                </div>
              </div>
            ))}

            {totalReviewsCount === 0 && (
              <p className="py-4 text-xs text-slate-500 dark:text-slate-400 text-center">
                היה/י הראשון/ה להשאיר משוב עמיתים בונה ליצירה הזו.
              </p>
            )}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5 font-sans">
      {/* Full-Width Editorial Visual Banner for stage.chatfxp.com — Grand Library Antique Gold */}
      <section className="relative rounded-3xl overflow-hidden border border-amber-500/35 dark:border-amber-400/30 bg-[#1a1008] text-white shadow-[0_14px_36px_rgba(32,16,4,0.34)]">
        <img
          src={stageBannerImg}
          alt="במה · ספרות, שירה ויצירה עברית"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-[#1c1007]/95 via-[#2a170b]/82 to-[#140b05]/60" />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-l from-transparent via-amber-300/80 to-transparent"
        />

        <div className="relative z-10 p-3.5 sm:p-4.5 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-semibold text-amber-300 flex items-center gap-1.5">
                <Feather className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                <span>מתחם הספרות והיצירה העברית</span>
              </div>
              <h1 className="font-literary text-2xl sm:text-[28px] font-medium text-[#fef6e4] leading-[1.35] truncate">
                במה ליצירה, שירה ומשוב אמיתי
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('desk')}
                className="h-9 px-3.5 rounded-xl bg-gradient-to-l from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-[#1c1007] text-xs font-extrabold inline-flex items-center gap-1.5 transition-all shadow-sm whitespace-nowrap"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>פרסם יצירה חדשה</span>
              </button>
              <button
                type="button"
                onClick={openMyHeartStage}
                className="h-9 px-3 rounded-xl bg-amber-100/12 hover:bg-amber-100/20 border border-amber-300/30 text-amber-50 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5" />
                <span>הבמה האישית שלי</span>
              </button>
            </div>
          </div>

          {/* Clean Single-Row Segmented View Tabs */}
          <div className="pt-2.5 border-t border-amber-200/15 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 p-0.5 rounded-xl bg-black/35 border border-amber-300/20">
              <button
                type="button"
                onClick={() => setViewMode('anthology')}
                className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  viewMode === 'anthology'
                    ? 'bg-[#FCF7EE] text-[#2a170b] shadow-xs'
                    : 'text-amber-100/85 hover:text-white'
                }`}
              >
                בימת היצירות ({allStagePosts.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('desk')}
                className={`min-h-[38px] px-4 rounded-lg text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap ${
                  viewMode === 'desk'
                    ? 'bg-[#FCF7EE] text-[#2a170b] shadow-xs'
                    : 'text-amber-100/85 hover:text-white'
                }`}
              >
                שולחן הכתיבה
              </button>
              <button
                type="button"
                onClick={() => setViewMode('heart-stage')}
                className={`min-h-[38px] px-4 rounded-lg text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap ${
                  viewMode === 'heart-stage'
                    ? 'bg-[#FCF7EE] text-[#2a170b] shadow-xs'
                    : 'text-amber-100/85 hover:text-white'
                }`}
              >
                דפי יוצרים ({authorDirectory.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('drawer')}
                className={`min-h-[38px] px-4 rounded-lg text-xs sm:text-[13px] font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                  viewMode === 'drawer'
                    ? 'bg-[#FCF7EE] text-[#2a170b] shadow-xs'
                    : 'text-amber-100/85 hover:text-white'
                }`}
              >
                <Archive className="w-3.5 h-3.5" />
                <span>המגירה שלי ({privateDrafts.length})</span>
              </button>
            </div>

            <div className="text-xs text-amber-100/80">
              לחץ על כל יצירה לקריאה מלאה וכתיבת משוב עמיתים
            </div>
          </div>
        </div>
      </section>

      {/* VIEW 1: ANTHOLOGY (WORKS LIST WITH 4 CLASSIC STAGE DEPARTMENTS + EDITORS PICKS) */}
      {viewMode === 'anthology' && (
        <div className="space-y-4">
          {/* 4 Classic Stage.co.il Creative Departments (מלל, ויז׳ואל, סאונד, קול-נוע) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {STAGE_DEPARTMENTS.map((dept) => {
              const active = activeDepartment === dept.id;
              return (
                <button
                  key={dept.id}
                  type="button"
                  onClick={() => {
                    setActiveDepartment(dept.id);
                    onSelectCategory('הכל');
                  }}
                  className={`min-h-[40px] px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-semibold border transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-gradient-to-l from-amber-700 to-amber-800 dark:from-amber-500 dark:to-amber-600 text-amber-50 dark:text-[#1a1006] border-amber-500/40 shadow-sm'
                      : 'bg-[#FCF7EE]/88 dark:bg-[#1a1410]/84 text-[#3b2512] dark:text-amber-100/90 border-amber-900/15 dark:border-amber-400/20 hover:border-amber-500/50'
                  }`}
                >
                  {dept.labelHe}
                </button>
              );
            })}
          </div>

          {/* Editors' Picks Spotlight (מומלצי הבמה) — Parchment Glass + Antique Bookmark Ribbon */}
          {activeDepartment === 'all' && activeCategory === 'הכל' && !activeEmotionTag && editorsPickPosts.length > 0 && (
            <section className="rounded-2xl bg-[#FCF7EE]/92 dark:bg-[#1a1410]/88 border border-amber-900/18 dark:border-amber-400/22 shadow-[0_10px_28px_rgba(68,40,12,0.10)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#2f1c0c] dark:text-[#f8e7c7]">
                  <Feather className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                  <span>מומלצי הבמה · בחירת העורכים</span>
                </div>
                <span className="text-[11px] font-medium text-amber-900/65 dark:text-amber-200/70">
                  יצירות נבחרות השבוע
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                {editorsPickPosts.map((pick) => (
                  <button
                    key={pick.id}
                    type="button"
                    onClick={() => setReadingPostId(pick.id)}
                    className="relative overflow-hidden text-right p-3.5 rounded-xl bg-[#FFFDF8]/88 dark:bg-[#231a13]/82 border border-amber-800/15 dark:border-amber-400/20 hover:border-amber-600/55 dark:hover:border-amber-400/50 transition-all space-y-1 shadow-xs"
                  >
                    {/* Delicate antique gold bookmark ribbon accent */}
                    <span
                      aria-hidden="true"
                      className="absolute top-0 left-3 w-3.5 h-5 bg-gradient-to-b from-amber-600 to-amber-700 dark:from-amber-400 dark:to-amber-600 opacity-85"
                      style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)' }}
                    />
                    <div className="text-[11px] text-amber-800 dark:text-amber-300 font-medium truncate pl-5 whitespace-nowrap">
                      {pick.category}
                    </div>
                    <div className="font-literary text-[16px] sm:text-[17px] font-medium text-[#2b1a0c] dark:text-[#faf0dc] line-clamp-2 leading-[1.48]">
                      {pick.title}
                    </div>
                    <div className="text-[11.5px] font-sans text-[#57534E] dark:text-[#E7E5E4] truncate whitespace-nowrap">
                      {pick.authorName} · {pick.likesCount} מהלב
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Genre & Emotion Tag Filter Row */}
          <div className="flex flex-wrap items-center gap-1.5">
            {genres.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-medium transition-colors border ${
                  activeCategory === cat
                    ? 'bg-amber-700/15 dark:bg-amber-400/20 text-amber-950 dark:text-amber-200 border-amber-700/45 dark:border-amber-400/45 font-bold'
                    : 'bg-[#FCF7EE]/85 dark:bg-[#1a1410]/82 text-[#3e2815] dark:text-amber-100/80 border-amber-900/15 dark:border-amber-400/18 hover:border-amber-600/45'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs">
            <span className="text-[#57534E] dark:text-[#E7E5E4] font-medium shrink-0 ml-1 whitespace-nowrap">נושא / רגש:</span>
            {STAGE_EMOTION_TAGS.map((tag) => {
              const selected = activeEmotionTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveEmotionTag(selected ? '' : tag)}
                  className={`min-h-[32px] px-2.5 rounded-lg text-xs transition-colors whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-amber-700 dark:bg-amber-500 text-white dark:text-[#1a1006] font-bold shadow-xs'
                      : 'bg-[#FCF7EE]/82 dark:bg-[#1a1410]/78 text-[#3e2815] dark:text-amber-100/85 border border-amber-900/12 dark:border-amber-400/15 hover:border-amber-500/45'
                  }`}
                >
                  #{tag}
                </button>
              );
            })}
          </div>

          {/* Literary Works Feed */}
          {stagePosts.length === 0 ? (
            <div className="rounded-2xl bg-[#FCF7EE]/92 dark:bg-[#1a1410]/88 border border-amber-900/15 dark:border-amber-400/20 p-10 text-center space-y-3 shadow-[0_8px_24px_rgba(68,40,12,0.08)]">
              <Feather className="w-8 h-8 mx-auto text-amber-700/80 dark:text-amber-400" />
              <div className="font-literary text-base font-bold text-[#2b1a0c] dark:text-[#faf0dc]">
                עדיין אין יצירות בקטגוריה הזו
              </div>
              <button
                type="button"
                onClick={() => setViewMode('desk')}
                className="h-9 px-4 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold"
              >
                היה/י הראשון/ה לפרסם יצירה
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {stagePosts.map((post) => {
                const readMins = estimateReadingMinutes(post.body);
                const liveComments = commentsByPost[post.id]?.length || 0;
                const seedComments = STAGE_SEED_PEER_REVIEWS[post.id]?.length || 0;
                const totalReviews = liveComments + seedComments;
                const excerptLines = post.body.split('\n').filter((l) => l.trim()).slice(0, 4).join('\n');
                const myEndorseCount = Object.values(workEndorsements[post.id] || {}).filter(Boolean).length;

                return (
                  <article
                    key={post.id}
                    className="group rounded-2xl bg-[#FCF7EE]/94 dark:bg-[#1a1410]/90 border border-amber-900/16 dark:border-amber-400/20 hover:border-amber-600/50 dark:hover:border-amber-400/45 shadow-[0_8px_28px_rgba(68,40,12,0.09)] p-5 transition-all space-y-3"
                  >
                    {/* Author Row + Single-Line Metadata Strip */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <UserAvatar
                            src={post.isAnonymous ? '' : post.authorAvatar}
                            name={post.isAnonymous ? 'אנונימי/ת' : post.authorName}
                            size="xs"
                          />
                          {post.isAnonymous ? (
                            <span className="text-[13px] font-medium text-[#57534E] dark:text-[#E7E5E4] truncate">
                              יוצר/ת אנונימי/ת
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openAuthorHeartStage(post.authorId)}
                              className="text-[13px] font-medium text-[#57534E] dark:text-[#E7E5E4] hover:text-amber-800 dark:hover:text-amber-300 truncate transition-colors"
                            >
                              {post.authorName}
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => void onSharePost(post)}
                          title="העתק קישור ישיר ליצירה"
                          className="p-1.5 rounded-lg text-[#57534E] dark:text-[#E7E5E4] hover:text-amber-800 dark:hover:text-amber-300 hover:bg-amber-900/[0.06] dark:hover:bg-white/[0.08] transition-colors shrink-0"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto no-scrollbar text-[11.5px] font-sans text-[#57534E] dark:text-[#E7E5E4]">
                        <span className="px-2 py-0.5 rounded-full bg-amber-900/[0.08] dark:bg-amber-400/15 font-medium text-amber-900 dark:text-amber-200 whitespace-nowrap shrink-0">
                          {post.category}
                        </span>
                        <span aria-hidden="true" className="shrink-0 opacity-60">·</span>
                        <span className="whitespace-nowrap shrink-0">{readMins} דק׳ קריאה</span>
                        <span aria-hidden="true" className="shrink-0 opacity-60">·</span>
                        <span className="whitespace-nowrap shrink-0">{formatHebrewTimeAgo(post.createdAt)}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setReadingPostId(post.id)}
                      className="block w-full text-right space-y-2.5"
                    >
                      <h2 className="font-literary text-[22px] sm:text-[24px] font-medium text-[#2b1a0c] dark:text-[#faf0dc] group-hover:text-amber-800 dark:group-hover:text-amber-300 transition-colors leading-[1.48]">
                        {post.title}
                      </h2>
                      {post.imageUrl && (
                        <img
                          src={post.imageUrl}
                          alt={post.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full max-h-72 object-cover rounded-xl border border-amber-900/15 dark:border-amber-400/20"
                        />
                      )}
                      <p className="font-literary font-normal text-[16px] text-[#3f362f] dark:text-[#e7e5e4] leading-[1.7] whitespace-pre-line line-clamp-4">
                        {excerptLines}
                      </p>
                    </button>

                    <InlineZeroApiMediaStrip text={post.body} />

                    <div className="pt-2.5 border-t border-amber-900/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-sans">
                      <div className="flex flex-wrap items-center gap-3 text-[#57534E] dark:text-[#E7E5E4]">
                        <button
                          type="button"
                          onClick={() => void handleToggleWorkEndorsement(post, 'heart')}
                          className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                            workEndorsements[post.id]?.heart || likedIds.has(post.id)
                              ? 'text-rose-600 dark:text-rose-400 font-semibold'
                              : 'hover:text-rose-600'
                          }`}
                        >
                          <Heart className="w-3.5 h-3.5" />
                          {post.likesCount + myEndorseCount} מהלב
                        </button>
                        <button
                          type="button"
                          onClick={() => setReadingPostId(post.id)}
                          className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 hover:text-amber-800 dark:hover:text-amber-300"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          {totalReviews} ביקורות
                        </button>
                        {/* Classic Stage.co.il 1–5 Quality Rating */}
                        <div className="inline-flex items-center gap-0.5 shrink-0" aria-label="דירוג יצירה מ-1 עד 5">
                          {[1, 2, 3, 4, 5].map((star) => {
                            const currentRating = workRatings[post.id] || 0;
                            const filled = star <= currentRating;
                            return (
                              <button
                                key={star}
                                type="button"
                                onClick={() => handleRateWork(post.id, star)}
                                aria-label={`דרג ${star} מתוך 5`}
                                className={`p-0.5 transition-colors ${
                                  filled
                                    ? 'text-amber-500'
                                    : 'text-stone-300 dark:text-stone-600 hover:text-amber-400'
                                }`}
                              >
                                <Star className={`w-3.5 h-3.5 ${filled ? 'fill-amber-500' : ''}`} />
                              </button>
                            );
                          })}
                          {workRatings[post.id] ? (
                            <span className="mr-1 text-[11px] font-mono tabular-nums text-amber-800 dark:text-amber-300 whitespace-nowrap">
                              {workRatings[post.id]}/5
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setReadingPostId(post.id)}
                        className="text-xs font-medium text-amber-800 dark:text-amber-300 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        קרא בחדר הקריאה וכתוב ביקורת ←
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: MYSPACE-STYLE PERSONAL HEART STAGE */}
      {viewMode === 'heart-stage' && (
        <div className="space-y-4">
          {/* Author Switcher Strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {authorDirectory.map((author) => {
              const selected = author.authorId === activeAuthorSpace.authorId;
              return (
                <button
                  key={author.authorId}
                  type="button"
                  onClick={() => {
                    setSelectedAuthorId(author.authorId);
                    setEditingMySpace(false);
                  }}
                  className={`shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs transition-colors ${
                    selected
                      ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500 font-semibold'
                      : 'bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-amber-400'
                  }`}
                >
                  <UserAvatar src={author.avatarUrl} name={author.displayName} size="xs" />
                  <span>{author.penName}</span>
                </button>
              );
            })}
          </div>

          {/* Active Author's Custom MySpace Stage Card */}
          {(() => {
            const themeObj =
              STAGE_PAPER_THEMES.find((t) => t.id === activeAuthorSpace.paperTheme) ||
              STAGE_PAPER_THEMES[0];
            const isOwnSpace = Boolean(currentUid && activeAuthorSpace.authorId === currentUid);
            const isMidnight = themeObj.id === 'midnight';
            const endorsed = Boolean(endorsedAuthors[activeAuthorSpace.authorId]);
            const totalAuthorEndorsements =
              activeAuthorSpace.endorsementsCount + (endorsed ? 1 : 0);

            return (
              <div className={`rounded-2xl border p-5 sm:p-7 space-y-5 ${themeObj.surfaceClass}`}>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <UserAvatar
                      src={activeAuthorSpace.avatarUrl}
                      name={activeAuthorSpace.displayName}
                      size="lg"
                    />
                    <div className="space-y-1">
                      <div className={`text-xs font-medium ${themeObj.accentClass}`}>
                        הבמה האישית · {activeAuthorSpace.city} · {authorWorks.length} יצירות
                      </div>
                      <h2
                        className={`font-display text-2xl font-bold ${
                          isMidnight ? 'text-white' : 'text-slate-900 dark:text-slate-50'
                        }`}
                      >
                        {activeAuthorSpace.penName}
                      </h2>
                      <div
                        className={`text-xs ${
                          isMidnight ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {activeAuthorSpace.displayName} · מצב כתיבה: {activeAuthorSpace.writingMood}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isOwnSpace ? (
                      <button
                        type="button"
                        onClick={startEditingMySpace}
                        className="h-9 px-3.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        עצב את הבמה שלי
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleAuthorEndorse(
                              activeAuthorSpace.authorId,
                              activeAuthorSpace.penName,
                            )
                          }
                          className={`h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors border ${
                            endorsed
                              ? 'bg-amber-700 border-amber-700 text-white'
                              : isMidnight
                                ? 'bg-slate-800 border-slate-600 text-slate-100 hover:bg-slate-700'
                                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-amber-500'
                          }`}
                        >
                          {endorsed ? <Check className="w-3.5 h-3.5" /> : <Award className="w-3.5 h-3.5" />}
                          {endorsed ? 'המלצת על היוצר/ת' : 'המלץ על היוצר/ת'} ({totalAuthorEndorsements})
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onMessageAuthor(
                              activeAuthorSpace.authorId,
                              activeAuthorSpace.displayName,
                              activeAuthorSpace.avatarUrl,
                            )
                          }
                          className={`h-9 px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border ${
                            isMidnight
                              ? 'border-slate-600 text-slate-200 hover:bg-slate-800'
                              : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-800'
                          }`}
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          הודעה אישית
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Heartfelt Dedication & About */}
                <div className="space-y-2.5">
                  {activeAuthorSpace.heartDedication && (
                    <blockquote
                      className={`font-serif italic text-base sm:text-lg leading-relaxed ${
                        isMidnight ? 'text-amber-200' : 'text-amber-900 dark:text-amber-200'
                      }`}
                    >
                      ״{activeAuthorSpace.heartDedication}״
                    </blockquote>
                  )}
                  <p
                    className={`text-sm leading-relaxed max-w-2xl ${
                      isMidnight ? 'text-slate-300' : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {activeAuthorSpace.aboutStage}
                  </p>
                </div>

                {/* MySpace Profile Soundtrack Bar (Integrated with Live Spotify Player!) */}
                {activeAuthorSpace.spotifyUrl && (
                  <div
                    className={`flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border ${
                      isMidnight
                        ? 'bg-slate-800/80 border-slate-700'
                        : 'bg-white/75 dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                        <Music2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div
                          className={`text-[11px] ${
                            isMidnight ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          פסקול הבמה האישית (Spotify)
                        </div>
                        <div
                          className={`text-sm font-semibold truncate ${
                            isMidnight ? 'text-white' : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {activeAuthorSpace.spotifyTitle || 'פסקול קריאה'}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onPlaySpotifySoundtrack(
                          activeAuthorSpace.spotifyUrl,
                          `${activeAuthorSpace.penName} · ${activeAuthorSpace.spotifyTitle}`,
                        )
                      }
                      className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0"
                    >
                      <Headphones className="w-3.5 h-3.5" />
                      נגן פסקול תוך כדי קריאה
                    </button>
                  </div>
                )}

                {/* Edit My Heart Stage Drawer (only when editing own space) */}
                {editingMySpace && isOwnSpace && (
                  <form
                    onSubmit={handleSaveMySpace}
                    className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3.5 text-slate-900 dark:text-slate-100"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold flex items-center gap-1.5">
                        <Palette className="w-4 h-4 text-amber-600" />
                        עיצוב הבמה האישית שלי (MySpace מהלב)
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingMySpace(false)}
                        className="text-xs text-slate-500 hover:text-slate-700"
                      >
                        ביטול
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        ערכת נייר וצבע לבמה
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {STAGE_PAPER_THEMES.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setSpaceForm((f) => ({ ...f, paperTheme: t.id }))}
                            className={`h-9 px-2.5 rounded-lg border text-xs font-medium flex items-center gap-2 ${
                              spaceForm.paperTheme === t.id
                                ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                                : 'border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: t.swatchHex }}
                            />
                            {t.labelHe}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="space-y-1 text-xs">
                        <span className="text-slate-600 dark:text-slate-400">שם עט / שם הבמה</span>
                        <input
                          type="text"
                          value={spaceForm.penName}
                          onChange={(e) => setSpaceForm((f) => ({ ...f, penName: e.target.value }))}
                          maxLength={50}
                          className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                        />
                      </label>
                      <label className="space-y-1 text-xs">
                        <span className="text-slate-600 dark:text-slate-400">מצב כתיבה נוכחי</span>
                        <input
                          type="text"
                          value={spaceForm.writingMood}
                          onChange={(e) => setSpaceForm((f) => ({ ...f, writingMood: e.target.value }))}
                          maxLength={80}
                          placeholder="למשל: קפה של חצות וגיטרה שקטה"
                          className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                        />
                      </label>
                    </div>

                    <label className="block space-y-1 text-xs">
                      <span className="text-slate-600 dark:text-slate-400">משפט הקדשה מהלב (יופיע בראש הבמה)</span>
                      <input
                        type="text"
                        value={spaceForm.heartDedication}
                        onChange={(e) => setSpaceForm((f) => ({ ...f, heartDedication: e.target.value }))}
                        maxLength={140}
                        className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                      />
                    </label>

                    <label className="block space-y-1 text-xs">
                      <span className="text-slate-600 dark:text-slate-400">על הכתיבה והבמה שלי</span>
                      <textarea
                        rows={2}
                        value={spaceForm.aboutStage}
                        onChange={(e) => setSpaceForm((f) => ({ ...f, aboutStage: e.target.value }))}
                        maxLength={280}
                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                      />
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="space-y-1 text-xs">
                        <span className="text-slate-600 dark:text-slate-400">קישור Spotify לפסקול הבמה</span>
                        <input
                          type="url"
                          dir="ltr"
                          value={spaceForm.spotifyUrl}
                          onChange={(e) => setSpaceForm((f) => ({ ...f, spotifyUrl: e.target.value }))}
                          placeholder="https://open.spotify.com/playlist/..."
                          className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                        />
                      </label>
                      <label className="space-y-1 text-xs">
                        <span className="text-slate-600 dark:text-slate-400">שם הפסקול</span>
                        <input
                          type="text"
                          value={spaceForm.spotifyTitle}
                          onChange={(e) => setSpaceForm((f) => ({ ...f, spotifyTitle: e.target.value }))}
                          placeholder="למשל: פלייליסט לילה שלי"
                          className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                        />
                      </label>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="h-9 px-4 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold"
                      >
                        שמור עיצוב במה
                      </button>
                    </div>
                  </form>
                )}

                {/* Author's Anthology */}
                <div className="pt-4 border-t border-black/10 dark:border-white/10 space-y-2.5">
                  <div
                    className={`text-xs font-semibold ${
                      isMidnight ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    היצירות בבמה של {activeAuthorSpace.penName} ({authorWorks.length})
                  </div>

                  {authorWorks.length === 0 ? (
                    <div
                      className={`text-xs py-4 ${
                        isMidnight ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      עדיין לא פורסמו יצירות תחת שם זה.{' '}
                      {isOwnSpace && (
                        <button
                          type="button"
                          onClick={() => setViewMode('desk')}
                          className="underline font-semibold text-amber-700 dark:text-amber-400"
                        >
                          פרסם את היצירה הראשונה שלך ←
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {authorWorks.map((work) => (
                        <button
                          key={work.id}
                          type="button"
                          onClick={() => setReadingPostId(work.id)}
                          className={`w-full text-right p-3.5 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                            isMidnight
                              ? 'bg-slate-800/70 border-slate-700 hover:border-amber-400/60'
                              : 'bg-white/80 dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-800 hover:border-amber-400'
                          }`}
                        >
                          <div className="min-w-0">
                            <div
                              className={`font-literary text-[17px] font-medium truncate leading-[1.45] ${
                                isMidnight ? 'text-white' : 'text-[#2b1a0c] dark:text-[#faf0dc]'
                              }`}
                            >
                              {work.title}
                            </div>
                            <div
                              className={`flex items-center gap-1.5 flex-nowrap overflow-x-auto no-scrollbar text-xs font-sans mt-1 ${
                                isMidnight ? 'text-[#E7E5E4]' : 'text-[#57534E] dark:text-[#E7E5E4]'
                              }`}
                            >
                              <span className="whitespace-nowrap shrink-0">{work.category}</span>
                              <span aria-hidden="true" className="shrink-0 opacity-60">·</span>
                              <span className="whitespace-nowrap shrink-0">{estimateReadingMinutes(work.body)} דק׳ קריאה</span>
                              <span aria-hidden="true" className="shrink-0 opacity-60">·</span>
                              <span className="whitespace-nowrap shrink-0">{work.likesCount} מהלב</span>
                            </div>
                          </div>
                          <span className={`text-xs font-medium shrink-0 whitespace-nowrap ${themeObj.accentClass}`}>
                            קרא ←
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* VIEW 3: PRIVATE DRAFT DRAWER (המגירה שלי — Classic Stage.co.il Feature) */}
      {viewMode === 'drawer' && (
        <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Archive className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                המגירה שלי · טיוטות פרטיות לפני פרסום
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                שמור כאן שירים, סיפורים, תסריטים ורעיונות פרטיים — רק אתה רואה אותם עד שתבחר לפרסם לבמה.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setViewMode('desk')}
              className="min-h-[38px] px-4 rounded-xl theme-accent-btn text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <PenTool className="w-3.5 h-3.5" />
              טיוטה חדשה
            </button>
          </div>

          {privateDrafts.length === 0 ? (
            <div className="py-10 text-center space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <Archive className="w-7 h-7 mx-auto opacity-50" />
              <p>המגירה שלך עדיין ריקה. כתוב בשולחן הכתיבה ולחץ ״שמור במגירה״.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {privateDrafts.map((draft) => (
                <div
                  key={draft.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                        {draft.genre}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {draft.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePrivateDraft(draft.id)}
                      aria-label="מחק טיוטה"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 whitespace-pre-line">
                    {draft.body}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-800">
                    <span className="text-[11px] text-slate-400">
                      {formatHebrewTimeAgo(draft.savedAtIso)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenDraftFromDrawer(draft)}
                      className="text-xs font-semibold text-amber-800 dark:text-amber-400 hover:underline"
                    >
                      המשך עריכה ופרסום ←
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* VIEW 4: FOCUSED LITERARY COMPOSER (WRITING DESK) */}
      {viewMode === 'desk' && (
        <form
          onSubmit={handlePublishWork}
          className="rounded-2xl bg-[#FBF8F1] dark:bg-[#171412] border border-amber-200/70 dark:border-amber-900/40 p-5 sm:p-7 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                <PenTool className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                שולחן הכתיבה · פרסם יצירה חדשה לבמה
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                שמור/י על שבירות שורה ובתים לשירים — או הדבק/י קישור Spotify / YouTube למדורי סאונד וקול-נוע.
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {draftWordCount} מילים · {estimateReadingMinutes(draftBody)} דק׳ קריאה
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {genres
              .filter((g) => g !== 'הכל')
              .map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setDraftGenre(g)}
                  className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors ${
                    draftGenre === g
                      ? 'bg-amber-700 border-amber-700 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {g}
                </button>
              ))}
          </div>

          <input
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            maxLength={VALIDATION_LIMITS.titleMax}
            placeholder="שם היצירה (שיר, סיפור, פרק בספר או מכתב)..."
            className="w-full h-11 px-4 rounded-xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-slate-700 text-lg font-literary font-medium text-[#2b1a0c] dark:text-[#faf0dc] placeholder:text-[#78716C] focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />

          <input
            type="text"
            value={draftDedication}
            onChange={(e) => setDraftDedication(e.target.value)}
            maxLength={120}
            placeholder="הקדשה קצרה או הערת יוצר/ת (אופציונלי — למשל: אקורדים או בקשה למשוב)..."
            className="w-full h-9 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs font-sans text-slate-800 dark:text-slate-200 placeholder:text-[#78716C]"
          />

          <textarea
            value={draftBody}
            onChange={(e) => setDraftBody(e.target.value)}
            rows={10}
            maxLength={VALIDATION_LIMITS.bodyMax}
            placeholder="כתוב/י כאן מהלב..."
            className="w-full rounded-xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-slate-700 px-4 py-3.5 font-literary font-normal text-[17px] leading-[1.85] text-[#2c1d11] dark:text-[#f2e8d8] placeholder:text-[#78716C] focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={draftCity}
                onChange={(e) => setDraftCity(e.target.value)}
                aria-label="עיר"
                className="h-9 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200"
              >
                {ISRAEL_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftAnon}
                  onChange={(e) => setDraftAnon(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600"
                />
                פרסם בשם עט אנונימי
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveToPrivateDrawer}
                disabled={!draftBody.trim()}
                className="h-10 px-4 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 disabled:opacity-50 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Archive className="w-3.5 h-3.5" />
                שמור במגירה
              </button>
              <button
                type="submit"
                disabled={publishing || !draftTitle.trim() || !draftBody.trim()}
                className="h-10 px-5 rounded-xl theme-accent-btn disabled:opacity-50 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Feather className="w-4 h-4" />
                {publishing ? 'מפרסם לבמה...' : 'פרסם לבמה עכשיו'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
