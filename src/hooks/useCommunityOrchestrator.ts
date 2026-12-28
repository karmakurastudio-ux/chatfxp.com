import { useEffect, useRef, useState } from 'react';
import { INITIAL_COMMUNITY_PROFILES } from '../data/portalSeed';
import {
  GENERATED_ASSETS,
  type CommunityActivityItem,
  type PortalPost,
  type PostComment,
  type PublicProfile,
  type SubsiteId,
} from '../types/portal';

interface PlannedReplyEvent {
  kind: 'reply';
  memberUid: string;
  targetPostId: string;
  subsite: SubsiteId;
  typingTextHe: string;
  actionHe: string;
  commentBody: string;
}

interface PlannedPostEvent {
  kind: 'post';
  memberUid: string;
  typingTextHe: string;
  actionHe: string;
  post: Omit<PortalPost, 'id' | 'authorId' | 'authorName' | 'authorAvatar' | 'createdAt' | 'updatedAt'>;
}

type PlannedEvent = PlannedReplyEvent | PlannedPostEvent;

const PLANNED_ACTIVITY_SCRIPT: readonly PlannedEvent[] = [
  {
    kind: 'reply',
    memberUid: 'member-adi-modiin',
    targetPostId: 'article-forum-bagrut-581',
    subsite: 'forum',
    typingTextHe: 'כותבת תשובה בבגרויות 5 יח״ל...',
    actionHe: 'ענתה עם טיפ לתרגול בבגרות 581',
    commentBody:
      'טיפ נוסף לתלמידי י״א-י״ב: תמיד להתחיל מהשאלה שמרגישה הכי קלה (לרוב סדרות או הסתברות) כדי לבנות ביטחון ב-25 הדקות הראשונות, ולא להיתקע על גאומטריה מעל 15 דקות.',
  },
  {
    kind: 'reply',
    memberUid: 'member-yuval-tlv',
    targetPostId: 'article-forum-idf-draft',
    subsite: 'forum',
    typingTextHe: 'עונה למלש"בים בפורום צבא וגיוס...',
    actionHe: 'הוסיף המלצה למיוני יום המאה וצו ראשון',
    commentBody:
      'חברים שמתגייסים בקרוב — תביאו לצו ראשון את כל האבחונים וההקלות מראש באזור האישי של מתגייסים, זה חוסך שבועות של ערעורים אחר כך. שאלו כאן אם צריך עזרה בטפסים.',
  },
  {
    kind: 'post',
    memberUid: 'member-noam-hs',
    typingTextHe: 'פותח אשכול חדש בתיכון ובגרויות...',
    actionHe: 'פתח דיון חדש בתיכון ובגרויות',
    post: {
      subsite: 'forum',
      category: 'תיכון ובגרויות',
      title: 'בגרות בפיזיקה (מכניקה) vs מדעי המחשב — כמה זמן מראש אתם מתחילים ללמוד?',
      body: 'המגן בעוד שלושה שבועות ואני מתלבט אם לפתור בגרויות מלאות מ-2016 ומעלה או לעבור קודם על כל המחברת. מה עבד לכם הכי טוב?\n#תיכון #בגרויות #פיזיקה #מדעי_המחשב',
      city: 'ראשון לציון',
      price: 0,
      imageUrl: '',
      isAnonymous: false,
      pollOptions: [],
      likesCount: 7,
      commentsCount: 1,
      isPublic: true,
      isDemo: true,
    },
  },
  {
    kind: 'reply',
    memberUid: 'member-daniel-b7',
    targetPostId: 'article-forum-motors-sport-il',
    subsite: 'forum',
    typingTextHe: 'כותב חוות דעת בפורום מוטוריקה...',
    actionHe: 'הגיב בדיון רכב ספורט ומחירי ביטוח',
    commentBody:
      'מניסיון של שנתיים על רכב ספורטיבי ידני — הביטוח המקיף יורד משמעותית ברגע שעוברים גיל 24 עם 3 שנות היעדר תביעות. תמיד להשוות לפחות 4 סוכנים לפני חידוש.',
  },
  {
    kind: 'post',
    memberUid: 'member-alon-pt',
    typingTextHe: 'מפרסם סקופ חדש בפורום סקופים וחדשות...',
    actionHe: 'פרסם עדכון חי בפורום סקופים וחדשות',
    post: {
      subsite: 'forum',
      category: 'סקופים וחדשות',
      title: 'שמתם לב שמכ"ם הטיסות בפורטל מראה עכשיו נתיבי נחיתה מעל המרכז?',
      body: 'בדקתי עכשיו בלוח החי למעלה — ממש נוח לראות גם את מזג האוויר, שער הדולר וגם אילו טיסות עוברות מעל הראש בנתב"ג. אילו עוד פיצ׳רים הייתם רוצים בלוח החי?\n#סקופים #תעופה #נתבג',
      city: 'פתח תקווה',
      price: 0,
      imageUrl: '',
      isAnonymous: false,
      pollOptions: [],
      likesCount: 14,
      commentsCount: 2,
      isPublic: true,
      isDemo: true,
    },
  },
  {
    kind: 'reply',
    memberUid: 'member-hadar-tlv',
    targetPostId: 'article-forum-debate-wfh',
    subsite: 'forum',
    typingTextHe: 'משתתפת בוויכוח עבודה מהבית...',
    actionHe: 'הצטרפה לדיון עבודה היברידית מול משרד',
    commentBody:
      'המודל הכי בריא שראיתי אצל לקוחות הייטק הוא יומיים קבועים במשרד לישיבות צוות ותכנון, ושלושה ימים מרוכזים מהבית בלי פקקים של שעה וחצי באיילון.',
  },
  {
    kind: 'post',
    memberUid: 'member-roi-netanya',
    typingTextHe: 'מעלה מיים חדש ל-chatfxp.com/meme...',
    actionHe: 'העלה מיים חדש ב-chatfxp.com/meme',
    post: {
      subsite: 'meme',
      category: 'יומיום בישראל',
      title: 'כשאתה אומר "אני יוצא בעוד 5 דקות" ועדיין לא נכנסת למקלחת',
      body: 'הגרסה הישראלית של "אני כבר ברחוב שלך" בזמן שאתה רק שם נעליים.\n#מימים #יומיום #ישראל',
      city: 'נתניה',
      price: 0,
      imageUrl: GENERATED_ASSETS.memeCat,
      isAnonymous: false,
      pollOptions: [],
      likesCount: 29,
      commentsCount: 3,
      isPublic: true,
      isDemo: true,
    },
  },
  {
    kind: 'reply',
    memberUid: 'member-tomer-rg',
    targetPostId: 'article-forum-debate-electric',
    subsite: 'forum',
    typingTextHe: 'מחשב עלויות אחזקה בדיון רכב חשמלי...',
    actionHe: 'שיתף חישוב חיסכון שנתי ברכב חשמלי',
    commentBody:
      'אם יש חניה פרטית עם עמדת טעינה ביתית ונוסעים מעל 20,000 ק״מ בשנה, החיסכון בדלק מול בנזין 95 ב-₪7.21 לליטר מגיע בקלות ל-9,000–11,000 ₪ בשנה.',
  },
  {
    kind: 'post',
    memberUid: 'member-lihi-tlv',
    typingTextHe: 'ממליצה על הופעות השבוע בפורום דיבורים...',
    actionHe: 'פתחה אשכול הופעות וסטנדאפ לסופ"ש',
    post: {
      subsite: 'forum',
      category: 'דיבורים',
      title: 'לאן יוצאים הסופ"ש? סטנדאפ בתל אביב, הופעה בזאפה או סרט IMAX?',
      body: 'פתחתי עכשיו את לשונית האירועים והכרטיסים למעלה וראיתי שיש מרתון סטנדאפ הערב והופעה בזאפה. מי מהקהילה מגיע?\n#הופעות #סטנדאפ #סופש #תלאביב',
      city: 'תל אביב-יפו',
      price: 0,
      imageUrl: '',
      isAnonymous: false,
      pollOptions: [],
      likesCount: 19,
      commentsCount: 2,
      isPublic: true,
      isDemo: true,
    },
  },
  {
    kind: 'reply',
    memberUid: 'member-idann-jlm',
    targetPostId: 'article-forum-scoop-cyber',
    subsite: 'forum',
    typingTextHe: 'כותב אזהרת פישינג בפורום סקופים...',
    actionHe: 'הוסיף מדריך זיהוי קישור מתחזה',
    commentBody:
      'כלל אצבע פשוט: בנקים ודואר ישראל לעולם לא שולחים קישור מקוצר בסיומת .top או .xyz. תמיד אפשר להדביק את הקישור קודם בסורק האבטחה ב-chatfxp.com/news.',
  },
];

