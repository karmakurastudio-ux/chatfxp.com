/**
 * Daily Feed Nuggets ("רגעים ופינות יומיות") — Typed Daily Pack Schema & Rich Hebrew Local Fallback.
 *
 * Free-tier friendly architecture:
 * - Structured identically to a single daily cached JSON pack (`DailyNuggetsPack`) so the backend
 *   can later serve `/api/daily-nuggets.json` (1 fetch per day, cached in localStorage) with zero
 *   per-scroll API or AI calls.
 * - Includes 4–5 authentic, natural Hebrew entries per category so daily rotation and
 *   "הצג עוד כזה" / "הבא" feel genuinely rewarding right out of the box.
 */

export type DailyNuggetCategory =
  | 'history_20y'
  | 'guinness'
  | 'joke'
  | 'quote'
  | 'empowerment'
  | 'articulation'
  | 'fun_fact'
  | 'ways_1001'
  | 'quiz'
  | 'poll';

export type NuggetVoteOption = 'knew' | 'surprised';

export interface DailyNuggetBase {
  id: string;
  category: DailyNuggetCategory;
  /** Short natural Hebrew headline or lead-in */
  titleHe: string;
  /** Primary body copy */
  bodyHe: string;
  /** Optional subtle kicker or tag (rendered as unboxed metadata, never a pill stack) */
  metaHe?: string;
  /** Baseline social engagement numbers for warm community feel */
  baseLikes: number;
  baseKnewVotes: number;
  baseSurprisedVotes: number;
}

export interface History20YNugget extends DailyNuggetBase {
  category: 'history_20y';
  /** Optional MM-DD match if tied to a specific calendar day */
  monthDay?: string;
  /** 2nd concise nostalgic context line */
  recapLineHe: string;
  eraTagHe: string;
}

export interface GuinnessNugget extends DailyNuggetBase {
  category: 'guinness';
  recordValueHe: string;
  didYouKnowHe: string;
  locationOrYearHe: string;
}

export interface JokeNugget extends DailyNuggetBase {
  category: 'joke';
  setupHe: string;
  punchlineHe: string;
}

export interface QuoteNugget extends DailyNuggetBase {
  category: 'quote';
  quoteHe: string;
  authorHe: string;
  authorRoleHe?: string;
}

export interface EmpowermentNugget extends DailyNuggetBase {
  category: 'empowerment';
  tipHe: string;
  dailyChallengeHe: string;
  durationHintHe: string;
}

export interface ArticulationNugget extends DailyNuggetBase {
  category: 'articulation';
  lessonFocusHe: string;
  insteadOfHe: string;
  sayThisHe: string;
  whyItWorksHe: string;
}

export interface FunFactNugget extends DailyNuggetBase {
  category: 'fun_fact';
  topicHe: string;
  takeawayHe?: string;
}

export interface Ways1001Nugget extends DailyNuggetBase {
  category: 'ways_1001';
  seriesTitleHe: string;
  entryNumber: number;
  totalEntries: number;
  bonusTwistHe?: string;
}

export interface QuizNugget extends DailyNuggetBase {
  category: 'quiz';
  quizKind: 'multiple_choice' | 'quick_input';
  questionHe: string;
  /** For multiple_choice */
  options?: readonly { id: string; labelHe: string }[];
  /** Exact correct option id (for multiple_choice) or accepted normalized answers (for quick_input) */
  correctAnswer: string;
  acceptedInputs?: readonly string[];
  inputPlaceholderHe?: string;
  explanationHe: string;
  difficultyHe: 'קליל' | 'בינוני' | 'מאתגר';
}

export interface PollNugget extends DailyNuggetBase {
  category: 'poll';
  questionHe: string;
  options: readonly { id: string; labelHe: string; baseVotes: number }[];
}

export type DailyNuggetItem =
  | History20YNugget
  | GuinnessNugget
  | JokeNugget
  | QuoteNugget
  | EmpowermentNugget
  | ArticulationNugget
  | FunFactNugget
  | Ways1001Nugget
  | QuizNugget
  | PollNugget;

export interface DailyNuggetsPack {
  version: number;
  dateKey: string;
  source: 'local-fallback' | 'remote-cache';
  items: readonly DailyNuggetItem[];
}

export interface NuggetCategoryMeta {
  id: DailyNuggetCategory;
  labelHe: string;
  shortLabelHe: string;
  knewLabelHe: string;
  surprisedLabelHe: string;
}

