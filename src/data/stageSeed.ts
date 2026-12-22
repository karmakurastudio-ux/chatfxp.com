import { GENERATED_ASSETS, type PortalPost } from '../types/portal';

export type StagePaperThemeId = 'parchment' | 'midnight' | 'roseink' | 'forest';

export interface StagePaperTheme {
  id: StagePaperThemeId;
  labelHe: string;
  surfaceClass: string;
  accentClass: string;
  swatchHex: string;
}

export const STAGE_PAPER_THEMES: readonly StagePaperTheme[] = [
  {
    id: 'parchment',
    labelHe: 'נייר חם',
    surfaceClass: 'bg-[#FAF6EE] dark:bg-[#191512] border-amber-200/70 dark:border-amber-900/40',
    accentClass: 'text-amber-800 dark:text-amber-300',
    swatchHex: '#E7D7B9',
  },
  {
    id: 'midnight',
    labelHe: 'לילה פיוטי',
    surfaceClass: 'bg-slate-900 text-slate-100 border-slate-700',
    accentClass: 'text-indigo-300',
    swatchHex: '#1E293B',
  },
  {
    id: 'roseink',
    labelHe: 'דיו ורד',
    surfaceClass: 'bg-[#FDF5F6] dark:bg-[#1F1317] border-rose-200/70 dark:border-rose-900/40',
    accentClass: 'text-rose-800 dark:text-rose-300',
    swatchHex: '#F3D1D8',
  },
  {
    id: 'forest',
    labelHe: 'יער שקט',
    surfaceClass: 'bg-[#F3F7F4] dark:bg-[#111B16] border-emerald-200/70 dark:border-emerald-900/40',
    accentClass: 'text-emerald-800 dark:text-emerald-300',
    swatchHex: '#CBE0D3',
  },
] as const;

export type StageEndorsementKey = 'heart' | 'craft' | 'inspire' | 'recommend';

export interface StageEndorsementDef {
  key: StageEndorsementKey;
  labelHe: string;
  shortHe: string;
}

export const STAGE_ENDORSEMENTS: readonly StageEndorsementDef[] = [
  { key: 'heart', labelHe: 'נגע לי בלב', shortHe: 'מהלב' },
  { key: 'craft', labelHe: 'כתיבה משובחת', shortHe: 'משובח' },
  { key: 'inspire', labelHe: 'מעורר השראה', shortHe: 'השראה' },
  { key: 'recommend', labelHe: 'ממליץ/ה בחום', shortHe: 'המלצה' },
] as const;

export const PEER_REVIEW_LENSES = [
  { id: 'loved', labelHe: 'מה אהבתי במיוחד', placeholderHe: 'איזה חלק, אווירה או דימוי תפסו אותך?' },
  { id: 'line', labelHe: 'משפט שנשאר איתי', placeholderHe: 'צטט/י שורה או רגע שנכנסו ישר ללב...' },
  { id: 'polish', labelHe: 'הצעה עדינה לליטוש', placeholderHe: 'הצעה בונה ומכבדת לקצב, מבנה או מילה...' },
  { id: 'heart', labelHe: 'ביקורת בונה מהלב', placeholderHe: 'מחשבה אישית, תחושה או עידוד ליוצר/ת...' },
] as const;

export type PeerReviewLensId = (typeof PEER_REVIEW_LENSES)[number]['id'];

export type StageDepartmentId = 'all' | 'text' | 'visual' | 'sound' | 'film';

export interface StageDepartmentDef {
  id: StageDepartmentId;
  labelHe: string;
  shortHe: string;
  descHe: string;
}

export const STAGE_DEPARTMENTS: readonly StageDepartmentDef[] = [
  { id: 'all', labelHe: 'כל המדורים', shortHe: 'הכל', descHe: 'כל היצירות בבמה' },
  { id: 'text', labelHe: 'מלל · שירה וסיפורים', shortHe: 'מלל', descHe: 'שירה, סיפור קצר, נובלות, מונולוגים' },
  { id: 'visual', labelHe: 'ויז׳ואל · צילום ואיור', shortHe: 'ויז׳ואל', descHe: 'צילום אמנותי, ציור, עיצוב וקומיקס' },
  { id: 'sound', labelHe: 'סאונד · מוזיקה והקלטות', shortHe: 'סאונד', descHe: 'מילים, אקורדים, ביטים והקלטות מקוריות' },
  { id: 'film', labelHe: 'קול-נוע · וידאו ותסריטים', shortHe: 'קול-נוע', descHe: 'סרטים קצרים, קליפים, אנימציה ותסריטים' },
] as const;