const INITIAL_ACTIVITIES: CommunityActivityItem[] = [
  {
    id: 'init-act-1',
    memberUid: 'member-yuval-tlv',
    memberName: 'יובל דהן',
    memberAvatar: GENERATED_ASSETS.avatarYuval,
    actionHe: 'ענה לשאלת מלש"ב בפורום צבא וגיוס',
    subsite: 'forum',
    postId: 'article-forum-idf-draft',
    createdAt: new Date(Date.now() - 2 * 60_000).toISOString(),
  },
  {
    id: 'init-act-2',
    memberUid: 'member-lihi-tlv',
    memberName: 'ליהי מרגלית',
    memberAvatar: GENERATED_ASSETS.avatarLihi,
    actionHe: 'עדכנה פרופיל מאומת ב-dating.chatfxp',
    subsite: 'dating',
    createdAt: new Date(Date.now() - 5 * 60_000).toISOString(),
  },
  {
    id: 'init-act-3',
    memberUid: 'member-adi-modiin',
    memberName: 'עדי ברק',
    memberAvatar: GENERATED_ASSETS.avatarNoa,
    actionHe: 'שיתפה סיכום מתמטיקה 5 יח"ל',
    subsite: 'forum',
    postId: 'article-forum-bagrut-581',
    createdAt: new Date(Date.now() - 9 * 60_000).toISOString(),
  },
];