export const NUGGET_CATEGORY_META: Record<DailyNuggetCategory, NuggetCategoryMeta> = {
  history_20y: {
    id: 'history_20y',
    labelHe: 'היום לפני 20 שנה',
    shortLabelHe: 'לפני 20 שנה',
    knewLabelHe: 'זכרתי את זה!',
    surprisedLabelHe: 'וואו, עבר כל כך הרבה',
  },
  guinness: {
    id: 'guinness',
    labelHe: 'שיא גינס מפתיע',
    shortLabelHe: 'שיא גינס',
    knewLabelHe: 'ידעתי!',
    surprisedLabelHe: 'הופתעתי!',
  },
  joke: {
    id: 'joke',
    labelHe: 'בדיחת היום',
    shortLabelHe: 'בדיחה',
    knewLabelHe: 'מכיר/ה',
    surprisedLabelHe: 'הצחיק אותי!',
  },
  quote: {
    id: 'quote',
    labelHe: 'ציטוט חוכמה',
    shortLabelHe: 'ציטוט',
    knewLabelHe: 'מתחבר/ת',
    surprisedLabelHe: 'מדויק להיום',
  },
  empowerment: {
    id: 'empowerment',
    labelHe: 'העצמה עצמית',
    shortLabelHe: 'האתגר היומי',
    knewLabelHe: 'כבר מיישם/ת',
    surprisedLabelHe: 'אימצתי!',
  },
  articulation: {
    id: 'articulation',
    labelHe: 'קורס בזק לרהיטות',
    shortLabelHe: 'רהיטות',
    knewLabelHe: 'ידעתי!',
    surprisedLabelHe: 'טיפ זהב',
  },
  fun_fact: {
    id: 'fun_fact',
    labelHe: 'עובדה מפתיעה',
    shortLabelHe: 'עובדה',
    knewLabelHe: 'ידעתי!',
    surprisedLabelHe: 'הופתעתי!',
  },
  ways_1001: {
    id: 'ways_1001',
    labelHe: '1001 דרכים ל...',
    shortLabelHe: '1001 דרכים',
    knewLabelHe: 'בדיוק אני',
    surprisedLabelHe: 'רעיון גאוני',
  },
  quiz: {
    id: 'quiz',
    labelHe: 'חידת היגיון יומית',
    shortLabelHe: 'חידה יומית',
    knewLabelHe: 'קליל לי',
    surprisedLabelHe: 'הפתיע אותי',
  },
  poll: {
    id: 'poll',
    labelHe: 'סקר בזק יומי',
    shortLabelHe: 'סקר מהיר',
    knewLabelHe: 'אהבתי',
    surprisedLabelHe: 'הפתיע אותי',
  },
};

/** Balanced weave order so consecutive nuggets always feel fresh and varied */
export const NUGGET_ROTATION_ORDER: readonly DailyNuggetCategory[] = [
  'poll',
  'joke',
  'quiz',
  'history_20y',
  'fun_fact',
  'articulation',
  'guinness',
  'ways_1001',
  'empowerment',
  'quote',
];

const HEBREW_MONTHS = [
  'בינואר',
  'בפברואר',
  'במרץ',
  'באפריל',
  'במאי',
  'ביוני',
  'ביולי',
  'באוגוסט',
  'בספטמבר',
  'באוקטובר',
  'בנובמבר',
  'בדצמבר',
] as const;

