export type TrendingCategory = 'live' | 'comedy' | 'poker' | 'finance' | 'curiosity';

export type HomeFeedFilterPillId =
  | 'all'
  | 'hot'
  | 'standup'
  | 'israbuff'
  | 'finance'
  | 'curiosity';

export interface HomeFeedFilterPill {
  id: HomeFeedFilterPillId;
  label: string;
}

export const HOME_FEED_FILTER_PILLS: readonly HomeFeedFilterPill[] = [
  { id: 'all', label: 'הכל' },
  { id: 'hot', label: 'חם עכשיו' },
  { id: 'standup', label: 'סטנדאפ' },
  { id: 'israbuff', label: 'ישראבלוף' },
  { id: 'finance', label: 'כסף והשקעות' },
  { id: 'curiosity', label: 'סקרנות' },
] as const;

export interface TrendingMediaSource {
  id: string;
  title: string;
  room: string;
  roomId: string;
  category: TrendingCategory;
  channelId?: string;
  handle?: string;
  rssUrl?: string;
  fallbackVideoId: string;
  fallbackHeadline: string;
  discussionPrompt: string;
  pollOptions: [string, string];
  badgeLabel: string;
  weight: number;
}

export interface AggregatedTrendingItem {
  id: string;
  sourceId: string;
  title: string;
  channelName: string;
  room: string;
  roomId: string;
  category: TrendingCategory;
  videoId: string;
  thumbnailUrl: string;
  watchUrl: string;
  publishedAt: string;
  discussionPrompt: string;
  pollOptions: [string, string];
  badgeLabel: string;
  isLiveRss: boolean;
}

export interface GlobalIsraeliFeedPost {
  id: string;
  author: string;
  avatarColor: string;
  city: string;
  cityTag: string;
  room: string;
  roomId: string;
  category: TrendingCategory;
  title: string;
  excerpt: string;
  discussionPrompt: string;
  likes: number;
  comments: number;
  timeAgo: string;
  fallbackVideoId?: string;
}

export type HomeStreamEntry =
  | { kind: 'media'; item: AggregatedTrendingItem }
  | { kind: 'community'; post: GlobalIsraeliFeedPost };

const YOUTUBE_VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

export function isValidYoutubeVideoId(id: string | undefined | null): id is string {
  return typeof id === 'string' && YOUTUBE_VIDEO_ID_RE.test(id.trim());
}

export function getYoutubeThumbUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
}

export function getYoutubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}

/**
 * Unified Hebrew-only Trending Media Registry
 * Combines live hangout rooms, poker (ישראבלוף), stand-up & comedy,
 * non-political finance/tech, and curiosity shows into one clean source list.
 */
