import type { MemberGender, PublicProfile } from '../types/portal';
import {
  matchesGlobalIsraeliHub,
  type GlobalIsraeliHubId,
} from '../core/locale/LocaleContext';

// Local bundled high-res portraits (guaranteed crisp photos — zero broken external links)
import portraitMaya from '../assets/images/avatar_maya_1796946818259.webp';
import portraitNoa from '../assets/images/avatar_noa_1796946818262.webp';
import portraitLihi from '../assets/images/avatar_member_lihi_1796962323434.webp';
import portraitRotem from '../assets/images/avatar_member_rotem_1796962326383.webp';
import portraitYael from '../assets/images/avatar_shlish_yael_1796959675463.webp';
import portraitArtist from '../assets/images/avatar_set_artist_1796984504156.webp';

import portraitOmer from '../assets/images/avatar_omer_1796946818274.webp';
import portraitAlon from '../assets/images/avatar_babylee_alon_1796959676532.webp';
import portraitTomer from '../assets/images/avatar_member_tomer_1796962325739.webp';
import portraitYuval from '../assets/images/avatar_member_yuval_1796962322166.webp';
import portraitYonatan from '../assets/images/avatar_shlish_yonatan_1796959674296.webp';
import portraitCoder from '../assets/images/avatar_set_coder_1796984503887.webp';
import portraitDj from '../assets/images/avatar_set_dj_1796984503691.webp';
import portraitGamer from '../assets/images/avatar_set_gamer_1796984502219.webp';

export type DatingSeedCategory = 'dating' | 'friends' | 'postArmy' | 'weekend';
export type DatingSeedLocale = 'IL' | 'US';

export interface DatingSeedProfile extends PublicProfile {
  category: DatingSeedCategory;
  hubId: GlobalIsraeliHubId;
  locale: DatingSeedLocale;
  isDemo: true;
  seed: true;
  isSeed: true;
  dailyOffsetMinutes: number;
  lastActiveIso: string;
  lastActiveLabel: string;
}

interface RawSeedProfileSpec {
  uid: string;
  displayName: string;
  handle: string;
  age: number;
  gender: MemberGender;
  city: string;
  hubId: GlobalIsraeliHubId;
  category: DatingSeedCategory;
  avatarUrl: string;
  bio: string;
  topics: string[];
  datingLookingFor: string;
  datingIntent: NonNullable<PublicProfile['datingIntent']>;
  occupation: string;
  icebreaker: string;
  quote: string;
  dailyOffsetMinutes: number;
}

