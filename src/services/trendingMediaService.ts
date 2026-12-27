import type { PortalPost } from '../types/portal';
import { getRoomLiveUserCount } from '../lib/portalPulseAndDrops';

export type TrendingMediaCategory = 'comedy' | 'podcast' | 'finance';

export interface TrendingMediaItem {
  id: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  publishedAt: string;
  category: TrendingMediaCategory;
  url: string;
}

export interface TrendingMediaApiResponse {
  ok: boolean;
  updatedAt: string;
  source: 'kv_cache' | 'youtube_api_v3' | 'youtube_rss' | 'static_fallback' | 'client_fallback';
  items: TrendingMediaItem[];
}

export interface FeaturedTrendingRoomSpec {
  roomId: string;
  titleHe: string;
  shortLabelHe: string;
  badgeHe: string;
  subtitleHe: string;
  forumCategoryHe: string;
  starterMessages: ReadonlyArray<{ senderName: string; text: string }>;
  defaultLiveCount: number;
  accentGradient: string;
}

export const FEATURED_TRENDING_ROOMS: readonly FeaturedTrendingRoomSpec[] = [
  {
    roomId: 'topic-itzhaki-roof',
    titleHe: 'בגג של יצחקי',
    shortLabelHe: 'בגג של יצחקי',
    badgeHe: 'חם בלייב',
    subtitleHe: 'סיפורים הזויים, ראיונות וצחוקים מהגג — בלי פוליטיקה',
    forumCategoryHe: 'בגג של יצחקי',
    starterMessages: [
      { senderName: 'דניאל', text: 'מי עולה לגג היום? תזרקו את הסיפור הכי הזוי שקרה לכם השבוע 😂' },
      { senderName: 'מאיה', text: 'הפרק האחרון גמר אותי מצחוק — קטעים לשלוח ישר לקבוצה!' },
    ],
    defaultLiveCount: 38,
    accentGradient: 'from-amber-500/20 via-orange-500/10 to-transparent',
  },
  {
    roomId: 'topic-keves-live',
    titleHe: 'הכבש לייב',
    shortLabelHe: 'הכבש לייב',
    badgeHe: 'סטנדאפ ולייב',
    subtitleHe: 'פאנצ׳ים מהבמה, אלתורים עם הקהל וקטעים ויראליים',
    forumCategoryHe: 'הכבש לייב',
    starterMessages: [
      { senderName: 'מאיה', text: 'איזה קטע מהכבש לייב הכי שווה לשלוח לחבר שצריך מצב רוח טוב?' },
      { senderName: 'נועה', text: 'האלתורים עם השורה הראשונה תמיד זהב טהור!' },
    ],
    defaultLiveCount: 34,
    accentGradient: 'from-rose-500/20 via-pink-500/10 to-transparent',
  },
  {
    roomId: 'topic-release-bear',
    titleHe: 'לשחרר את הדוב',
    shortLabelHe: 'לשחרר את הדוב',
    badgeHe: 'פורקים הכל',
    subtitleHe: 'עבודה, דייטים, שותפים ותורים — לפרוק ולצחוק חופשי',
    forumCategoryHe: 'לשחרר את הדוב',
    starterMessages: [
      { senderName: 'עומר', text: 'יאללה לשחרר את הדוב 🐻 — מה יושב לכם על הראש היום?' },
      { senderName: 'דניאל', text: 'חוק אחד בחדר: בלי פוליטיקה ובלי דרמה מיותרת.' },
    ],
    defaultLiveCount: 31,
    accentGradient: 'from-emerald-500/20 via-teal-500/10 to-transparent',
  },
  {
    roomId: 'topic-general',
    titleHe: 'דיבורים',
    shortLabelHe: 'דיבורים',
    badgeHe: 'חדר ראשי',
    subtitleHe: 'קפה, צחוקים ושיחה חיה עם ישראלים בארץ ובכל העולם',
    forumCategoryHe: 'דיבורים',
    starterMessages: [
      { senderName: 'נועה', text: 'אהלן כולם! איך עובר עליכם היום? מי פה לשיחה טובה?' },
      { senderName: 'דניאל', text: 'תזרקו איזה שיר, קליפ או נושא שמעסיק אתכם היום 😄' },
    ],
    defaultLiveCount: 29,
    accentGradient: 'from-sky-500/20 via-cyan-500/10 to-transparent',
  },
  {
    roomId: 'topic-standup-laughs',
    titleHe: 'סטנדאפ וצחוקים',
    shortLabelHe: 'סטנדאפ וצחוקים',
    badgeHe: 'ויראלי',
    subtitleHe: 'קומדי בר, סטנדאפ פקטורי, יוחאי ספונדר והופעות חיות',
    forumCategoryHe: 'סטנדאפ וצחוקים',
    starterMessages: [
      { senderName: 'דניאל', text: 'מי הסטנדאפיסט/ית הכי חזק/ה בישראל היום?' },
      { senderName: 'מאיה', text: 'מישהו היה בהופעה של יוחאי ספונדר בחו״ל? מטורף!' },
    ],
    defaultLiveCount: 27,
    accentGradient: 'from-violet-500/20 via-purple-500/10 to-transparent',
  },
  {
    roomId: 'topic-finance-money',
    titleHe: 'השקעות וכסף',
    shortLabelHe: 'השקעות וכסף',
    badgeHe: 'ללא פוליטיקה',
    subtitleHe: 'שוק ההון, S&P 500, קרן כספית, חיסכון וקריירה חכמה',
    forumCategoryHe: 'השקעות וכסף',
    starterMessages: [
      { senderName: 'עומר', text: 'איפה הכסף הפנוי שלכם עובד ב-2026 — מדדים או קרן כספית?' },
      { senderName: 'נועה', text: 'בדיקת דמי ניהול בפנסיה פעם בחצי שנה חוסכת אלפים!' },
    ],
    defaultLiveCount: 24,
    accentGradient: 'from-amber-600/20 via-emerald-500/10 to-transparent',
  },
];