export const TRENDING_SOURCES: readonly TrendingMediaSource[] = [
  // Live & Hot Hangout Rooms
  {
    id: 'itzhaki-roof',
    title: 'בגג של יצחקי',
    room: 'בגג של יצחקי',
    roomId: 'itzhaki-roof',
    category: 'live',
    fallbackVideoId: 'jfKfPfyJRdk',
    fallbackHeadline: 'שידור לילה פתוח מהגג של יצחקי — מוזיקה, סיפורים וצחוקים',
    discussionPrompt: 'איזה שיר חייב להיכנס לפלייליסט של הגג הלילה?',
    pollOptions: ['קלאסיקות ישראליות', 'היפ הופ ואפרוביט'],
    badgeLabel: 'חדר חם',
    weight: 10,
  },
  {
    id: 'hakeves-live',
    title: 'הכבש לייב',
    room: 'הכבש לייב',
    roomId: 'hakeves-live',
    category: 'live',
    fallbackVideoId: '1eEQTw3f81U',
    fallbackHeadline: 'הכבש לייב — שידור חי עם אורחים, פאנצ׳ים ושיחות לילה',
    discussionPrompt: 'מה היה הרגע הכי מצחיק בלייב האחרון של הכבש?',
    pollOptions: ['הראיון הפתוח', 'שיחות הצופים'],
    badgeLabel: 'שידור חי',
    weight: 9,
  },
  {
    id: 'release-the-bear',
    title: 'לשחרר את הדוב',
    room: 'לשחרר את הדוב',
    roomId: 'release-the-bear',
    category: 'live',
    fallbackVideoId: 'kW7hDkZoY70',
    fallbackHeadline: 'לשחרר את הדוב — שיחת חברים בלי פילטרים על החיים',
    discussionPrompt: 'אם הייתם יושבים באולפן של הדוב — איזה סיפור הייתם זורקים לשולחן?',
    pollOptions: ['סיפור דייט הזוי', 'סיפור מהטיול הגדול'],
    badgeLabel: 'פודקאסט חבר׳ה',
    weight: 9,
  },
  {
    id: 'diburim-hot',
    title: 'דיבורים',
    room: 'דיבורים',
    roomId: 'diburim-hot',
    category: 'live',
    fallbackVideoId: 'CZZpzX1Cw6U',
    fallbackHeadline: 'דיבורים — החדר הראשי לכל מה שרץ ברשת עכשיו',
    discussionPrompt: 'מה הדבר הכי לא צפוי שקרה לכם השבוע?',
    pollOptions: ['הפתעה לטובה', 'פלוט טוויסט רציני'],
    badgeLabel: 'שיחות פתוחות',
    weight: 8,
  },

  // Poker & Viral Entertainment
  {
    id: 'israbuff-live',
    title: 'ישראבלוף',
    room: 'ישראבלוף',
    roomId: 'israbuff-live',
    category: 'poker',
    channelId: 'UCdtvnEb7TYizmvfFPBPYKtw',
    handle: '@ישראבלוף-לייב',
    rssUrl: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCdtvnEb7TYizmvfFPBPYKtw',
    fallbackVideoId: 'tsJEYqfOJKI',
    fallbackHeadline: 'ישראבלוף לייב — יד מטורפת על השולחן: אול-אין בריבר!',
    discussionPrompt: 'הייתם משלמים את הבלוף הזה או מקפלים?',
    pollOptions: ['משלם אול-אין!', 'מקפל ובורח'],
    badgeLabel: 'פוקר לייב',
    weight: 10,
  },

  // Stand-Up & Comedy
  {
    id: 'comedy-bar-tv',
    title: 'קומדי בר T.V',
    room: 'סטנדאפ וצחוקים',
    roomId: 'standup-laughs',
    category: 'comedy',
    channelId: 'UCVbCUgpl_9DA0iUsS_rkIbQ',
    handle: '@Comedy_Bar',
    rssUrl: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCVbCUgpl_9DA0iUsS_rkIbQ',
    fallbackVideoId: '1eEQTw3f81U',
    fallbackHeadline: 'קומדי בר T.V — קטעי סטנדאפ חמים מהבמה בתל אביב',
    discussionPrompt: 'איזה סטנדאפיסט מקומדי בר תמיד גורם לכם לבכות מצחוק?',
    pollOptions: ['אלתורים עם הקהל', 'סט כתוב חד'],
    badgeLabel: 'סטנדאפ',
    weight: 9,
  },
  {
    id: 'stand-up-factory',
    title: 'Stand up Factory',
    room: 'סטנדאפ וצחוקים',
    roomId: 'standup-laughs',
    category: 'comedy',
    channelId: 'UCkUoCQS3XwTAXy-9s7InvdQ',
    rssUrl: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCkUoCQS3XwTAXy-9s7InvdQ',
    fallbackVideoId: 'kW7hDkZoY70',
    fallbackHeadline: 'Stand up Factory — פאנצ׳ים חדשים על זוגיות, דייטים ושגרת היום',
    discussionPrompt: 'איזו בדיחת דייטים הכי פגעה בול במציאות שלכם?',
    pollOptions: ['דייט ראשון בתל אביב', 'הודעות בוואטסאפ'],
    badgeLabel: 'סטנדאפ',
    weight: 8,
  },
  {
    id: 'yohay-sponder',
    title: 'Yohay Sponder',
    room: 'סטנדאפ וצחוקים',
    roomId: 'standup-laughs',
    category: 'comedy',
    handle: '@Dr.Sponder',
    fallbackVideoId: 'CZZpzX1Cw6U',
    fallbackHeadline: 'Yohay Sponder — הומור ישראלי בינלאומי בין תל אביב לניו יורק',
    discussionPrompt: 'אוהבים את ספונדר יותר בעברית בארץ או באנגלית בחו״ל?',
    pollOptions: ['בעברית בארץ', 'באנגלית לקהל בחו״ל'],
    badgeLabel: 'סטנדאפ בינלאומי',
    weight: 8,
  },
  {
    id: 'israel-stand-up',
    title: 'Israel Stand Up',
    room: 'סטנדאפ וצחוקים',
    roomId: 'standup-laughs',
    category: 'comedy',
    handle: '@stand_up_israel',
    fallbackVideoId: 'CZZpzX1Cw6U',
    fallbackHeadline: 'Israel Stand Up — לקט רגעים ויראליים מהופעות ברחבי הארץ',
    discussionPrompt: 'הולכים לסטנדאפ בשורה ראשונה או מתחבאים מאחורה?',
    pollOptions: ['שורה ראשונה בלי פחד', 'שורה אחרונה בשקט'],
    badgeLabel: 'סטנדאפ',
    weight: 7,
  },
  {
    id: 'ben-ben-baruch-mojo',
    title: "המוג'ו של בן בן ברוך",
    room: 'סטנדאפ וצחוקים',
    roomId: 'standup-laughs',
    category: 'comedy',
    fallbackVideoId: '1eEQTw3f81U',
    fallbackHeadline: "המוג'ו של בן בן ברוך — שיחה קלילה, הומור ואנרגיה טובה",
    discussionPrompt: "איזה אורח הכי אהבתם אצל בן בן ברוך במוג'ו?",
    pollOptions: ['סטנדאפיסטים', 'מוזיקאים ויוצרים'],
    badgeLabel: 'פודקאסט קומדיה',
    weight: 7,
  },
  {
    id: 'tzur-veyaakobi',
    title: 'צור ויעקבי',
    room: 'סטנדאפ וצחוקים',
    roomId: 'standup-laughs',
    category: 'comedy',
    fallbackVideoId: 'kW7hDkZoY70',
    fallbackHeadline: 'צור ויעקבי — שיחות חברים קורעות מצחוק על החיים עצמם',
    discussionPrompt: 'מתי אתם שומעים צור ויעקבי — בנהיגה בפקקים או באימון?',
    pollOptions: ['בפקקים בדרך', 'באימון או הליכה'],
    badgeLabel: 'פודקאסט קומדיה',
    weight: 7,
  },
  {
    id: 'behind-every-laugh',
    title: 'מאחורי כל צחוק',
    room: 'סטנדאפ וצחוקים',
    roomId: 'standup-laughs',
    category: 'comedy',
    fallbackVideoId: '1eEQTw3f81U',
    fallbackHeadline: 'מאחורי כל צחוק — הצצה למאחורי הקלעים של עולם הסטנדאפ הישראלי',
    discussionPrompt: 'מה יותר קשה לדעתכם — לכתוב בדיחה חדשה או להחזיק קהל קר?',
    pollOptions: ['להחזיק קהל קר', 'לכתוב חומר חדש'],
    badgeLabel: 'מאחורי הקלעים',
    weight: 6,
  },
  {
    id: 'hakatzavia',
    title: 'הקצבייה',
    room: 'סטנדאפ וצחוקים',
    roomId: 'standup-laughs',
    category: 'comedy',
    fallbackVideoId: 'CZZpzX1Cw6U',
    fallbackHeadline: 'הקצבייה — רוסטים חדים והומור בלי צנזורה מיותרת',
    discussionPrompt: 'הייתם מסכימים לשבת בכיסא של הקצבייה לערב אחד?',
    pollOptions: ['זורם לגמרי', 'מעדיף לצפות מהבית'],
    badgeLabel: 'קומדיה',
    weight: 6,
  },
  {
    id: 'liel-eli-podcast',
    title: 'ליאל אלי הפודקאסט',
    room: 'דיבורים',
    roomId: 'diburim-hot',
    category: 'comedy',
    fallbackVideoId: 'kW7hDkZoY70',
    fallbackHeadline: 'ליאל אלי הפודקאסט — סיפורי רשת, דייטים וצחוקים בלי הפסקה',
    discussionPrompt: 'איזה נושא מליאל אלי הכי עשה לכם וייב השבוע?',
    pollOptions: ['סיפורי דייטים', 'מאחורי הקלעים של הרשת'],
    badgeLabel: 'פודקאסט ויראלי',
    weight: 7,
  },

  // Non-Political Finance & Tech
  {
    id: 'hayot-kis',
    title: 'חיות כיס',
    room: 'השקעות וכסף',
    roomId: 'investments-money',
    category: 'finance',
    channelId: 'UC_HwfTAcjBESKZRJq6BTCpg',
    rssUrl: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC_HwfTAcjBESKZRJq6BTCpg',
    fallbackVideoId: 'jfKfPfyJRdk',
    fallbackHeadline: 'חיות כיס — איך הכסף שלנו באמת עובד בחיי היומיום',
    discussionPrompt: 'איזה פרק של חיות כיס גרם לכם לשנות הרגל כלכלי?',
    pollOptions: ['חיסכון ופנסיה', 'הוצאות יומיומיות'],
    badgeLabel: 'כלכלה בגובה העיניים',
    weight: 9,
  },
  {
    id: 'osim-heshbon',
    title: 'עושים חשבון',
    room: 'השקעות וכסף',
    roomId: 'investments-money',
    category: 'finance',
    fallbackVideoId: 'jfKfPfyJRdk',
    fallbackHeadline: 'עושים חשבון — בדיקות צרכנות חכמות וטיפים לחיסכון אמיתי',
    discussionPrompt: 'על איזו הוצאה חודשית אתם לא מוותרים בחיים?',
    pollOptions: ['קפה ומסעדות', 'חופשות וטיסות'],
    badgeLabel: 'צרכנות חכמה',
    weight: 7,
  },
  {
    id: 'investing-beginners',
    title: 'השקעות למתחילים',
    room: 'השקעות וכסף',
    roomId: 'investments-money',
    category: 'finance',
    fallbackVideoId: 'jfKfPfyJRdk',
    fallbackHeadline: 'השקעות למתחילים — S&P 500, ריבית דריבית והדרך לתיק ראשון',
    discussionPrompt: 'מה ההשקעה הראשונה שעשיתם בחיים — מדדים, מניות או פיקדון?',
    pollOptions: ['מדדים פסיביים (S&P)', 'מניות נבחרות / קריפטו'],
    badgeLabel: 'השקעות',
    weight: 8,
  },
  {
    id: 'yeda-shave-kesef',
    title: 'ידע שווה כסף',
    room: 'השקעות וכסף',
    roomId: 'investments-money',
    category: 'finance',
    fallbackVideoId: 'jfKfPfyJRdk',
    fallbackHeadline: 'ידע שווה כסף — התנהלות פיננסית לצעירים, משכורות וצמיחה אישית',
    discussionPrompt: 'כמה אחוז מהמשכורת אתם מצליחים לשים בצד בחודש טוב?',
    pollOptions: ['מעל 20%', 'מתמקד בלעבור את החודש'],
    badgeLabel: 'כסף וקריירה',
    weight: 7,
  },
  {
    id: 'investor-360-live',
    title: 'אינווסטור 360 לייב',
    room: 'השקעות וכסף',
    roomId: 'investments-money',
    category: 'finance',
    fallbackVideoId: 'jfKfPfyJRdk',
    fallbackHeadline: 'אינווסטור 360 לייב — שוק ההון, נדל״ן וטכנולוגיה בגובה העיניים',
    discussionPrompt: 'איפה הייתם שמים 50 אלף ש״ח פנויים ל-5 שנים קדימה?',
    pollOptions: ['שוק ההון', 'קרן חירום / נדל״ן'],
    badgeLabel: 'שוק ההון',
    weight: 8,
  },

  // Curiosity & Fun Facts
  {
    id: 'hatshuva',
    title: 'התשובה',
    room: 'סקרנות וידע',
    roomId: 'curiosity-hub',
    category: 'curiosity',
    channelId: 'UC_HwfTAcjBESKZRJq6BTCpg',
    rssUrl: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC_HwfTAcjBESKZRJq6BTCpg',
    fallbackVideoId: 'jfKfPfyJRdk',
    fallbackHeadline: 'התשובה עם דורון פישלר — עובדות מפתיעות שמשנות את הדרך שחושבים',
    discussionPrompt: 'איזו עובדה מטורפת שלמדתם לאחרונה עדיין תקועה לכם בראש?',
    pollOptions: ['מדע וחלל', 'היסטוריה מוזרה'],
    badgeLabel: 'סקרנות',
    weight: 9,
  },
  {
    id: 'ma-yesh-beze',
    title: 'מה יש בזה',
    room: 'סקרנות וידע',
    roomId: 'curiosity-hub',
    category: 'curiosity',
    fallbackVideoId: 'kW7hDkZoY70',
    fallbackHeadline: 'מה יש בזה — סיפורים מטורפים מהעולם שקשה להאמין שהם אמיתיים',
    discussionPrompt: 'איזה סיפור הזוי ששמעתם נשמע כמו תסריט של סרט אבל קרה באמת?',
    pollOptions: ['תעלומות והיסטוריה', 'דמויות בלתי נשכחות'],
    badgeLabel: 'סיפורים מטורפים',
    weight: 8,
  },
  {
    id: 'shir-ehad',
    title: 'שיר אחד',
    room: 'סקרנות וידע',
    roomId: 'curiosity-hub',
    category: 'curiosity',
    channelId: 'UC_HwfTAcjBESKZRJq6BTCpg',
    rssUrl: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC_HwfTAcjBESKZRJq6BTCpg',
    fallbackVideoId: 'jfKfPfyJRdk',
    fallbackHeadline: 'שיר אחד — הסיפור האמיתי מאחורי השירים שכולנו גדלנו עליהם',
    discussionPrompt: 'על איזה שיר ישראלי הייתם מתים לשמוע פרק של שיר אחד?',
    pollOptions: ['רוק ישראלי של ה-90', 'פופ וים תיכוני עכשווי'],
    badgeLabel: 'מוזיקה וסיפורים',
    weight: 8,
  },
] as const;

