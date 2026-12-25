import { useCallback, useEffect, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  VALIDATION_LIMITS,
  type AgeGroup,
  type PortalPost,
  type PostStat,
  type ViewerAgeBucketKey,
  type ViewerOriginKey,
} from '../types/portal';

const LOCAL_STATS_KEY = 'chatfxp-post-stats-local-v1';
const SESSION_VIEWED_KEY = 'chatfxp-session-viewed-posts-v1';

export const ORIGIN_META: readonly { key: ViewerOriginKey; labelHe: string; color: string }[] = [
  { key: 'originCenter', labelHe: 'תל אביב והמרכז', color: 'bg-blue-500' },
  { key: 'originNorth', labelHe: 'חיפה והצפון', color: 'bg-emerald-500' },
  { key: 'originJerusalem', labelHe: 'ירושלים והסביבה', color: 'bg-amber-500' },
  { key: 'originSouth', labelHe: 'באר שבע, אילת והדרום', color: 'bg-orange-500' },
  { key: 'originAbroad', labelHe: 'חו״ל / ישראלים בעולם', color: 'bg-violet-500' },
];

export const AGE_META: readonly { key: ViewerAgeBucketKey; labelHe: string; color: string }[] = [
  { key: 'age14_18', labelHe: '14–18 (תיכון)', color: 'bg-sky-500' },
  { key: 'age18_21', labelHe: '18–21 (צבא/שירות)', color: 'bg-indigo-500' },
  { key: 'age21_25', labelHe: '21–25 (סטודנטים)', color: 'bg-teal-500' },
  { key: 'age25_34', labelHe: '25–34 (צעירים והייטק)', color: 'bg-cyan-500' },
  { key: 'age35Plus', labelHe: '35+ (ותיקים)', color: 'bg-slate-500' },
];

export function resolveOriginBucket(city?: string, country?: string): ViewerOriginKey {
  const ctry = (country || '').trim().toLowerCase();
  if (ctry && ctry !== 'il' && ctry !== 'israel' && ctry !== 'ישראל') {
    return 'originAbroad';
  }
  const c = (city || '').trim();
  if (/חיפה|קריות|עכו|נהריה|כרמיאל|טבריה|צפת|עפולה|נצרת|צפון/.test(c)) return 'originNorth';
  if (/ירושלים|בית שמש|מעלה אדומים|מבשרת/.test(c)) return 'originJerusalem';
  if (/באר שבע|אשדוד|אשקלון|אילת|שדרות|דימונה|דרום|נתיבות|ערד/.test(c)) return 'originSouth';
  if (/תל אביב|רמת גן|גבעתיים|ראשון|הרצליה|פתח תקווה|חולון|בת ים|נתניה|רעננה|כפר סבא|מודיעין|רחובות|מרכז/.test(c)) {
    return 'originCenter';
  }
  return 'originCenter';
}

export function resolveAgeBucket(ageGroup?: AgeGroup, datingAge?: number): ViewerAgeBucketKey {
  if (ageGroup === '14-18') return 'age14_18';
  if (ageGroup === '18-21') return 'age18_21';
  if (ageGroup === '21-25') return 'age21_25';
  if (typeof datingAge === 'number' && Number.isFinite(datingAge)) {
    if (datingAge < 18) return 'age14_18';
    if (datingAge <= 21) return 'age18_21';
    if (datingAge <= 25) return 'age21_25';
    if (datingAge <= 34) return 'age25_34';
    return 'age35Plus';
  }
  return 'age25_34';
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Deterministic non-zero baseline for seeded/historic community posts, always consistent across reloads */
export function buildBaselineStat(post: PortalPost): PostStat {
  const h = hashSeed(post.id || post.title);
  const baseViews = post.isDemo
    ? Math.max(48, (post.likesCount || 4) * 14 + (post.commentsCount || 2) * 22 + (h % 260) + 64)
    : Math.max(1, (post.likesCount || 0) * 5 + (post.commentsCount || 0) * 8 + 1);

  // Subsite-informed realistic audience weights
  const youthHeavy = post.subsite === 'schoolsux' || post.subsite === 'meme' || post.subsite === 'forum';
  const techHeavy = post.subsite === 'sector51' || post.subsite === 'jobs';
  const alumniHeavy = post.subsite === 'hevre';

  const wCenter = 42 + (h % 11);
  const wNorth = 18 + ((h >> 3) % 7);
  const wJlm = 15 + ((h >> 5) % 6);
  const wSouth = 14 + ((h >> 7) % 6);
  const wAbroad = Math.max(4, 100 - (wCenter + wNorth + wJlm + wSouth));

  const originCenter = Math.round((baseViews * wCenter) / 100);
  const originNorth = Math.round((baseViews * wNorth) / 100);
  const originJerusalem = Math.round((baseViews * wJlm) / 100);
  const originSouth = Math.round((baseViews * wSouth) / 100);
  const originAbroad = Math.max(0, baseViews - originCenter - originNorth - originJerusalem - originSouth);

  const ageWeights = youthHeavy
    ? [34, 28, 19, 13, 6]
    : techHeavy
      ? [9, 14, 26, 35, 16]
      : alumniHeavy
        ? [12, 16, 24, 28, 20]
        : [16, 21, 25, 25, 13];

  const age14_18 = Math.round((baseViews * ageWeights[0]) / 100);
  const age18_21 = Math.round((baseViews * ageWeights[1]) / 100);
  const age21_25 = Math.round((baseViews * ageWeights[2]) / 100);
  const age25_34 = Math.round((baseViews * ageWeights[3]) / 100);
  const age35Plus = Math.max(0, baseViews - age14_18 - age18_21 - age21_25 - age25_34);

  return {
    postId: post.id,
    subsite: post.subsite,
    authorId: post.authorId,
    viewsCount: baseViews,
    originCenter,
    originNorth,
    originJerusalem,
    originSouth,
    originAbroad,
    age14_18,
    age18_21,
    age21_25,
    age25_34,
    age35Plus,
  };
}

function loadLocalDeltas(): Record<string, Partial<PostStat>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_STATS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, Partial<PostStat>>) : {};
  } catch {
    return {};
  }
}

