import memeBannerImg from '../assets/images/feat_memes_comedy_1797249774593.webp';
import nightlifeBannerImg from '../assets/images/feat_music_nightlife_1797249788629.webp';
import stageBannerImg from '../assets/images/banner_stage_literature_1797438177504.webp';
import forumsBannerImg from '../assets/images/feat_community_forums_1797249775510.webp';
import { GENERATED_ASSETS, type SubsiteId } from '../types/portal';

export interface FeaturedHotRoom {
  id: string;
  titleHe: string;
  subtitleHe: string;
  liveHookHe: string;
  pulseTone: 'red' | 'gold';
  previewAvatars: readonly string[];
  tagHe: string;
  activeNow: number;
  accentHex: string;
  targetSubsite: SubsiteId;
  categoryHe: string;
  promptTitleHe: string;
  promptBodyHe: string;
}

export interface FastFeedPollItem {
  id: string;
  roomTitleHe: string;
  questionHe: string;
  accentHex: string;
  options: readonly { id: string; labelHe: string; baseVotes: number }[];
}

export interface FastFeedMemeItem {
  id: string;
  roomTitleHe: string;
  authorName: string;
  authorAvatar: string;
  authorCity: string;
  captionHe: string;
  punchlineHe: string;
  imageUrl: string;
  likesBase: number;
  minutesAgo: number;
  accentHex: string;
}

export interface FastFeedQuoteItem {
  id: string;
  roomTitleHe: string;
  authorName: string;
  authorAvatar: string;
  authorCity: string;
  quoteHe: string;
  tagHe: string;
  agreeBase: number;
  spicyBase: number;
  minutesAgo: number;
  accentHex: string;
}

export interface StarterCommunityPost {
  id: string;
  roomId: string;
  roomTitleHe: string;
  authorName: string;
  authorCity: string;
  titleHe: string;
  bodyHe: string;
  likesCount: number;
  commentsCount: number;
  minutesAgo: number;
  accentHex: string;
  discussionPromptHe: string;
}

export interface CuratedComedyPodcastCard {
  id: string;
  channelNameHe: string;
  brandTagHe: string;
  titleHe: string;
  summaryHe: string;
  durationLabelHe: string;
  kind: 'standup' | 'podcast';
  youtubeId?: string;
  watchUrl: string;
  thumbnailUrl: string;
  fallbackImageUrl: string;
  accentHex: string;
  roomTitleHe: string;
  discussionTitleHe: string;
  discussionBodyHe: string;
}