export const GLOBAL_ISRAELI_FEED_POSTS: readonly GlobalIsraeliFeedPost[] = [
  {
    id: 'global-la-01',
    author: 'נועה מלוס אנג׳לס',
    avatarColor: '#f97316',
    city: 'לוס אנג׳לס',
    cityTag: 'לוס אנג׳לס • וואלי',
    room: 'דיבורים',
    roomId: 'diburim-hot',
    category: 'live',
    title: 'מי מארגן ערב סטנדאפ או בירה בוואלי בחמישי?',
    excerpt: 'נחתתי בלוס אנג׳לס לפני חודשיים ומתגעגעת לאווירה של ערב חמישי עם חבר׳ה ישראלים.',
    discussionPrompt: 'איפה המקום הכי שווה לישראלים בלוס אנג׳לס בסופ״ש?',
    likes: 48,
    comments: 19,
    timeAgo: 'לפני 14 דק׳',
    fallbackVideoId: 'CZZpzX1Cw6U',
  },
  {
    id: 'global-nyc-02',
    author: 'עידו ממנהטן',
    avatarColor: '#2563eb',
    city: 'ניו יורק',
    cityTag: 'ניו יורק • סוהו',
    room: 'סטנדאפ וצחוקים',
    roomId: 'standup-laughs',
    category: 'comedy',
    title: 'יוחאי ספונדר מפוצץ אולמות בניו יורק — מי בא להופעה הבאה?',
    excerpt: 'הקהל פה עף על ההומור הישראלי, יש לנו קבוצה של 6 חבר׳ה שמתארגנת למופע הקרוב.',
    discussionPrompt: 'איזה סטנדאפיסט ישראלי הכי בא לכם שיגיע להופיע בחו״ל?',
    likes: 73,
    comments: 27,
    timeAgo: 'לפני 32 דק׳',
    fallbackVideoId: 'CZZpzX1Cw6U',
  },
  {
    id: 'global-london-03',
    author: 'דניאל מלונדון',
    avatarColor: '#7c3aed',
    city: 'לונדון',
    cityTag: 'לונדון • שורדיץ׳',
    room: 'השקעות וכסף',
    roomId: 'investments-money',
    category: 'finance',
    title: 'ישראלים בהייטק בלונדון — איך אתם מנהלים השקעות בין הארץ לאנגליה?',
    excerpt: 'שמעתי את הפרק האחרון של חיות כיס וזה פתח לי דיון מטורף עם החבר׳ה פה על ISA מול תיק בארץ.',
    discussionPrompt: 'השקעה במדדים עולמיים או נדל״ן מקומי — מה מנצח אצלכם?',
    likes: 61,
    comments: 24,
    timeAgo: 'לפני שעה',
    fallbackVideoId: 'jfKfPfyJRdk',
  },
  {
    id: 'global-berlin-04',
    author: 'תמר מברלין',
    avatarColor: '#059669',
    city: 'ברלין',
    cityTag: 'ברלין • מיטה',
    room: 'סקרנות וידע',
    roomId: 'curiosity-hub',
    category: 'curiosity',
    title: 'שומעת "התשובה" ו"שיר אחד" בטיול בוקר בברלין — תנו המלצות לפרקים',
    excerpt: 'כל הליכה לאורך הנהר נהיית יותר כיפית עם פרק טוב בעברית באוזניות. מה הפרק הכי טוב ששמעתם השנה?',
    discussionPrompt: 'איזה פודקאסט ישראלי אתם שומעים בכל נסיעה ארוכה?',
    likes: 54,
    comments: 22,
    timeAgo: 'לפני שעה',
    fallbackVideoId: 'jfKfPfyJRdk',
  },
  {
    id: 'global-thailand-05',
    author: 'אור מקופנגן',
    avatarColor: '#0ea5e9',
    city: 'תאילנד',
    cityTag: 'תאילנד • קופנגן',
    room: 'ישראבלוף',
    roomId: 'israbuff-live',
    category: 'poker',
    title: 'ערב פוקר ידידותי על החוף בקופנגן — מי על האי השבוע?',
    excerpt: 'צפינו ביחד ביד האחרונה של ישראבלוף וישר פתחנו שולחן של 8 ישראלים ליד השקיעה.',
    discussionPrompt: 'הייתם משלמים את הבלוף הזה או מקפלים?',
    likes: 92,
    comments: 35,
    timeAgo: 'לפני 22 דק׳',
    fallbackVideoId: 'tsJEYqfOJKI',
  },
  {
    id: 'global-tlv-06',
    author: 'שחר מתל אביב',
    avatarColor: '#e11d48',
    city: 'תל אביב',
    cityTag: 'תל אביב • פלורנטין',
    room: 'בגג של יצחקי',
    roomId: 'itzhaki-roof',
    category: 'live',
    title: 'פלייליסט לילה לגג בתל אביב — זרקו פה 3 שירים שחייבים להתנגן',
    excerpt: 'החבר׳ה עולים לגג ב-22:00 וצריכים וייב מושלם של ערב קיץ עם בריזה מהים.',
    discussionPrompt: 'מה שיר הפתיחה המושלם לערב על הגג?',
    likes: 66,
    comments: 31,
    timeAgo: 'לפני 40 דק׳',
    fallbackVideoId: 'jfKfPfyJRdk',
  },
] as const;