export const STAGE_EMOTION_TAGS = [
  'אהבה',
  'התבגרות',
  'לילה',
  'פנטזיה',
  'מוזיקה',
  'הומור',
  'געגוע',
  'צבא',
] as const;

export const STAGE_EDITORS_PICK_IDS: readonly string[] = [
  'stage-poem-telaviv-rain',
  'stage-book-glass-library',
  'stage-visual-coastal-dusk',
  'stage-sound-lofi-beat',
];

export function resolveStageDepartment(post: PortalPost): Exclude<StageDepartmentId, 'all'> {
  const cat = `${post.category} ${post.title}`.toLowerCase();
  if (cat.includes('ויז׳ואל') || cat.includes('צילום') || cat.includes('איור') || cat.includes('קומיקס')) {
    return 'visual';
  }
  if (cat.includes('סאונד') || cat.includes('שירים') || cat.includes('ביט') || cat.includes('הקלטה') || cat.includes('אקורדים')) {
    return 'sound';
  }
  if (cat.includes('קול-נוע') || cat.includes('תסריט') || cat.includes('סרט') || cat.includes('קליפ')) {
    return 'film';
  }
  return 'text';
}

export interface StageAuthorSpace {
  authorId: string;
  displayName: string;
  penName: string;
  avatarUrl: string;
  city: string;
  paperTheme: StagePaperThemeId;
  writingMood: string;
  heartDedication: string;
  aboutStage: string;
  favoriteGenres: string[];
  spotifyUrl: string;
  spotifyTitle: string;
  endorsementsCount: number;
}

export interface StageSeedPeerReview {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  lensHe: string;
  body: string;
  createdAt: string;
}