export const FEATURED_HOT_ROOMS: readonly FeaturedHotRoom[] = [
  {
    id: 'room-gag-itzhaki',
    titleHe: 'בגג של יצחקי',
    subtitleHe: 'שיחות גג מאוחרות, פאנצ׳ים וסיפורי לילה',
    liveHookHe: 'הקטע על הטיסות בחגים שבר את כולם 😂',
    pulseTone: 'gold',
    previewAvatars: [GENERATED_ASSETS.avatarNoa, GENERATED_ASSETS.avatarOmer, GENERATED_ASSETS.avatarLihi],
    tagHe: 'חם עכשיו',
    activeNow: 64,
    accentHex: '#f59e0b',
    targetSubsite: 'forum',
    categoryHe: 'דיבורים',
    promptTitleHe: 'בגג של יצחקי: מה הסיפור הכי הזוי שקרה לכם השבוע?',
    promptBodyHe: 'זורקים נושא חדש לגג — שתפו רגע מצחיק, פאנץ׳ טוב או שיחת לילה ששווה לפתוח עליה אשכול.',
  },
  {
    id: 'room-hakeves-live',
    titleHe: 'הכבש לייב',
    subtitleHe: 'שידור חי, קטעים ויראליים וצחוקים עם הקהל',
    liveHookHe: 'לייב עכשיו: הסיפור מהסופר בדקה ה-14 🔥',
    pulseTone: 'red',
    previewAvatars: [GENERATED_ASSETS.avatarDj, GENERATED_ASSETS.avatarMaya, GENERATED_ASSETS.avatarYuval],
    tagHe: 'לייב',
    activeNow: 52,
    accentHex: '#ef4444',
    targetSubsite: 'forum',
    categoryHe: 'דיבורים',
    promptTitleHe: 'הכבש לייב: איזה קטע הרג אתכם מצחוק היום?',
    promptBodyHe: 'פותחים שולחן בהכבש לייב — תזרקו קישור, ציטוט או רגע שחייבים לראות.',
  },
  {
    id: 'room-diburim',
    titleHe: 'דיבורים',
    subtitleHe: 'כל מה שכולם מדברים עליו בארץ ובמוקדים בעולם',
    liveHookHe: 'סביח או שווארמה כשנוחתים בנתב״ג? 🥙',
    pulseTone: 'red',
    previewAvatars: [GENERATED_ASSETS.avatarRotem, GENERATED_ASSETS.avatarTomer, GENERATED_ASSETS.avatarArtist],
    tagHe: 'הכי פעיל',
    activeNow: 89,
    accentHex: '#0ea5e9',
    targetSubsite: 'forum',
    categoryHe: 'דיבורים',
    promptTitleHe: 'דיבורים: מה על השולחן שלכם הערב?',
    promptBodyHe: 'מהארץ ועד ניו יורק, ברלין ותאילנד — פותחים שיחה חופשית על כל מה שמעניין עכשיו.',
  },
  {
    id: 'room-standup-laughs',
    titleHe: 'סטנדאפ וצחוקים',
    subtitleHe: 'קומדי בר, סטנדאפ פקטורי, מימים והופעות קרובות',
    liveHookHe: 'שורה ראשונה בסטנדאפ פקטורי חטפה 😂',
    pulseTone: 'gold',
    previewAvatars: [GENERATED_ASSETS.avatarGamer, GENERATED_ASSETS.avatarNoa, GENERATED_ASSETS.avatarBabyleeAlon],
    tagHe: 'סטנדאפ',
    activeNow: 73,
    accentHex: '#a855f7',
    targetSubsite: 'meme',
    categoryHe: 'צחוקים',
    promptTitleHe: 'סטנדאפ וצחוקים: מי הסטנדאפיסט שהכי פוגע בול עכשיו?',
    promptBodyHe: 'הופעה שהייתם בה לאחרונה, פאנץ׳ שלא יוצא מהראש או המלצה למופע סופ״ש — זרקו כאן.',
  },
  {
    id: 'room-release-bear',
    titleHe: 'לשחרר את הדוב',
    subtitleHe: 'פודקאסט, אלתורים והומור ישראלי נקי מפוליטיקה',
    liveHookHe: 'הפרק הכי טוב לפקק של איילון בבוקר 🎧',
    pulseTone: 'gold',
    previewAvatars: [GENERATED_ASSETS.avatarCoder, GENERATED_ASSETS.avatarYuval, GENERATED_ASSETS.avatarMaya],
    tagHe: 'פודקאסט',
    activeNow: 47,
    accentHex: '#10b981',
    targetSubsite: 'forum',
    categoryHe: 'דיבורים',
    promptTitleHe: 'לשחרר את הדוב: איזה פרק חובה לשמוע בנסיעה?',
    promptBodyHe: 'מחפשים פרקים מומלצים וקטעים חזקים — מה הפרק שהכי הפיל אתכם מצחוק?',
  },
  {
    id: 'room-investments-money',
    titleHe: 'השקעות וכסף',
    subtitleHe: 'שוק ההון, קריירה, משכנתא וטיפים פרקטיים לכיס',
    liveHookHe: 'חתך דמי ניהול בחצי בשיחה של 5 דק׳ 💰',
    pulseTone: 'gold',
    previewAvatars: [GENERATED_ASSETS.avatarTomer, GENERATED_ASSETS.avatarOmer, GENERATED_ASSETS.avatarShlishYael],
    tagHe: 'פיננסים',
    activeNow: 41,
    accentHex: '#0f766e',
    targetSubsite: 'forum',
    categoryHe: 'עבודה והייטק',
    promptTitleHe: 'השקעות וכסף: איזה מהלך פיננסי אחד הכי השתלם לכם השנה?',
    promptBodyHe: 'בלי ייעוץ פורמלי — רק ניסיון מהשטח, קרנות, עמלות, חיסכון ושדרוג שכר.',
  },
];

export const FAST_FEED_POLLS: readonly FastFeedPollItem[] = [
  {
    id: 'fast-poll-natbag-food',
    roomTitleHe: 'דיבורים · הצבעה מהירה',
    questionHe: 'נוחתים בנתב״ג אחרי חודש בחו״ל — מה התחנה הראשונה?',
    accentHex: '#f59e0b',
    options: [
      { id: 'shawarma', labelHe: 'שווארמה בלאפה עם עמבה', baseVotes: 84 },
      { id: 'sabich', labelHe: 'סביח מפוצץ על הבוקר', baseVotes: 61 },
      { id: 'coffee', labelHe: 'אייס קפה ובורקס חם', baseVotes: 47 },
      { id: 'home', labelHe: 'ישר לאוכל של הבית', baseVotes: 53 },
    ],
  },
  {
    id: 'fast-poll-thursday-night',
    roomTitleHe: 'חיי לילה · סקר חמישי',
    questionHe: 'חמישי ב-22:30 — לאן הווייב לוקח אתכם הערב?',
    accentHex: '#ef4444',
    options: [
      { id: 'standup', labelHe: 'מופע סטנדאפ וצחוקים', baseVotes: 72 },
      { id: 'rooftop', labelHe: 'דרינק ברופטופ או בר שכונתי', baseVotes: 68 },
      { id: 'beach', labelHe: 'ים, גיטרה ובריזה לילית', baseVotes: 44 },
      { id: 'chill', labelHe: 'ספה, סדרה ופיצה חמה', baseVotes: 59 },
    ],
  },
];

