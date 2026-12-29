import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Clapperboard,
  ExternalLink,
  Film,
  Headphones,
  Heart,
  MessageCircle,
  Music2,
  Pin,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Share2,
  SlidersHorizontal,
  ThumbsUp,
  X,
  Youtube,
} from 'lucide-react';
import {
  claimMediaFocus,
  CURATED_PLAYER_STATIONS,
  parseZeroApiMediaUrl,
  PLAYER_STATION_CATEGORIES,
  requestDockPlayback,
} from '../utils/zeroApiMedia';
import { SYSTEM_SIMULATED_PROFILES_50 } from '../data/systemProfiles50';
import type { PublicProfile } from '../types/portal';
import { UserAvatar } from './PortalLogo';
import { VerticalReelsViewerModal, type VerticalReelItem } from './VerticalReelsViewerModal';

import nightlifeImg from '../assets/images/feat_music_nightlife_1797249788629.webp';
import thailandImg from '../assets/images/thailand_portal_hero_1797340556172.webp';
import comedyImg from '../assets/images/feat_memes_comedy_1797249774593.webp';
import techImg from '../assets/images/feat_hardware_tech_1797249776648.webp';
import stageImg from '../assets/images/banner_stage_literature_1797438177504.webp';
import radarImg from '../assets/images/banner_radar_geeks_1797438177777.webp';

interface ReelsAndVideoHubProps {
  onShareVideoToFeed: (title: string, url: string, description: string) => void;
  onNotify: (msg: string) => void;
  onOpenProfilePeek?: (profile: PublicProfile) => void;
  onReelCommentXp?: (labelHe: string) => void;
  currentUserName?: string;
  currentUserAvatar?: string;
}

type ReelCardItem = VerticalReelItem;

interface TrendingVideoItem {
  id: string;
  categoryHe: string;
  titleHe: string;
  channelName: string;
  sharedBy: string;
  url: string;
  thumbnailUrl: string;
  likesBase: number;
  isStandup?: boolean;
}

const CUSTOM_VIDEOS_STORAGE_KEY = 'chatfxp-custom-yt-videos-v1';
const SAVED_REELS_STORAGE_KEY = 'chatfxp-saved-reels-v1';
const PINNED_VIDEOS_STORAGE_KEY = 'chatfxp-pinned-videos-v1';

const INITIAL_REELS: readonly ReelCardItem[] = [
  {
    id: 'reel-standup-tlv',
    categoryHe: 'הומור וסטנדאפ',
    durationOrLive: '0:42',
    creatorUid: SYSTEM_SIMULATED_PROFILES_50[0].uid,
    creatorName: SYSTEM_SIMULATED_PROFILES_50[0].displayName,
    creatorInitials: SYSTEM_SIMULATED_PROFILES_50[0].displayName.slice(0, 2),
    viewsLabel: '142 אלף צפיות',
    titleHe: 'כשמנסים למצוא חניה בתל אביב ביום שישי בצהריים',
    captionHe: 'מי מזדהה? תייגו את החבר שתמיד אומר ״יש לי חניה סודית ליד הכרמל״ · סטנדאפ תל אביב',
    likesBase: 4820,
    mediaUrl: 'https://www.youtube.com/watch?v=CZZpzX1Cw6U',
    posterImage: comedyImg,
  },
  {
    id: 'reel-thailand-nature',
    categoryHe: 'טיולים וטבע',
    durationOrLive: '0:58',
    creatorUid: SYSTEM_SIMULATED_PROFILES_50[1].uid,
    creatorName: SYSTEM_SIMULATED_PROFILES_50[1].displayName,
    creatorInitials: SYSTEM_SIMULATED_PROFILES_50[1].displayName.slice(0, 2),
    viewsLabel: '98.4 אלף צפיות',
    titleHe: '60 שניות מחופי תאילנד ויערות הגשם ב-4K — נשימה עמוקה',
    captionHe: 'הצבעים האלה פשוט לא אמיתיים. לחצו נגן ברקע ותשמעו את הסאונד הטבעי · טיולים',
    likesBase: 3410,
    mediaUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    posterImage: thailandImg,
  },
  {
    id: 'reel-dj-megamix',
    categoryHe: 'מוזיקה ומגה-מיקס',
    durationOrLive: 'LIVE',
    isLive: true,
    creatorUid: SYSTEM_SIMULATED_PROFILES_50[2].uid,
    creatorName: SYSTEM_SIMULATED_PROFILES_50[2].displayName,
    creatorInitials: SYSTEM_SIMULATED_PROFILES_50[2].displayName.slice(0, 2),
    viewsLabel: '215 אלף צפיות',
    titleHe: 'סשן לופים, אפרו-האוס ודאנס חי — פסקול המגה-מיקס של הערב',
    captionHe: 'שימו אוזניות ולחצו Play — מתנגן ברקע גם כשעוברים ללשונית אחרת בלי כפילות שמע',
    likesBase: 6190,
    mediaUrl: 'https://www.youtube.com/watch?v=yj-9VFpM2DQ',
    posterImage: nightlifeImg,
  },
  {
    id: 'reel-ai-tech',
    categoryHe: 'טכנולוגיה וגיקים',
    durationOrLive: '0:51',
    creatorUid: SYSTEM_SIMULATED_PROFILES_50[3].uid,
    creatorName: SYSTEM_SIMULATED_PROFILES_50[3].displayName,
    creatorInitials: SYSTEM_SIMULATED_PROFILES_50[3].displayName.slice(0, 2),
    viewsLabel: '74.2 אלף צפיות',
    titleHe: 'מאחורי הקלעים של שיגורי טילים, רדאר טיסות ורכבים חשמליים ב-2026',
    captionHe: 'איך עוקבים בזמן אמת אחר כל טיסה, שיגור וחידוש טכנולוגי ישירות מהפורטל',
    likesBase: 2150,
    mediaUrl: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
    posterImage: radarImg,
  },
  {
    id: 'reel-rooftop-sunset',
    categoryHe: 'מוזיקה ומגה-מיקס',
    durationOrLive: '0:49',
    creatorUid: SYSTEM_SIMULATED_PROFILES_50[6].uid,
    creatorName: SYSTEM_SIMULATED_PROFILES_50[6].displayName,
    creatorInitials: SYSTEM_SIMULATED_PROFILES_50[6].displayName.slice(0, 2),
    viewsLabel: '88.1 אלף צפיות',
    titleHe: 'שקיעה על הגג בפלורנטין עם דיפ-האוס וקוקטיילים של חמישי',
    captionHe: 'האווירה של חמישי בערב כשכולם נפגשים אחרי שבוע מטורף · מי מצטרף?',
    likesBase: 3920,
    mediaUrl: 'https://www.youtube.com/watch?v=yj-9VFpM2DQ',
    posterImage: nightlifeImg,
  },
  {
    id: 'reel-stage-spoken',
    categoryHe: 'במה ויצירה',
    durationOrLive: '0:55',
    creatorUid: SYSTEM_SIMULATED_PROFILES_50[8].uid,
    creatorName: SYSTEM_SIMULATED_PROFILES_50[8].displayName,
    creatorInitials: SYSTEM_SIMULATED_PROFILES_50[8].displayName.slice(0, 2),
    viewsLabel: '61.5 אלף צפיות',
    titleHe: 'ספוקן וורד חי מהבמה הפתוחה בירושלים — קטע קצר שמרטיט',
    captionHe: 'דקה אחת של שירה מדוברת וגיטרה אקוסטית מערב היוצרים שלנו',
    likesBase: 2890,
    mediaUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    posterImage: stageImg,
  },
  {
    id: 'reel-gaming-desk',
    categoryHe: 'טכנולוגיה וגיקים',
    durationOrLive: '0:38',
    creatorUid: SYSTEM_SIMULATED_PROFILES_50[11].uid,
    creatorName: SYSTEM_SIMULATED_PROFILES_50[11].displayName,
    creatorInitials: SYSTEM_SIMULATED_PROFILES_50[11].displayName.slice(0, 2),
    viewsLabel: '104 אלף צפיות',
    titleHe: 'שדרוג עמדת גיימינג וסטרימינג ב-45 שניות — לפני ואחרי',
    captionHe: 'כבלים מסודרים, מסך OLED ותאורה חמה — איזה ציון הייתם נותנים מ-1 עד 10?',
    likesBase: 4410,
    mediaUrl: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
    posterImage: techImg,
  },
  {
    id: 'reel-comedy-office',
    categoryHe: 'הומור וסטנדאפ',
    durationOrLive: '0:34',
    creatorUid: SYSTEM_SIMULATED_PROFILES_50[14].uid,
    creatorName: SYSTEM_SIMULATED_PROFILES_50[14].displayName,
    creatorInitials: SYSTEM_SIMULATED_PROFILES_50[14].displayName.slice(0, 2),
    viewsLabel: '167 אלף צפיות',
    titleHe: 'ישיבת זום של 9:00 בבוקר כשכולם עם קפה קר ומצלמה כבויה',
    captionHe: 'תשלחו לחבר שתמיד כותב בצ׳אט "המיקרופון שלי עושה בעיות" 😅',
    likesBase: 5730,
    mediaUrl: 'https://www.youtube.com/watch?v=CZZpzX1Cw6U',
    posterImage: comedyImg,
  },
];

