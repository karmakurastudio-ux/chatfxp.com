import type { PortalPost, PublicProfile } from '../types/portal';
import { ONBOARDING_DISCOVERY_TOPICS } from '../services/userProfileService';

export interface SystemCommunityProfile extends PublicProfile {
  is_system_profile: true;
  verticalTag: string;
}

export const SYSTEM_DISCOVERY_PROFILES: readonly SystemCommunityProfile[] = [
  {
    uid: 'sim-disc-news-noam',
    displayName: 'נועם אברהמי · דסק חדשות',
    handle: '@noam_pulse',
    avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=NoamPulse',
    bio: 'אוצר מבזקי RSS חיים, כלכלה, שוק ההון ועדכונים שוטפים מישראל והעולם.',
    city: 'תל אביב-יפו',
    topics: ['חדשות ו-RSS', 'כלכלה', 'טכנולוגיה ו-AI'],
    flowers: 142,
    postsCount: 38,
    datingActive: false,
    datingAge: 31,
    datingLookingFor: 'שיחות אקטואליה וחדשות',
    isDiscoverable: true,
    isOnline: true,
    verified: true,
    occupation: 'עורך דסק ומבזקים',
    activityStatusHe: 'מעדכן מבזקי RSS עכשיו',
    is_system_profile: true,
    verticalTag: 'news_rss',
  },
  {
    uid: 'sim-disc-tabloids-maya',
    displayName: 'מאיה לוי · ביצה ורכילות',
    handle: '@maya_gossip',
    avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=MayaGossip',
    bio: 'כל מה שחם ברשת, מאחורי הקלעים של ההופעות, סלבס וטרנדים ויראליים.',
    city: 'תל אביב-יפו',
    topics: ['צהובונים ורכילות', 'חיי לילה', 'לייף סטייל וטיולים'],
    flowers: 215,
    postsCount: 54,
    datingActive: true,
    datingAge: 27,
    datingLookingFor: 'חברות ושיחה (לא רומנטי)',
    isDiscoverable: true,
    isOnline: true,
    verified: true,
    occupation: 'כתבת תרבות ובידור',
    activityStatusHe: 'מחוברת · מדברת על הטרנד של היום',
    is_system_profile: true,
    verticalTag: 'tabloids',
  },
  {
    uid: 'sim-disc-tech-ido',
    displayName: 'עידו ברק · AI וקוד',
    handle: '@ido_dev_il',
    avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=IdoDevIL',
    bio: 'מפתח פולסטאק, Cloudflare Workers, בינה מלאכותית וגאדג׳טים. פתוח להתייעצויות בצ׳אט!',
    city: 'הרצליה',
    topics: ['טכנולוגיה ו-AI', 'גיימינג', 'חדשות ו-RSS'],
    flowers: 184,
    postsCount: 41,
    datingActive: false,
    datingAge: 29,
    datingLookingFor: 'נטוורקינג והייטק',
    isDiscoverable: true,
    isOnline: true,
    verified: true,
    occupation: 'מהנדס תוכנה ו-AI',
    activityStatusHe: 'כותב סקירה על כלי AI חדשים',
    is_system_profile: true,
    verticalTag: 'tech',
  },
  {
    uid: 'sim-disc-dj-rotem',
    displayName: 'DJ רותם · אפרו-האוס וסטים',
    handle: '@dj_rotem_tlv',
    avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=DjRotemTlv',
    bio: 'משתף סטים חיים מאירועים בתל אביב ובקופנגן, המלצות טראקים וליינים לסופ״ש.',
    city: 'תל אביב-יפו',
    topics: ['DJ ומוזיקה', 'חיי לילה', 'לייף סטייל וטיולים'],
    flowers: 268,
    postsCount: 47,
    datingActive: true,
    datingAge: 28,
    datingLookingFor: 'שותפים לתחביבים',
    isDiscoverable: true,
    isOnline: true,
    verified: true,
    occupation: 'DJ ומפיק מוזיקלי',
    activityStatusHe: 'משדר פלייליסט שקיעה חי',
    is_system_profile: true,
    verticalTag: 'dj_music',
  },
  {
    uid: 'sim-disc-torah-yosef',
    displayName: 'הרב יוסף חדד · פרשה וחיזוק יומי',
    handle: '@rav_yosef_daily',
    avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=RavYosef',
    bio: 'שיעורי תורה קצרים ובהירים של 3 דקות, פרשת השבוע, מוסר והלכה יומית בגובה העיניים.',
    city: 'ירושלים',
    topics: ['שיעורי תורה ורוחניות', 'חדשות ו-RSS'],
    flowers: 312,
    postsCount: 63,
    datingActive: false,
    datingAge: 38,
    datingLookingFor: 'חברותא ושיעור יומי',
    isDiscoverable: true,
    isOnline: true,
    verified: true,
    occupation: 'מרצה ומנחה שיעורי תורה',
    activityStatusHe: 'העלה שיעור קצר לפרשת השבוע',
    is_system_profile: true,
    verticalTag: 'torah',
  },
  {
    uid: 'sim-disc-dating-shira',
    displayName: 'שירה גולד · מאמנת היכרויות וזוגיות',
    handle: '@shira_dating_coach',
    avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=ShiraCoach',
    bio: 'רילס קצרים על דייט ראשון, תקשורת בריאה ואיך לשבור את הקרח בלי מבוכה. מוזמנים לשאול בפרטי!',
    city: 'רמת גן',
    topics: ['רילס ומאמני היכרויות', 'לייף סטייל וטיולים'],
    flowers: 294,
    postsCount: 52,
    datingActive: true,
    datingAge: 32,
    datingLookingFor: 'חברות ושיחה (לא רומנטי)',
    isDiscoverable: true,
    isOnline: true,
    verified: true,
    occupation: 'מאמנת זוגיות ויוצרת רילס',
    activityStatusHe: 'עונה לשאלות דייטינג בצ׳אט הפתוח',
    is_system_profile: true,
    verticalTag: 'dating_reels',
  },
];