export function findTrendingSourceById(sourceId: string): TrendingMediaSource | undefined {
  return TRENDING_SOURCES.find((src) => src.id === sourceId);
}

export function buildFallbackTrendingItems(category?: TrendingCategory): AggregatedTrendingItem[] {
  const now = Date.now();
  return TRENDING_SOURCES.filter((src) => !category || src.category === category).map((src, idx) => ({
    id: `fallback-${src.id}`,
    sourceId: src.id,
    title: src.fallbackHeadline,
    channelName: src.title,
    room: src.room,
    roomId: src.roomId,
    category: src.category,
    videoId: src.fallbackVideoId,
    thumbnailUrl: getYoutubeThumbUrl(src.fallbackVideoId),
    watchUrl: getYoutubeWatchUrl(src.fallbackVideoId),
    publishedAt: new Date(now - idx * 36 * 60 * 1000).toISOString(),
    discussionPrompt: src.discussionPrompt,
    pollOptions: src.pollOptions,
    badgeLabel: src.badgeLabel,
    isLiveRss: false,
  }));
}

interface WorkerTrendingResponseItem {
  id?: string;
  sourceId?: string;
  title?: string;
  channelName?: string;
  room?: string;
  roomId?: string;
  category?: string;
  videoId?: string;
  thumbnailUrl?: string;
  watchUrl?: string;
  publishedAt?: string;
  discussionPrompt?: string;
}