export const STAGE_SEED_POSTS: PortalPost[] = [
  {
    id: 'stage-poem-telaviv-rain',
    subsite: 'stage',
    category: 'שירה ופואמה',
    title: 'גשם ראשון על רחוב אלנבי בשתיים בלילה',
    body: `הכביש שותה את האור הכתום של הרמזור
ואנחנו עוד יושבים על מדרכה רטובה,
סופרים מוניות שעוברות בלי לעצור
ומנסים להיזכר מתי הפסקנו לפחד משתיקה.

הייתה לי מחברת עם שירים שלא שלחתי
ופתק קטן שכתבת לי על מפית של קפה:
"גם כשהעיר הזאת רועשת מדי —
תמיד יש חלון אחד שמשאיר אור פתוח."

הלילה הגשם שוטף את האבק מהתריסים,
הטלפון שקט, השעון זז לאט,
ואני סוף־סוף כותב את הסוף שלא העזתי
לא כדי לחזור אחורה — רק כדי לשמור אותך קרוב.`,
    authorId: 'seed-stage-noa',
    authorName: 'נועה הלוי · מחברת לילה',
    authorAvatar: GENERATED_ASSETS.avatarArtist,
    city: 'תל אביב-יפו',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 64,
    commentsCount: 2,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
    isDemo: true,
  },
  {
    id: 'stage-novel-station-4',
    subsite: 'stage',
    category: 'סיפור קצר ונובלה',
    title: 'הרכבת האחרונה לחיפה (פרק ראשון מתוך נובלה)',
    body: `בקרון השלישי נשארו רק שלושה נוסעים: חייל שנרדם עם הראש על התרמיל, אישה מבוגרת שסרגה צעיף בצבע חרדל, ואני — עם תיק גב ומכתב אחד שעדיין לא פתחתי.

כשהרכבת יצאה מהרצליה, הים נעלם מאחורי חומה של חושך. הכרוז מלמל שם של תחנה, ואני שלפתי את המעטפה. הכתב של אבא היה זוויתי ומהיר, כמו בימים שהיה משאיר לי פתקים על המקרר לפני משמרת בוקר.

"אם אתה קורא את זה על רכבת," הוא כתב, "סימן ששוב בחרת לברוח במקום לדבר. אבל הפעם אל תרד בתחנה שבה כולם יורדים. רד תחנה אחת לפני, לך ברגל עד החוף, ותקשיב לגלים עשר דקות לפני שתחליט."

הרמתי את הראש. האישה עם הצעיף חייכה אליי בלי להגיד מילה, כאילו ידעה בדיוק מה כתוב על הנייר. כשהבלמים חרקו לפני בנימינה, הרמתי את התיק וירדתי אל הרציף הריק.`,
    authorId: 'seed-stage-omer',
    authorName: 'עומר בר-לב',
    authorAvatar: GENERATED_ASSETS.avatarOmer,
    city: 'חיפה',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 49,
    commentsCount: 2,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
    isDemo: true,
  },
  {
    id: 'stage-song-roof-chords',
    subsite: 'stage',
    category: 'מילים לשירים',
    title: 'על הגג של הבניין (מילים לשיר · Am / F / C / G)',
    body: `[בית א׳]
שמונה בערב, הרוח עולה מהים
אנחנו מדליקים גיטרה ישנה בלי מגבר,
כל השבוע רצנו אחרי עוד יעד נעלם
ועכשיו פתאום השמיים בצבע ענבר.

[פזמון]
תן לי עוד דקה אחת לפני שמחר מגיע
עוד צחוק אחד חזק שיזיז את העננים,
על הגג של הבניין אף אחד לא מפריע
אנחנו רק מילים, מנגינה, וכמה חברים ישנים.

[בית ב׳]
העיר למטה זוהרת כמו לוח משחק
וכל אחד שומר בכיס איזה סוד קטן,
אבל כשהמיתר השלישי נפרט בחזק
אפילו הלב הכי עייף נפתח בזמן.

[סיום · שקט]
אשמח למשוב על המעבר בין בית ב׳ לפזמון האחרון — מתלבט אם להכניס גשר (Bridge) לפני הפזמון המסכם.`,
    authorId: 'seed-stage-tomer',
    authorName: 'תומר דהן · מילים ואקורדים',
    authorAvatar: GENERATED_ASSETS.avatarDj,
    city: 'ראשון לציון',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 53,
    commentsCount: 1,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    isDemo: true,
  },
  {
    id: 'stage-book-glass-library',
    subsite: 'stage',
    category: 'פרק מספר',
    title: 'ספריית הזכוכית של ירושלים — פרק 3: המפתח החסר',
    body: `מתחת לחנות הספרים המשומשים בנחלאות לא היה מחסן, אלא מסדרון אבן צר שריח של דפים ישנים וקינמון עמד בו תמיד.

מאיה הדליקה את הפנס של הטלפון וגילתה שהמדפים לא מסודרים לפי שמות סופרים, אלא לפי רגשות: מדף של "התחלות שלא הושלמו", מדף של "מכתבים שמעולם לא נשלחו", ובפינה הכי גבוהה — מדף קטן מעץ זית שעליו היה חרוט רק משפט אחד: "מה שכתבת בגיל שבע־עשרה עדיין שומר עליך".

היא שלפה מחברת כרוכה בבד כחול. בעמוד הראשון לא היו מילים, רק מפה מצוירת ביד של העיר העתיקה, וסימן קטן בעיפרון אדום ליד שער יפו.

---
הערת הסופרת לקוראים: זהו פרק 3 בספר הפנטזיה העירונית שאני כותבת כבר חצי שנה. אשמח מאוד לביקורת עמיתים על האווירה והקצב!`,
    authorId: 'seed-stage-yael',
    authorName: 'יעל שפירא',
    authorAvatar: GENERATED_ASSETS.avatarShlishYael,
    city: 'ירושלים',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 71,
    commentsCount: 1,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 390).toISOString(),
    isDemo: true,
  },
  {
    id: 'stage-heart-letter-19',
    subsite: 'stage',
    category: 'מהלב · יומן אישי',
    title: 'מכתב קטן לעצמי של גיל 17, ביום השחרור',
    body: `היי אתה.
אני יודע שעכשיו, כשאתה יושב בחדר לפני הבגרות במתמטיקה ומפחד שאתה לא מספיק טוב, הכול נראה ענק ומאיים.

רציתי רק לספר לך שתעבור את זה. שתכיר אנשים שיהפכו למשפחה, שתהיו שותפים לצחוקים בארבע בבוקר בשמירה, שתיפול פעמיים ותקום עם לב הרבה יותר רחב.

אל תפסיק לכתוב בפתקים בטלפון רק כי נדמה לך שאף אחד לא יקרא. מישהו כן יקרא — וגם אם זה יהיה רק אתה בעוד שלוש שנים, זה יציל לך ערב אחד קשה.

תודה שלא ויתרת.`,
    authorId: 'seed-stage-yuval',
    authorName: 'יובל כרמי',
    authorAvatar: GENERATED_ASSETS.avatarYuval,
    city: 'מודיעין-מכבים-רעות',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 92,
    commentsCount: 1,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 520).toISOString(),
    isDemo: true,
  },
  {
    id: 'stage-visual-coastal-dusk',
    subsite: 'stage',
    category: 'ויז׳ואל · צילום ואיור',
    title: 'שקיעה בכביש החוף · סדרת צילום רחוב על פילם 35 מ״מ',
    body: `שלוש תמונות שצילמתי בדרך חזרה מחיפה לתל אביב בחלון של שבע בערב, רגע לפני שהאור הכחול בולע את הכביש.
בלי פילטרים דיגיטליים — רק מצלמה ישנה שמצאתי אצל סבא ופילם Kodak Gold 200.

אשמח לביקורת עמיתים על הקומפוזיציה והצבעים!`,
    authorId: 'seed-stage-noa',
    authorName: 'נועה הלוי · מחברת לילה',
    authorAvatar: GENERATED_ASSETS.avatarArtist,
    city: 'תל אביב-יפו',
    price: 0,
    imageUrl: GENERATED_ASSETS.motorsRoad,
    isAnonymous: false,
    pollOptions: [],
    likesCount: 84,
    commentsCount: 1,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
    isDemo: true,
  },
  {
    id: 'stage-sound-lofi-beat',
    subsite: 'stage',
    category: 'סאונד · מוזיקה והקלטות',
    title: 'סקיצה אינסטרומנטלית ללילה · גיטרה + Lo-Fi Beat שהקלטתי בחדר',
    body: `הקלטתי את הסקיצה הזו אתמול בלילה עם מיקרופון פשוט וגיטרה קלאסית — מחפש זמר/ת או ראפר/ית צעיר/ה מהבמה שרוצים לכתוב על זה בית ופזמון!

אווירת השראה לסקיצה:
https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn

כתבו לי בתגובות אם בא לכם שנעבוד על דואט או רמיקס ביחד.`,
    authorId: 'seed-stage-tomer',
    authorName: 'תומר דהן · מילים ואקורדים',
    authorAvatar: GENERATED_ASSETS.avatarDj,
    city: 'ראשון לציון',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 67,
    commentsCount: 1,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 185).toISOString(),
    isDemo: true,
  },
  {
    id: 'stage-film-short-script',
    subsite: 'stage',
    category: 'קול-נוע · וידאו ותסריטים',
    title: 'תסריט לסרט קצר (3 דקות): "הקיוסק האחרון שפתוח בחצות"',
    body: `פנים. קיוסק קטן בפינת רחוב — לילה.
אור פלורסנט מהבהב מעל מקרר משקאות. נערה בת 17 (דנה) נכנסת בגשם עם אוזניות סביב הצוואר. המוכר (שמעון, בן 65) פותר תשבץ.

דנה: "יש לך עדיין את הארטיק לימון מהקיץ?"
שמעון (בלי להרים את הראש): "רק למי שהיה לו יום ממש ארוך."

הערה לקהילת קול-נוע: מצלמים את הסרט הקצר הזה למגמת קולנוע בתיכון בחודש הבא! אשמח להערות על הדיאלוג והקצב.`,
    authorId: 'seed-stage-omer',
    authorName: 'עומר בר-לב',
    authorAvatar: GENERATED_ASSETS.avatarOmer,
    city: 'חיפה',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 58,
    commentsCount: 1,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 310).toISOString(),
    isDemo: true,
  },
  {
    id: 'stage-song-gold-horizon',
    subsite: 'stage',
    category: 'מילים לשירים',
    title: 'שיר מקורי עם אקורדים: "אור זהב מעל הים" (בלדה אקוסטית)',
    body: `[בית א׳ · Am | F | C | G]
הרוח חוזרת מהנמל עם מלח על השפתיים
ואת אומרת שאפשר להתחיל הכול מחדש
השעון של העיר רץ מהר בין שתיים לשתיים
אבל פה על הטיילת הזמן פתאום נרגע ונחלש

[פזמון · F | G | Am | Em]
כי יש אור זהב מעל הים גם אחרי יום ארוך
ויש שיר קטן בלב שלא שוכח איך לצחוק
אם נלך ביחד צעד-צעד עד הקצה של הרציף
נמצא את המנגינה שמחזירה לנו אוויר

[בית ב׳ · Am | F | C | G]
אספנו בכיסים חלומות מכל תחנה בדרך
מכרטיס טיסה פתוח ועד קפה של שישי בצהריים
כל מי שפגשנו השאיר סימן קטן של ערך
ועכשיו הגיטרה הזו שרה בשביל שניים

[ברידג׳ שקט · Dm | Am | F | G]
תני ללילה לנשום, תני למיתר לרעוד
אנחנו עדיין כאן — ויש עוד כל כך הרבה לכתוב.

אשמח לשמוע מה דעתכם על הקצב של הפזמון!`,
    authorId: 'seed-stage-tomer',
    authorName: 'תומר דהן · מילים ואקורדים',
    authorAvatar: GENERATED_ASSETS.avatarDj,
    city: 'תל אביב-יפו',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 112,
    commentsCount: 2,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 48).toISOString(),
    isDemo: true,
  },
  {
    id: 'stage-story-chiangmai-coffee',
    subsite: 'stage',
    category: 'סיפור קצר ונובלה',
    title: 'סיפור קצר: "אספרסו בעברית בשוק הלילה של צ׳יאנג מאי"',
    body: `לא תכננתי לפגוש אף אחד שאני מכיר במרחק שבעת אלפים קילומטר מהבית.
אבל בדיוק כשביקשתי מהבריסטה התאילנדי אייס קפה בלי סוכר, מישהו מאחוריי מלמל בשקט: "תבקש גם קצת חלב שקדים, הוא עושה את זה נדיר."

הסתובבתי וראיתי בחור עם תרמיל מאובק ומחברת סקיצות פתוחה על ברכיו. התברר שגדלנו באותו רחוב בחיפה, שני בניינים אחד מהשני, ומעולם לא החלפנו מילה עד שפנסי הנייר הכתומים של צפון תאילנד דלקו מעלינו.

ישבנו שם שלוש שעות. דיברנו על שירים שכולם שוכחים, על הדרך שבה המרחק גורם לך לאהוב את הבית דווקא יותר, ועל האומץ לקום יום אחד ופשוט לצאת לראות עולם. כשנפרדנו הוא תלש דף מהמחברת שלו — ציור מהיר של שני כוסות קפה וים קטן ביניהן.

מאז בכל פעם שאני נכנס לבית קפה בארץ, אני מסתכל רגע סביב. אי אפשר לדעת מי יושב בשולחן ליד ומחכה רק למשפט הראשון.`,
    authorId: 'seed-stage-omer',
    authorName: 'עומר בר-לב',
    authorAvatar: GENERATED_ASSETS.avatarOmer,
    city: 'חיפה',
    price: 0,
    imageUrl: GENERATED_ASSETS.partnersThailandBeach,
    isAnonymous: false,
    pollOptions: [],
    likesCount: 129,
    commentsCount: 2,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 72).toISOString(),
    isDemo: true,
  },
  {
    id: 'stage-poem-jerusalem-roof',
    subsite: 'stage',
    category: 'שירה ופואמה',
    title: 'אבן ירושלמית בשעה חמש וחצי',
    body: `כשהשמש יורדת לאט על הגגות של נחלאות
האבן הלבנה הופכת דבש חם ושותקת.
אישה אחת תולה כביסה ושומעת רדיו ישן,
וילד למטה קופץ בין שלוליות של אור.

אני לוקח נשימה עמוקה אל תוך האוויר הקריר,
ומבין שכל מה שחיפשתי השבוע
היה בסך הכול רגע אחד
שבו אף אחד לא ממהר לשום מקום.`,
    authorId: 'seed-stage-yael',
    authorName: 'יעל שפירא',
    authorAvatar: GENERATED_ASSETS.avatarShlishYael,
    city: 'ירושלים',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 94,
    commentsCount: 1,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
    isDemo: true,
  },
  {
    id: 'stage-story-midnight-bus',
    subsite: 'stage',
    category: 'מהלב · יומן אישי',
    title: 'קו הלילה האחרון והאוזניות שנגמרה להן הסוללה',
    body: `הסוללה של האוזניות שלי מתה בדיוק בתחנה של עזריאלי. ברגע הראשון התבאסתי — איך שורדים ארבעים דקות נסיעה בלי פלייליסט?
אבל תוך חמש דקות שמעתי שני סטודנטים מאחוריי מתווכחים בלהט איזה חומוס הכי טוב בארץ, ונהג האוטובוס הצטרף לדיון מהמיקרופון עם המלצה סודית מיפו. כל האוטובוס צחק.

לפעמים הכי טוב שנגמרת הסוללה, כדי להיזכר שהחיים האמיתיים קורים ממש פה מסביבנו.`,
    authorId: 'seed-stage-yuval',
    authorName: 'יובל כרמי',
    authorAvatar: GENERATED_ASSETS.avatarYuval,
    city: 'מודיעין-מכבים-רעות',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 103,
    commentsCount: 1,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 225).toISOString(),
    isDemo: true,
  },
];