export const TRENDING_MEDIA_CATEGORY_META: Record<
  TrendingMediaCategory,
  { labelHe: string; badgeClass: string; forumCategoryHe: string }
> = {
  comedy: {
    labelHe: 'סטנדאפ וקומדיה',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/25',
    forumCategoryHe: 'סטנדאפ וצחוקים',
  },
  podcast: {
    labelHe: 'פודקאסט',
    badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25',
    forumCategoryHe: 'דיבורים',
  },
  finance: {
    labelHe: 'השקעות וכסף',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25',
    forumCategoryHe: 'השקעות וכסף',
  },
};

export const CLIENT_TRENDING_MEDIA_FALLBACK: readonly TrendingMediaItem[] = [
  {
    id: '311E6lnMNKA',
    title: 'שחר חסון וליאור דובדבני — קטעי סטנדאפ ואלתורים מהבמה בקומדי בר',
    channelTitle: 'קומדי בר T.V',
    thumbnail: 'https://i.ytimg.com/vi/311E6lnMNKA/hqdefault.jpg',
    publishedAt: '2026-12-26T18:00:00Z',
    category: 'comedy',
    url: 'https://www.youtube.com/watch?v=311E6lnMNKA',
  },
  {
    id: 'H4cJjM_Wq_U',
    title: 'כשאתה מנסה להסביר להורים מה אתה עושה בהייטק — סטנדאפ ישראלי קורע',
    channelTitle: 'קומדי בר T.V',
    thumbnail: 'https://i.ytimg.com/vi/H4cJjM_Wq_U/hqdefault.jpg',
    publishedAt: '2026-12-25T20:00:00Z',
    category: 'comedy',
    url: 'https://www.youtube.com/watch?v=H4cJjM_Wq_U',
  },
  {
    id: 'CZZpzX1Cw6U',
    title: 'שחר חסון — אלתורים עם הקהל בשורה הראשונה ורגעים שאי אפשר לעצור מצחוק',
    channelTitle: 'סטנדאפ פקטורי',
    thumbnail: 'https://i.ytimg.com/vi/CZZpzX1Cw6U/hqdefault.jpg',
    publishedAt: '2026-12-24T19:30:00Z',
    category: 'comedy',
    url: 'https://www.youtube.com/watch?v=CZZpzX1Cw6U',
  },
  {
    id: '1eEQTw3f81U',
    title: 'זוגיות, וואטסאפ משפחתי ומה שקורה בטיסות של ישראלים — ספיישל סטנדאפ',
    channelTitle: 'הכבש לייב',
    thumbnail: 'https://i.ytimg.com/vi/1eEQTw3f81U/hqdefault.jpg',
    publishedAt: '2026-12-23T21:00:00Z',
    category: 'comedy',
    url: 'https://www.youtube.com/watch?v=1eEQTw3f81U',
  },
  {
    id: 'AvCASVlbHzs',
    title: 'שיחות עומק, תרבות, טכנולוגיה והסיפורים הכי מפתיעים של השבוע בפודקאסט',
    channelTitle: 'גיקונומי · פודקאסט',
    thumbnail: 'https://i.ytimg.com/vi/AvCASVlbHzs/hqdefault.jpg',
    publishedAt: '2026-12-26T10:00:00Z',
    category: 'podcast',
    url: 'https://www.youtube.com/watch?v=AvCASVlbHzs',
  },
  {
    id: 'cNAwpVva6gU',
    title: 'איך לבנות תיק השקעות חכם לטווח ארוך ולהימנע מטעויות מס שקטות',
    channelTitle: 'ידע שווה כסף · השקעות',
    thumbnail: 'https://i.ytimg.com/vi/cNAwpVva6gU/hqdefault.jpg',
    publishedAt: '2026-12-25T14:00:00Z',
    category: 'finance',
    url: 'https://www.youtube.com/watch?v=cNAwpVva6gU',
  },
];