export const FAST_FEED_MEMES: readonly FastFeedMemeItem[] = [
  {
    id: 'fast-meme-friday-code',
    roomTitleHe: 'מימים וצחוקים',
    authorName: 'רועי נתניה',
    authorAvatar: GENERATED_ASSETS.avatarGamer,
    authorCity: 'תל אביב',
    captionHe: 'כשאתה אומר "אני יוצא בעוד 5 דקות" אבל עדיין לא נכנסת למקלחת',
    punchlineHe: 'הגרסה הישראלית של "אני כבר ברחוב שלך" בזמן שאתה רק מחפש את המפתחות 😂',
    imageUrl: GENERATED_ASSETS.memeCat,
    likesBase: 148,
    minutesAgo: 14,
    accentHex: '#a855f7',
  },
  {
    id: 'fast-meme-nightlife-vibe',
    roomTitleHe: 'חיי לילה ומוזיקה',
    authorName: 'ליהי לוי',
    authorAvatar: GENERATED_ASSETS.avatarLihi,
    authorCity: 'תל אביב',
    captionHe: 'אמרנו "רק דרינק אחד קליל וחוזרים מוקדם" — השעה 03:40 והדיג׳יי בדיוק פתח סט חדש',
    punchlineHe: 'מישהו באמת אי פעם עמד בהבטחה של דרינק אחד בחמישי?',
    imageUrl: GENERATED_ASSETS.nightlifeTlvClub,
    likesBase: 112,
    minutesAgo: 31,
    accentHex: '#ec4899',
  },
];

export const FAST_FEED_QUOTES: readonly FastFeedQuoteItem[] = [
  {
    id: 'fast-quote-hot-take-1',
    roomTitleHe: 'ציטוט חם מהגג',
    authorName: 'נועה מזרחי',
    authorAvatar: GENERATED_ASSETS.avatarNoa,
    authorCity: 'תל אביב',
    quoteHe: 'דעה לא פופולרית: הודעה קולית מעל 45 שניות צריכה להגיע עם סיכום נקודות בכתב.',
    tagHe: 'דעה חמה',
    agreeBase: 194,
    spicyBase: 37,
    minutesAgo: 9,
    accentHex: '#f59e0b',
  },
  {
    id: 'fast-quote-hot-take-2',
    roomTitleHe: 'מחשבת לילה',
    authorName: 'עומר שדה',
    authorAvatar: GENERATED_ASSETS.avatarOmer,
    authorCity: 'רמת גן',
    quoteHe: 'הרגע הכי טוב ביום זה השקט של 23:30 כשכולם נרגעים, שמים מוזיקה טובה ומתחילות השיחות הכי אמיתיות.',
    tagHe: 'וייב לילה',
    agreeBase: 136,
    spicyBase: 19,
    minutesAgo: 26,
    accentHex: '#10b981',
  },
];

export const STARTER_COMMUNITY_POSTS: readonly StarterCommunityPost[] = [
  {
    id: 'seed-post-gag-1',
    roomId: 'room-gag-itzhaki',
    roomTitleHe: 'בגג של יצחקי',
    authorName: 'עידן לוי',
    authorCity: 'תל אביב',
    titleHe: 'מישהו היה אתמול במופע לילה בתל אביב? יצאנו עם דמעות מצחוק',
    bodyHe: 'הקהל בשורה הראשונה נתן חצי מהחומר של הערב. ספרו איפה הייתה ההופעה הכי טובה שראיתם החודש — קומדי בר, סטנדאפ פקטורי או מרתף קטן?',
    likesCount: 38,
    commentsCount: 14,
    minutesAgo: 18,
    accentHex: '#f59e0b',
    discussionPromptHe: 'שתפו המלצה להופעת סטנדאפ קרובה או רגע מצחיק ממופע שהייתם בו.',
  },
  {
    id: 'seed-post-diburim-2',
    roomId: 'room-diburim',
    roomTitleHe: 'דיבורים',
    authorName: 'נועה מזרחי',
    authorCity: 'לוס אנג׳לס',
    titleHe: 'ישראלים בחו״ל ובארץ — מה הדבר הראשון שאתם אוכלים כשנוחתים בנתב״ג?',
    bodyHe: 'אצלנו בלוס אנג׳לס יש ויכוח קשוח בין סביח על הבוקר, שווארמה בלאפה או ישר לקפה שכונתי עם מאפה חם. איפה אתם נופלים?',
    likesCount: 54,
    commentsCount: 27,
    minutesAgo: 42,
    accentHex: '#0ea5e9',
    discussionPromptHe: 'מה התחנה הראשונה שלכם בארץ אחרי טיסה ארוכה?',
  },
  {
    id: 'seed-post-money-3',
    roomId: 'room-investments-money',
    roomTitleHe: 'השקעות וכסף',
    authorName: 'תומר ברק',
    authorCity: 'רמת גן',
    titleHe: 'בדיקת דופק 2026: איך אתם מחלקים את החיסכון החודשי בין מדד, מזומן וקריירה?',
    bodyHe: 'עברתי השבוע על כל דמי הניהול בפנסיה ובהשתלמות וחסכתי אלפי שקלים לשנה בשיחת טלפון אחת. איזה טיפ פיננסי קטן עשה לכם הכי הרבה הבדל?',
    likesCount: 46,
    commentsCount: 19,
    minutesAgo: 75,
    accentHex: '#0f766e',
    discussionPromptHe: 'שתפו טיפ פרקטי אחד שעזר לכם לחסוך או לייעל את ההשקעות.',
  },
  {
    id: 'seed-post-keves-4',
    roomId: 'room-hakeves-live',
    roomTitleHe: 'הכבש לייב',
    authorName: 'שירן כהן',
    authorCity: 'חיפה',
    titleHe: 'פלייליסט לילה להכבש לייב: איזה שיר ישראלי מקפיץ כל חדר תוך 10 שניות?',
    bodyHe: 'מכינים רשימה לחמישי בערב — מחפשים קלאסיקות שכולם צועקים את הפזמון שלהן וגם דברים חדשים שנתפסים באוזן.',
    likesCount: 31,
    commentsCount: 16,
    minutesAgo: 110,
    accentHex: '#ef4444',
    discussionPromptHe: 'זרקו שיר אחד שחייב להיכנס לפלייליסט הערב של החבר׳ה.',
  },
  {
    id: 'seed-post-bear-5',
    roomId: 'room-release-bear',
    roomTitleHe: 'לשחרר את הדוב',
    authorName: 'גיא הראל',
    authorCity: 'ברלין',
    titleHe: 'המלצות לפודקאסטים בעברית נטו לכיף וצחוקים — בלי חדשות ובלי פוליטיקה',
    bodyHe: 'בא לי שעה ביום של נסיעה ברכבת עם אוזניות וצחוק אמיתי. חוץ מלשחרר את הדוב ובגג של יצחקי, מה עוד רץ אצלכם קבוע?',
    likesCount: 49,
    commentsCount: 22,
    minutesAgo: 145,
    accentHex: '#10b981',
    discussionPromptHe: 'איזה פודקאסט קומדיה או סיפורים בעברית אתם שומעים השבוע?',
  },
  {
    id: 'seed-post-standup-6',
    roomId: 'room-standup-laughs',
    roomTitleHe: 'סטנדאפ וצחוקים',
    authorName: 'דנה אברהמי',
    authorCity: 'ניו יורק',
    titleHe: 'הייתי בהופעה של ישראלי בחו״ל והקהל המקומי לא האמין לאילתורים עם השורה הראשונה',
    bodyHe: 'אין על הומור ישראלי על במה — שנייה אחת שואלים מישהו מאיפה הוא ותוך חצי דקה כל האולם מכיר את כל המשפחה שלו.',
    likesCount: 42,
    commentsCount: 11,
    minutesAgo: 195,
    accentHex: '#a855f7',
    discussionPromptHe: 'מה האלתור הכי טוב שראיתם על במה או ביוטיוב לאחרונה?',
  },
];