function normalizeWorkerItem(raw: WorkerTrendingResponseItem): AggregatedTrendingItem | null {
  if (!raw || !isValidYoutubeVideoId(raw.videoId)) return null;
  const matchedSource =
    (raw.sourceId ? findTrendingSourceById(raw.sourceId) : undefined) ||
    TRENDING_SOURCES.find((src) => src.room === raw.room || src.title === raw.channelName);

  const category: TrendingCategory =
    raw.category === 'live' ||
    raw.category === 'comedy' ||
    raw.category === 'poker' ||
    raw.category === 'finance' ||
    raw.category === 'curiosity'
      ? raw.category
      : matchedSource?.category ?? 'live';

  const cleanTitle = (raw.title || matchedSource?.fallbackHeadline || '').trim();
  if (!cleanTitle) return null;

  return {
    id: raw.id || `rss-${raw.videoId}`,
    sourceId: matchedSource?.id || raw.sourceId || `rss-${raw.videoId}`,
    title: cleanTitle,
    channelName: (raw.channelName || matchedSource?.title || 'ערוץ נבחר').trim(),
    room: (raw.room || matchedSource?.room || 'דיבורים').trim(),
    roomId: raw.roomId || matchedSource?.roomId || 'diburim-hot',
    category,
    videoId: raw.videoId.trim(),
    thumbnailUrl: getYoutubeThumbUrl(raw.videoId.trim()),
    watchUrl: getYoutubeWatchUrl(raw.videoId.trim()),
    publishedAt: raw.publishedAt || new Date().toISOString(),
    discussionPrompt:
      raw.discussionPrompt ||
      matchedSource?.discussionPrompt ||
      'מה דעתכם על הקטע הזה? שתפו בחדר!',
    pollOptions: matchedSource?.pollOptions ?? ['אהבתי ממש 🔥', 'אפשר יותר טוב'],
    badgeLabel: matchedSource?.badgeLabel ?? 'חדש ברשת',
    isLiveRss: true,
  };
}