const TRENDING_MEDIA_CACHE_KEY = 'chatfxp_trending_media_v1';
const TRENDING_MEDIA_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

interface CachedPayload {
  savedAt: number;
  data: TrendingMediaApiResponse;
}

export function readCachedTrendingMedia(): TrendingMediaItem[] {
  if (typeof window === 'undefined') return [...CLIENT_TRENDING_MEDIA_FALLBACK];
  try {
    const raw = window.localStorage.getItem(TRENDING_MEDIA_CACHE_KEY);
    if (!raw) return [...CLIENT_TRENDING_MEDIA_FALLBACK];
    const parsed = JSON.parse(raw) as CachedPayload;
    if (
      parsed &&
      Array.isArray(parsed.data?.items) &&
      parsed.data.items.length > 0 &&
      Date.now() - parsed.savedAt < TRENDING_MEDIA_CACHE_TTL_MS
    ) {
      return parsed.data.items;
    }
  } catch {
    // ignore storage errors
  }
  return [...CLIENT_TRENDING_MEDIA_FALLBACK];
}

export async function fetchTrendingMedia(forceRefresh = false): Promise<TrendingMediaApiResponse> {
  if (!forceRefresh && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(TRENDING_MEDIA_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CachedPayload;
        if (
          parsed &&
          Array.isArray(parsed.data?.items) &&
          parsed.data.items.length > 0 &&
          Date.now() - parsed.savedAt < TRENDING_MEDIA_CACHE_TTL_MS
        ) {
          return parsed.data;
        }
      }
    } catch {
      // ignore
    }
  }

  try {
    const res = await fetch('/api/trending-media', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) {
      const data = (await res.json()) as TrendingMediaApiResponse;
      if (data && data.ok && Array.isArray(data.items) && data.items.length > 0) {
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(
              TRENDING_MEDIA_CACHE_KEY,
              JSON.stringify({ savedAt: Date.now(), data } satisfies CachedPayload),
            );
          } catch {
            // ignore quota errors
          }
        }
        return data;
      }
    }
  } catch {
    // Fall back cleanly to static Hebrew list
  }

  return {
    ok: true,
    updatedAt: new Date().toISOString(),
    source: 'client_fallback',
    items: [...CLIENT_TRENDING_MEDIA_FALLBACK],
  };
}

export type ViralFeedCard =
  | { kind: 'room'; key: string; room: FeaturedTrendingRoomSpec; liveCount: number }
  | { kind: 'video'; key: string; video: TrendingMediaItem }
  | { kind: 'post'; key: string; post: PortalPost };