export const CURATED_COMEDY_PODCAST_CARDS: readonly CuratedComedyPodcastCard[] = [
  {
    id: 'yt-comedy-bar',
    channelNameHe: 'קומדי בר · Comedy Bar',
    brandTagHe: 'סטנדאפ יוטיוב',
    titleHe: 'קומדי בר: לקט קטעי במה חמים מהמועדון הכי ותיק בתל אביב',
    summaryHe: 'אילתורים חדים עם הקהל, סיפורי זוגיות ויומיום ישראלי — ישר מהבמה של הקומדי בר.',
    durationLabelHe: 'קטעי במה · יוטיוב',
    kind: 'standup',
    youtubeId: '1eEQTw3f81U',
    watchUrl: 'https://www.youtube.com/watch?v=1eEQTw3f81U',
    thumbnailUrl: 'https://i.ytimg.com/vi/1eEQTw3f81U/hqdefault.jpg',
    fallbackImageUrl: memeBannerImg,
    accentHex: '#a855f7',
    roomTitleHe: 'סטנדאפ וצחוקים',
    discussionTitleHe: 'קומדי בר: מה הקטע שהכי קרע אתכם מהמועדון?',
    discussionBodyHe: 'צופים בקטע של קומדי בר ופותחים דיון — מי הסטנדאפיסט שאתם הכי אוהבים לראות שם?\n\nלצפייה: https://www.youtube.com/watch?v=1eEQTw3f81U',
  },
  {
    id: 'yt-standup-factory',
    channelNameHe: 'סטנדאפ פקטורי · Stand up Factory',
    brandTagHe: 'סטנדאפ יוטיוב',
    titleHe: 'סטנדאפ פקטורי: לילה של פאנצ׳ים, אלתורים וצחוק בלי פילטרים',
    summaryHe: 'מיטב האמנים שעולים ערב-ערב בדרום תל אביב עם קטעי אלתור מול הקהל.',
    durationLabelHe: 'סטנדאפ מלא · יוטיוב',
    kind: 'standup',
    youtubeId: 'kW7hDkZoY70',
    watchUrl: 'https://www.youtube.com/watch?v=kW7hDkZoY70',
    thumbnailUrl: 'https://i.ytimg.com/vi/kW7hDkZoY70/hqdefault.jpg',
    fallbackImageUrl: nightlifeBannerImg,
    accentHex: '#f97316',
    roomTitleHe: 'סטנדאפ וצחוקים',
    discussionTitleHe: 'סטנדאפ פקטורי: מי הייתם רוצים לראות על הבמה בחמישי?',
    discussionBodyHe: 'הקטע מבית סטנדאפ פקטורי עלה אצלנו בפיד — תנו המלצה לסטנדאפיסטים שחובה להכיר.\n\nלצפייה: https://www.youtube.com/watch?v=kW7hDkZoY70',
  },
  {
    id: 'yt-yohay-sponder',
    channelNameHe: 'יוחאי ספונדר · Yohay Sponder',
    brandTagHe: 'סטנדאפ בינלאומי',
    titleHe: 'יוחאי ספונדר: קטעי קהל בארץ ובעולם על הבדלי תרבות והומור ישראלי',
    summaryHe: 'שיחות קהל חדות, אנגלית-עברית שזורמת בטבעיות והרבה הומור עצמי שובר קרח.',
    durationLabelHe: 'ערוץ רשמי · יוטיוב',
    kind: 'standup',
    watchUrl: 'https://www.youtube.com/@YohaySponder',
    thumbnailUrl: memeBannerImg,
    fallbackImageUrl: memeBannerImg,
    accentHex: '#eab308',
    roomTitleHe: 'סטנדאפ וצחוקים',
    discussionTitleHe: 'יוחאי ספונדר: איזה קטע קהל שלו הכי הצחיק אתכם?',
    discussionBodyHe: 'מההופעות בתל אביב ועד במות בניו יורק ולונדון — איזה קטע של יוחאי ספונדר שלחתם לחברים?\n\nלצפייה: https://www.youtube.com/@YohaySponder',
  },
  {
    id: 'yt-israel-standup',
    channelNameHe: 'סטנדאפ ישראל · Israel Stand Up',
    brandTagHe: 'סטנדאפ יוטיוב',
    titleHe: 'סטנדאפ ישראל: שחר חסון ומיטב רגעי הצחוק של הבמה הישראלית',
    summaryHe: 'מופע קצב גבוה עם חיקויים, סיפורי בית ואינטראקציה בלתי פוסקת עם השורה הראשונה.',
    durationLabelHe: 'קטע נבחר · יוטיוב',
    kind: 'standup',
    youtubeId: 'CZZpzX1Cw6U',
    watchUrl: 'https://www.youtube.com/watch?v=CZZpzX1Cw6U',
    thumbnailUrl: 'https://i.ytimg.com/vi/CZZpzX1Cw6U/hqdefault.jpg',
    fallbackImageUrl: stageBannerImg,
    accentHex: '#0ea5e9',
    roomTitleHe: 'סטנדאפ וצחוקים',
    discussionTitleHe: 'סטנדאפ ישראל: מה הפאנץ׳ הקלאסי שתמיד עובד עליכם?',
    discussionBodyHe: 'נזכרים בקטעים הכי טובים של סטנדאפ ישראל — שתפו את הקטע שתמיד משפר לכם את המצב רוח.\n\nלצפייה: https://www.youtube.com/watch?v=CZZpzX1Cw6U',
  },
  {
    id: 'yt-podcast-bear',
    channelNameHe: 'לשחרר את הדוב',
    brandTagHe: 'פודקאסט קומדיה',
    titleHe: 'לשחרר את הדוב: פרקים מצחיקים של דב נבון ונדב פרישמן — אפס פוליטיקה',
    summaryHe: 'סיפורים קטנים מהיומיום, נוירוזות ישראליות מוכרות וכימיה קומית שמרגיעה כל פקק.',
    durationLabelHe: 'פודקאסט · יוטיוב',
    kind: 'podcast',
    watchUrl:
      'https://www.youtube.com/results?search_query=%D7%9C%D7%A9%D7%97%D7%A8%D7%A8+%D7%90%D7%AA+%D7%94%D7%93%D7%95%D7%91+%D7%A4%D7%95%D7%93%D7%A7%D7%90%D7%A1%D7%98',
    thumbnailUrl: nightlifeBannerImg,
    fallbackImageUrl: nightlifeBannerImg,
    accentHex: '#10b981',
    roomTitleHe: 'לשחרר את הדוב',
    discussionTitleHe: 'לשחרר את הדוב: על איזה פרק אתם ממליצים למאזינים חדשים?',
    discussionBodyHe: 'אוספים את הפרקים הכי מצחיקים של לשחרר את הדוב — איזה סיפור שלהם נשאר אצלכם בראש?\n\nלחיפוש הפרקים: https://www.youtube.com/results?search_query=%D7%9C%D7%A9%D7%97%D7%A8%D7%A8+%D7%90%D7%AA+%D7%94%D7%93%D7%95%D7%91+%D7%A4%D7%95%D7%93%D7%A7%D7%90%D7%A1%D7%98',
  },
  {
    id: 'yt-podcast-gag-itzhaki',
    channelNameHe: 'בגג של יצחקי',
    brandTagHe: 'פודקאסט ושיחות לילה',
    titleHe: 'בגג של יצחקי: שיחות גג פתוחות עם אורחים, הומור וסיפורים מהחיים',
    summaryHe: 'אווירת גג תל אביבית רגועה, שיחות קלילות על מוזיקה, קומדיה, דייטים וחיים — בלי כותרות כבדות.',
    durationLabelHe: 'פודקאסט · יוטיוב',
    kind: 'podcast',
    watchUrl:
      'https://www.youtube.com/results?search_query=%D7%91%D7%92%D7%92+%D7%A9%D7%9C+%D7%99%D7%A6%D7%97%D7%A7%D7%99',
    thumbnailUrl: forumsBannerImg,
    fallbackImageUrl: forumsBannerImg,
    accentHex: '#f59e0b',
    roomTitleHe: 'בגג של יצחקי',
    discussionTitleHe: 'בגג של יצחקי: איזה אורח הכי אהבתם לשמוע על הגג?',
    discussionBodyHe: 'פותחים דיון לחדר בגג של יצחקי — מי האורח שהכי הפתיע אתכם ואיזה פרק מומלץ?\n\nלפרקים ביוטיוב: https://www.youtube.com/results?search_query=%D7%91%D7%92%D7%92+%D7%A9%D7%9C+%D7%99%D7%A6%D7%97%D7%A7%D7%99',
  },
];