let cachedTrendingItems: { fetchedAt: number; items: AggregatedTrendingItem[] } | null = null;
const CLIENT_CACHE_TTL_MS = 10 * 60 * 1000;

/**
 * Fetches live RSS entries from `/api/trending-media` (Cloudflare Worker edge cache)
 * and merges them seamlessly with curated `TRENDING_SOURCES` fallback items so the feed
 * is instantaneous, resilient, and never empty.
 */
export async function fetchAggregatedTrendingMedia(options?: {
  category?: TrendingCategory;
  room?: string;
  forceRefresh?: boolean;
  signal?: AbortSignal;
}): Promise<AggregatedTrendingItem[]> {
  const { category, room, forceRefresh = false, signal } = options ?? {};

  const applyFilter = (items: AggregatedTrendingItem[]) =>
    items.filter((item) => {
      if (category && item.category !== category) return false;
      if (room && item.room !== room && item.roomId !== room) return false;
      return true;
    });

  if (
    !forceRefresh &&
    cachedTrendingItems &&
    Date.now() - cachedTrendingItems.fetchedAt < CLIENT_CACHE_TTL_MS
  ) {
    return applyFilter(cachedTrendingItems.items);
  }

  const fallbacks = buildFallbackTrendingItems();

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 3200);
    const onExternalAbort = () => controller.abort();
    signal?.addEventListener('abort', onExternalAbort, { once: true });

    try {
      const response = await fetch('/api/trending-media', {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        return applyFilter(fallbacks);
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return applyFilter(fallbacks);
      }

      const payload = (await response.json()) as { items?: WorkerTrendingResponseItem[] };
      const liveItems = Array.isArray(payload.items)
        ? payload.items
            .map(normalizeWorkerItem)
            .filter((item): item is AggregatedTrendingItem => item !== null)
        : [];

      if (liveItems.length === 0) {
        return applyFilter(fallbacks);
      }

      // Deduplicate by videoId & keep live RSS items ahead of fallbacks for the same source
      const seenVideos = new Set<string>();
      const coveredSources = new Set<string>();
      const merged: AggregatedTrendingItem[] = [];

      for (const live of liveItems) {
        if (seenVideos.has(live.videoId)) continue;
        seenVideos.add(live.videoId);
        coveredSources.add(live.sourceId);
        merged.push(live);
      }

      for (const fb of fallbacks) {
        if (coveredSources.has(fb.sourceId)) continue;
        merged.push(fb);
      }

      cachedTrendingItems = { fetchedAt: Date.now(), items: merged };
      return applyFilter(merged);
    } finally {
      window.clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onExternalAbort);
    }
  } catch {
    return applyFilter(fallbacks);
  }
}