const RAW_DATING_SEED_PROFILES: readonly RawSeedProfileSpec[] = [
  // ── 1. דייטים (dating) — 7 פרופילים (ישראל + תפוצות) ─────────────────
  {
    uid: 'seed-dating-il-01',
    displayName: 'נועה לוי',
    handle: 'noa_levy_tlv',
    age: 26,
    gender: 'female',
    city: 'תל אביב-יפו',
    hubId: 'tlv',
    category: 'dating',
    avatarUrl: portraitNoa,
    bio: 'מעצבת מוצר, מכורה לקפה הפוך חזק, שקיעות בחוף גורדון והופעות אינדי קטנות. מחפשת חיבור אמיתי עם הומור עצמי.',
    topics: ['קפה', 'ים', 'עיצוב', 'הופעות'],
    datingLookingFor: 'קשר רציני ודייטים עם כימיה אמיתית',
    datingIntent: 'קשר רציני',
    occupation: 'מעצבת UI/UX',
    icebreaker: 'מה הקפה הכי טוב בעיר שאף אחד לא מכיר?',
    quote: 'השיחות הכי טובות מתחילות ב-23:00 בדרך חזרה מהים.',
    dailyOffsetMinutes: 6,
  },
  {
    uid: 'seed-dating-il-02',
    displayName: 'עומר כהן',
    handle: 'omer_cohen_rg',
    age: 28,
    gender: 'male',
    city: 'רמת גן',
    hubId: 'tlv',
    category: 'dating',
    avatarUrl: portraitOmer,
    bio: 'מהנדס תוכנה שאוהב לבשל פסטה ביתית, לרוץ בפארק הירקון ולטוס לסופ״שים ספונטניים באירופה.',
    topics: ['בישול', 'ריצה', 'טכנולוגיה', 'טיולים'],
    datingLookingFor: 'זוגיות אמיתית ודייטים קלילים',
    datingIntent: 'קשר רציני',
    occupation: 'מהנדס פולסטאק',
    icebreaker: 'פסטה אדומה או פסטו ביתי בדייט ראשון?',
    quote: 'אם הצלחנו לצחוק מהדקה הראשונה — כבר ניצחנו.',
    dailyOffsetMinutes: 19,
  },
  {
    uid: 'seed-dating-il-03',
    displayName: 'מאיה שפירא',
    handle: 'maya_shapira_hz',
    age: 25,
    gender: 'female',
    city: 'הרצליה',
    hubId: 'tlv',
    category: 'dating',
    avatarUrl: portraitMaya,
    bio: 'גולשת גלים בשישי בבוקר, צלמת חובבת ואוהבת מסעדות אסייתיות. מחפשת מישהו קליל שיודע ליהנות מהחיים.',
    topics: ['גלישה', 'צילום', 'סושי', 'ים'],
    datingLookingFor: 'דייטים וזוגיות זורמת',
    datingIntent: 'חברות ודייטים',
    occupation: 'מנהלת שיווק דיגיטלי',
    icebreaker: 'חוף בוקר עם קפה או בר יין בערב?',
    quote: 'שמש, מלח בשיער ופלייליסט טוב באוטו.',
    dailyOffsetMinutes: 42,
  },
  {
    uid: 'seed-dating-il-04',
    displayName: 'אלון ברק',
    handle: 'alon_barak_jlm',
    age: 31,
    gender: 'male',
    city: 'ירושלים',
    hubId: 'tlv',
    category: 'dating',
    avatarUrl: portraitAlon,
    bio: 'אדריכל ירושלמי, אוהב שוק מחנה יהודה בשישי, יין טוב וטיולי מדבר בחורף. מחפש שותפה אמיתית לדרך.',
    topics: ['אדריכלות', 'יין', 'טיולי מדבר', 'מוזיקה'],
    datingLookingFor: 'קשר רציני ומשמעותי',
    datingIntent: 'קשר רציני',
    occupation: 'אדריכל',
    icebreaker: 'מה הפינה הכי יפה בירושלים בעינייך?',
    quote: 'מעריך כנות, חיוך טוב וסקרנות לעולם.',
    dailyOffsetMinutes: 95,
  },
  {
    uid: 'seed-dating-la-01',
    displayName: 'דנה רוזן',
    handle: 'dana_rosen_la',
    age: 27,
    gender: 'female',
    city: 'לוס אנג׳לס',
    hubId: 'la',
    category: 'dating',
    avatarUrl: portraitNoa,
    bio: 'ישראלית ב-LA כבר שנתיים, עובדת בהפקות תוכן ומכורה לטיולי שקיעה בווניס ביץ׳ ושקשוקה בשישי בבוקר.',
    topics: ['לוס אנג׳לס', 'קולנוע', 'ים', 'אוכל ישראלי'],
    datingLookingFor: 'דייטים עם ישראלים ב-LA וחיבור אמיתי',
    datingIntent: 'קשר רציני',
    occupation: 'מפיקת תוכן ב-LA',
    icebreaker: 'איפה יש את החומוס הכי קרוב לארץ בלוס אנג׳לס?',
    quote: 'שמש של קליפורניה אבל הלב תמיד בתל אביב.',
    dailyOffsetMinutes: 8,
  },
  {
    uid: 'seed-dating-nyc-01',
    displayName: 'ליאור מנדל',
    handle: 'lior_mandel_nyc',
    age: 29,
    gender: 'male',
    city: 'ניו יורק',
    hubId: 'nyc',
    category: 'dating',
    avatarUrl: portraitOmer,
    bio: 'מנהל מוצר בסטארטאפ במנהטן, גר בברוקלין. אוהב ג׳אז, ריצות בסנטרל פארק וארוחות שישי עם חבר׳ה מהארץ.',
    topics: ['ניו יורק', 'הייטק', 'ג׳אז', 'ריצה'],
    datingLookingFor: 'זוגיות אמיתית ודייטים בניו יורק',
    datingIntent: 'קשר רציני',
    occupation: 'מנהל מוצר (NYC)',
    icebreaker: 'קפה בווסט וילג׳ או סיבוב בברוקלין בשבת?',
    quote: 'העיר הכי מהירה בעולם, אבל בדייט טוב עוצרים את הזמן.',
    dailyOffsetMinutes: 23,
  },
  {
    uid: 'seed-dating-ldn-01',
    displayName: 'תמר הראל',
    handle: 'tamar_harel_ldn',
    age: 28,
    gender: 'female',
    city: 'לונדון',
    hubId: 'london',
    category: 'dating',
    avatarUrl: portraitYael,
    bio: 'מעצבת פנים בלונדון, חובבת שווקי סופ״ש בשורדיץ׳, תיאטרון וכוס תה חם ביום גשום. אשמח להכיר מישהו ישראלי כאן.',
    topics: ['לונדון', 'עיצוב', 'תיאטרון', 'שווקים'],
    datingLookingFor: 'דייטים וקשר משמעותי בלונדון',
    datingIntent: 'קשר רציני',
    occupation: 'מעצבת פנים בלונדון',
    icebreaker: 'שורדיץ׳ בשבת או פיקניק בהייד פארק כשיש שמש?',
    quote: 'גם בגשם של לונדון הכי כיף לדבר עברית.',
    dailyOffsetMinutes: 51,
  },

  // ── 2. חברות (friends) — 7 פרופילים (ישראל + תפוצות) ──────────────────
  {
    uid: 'seed-dating-il-05',
    displayName: 'ליהי מזרחי',
    handle: 'lihi_mizrahi_hf',
    age: 24,
    gender: 'female',
    city: 'חיפה',
    hubId: 'tlv',
    category: 'friends',
    avatarUrl: portraitLihi,
    bio: 'סטודנטית לפסיכולוגיה, חדשה יחסית בחיפה ומחפשת חברים וחברות לקפה בעיר התחתית, סרטים ושיחות עמוקות.',
    topics: ['קפה', 'פסיכולוגיה', 'קולנוע', 'שיחות'],
    datingLookingFor: 'חברות ושיחה טובה בלי לחץ',
    datingIntent: 'חברות ושיחה (לא רומנטי)',
    occupation: 'סטודנטית לפסיכולוגיה',
    icebreaker: 'איזה סרט אחרון גרם לך לחשוב עליו יומיים?',
    quote: 'תמיד שמחה להכיר אנשים עם וייב רגוע ואמיתי.',
    dailyOffsetMinutes: 14,
  },
  {
    uid: 'seed-dating-il-06',
    displayName: 'תומר אברהמי',
    handle: 'tomer_avrahami_tlv',
    age: 27,
    gender: 'male',
    city: 'תל אביב-יפו',
    hubId: 'tlv',
    category: 'friends',
    avatarUrl: portraitTomer,
    bio: 'גיימר, חובב פודקאסטים וסטנדאפ. מחפש חבר׳ה טובים לערבי משחקי קופסה, בירה בבר שכונתי ואימוני כושר.',
    topics: ['גיימינג', 'סטנדאפ', 'פודקאסטים', 'כושר'],
    datingLookingFor: 'חברים חדשים, שיחות ותחביבים משותפים',
    datingIntent: 'חברות ושיחה (לא רומנטי)',
    occupation: 'אנליסט דאטה',
    icebreaker: 'מי הסטנדאפיסט הישראלי הכי מצחיק כרגע?',
    quote: 'חברות טובה נמדדת בכמות המימים ששולחים ביום.',
    dailyOffsetMinutes: 33,
  },
  {
    uid: 'seed-dating-il-07',
    displayName: 'יעל דגן',
    handle: 'yael_dagan_ks',
    age: 29,
    gender: 'female',
    city: 'כפר סבא',
    hubId: 'tlv',
    category: 'friends',
    avatarUrl: portraitYael,
    bio: 'אוהבת יוגה, ספרים טובים וטיולי שבת בצפון. מחפשת מעגל חברתי איכותי לאנשים שאוהבים טבע ושיחה.',
    topics: ['יוגה', 'ספרים', 'טבע', 'קפה'],
    datingLookingFor: 'חברות אמת ושותפים לטיולי שבת',
    datingIntent: 'חברות ושיחה (לא רומנטי)',
    occupation: 'מורה ליוגה ומעצבת',
    icebreaker: 'ספר חובה אחד שהיית ממליץ/ה לכל אחד?',
    quote: 'חיוך קטן ושקט פנימי עושים את כל ההבדל.',
    dailyOffsetMinutes: 74,
  },
  {
    uid: 'seed-dating-il-08',
    displayName: 'יונתן פרידמן',
    handle: 'yonatan_fried_bs',
    age: 25,
    gender: 'male',
    city: 'באר שבע',
    hubId: 'tlv',
    category: 'friends',
    avatarUrl: portraitYonatan,
    bio: 'סטודנט להנדסת חשמל בבן-גוריון, מנגן בגיטרה ומכין קפה שחור בשטח. מחפש חברים ללימודים, מוזיקה ופק״ל קפה.',
    topics: ['גיטרה', 'סטודנטים', 'פק״ל קפה', 'טיולים'],
    datingLookingFor: 'חברים חדשים ללימודים ומוזיקה',
    datingIntent: 'שותפים לתחביבים',
    occupation: 'סטודנט להנדסה',
    icebreaker: 'קפה שחור עם הל או בלי הל?',
    quote: 'גיטרה, מדבר וחבר׳ה טובים — לא צריך יותר.',
    dailyOffsetMinutes: 145,
  },
  {
    uid: 'seed-dating-la-02',
    displayName: 'אורי גלעד',
    handle: 'ori_gilad_la',
    age: 26,
    gender: 'male',
    city: 'לוס אנג׳לס',
    hubId: 'la',
    category: 'friends',
    avatarUrl: portraitTomer,
    bio: 'עברתי לוואלי לפני חצי שנה לעבודה בהייטק. מחפש חבר׳ה ישראלים להייקים בראניון קניון, כדורסל בסופ״ש וקפה.',
    topics: ['לוס אנג׳לס', 'הייקים', 'כדורסל', 'הייטק'],
    datingLookingFor: 'חברים ישראלים בלוס אנג׳לס והוואלי',
    datingIntent: 'חברות ושיחה (לא רומנטי)',
    occupation: 'מפתח תוכנה ב-LA',
    icebreaker: 'ראניון קניון בבוקר או חוף סנטה מוניקה?',
    quote: 'הכי כיף לבנות כאן משפחה קטנה של חברים מהארץ.',
    dailyOffsetMinutes: 11,
  },
  {
    uid: 'seed-dating-nyc-02',
    displayName: 'מיכל ספיר',
    handle: 'michal_sapir_nyc',
    age: 25,
    gender: 'female',
    city: 'ניו יורק',
    hubId: 'nyc',
    category: 'friends',
    avatarUrl: portraitLihi,
    bio: 'לומדת תואר שני ב-NYU ומחפשת חברות וחברים לארוחות שישי, מוזיאונים וקפה טוב בוויליאמסבורג.',
    topics: ['ניו יורק', 'סטודנטים', 'אמנות', 'ארוחות שישי'],
    datingLookingFor: 'חברות וחברים ישראלים בניו יורק',
    datingIntent: 'חברות ושיחה (לא רומנטי)',
    occupation: 'סטודנטית ב-NYU',
    icebreaker: 'איזה בית קפה בברוקלין מרגיש הכי בבית?',
    quote: 'אין כמו ארוחת שישי ישראלית בלב מנהטן.',
    dailyOffsetMinutes: 44,
  },
  {
    uid: 'seed-dating-ber-01',
    displayName: 'נעם ארבל',
    handle: 'noam_arbel_ber',
    age: 30,
    gender: 'male',
    city: 'ברלין',
    hubId: 'berlin',
    category: 'friends',
    avatarUrl: portraitCoder,
    bio: 'גר בקרויצברג, עובד מרחוק ומארגן מפגשי קפה ונטוורקינג לישראלים בברלין. תמיד שמח לעזור עם טיפים ל-Anmeldung וויזה.',
    topics: ['ברלין', 'עבודה מרחוק', 'קפה', 'מוזיקה'],
    datingLookingFor: 'קהילה, חברים ושיחות בברלין',
    datingIntent: 'חברות ושיחה (לא רומנטי)',
    occupation: 'מפתח מרחוק בברלין',
    icebreaker: 'איזה שכונה בברלין הכי מתאימה לישראלים חדשים?',
    quote: 'אם שרדת את הבירוקרטיה הגרמנית — אנחנו כבר חברים.',
    dailyOffsetMinutes: 64,
  },

  // ── 3. טיול אחרי צבא (postArmy) — 7 פרופילים (ישראל + תאילנד + ברלין) ─
  {
    uid: 'seed-dating-il-09',
    displayName: 'רותם גולדברג',
    handle: 'rotem_gold_nt',
    age: 22,
    gender: 'female',
    city: 'נתניה',
    hubId: 'tlv',
    category: 'postArmy',
    avatarUrl: portraitRotem,
    bio: 'משוחררת טרייה! מתכננת טיול של חודשיים לתאילנד ווייטנאם בחורף הקרוב — צלילות, איים ואוכל רחוב. מחפשת שותפים זורמים.',
    topics: ['תאילנד', 'טיול אחרי צבא', 'צלילה', 'איים'],
    datingLookingFor: 'שותפים לטיול אחרי צבא בתאילנד והמזרח',
    datingIntent: 'שותפים לתחביבים',
    occupation: 'משוחררת טרייה · ברמנית',
    icebreaker: 'קופנגן וקו טאו או צפון תאילנד וצ׳אנג מאי?',
    quote: 'מוצ׳ילה על הגב וכרטיס פתוח — יאללה יוצאים.',
    dailyOffsetMinutes: 5,
  },
  {
    uid: 'seed-dating-il-10',
    displayName: 'יובל כץ',
    handle: 'yuval_katz_rlz',
    age: 23,
    gender: 'male',
    city: 'ראשון לציון',
    hubId: 'tlv',
    category: 'postArmy',
    avatarUrl: portraitYuval,
    bio: 'אחרי שירות קרבי, טס לדרום אמריקה (פרו, בוליביה וקולומביה) לטרקים והרפתקאות. מחפש שותף/ה עם ראש פתוח.',
    topics: ['דרום אמריקה', 'טרקים', 'טיול אחרי צבא', 'צילום'],
    datingLookingFor: 'שותפים לטיול הגדול בדרום אמריקה',
    datingIntent: 'שותפים לתחביבים',
    occupation: 'עובד מועדפת וחוסך לטיול',
    icebreaker: 'סנטה קרוז בפרו או קרנבל בברזיל?',
    quote: 'החוויות הכי מטורפות קורות כשיוצאים מהמסלול.',
    dailyOffsetMinutes: 27,
  },
  {
    uid: 'seed-dating-il-11',
    displayName: 'שירה אלמוג',
    handle: 'shira_almog_el',
    age: 21,
    gender: 'female',
    city: 'אילת',
    hubId: 'tlv',
    category: 'postArmy',
    avatarUrl: portraitArtist,
    bio: 'עובדת מועדפת באילת כדי לחסוך לטיול ביפן ותאילנד. אוהבת שנירקול, ציור ומוזיקה חיה. בואו לתכנן מסלול ביחד!',
    topics: ['יפן', 'תאילנד', 'אמנות', 'ים'],
    datingLookingFor: 'שותפים וחברים לטיול אחרי צבא',
    datingIntent: 'שותפים לתחביבים',
    occupation: 'מועדפת באילת · מאיירת',
    icebreaker: 'טוקיו וקיוטו או חופים בתאילנד קודם?',
    quote: 'אוספת חותמות בדרכון וחברים מכל מקום.',
    dailyOffsetMinutes: 61,
  },
  {
    uid: 'seed-dating-il-12',
    displayName: 'דניאל חזן',
    handle: 'daniel_hazan_tlv',
    age: 23,
    gender: 'male',
    city: 'תל אביב-יפו',
    hubId: 'tlv',
    category: 'postArmy',
    avatarUrl: portraitCoder,
    bio: 'השתחררתי מ-8200, טס לחודש בסרי לנקה לגלוש ואז ממשיך לתאילנד. מחפש חבר׳ה סבבה לגלישה, מסיבות חוף וטיולים.',
    topics: ['סרי לנקה', 'גלישה', 'טיול אחרי צבא', 'מוזיקה'],
    datingLookingFor: 'שותפים לטיול גלישה אחרי צבא',
    datingIntent: 'שותפים לתחביבים',
    occupation: 'משוחרר טרי · מפתח',
    icebreaker: 'איזה יעד נמצא אצלך בראש הרשימה לטיול הגדול?',
    quote: 'גלים בבוקר, שקיעה בערב, אפס דאגות.',
    dailyOffsetMinutes: 112,
  },
  {
    uid: 'seed-dating-th-01',
    displayName: 'הילה עמר',
    handle: 'hila_amar_th',
    age: 22,
    gender: 'female',
    city: 'קופנגן, תאילנד',
    hubId: 'thailand',
    category: 'postArmy',
    avatarUrl: portraitRotem,
    bio: 'כבר חודש בתאילנד אחרי שחרור! עכשיו בקופנגן ובשבוע הבא עולה לצ׳אנג מאי. מי בסביבה לצלילות, קטנועים ושייק מנגו?',
    topics: ['תאילנד', 'קופנגן', 'טיול אחרי צבא', 'צלילה'],
    datingLookingFor: 'ישראלים בתאילנד לטיולים וחופים',
    datingIntent: 'שותפים לתחביבים',
    occupation: 'מטיילת בתאילנד',
    icebreaker: 'חוף זן ביץ׳ בשקיעה או קורס צלילה בקו טאו?',
    quote: 'החיים נראים אחרת עם שייק מנגו ב-40 באט.',
    dailyOffsetMinutes: 9,
  },
  {
    uid: 'seed-dating-th-02',
    displayName: 'אדם שטרן',
    handle: 'adam_stern_bkk',
    age: 24,
    gender: 'male',
    city: 'בנגקוק, תאילנד',
    hubId: 'thailand',
    category: 'postArmy',
    avatarUrl: portraitYuval,
    bio: 'נווד דיגיטלי ומשוחרר טרי שמשלב עבודה מרחוק עם טיול במזרח. עכשיו בבנגקוק וממשיך לאיים — אשמח לחבר׳ה ישראלים!',
    topics: ['תאילנד', 'נוודות דיגיטלית', 'בנגקוק', 'אוכל רחוב'],
    datingLookingFor: 'שותפים לטיול ולעבודה מבתי קפה בתאילנד',
    datingIntent: 'שותפים לתחביבים',
    occupation: 'פרילנסר ונווד דיגיטלי',
    icebreaker: 'פאד תאי ברחוב או קאו סאן בערב?',
    quote: 'לפטופ בתיק, כפכפים ברגליים.',
    dailyOffsetMinutes: 35,
  },
  {
    uid: 'seed-dating-ber-02',
    displayName: 'מורן כרמלי',
    handle: 'moran_carmeli_ber',
    age: 23,
    gender: 'female',
    city: 'ברלין',
    hubId: 'berlin',
    category: 'postArmy',
    avatarUrl: portraitArtist,
    bio: 'טסה אחרי צבא לטיול רכבות באירופה — מתחילה משבועיים בברלין וממשיכה לפראג ואמסטרדם. מחפשת שותפים לדרך.',
    topics: ['ברלין', 'אירופה', 'טיול אחרי צבא', 'אמנות'],
    datingLookingFor: 'שותפים לטיול אירופה אחרי צבא',
    datingIntent: 'שותפים לתחביבים',
    occupation: 'מטיילת באירופה',
    icebreaker: 'גלריות ושווקי פשפשים או חיי לילה בברלין?',
    quote: 'כרטיס רכבת פתוח וסקרנות בלי סוף.',
    dailyOffsetMinutes: 82,
  },

  // ── 4. חמשוש ספונטני (weekend) — 7 פרופילים (ישראל + LA + לונדון + תאילנד)
  {
    uid: 'seed-dating-il-13',
    displayName: 'אלה ברנע',
    handle: 'ella_barnea_tlv',
    age: 24,
    gender: 'female',
    city: 'תל אביב-יפו',
    hubId: 'tlv',
    category: 'weekend',
    avatarUrl: portraitMaya,
    bio: 'חמישי בערב בשבילי זה גג בתל אביב, טכנו רך או קוקטייל טוב וספונטניות מלאה. מי יוצא/ת הערב?',
    topics: ['חמשוש', 'רופטופ', 'חיי לילה', 'קוקטיילים'],
    datingLookingFor: 'חמשוש ספונטני, מסיבות ובילויים',
    datingIntent: 'חברות ודייטים',
    occupation: 'מפיקת אירועים',
    icebreaker: 'מסיבת טכנו, דאנסבר או בר שכונתי בחמישי?',
    quote: 'התוכניות הכי טובות נסגרות ב-21:30 בחמישי.',
    dailyOffsetMinutes: 4,
  },
  {
    uid: 'seed-dating-il-14',
    displayName: 'איתי מור',
    handle: 'itay_mor_dj',
    age: 26,
    gender: 'male',
    city: 'תל אביב-יפו',
    hubId: 'tlv',
    category: 'weekend',
    avatarUrl: portraitDj,
    bio: 'DJ ומפיק מוזיקה אלקטרונית בסופ״שים. תמיד יודע איפה המסיבה הכי טובה בעיר ואיפה יש אפרטר טוב בשישי בצהריים.',
    topics: ['DJ', 'חיי לילה', 'חמשוש', 'מוזיקה אלקטרונית'],
    datingLookingFor: 'ספונטניות בחמשוש ומסיבות טובות',
    datingIntent: 'חברות ודייטים',
    occupation: 'DJ ומפיק מוזיקלי',
    icebreaker: 'טראנס, האוס או מיינסטרים ברחבה?',
    quote: 'מוזיקה טובה מחברת אנשים בשנייה.',
    dailyOffsetMinutes: 16,
  },
  {
    uid: 'seed-dating-il-15',
    displayName: 'עדי נחום',
    handle: 'adi_nahum_hz',
    age: 22,
    gender: 'female',
    city: 'הרצליה',
    hubId: 'tlv',
    category: 'weekend',
    avatarUrl: portraitNoa,
    bio: 'סוגרת חמשוש בבית אחרי שבוע עמוס — בא לי ים בשישי, גלידה טובה ויציאה ספונטנית בחמישי בלילה.',
    topics: ['חמשוש', 'ים', 'בילויים', 'מוזיקה'],
    datingLookingFor: 'חמשוש ספונטני והיכרויות קלילות',
    datingIntent: 'חברות ודייטים',
    occupation: 'חיילת בקבע',
    icebreaker: 'חמישי לילה בעיר או שישי צהריים בחוף?',
    quote: 'כשהחמשוש מגיע — מנצלים כל רגע.',
    dailyOffsetMinutes: 38,
  },
  {
    uid: 'seed-dating-il-16',
    displayName: 'גיא סלע',
    handle: 'guy_sela_hf',
    age: 25,
    gender: 'male',
    city: 'חיפה',
    hubId: 'tlv',
    category: 'weekend',
    avatarUrl: portraitGamer,
    bio: 'אוהב ברים בעיר התחתית, הופעות רוק וגיחות ספונטניות לכנרת בשישי-שבת. זורם על כל רעיון טוב לסופ״ש.',
    topics: ['חמשוש', 'הופעות', 'כנרת', 'ברים'],
    datingLookingFor: 'יציאות חמשוש וטיולים ספונטניים',
    datingIntent: 'חברות ודייטים',
    occupation: 'עורך וידאו',
    icebreaker: 'עיר תחתית בחמישי או נסיעה ספונטנית לכנרת?',
    quote: 'אפס פוזה, רק וייב טוב ואנשים שמחים.',
    dailyOffsetMinutes: 88,
  },
  {
    uid: 'seed-dating-la-03',
    displayName: 'שני אברמוב',
    handle: 'shani_la_wknd',
    age: 25,
    gender: 'female',
    city: 'לוס אנג׳לס',
    hubId: 'la',
    category: 'weekend',
    avatarUrl: portraitMaya,
    bio: 'בסופ״ש ב-LA הכי כיף רופטופ בהוליווד, מסיבת בריכה או רוד-טריפ ספונטני לג׳ושוע טרי. מי זורם/ת?',
    topics: ['לוס אנג׳לס', 'רופטופ', 'חמשוש', 'רוד-טריפ'],
    datingLookingFor: 'בילויים וסופ״שים ספונטניים ב-LA',
    datingIntent: 'חברות ודייטים',
    occupation: 'יזמת ומפיקת אירועים',
    icebreaker: 'רופטופ בווסט הוליווד או סופ״ש במאליבו?',
    quote: 'הסופ״שים הכי טובים הם אלה שלא תוכננו מראש.',
    dailyOffsetMinutes: 3,
  },
  {
    uid: 'seed-dating-ldn-02',
    displayName: 'רועי זילבר',
    handle: 'roei_zilber_ldn',
    age: 27,
    gender: 'male',
    city: 'לונדון',
    hubId: 'london',
    category: 'weekend',
    avatarUrl: portraitDj,
    bio: 'מנגן האוס במסיבות קטנות במזרח לונדון ותמיד בעניין של הופעה חיה או פאב שכונתי בסופ״ש עם ישראלים.',
    topics: ['לונדון', 'DJ', 'הופעות', 'חיי לילה'],
    datingLookingFor: 'יציאות סופ״ש והופעות בלונדון',
    datingIntent: 'חברות ודייטים',
    occupation: 'מפיק מוזיקלי בלונדון',
    icebreaker: 'פאב קלאסי בסוהו או מועדון אלקטרוני בשורדיץ׳?',
    quote: 'מוזיקה טובה והרבה צחוקים — זה כל הסיפור.',
    dailyOffsetMinutes: 21,
  },
  {
    uid: 'seed-dating-th-03',
    displayName: 'אופיר לוי',
    handle: 'ofir_levy_bkk',
    age: 26,
    gender: 'male',
    city: 'בנגקוק, תאילנד',
    hubId: 'thailand',
    category: 'weekend',
    avatarUrl: portraitGamer,
    bio: 'בבנגקוק החודש — מחפש חבר׳ה ישראלים לרופטופים מטורפים, שווקי לילה וגיחה ספונטנית לפוקט או קופנגן בסופ״ש.',
    topics: ['תאילנד', 'בנגקוק', 'רופטופ', 'חמשוש'],
    datingLookingFor: 'חבר׳ה ישראלים לבילויים וסופ״שים בתאילנד',
    datingIntent: 'חברות ודייטים',
    occupation: 'עובד מרחוק מתאילנד',
    icebreaker: 'רופטופ בבנגקוק או טיסה ספונטנית לאיים בחמישי?',
    quote: 'בואו לנצל כל ערב בתאילנד עד הסוף.',
    dailyOffsetMinutes: 67,
  },
];