export interface RoomVideoClip {
  id: string;
  roomId: string;
  youtubeId: string;
  titleHe: string;
  channelHe: string;
  kindLabelHe: string;
  durationHe: string;
  watchUrl: string;
  fallbackThumbUrl: string;
  youtubeChannelKey?: string;
}

export interface RoomSeedComment {
  id: string;
  authorName: string;
  authorCity: string;
  textHe: string;
  timeLabelHe: string;
  likes: number;
  isMine?: boolean;
}

export const ROOM_FEATURED_VIDEOS: Record<string, RoomVideoClip> = {
  'room-gag-itzhaki': {
    id: 'clip-gag-itzhaki',
    roomId: 'room-gag-itzhaki',
    youtubeId: '1eEQTw3f81U',
    titleHe: 'בגג של יצחקי · שיחת לילה, אלתורים וצחוקים מהבמה התל אביבית',
    channelHe: 'קומדי בר · בגג של יצחקי',
    kindLabelHe: 'פרק / קטע אחרון',
    durationHe: 'קטע מלא · יוטיוב',
    watchUrl: 'https://www.youtube.com/watch?v=1eEQTw3f81U',
    fallbackThumbUrl: forumsBannerImg,
    youtubeChannelKey: 'comedy-bar',
  },
  'room-hakeves-live': {
    id: 'clip-hakeves-live',
    roomId: 'room-hakeves-live',
    youtubeId: 'kW7hDkZoY70',
    titleHe: 'הכבש לייב · קטע במה חי, תגובות מהקהל והומור בלי פילטרים',
    channelHe: 'הכבש לייב · סטנדאפ פקטורי',
    kindLabelHe: 'שידור / ריל אחרון',
    durationHe: 'קטע חי · יוטיוב',
    watchUrl: 'https://www.youtube.com/watch?v=kW7hDkZoY70',
    fallbackThumbUrl: nightlifeBannerImg,
    youtubeChannelKey: 'standup-factory',
  },
  'room-release-bear': {
    id: 'clip-release-bear',
    roomId: 'room-release-bear',
    youtubeId: 'CZZpzX1Cw6U',
    titleHe: 'לשחרר את הדוב · קטע קומדיה וסיפורי יומיום נקי מפוליטיקה',
    channelHe: 'סטנדאפ ישראל · לשחרר את הדוב',
    kindLabelHe: 'פרק מומלץ',
    durationHe: 'קטע נבחר · יוטיוב',
    watchUrl: 'https://www.youtube.com/watch?v=CZZpzX1Cw6U',
    fallbackThumbUrl: stageBannerImg,
    youtubeChannelKey: 'shahar-new',
  },
  'room-diburim': {
    id: 'clip-diburim',
    roomId: 'room-diburim',
    youtubeId: '1eEQTw3f81U',
    titleHe: 'דיבורים · מה הקטע שכולם שולחים היום בקבוצות של החבר׳ה?',
    channelHe: 'קומדי בר · שיחות חבר׳ה',
    kindLabelHe: 'ריל חם בחדר',
    durationHe: 'קטע נבחר · יוטיוב',
    watchUrl: 'https://www.youtube.com/watch?v=1eEQTw3f81U',
    fallbackThumbUrl: memeBannerImg,
    youtubeChannelKey: 'comedy-bar',
  },
  'room-standup-laughs': {
    id: 'clip-standup-laughs',
    roomId: 'room-standup-laughs',
    youtubeId: 'kW7hDkZoY70',
    titleHe: 'סטנדאפ וצחוקים · סטנדאפ פקטורי, קומדי בר ויוחאי ספונדר בלקט אחד',
    channelHe: 'סטנדאפ פקטורי · Comedy Bar',
    kindLabelHe: 'סטנדאפ אחרון',
    durationHe: 'קטע במה · יוטיוב',
    watchUrl: 'https://www.youtube.com/watch?v=kW7hDkZoY70',
    fallbackThumbUrl: memeBannerImg,
    youtubeChannelKey: 'standup-factory',
  },
  'room-investments-money': {
    id: 'clip-investments-money',
    roomId: 'room-investments-money',
    youtubeId: 'jfKfPfyJRdk',
    titleHe: 'השקעות וכסף · פוקוס שוק ההון, קריירה ושיחות כסף חכמות',
    channelHe: 'ערוץ הפוקוס והפיננסים',
    kindLabelHe: 'שידור פוקוס',
    durationHe: 'שידור חי · יוטיוב',
    watchUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    fallbackThumbUrl: forumsBannerImg,
  },
};