function seededRandom(seed: number): () => number {
  let state = (seed | 0) || 1337;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function matchesHomeFilter(
  category: TrendingCategory,
  sourceIdOrRoomId: string,
  filterId: HomeFeedFilterPillId
): boolean {
  switch (filterId) {
    case 'all':
      return true;
    case 'hot':
      return category === 'live' || category === 'poker' || sourceIdOrRoomId === 'itzhaki-roof';
    case 'standup':
      return category === 'comedy';
    case 'israbuff':
      return category === 'poker' || sourceIdOrRoomId === 'israbuff-live';
    case 'finance':
      return category === 'finance';
    case 'curiosity':
      return category === 'curiosity';
  }
}

/**
 * Weighted shuffle that interleaves trending video/podcast cards with
 * Global Israeli community posts (LA, NYC, London, Berlin, Thailand, Tel Aviv)
 * so every refresh feels lively and organic.
 */
export function buildShuffledHomeStream(options: {
  mediaItems: AggregatedTrendingItem[];
  communityPosts?: readonly GlobalIsraeliFeedPost[];
  filterId: HomeFeedFilterPillId;
  seed: number;
  limit?: number;
}): HomeStreamEntry[] {
  const {
    mediaItems,
    communityPosts = GLOBAL_ISRAELI_FEED_POSTS,
    filterId,
    seed,
    limit = 14,
  } = options;
  const rand = seededRandom(seed);

  const filteredMedia = mediaItems.filter((item) =>
    matchesHomeFilter(item.category, item.sourceId, filterId)
  );
  const filteredPosts = communityPosts.filter((post) =>
    matchesHomeFilter(post.category, post.roomId, filterId)
  );

  const weightedMedia = filteredMedia
    .map((item) => {
      const srcWeight = findTrendingSourceById(item.sourceId)?.weight ?? 7;
      const liveBoost = item.isLiveRss ? 3 : 0;
      const score = (srcWeight + liveBoost) * (0.65 + rand() * 0.7);
      return { item, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);

  const shuffledPosts = [...(filteredPosts ?? [])]
    .map((post) => ({ post, score: rand() }))
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.post);

  const stream: HomeStreamEntry[] = [];
  let mediaIdx = 0;
  let postIdx = 0;

  while (
    stream.length < limit &&
    (mediaIdx < weightedMedia.length || postIdx < shuffledPosts.length)
  ) {
    // 2 media cards, then 1 Global Israeli community post
    for (let i = 0; i < 2 && mediaIdx < weightedMedia.length && stream.length < limit; i++) {
      stream.push({ kind: 'media', item: weightedMedia[mediaIdx++] });
    }
    if (postIdx < shuffledPosts.length && stream.length < limit) {
      stream.push({ kind: 'community', post: shuffledPosts[postIdx++] });
    }
  }

  return stream;
}