const INITIAL_TRENDING_VIDEOS: readonly TrendingVideoItem[] = [
  {
    id: 'vid-dj-megamix-set',
    categoryHe: 'מגה-מיקס ולילה',
    titleHe: 'סט DJ דאנס ואפרו-האוס לייב — מגה-מיקס רציף לגלישה',
    channelName: 'Live DJ Sessions',
    sharedBy: 'תום רוסו',
    url: 'https://www.youtube.com/watch?v=yj-9VFpM2DQ',
    thumbnailUrl: nightlifeImg,
    likesBase: 389,
  },
  {
    id: 'vid-lofi-coding',
    categoryHe: 'מוזיקה וריכוז',
    titleHe: 'Lofi Hip Hop Radio — ביטים לריכוז, קוד, לימודים וכתיבה',
    channelName: 'Lofi Girl',
    sharedBy: 'יעל שפירא',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    thumbnailUrl: stageImg,
    likesBase: 514,
  },
  {
    id: 'vid-standup-shahar',
    categoryHe: 'סטנדאפ ישראלי',
    titleHe: 'שחר חסון — קטעי אלתור, קהל וסטנדאפ ישראלי חם',
    channelName: 'סטנדאפ ישראלי',
    sharedBy: 'נועה לוי',
    url: 'https://www.youtube.com/watch?v=CZZpzX1Cw6U',
    thumbnailUrl: comedyImg,
    likesBase: 642,
    isStandup: true,
  },
  {
    id: 'vid-synth-gaming',
    categoryHe: 'טכנולוגיה וגיימינג',
    titleHe: 'רדיו גיימינג וסינת׳ לייב 24/7 — אנרגיה למרתון משחקים וצ׳אט',
    channelName: 'Synthwave Live',
    sharedBy: 'דניאל מזרחי',
    url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
    thumbnailUrl: techImg,
    likesBase: 278,
  },
];

function loadStringList(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function loadCustomVideos(): TrendingVideoItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_VIDEOS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as TrendingVideoItem[]) : [];
  } catch {
    return [];
  }
}

const REELS_API_CATEGORIES = [
  'הכל',
  'הומור וסטנדאפ',
  'טיולים וטבע',
  'מוזיקה ומגה-מיקס',
  'טכנולוגיה וגיקים',
  'במה ויצירה',
] as const;

const CATEGORY_FALLBACK_THUMB: Record<string, string> = {
  'הומור וסטנדאפ': comedyImg,
  'טיולים וטבע': thailandImg,
  'מוזיקה ומגה-מיקס': nightlifeImg,
  'טכנולוגיה וגיקים': techImg,
  'במה ויצירה': stageImg,
};

function pickFallbackReelThumb(categoryHe: string, idx: number): string {
  if (CATEGORY_FALLBACK_THUMB[categoryHe]) return CATEGORY_FALLBACK_THUMB[categoryHe];
  const pool = [comedyImg, thailandImg, nightlifeImg, techImg, stageImg, radarImg];
  return pool[idx % pool.length];
}