export function formatHebrewDate20YearsAgo(now: Date = new Date()): {
  dateLabelHe: string;
  year20Ago: number;
  monthDay: string;
} {
  const year20Ago = now.getFullYear() - 20;
  const day = now.getDate();
  const monthIdx = now.getMonth();
  const mm = String(monthIdx + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return {
    dateLabelHe: `${day} ${HEBREW_MONTHS[monthIdx]} ${year20Ago}`,
    year20Ago,
    monthDay: `${mm}-${dd}`,
  };
}

export const LOCAL_FALLBACK_NUGGETS: readonly DailyNuggetItem[] = [
  // ── 1. היום לפני 20 שנה ──
  {
    id: 'hist-20y-youtube-time',
    category: 'history_20y',
    monthDay: '12-25',
    titleHe: 'כשמגזין Time הכריז ש"אתם" אנשי השנה — ויוטיוב שינתה את האינטרנט',
    bodyHe: 'בדיוק לפני 20 שנה האינטרנט עבר מצפייה פסיבית ליצירה של כולם: סרטונים ביתיים, בלוגים וקהילות ישראליות בפורומים שצמחו בטירוף.',
    recapLineHe: 'באותו חורף של 2006 גוגל השלימה את רכישת יוטיוב ב-1.65 מיליארד דולר, וכולם עוד צרבו דיסקים של MP3 לרכב.',
    eraTagHe: 'נוסטלגיית אינטרנט · עידן הפורומים',
    baseLikes: 64,
    baseKnewVotes: 41,
    baseSurprisedVotes: 53,
  },
  {
    id: 'hist-20y-nokia-n95',
    category: 'history_20y',
    titleHe: 'השנה שבה טלפון עם מצלמת 5 מגה-פיקסל הרגיש כמו מדע בדיוני',
    bodyHe: 'לפני 20 שנה המסכים עדיין היו קטנים מהאגודל, רוב האנשים שלחו SMS עם מקשי 1–9 בכיס, והחלום הכי גדול היה סליידר של נוקיה.',
    recapLineHe: 'לפני שהיו אפליקציות ניווט, אנשים עדיין הדפיסו מפות מהמחשב או שאלו בתחנת דלק איך מגיעים.',
    eraTagHe: 'תרבות וטכנולוגיה',
    baseLikes: 82,
    baseKnewVotes: 67,
    baseSurprisedVotes: 29,
  },
  {
    id: 'hist-20y-pluto',
    category: 'history_20y',
    titleHe: 'הדרמה האסטרונומית שהדיחה את פלוטו ממועדון כוכבי הלכת',
    bodyHe: 'לפני 20 שנה האיגוד האסטרונומי הבינלאומי הצביע ושנמך את פלוטו ל"כוכב לכת ננסי", ומיליוני תלמידים נאלצו ללמוד מחדש את מערכת השמש.',
    recapLineHe: 'הדיון הפך לסערת רשת מוקדמת ויצר באנגלית אפילו פועל חדש: "to be Plutoed" — לרדת בדרגה בפתאומיות.',
    eraTagHe: 'מדע וחלל',
    baseLikes: 57,
    baseKnewVotes: 49,
    baseSurprisedVotes: 38,
  },
  {
    id: 'hist-20y-icq-msn',
    category: 'history_20y',
    titleHe: 'כשצליל ה-"או-או!" של ICQ ונדנוד המסך של מסנג׳ר ניהלו לנו את הערב',
    bodyHe: 'לפני 20 שנה חזרה מבית הספר או מהעבודה התחילה בהתחברות למחשב השולחני ובבחירת סטטוס מדויק ב-Away עם מילות שיר.',
    recapLineHe: 'לא היו הודעות קוליות או וי כחול — הייתה רק שאלה אחת גורלית: האם הוא באמת לא ליד המחשב או על Invisible.',
    eraTagHe: 'תרבות רשת ישראלית',
    baseLikes: 95,
    baseKnewVotes: 88,
    baseSurprisedVotes: 21,
  },

  // ── 2. שיא גינס ──
  {
    id: 'guinness-longest-paper-plane',
    category: 'guinness',
    titleHe: 'מטוס הנייר שטס כמעט אורך של מגרש כדורגל שלם',
    bodyHe: 'צוות מהנדסי תעופה קיפל דף A4 רגיל לחלוטין ושיגר אותו באולם סגור למרחק מדהים של 88.31 מטר בטיסה רצופה אחת.',
    recordValueHe: '88.31 מטר',
    didYouKnowHe: 'הסוד לשיא לא היה כוח זריקה בלבד, אלא זווית שיגור מדויקת של 40 מעלות ונייר במשקל 100 גרם ששמר על צורת כנף חדה.',
    locationOrYearHe: 'דרום קוריאה · 2022',
    baseLikes: 48,
    baseKnewVotes: 14,
    baseSurprisedVotes: 73,
  },
  {
    id: 'guinness-most-tshirts',
    category: 'guinness',
    titleHe: '260 חולצות טריקו על בן אדם אחד — בבת אחת',
    bodyHe: 'טד הייסטינגס מקנדה הצליח ללבוש שכבה אחרי שכבה עד שהגיע ל-260 חולצות עליו, במשקל כולל של יותר מ-40 קילו בד.',
    recordValueHe: '260 חולצות',
    didYouKnowHe: 'כדי שהחולצות האחרונות בכלל יעלו עליו, הוא הזמין מידות שהגיעו עד 20XL והצוות שלו היה צריך להחזיק אותו יציב.',
    locationOrYearHe: 'קנדה · שיא רשמי',
    baseLikes: 53,
    baseKnewVotes: 19,
    baseSurprisedVotes: 66,
  },
  {
    id: 'guinness-loudest-purr',
    category: 'guinness',
    titleHe: 'החתולה שמגרגרת בעוצמה של מכונת כביסה',
    bodyHe: 'בלה, חתולה בריטית רגועה למראה, נמדדה בגרגור של 54.6 דציבלים — חזק מספיק כדי להישמע מעבר לקול של טלוויזיה בסלון.',
    recordValueHe: '54.6 דציבלים',
    didYouKnowHe: 'גרגור רגיל של חתול ביתי עומד בדרך כלל סביב 25 דציבלים, כך שבלה רועשת יותר מפי שניים.',
    locationOrYearHe: 'בריטניה · 2023',
    baseLikes: 71,
    baseKnewVotes: 11,
    baseSurprisedVotes: 84,
  },
  {
    id: 'guinness-rubiks-robot-human',
    category: 'guinness',
    titleHe: 'פתרון קובייה הונגרית בפחות ממצמוץ וחצי',
    bodyHe: 'מקס פארק שבר את השיא האנושי ופתר קובייה הונגרית 3×3 מעורבבת ב-3.13 שניות בלבד — יותר מהר מהזמן שלוקח לקרוא את המשפט הזה.',
    recordValueHe: '3.13 שניות',
    didYouKnowHe: 'במהלך אותם 3 רגעים האצבעות שלו ביצעו מעל 10 סיבובים לשנייה בלי אף עצירה.',
    locationOrYearHe: 'קליפורניה · 2023',
    baseLikes: 62,
    baseKnewVotes: 28,
    baseSurprisedVotes: 59,
  },

  // ── 3. בדיחת היום ──
  {
    id: 'joke-wifi-cafe',
    category: 'joke',
    titleHe: 'סיסמת ה-Wi-Fi בבית הקפה',
    bodyHe: 'מישהו נכנס לבית קפה בתל אביב ושואל את הבריסטה: "אפשר את הסיסמה ל-Wi-Fi?"',
    setupHe: 'הבריסטה עונה: "קודם תזמין קפה". הלקוח מזמין אספרסו, משלם, ושואל שוב: "אוקיי, מה הסיסמה?"',
    punchlineHe: 'הבריסטה מחייך: "קודם תזמין קפה — בלי רווחים, הכל באותיות קטנות."',
    baseLikes: 88,
    baseKnewVotes: 24,
    baseSurprisedVotes: 91,
  },
  {
    id: 'joke-dentist-quiet',
    category: 'joke',
    titleHe: 'השיחה הכי קצרה אצל רופא השיניים',
    bodyHe: 'מטופל שוכב על הכיסא אצל רופא השיניים, פה פתוח לרווחה, ופתאום הרופא שואל: "נו, איך הייתה החופשה באילת?"',
    setupHe: 'המטופל מנסה לענות במשך דקה שלמה עם צינורית בפה: "אה-אאא-הו-אההה!"',
    punchlineHe: 'הרופא מהנהן ברצינות ואומר: "וואלה, בדיוק אותו מלון שהייתי בו בשנה שעברה."',
    baseLikes: 74,
    baseKnewVotes: 19,
    baseSurprisedVotes: 77,
  },
  {
    id: 'joke-waze-mom',
    category: 'joke',
    titleHe: 'למה ווייז אף פעם לא ינצח אמא ישראלית',
    bodyHe: 'חבר סיפר לי שהחליף את הקול של Waze לקול של אמא שלו כדי להרגיש בבית בנסיעות.',
    setupHe: 'שאלתי אותו: "נו, וזה באמת עוזר לך להגיע יותר מהר?"',
    punchlineHe: 'הוא אמר: "לא, אבל כל 200 מטר זה אומר לי: תיסע איך שבא לך, רק אל תגיד שלא אמרתי לך."',
    baseLikes: 112,
    baseKnewVotes: 31,
    baseSurprisedVotes: 108,
  },
  {
    id: 'joke-gym-membership',
    category: 'joke',
    titleHe: 'המנוי הכי יעיל בחדר הכושר',
    bodyHe: 'הלכתי לחדר הכושר לשאול למה אני לא רואה תוצאות אחרי שלושה חודשים של מנוי.',
    setupHe: 'המדריך הסתכל במחשב, הסתכל עליי, ושאל ברכות: "תגיד, על איזה מכשיר אתה מתאמן הכי הרבה?"',
    punchlineHe: 'עניתי לו: "בעיקר על הוראת הקבע בבנק — היא עובדת קבוע כל חודש בלי פספוס."',
    baseLikes: 93,
    baseKnewVotes: 22,
    baseSurprisedVotes: 96,
  },

  // ── 4. ציטוט חוכמה ──
  {
    id: 'quote-seneca-time',
    category: 'quote',
    titleHe: 'על הזמן שיש לנו באמת',
    bodyHe: 'תזכורת קצרה לרגע של אמצע היום.',
    quoteHe: 'לא שחסר לנו זמן לחיות — אנחנו פשוט מבזבזים חלק גדול ממנו על דברים שלא באמת משנים לנו.',
    authorHe: 'סנקה',
    authorRoleHe: 'פילוסוף סטואי',
    baseLikes: 69,
    baseKnewVotes: 54,
    baseSurprisedVotes: 42,
  },
  {
    id: 'quote-golda-courage',
    category: 'quote',
    titleHe: 'צעד קטן לפני הביטחון המלא',
    bodyHe: 'כשמחכים לרגע המושלם, לפעמים מפספסים את ההתחלה.',
    quoteHe: 'אל תחכה שהפחד ייעלם כדי לזוז — הביטחון נבנה תוך כדי תנועה, לא על הספה.',
    authorHe: 'השראה יומית · chatfxp',
    authorRoleHe: 'חוכמה מעשית',
    baseLikes: 58,
    baseKnewVotes: 46,
    baseSurprisedVotes: 37,
  },
  {
    id: 'quote-einstein-curiosity',
    category: 'quote',
    titleHe: 'כוחה של סקרנות פשוטה',
    bodyHe: 'משפט שמחזיר פרופורציה לכל שאלה.',
    quoteHe: 'אין לי כישרונות מיוחדים — אני פשוט סקרן בצורה עקשנית.',
    authorHe: 'אלברט איינשטיין',
    authorRoleHe: 'פיזיקאי',
    baseLikes: 77,
    baseKnewVotes: 61,
    baseSurprisedVotes: 34,
  },
  {
    id: 'quote-marcus-calm',
    category: 'quote',
    titleHe: 'שקט פנימי באמצע הרעש',
    bodyHe: 'על מה שבאמת בשליטתנו.',
    quoteHe: 'יש לך כוח על המחשבות שלך, לא על אירועים חיצוניים. ברגע שתבין את זה — תמצא כוח אמיתי.',
    authorHe: 'מרקוס אורליוס',
    authorRoleHe: 'הגיגים',
    baseLikes: 84,
    baseKnewVotes: 52,
    baseSurprisedVotes: 49,
  },

  // ── 5. העצמה עצמית ──
  {
    id: 'emp-two-minute-rule',
    category: 'empowerment',
    titleHe: 'חוק 2 הדקות שמשחרר עומס מהראש',
    bodyHe: 'דחיינות קטנה שואבת יותר אנרגיה מהמשימה עצמה. כל משימה שלוקחת פחות משתי דקות שווה סגירה מיידית.',
    tipHe: 'המוח משאיר "לשונית פתוחה" על כל הודעה, טופס או סידור קטן שלא סגרת — סגירה של משימה אחת משחררת מיד תחושת שליטה.',
    dailyChallengeHe: 'האתגר של היום: בחר משימה אחת קטנה שדחית השבוע וסגור אותה עוד היום בתוך 2 דקות.',
    durationHintHe: '2 דקות',
    baseLikes: 61,
    baseKnewVotes: 39,
    baseSurprisedVotes: 48,
  },
  {
    id: 'emp-phone-free-15',
    category: 'empowerment',
    titleHe: 'רבע שעה של ראש נקי מהתראות',
    bodyHe: 'קפיצה מתמדת בין מסכים שוחקת ריכוז ומצב רוח בלי שנשים לב.',
    tipHe: 'גם 15 דקות של קפה, הליכה או מוזיקה בלי להציץ בהודעות מאפסות את רמת הקשב לשעות קדימה.',
    dailyChallengeHe: 'האתגר של היום: שים את הטלפון הפוך ל-15 דקות רצופות ותיהנה מרגע אחד רק לעצמך.',
    durationHintHe: '15 דקות',
    baseLikes: 54,
    baseKnewVotes: 27,
    baseSurprisedVotes: 51,
  },
  {
    id: 'emp-genuine-compliment',
    category: 'empowerment',
    titleHe: 'מחמאה מדויקת משנה יום שלם (לשני הצדדים)',
    bodyHe: 'אנשים זוכרים מחמאה אמיתית וספציפית הרבה יותר ממה שנדמה לנו.',
    tipHe: 'במקום "כל הכבוד", ציין פרט קטן אחד ששמת לב אליו — למשל דרך שבה מישהו עזר, הקשיב או השקיע.',
    dailyChallengeHe: 'האתגר של היום: שלח הודעה קצרה למישהו שלא שמע ממך מזמן וכתוב לו משהו טוב אחד שאתה מעריך בו.',
    durationHintHe: 'דקה אחת',
    baseLikes: 79,
    baseKnewVotes: 35,
    baseSurprisedVotes: 64,
  },
  {
    id: 'emp-name-one-win',
    category: 'empowerment',
    titleHe: 'סוף יום עם ניצחון אחד ברור',
    bodyHe: 'המוח שלנו מתוכנת לזכור את מה שלא הספקנו — לא את מה שכן עשינו.',
    tipHe: 'בכל ערב, רישום מנטלי של דבר אחד שהתקדם היום מאמן את הביטחון העצמי לזהות התקדמות.',
    dailyChallengeHe: 'האתגר של היום: עצור ל-30 שניות וציין לעצמך דבר אחד שעשית טוב היום, גם אם הוא קטן.',
    durationHintHe: '30 שניות',
    baseLikes: 52,
    baseKnewVotes: 31,
    baseSurprisedVotes: 44,
  },

  // ── 6. קורס בזק לרהיטות ──
  {
    id: 'artic-pause-over-filler',
    category: 'articulation',
    titleHe: 'החלף "אממ / כאילו" בעצירה של חצי שנייה',
    bodyHe: 'מילות מילוי קורות כשהפה רץ מהר יותר מהמחשבה. עצירה שקטה של חצי שנייה נשמעת לצד השני כמו ביטחון ודיוק.',
    lessonFocusHe: 'שליטה בקצב דיבור',
    insteadOfHe: '"אז כאילו, אממ, חשבתי שאולי ננסה כזה ללכת על הכיוון השני..."',
    sayThisHe: '"הכיוון הכי חד בעיניי הוא השני — [עצירה קצרה] — והנה הסיבה."',
    whyItWorksHe: 'השקט הקצר מושך הקשבה במקום לברוח ממנה, וגורם לכל מילה שאחריו להישמע מכוונת.',
    baseLikes: 94,
    baseKnewVotes: 29,
    baseSurprisedVotes: 87,
  },
  {
    id: 'artic-headline-first',
    category: 'articulation',
    titleHe: 'שיטת ה-15 שניות: תן קודם את השורה התחתונה',
    bodyHe: 'כשמספרים סיפור ארוך לפני הפואנטה, אנשים מאבדים סבלנות. התחל במשפט אחד שמסכם את הנקודה, ואז תן דוגמה.',
    lessonFocusHe: 'מסר חד ובהיר',
    insteadOfHe: '"אתמול דיברתי עם דני ואז בדקנו שלוש אופציות ובסוף ראינו ש..."',
    sayThisHe: '"אני ממליץ לבחור באופציה ב׳ — היא חוסכת לנו יומיים עבודה. הנה מה שגילינו עם דני."',
    whyItWorksHe: 'כשהמאזין יודע לאן אתה חותר מהשנייה הראשונה, הוא מקשיב פי שניים יותר לפרטים.',
    baseLikes: 81,
    baseKnewVotes: 33,
    baseSurprisedVotes: 72,
  },
  {
    id: 'artic-upgrade-sorry',
    category: 'articulation',
    titleHe: 'שדרוג ביטוי יומיומי: "תודה שחיכית" במקום "סליחה שאיחרתי"',
    bodyHe: 'התנצלות יתר משדרת אשמה, בעוד הוקרה קצרה משאירה תחושה חיובית ומכבדת אצל הצד השני.',
    lessonFocusHe: 'שפה בונה נוכחות',
    insteadOfHe: '"וואי סליחה סליחה שאני חופר ושעיכבתי אותך..."',
    sayThisHe: '"תודה על הסבלנות ועל הזמן שלך — מעריך את זה מאוד."',
    whyItWorksHe: 'אתה מעביר את הפוקוס מהטעות שלך לנדיבות של הצד השני — והשיחה מיד מתחממת.',
    baseLikes: 108,
    baseKnewVotes: 45,
    baseSurprisedVotes: 89,
  },
  {
    id: 'artic-concrete-words',
    category: 'articulation',
    titleHe: 'החלף "היה סבבה" במילה אחת חיה ומדויקת',
    bodyHe: 'מילים כלליות כמו "סבבה", "מגניב" או "נחמד" עוברות ליד האוזן. תיאור קונקרטי אחד הופך אותך למספר סיפורים מרתק.',
    lessonFocusHe: 'אוצר מילים חי',
    insteadOfHe: '"המקום היה ממש נחמד והאוכל היה סבבה."',
    sayThisHe: '"המקום הרגיש חמים ושקט, והלחם יצא ישר מהתנור פריך בטירוף."',
    whyItWorksHe: 'המוח של המאזין מדמיין צבע, צליל וטעם — ולכן השיחה איתך נזכרת הרבה יותר.',
    baseLikes: 76,
    baseKnewVotes: 24,
    baseSurprisedVotes: 68,
  },

  // ── 7. עובדה מפתיעה ──
  {
    id: 'fact-octopus-hearts',
    category: 'fun_fact',
    titleHe: 'לתמנון יש 3 לבבות — ואחד מהם מפסיק לפעום כשהוא שוחה',
    bodyHe: 'שני לבבות מזרימים דם לזימים, והלב השלישי מזרים דם לשאר הגוף. כשהתמנון שוחה מהר הלב השלישי נעצר — ולכן הוא מעדיף לזחול על הקרקעית.',
    topicHe: 'טבע וביולוגיה',
    takeawayHe: 'לדם שלו יש גם צבע כחול בגלל נחושת במקום ברזל.',
    baseLikes: 67,
    baseKnewVotes: 23,
    baseSurprisedVotes: 79,
  },
  {
    id: 'fact-honey-forever',
    category: 'fun_fact',
    titleHe: 'דבש טבעי כמעט לא מתקלקל אף פעם',
    bodyHe: 'ארכיאולוגים מצאו כדי דבש אטומים בני יותר מ-3,000 שנה במצרים העתיקה — והדבש בפנים עדיין היה אכיל לחלוטין.',
    topicHe: 'מדע והיסטוריה',
    takeawayHe: 'השילוב של לחות נמוכה מאוד וחומציות טבעית פשוט לא נותן לחיידקים לשרוד.',
    baseLikes: 72,
    baseKnewVotes: 44,
    baseSurprisedVotes: 56,
  },
  {
    id: 'fact-oxford-aztec',
    category: 'fun_fact',
    titleHe: 'אוניברסיטת אוקספורד עתיקה יותר מאימפריית האצטקים',
    bodyHe: 'לימודים באוקספורד התקיימו כבר סביב שנת 1096, בעוד העיר טנוצ׳טיטלאן של האצטקים הוקמה רק בשנת 1325 — יותר מ-200 שנה מאוחר יותר.',
    topicHe: 'היסטוריה מפתיעה',
    takeawayHe: 'ציר הזמן ההיסטורי מלא בחפיפות שנראות בלתי אפשריות ממבט ראשון.',
    baseLikes: 85,
    baseKnewVotes: 19,
    baseSurprisedVotes: 92,
  },
  {
    id: 'fact-bananas-berries',
    category: 'fun_fact',
    titleHe: 'מבחינה בוטנית, בננה היא פרי יער — ותות שדה דווקא לא',
    bodyHe: 'פרי יער אמיתי צומח משחלה אחת של פרח ונושא את הזרעים בפנים — בדיוק כמו בננה, עגבנייה ואפילו אבטיח. לתות הזרעים יושבים מבחוץ.',
    topicHe: 'מדע ביום-יום',
    takeawayHe: 'עובדה מושלמת לשלוף בארוחת שישי.',
    baseLikes: 64,
    baseKnewVotes: 31,
    baseSurprisedVotes: 63,
  },

  // ── 8. 1001 דרכים ל... ──
  {
    id: 'ways-42-survive-monday',
    category: 'ways_1001',
    seriesTitleHe: '1001 דרכים לשרוד שבוע עמוס בחיוך',
    entryNumber: 42,
    totalEntries: 1001,
    titleHe: 'קבע "דייט קטן" ליום שלישי בערב — לא רק לסופ״ש',
    bodyHe: 'כשמחכים רק לחמישי בערב, אמצע השבוע מרגיש אינסופי. משהו אחד קטן שמחכים לו בשלישי (סרט, גלידה, פלייליסט חדש או חבר) חותך את השבוע לשניים.',
    bonusTwistHe: 'בונוס: ביום שלישי המסעדות והמקומות כמעט תמיד פחות צפופים.',
    baseLikes: 73,
    baseKnewVotes: 36,
    baseSurprisedVotes: 61,
  },
  {
    id: 'ways-118-save-money',
    category: 'ways_1001',
    seriesTitleHe: '1001 דרכים לחסוך כסף בלי להרגיש קמצן',
    entryNumber: 118,
    totalEntries: 1001,
    titleHe: 'חוק 48 השעות לעגלת הקניות אונליין',
    bodyHe: 'ראית גאדג׳ט או בגד שמדליק אותך? שים בעגלה וסגור את הלשונית ליומיים. אם בעוד 48 שעות עדיין בא לך עליו — קנה בכיף. ב-70% מהמקרים החשק פשוט עובר.',
    bonusTwistHe: 'לפעמים החנות אפילו שולחת קופון הנחה כדי שתחזור לעגלה.',
    baseLikes: 89,
    baseKnewVotes: 48,
    baseSurprisedVotes: 67,
  },
  {
    id: 'ways-273-laugh',
    category: 'ways_1001',
    seriesTitleHe: '1001 דרכים להפוך יום רגיל למצחיק יותר',
    entryNumber: 273,
    totalEntries: 1001,
    titleHe: 'תן שם דרמטי למטלות הכי משעממות בבית',
    bodyHe: 'במקום "צריך לקפל כביסה", הכרז על "מבצע קיפול הכותנה הגדול". זה אולי נשמע שטותי — אבל חיוך קטן שובר מיד את הכבדות.',
    bonusTwistHe: 'עובד מצוין גם עם פסקול אפוסים ברקע.',
    baseLikes: 66,
    baseKnewVotes: 29,
    baseSurprisedVotes: 58,
  },
  {
    id: 'ways-604-live-better',
    category: 'ways_1001',
    seriesTitleHe: '1001 דרכים לחיות קצת יותר טוב',
    entryNumber: 604,
    totalEntries: 1001,
    titleHe: 'שמור בקבוק מים קר על השולחן עוד לפני הקפה הראשון',
    bodyHe: 'אחרי לילה של שינה הגוף קם מיובש קלות, ולפעמים מה שנראה כמו עייפות בוקר הוא פשוט צמא. כוס מים אחת לפני הקפה משנה את כל האנרגיה.',
    bonusTwistHe: 'הקפה שאחרי זה גם מרגיש הרבה יותר חד.',
    baseLikes: 81,
    baseKnewVotes: 53,
    baseSurprisedVotes: 46,
  },

  // ── 9. חידת היגיון / מתמטיקה יומית ──
  {
    id: 'quiz-bat-ball-coffee',
    category: 'quiz',
    quizKind: 'multiple_choice',
    difficultyHe: 'בינוני',
    titleHe: 'חידת הקפה והמאפה',
    bodyHe: 'קפה ומאפה עולים יחד 22 ש״ח. הקפה עולה 20 ש״ח יותר מהמאפה.',
    questionHe: 'כמה עולה המאפה לבדו?',
    options: [
      { id: 'a', labelHe: '2 ש״ח' },
      { id: 'b', labelHe: '1 ש״ח' },
      { id: 'c', labelHe: '1.5 ש״ח' },
      { id: 'd', labelHe: '3 ש״ח' },
    ],
    correctAnswer: 'b',
    explanationHe: 'המאפה עולה 1 ש״ח והקפה 21 ש״ח (בדיוק 20 ש״ח יותר) — וביחד 22 ש״ח! האינטואיציה צועקת 2 ש״ח, אבל אז ההפרש היה רק 18 ש״ח.',
    baseLikes: 104,
    baseKnewVotes: 58,
    baseSurprisedVotes: 76,
  },
  {
    id: 'quiz-lily-pad',
    category: 'quiz',
    quizKind: 'multiple_choice',
    difficultyHe: 'קליל',
    titleHe: 'חידת האגם והחבצלות',
    bodyHe: 'באגם צומחת חבצלת שמכפילה את השטח שלה בכל יום. אחרי 24 ימים היא מכסה את כל האגם.',
    questionHe: 'באיזה יום היא כיסתה בדיוק חצי מהאגם?',
    options: [
      { id: 'a', labelHe: 'יום 12' },
      { id: 'b', labelHe: 'יום 18' },
      { id: 'c', labelHe: 'יום 23' },
      { id: 'd', labelHe: 'יום 22' },
    ],
    correctAnswer: 'c',
    explanationHe: 'מכיוון שהשטח מוכפל כל יום, יום אחד לפני שהיא מכסה 100% מהאגם (יום 24), היא כיסתה בדיוק חצי ממנו — ביום 23!',
    baseLikes: 91,
    baseKnewVotes: 64,
    baseSurprisedVotes: 52,
  },
  {
    id: 'quiz-sequence-input',
    category: 'quiz',
    quizKind: 'quick_input',
    difficultyHe: 'מאתגר',
    titleHe: 'סדרת המספרים היומית',
    bodyHe: 'מצא את החוקיות בסדרה הבאה והשלם את המספר החסר:',
    questionHe: '2, 6, 12, 20, 30, ?',
    correctAnswer: '42',
    acceptedInputs: ['42', 'ארבעים ושתיים', 'ארבעים ושניים'],
    inputPlaceholderHe: 'הקלד מספר...',
    explanationHe: 'התשובה היא 42! ההפרשים גדלים ב-2 בכל צעד (+4, +6, +8, +10, +12), או פשוט מכפלת מספרים עוקבים: 1×2, 2×3, 3×4, 4×5, 5×6, 6×7 = 42.',
    baseLikes: 86,
    baseKnewVotes: 41,
    baseSurprisedVotes: 63,
  },
  {
    id: 'quiz-race-overtake',
    category: 'quiz',
    quizKind: 'multiple_choice',
    difficultyHe: 'קליל',
    titleHe: 'חידת המרתון המהירה',
    bodyHe: 'אתה רץ במרתון ובסיבוב האחרון עוקף בדיוק את הרץ שנמצא במקום השני.',
    questionHe: 'באיזה מקום אתה נמצא עכשיו?',
    options: [
      { id: 'a', labelHe: 'מקום ראשון' },
      { id: 'b', labelHe: 'מקום שני' },
      { id: 'c', labelHe: 'מקום שלישי' },
    ],
    correctAnswer: 'b',
    explanationHe: 'עקפת את המקום השני ותפסת את מקומו — אז עכשיו אתה במקום השני (הרץ שבמקום הראשון עדיין לפניך!).',
    baseLikes: 78,
    baseKnewVotes: 69,
    baseSurprisedVotes: 31,
  },

  // ── 10. סקר בזק יומי (קהילה לכל הגילאים) ──
  {
    id: 'poll-weekend-vibe',
    category: 'poll',
    titleHe: 'איך אתם אוהבים לפתוח את סוף השבוע?',
    bodyHe: 'הצביעו וגלו מה רוב הגולשים מעדיפים השבוע.',
    questionHe: 'מה הבחירה המנצחת שלכם?',
    options: [
      { id: 'coffee', labelHe: 'קפה שקט בבוקר בחוץ', baseVotes: 64 },
      { id: 'sea', labelHe: 'ים או טיול בטבע', baseVotes: 88 },
      { id: 'sleep', labelHe: 'לישון עד מאוחר בכיף', baseVotes: 53 },
      { id: 'friends', labelHe: 'בראנץ׳ עם חברים ומשפחה', baseVotes: 47 },
    ],
    baseLikes: 92,
    baseKnewVotes: 42,
    baseSurprisedVotes: 38,
  },
  {
    id: 'poll-morning-drink',
    category: 'poll',
    titleHe: 'מה המשקה שאי אפשר לפתוח איתו בוקר בלעדיו?',
    bodyHe: 'המבחן הקלאסי של הבוקר — תורכם להכריע.',
    questionHe: 'מה בכוס שלכם?',
    options: [
      { id: 'black', labelHe: 'קפה שחור חזק', baseVotes: 59 },
      { id: 'latte', labelHe: 'הפוך או אייס קפה', baseVotes: 84 },
      { id: 'tea', labelHe: 'תה צמחים או נענע', baseVotes: 41 },
      { id: 'water', labelHe: 'מים קרים ויאללה לדרך', baseVotes: 29 },
    ],
    baseLikes: 75,
    baseKnewVotes: 36,
    baseSurprisedVotes: 28,
  },
  {
    id: 'poll-superpower',
    category: 'poll',
    titleHe: 'אם הייתם בוחרים כוח על אחד ליום אחד — מה הייתם לוקחים?',
    bodyHe: 'בלי להתלבט יותר מדי, לכו עם האינטואיציה.',
    questionHe: 'איזה כוח לוקחים?',
    options: [
      { id: 'teleport', labelHe: 'השתגרות לכל מקום בעולם', baseVotes: 112 },
      { id: 'languages', labelHe: 'לדעת כל שפה בעולם מיד', baseVotes: 67 },
      { id: 'fly', labelHe: 'לעוף מעל העיר בשקיעה', baseVotes: 54 },
      { id: 'time', labelHe: 'לעצור את הזמן לשעה', baseVotes: 79 },
    ],
    baseLikes: 118,
    baseKnewVotes: 51,
    baseSurprisedVotes: 62,
  },
  {
    id: 'poll-snack-battle',
    category: 'poll',
    titleHe: 'ערב סרט בבית: איזה נשנוש לוקח בגדול?',
    bodyHe: 'ההכרעה הכי חשובה של הערב.',
    questionHe: 'מה שמים בקערה?',
    options: [
      { id: 'popcorn', labelHe: 'פופקורן חם עם מלח', baseVotes: 95 },
      { id: 'chocolate', labelHe: 'שוקולד או עוגיות', baseVotes: 71 },
      { id: 'fruit', labelHe: 'פירות חתוכים קרים', baseVotes: 44 },
      { id: 'nachos', labelHe: 'נאצ׳וס עם מטבלים', baseVotes: 58 },
    ],
    baseLikes: 84,
    baseKnewVotes: 39,
    baseSurprisedVotes: 31,
  },
];