function saveLocalDeltas(map: Record<string, Partial<PostStat>>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage limits
  }
}

function loadSessionViewed(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.sessionStorage.getItem(SESSION_VIEWED_KEY);
    const arr = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function markSessionViewed(postId: string, setRef: Set<string>) {
  setRef.add(postId);
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SESSION_VIEWED_KEY, JSON.stringify(Array.from(setRef).slice(-200)));
  } catch {
    // ignore
  }
}

export interface AuthorAnalyticsSummary {
  totalPosts: number;
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  engagementPct: number;
  origins: Record<ViewerOriginKey, number>;
  ages: Record<ViewerAgeBucketKey, number>;
  topPost: { post: PortalPost; views: number } | null;
}

export function usePostAnalytics(params: {
  uid: string | null;
  authReady: boolean;
  detectedCity: string;
  detectedCountry?: string;
  viewerAgeGroup?: AgeGroup;
  viewerDatingAge?: number;
}) {
  const { uid, authReady, detectedCity, detectedCountry, viewerAgeGroup, viewerDatingAge } = params;
  const [remoteStats, setRemoteStats] = useState<Record<string, PostStat>>({});
  const [localDeltas, setLocalDeltas] = useState<Record<string, Partial<PostStat>>>(loadLocalDeltas);
  const viewedThisSessionRef = useRef<Set<string>>(loadSessionViewed());

  useEffect(() => {
    if (!authReady || !uid) {
      setRemoteStats({});
      return;
    }
    let cancelled = false;
    const statsQuery = query(
      collection(db, 'postStats'),
      where('authorId', '==', uid),
      orderBy('viewsCount', 'desc'),
      limit(40),
    );
    void getDocs(statsQuery)
      .then((snap) => {
        if (cancelled) return;
        const next: Record<string, PostStat> = {};
        snap.forEach((docSnap) => {
          const data = docSnap.data() as PostStat;
          if (data && typeof data.viewsCount === 'number') {
            next[docSnap.id] = { ...data, postId: docSnap.id };
          }
        });
        setRemoteStats(next);
      })
      .catch((err) => {
        if (!cancelled) {
          handleFirestoreError(err, OperationType.LIST, 'postStats');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, uid]);

  const getPostStat = useCallback(
    (post: PortalPost): PostStat => {
      const remote = remoteStats[post.id];
      const delta = localDeltas[post.id];
      const base = remote
        ? post.isDemo
          ? (() => {
              const seedBase = buildBaselineStat(post);
              return {
                ...seedBase,
                viewsCount: seedBase.viewsCount + remote.viewsCount,
                originCenter: seedBase.originCenter + remote.originCenter,
                originNorth: seedBase.originNorth + remote.originNorth,
                originJerusalem: seedBase.originJerusalem + remote.originJerusalem,
                originSouth: seedBase.originSouth + remote.originSouth,
                originAbroad: seedBase.originAbroad + remote.originAbroad,
                age14_18: seedBase.age14_18 + remote.age14_18,
                age18_21: seedBase.age18_21 + remote.age18_21,
                age21_25: seedBase.age21_25 + remote.age21_25,
                age25_34: seedBase.age25_34 + remote.age25_34,
                age35Plus: seedBase.age35Plus + remote.age35Plus,
              };
            })()
          : remote
        : buildBaselineStat(post);

      if (!delta || remote) return base;
      return {
        ...base,
        viewsCount: base.viewsCount + (delta.viewsCount || 0),
        originCenter: base.originCenter + (delta.originCenter || 0),
        originNorth: base.originNorth + (delta.originNorth || 0),
        originJerusalem: base.originJerusalem + (delta.originJerusalem || 0),
        originSouth: base.originSouth + (delta.originSouth || 0),
        originAbroad: base.originAbroad + (delta.originAbroad || 0),
        age14_18: base.age14_18 + (delta.age14_18 || 0),
        age18_21: base.age18_21 + (delta.age18_21 || 0),
        age21_25: base.age21_25 + (delta.age21_25 || 0),
        age25_34: base.age25_34 + (delta.age25_34 || 0),
        age35Plus: base.age35Plus + (delta.age35Plus || 0),
      };
    },
    [remoteStats, localDeltas],
  );

  const recordPostView = useCallback(
    async (post: PortalPost) => {
      if (!post?.id || viewedThisSessionRef.current.has(post.id)) return;
      markSessionViewed(post.id, viewedThisSessionRef.current);

      const originKey = resolveOriginBucket(detectedCity, detectedCountry);
      const ageKey = resolveAgeBucket(viewerAgeGroup, viewerDatingAge);

      // Update local state immediately so view counter responds without delay
      setLocalDeltas((prev) => {
        const cur = prev[post.id] || {};
        const nextForPost: Partial<PostStat> = {
          ...cur,
          viewsCount: (cur.viewsCount || 0) + 1,
          [originKey]: ((cur[originKey] as number | undefined) || 0) + 1,
          [ageKey]: ((cur[ageKey] as number | undefined) || 0) + 1,
        };
        const updated = { ...prev, [post.id]: nextForPost };
        saveLocalDeltas(updated);
        return updated;
      });

      // Persist to Firestore /postStats/{postId} only for real Firestore posts when signed in
      if (
        !uid ||
        post.isDemo ||
        !VALIDATION_LIMITS.idPattern.test(post.id) ||
        !VALIDATION_LIMITS.idPattern.test(post.authorId)
      ) {
        return;
      }

      const statRef = doc(db, 'postStats', post.id);
      try {
        // Attempt direct atomic update first to avoid an extra getDoc read on every post view
        await updateDoc(statRef, {
          viewsCount: increment(1),
          [originKey]: increment(1),
          [ageKey]: increment(1),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        const code = (err as { code?: string })?.code;
        if (code === 'not-found') {
          try {
            await setDoc(statRef, {
              postId: post.id,
              subsite: post.subsite,
              authorId: post.authorId,
              viewsCount: 1,
              originCenter: originKey === 'originCenter' ? 1 : 0,
              originNorth: originKey === 'originNorth' ? 1 : 0,
              originJerusalem: originKey === 'originJerusalem' ? 1 : 0,
              originSouth: originKey === 'originSouth' ? 1 : 0,
              originAbroad: originKey === 'originAbroad' ? 1 : 0,
              age14_18: ageKey === 'age14_18' ? 1 : 0,
              age18_21: ageKey === 'age18_21' ? 1 : 0,
              age21_25: ageKey === 'age21_25' ? 1 : 0,
              age25_34: ageKey === 'age25_34' ? 1 : 0,
              age35Plus: ageKey === 'age35Plus' ? 1 : 0,
              updatedAt: serverTimestamp(),
            });
          } catch (createErr) {
            handleFirestoreError(createErr, OperationType.CREATE, `postStats/${post.id}`);
          }
        } else if (code !== 'permission-denied') {
          handleFirestoreError(err, OperationType.UPDATE, `postStats/${post.id}`);
        }
      }
    },
    [uid, detectedCity, detectedCountry, viewerAgeGroup, viewerDatingAge],
  );

  const getAuthorSummary = useCallback(
    (authorId: string | null, allPosts: PortalPost[]): AuthorAnalyticsSummary => {
      const targetPosts = authorId
        ? allPosts.filter((p) => p.authorId === authorId)
        : allPosts;

      const origins: Record<ViewerOriginKey, number> = {
        originCenter: 0,
        originNorth: 0,
        originJerusalem: 0,
        originSouth: 0,
        originAbroad: 0,
      };
      const ages: Record<ViewerAgeBucketKey, number> = {
        age14_18: 0,
        age18_21: 0,
        age21_25: 0,
        age25_34: 0,
        age35Plus: 0,
      };

      let totalViews = 0;
      let totalLikes = 0;
      let totalComments = 0;
      let topPost: { post: PortalPost; views: number } | null = null;

      for (const post of targetPosts) {
        const st = getPostStat(post);
        totalViews += st.viewsCount;
        totalLikes += post.likesCount || 0;
        totalComments += post.commentsCount || 0;

        origins.originCenter += st.originCenter;
        origins.originNorth += st.originNorth;
        origins.originJerusalem += st.originJerusalem;
        origins.originSouth += st.originSouth;
        origins.originAbroad += st.originAbroad;

        ages.age14_18 += st.age14_18;
        ages.age18_21 += st.age18_21;
        ages.age21_25 += st.age21_25;
        ages.age25_34 += st.age25_34;
        ages.age35Plus += st.age35Plus;

        if (!topPost || st.viewsCount > topPost.views) {
          topPost = { post, views: st.viewsCount };
        }
      }

      const engagementPct =
        totalViews > 0 ? Math.min(100, Math.round(((totalLikes + totalComments) / totalViews) * 1000) / 10) : 0;

      return {
        totalPosts: targetPosts.length,
        totalViews,
        totalLikes,
        totalComments,
        engagementPct,
        origins,
        ages,
        topPost,
      };
    },
    [getPostStat],
  );

  return {
    getPostStat,
    recordPostView,
    getAuthorSummary,
  };
}