const NOW_ISO = new Date().toISOString();

export const INSTANT_DISCOVERY_FEED_POSTS: readonly PortalPost[] = [
  {
    id: 'disc-post-news-1',
    subsite: 'forum',
    title: 'מבזק בוקר RSS: שערי מט״ח, שוק ההון ועדכוני תחבורה ותעופה בישראל',
    body: 'סיכום מהיר של 3 הכותרות החשובות של הבוקר — תנודות הדולר והאירו, עדכוני טיסות בנתב״ג והמלצות הצרכנות החמות מהקהילה.\n\nhttps://www.calcalist.co.il',
    authorId: 'sim-disc-news-noam',
    authorName: 'נועם אברהמי · דסק חדשות',
    authorAvatar: 'https://api.dicebear.com/9.x/notionists/svg?seed=NoamPulse',
    category: 'חדשות ו-RSS',
    city: 'תל אביב-יפו',
    price: 0,
    imageUrl: '',
    pollOptions: [],
    isPublic: true,
    isAnonymous: false,
    likesCount: 47,
    commentsCount: 12,
    createdAt: NOW_ISO,
  },
  {
    id: 'disc-post-tabloids-1',
    subsite: 'meme',
    title: 'הביצה רותחת: ההופעה המפתיעה בפארק הירקון והסטורי שכולם מדברים עליו',
    body: 'מי עלה בהפתעה להדרן, איזה שיתוף פעולה מוזיקלי חדש נסגר מאחורי הקלעים, ומה התגובות הכי מצחיקות ברשת הבוקר? כנסו לדיון הפתוח!',
    authorId: 'sim-disc-tabloids-maya',
    authorName: 'מאיה לוי · ביצה ורכילות',
    authorAvatar: 'https://api.dicebear.com/9.x/notionists/svg?seed=MayaGossip',
    category: 'צהובונים ורכילות',
    city: 'תל אביב-יפו',
    price: 0,
    imageUrl: '',
    pollOptions: [],
    isPublic: true,
    isAnonymous: false,
    likesCount: 64,
    commentsCount: 23,
    createdAt: NOW_ISO,
  },
  {
    id: 'disc-post-tech-1',
    subsite: 'sector51',
    title: 'טכנולוגיה ו-AI: איך בונים אפליקציית Edge מהירה ב-0 עלות תשתית עם Cloudflare + AI',
    body: 'מדריך קצר ומעשי למפתחים וסקרנים: שילוב Workers + D1 + R2 עם מודלי AI מודרניים לתגובות תוך מילישניות.\n\nhttps://www.geektime.co.il',
    authorId: 'sim-disc-tech-ido',
    authorName: 'עידו ברק · AI וקוד',
    authorAvatar: 'https://api.dicebear.com/9.x/notionists/svg?seed=IdoDevIL',
    category: 'טכנולוגיה ו-AI',
    city: 'הרצליה',
    price: 0,
    imageUrl: '',
    pollOptions: [],
    isPublic: true,
    isAnonymous: false,
    likesCount: 81,
    commentsCount: 19,
    createdAt: NOW_ISO,
  },
  {
    id: 'disc-post-dj-1',
    subsite: 'nightlife',
    title: 'סט DJ לשקיעה: 45 דקות של Afro-House & Melodic Techno מליין הגג בתל אביב',
    body: 'הקלטתי את הסט המלא מהשקיעה האחרונה — מושלם לעבודה, נהיגה או חימום לפני יציאה. איזה טראק הכי תפס אתכם בדקה 18?\n\nhttps://soundcloud.com',
    authorId: 'sim-disc-dj-rotem',
    authorName: 'DJ רותם · אפרו-האוס וסטים',
    authorAvatar: 'https://api.dicebear.com/9.x/notionists/svg?seed=DjRotemTlv',
    category: 'DJ ומוזיקה',
    city: 'תל אביב-יפו',
    price: 0,
    imageUrl: '',
    pollOptions: [],
    isPublic: true,
    isAnonymous: false,
    likesCount: 93,
    commentsCount: 27,
    createdAt: NOW_ISO,
  },
  {
    id: 'disc-post-torah-1',
    subsite: 'ask',
    title: 'שיעור תורה קצר (3 דקות): סוד השלווה הפנימית מתוך פרשת השבוע',
    body: 'נקודה אחת מאירה מהפרשה ליום עמוס: איך להפוך לחץ יומיומי לעוגן של בהירות, הכרת הטוב וחיבור אמיתי. אפשר להאזין גם במדור סידור ותהילים בקריאה קולית!',
    authorId: 'sim-disc-torah-yosef',
    authorName: 'הרב יוסף חדד · פרשה וחיזוק יומי',
    authorAvatar: 'https://api.dicebear.com/9.x/notionists/svg?seed=RavYosef',
    category: 'שיעורי תורה ורוחניות',
    city: 'ירושלים',
    price: 0,
    imageUrl: '',
    pollOptions: [],
    isPublic: true,
    isAnonymous: false,
    likesCount: 118,
    commentsCount: 31,
    createdAt: NOW_ISO,
  },
  {
    id: 'disc-post-dating-1',
    subsite: 'ask',
    title: 'ריל מאמנת היכרויות: 3 משפטים שפותחים שיחה טבעית בדייט ראשון (בלי קלישאות)',
    body: 'במקום "במה אתה עובד?" — נסו שאלות שמעלות חיוך אמיתי וסקרנות. כתבו בתגובות (או בכינוי אנונימי!) מה משפט הפתיחה הכי טוב שעבד לכם לאחרונה.',
    authorId: 'sim-disc-dating-shira',
    authorName: 'שירה גולד · מאמנת היכרויות וזוגיות',
    authorAvatar: 'https://api.dicebear.com/9.x/notionists/svg?seed=ShiraCoach',
    category: 'רילס ומאמני היכרויות',
    city: 'רמת גן',
    price: 0,
    imageUrl: '',
    pollOptions: [],
    isPublic: true,
    isAnonymous: false,
    likesCount: 105,
    commentsCount: 34,
    createdAt: NOW_ISO,
  },
];