export function isDatingSeedProfileUid(uid?: string | null): boolean {
  return typeof uid === 'string' && uid.startsWith('seed-dating-');
}

export function getDailyRotationSeed(now: Date = new Date()): number {
  const key = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(
    now.getUTCDate(),
  ).padStart(2, '0')}`;
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function formatRelativeLastActive(
  minutesAgo: number,
  _locale: DatingSeedLocale = 'IL',
): string {
  const mins = Math.max(1, Math.round(minutesAgo));
  if (mins <= 8) return 'מחובר/ת עכשיו';
  if (mins < 60) return `לפני ${mins} דק׳`;
  if (mins < 360) {
    const hrs = Math.max(1, Math.round(mins / 60));
    return hrs === 1 ? 'לפני שעה' : `לפני ${hrs} שע׳`;
  }
  return 'פעיל/ה היום';
}

function seededShuffle<T>(items: T[], seed: number): T[] {
  const out = [...items];
  let state = (seed >>> 0) || 1;
  const nextRand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function hydrateSeedProfile(
  raw: RawSeedProfileSpec,
  daySeed: number,
  nowMs: number,
): DatingSeedProfile {
  const minutesAgo = ((raw.dailyOffsetMinutes + (daySeed % 97) * 7) % 420) + 2;
  const lastActiveMs = nowMs - minutesAgo * 60_000;
  const lastActiveIso = new Date(lastActiveMs).toISOString();
  const lastActiveLabel = formatRelativeLastActive(minutesAgo, 'IL');

  return {
    uid: raw.uid,
    displayName: raw.displayName,
    handle: raw.handle,
    avatarUrl: raw.avatarUrl,
    bio: raw.bio,
    city: raw.city,
    topics: raw.topics,
    flowers: 12 + (raw.dailyOffsetMinutes % 38),
    postsCount: 4 + (raw.age % 11),
    datingActive: true,
    datingAge: raw.age,
    datingLookingFor: raw.datingLookingFor,
    datingIntent: raw.datingIntent,
    isDiscoverable: true,
    isAdult: true,
    isOnline: minutesAgo <= 25,
    gender: raw.gender,
    occupation: raw.occupation,
    verified: true,
    icebreaker: raw.icebreaker,
    quote: raw.quote,
    activityStatusHe: lastActiveLabel,
    createdAtMs: lastActiveMs,
    category: raw.category,
    hubId: raw.hubId,
    locale: 'IL',
    isDemo: true,
    seed: true,
    isSeed: true,
    dailyOffsetMinutes: raw.dailyOffsetMinutes,
    lastActiveIso,
    lastActiveLabel,
  };
}

export function getRotatedDatingSeedProfiles(options?: {
  hubId?: GlobalIsraeliHubId;
  locale?: DatingSeedLocale;
  category?: DatingSeedCategory | 'all';
  shuffleSalt?: number;
  now?: Date;
}): DatingSeedProfile[] {
  const hubId: GlobalIsraeliHubId = options?.hubId ?? 'all';
  const category = options?.category ?? 'all';
  const shuffleSalt = options?.shuffleSalt ?? 0;
  const now = options?.now ?? new Date();
  const daySeed = getDailyRotationSeed(now);
  const nowMs = now.getTime();

  const byCategory = RAW_DATING_SEED_PROFILES.filter(
    (p) => category === 'all' || p.category === category,
  );
  const byHub =
    hubId === 'all'
      ? byCategory
      : byCategory.filter((p) => matchesGlobalIsraeliHub(hubId, p.city, p.hubId));

  // If a specific hub + strict category has no profiles, fall back to the full category pool
  const selected = byHub.length > 0 ? byHub : byCategory;
  const hydrated = selected.map((raw) => hydrateSeedProfile(raw, daySeed, nowMs));

  return seededShuffle(hydrated, daySeed + shuffleSalt * 7919);
}

export function findDatingSeedProfile(
  uid: string,
  now: Date = new Date(),
): DatingSeedProfile | undefined {
  const raw = RAW_DATING_SEED_PROFILES.find((p) => p.uid === uid);
  if (!raw) return undefined;
  return hydrateSeedProfile(raw, getDailyRotationSeed(now), now.getTime());
}