export function useCommunityOrchestrator() {
  const [activityFeed, setActivityFeed] = useState<CommunityActivityItem[]>(INITIAL_ACTIVITIES);
  const [orchestratedPosts, setOrchestratedPosts] = useState<PortalPost[]>([]);
  const [orchestratedComments, setOrchestratedComments] = useState<Record<string, PostComment[]>>({});
  const [typingBanner, setTypingBanner] = useState<{
    memberName: string;
    memberAvatar: string;
    textHe: string;
  } | null>(null);
  const [liveMemberStatuses, setLiveMemberStatuses] = useState<Record<string, string>>({});

  const scriptCursorRef = useRef(0);

  useEffect(() => {
    const profileMap = new Map<string, PublicProfile>(
      INITIAL_COMMUNITY_PROFILES.map((p) => [p.uid, p]),
    );

    let mainTimer: number | null = null;
    let typingTimer: number | null = null;
    let cancelled = false;

    const scheduleNext = (delayMs: number) => {
      mainTimer = window.setTimeout(() => {
        if (cancelled) return;
        if (document.hidden) {
          scheduleNext(12_000);
          return;
        }
        if (scriptCursorRef.current >= PLANNED_ACTIVITY_SCRIPT.length) {
          // Rotate subtle member status updates gently without spamming new posts
          const randomMember =
            INITIAL_COMMUNITY_PROFILES[
              Math.floor(Math.random() * INITIAL_COMMUNITY_PROFILES.length)
            ];
          const statuses = [
            'קורא/ת דיונים בפורום',
            'פעיל/ה בצ׳אט החברים',
            'גולש/ת בהיכרויות קרובות',
            'בודק/ת אירועים לסופ״ש',
          ];
          setLiveMemberStatuses((prev) => ({
            ...prev,
            [randomMember.uid]: statuses[Math.floor(Math.random() * statuses.length)],
          }));
          scheduleNext(24_000);
          return;
        }

        const event = PLANNED_ACTIVITY_SCRIPT[scriptCursorRef.current];
        scriptCursorRef.current += 1;
        const member = profileMap.get(event.memberUid) || INITIAL_COMMUNITY_PROFILES[0];

        // Phase A: Show realistic "writing/typing now" indicator for 3.2s
        setTypingBanner({
          memberName: member.displayName,
          memberAvatar: member.avatarUrl,
          textHe: event.typingTextHe,
        });
        setLiveMemberStatuses((prev) => ({
          ...prev,
          [member.uid]: event.typingTextHe,
        }));

        // Phase B: Commit the planned reply or post smoothly
        typingTimer = window.setTimeout(() => {
          if (cancelled) return;
          setTypingBanner(null);
          const nowIso = new Date().toISOString();

          if (event.kind === 'reply') {
            const newComment: PostComment = {
              id: `orch-c-${scriptCursorRef.current}-${Date.now()}`,
              postId: event.targetPostId,
              authorId: member.uid,
              authorName: member.displayName,
              authorAvatar: member.avatarUrl,
              body: event.commentBody,
              isAnonymous: false,
              createdAt: nowIso,
            };
            setOrchestratedComments((prev) => ({
              ...prev,
              [event.targetPostId]: [...(prev[event.targetPostId] || []), newComment],
            }));
            setActivityFeed((prev) =>
              [
                {
                  id: `act-${Date.now()}`,
                  memberUid: member.uid,
                  memberName: member.displayName,
                  memberAvatar: member.avatarUrl,
                  actionHe: event.actionHe,
                  subsite: event.subsite,
                  postId: event.targetPostId,
                  createdAt: nowIso,
                },
                ...prev,
              ].slice(0, 8),
            );
          } else {
            const newPostId = `orch-post-${scriptCursorRef.current}`;
            const newPost: PortalPost = {
              ...event.post,
              id: newPostId,
              authorId: member.uid,
              authorName: member.displayName,
              authorAvatar: member.avatarUrl,
              createdAt: nowIso,
              updatedAt: nowIso,
            };
            setOrchestratedPosts((prev) => [newPost, ...prev]);
            setActivityFeed((prev) =>
              [
                {
                  id: `act-${Date.now()}`,
                  memberUid: member.uid,
                  memberName: member.displayName,
                  memberAvatar: member.avatarUrl,
                  actionHe: event.actionHe,
                  subsite: event.post.subsite,
                  postId: newPostId,
                  createdAt: nowIso,
                },
                ...prev,
              ].slice(0, 8),
            );
          }

          setLiveMemberStatuses((prev) => ({
            ...prev,
            [member.uid]: event.actionHe,
          }));

          scheduleNext(17_000 + Math.floor(Math.random() * 7000));
        }, 3200);
      }, delayMs);
    };

    // Start first orchestrated activity 7.5 seconds after load
    scheduleNext(7500);

    return () => {
      cancelled = true;
      if (mainTimer) window.clearTimeout(mainTimer);
      if (typingTimer) window.clearTimeout(typingTimer);
    };
  }, []);

  return {
    activityFeed,
    orchestratedPosts,
    orchestratedComments,
    typingBanner,
    liveMemberStatuses,
  };
}