export const STAGE_SEED_PEER_REVIEWS: Record<string, StageSeedPeerReview[]> = {
  'stage-poem-telaviv-rain': [
    {
      id: 'rev-1',
      authorId: 'seed-stage-omer',
      authorName: 'עומר בר-לב',
      authorAvatar: GENERATED_ASSETS.avatarOmer,
      lensHe: 'משפט שנשאר איתי',
      body: '"הכביש שותה את האור הכתום של הרמזור" — פתיחה קולנועית ממש, מרגישים את האוויר הרטוב של תל אביב.',
      createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    },
    {
      id: 'rev-2',
      authorId: 'seed-stage-yael',
      authorName: 'יעל שפירא',
      authorAvatar: GENERATED_ASSETS.avatarShlishYael,
      lensHe: 'הצעה עדינה לליטוש',
      body: 'הבית האחרון מרגש מאוד! אולי שווה להשאיר רווח כפול לפני השורה האחרונה כדי לתת לה לנשום כמו סיום של שיר.',
      createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    },
  ],
  'stage-novel-station-4': [
    {
      id: 'rev-3',
      authorId: 'seed-stage-noa',
      authorName: 'נועה הלוי · מחברת לילה',
      authorAvatar: GENERATED_ASSETS.avatarArtist,
      lensHe: 'מה אהבתי במיוחד',
      body: 'הפרטים הקטנים בקרון (הצעיף החרדל, התרמיל) הופכים את זה לסצנה חיה בשתי שורות. מחכה לפרק 2!',
      createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    },
    {
      id: 'rev-4',
      authorId: 'seed-stage-yuval',
      authorName: 'יובל כרמי',
      authorAvatar: GENERATED_ASSETS.avatarYuval,
      lensHe: 'ביקורת בונה מהלב',
      body: 'אהבתי את הקול של אבא במכתב — מרגיש אמיתי ולא קלישאתי. יהיה מדהים לגלות מה קורה על הרציף בבנימינה.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    },
  ],
  'stage-song-roof-chords': [
    {
      id: 'rev-5',
      authorId: 'seed-stage-noa',
      authorName: 'נועה הלוי · מחברת לילה',
      authorAvatar: GENERATED_ASSETS.avatarArtist,
      lensHe: 'הצעה עדינה לליטוש',
      body: 'לגמרי כן ל-Bridge קצר של 4 שורות שקטות (רק פריטה איטית) לפני הפזמון האחרון — זה ירים את השיא של השיר!',
      createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    },
  ],
  'stage-book-glass-library': [
    {
      id: 'rev-6',
      authorId: 'seed-stage-omer',
      authorName: 'עומר בר-לב',
      authorAvatar: GENERATED_ASSETS.avatarOmer,
      lensHe: 'מה אהבתי במיוחד',
      body: 'הרעיון של מדפים שמסודרים לפי רגשות ולא לפי שמות סופרים הוא זהב טהור. ממש בא לי לקרוא את ההמשך.',
      createdAt: new Date(Date.now() - 1000 * 60 * 210).toISOString(),
    },
  ],
  'stage-heart-letter-19': [
    {
      id: 'rev-7',
      authorId: 'seed-stage-yael',
      authorName: 'יעל שפירא',
      authorAvatar: GENERATED_ASSETS.avatarShlishYael,
      lensHe: 'ביקורת בונה מהלב',
      body: 'העלית לי חיוך ודמעה קטנה. בדיוק המילים שכל נער/ה לפני גיוס צריכים לקרוא.',
      createdAt: new Date(Date.now() - 1000 * 60 * 280).toISOString(),
    },
  ],
  'stage-song-gold-horizon': [
    {
      id: 'rev-8',
      authorId: 'seed-stage-noa',
      authorName: 'נועה הלוי · מחברת לילה',
      authorAvatar: GENERATED_ASSETS.avatarArtist,
      lensHe: 'מה אהבתי במיוחד',
      body: 'ניגנתי את האקורדים עכשיו בבית — המעבר מ-F ל-G בפזמון זורם מושלם ומרגיש ממש כמו שיר רדיו ישראלי!',
      createdAt: new Date(Date.now() - 1000 * 60 * 22).toISOString(),
    },
    {
      id: 'rev-9',
      authorId: 'seed-stage-yuval',
      authorName: 'יובל כרמי',
      authorAvatar: GENERATED_ASSETS.avatarYuval,
      lensHe: 'משפט שנשאר איתי',
      body: '"יש אור זהב מעל הים גם אחרי יום ארוך" — שורה שמרימה את הלב בשנייה.',
      createdAt: new Date(Date.now() - 1000 * 60 * 11).toISOString(),
    },
  ],
  'stage-story-chiangmai-coffee': [
    {
      id: 'rev-10',
      authorId: 'seed-stage-yael',
      authorName: 'יעל שפירא',
      authorAvatar: GENERATED_ASSETS.avatarShlishYael,
      lensHe: 'מה אהבתי במיוחד',
      body: 'הרגשתי לרגע שאני עומדת בתור לקפה בצ׳יאנג מאי עם הריח של הלילה. סיום מקסים ומחבר!',
      createdAt: new Date(Date.now() - 1000 * 60 * 44).toISOString(),
    },
  ],
};

export const STAGE_DEFAULT_AUTHOR_SPACES: Record<string, StageAuthorSpace> = {
  'seed-stage-noa': {
    authorId: 'seed-stage-noa',
    displayName: 'נועה הלוי · מחברת לילה',
    penName: 'מחברת לילה',
    avatarUrl: GENERATED_ASSETS.avatarArtist,
    city: 'תל אביב-יפו',
    paperTheme: 'parchment',
    writingMood: 'קפה שחור, חלון פתוח וגשם קל',
    heartDedication: 'מוקדש לכל מי שכותב בפתקים של הטלפון בשתיים בלילה.',
    aboutStage: 'כותבת שירה עירונית, רשימות קצרות ויומני לילה מאז התיכון. תמיד שמחה למשוב אמיתי מהלב ולשיתופי פעולה עם מלחינים.',
    favoriteGenres: ['שירה ופואמה', 'מהלב · יומן אישי'],
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO',
    spotifyTitle: 'Peaceful Piano',
    endorsementsCount: 38,
  },
  'seed-stage-omer': {
    authorId: 'seed-stage-omer',
    displayName: 'עומר בר-לב',
    penName: 'הקרון השלישי',
    avatarUrl: GENERATED_ASSETS.avatarOmer,
    city: 'חיפה',
    paperTheme: 'midnight',
    writingMood: 'בנסיעה בין חיפה לתל אביב עם אוזניות',
    heartDedication: 'לסיפורים שנולדים בין תחנות רכבת ושיחות עם זרים.',
    aboutStage: 'סטודנט וכותב סיפורים קצרים ונובלות ריאליסטיות ישראליות. מאמין בביקורת עמיתים כנה שבונה את הכתיבה.',
    favoriteGenres: ['סיפור קצר ונובלה', 'פרק מספר'],
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn',
    spotifyTitle: 'lofi beats',
    endorsementsCount: 29,
  },
  'seed-stage-tomer': {
    authorId: 'seed-stage-tomer',
    displayName: 'תומר דהן · מילים ואקורדים',
    penName: 'גג פתוח',
    avatarUrl: GENERATED_ASSETS.avatarDj,
    city: 'ראשון לציון',
    paperTheme: 'forest',
    writingMood: 'גיטרה אקוסטית על הגג',
    heartDedication: 'כותב מילים שמחפשות לחן, או לחנים שמחפשים בית.',
    aboutStage: 'כותב ומלחין צעיר, משתף כאן טקסטים לשירים לפני הקלטה כדי לקבל פידבק מהקהילה.',
    favoriteGenres: ['מילים לשירים', 'שירה ופואמה'],
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn',
    spotifyTitle: 'lofi beats',
    endorsementsCount: 24,
  },
  'seed-stage-yael': {
    authorId: 'seed-stage-yael',
    displayName: 'יעל שפירא',
    penName: 'ספריית נחלאות',
    avatarUrl: GENERATED_ASSETS.avatarShlishYael,
    city: 'ירושלים',
    paperTheme: 'roseink',
    writingMood: 'תה נענע ופרק חדש על השולחן',
    heartDedication: 'לעולמות דמיוניים שמתחבאים בסמטאות של ירושלים.',
    aboutStage: 'כותבת את ספר הפנטזיה העירונית הראשון שלי, פרק אחרי פרק כאן בבמה. כל תגובה והערת עריכה נותנות לי כוח להמשיך.',
    favoriteGenres: ['פרק מספר', 'סיפור קצר ונובלה'],
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO',
    spotifyTitle: 'Peaceful Piano',
    endorsementsCount: 44,
  },
  'seed-stage-yuval': {
    authorId: 'seed-stage-yuval',
    displayName: 'יובל כרמי',
    penName: 'פתקים מהדרך',
    avatarUrl: GENERATED_ASSETS.avatarYuval,
    city: 'מודיעין-מכבים-רעות',
    paperTheme: 'parchment',
    writingMood: 'רגוע ומהורהר אחרי שחרור',
    heartDedication: 'למילים פשוטות שמחבקות ברגעים שצריך.',
    aboutStage: 'כותב מכתבים, מחשבות מהצבא ומהחיים שאחרי. כאן כדי לשתף מהלב ולקרוא יוצרים אחרים.',
    favoriteGenres: ['מהלב · יומן אישי', 'שירה ופואמה'],
    spotifyUrl: 'https://open.spotify.com/show/2Shpxw7dPoxRJCdfFXTWLE',
    spotifyTitle: 'Philosophize This!',
    endorsementsCount: 51,
  },
};

export function estimateReadingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 160));
}

export function parsePeerReviewComment(body: string): { lensHe: string | null; text: string } {
  const match = body.match(/^\[משוב:\s*([^\]]+)\]\s*([\s\S]*)$/);
  if (!match) return { lensHe: null, text: body };
  return {
    lensHe: match[1].trim(),
    text: match[2].trim(),
  };
}