function normalizeRemoteReelItem(raw: Record<string, unknown>, idx: number, requestedCategory: string): ReelCardItem | null {
  const mediaUrl =
    typeof raw.mediaUrl === 'string'
      ? raw.mediaUrl
      : typeof raw.url === 'string'
        ? raw.url
        : typeof raw.videoUrl === 'string'
          ? raw.videoUrl
          : typeof raw.videoId === 'string'
            ? `https://www.youtube.com/watch?v=${raw.videoId}`
            : '';
  if (!mediaUrl) return null;

  const categoryHe =
    typeof raw.categoryHe === 'string' && raw.categoryHe.trim()
      ? raw.categoryHe.trim()
      : typeof raw.category === 'string' && raw.category.trim() && raw.category !== 'all'
        ? raw.category.trim()
        : requestedCategory !== 'all' && requestedCategory !== 'הכל'
          ? requestedCategory
          : 'מוזיקה ומגה-מיקס';

  const fallbackProfile = SYSTEM_SIMULATED_PROFILES_50[idx % SYSTEM_SIMULATED_PROFILES_50.length];
  const creatorName =
    typeof raw.creatorName === 'string' && raw.creatorName.trim()
      ? raw.creatorName.trim()
      : typeof raw.channelName === 'string' && raw.channelName.trim()
        ? raw.channelName.trim()
        : fallbackProfile.displayName;

  const parsedThumb = parseZeroApiMediaUrl(mediaUrl)?.thumbnailUrl;
  const posterCandidate =
    typeof raw.posterImage === 'string' && raw.posterImage.trim()
      ? raw.posterImage.trim()
      : typeof raw.thumbnailUrl === 'string' && raw.thumbnailUrl.trim()
        ? raw.thumbnailUrl.trim()
        : typeof raw.thumbnail === 'string' && raw.thumbnail.trim()
          ? raw.thumbnail.trim()
          : parsedThumb || '';

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : `api-reel-${categoryHe}-${idx}`,
    categoryHe,
    durationOrLive:
      typeof raw.durationOrLive === 'string' && raw.durationOrLive.trim()
        ? raw.durationOrLive.trim()
        : typeof raw.duration === 'string' && raw.duration.trim()
          ? raw.duration.trim()
          : '0:45',
    isLive: Boolean(raw.isLive),
    creatorUid:
      typeof raw.creatorUid === 'string' && raw.creatorUid.trim()
        ? raw.creatorUid.trim()
        : fallbackProfile.uid,
    creatorName,
    creatorInitials: creatorName.slice(0, 2),
    viewsLabel:
      typeof raw.viewsLabel === 'string' && raw.viewsLabel.trim()
        ? raw.viewsLabel.trim()
        : typeof raw.views === 'number'
          ? `${raw.views.toLocaleString('he-IL')} צפיות`
          : '54 אלף צפיות',
    titleHe:
      typeof raw.titleHe === 'string' && raw.titleHe.trim()
        ? raw.titleHe.trim()
        : typeof raw.title === 'string' && raw.title.trim()
          ? raw.title.trim()
          : 'רילס מומלץ מהקהילה',
    captionHe:
      typeof raw.captionHe === 'string' && raw.captionHe.trim()
        ? raw.captionHe.trim()
        : typeof raw.description === 'string' && raw.description.trim()
          ? raw.description.trim()
          : `${categoryHe} · צפו במסך מלא או נגנו ברקע`,
    likesBase: typeof raw.likesBase === 'number' ? raw.likesBase : typeof raw.likes === 'number' ? raw.likes : 1240 + idx * 180,
    mediaUrl,
    posterImage: posterCandidate || pickFallbackReelThumb(categoryHe, idx),
  };
}

/**
 * Dedicated Reels, Podcasts, Megamix & Trending YouTube Hub.
 * - Pre-fetches trending reels by category from GET /api/media/reels?category=... with instant cache.
 * - Harmonically coordinates with the single-slot bottom ContextMediaDock so zero duplicate audio ever plays.
 */