export function isDiscoverySystemProfileUid(uid: string): boolean {
  return SYSTEM_DISCOVERY_PROFILES.some((p) => p.uid === uid);
}

export function findDiscoverySystemProfile(uid: string): SystemCommunityProfile | undefined {
  return SYSTEM_DISCOVERY_PROFILES.find((p) => p.uid === uid);
}

export function buildDiscoverySystemReply(profile: SystemCommunityProfile, userMessage: string): string {
  const clean = userMessage.trim();
  switch (profile.verticalTag) {
    case 'news_rss':
      return clean.length > 4
        ? `היי! תודה שכתבת על "${clean.slice(0, 42)}". אעלה על זה עדכון מסודר בדסק ה-RSS והחדשות שלנו — תמיד מוזמן לשלוח עוד טיפים!`
        : 'אהלן! ברוך הבא לדסק החדשות וה-RSS. איזה תחום הכי מעניין אותך שנעקוב אחריו היום?';
    case 'tabloids':
      return clean.length > 4
        ? `וואו אהבתי שכתבת! לגבי "${clean.slice(0, 40)}" — לגמרי נושא חם לביצה היום. תישאר מחובר, עולה עוד פוסט בהמשך ✨`
        : 'היי! איזה כיף שקפצת לצ׳אט הפתוח — יש לך איזה רכילות חמה או שאלה על הטרנד של היום?';
    case 'tech':
      return clean.length > 4
        ? `אחלה שאלה! לגבי "${clean.slice(0, 42)}" — אני בודק את זה עכשיו ומשתף גם דוגמת קוד קצרה. על איזה סטאק אתה עובד היום?`
        : 'אהלן! ברוך הבא לחדר הטק וה-AI. בונה משהו מגניב עכשיו או מחפש המלצה לכלי חדש?';
    case 'dj_music':
      return clean.length > 4
        ? `אש!! 🔥 אהבתי את הווייב של "${clean.slice(0, 38)}". תכף מוסיף המלצה נוספת לסט של הסופ״ש — איזה סגנון אתה הכי שומע?`
        : 'היי! ברוך הבא למוזיקה ולסטים 🎧 רוצה המלצה לסט שקיעה או לליין טוב לסופ״ש?';
    case 'torah':
      return clean.length > 4
        ? `שלום וברכה! שמח מאוד שפנית לגבי "${clean.slice(0, 40)}". זו נקודה עמוקה ומאירה — אשמח להרחיב איתך ולשתף מקור קצר מהפרשה.`
        : 'שלום וברכה! איזה כיף שהצטרפת ל-chatfxp. תמיד מוזמן לשאול על פרשת השבוע, תפילה או רעיון טוב ליום.';
    case 'dating_reels':
      return clean.length > 4
        ? `איזה יופי ששיתפת! לגבי "${clean.slice(0, 40)}" — הטיפ הכי חזק שלי הוא להישאר סקרן ואותנטי. רוצה שנחשוב יחד על הודעת פתיחה טובה?`
        : 'היי! ברוך הבא לצ׳אט הפתוח 💬 יש לך שאלה על דייטים, פרופיל או שיחה ראשונה? דבר איתי חופשי!';
    default:
      return 'היי! איזה כיף שכתבת ב-chatfxp — הצ׳אט פתוח תמיד!';
  }
}

/**
 * Re-orders a list of posts so items matching the user's `preferred_topics` bubble to the top
 * while keeping every other post visible for rich multi-vertical discovery.
 */
export function sortPostsByPreferredTopics(
  posts: PortalPost[],
  preferredTopicIds: string[],
): PortalPost[] {
  if (!preferredTopicIds || preferredTopicIds.length === 0) return posts;
  const activeSpecs = ONBOARDING_DISCOVERY_TOPICS.filter((t) =>
    preferredTopicIds.includes(t.id),
  );
  if (activeSpecs.length === 0) return posts;

  const scorePost = (post: PortalPost): number => {
    const haystack = `${post.title} ${post.category} ${post.body}`.toLowerCase();
    let score = 0;
    for (const spec of activeSpecs) {
      if (spec.subsites.includes(post.subsite)) score += 3;
      if (spec.keywords.some((kw) => haystack.includes(kw.toLowerCase()))) score += 4;
    }
    return score;
  };

  return [...posts].sort((a, b) => scorePost(b) - scorePost(a));
}