export const ROOM_SEED_COMMENTS: Record<string, readonly RoomSeedComment[]> = {
  'room-gag-itzhaki': [
    {
      id: 'c-gag-1',
      authorName: 'עידן לוי',
      authorCity: 'תל אביב',
      textHe: 'הפרק האחרון בגג היה מטורף — הקטע על הטיסות בחגים הרג אותי 😂',
      timeLabelHe: 'לפני 8 דק׳',
      likes: 7,
    },
    {
      id: 'c-gag-2',
      authorName: 'נועה מזרחי',
      authorCity: 'רמת גן',
      textHe: 'מישהו יודע מתי ההופעה הבאה של אסף יצחקי במרכז? רוצים לסגור שולחן לחמישי.',
      timeLabelHe: 'לפני 21 דק׳',
      likes: 5,
    },
    {
      id: 'c-gag-3',
      authorName: 'רועי כץ',
      authorCity: 'לונדון',
      textHe: 'שומע מלונדון בדרך הביתה, הכי מרגיש כמו לשבת עם חברים בתל אביב.',
      timeLabelHe: 'לפני 44 דק׳',
      likes: 11,
    },
  ],
  'room-hakeves-live': [
    {
      id: 'c-keves-1',
      authorName: 'דור אברהם',
      authorCity: 'תל אביב',
      textHe: 'הכימיה שלהם בלייב פשוט לא נגמרת, כל שנייה צחוקים אחרים 🔥',
      timeLabelHe: 'לפני 6 דק׳',
      likes: 9,
    },
    {
      id: 'c-keves-2',
      authorName: 'שירן כהן',
      authorCity: 'חיפה',
      textHe: 'איזה קטע מהשידור האחרון הכי שבר אתכם? אצלי הסיפור מהסופר בדקה ה-14.',
      timeLabelHe: 'לפני 19 דק׳',
      likes: 4,
    },
    {
      id: 'c-keves-3',
      authorName: 'אביב שמש',
      authorCity: 'ברלין',
      textHe: 'מישהו ער עכשיו בחדר? זרקו שיר ישראלי טוב להרים את הערב.',
      timeLabelHe: 'לפני 35 דק׳',
      likes: 6,
    },
  ],
  'room-release-bear': [
    {
      id: 'c-bear-1',
      authorName: 'גיא הראל',
      authorCity: 'ברלין',
      textHe: 'דב נבון ונדב פרישמן זה הטיפול הכי זול ויעיל שיש בפקק בבוקר.',
      timeLabelHe: 'לפני 12 דק׳',
      likes: 13,
    },
    {
      id: 'c-bear-2',
      authorName: 'דנה אברהמי',
      authorCity: 'ניו יורק',
      textHe: 'יש המלצה לעוד פודקאסטים קלילים בעברית בלי שום פוליטיקה? צמא לחדשים!',
      timeLabelHe: 'לפני 29 דק׳',
      likes: 8,
    },
    {
      id: 'c-bear-3',
      authorName: 'אורן גל',
      authorCity: 'תל אביב',
      textHe: 'תנסו גם את אמירם וחברים טובים ונו מה עכשיו — שניהם אש לנסיעות.',
      timeLabelHe: 'לפני 52 דק׳',
      likes: 6,
    },
  ],
  'room-diburim': [
    {
      id: 'c-dib-1',
      authorName: 'לירון בר',
      authorCity: 'תל אביב',
      textHe: 'ערב טוב לחבר׳ה! איפה אתם עכשיו ומה התוכניות לסופ״ש?',
      timeLabelHe: 'לפני 4 דק׳',
      likes: 10,
    },
    {
      id: 'c-dib-2',
      authorName: 'טל סבן',
      authorCity: 'לוס אנג׳לס',
      textHe: 'אצלנו בוקר עם אייס קפה, מתגעגעים לבורקס חם של שישי בבוקר.',
      timeLabelHe: 'לפני 16 דק׳',
      likes: 8,
    },
    {
      id: 'c-dib-3',
      authorName: 'הדר נאור',
      authorCity: 'תאילנד',
      textHe: 'בקופנגן שקיעה מטורפת עכשיו — אם מישהו פה באזור תגידו שלום!',
      timeLabelHe: 'לפני 33 דק׳',
      likes: 14,
    },
  ],
  'room-standup-laughs': [
    {
      id: 'c-st-1',
      authorName: 'אלון ממן',
      authorCity: 'חיפה',
      textHe: 'היינו אתמול בסטנדאפ פקטורי — שורה ראשונה קיבלה טיפול מלא 😂',
      timeLabelHe: 'לפני 9 דק׳',
      likes: 12,
    },
    {
      id: 'c-st-2',
      authorName: 'מיכל רז',
      authorCity: 'תל אביב',
      textHe: 'ראיתם את הקטע החדש של יוחאי ספונדר מול קהל בחו״ל? גאוני.',
      timeLabelHe: 'לפני 24 דק׳',
      likes: 9,
    },
    {
      id: 'c-st-3',
      authorName: 'יוני שטרן',
      authorCity: 'ניו יורק',
      textHe: 'קומדי בר ושחר חסון תמיד עובדים כשצריך להשתחרר אחרי יום ארוך.',
      timeLabelHe: 'לפני 47 דק׳',
      likes: 7,
    },
  ],
  'room-investments-money': [
    {
      id: 'c-mon-1',
      authorName: 'תומר ברק',
      authorCity: 'רמת גן',
      textHe: 'בדקתי היום דמי ניהול בקרן ההשתלמות וחתכתי אותם בחצי בשיחה של 5 דקות.',
      timeLabelHe: 'לפני 11 דק׳',
      likes: 15,
    },
    {
      id: 'c-mon-2',
      authorName: 'קרן דוידי',
      authorCity: 'תל אביב',
      textHe: 'מישהו כאן משלב בין מדד עולמי למזומן צמוד ריבית? איך אתם מחלקים?',
      timeLabelHe: 'לפני 27 דק׳',
      likes: 6,
    },
    {
      id: 'c-mon-3',
      authorName: 'נדב אילן',
      authorCity: 'לונדון',
      textHe: 'טיפ זהב: תמיד להשוות עמלות המרת מט״ח לפני שמעבירים כסף בין הארץ לחו״ל.',
      timeLabelHe: 'לפני 58 דק׳',
      likes: 11,
    },
  ],
};

