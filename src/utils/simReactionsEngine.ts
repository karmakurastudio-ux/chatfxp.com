import type { PortalNotification } from '../hooks/useFollowNotifications';
import type { PortalPost, PostComment, PublicProfile, SubsiteId } from '../types/portal';
import { SYSTEM_SIMULATED_PROFILES_50 } from '../data/systemProfiles50';

/**
 * In-House Auto-Reactions Engine (Zero Firestore Quota Burn).
 * Orchestrates organic likes, contextual Hebrew comments, threaded follow-up replies,
 * and live unread notifications from the 50 active system profiles.
 */

const SIM_LIKES_KEY = 'chatfxp_sim_post_likes_v1';
const SIM_COMMENTS_KEY = 'chatfxp_sim_post_comments_v1';
const SIM_NOTIFS_KEY = 'chatfxp_sim_post_notifs_v1';
const SIM_SEEDED_POSTS_KEY = 'chatfxp_sim_reacted_posts_v1';

export interface SimReactionsState {
  likesDelta: Record<string, number>;
  commentsByPost: Record<string, PostComment[]>;
  notifications: PortalNotification[];
  reactedPostIds: string[];
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSimLikesDelta(): Record<string, number> {
  return readJson<Record<string, number>>(SIM_LIKES_KEY, {});
}

export function saveSimLikesDelta(map: Record<string, number>): void {
  writeJson(SIM_LIKES_KEY, map);
}

export function loadSimCommentsByPost(): Record<string, PostComment[]> {
  return readJson<Record<string, PostComment[]>>(SIM_COMMENTS_KEY, {});
}

export function saveSimCommentsByPost(map: Record<string, PostComment[]>): void {
  writeJson(SIM_COMMENTS_KEY, map);
}

export function loadSimNotifications(): PortalNotification[] {
  const arr = readJson<PortalNotification[]>(SIM_NOTIFS_KEY, []);
  return Array.isArray(arr) ? arr.slice(0, 60) : [];
}

export function saveSimNotifications(list: PortalNotification[]): void {
  writeJson(SIM_NOTIFS_KEY, list.slice(0, 60));
}

export function loadSimReactedPostIds(): Set<string> {
  const arr = readJson<string[]>(SIM_SEEDED_POSTS_KEY, []);
  return new Set(Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : []);
}

export function saveSimReactedPostIds(set: Set<string>): void {
  writeJson(SIM_SEEDED_POSTS_KEY, Array.from(set).slice(-80));
}

function pickDistinctProfiles(count: number, seed: number, excludeUids?: Set<string>): PublicProfile[] {
  const pool = SYSTEM_SIMULATED_PROFILES_50.filter((p) => !excludeUids?.has(p.uid));
  const picked: PublicProfile[] = [];
  const used = new Set<string>();
  let cursor = Math.abs(seed);
  while (picked.length < Math.min(count, pool.length)) {
    const idx = cursor % pool.length;
    const candidate = pool[idx];
    if (candidate && !used.has(candidate.uid)) {
      used.add(candidate.uid);
      picked.push(candidate);
    }
    cursor += 7;
  }
  return picked;
}

function shortSnippet(title: string): string {
  const clean = title.trim().replace(/\s+/g, ' ');
  return clean.length > 34 ? `${clean.slice(0, 34)}…` : clean;
}

/**
 * Generates an authentic, contextual Hebrew comment by one of the 50 profiles
 * responding naturally to the user's post title, category, or subsite.
 */
export function generateSimulatedPostComment(
  profile: PublicProfile,
  post: PortalPost,
  variantIndex: number,
): string {
  const city = profile.city || 'תל אביב';
  const snippet = shortSnippet(post.title || post.category || 'הפוסט הזה');
  const topic = post.category || post.subsite;
  const sub = String(post.subsite);

  if (sub === 'meme' || sub === 'memes' || /מימ|מצחיק|צחוק|בדיחה/.test(post.title)) {
    const memeReplies = [
      `חחח נשפכתי מצחוק 😂 "${snippet}" זה בול אני!`,
      `זה פשוט גאוני 🔥 שולח/ת לחברים מ${city} עכשיו`,
      `וואלה העלת לי את המצב רוח להיום 😄 תמשיך/י ככה!`,
    ];
    return memeReplies[variantIndex % memeReplies.length];
  }

  if (sub === 'stage' || sub === 'party' || sub === 'nightlife' || /מסיבה|רופטופ|מוזיקה|שיר|dj/i.test(post.title)) {
    const partyReplies = [
      `וואו איזו אנרגיה! 🎧 ב${city} בדיוק מחפשים וייבים כאלה הסופ״ש`,
      `יש מצב לפרטים נוספים על "${snippet}"? נראה שווה בטירוף 🔥`,
      `הפלייליסט שלך תמיד קולע בול! תודה ששיתפת 🙌`,
    ];
    return partyReplies[variantIndex % partyReplies.length];
  }

  if (sub === 'dating' || sub === 'shlish' || sub === 'babylee' || sub === 'proud' || sub === 'partners') {
    const datingReplies = [
      `איזו כנות מרעננת ✨ אהבתי ממש את הגישה שלך ב"${snippet}"`,
      `בול בזמן! אנשים אמיתיים כאן זה כל הקסם 💖`,
      `הלוואי שכולם יכתבו ככה בבהירות ובחיוך 😊`,
    ];
    return datingReplies[variantIndex % datingReplies.length];
  }

  if (sub === 'marketplace' || /למכירה|מחפש|מחיר|ש״ח|יד שנייה/.test(post.title)) {
    const marketReplies = [
      `נראה שמור ממש! זה עדיין זמין באזור ${city}? 👀`,
      `מחיר הוגן לגמרי 👌 בהצלחה במכירה!`,
      `שמרתי לי — שולח/ת לך הודעה פרטית אם רלוונטי לשבוע`,
    ];
    return marketReplies[variantIndex % marketReplies.length];
  }

  if (sub === 'news' || sub === 'economics' || sub === 'sector51') {
    const newsReplies = [
      `נקודה חשובה לגבי "${snippet}" — מעניין איך זה יתפתח בימים הקרובים 🤔`,
      `תודה על העדכון המהיר! חסכת לי חיפוש מיותר 📰`,
      `מסכימ/ה לגמרי, במיוחד כשמסתכלים על התמונה הגדולה ב${topic}.`,
    ];
    return newsReplies[variantIndex % newsReplies.length];
  }

  const generalReplies = [
    `ממש אהבתי את "${snippet}"! 🙌 בדיוק מה שהיה צריך לקרוא היום.`,
    `נקודה מעולה ✨ בתור מישהו מ${city}, לגמרי מתחבר/ת לזה.`,
    `כיף לראות פוסטים אמיתיים כאלה בקהילה! תודה ששיתפת 🌿`,
    `שאפו על ההשקעה! מחכה לעוד עדכונים ממך בנושא ${topic} 😊`,
    `בול! ${profile.quote ? `מזכיר לי את המשפט: ${profile.quote}` : 'מילה טובה משנה את כל היום.'}`,
  ];
  return generalReplies[variantIndex % generalReplies.length];
}

/**
 * Generates a natural Hebrew follow-up reply inside a post thread whenever
 * the user responds to a simulated profile's comment (either on the post or via Inbox).
 */
export function generateThreadFollowUpReply(
  profile: PublicProfile,
  userReplyText: string,
  userFirstName?: string,
  seed = Date.now(),
): string {
  const clean = userReplyText.trim();
  const city = profile.city || 'תל אביב';
  const greetingPrefix = userFirstName && userFirstName !== 'אני' ? `${userFirstName}, ` : '';

  if (clean.includes('?')) {
    const options = [
      `שאלה מצוינת ${greetingPrefix}לגמרי כן! ב${city} אני רואה את זה קורה כל השבוע 😊`,
      `בגדול כן, הכי חשוב פשוט לנסות ולראות מה זורם לך. מה דעתך?`,
      `תודה ששאלת! לדעתי הדרך הכי טובה היא להתחיל בקטן ולקבל פידבק מהקהילה 🙌`,
    ];
    return options[Math.abs(seed) % options.length];
  }

  if (/תודה|אחלה|מגניב|אהבתי|צודק|נכון|בול|כיף|אלופ/.test(clean)) {
    const options = [
      `בכיף ענק! ${greetingPrefix}ממש כיף לשוחח כאן בקהילה ✨`,
      `שמחתי לשמוע 😊 תעדכנ/י אם יש עוד המשך לנושא הזה!`,
      `תמיד כאן לפרגן 🙌 תמשיך/י להעלות דברים כאלה שווים.`,
    ];
    return options[Math.abs(seed) % options.length];
  }

  if (/מתי|איפה|קפה|בוא|ניפגש|זמין|מחיר|פרטים/.test(clean)) {
    const options = [
      `זורם/ת! בוא/י נעבור לרגע להודעה פרטית ונסגור פרטים בנוחות 💬`,
      `בדרך כלל לקראת סוף השבוע נוח לי באזור ${city}. שלח/י לי מתי הכי מתאים לך!`,
    ];
    return options[Math.abs(seed) % options.length];
  }

  const options = [
    `ממש מתחבר/ת לזה ${greetingPrefix}נקודה חכמה לגמרי! ✨`,
    `מעניין מאוד — לא חשבתי על הזווית הזו, תודה ששיתפת 🙌`,
    `כיף לקרוא תגובה כזו אמיתית. שבוע טוב מ${city}! 🌿`,
    `מסכימ/ה איתך במאה אחוז! זה בדיוק הקסם של השיח כאן 😊`,
  ];
  return options[Math.abs(seed) % options.length];
}

export function findProfileByDisplayName(displayName?: string): PublicProfile | undefined {
  if (!displayName) return undefined;
  const clean = displayName.trim();
  return (
    SYSTEM_SIMULATED_PROFILES_50.find((p) => p.displayName === clean) ||
    SYSTEM_SIMULATED_PROFILES_50.find((p) => p.displayName.startsWith(clean.split(' ')[0] || ''))
  );
}

export function buildFollowUpThreadCommentAndNotif(params: {
  profile: PublicProfile;
  postId: string;
  postTitle: string;
  subsite: SubsiteId;
  userReplyText: string;
  userFirstName?: string;
}): { comment: PostComment; notification: PortalNotification } {
  const nowMs = Date.now();
  const bodyText = generateThreadFollowUpReply(
    params.profile,
    params.userReplyText,
    params.userFirstName,
    nowMs,
  );
  const body = `@${params.userFirstName && params.userFirstName !== 'אני' ? params.userFirstName : 'חבר/ה'} ${bodyText}`;
  const idSuffix = `${params.postId}-${nowMs}-${Math.floor(Math.random() * 1000)}`;

  return {
    comment: {
      id: `sim-followup-${idSuffix}`,
      postId: params.postId,
      authorId: params.profile.uid,
      authorName: params.profile.displayName,
      authorAvatar: params.profile.avatarUrl,
      body,
      isAnonymous: false,
      createdAt: new Date(nowMs).toISOString(),
    },
    notification: {
      id: `sim-followup-notif-${idSuffix}`,
      postId: params.postId,
      subsite: params.subsite,
      postTitle: params.postTitle,
      authorName: params.profile.displayName,
      previewText: body,
      reason: 'reply-to-my-post',
      createdAtMs: nowMs,
      read: false,
    },
  };
}

export interface ReactionWavePayload {
  postId: string;
  addedLikes: number;
  comments: PostComment[];
  notifications: PortalNotification[];
}

/**
 * Creates a single staggered reaction event (either a like or a Hebrew comment)
 * for a given post, along with its matching unread PortalNotification.
 */
export function buildSingleReactionForPost(
  post: PortalPost,
  kind: 'like' | 'comment',
  seed: number,
  excludeUids?: Set<string>,
): {
  profile: PublicProfile;
  addedLikes: number;
  comment?: PostComment;
  notification: PortalNotification;
} {
  const [profile] = pickDistinctProfiles(1, seed, excludeUids);
  const nowMs = Date.now();
  const safeId = `${post.id}-${kind}-${nowMs}-${seed % 997}`;

  if (kind === 'like') {
    return {
      profile,
      addedLikes: 1,
      notification: {
        id: `sim-like-${safeId}`,
        postId: post.id,
        subsite: post.subsite,
        postTitle: post.title,
        authorName: profile.displayName,
        previewText: `אהב/ה את הפוסט שלך ב${post.category || post.subsite}`,
        reason: 'like-on-my-post',
        createdAtMs: nowMs,
        read: false,
      },
    };
  }

  const body = generateSimulatedPostComment(profile, post, seed);
  const comment: PostComment = {
    id: `sim-cmt-${safeId}`,
    postId: post.id,
    authorId: profile.uid,
    authorName: profile.displayName,
    authorAvatar: profile.avatarUrl,
    body,
    isAnonymous: false,
    createdAt: new Date(nowMs).toISOString(),
  };

  return {
    profile,
    addedLikes: 1,
    comment,
    notification: {
      id: `sim-reply-${safeId}`,
      postId: post.id,
      subsite: post.subsite,
      postTitle: post.title,
      authorName: profile.displayName,
      previewText: body,
      reason: 'reply-to-my-post',
      createdAtMs: nowMs,
      read: false,
    },
  };
}

/**
 * Generates an instant warm welcome wave (likes + Hebrew comments + unread notifications)
 * for a post when seeding initial social loop activity.
 */
export function buildReactionWaveForPost(
  post: PortalPost,
  likeCount = 2,
  commentCount = 2,
): ReactionWavePayload {
  const seedBase =
    Math.floor(Date.now() / 1000) +
    post.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const profiles = pickDistinctProfiles(likeCount + commentCount, seedBase);
  const comments: PostComment[] = [];
  const notifications: PortalNotification[] = [];
  let addedLikes = 0;

  profiles.forEach((profile, idx) => {
    const ts = Date.now() - (profiles.length - idx) * 14000;
    if (idx < likeCount) {
      addedLikes += 1;
      notifications.push({
        id: `sim-wave-like-${post.id}-${idx}-${ts}`,
        postId: post.id,
        subsite: post.subsite,
        postTitle: post.title,
        authorName: profile.displayName,
        previewText: `אהב/ה את הפוסט שלך ב${post.category || post.subsite}`,
        reason: 'like-on-my-post',
        createdAtMs: ts,
        read: false,
      });
    } else {
      addedLikes += 1;
      const body = generateSimulatedPostComment(profile, post, seedBase + idx);
      comments.push({
        id: `sim-wave-cmt-${post.id}-${idx}-${ts}`,
        postId: post.id,
        authorId: profile.uid,
        authorName: profile.displayName,
        authorAvatar: profile.avatarUrl,
        body,
        isAnonymous: false,
        createdAt: new Date(ts).toISOString(),
      });
      notifications.push({
        id: `sim-wave-reply-${post.id}-${idx}-${ts}`,
        postId: post.id,
        subsite: post.subsite,
        postTitle: post.title,
        authorName: profile.displayName,
        previewText: body,
        reason: 'reply-to-my-post',
        createdAtMs: ts,
        read: false,
      });
    }
  });

  return {
    postId: post.id,
    addedLikes,
    comments,
    notifications,
  };
}