export function ReelsAndVideoHub({
  onShareVideoToFeed,
  onNotify,
  onOpenProfilePeek,
  onReelCommentXp,
  currentUserName,
  currentUserAvatar,
}: ReelsAndVideoHubProps) {
  const [sectionMode, setSectionMode] = useState<'reels' | 'youtube' | 'music'>('reels');
  const [viewerReelIndex, setViewerReelIndex] = useState<number | null>(null);
  const [onlyStandup, setOnlyStandup] = useState(false);
  const [reelTopicFilter, setReelTopicFilter] = useState<string>('all');
  const [musicCategoryFilter, setMusicCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [customVideos, setCustomVideos] = useState<TrendingVideoItem[]>(loadCustomVideos);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>(() => loadStringList(SAVED_REELS_STORAGE_KEY));
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => loadStringList(PINNED_VIDEOS_STORAGE_KEY));
  const [activePlayingId, setActivePlayingId] = useState<string | null>(null);
  const [stageVideoId, setStageVideoId] = useState<string>(INITIAL_TRENDING_VIDEOS[0].id);
  const [stagePlayingInline, setStagePlayingInline] = useState<boolean>(true);

  const [reelsCacheByCategory, setReelsCacheByCategory] = useState<Record<string, ReelCardItem[]>>({});
  const [loadingReels, setLoadingReels] = useState(false);
  const [brokenThumbIds, setBrokenThumbIds] = useState<Record<string, boolean>>({});
  const [refreshNonce, setRefreshNonce] = useState(0);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Inline "Add YouTube Video" form state
  const [ytUrl, setYtUrl] = useState('');
  const [ytTitle, setYtTitle] = useState('');
  const [ytChannel, setYtChannel] = useState('');
  const [ytError, setYtError] = useState('');

  const reelCategories = useMemo(
    () => ['all', 'הומור וסטנדאפ', 'טיולים וטבע', 'מוזיקה ומגה-מיקס', 'טכנולוגיה וגיקים', 'במה ויצירה', 'saved'],
    [],
  );

  const fetchReelsForCategory = useCallback(async (categoryKey: string, force = false) => {
    const apiCat = categoryKey === 'all' || categoryKey === 'saved' ? 'הכל' : categoryKey;
    if (!force && reelsCacheByCategory[apiCat]) return;

    setLoadingReels(true);
    try {
      const res = await fetch(`/api/media/reels?category=${encodeURIComponent(apiCat)}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        reels?: unknown[];
        items?: unknown[];
        data?: unknown[];
      };
      const rawList = Array.isArray(data.reels)
        ? data.reels
        : Array.isArray(data.items)
          ? data.items
          : Array.isArray(data.data)
            ? data.data
            : Array.isArray(data)
              ? (data as unknown[])
              : [];

      const normalized = rawList
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
        .map((item, idx) => normalizeRemoteReelItem(item, idx, apiCat))
        .filter((item): item is ReelCardItem => Boolean(item));

      if (normalized.length > 0) {
        setReelsCacheByCategory((prev) => ({ ...prev, [apiCat]: normalized }));
      }
    } catch {
      // Graceful silent fallback to curated local reels
    } finally {
      setLoadingReels(false);
    }
  }, [reelsCacheByCategory]);

  // Fetch active category on tab switch or refresh
  useEffect(() => {
    if (sectionMode !== 'reels') return;
    void fetchReelsForCategory(reelTopicFilter, refreshNonce > 0);
  }, [sectionMode, reelTopicFilter, refreshNonce, fetchReelsForCategory]);

  // Pre-fetch remaining categories gently in the background for instant zero-lag switching
  useEffect(() => {
    if (sectionMode !== 'reels') return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      REELS_API_CATEGORIES.forEach((cat) => {
        if (cancelled || reelsCacheByCategory[cat]) return;
        void fetch(`/api/media/reels?category=${encodeURIComponent(cat)}`, {
          headers: { Accept: 'application/json' },
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data: { reels?: unknown[]; items?: unknown[]; data?: unknown[] } | null) => {
            if (cancelled || !data) return;
            const rawList = Array.isArray(data.reels)
              ? data.reels
              : Array.isArray(data.items)
                ? data.items
                : Array.isArray(data.data)
                  ? data.data
                  : [];
            const normalized = rawList
              .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
              .map((item, idx) => normalizeRemoteReelItem(item, idx, cat))
              .filter((item): item is ReelCardItem => Boolean(item));
            if (normalized.length > 0) {
              setReelsCacheByCategory((prev) => (prev[cat] ? prev : { ...prev, [cat]: normalized }));
            }
          })
          .catch(() => {
            // silent fallback
          });
      });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionMode]);

  const activeCategoryReels = useMemo(() => {
    const apiCat = reelTopicFilter === 'all' || reelTopicFilter === 'saved' ? 'הכל' : reelTopicFilter;
    const cached = reelsCacheByCategory[apiCat];
    if (cached && cached.length > 0) {
      // Merge unique live API items first, keeping curated items as rich backup if fewer than 4
      if (cached.length >= 4) return cached;
      const ids = new Set(cached.map((r) => r.id));
      const fallbackMatches = INITIAL_REELS.filter(
        (r) => !ids.has(r.id) && (apiCat === 'הכל' || r.categoryHe === apiCat),
      );
      return [...(cached ?? []), ...fallbackMatches];
    }
    return [...INITIAL_REELS];
  }, [reelTopicFilter, reelsCacheByCategory]);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredReels = useMemo(() => {
    const sourcePool =
      reelTopicFilter === 'saved'
        ? Array.from(
            new Map(
              [...Object.values(reelsCacheByCategory ?? {}).flat(), ...INITIAL_REELS].map((r) => [r.id, r]),
            ).values(),
          )
        : activeCategoryReels;

    return sourcePool.filter((r) => {
      if (reelTopicFilter === 'saved' && !savedIds.includes(r.id)) return false;
      if (reelTopicFilter !== 'all' && reelTopicFilter !== 'saved' && r.categoryHe !== reelTopicFilter) {
        return false;
      }
      if (!normalizedSearch) return true;
      return (
        r.titleHe.toLowerCase().includes(normalizedSearch) ||
        r.captionHe.toLowerCase().includes(normalizedSearch) ||
        r.creatorName.toLowerCase().includes(normalizedSearch) ||
        r.categoryHe.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [reelTopicFilter, savedIds, normalizedSearch, activeCategoryReels, reelsCacheByCategory]);

  const allVideos = useMemo(() => {
    const combined = [...(customVideos ?? []), ...INITIAL_TRENDING_VIDEOS];
    return combined.filter((v) => {
      if (onlyStandup && !v.isStandup && !v.categoryHe.includes('סטנדאפ')) return false;
      if (!normalizedSearch) return true;
      return (
        v.titleHe.toLowerCase().includes(normalizedSearch) ||
        v.channelName.toLowerCase().includes(normalizedSearch) ||
        v.categoryHe.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [customVideos, onlyStandup, normalizedSearch]);

  const activeStageVideo = useMemo(
    () => allVideos.find((v) => v.id === stageVideoId) || allVideos[0] || INITIAL_TRENDING_VIDEOS[0],
    [allVideos, stageVideoId],
  );

  const activeStageEmbedUrl = useMemo(() => {
    const parsed = parseZeroApiMediaUrl(activeStageVideo.url);
    if (!parsed) return null;
    const sep = parsed.embedUrl.includes('?') ? '&' : '?';
    return `${parsed.embedUrl}${sep}autoplay=1&mute=1`;
  }, [activeStageVideo]);

  const filteredStations = useMemo(() => {
    return CURATED_PLAYER_STATIONS.filter((st) => {
      if (musicCategoryFilter !== 'all' && st.category !== musicCategoryFilter) return false;
      if (!normalizedSearch) return true;
      return (
        st.titleHe.toLowerCase().includes(normalizedSearch) ||
        st.subtitleHe.toLowerCase().includes(normalizedSearch) ||
        st.vibeHe.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [musicCategoryFilter, normalizedSearch]);

  // Keyboard shortcuts when viewer modal is closed
  useEffect(() => {
    if (viewerReelIndex !== null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        !!target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.key === 'Escape') {
        if (mobileFilterOpen) {
          setMobileFilterOpen(false);
          return;
        }
        if (isTyping && target) {
          target.blur();
          return;
        }
        if (searchQuery) setSearchQuery('');
        return;
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === '1') {
        setSectionMode('reels');
      } else if (e.key === '2') {
        setSectionMode('youtube');
      } else if (e.key === '3') {
        setSectionMode('music');
      } else if (e.key === '[' || e.key === ']') {
        if (sectionMode === 'reels') {
          e.preventDefault();
          const idx = reelCategories.indexOf(reelTopicFilter);
          const next =
            e.key === ']'
              ? (idx + 1) % reelCategories.length
              : (idx - 1 + reelCategories.length) % reelCategories.length;
          setReelTopicFilter(reelCategories[next]);
        } else if (sectionMode === 'music') {
          e.preventDefault();
          const cats = ['all', ...PLAYER_STATION_CATEGORIES.filter((c) => c.id !== 'favorites').map((c) => c.id)];
          const idx = cats.indexOf(musicCategoryFilter);
          const next = e.key === ']' ? (idx + 1) % cats.length : (idx - 1 + cats.length) % cats.length;
          setMusicCategoryFilter(cats[next]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewerReelIndex, mobileFilterOpen, searchQuery, sectionMode, reelCategories, reelTopicFilter, musicCategoryFilter]);

  const activeFilterCount =
    (searchQuery.trim() ? 1 : 0) +
    (sectionMode === 'reels' && reelTopicFilter !== 'all' ? 1 : 0) +
    (sectionMode === 'youtube' && onlyStandup ? 1 : 0) +
    (sectionMode === 'music' && musicCategoryFilter !== 'all' ? 1 : 0);

  const toggleLike = (id: string) => {
    setLikedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(SAVED_REELS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      onNotify(prev.includes(id) ? 'הוסר מהשמורים' : 'נשמר לרשימת הצפייה שלך');
      return next;
    });
  };

  const togglePin = (id: string) => {
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(PINNED_VIDEOS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      onNotify(prev.includes(id) ? 'הסרטון הוסר מהפרופיל' : 'הסרטון הוצמד לפרופיל שלך');
      return next;
    });
  };

  const handlePlayInSingleDock = (id: string, url: string, titleHe: string, contextLabel: string) => {
    const parsed = parseZeroApiMediaUrl(url, titleHe, contextLabel);
    if (!parsed) {
      onNotify('לא ניתן לפענח את קישור המדיה');
      return;
    }
    setActivePlayingId(id);
    requestDockPlayback(parsed, contextLabel);
    onNotify(`מנגן ברקע: ${titleHe}`);
  };

  const handleAddYouTubeVideo = () => {
    const parsed = parseZeroApiMediaUrl(ytUrl, ytTitle.trim() || undefined);
    if (!parsed || parsed.provider !== 'youtube') {
      setYtError('יש להדביק קישור YouTube תקין (youtube.com או youtu.be)');
      return;
    }
    setYtError('');
    const newItem: TrendingVideoItem = {
      id: `custom-yt-${Date.now()}`,
      categoryHe: 'נוסף על ידך',
      titleHe: ytTitle.trim() || parsed.titleHe || 'סרטון YouTube חדש',
      channelName: ytChannel.trim() || 'YouTube',
      sharedBy: 'את/ה',
      url: parsed.sourceUrl,
      thumbnailUrl: parsed.thumbnailUrl || techImg,
      likesBase: 1,
    };
    setCustomVideos((prev) => {
      const next = [newItem, ...prev].slice(0, 20);
      try {
        window.localStorage.setItem(CUSTOM_VIDEOS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    setYtUrl('');
    setYtTitle('');
    setYtChannel('');
    handlePlayInSingleDock(newItem.id, newItem.url, newItem.titleHe, 'וידאו מותאם אישית · YouTube');
  };

  return (
    <div dir="rtl" className="max-w-[1680px] mx-auto space-y-3.5 pb-28 md:pb-24">
      {/* ── COMPACT 1-LINE HEADER STRIP (Replaces oversized green banner) ── */}
      <header className="rounded-2xl bg-white/90 dark:bg-[#0d1e19]/92 border border-[#e2e5dc] dark:border-[#1c352c] px-3.5 py-2.5 shadow-xs flex items-center justify-between gap-2.5 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#0f5e43]/12 dark:bg-emerald-500/15 border border-[#0f5e43]/20 flex items-center justify-center shrink-0">
            {sectionMode === 'reels' ? (
              <Film className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
            ) : sectionMode === 'music' ? (
              <Music2 className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
            ) : (
              <Youtube className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
            )}
          </div>
          <h1 className="font-display text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
            רילס, סטנדאפ ומוזיקה
          </h1>
          {loadingReels && (
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" aria-hidden="true" />
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (filteredReels.length > 0) setViewerReelIndex(0);
            }}
            className="h-8 px-3 rounded-xl bg-[#0f5e43] hover:bg-[#0a4632] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shadow-xs transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>מסך מלא</span>
          </button>
          {sectionMode === 'youtube' && (
            <button
              type="button"
              onClick={() => setOnlyStandup((v) => !v)}
              className={`h-8 px-3 rounded-xl text-xs font-bold transition-colors whitespace-nowrap border ${
                onlyStandup
                  ? 'bg-amber-500 text-slate-950 border-amber-500'
                  : 'bg-[#f4f6f1] dark:bg-[#122820] text-slate-700 dark:text-slate-200 border-[#e2e5dc] dark:border-[#1c352c]'
              }`}
            >
              {onlyStandup ? 'סטנדאפ ✓' : 'סטנדאפ'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setRefreshNonce((n) => n + 1);
              onNotify('מרענן רילס ותכנים חמים...');
            }}
            className="h-8 px-3 rounded-xl bg-[#f4f6f1] dark:bg-[#122820] hover:bg-[#e8ede5] dark:hover:bg-[#19352b] text-slate-700 dark:text-slate-200 border border-[#e2e5dc] dark:border-[#1c352c] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingReels ? 'animate-spin' : ''}`} />
            <span>רענן</span>
          </button>
        </div>
      </header>

      {/* ── SEGMENTED SWITCHER + SEARCH + MOBILE FILTER DRAWER TRIGGER ── */}
      <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-2.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="tablist" aria-label="סוגי מדיה ווידאו" className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              role="tab"
              aria-selected={sectionMode === 'youtube'}
              onClick={() => setSectionMode('youtube')}
              className={`h-9 px-3.5 sm:px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                sectionMode === 'youtube'
                  ? 'theme-accent-btn shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-[#f2f4ef] dark:hover:bg-[#132922]'
              }`}
            >
              <Youtube className="w-4 h-4" />
              <span>וידאו וסטנדאפ ({allVideos.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={sectionMode === 'music'}
              onClick={() => setSectionMode('music')}
              className={`h-9 px-3.5 sm:px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                sectionMode === 'music'
                  ? 'theme-accent-btn shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-[#f2f4ef] dark:hover:bg-[#132922]'
              }`}
            >
              <Headphones className="w-4 h-4" />
              <span>מוזיקה ופודקאסטים ({filteredStations.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={sectionMode === 'reels'}
              onClick={() => setSectionMode('reels')}
              className={`h-9 px-3.5 sm:px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                sectionMode === 'reels'
                  ? 'theme-accent-btn shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-[#f2f4ef] dark:hover:bg-[#132922]'
              }`}
            >
              <Clapperboard className="w-4 h-4" />
              <span>רילס בעברית ({filteredReels.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
            <div className="relative hidden sm:block w-56 lg:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="חפש סרטון, רילס או תחנה... (/)"
                className="w-full h-9 pr-8 pl-7 rounded-xl bg-[#f4f6f1] dark:bg-[#091814] border border-transparent focus:border-[#0f5e43] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="נקה חיפוש"
                  className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="sm:hidden h-9 px-3 rounded-xl bg-[#f4f6f1] dark:bg-[#122820] text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
              <span>סינון ונושאים</span>
              {activeFilterCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#0f5e43] text-white text-[10px] font-bold inline-flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Reels Topic Tabs Strip (Clean — zero keyboard-shortcut clutter) */}
        {sectionMode === 'reels' && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-[#ecefe8] dark:border-[#193028]">
            {reelCategories.map((cat) => {
              const active = reelTopicFilter === cat;
              const label =
                cat === 'all'
                  ? 'הכל'
                  : cat === 'saved'
                    ? `שמורים (${savedIds.length})`
                    : cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setReelTopicFilter(cat)}
                  className={`h-8 px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'theme-accent-btn'
                      : 'bg-[#f4f6f1] dark:bg-[#122820] text-slate-700 dark:text-slate-200 hover:bg-[#e8ede5]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ── MODE A: 4-COLUMN VERTICAL REELS GRID (Launches Full Vertical TikTok Viewer) ── */}
      {sectionMode === 'reels' ? (
        filteredReels.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-10 text-center space-y-2.5">
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {reelTopicFilter === 'saved' ? 'עדיין לא שמרת רילס לרשימה' : 'לא נמצאו רילס התואמים לסינון'}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {reelTopicFilter === 'saved'
                ? 'לחץ על כפתור השמירה ברילס כדי למצוא אותם כאן במהירות.'
                : 'נסה לבחור קטגוריה אחרת או לאפס את החיפוש.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setReelTopicFilter('all');
                setSearchQuery('');
              }}
              className="mt-1 h-9 px-4 rounded-xl theme-accent-btn text-xs font-bold"
            >
              הצג את כל הרילס
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pb-8">
          {filteredReels.map((reel, idx) => {
            const liked = likedIds.includes(reel.id);
            const saved = savedIds.includes(reel.id);
            const isPlaying = activePlayingId === reel.id;
            const creatorProfile = SYSTEM_SIMULATED_PROFILES_50.find(
              (p) => p.uid === reel.creatorUid,
            );
            const resolvedThumb =
              brokenThumbIds[reel.id] || !reel.posterImage
                ? pickFallbackReelThumb(reel.categoryHe, idx)
                : reel.posterImage;
            return (
              <article
                key={reel.id}
                className="group relative rounded-2xl overflow-hidden bg-[#071310] border border-[#1c352c] shadow-md flex flex-col aspect-[9/15]"
              >
                <img
                  src={resolvedThumb}
                  alt={`${reel.titleHe} — ${reel.categoryHe} | chatfxp video reel`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenThumbIds((prev) => (prev[reel.id] ? prev : { ...prev, [reel.id]: true }))
                  }
                  className="absolute inset-0 w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/45" />

                {/* Top Metadata Strip */}
                <div className="relative z-10 p-3 flex items-center justify-between gap-2 text-[11px] font-bold">
                  <span className="text-white/95 drop-shadow">
                    {reel.categoryHe}
                  </span>
                  <span
                    className={`font-mono tabular-nums ${
                      reel.isLive ? 'text-rose-400 font-extrabold' : 'text-white/90'
                    }`}
                  >
                    {reel.durationOrLive}
                  </span>
                </div>

                {/* Center Circular Play Button — Opens Fullscreen Vertical TikTok Viewer */}
                <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setViewerReelIndex(idx)}
                    aria-label={`פתח רילס במסך מלא: ${reel.titleHe}`}
                    className={`w-14 h-14 rounded-full flex items-center justify-center shadow-xl transition-transform hover:scale-105 ${
                      isPlaying
                        ? 'theme-gold-btn'
                        : 'bg-white/92 text-[#0f5e43] hover:bg-white'
                    }`}
                  >
                    <Play className="w-6 h-6 fill-current mr-0.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handlePlayInSingleDock(reel.id, reel.mediaUrl, reel.titleHe, reel.categoryHe)
                    }
                    className="h-7 px-2.5 rounded-lg bg-black/60 hover:bg-black/80 text-white/90 text-[10px] font-semibold inline-flex items-center gap-1 transition-colors"
                  >
                    <Headphones className="w-3 h-3 text-[#e2b35b]" />
                    <span>{isPlaying ? 'מתנגן ברקע' : 'נגן ברקע'}</span>
                  </button>
                </div>

                {/* Bottom Creator, Caption & Engagement */}
                <div className="relative z-10 p-3.5 space-y-2.5 text-white">
                  <button
                    type="button"
                    onClick={() => {
                      if (creatorProfile && onOpenProfilePeek) {
                        onOpenProfilePeek(creatorProfile);
                      }
                    }}
                    className="flex items-center gap-2 text-right group/creator max-w-full"
                  >
                    <UserAvatar
                      src={creatorProfile?.avatarUrl || ''}
                      name={reel.creatorName}
                      size="xs"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate group-hover/creator:text-[#e2b35b] transition-colors">
                        {reel.creatorName}
                      </div>
                      <div className="text-[10px] text-emerald-100/80">{reel.viewsLabel}</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewerReelIndex(idx)}
                    className="text-right space-y-1 block w-full"
                  >
                    <h2 className="text-sm font-extrabold leading-snug line-clamp-2 hover:text-[#e2b35b] transition-colors">
                      {reel.titleHe}
                    </h2>
                    <p className="text-[11px] text-white/75 leading-relaxed line-clamp-2">
                      {reel.captionHe}
                    </p>
                  </button>

                  <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => toggleLike(reel.id)}
                      className={`inline-flex items-center gap-1 font-mono tabular-nums transition-colors ${
                        liked ? 'text-rose-400 font-bold' : 'text-white/85 hover:text-white'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                      <span>{(reel.likesBase + (liked ? 1 : 0)).toLocaleString('he-IL')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setViewerReelIndex(idx)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/85 hover:text-[#e2b35b] transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>תגובות חיות</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleSave(reel.id)}
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold transition-colors ${
                        saved ? 'text-[#e2b35b]' : 'text-white/85 hover:text-white'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                      <span>{saved ? 'נשמר' : 'שמור'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onShareVideoToFeed(reel.titleHe, reel.mediaUrl, reel.captionHe)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/85 hover:text-white"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        )
      ) : sectionMode === 'music' ? (
        /* ── MODE C: CURATED MUSIC, MEGAMIX & PODCASTS CATALOG ── */
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setMusicCategoryFilter('all')}
              className={`h-8 px-3 rounded-xl text-xs font-bold transition-colors ${
                musicCategoryFilter === 'all'
                  ? 'theme-accent-btn'
                  : 'bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-200'
              }`}
            >
              הכל ({CURATED_PLAYER_STATIONS.length})
            </button>
            {PLAYER_STATION_CATEGORIES.filter((c) => c.id !== 'favorites').map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setMusicCategoryFilter(cat.id)}
                className={`h-8 px-3 rounded-xl text-xs font-bold transition-colors ${
                  musicCategoryFilter === cat.id
                    ? 'theme-accent-btn'
                    : 'bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-200'
                }`}
              >
                {cat.labelHe}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {filteredStations.map((st) => {
              const isPlaying = activePlayingId === st.id;
              return (
                <article
                  key={st.id}
                  className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 shadow-xs flex flex-col justify-between gap-3 hover:border-[#0f5e43] transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#c79236] inline-flex items-center gap-1">
                        <Radio className="w-3.5 h-3.5" />
                        <span>{st.vibeHe}</span>
                      </span>
                      {isPlaying && (
                        <span className="audio-eq-bars text-[#0f5e43] dark:text-emerald-400" aria-hidden="true">
                          <span />
                          <span />
                          <span />
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-sm font-extrabold text-slate-950 dark:text-white leading-snug">
                      {st.titleHe}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {st.subtitleHe}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        handlePlayInSingleDock(st.id, st.url, st.titleHe, st.vibeHe)
                      }
                      className={`flex-1 h-9 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        isPlaying ? 'theme-gold-btn' : 'theme-accent-btn'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isPlaying ? 'מתנגן ברקע' : 'נגן עכשיו'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onShareVideoToFeed(st.titleHe, st.url, st.subtitleHe)}
                      title="שתף בפיד"
                      className="h-9 px-3 rounded-xl bg-[#f4f6f1] dark:bg-[#122820] text-slate-700 dark:text-slate-200 hover:text-[#0f5e43] text-xs font-bold inline-flex items-center justify-center"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        /* ── MODE B: AUTO-PLAY 16:9 STAGE + PLAYLIST QUEUE + TRENDING YOUTUBE GRID ── */
        <div className="space-y-5">
          {/* Featured Widescreen Auto-Play Video Stage + Switchable Playlist */}
          <section className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] overflow-hidden shadow-sm grid grid-cols-1 xl:grid-cols-12">
            <div className="xl:col-span-8 bg-[#06110e] flex flex-col">
              <div className="relative aspect-video w-full">
                {stagePlayingInline && activeStageEmbedUrl ? (
                  <iframe
                    key={activeStageVideo.id}
                    src={activeStageEmbedUrl}
                    title={activeStageVideo.titleHe}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      claimMediaFocus('reels-inline-stage', 'youtube');
                      setStagePlayingInline(true);
                    }}
                    className="group relative w-full h-full flex items-center justify-center"
                  >
                    <img
                      src={activeStageVideo.thumbnailUrl}
                      alt={`${activeStageVideo.titleHe} — ${activeStageVideo.channelName} | chatfxp featured video`}
                      className="absolute inset-0 w-full h-full object-cover opacity-80"
                    />
                    <span className="relative z-10 w-16 h-16 rounded-full theme-gold-btn flex items-center justify-center shadow-2xl group-hover:scale-105 transition-transform">
                      <Play className="w-7 h-7 fill-current mr-0.5" />
                    </span>
                  </button>
                )}
              </div>

              <div className="px-4 py-3 bg-[#091814] text-white flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#e2b35b]">
                    {activeStageVideo.categoryHe} · {activeStageVideo.channelName}
                  </div>
                  <div className="font-display text-sm sm:text-base font-extrabold truncate">
                    {activeStageVideo.titleHe}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStagePlayingInline(false);
                    handlePlayInSingleDock(
                      activeStageVideo.id,
                      activeStageVideo.url,
                      activeStageVideo.titleHe,
                      activeStageVideo.categoryHe,
                    );
                  }}
                  className="h-8 px-3 rounded-xl theme-gold-btn text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>העבר לנגן הרקע</span>
                </button>
              </div>
            </div>

            <div className="xl:col-span-4 border-t xl:border-t-0 xl:border-r border-[#e2e5dc] dark:border-[#1c352c] p-3.5 flex flex-col gap-2 max-h-[420px] overflow-y-auto">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white px-1">
                רשימת ההפעלה · לחץ להחלפה מיידית
              </div>
              {allVideos.map((vid) => {
                const isSelected = vid.id === activeStageVideo.id;
                return (
                  <button
                    key={`queue-${vid.id}`}
                    type="button"
                    onClick={() => {
                      claimMediaFocus('reels-inline-stage', 'youtube');
                      setStageVideoId(vid.id);
                      setStagePlayingInline(true);
                    }}
                    className={`w-full p-2 rounded-xl flex items-center gap-2.5 text-right transition-colors ${
                      isSelected
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border border-[#0f5e43]/40'
                        : 'hover:bg-[#f4f6f1] dark:hover:bg-[#122820] border border-transparent'
                    }`}
                  >
                    <img
                      src={vid.thumbnailUrl}
                      alt={`${vid.titleHe} — ${vid.channelName} | chatfxp playlist thumbnail`}
                      loading="lazy"
                      className="w-20 h-12 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                        {vid.titleHe}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {vid.channelName} · {vid.categoryHe}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Inline "הוסף סרטון מ-YouTube" Card */}
          <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 space-y-3">
            <div className="text-sm font-bold text-slate-950 dark:text-white">
              הוסף סרטון מ-YouTube לנגן המשותף
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <input
                type="url"
                dir="ltr"
                value={ytUrl}
                onChange={(e) => {
                  setYtUrl(e.target.value);
                  if (ytError) setYtError('');
                }}
                placeholder="https://www.youtube.com/watch?v=... או https://youtu.be/..."
                className="h-10 px-3 rounded-xl bg-[#f5f6f2] dark:bg-[#091814] border border-[#e2e5dc] dark:border-[#1c352c] text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43]"
              />
              <input
                type="text"
                value={ytTitle}
                onChange={(e) => setYtTitle(e.target.value)}
                placeholder="כותרת הסרטון (אופציונלי)"
                className="h-10 px-3 rounded-xl bg-[#f5f6f2] dark:bg-[#091814] border border-[#e2e5dc] dark:border-[#1c352c] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43]"
              />
              <input
                type="text"
                value={ytChannel}
                onChange={(e) => setYtChannel(e.target.value)}
                placeholder="שם הערוץ (אופציונלי)"
                className="h-10 px-3 rounded-xl bg-[#f5f6f2] dark:bg-[#091814] border border-[#e2e5dc] dark:border-[#1c352c] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43]"
              />
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap">
              {ytError ? (
                <span className="text-xs text-rose-600 dark:text-rose-400">{ytError}</span>
              ) : (
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  הסרטון יתווסף לרשימה ויתחיל לנגן מיד בנגן הרקע היחיד
                </span>
              )}

              <button
                type="button"
                onClick={handleAddYouTubeVideo}
                className="h-9 px-4 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>הוסף וצפה עכשיו</span>
              </button>
            </div>
          </div>

          {/* Responsive 3-Column Widescreen Video Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
            {allVideos.map((vid) => {
              const liked = likedIds.includes(vid.id);
              const saved = savedIds.includes(vid.id);
              const pinned = pinnedIds.includes(vid.id);
              const isPlaying = activePlayingId === vid.id;
              return (
                <article
                  key={vid.id}
                  className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] overflow-hidden shadow-xs flex flex-col"
                >
                  <div className="px-4 pt-3.5 pb-2.5 flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <h2 className="font-display text-sm sm:text-base font-bold text-slate-950 dark:text-white leading-snug">
                        {vid.titleHe}
                      </h2>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <span>{vid.channelName}</span>
                        <span aria-hidden="true">·</span>
                        <span>שותף ע״י {vid.sharedBy}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#0f5e43] dark:text-emerald-400">
                          {vid.categoryHe}
                        </span>
                      </div>
                    </div>

                    <a
                      href={vid.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="צפה ב-YouTube"
                      className="text-[11px] font-semibold text-slate-500 hover:text-[#0f5e43] dark:hover:text-emerald-400 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <span>YouTube</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  {/* 16:9 Thumbnail with Central Play Trigger */}
                  <button
                    type="button"
                    onClick={() =>
                      handlePlayInSingleDock(vid.id, vid.url, vid.titleHe, vid.categoryHe)
                    }
                    className="group relative aspect-video w-full bg-[#071310] overflow-hidden flex items-center justify-center"
                  >
                    <img
                      src={vid.thumbnailUrl}
                      alt={`${vid.titleHe} — ${vid.channelName} (${vid.categoryHe}) | chatfxp video thumbnail`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    <div className="relative z-10 flex flex-col items-center gap-2">
                      <span
                        className={`w-14 h-14 rounded-full flex items-center justify-center shadow-xl transition-transform group-hover:scale-105 ${
                          isPlaying ? 'theme-gold-btn' : 'bg-[#0f5e43] text-white'
                        }`}
                      >
                        <Play className="w-6 h-6 fill-current mr-0.5" />
                      </span>
                      <span className="px-3 py-1 rounded-full bg-black/70 text-white text-[11px] font-semibold">
                        {isPlaying ? 'מתנגן עכשיו ברקע ♪' : 'לחץ לניגון (ממשיך גם ברקע)'}
                      </span>
                    </div>
                  </button>

                  {/* Bottom Actions Row (Like, Save, Pin to Profile, Share to Feed) */}
                  <div className="px-4 py-2.5 border-t border-[#ecefe8] dark:border-[#193028] flex items-center justify-between gap-2 flex-wrap text-xs">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => toggleLike(vid.id)}
                        className={`h-8 px-2.5 rounded-xl inline-flex items-center gap-1 font-semibold transition-colors ${
                          liked
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-[#0f5e43] dark:text-emerald-400'
                            : 'bg-[#f4f6f1] dark:bg-[#122820] text-slate-700 dark:text-slate-200 hover:bg-[#e8ede5]'
                        }`}
                      >
                        <ThumbsUp className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                        <span className="font-mono tabular-nums">{vid.likesBase + (liked ? 1 : 0)}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleSave(vid.id)}
                        className={`h-8 px-2.5 rounded-xl inline-flex items-center gap-1 font-semibold transition-colors ${
                          saved
                            ? 'bg-amber-50 dark:bg-amber-950/40 text-[#b07d24] dark:text-[#e2b35b]'
                            : 'bg-[#f4f6f1] dark:bg-[#122820] text-slate-700 dark:text-slate-200 hover:bg-[#e8ede5]'
                        }`}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                        <span>{saved ? 'נשמר' : 'שמור'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => togglePin(vid.id)}
                        className={`h-8 px-2.5 rounded-xl inline-flex items-center gap-1 font-semibold transition-colors ${
                          pinned
                            ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
                            : 'bg-[#f4f6f1] dark:bg-[#122820] text-slate-700 dark:text-slate-200 hover:bg-[#e8ede5]'
                        }`}
                      >
                        <Pin className={`w-3.5 h-3.5 ${pinned ? 'fill-current' : ''}`} />
                        <span>{pinned ? 'מוצמד לפרופיל ✓' : 'הצמד לפרופיל'}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onShareVideoToFeed(
                          vid.titleHe,
                          vid.url,
                          `סרטון מעניין מ-${vid.channelName}`,
                        )
                      }
                      className="h-8 px-3 rounded-xl text-[#0f5e43] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>שתף בפיד</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Slide-out Mobile Filter & Topic Drawer */}
      {mobileFilterOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="סינון רילס ווידאו"
          className="fixed inset-0 z-50 sm:hidden bg-black/50 flex justify-end"
          onClick={() => setMobileFilterOpen(false)}
        >
          <aside
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            className="w-[86vw] max-w-[340px] h-full bg-white dark:bg-[#0b1b16] border-r border-[#e2e5dc] dark:border-[#1c352c] flex flex-col justify-between shadow-2xl"
          >
            <div className="p-4 space-y-5 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-[#e2e5dc] dark:border-[#1c352c] pb-3">
                <h2 className="text-base font-extrabold text-slate-950 dark:text-white">סינון ונושאים</h2>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  aria-label="סגור סינון"
                  className="p-1.5 rounded-lg bg-[#f4f6f1] dark:bg-[#122820] text-slate-700 dark:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">חיפוש מהיר</label>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="כותרת, יוצר או קטגוריה..."
                  className="w-full h-10 px-3 rounded-xl bg-[#f4f6f1] dark:bg-[#122820] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/40"
                />
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-600 dark:text-slate-300">סוג תוכן</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'reels', label: 'רילס' },
                      { id: 'youtube', label: 'וידאו' },
                      { id: 'music', label: 'מוזיקה' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSectionMode(m.id)}
                      className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                        sectionMode === m.id
                          ? 'bg-[#0f5e43] text-white border-[#0f5e43]'
                          : 'border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {sectionMode === 'reels' && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-600 dark:text-slate-300">קטגוריית רילס</div>
                  <div className="flex flex-col gap-1.5">
                    {reelCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setReelTopicFilter(cat)}
                        className={`min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center justify-between border ${
                          reelTopicFilter === cat
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-[#0f5e43] dark:text-emerald-300 border-[#0f5e43]/40'
                            : 'border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <span>
                          {cat === 'all' ? 'כל הרילס' : cat === 'saved' ? 'שמורים שלי' : cat}
                        </span>
                        {reelTopicFilter === cat && <Check className="w-4 h-4" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {sectionMode === 'youtube' && (
                <label className="flex items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 p-3 rounded-xl bg-[#f4f6f1] dark:bg-[#122820]">
                  <input
                    type="checkbox"
                    checked={onlyStandup}
                    onChange={(e) => setOnlyStandup(e.target.checked)}
                    className="w-4 h-4 accent-[#0f5e43]"
                  />
                  <span>רק סטנדאפ ישראלי</span>
                </label>
              )}

              {sectionMode === 'music' && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-600 dark:text-slate-300">סגנון מוזיקלי</div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setMusicCategoryFilter('all')}
                      className={`h-8 px-3 rounded-xl text-xs font-bold ${
                        musicCategoryFilter === 'all'
                          ? 'bg-[#0f5e43] text-white'
                          : 'bg-[#f4f6f1] dark:bg-[#122820] text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      הכל
                    </button>
                    {PLAYER_STATION_CATEGORIES.filter((c) => c.id !== 'favorites').map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setMusicCategoryFilter(cat.id)}
                        className={`h-8 px-3 rounded-xl text-xs font-bold ${
                          musicCategoryFilter === cat.id
                            ? 'bg-[#0f5e43] text-white'
                            : 'bg-[#f4f6f1] dark:bg-[#122820] text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {cat.labelHe}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-[#e2e5dc] dark:border-[#1c352c] flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setReelTopicFilter('all');
                  setOnlyStandup(false);
                  setMusicCategoryFilter('all');
                }}
                className="min-h-[42px] px-4 rounded-xl bg-[#f4f6f1] dark:bg-[#122820] text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                אפס
              </button>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 min-h-[42px] rounded-xl bg-[#0f5e43] text-white text-xs font-bold"
              >
                הצג תוצאות (
                {sectionMode === 'reels'
                  ? filteredReels.length
                  : sectionMode === 'music'
                    ? filteredStations.length
                    : allVideos.length}
                )
              </button>
            </div>
          </aside>
        </div>
      )}

      {viewerReelIndex !== null && (
        <VerticalReelsViewerModal
          reels={filteredReels.length > 0 ? filteredReels : INITIAL_REELS}
          initialIndex={viewerReelIndex}
          likedIds={likedIds}
          savedIds={savedIds}
          currentUserName={currentUserName}
          currentUserAvatar={currentUserAvatar}
          onClose={() => setViewerReelIndex(null)}
          onToggleLike={toggleLike}
          onToggleSave={toggleSave}
          onShareReel={(reel) => {
            setViewerReelIndex(null);
            onShareVideoToFeed(reel.titleHe, reel.mediaUrl, reel.captionHe);
          }}
          onPlayInBackgroundDock={(reel) => {
            handlePlayInSingleDock(reel.id, reel.mediaUrl, reel.titleHe, reel.categoryHe);
            setViewerReelIndex(null);
          }}
          onOpenProfilePeek={onOpenProfilePeek}
          onCommentXp={onReelCommentXp}
        />
      )}
    </div>
  );
}