function seededRandom(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function weightedShuffle<T>(items: readonly T[], weightOf: (item: T) => number, rng: () => number): T[] {
  return [...items]
    .map((item) => {
      const w = Math.max(0.1, weightOf(item));
      const u = Math.max(0.0001, rng());
      // Efraimidis-Spirakis weighted random key
      const score = Math.pow(u, 1 / w);
      return { item, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);
}

/**
 * Builds a dynamic, weighted-shuffled viral Home feed interleaving:
 * - Featured live Hebrew chat rooms (בגג של יצחקי, הכבש לייב, לשחרר את הדוב, דיבורים, סטנדאפ וצחוקים, השקעות וכסף)
 * - YouTube comedy, podcast & non-political finance videos
 * - Global Israeli & community posts (real user posts weighted higher than seed posts)
 */
export function buildWeightedViralFeed(params: {
  rooms?: readonly FeaturedTrendingRoomSpec[];
  videos: readonly TrendingMediaItem[];
  posts: readonly PortalPost[];
  shuffleSeed: number;
  maxItems?: number;
}): ViralFeedCard[] {
  const {
    rooms = FEATURED_TRENDING_ROOMS,
    videos,
    posts,
    shuffleSeed,
    maxItems = 18,
  } = params;
  const rng = seededRandom(shuffleSeed);

  const shuffledRooms = weightedShuffle(
    rooms,
    (r) => (r.roomId === 'topic-itzhaki-roof' || r.roomId === 'topic-general' ? 1.5 : 1.15),
    rng,
  );

  const shuffledVideos = weightedShuffle(
    videos,
    (v) => (v.category === 'comedy' ? 1.45 : v.category === 'podcast' ? 1.15 : 1.0),
    rng,
  );

  const shuffledPosts = weightedShuffle(
    posts,
    (p) => {
      const isSeed = Boolean((p as PortalPost & { isSeed?: boolean }).isSeed || p.isDemo);
      const likesBoost = Math.min(0.6, (p.likesCount || 0) / 100);
      return (isSeed ? 1.0 : 2.2) + likesBoost;
    },
    rng,
  );

  const result: ViralFeedCard[] = [];
  let rIdx = 0;
  let vIdx = 0;
  let pIdx = 0;

  // Pattern: Room -> Video -> Post -> Video -> Post -> Room -> Post -> Video ...
  const pattern: ReadonlyArray<'room' | 'video' | 'post'> = [
    'room',
    'video',
    'post',
    'video',
    'post',
    'room',
    'post',
    'video',
    'room',
    'post',
  ];

  let step = 0;
  while (
    result.length < maxItems &&
    (rIdx < shuffledRooms.length || vIdx < shuffledVideos.length || pIdx < shuffledPosts.length)
  ) {
    const slot = pattern[step % pattern.length];
    step += 1;
    if (slot === 'room' && rIdx < shuffledRooms.length) {
      const room = shuffledRooms[rIdx++];
      result.push({
        kind: 'room',
        key: `room-${room.roomId}`,
        room,
        liveCount: getRoomLiveUserCount(room.roomId),
      });
    } else if (slot === 'video' && vIdx < shuffledVideos.length) {
      const video = shuffledVideos[vIdx++];
      result.push({
        kind: 'video',
        key: `video-${video.id}`,
        video,
      });
    } else if (slot === 'post' && pIdx < shuffledPosts.length) {
      const post = shuffledPosts[pIdx++];
      result.push({
        kind: 'post',
        key: `post-${post.id}`,
        post,
      });
    } else if (vIdx < shuffledVideos.length) {
      const video = shuffledVideos[vIdx++];
      result.push({ kind: 'video', key: `video-${video.id}`, video });
    } else if (pIdx < shuffledPosts.length) {
      const post = shuffledPosts[pIdx++];
      result.push({ kind: 'post', key: `post-${post.id}`, post });
    } else if (rIdx < shuffledRooms.length) {
      const room = shuffledRooms[rIdx++];
      result.push({
        kind: 'room',
        key: `room-${room.roomId}`,
        room,
        liveCount: getRoomLiveUserCount(room.roomId),
      });
    }
  }

  return result;
}