export function findHotRoomByIdOrTitle(idOrTitle?: string | null): FeaturedHotRoom {
  if (idOrTitle) {
    const clean = idOrTitle.trim();
    const match = FEATURED_HOT_ROOMS.find(
      (r) => r.id === clean || r.titleHe === clean || r.categoryHe === clean,
    );
    if (match) return match;
  }
  return FEATURED_HOT_ROOMS[0];
}

export function getDefaultRoomVideo(roomId: string): RoomVideoClip {
  return ROOM_FEATURED_VIDEOS[roomId] || ROOM_FEATURED_VIDEOS['room-diburim'];
}

export function getRoomSeedComments(roomId: string): readonly RoomSeedComment[] {
  return ROOM_SEED_COMMENTS[roomId] || ROOM_SEED_COMMENTS['room-diburim'];
}

const roomMediaCache = new Map<string, RoomVideoClip>();

function extractYoutubeIdFromString(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const m =
    trimmed.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/) ||
    null;
  return m ? m[1] : null;
}

/**
 * Lightweight frontend helper that fetches the latest matching episode/clip
 * from `/api/trending-media` (and optionally `/api/audio/youtube-feed` if configured),
 * falling back seamlessly to curated up-to-date YouTube embeds per room.
 */
export async function fetchLatestRoomMedia(
  roomId: string,
  signal?: AbortSignal,
): Promise<RoomVideoClip> {
  const cached = roomMediaCache.get(roomId);
  if (cached) return cached;

  const fallback = getDefaultRoomVideo(roomId);

  // 1. Primary: /api/trending-media?room=<roomId>
  try {
    const res = await fetch(`/api/trending-media?room=${encodeURIComponent(roomId)}`, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = (await res.json()) as Record<string, unknown>;
      const candidate =
        (Array.isArray(data.items) ? (data.items[0] as Record<string, unknown> | undefined) : null) ||
        (data.item as Record<string, unknown> | undefined) ||
        data;
      const ytId =
        extractYoutubeIdFromString(candidate?.youtubeId as string | undefined) ||
        extractYoutubeIdFromString(candidate?.videoId as string | undefined) ||
        extractYoutubeIdFromString(candidate?.url as string | undefined) ||
        extractYoutubeIdFromString(candidate?.watchUrl as string | undefined);
      if (ytId) {
        const resolved: RoomVideoClip = {
          ...fallback,
          id: `live-${roomId}-${ytId}`,
          youtubeId: ytId,
          titleHe:
            (typeof candidate?.titleHe === 'string' && candidate.titleHe.trim()) ||
            (typeof candidate?.title === 'string' && candidate.title.trim()) ||
            fallback.titleHe,
          channelHe:
            (typeof candidate?.channelHe === 'string' && candidate.channelHe.trim()) ||
            (typeof candidate?.channel === 'string' && candidate.channel.trim()) ||
            fallback.channelHe,
          watchUrl: `https://www.youtube.com/watch?v=${ytId}`,
        };
        roomMediaCache.set(roomId, resolved);
        return resolved;
      }
    }
  } catch {
    // Graceful fallback if /api/trending-media is unavailable or aborted
  }

  // 2. Secondary: existing live YouTube feed endpoint if the room maps to a channel key
  if (fallback.youtubeChannelKey && !signal?.aborted) {
    try {
      const res = await fetch(
        `/api/audio/youtube-feed?channel=${encodeURIComponent(fallback.youtubeChannelKey)}`,
        { signal, headers: { Accept: 'application/json' } },
      );
      if (res.ok) {
        const data = (await res.json()) as {
          items?: Array<{ videoId?: string; id?: string; title?: string; channelTitle?: string }>;
          videos?: Array<{ videoId?: string; id?: string; title?: string; channelTitle?: string }>;
        };
        const first = data.items?.[0] || data.videos?.[0];
        const ytId = extractYoutubeIdFromString(first?.videoId || first?.id);
        if (ytId) {
          const resolved: RoomVideoClip = {
            ...fallback,
            id: `ytfeed-${roomId}-${ytId}`,
            youtubeId: ytId,
            titleHe: first?.title?.trim() || fallback.titleHe,
            channelHe: first?.channelTitle?.trim() || fallback.channelHe,
            watchUrl: `https://www.youtube.com/watch?v=${ytId}`,
          };
          roomMediaCache.set(roomId, resolved);
          return resolved;
        }
      }
    } catch {
      // Fall through cleanly to curated fallback
    }
  }

  roomMediaCache.set(roomId, fallback);
  return fallback;
}

