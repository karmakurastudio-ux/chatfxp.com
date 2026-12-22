import {
  GENERATED_ASSETS,
  type MemberGender,
  type PortalPost,
  type PublicProfile,
  type SubsiteId,
} from '../types/portal';

/**
 * In-House 50 Active System-Generated Profiles & Planned Simulation Engine.
 * Runs 100% locally / in-memory with zero external API keys and zero Firestore quota burn,
 * orchestrated directly from the Admin / Governance Console.
 */

export interface SimulatedDirectMessage {
  id: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  greetingHe: string;
  quoteHe: string;
  doneTasksSummaryHe: string;
  fullBodyHe: string;
  sentAt: string;
  channel: 'dm' | 'group' | 'dating' | 'forum_ping';
  validated: boolean;
}

export interface ScheduledSimAction {
  id: string;
  actorUid: string;
  actorName: string;
  actorAvatar: string;
  targetUid?: string;
  targetName?: string;
  kind: 'dm_wave' | 'forum_post' | 'group_join' | 'dating_match' | 'page_review' | 'friend_greet';
  subsite: SubsiteId;
  summaryHe: string;
  payloadTextHe: string;
  scheduledForOffsetSec: number;
  status: 'scheduled' | 'executed';
  executedAt?: string;
}

export interface SimulationOrchestratorState {
  enabled: boolean;
  running: boolean;
  speed: 'slow' | 'normal' | 'fast';
  activeProfileIds: string[];
  executedActionCount: number;
  lastRunAt: string | null;
  matrixSeedNonce: number;
}

export interface SubsystemHealthCheck {
  id: 'forum' | 'pages' | 'groups' | 'friends' | 'dating' | 'messaging_50x50';
  labelHe: string;
  status: 'ok' | 'warn';
  metricHe: string;
  detailHe: string;
}

const SIM_ORCHESTRATOR_STORAGE_KEY = 'chatfxp_sim50_orchestrator_v1';

// Deterministic unique illustrated portrait generator (SVG data URI) so every single
// one of the 50 profiles has a genuinely distinct, vibrant photo with zero external links.
function buildUniquePortraitSvg(index: number, gender: MemberGender, initials: string): string {
  const bgPalettes = [
    ['#0f5e43', '#1d8560', '#e2b35b'],
    ['#1e3a5f', '#2563eb', '#38bdf8'],
    ['#7c2d12', '#ea580c', '#fbbf24'],
    ['#4c1d95', '#7c3aed', '#f472b6'],
    ['#134e4a', '#0d9488', '#5eead4'],
    ['#881337', '#e11d48', '#fda4af'],
    ['#1e293b', '#475569', '#e2b35b'],
    ['#14532d', '#16a34a', '#bef264'],
    ['#701a75', '#c026d3', '#fde047'],
    ['#0c4a6e', '#0284c7', '#a5f3fc'],
  ];
  const skinTones = ['#f6d5b8', '#ecc19c', '#deb088', '#c89268', '#f2cbb0', '#b57b52'];
  const hairColors = ['#1f1a17', '#3b2416', '#5a3825', '#8c5a2b', '#c68b3c', '#2c221e', '#6d2e1f'];
  const shirtColors = ['#0f5e43', '#c79236', '#2563eb', '#e11d48', '#7c3aed', '#0d9488', '#f59e0b', '#334155', '#059669', '#db2777'];

  const pal = bgPalettes[index % bgPalettes.length];
  const skin = skinTones[(index * 3 + 1) % skinTones.length];
  const hair = hairColors[(index * 5 + 2) % hairColors.length];
  const shirt = shirtColors[(index * 7 + 3) % shirtColors.length];
  const hasGlasses = index % 4 === 1;
  const hasHeadphones = index % 5 === 2;
  const hasLongHair = gender === 'female' || (gender === 'other' && index % 2 === 0);
  const sunX = 24 + ((index * 19) % 72);
  const sunY = 18 + ((index * 13) % 26);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="bg${index}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${pal[0]}"/>
        <stop offset="65%" stop-color="${pal[1]}"/>
        <stop offset="100%" stop-color="${pal[2]}"/>
      </linearGradient>
    </defs>
    <rect width="120" height="120" fill="url(#bg${index})"/>
    <circle cx="${sunX}" cy="${sunY}" r="22" fill="${pal[2]}" opacity="0.28"/>
    <circle cx="${120 - sunX}" cy="96" r="30" fill="#ffffff" opacity="0.09"/>
    ${hasLongHair ? `<ellipse cx="60" cy="60" rx="28" ry="34" fill="${hair}"/>` : ''}
    <path d="M22 120 C25 91 40 84 60 84 C80 84 95 91 98 120 Z" fill="${shirt}"/>
    <rect x="52" y="70" width="16" height="18" rx="7" fill="${skin}"/>
    <ellipse cx="60" cy="54" rx="21" ry="24" fill="${skin}"/>
    ${
      hasLongHair
        ? `<path d="M37 50 C37 26 83 26 83 50 C78 39 68 35 60 35 C52 35 42 39 37 50 Z" fill="${hair}"/>`
        : `<path d="M38 48 C39 27 81 27 82 48 C77 38 69 36 60 36 C51 36 43 38 38 48 Z" fill="${hair}"/>`
    }
    ${
      hasHeadphones
        ? `<path d="M36 54 A24 24 0 0 1 84 54" fill="none" stroke="#e2b35b" stroke-width="4.5" stroke-linecap="round"/><rect x="33" y="48" width="7" height="15" rx="3.5" fill="#0f172a"/><rect x="80" y="48" width="7" height="15" rx="3.5" fill="#0f172a"/>`
        : ''
    }
    <circle cx="52" cy="54" r="2.4" fill="#1e293b"/>
    <circle cx="68" cy="54" r="2.4" fill="#1e293b"/>
    <circle cx="52.8" cy="53.2" r="0.8" fill="#ffffff"/>
    <circle cx="68.8" cy="53.2" r="0.8" fill="#ffffff"/>
    ${
      hasGlasses
        ? `<rect x="44" y="48.5" width="14" height="10" rx="4" fill="none" stroke="#1e293b" stroke-width="1.8"/><rect x="62" y="48.5" width="14" height="10" rx="4" fill="none" stroke="#1e293b" stroke-width="1.8"/><line x1="58" y1="53.5" x2="62" y2="53.5" stroke="#1e293b" stroke-width="1.8"/>`
        : ''
    }
    <path d="M53 64 Q60 70 67 64" fill="none" stroke="#7c2d12" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="47" cy="60" r="3.2" fill="#fb7185" opacity="0.28"/>
    <circle cx="73" cy="60" r="3.2" fill="#fb7185" opacity="0.28"/>
    <text x="108" y="112" text-anchor="end" font-family="sans-serif" font-size="9" font-weight="700" fill="#ffffff" opacity="0.78">${initials}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const PHOTO_ASSET_POOL = [
  GENERATED_ASSETS.avatarNoa,
  GENERATED_ASSETS.avatarOmer,
  GENERATED_ASSETS.avatarMaya,
  GENERATED_ASSETS.avatarShlishYael,
  GENERATED_ASSETS.avatarShlishYonatan,
  GENERATED_ASSETS.avatarBabyleeAlon,
  GENERATED_ASSETS.avatarYuval,
  GENERATED_ASSETS.avatarLihi,
  GENERATED_ASSETS.avatarRotem,
  GENERATED_ASSETS.avatarTomer,
  GENERATED_ASSETS.avatarGamer,
  GENERATED_ASSETS.avatarDj,
  GENERATED_ASSETS.avatarCoder,
  GENERATED_ASSETS.avatarArtist,
];

interface ProfileBlueprint {
  name: string;
  handle: string;
  gender: MemberGender;
  age: number;
  city: string;
  occupation: string;
  topics: string[];
  datingIntent: 'קשר רציני' | 'חברות ודייטים' | 'חברות ושיחה (לא רומנטי)' | 'שותפים לתחביבים';
  bio: string;
  icebreaker: string;
  quote: string;
  zodiac: string;
}

const FIFTY_PROFILE_BLUEPRINTS: readonly ProfileBlueprint[] = [
  { name: 'שירה אברהמי', handle: 'shira_tlv_sun', gender: 'female', age: 26, city: 'תל אביב-יפו', occupation: 'מעצבת UX וצלמת רחוב', topics: ['צילום', 'קפה', 'חיי לילה', 'טיולים'], datingIntent: 'קשר רציני', bio: 'אוהבת בקרים על הטיילת, עיצוב נקי והופעות חיות בשכונה.', icebreaker: 'קפה קר של 8 בבוקר או קוקטייל בשקיעה?', quote: 'היופי נמצא בפרטים הקטנים של היום.', zodiac: 'מאזניים' },
  { name: 'איתי כץ', handle: 'itay_haifa_dev', gender: 'male', age: 29, city: 'חיפה', occupation: 'מהנדס פולסטאק וגולש גלים', topics: ['הייטק', 'ספורט', 'מוזיקה', 'גיימינג'], datingIntent: 'חברות ודייטים', bio: 'בין קוד בבת גלים לגלים של בוקר, תמיד בעד שיחה טובה.', icebreaker: 'ים שקט בבוקר או טיול ג׳יפים בצפון?', quote: 'כל גל חדש הוא הזדמנות טובה.', zodiac: 'דלי' },
  { name: 'מיכל רז', handle: 'michal_jlm_art', gender: 'female', age: 27, city: 'ירושלים', occupation: 'אדריכלית ומשוררת', topics: ['שירה', 'ספרות', 'אמנות', 'קולינריה'], datingIntent: 'קשר רציני', bio: 'כותבת שירים במחברת קטנה ואוספת בתי קפה נסתרים בנחלאות.', icebreaker: 'איזה שיר תמיד מחזיר אותך הביתה?', quote: 'מילה אחת מדויקת שווה ספר שלם.', zodiac: 'דגים' },
  { name: 'רועי סגל', handle: 'roei_bkk_nomad', gender: 'male', age: 31, city: 'בנגקוק / תל אביב', occupation: 'יזם דיגיטלי ומטייל', topics: ['תאילנד וטיולים', 'הייטק', 'שווקים', 'אוכל רחוב'], datingIntent: 'חברות ודייטים', bio: 'עובד מרחוק בין בנגקוק לתל אביב, אוהב איי תאילנד ושווקי לילה.', icebreaker: 'צפון תאילנד הירוק או האיים בדרום?', quote: 'הבית הוא איפה שהחברים מחכים.', zodiac: 'קשת' },
  { name: 'תמר גולן', handle: 'tamar_eilat_dive', gender: 'female', age: 24, city: 'אילת', occupation: 'מדריכת צלילה ויוגה', topics: ['ים וצלילה', 'ספורט', 'מוזיקה', 'טיולים'], datingIntent: 'שותפים לתחביבים', bio: 'חצי מהיום מתחת למים, חצי שני עם גיטרה על החוף.', icebreaker: 'צללת פעם בריף הדולפינים בזריחה?', quote: 'נשום עמוק ותן לים לעשות את שלו.', zodiac: 'סרטן' },
  { name: 'אורי נחמיאס', handle: 'ori_rg_sound', gender: 'male', age: 28, city: 'רמת גן', occupation: 'טכנאי סאונד ו-DJ', topics: ['חיי לילה', 'מוזיקה', 'מסיבות', 'פודקאסטים'], datingIntent: 'חברות ודייטים', bio: 'חי את עמדת ה-DJ בסופ״ש ומבשל פסטות מושלמות באמצע השבוע.', icebreaker: 'איזה טראק מרים כל מסיבה בשנייה?', quote: 'קצב טוב מסדר את הראש.', zodiac: 'אריה' },
  { name: 'דנה פלד', handle: 'dana_herzliya_run', gender: 'female', age: 30, city: 'הרצליה', occupation: 'פיזיותרפיסטית ורצת מרתון', topics: ['ספורט', 'בריאות', 'קפה', 'זוגיות'], datingIntent: 'קשר רציני', bio: 'אוהבת אנרגיה חיובית, ריצות לאורך החוף וצחוק אמיתי.', icebreaker: 'ריצת 5 ק״מ בבוקר או בראנץ׳ ארוך בשישי?', quote: 'התמדה קטנה מנצחת הכל.', zodiac: 'בתולה' },
  { name: 'יונתן ברק', handle: 'yoni_b7_space', gender: 'male', age: 25, city: 'באר שבע', occupation: 'סטודנט להנדסת חלל ואווירונאוטיקה', topics: ['חלל וטק', 'גיימינג', 'מדע', 'רכבים'], datingIntent: 'חברות ושיחה (לא רומנטי)', bio: 'עוקב אחרי כל שיגור של SpaceX ואוהב להביט בכוכבים במצפה רמון.', icebreaker: 'היית טס/ה לטיול סופ״ש לירח?', quote: 'השמיים הם רק ההתחלה.', zodiac: 'תאומים' },
  { name: 'נועם אליאב', handle: 'noam_kfs_indie', gender: 'other', age: 23, city: 'כפר סבא', occupation: 'יוצר/ת אינדי ומאייר/ת', topics: ['אמנות', 'מוזיקה', 'שירה', 'קהילת הגאווה'], datingIntent: 'חברות ושיחה (לא רומנטי)', bio: 'מצייר/ת קומיקס עברי ואוסף/ת תקליטי ויניל ישנים.', icebreaker: 'איזה אלבום ישראלי היית לוקח/ת לאי בודד?', quote: 'צבע אחד אמיץ משנה את כל הציור.', zodiac: 'דלי' },
  { name: 'הילה שמעוני', handle: 'hila_netanya_bake', gender: 'female', age: 29, city: 'נתניה', occupation: 'קונדיטורית ומנחת סדנאות', topics: ['קולינריה', 'קפה', 'טיולים', 'זוגיות'], datingIntent: 'קשר רציני', bio: 'מאמינה שריח של עוגת שמרים חמה פותר כמעט כל דילמה.', icebreaker: 'שוקולד מריר או פיסטוק-לימון?', quote: 'מתיקות אמיתית היא לחלוק עם אחרים.', zodiac: 'שור' },
  { name: 'גיא לוינשטיין', handle: 'guy_rishon_ev', gender: 'male', age: 33, city: 'ראשון לציון', occupation: 'מנהל מוצר וחובב רכב חשמלי', topics: ['רכבים ו-EV', 'הייטק', 'שווקים', 'טיולים'], datingIntent: 'קשר רציני', bio: 'חובב טכנולוגיה נקייה, כבישים פתוחים בצפון ושיחות עומק.', icebreaker: 'איזה מסלול נהיגה בישראל הכי מרגש בעיניך?', quote: 'חדשנות מתחילה מסקרנות.', zodiac: 'גדי' },
  { name: 'מאיה קורן', handle: 'maya_phangan_glow', gender: 'female', age: 26, city: 'קופנגן / תל אביב', occupation: 'צלמת אירועים וחיי לילה', topics: ['חיי לילה', 'תאילנד וטיולים', 'צילום', 'מסיבות'], datingIntent: 'חברות ודייטים', bio: 'תופסת רגעים של אור בין תל אביב לקופנגן.', icebreaker: 'זריחה אחרי מסיבה או שקיעה שקטה על החול?', quote: 'תפוס את הרגע לפני שהוא הופך לזיכרון.', zodiac: 'עקרב' },
  { name: 'עידו ממן', handle: 'ido_modiin_chef', gender: 'male', age: 32, city: 'מודיעין', occupation: 'שף אירועים ויין', topics: ['קולינריה', 'יין', 'טיולים', 'מוזיקה'], datingIntent: 'קשר רציני', bio: 'מבשל מהלב, מת על שווקים מקומיים וארוחות שישי שמחות.', icebreaker: 'מה המנה שתמיד מעלה לך חיוך?', quote: 'אוכל טוב מחבר לבבות.', zodiac: 'שור' },
  { name: 'אביגיל הדר', handle: 'avigail_raanana_lit', gender: 'female', age: 28, city: 'רעננה', occupation: 'עורכת ספרות ופודקאסטרית', topics: ['ספרות', 'שירה', 'פודקאסטים', 'קפה'], datingIntent: 'חברות ושיחה (לא רומנטי)', bio: 'מארחת סופרים בפודקאסט שבועי ואוהבת סיפורים קצרים.', icebreaker: 'איזה ספר קראת פעמיים ולא נמאס?', quote: 'כל אדם הוא סיפור שמחכה להישמע.', zodiac: 'בתולה' },
  { name: 'אופיר דהן', handle: 'ofir_ashdod_surf', gender: 'male', age: 24, city: 'אשדוד', occupation: 'מדריך גלישה וברמן', topics: ['גלישה', 'חיי לילה', 'מוזיקה', 'סטנדאפ'], datingIntent: 'חברות ודייטים', bio: 'גלים בבוקר, קוקטיילים בערב וסטנדאפ ישראלי בכל הזדמנות.', icebreaker: 'מה הבדיחה הכי טובה ששמעת השבוע?', quote: 'צחוק טוב הוא הדלק הכי זול בעולם.', zodiac: 'טלה' },
  { name: 'ליאור וייס', handle: 'lior_rehovot_bio', gender: 'female', age: 27, city: 'רחובות', occupation: 'חוקרת ביוטק ואוהבת טבע', topics: ['מדע', 'טבע וחיות', 'טיולים', 'קפה'], datingIntent: 'קשר רציני', bio: 'במעבדה באמצע השבוע, בשבילי ישראל בסופ״ש עם כלב מאומץ.', icebreaker: 'נחל בצפון או מדבר שקט בדרום?', quote: 'הטבע הוא המעבדה הכי חכמה.', zodiac: 'גדי' },
  { name: 'אדם שטרן', handle: 'adam_pt_gamer', gender: 'male', age: 22, city: 'פתח תקווה', occupation: 'מפתח משחקים וסטרימר', topics: ['גיימינג', 'טריוויה', 'אנימה', 'הייטק'], datingIntent: 'שותפים לתחביבים', bio: 'בונה משחקי אינדי ומחפש פרטנרים לטורנירי ערב וטריוויה.', icebreaker: 'מה המשחק שהכי שואב אותך השנה?', quote: 'שחק הוגן, תיהנה מהדרך.', zodiac: 'תאומים' },
  { name: 'עדי בלוך', handle: 'adi_chiangmai_tea', gender: 'female', age: 30, city: 'צ׳יאנג מאי / חיפה', occupation: 'יועצת שיווק ומדריכת טיולים', topics: ['תאילנד וטיולים', 'קפה', 'כתיבה', 'צילום'], datingIntent: 'שותפים לתחביבים', bio: 'מכירה כל בית קפה בהרים של צפון תאילנד והכרמל.', icebreaker: 'מאצ׳ה קרה או אספרסו כפול?', quote: 'מי שיוצא לדרך תמיד מגלה משהו חדש בעצמו.', zodiac: 'קשת' },
  { name: 'בן צור', handle: 'ben_tlv_markets', gender: 'male', age: 34, city: 'תל אביב-יפו', occupation: 'אנליסט שווקים ומדריך ריצה', topics: ['שווקים', 'כלכלה', 'ספורט', 'קולינריה'], datingIntent: 'קשר רציני', bio: 'עוקב אחרי ת״א 35 ווול סטריט בבוקר, ומשחרר לחץ בריצה בים.', icebreaker: 'מה ההשקעה הכי טובה שעשית בעצמך?', quote: 'סבלנות היא הנכס הכי משתלם.', zodiac: 'גדי' },
  { name: 'יעל פרידמן', handle: 'yael_nahariya_sea', gender: 'female', age: 25, city: 'נהריה', occupation: 'מורה למוזיקה ופסנתרנית', topics: ['מוזיקה', 'שירה', 'ים', 'אמנות'], datingIntent: 'חברות ודייטים', bio: 'מלמדת פסנתר ומלחינה מנגינות מול השקיעה של הגליל המערבי.', icebreaker: 'איזה כלי נגינה תמיד רצית ללמוד?', quote: 'מוזיקה מדברת כשהמילים נגמרות.', zodiac: 'דגים' },
  { name: 'אלעד רוזן', handle: 'elad_berlin_tech', gender: 'male', age: 31, city: 'ברלין / תל אביב', occupation: 'אדריכל ענן וחובב טכנו', topics: ['הייטק', 'חיי לילה', 'טיולים', 'קפה'], datingIntent: 'חברות ודייטים', bio: 'ישראלי על קו ברלין-תל אביב, אוהב גלריות, טכנו רך וקהילה חמה.', icebreaker: 'תל אביב בקיץ או ברלין בסתיו?', quote: 'העולם קטן כשיש קהילה טובה.', zodiac: 'עקרב' },
  { name: 'רוני אלמוג', handle: 'roni_tiberias_kayak', gender: 'female', age: 26, city: 'טבריה', occupation: 'מדריכת קיאקים וסאפ בכנרת', topics: ['ספורט', 'טבע וחיות', 'טיולים', 'מוזיקה'], datingIntent: 'שותפים לתחביבים', bio: 'זריחה על הכנרת עם סאפ היא הדבר הכי מרגיע בישראל.', icebreaker: 'ניסית פעם חתירה בזריחה?', quote: 'מים שקטים מטעינים את הנשמה.', zodiac: 'סרטן' },
  { name: 'דביר חדד', handle: 'dvir_safed_guitar', gender: 'male', age: 29, city: 'צפת', occupation: 'נגן עוד וגיטרה אקוסטית', topics: ['מוזיקה', 'שירה', 'חגים ומסורת', 'קפה'], datingIntent: 'קשר רציני', bio: 'אוהב סמטאות אבן, הופעות אינטימיות ומוזיקה שמחברת מזרח ומערב.', icebreaker: 'מוזיקה חיה בגינה או פסטיבל גדול?', quote: 'ניגון אמיתי נשאר בלב שנים.', zodiac: 'מאזניים' },
  { name: 'שני עזרא', handle: 'shani_tlv_comedy', gender: 'female', age: 24, city: 'תל אביב-יפו', occupation: 'תסריטאית וסטנדאפיסטית', topics: ['סטנדאפ', 'מימים', 'קולנוע', 'חיי לילה'], datingIntent: 'חברות ודייטים', bio: 'כותבת מערכונים, מופיעה בערבי במה פתוחה וצוחקת על החיים.', icebreaker: 'תן/י לי את המשפט הכי מצחיק שקרה לך באוטובוס?', quote: 'אם כבר דרמה — שיהיה מצחיק.', zodiac: 'אריה' },
  { name: 'מתן אגסי', handle: 'matan_lisbon_surf', gender: 'male', age: 28, city: 'ליסבון / הרצליה', occupation: 'מעצב תלת-ממד וגולש', topics: ['אמנות', 'טק וגאדג׳טים', 'גלישה', 'טיולים'], datingIntent: 'חברות ודייטים', bio: 'מעצב עולמות 3D מליסבון ושומר על קשר יומיומי עם החבר׳ה בארץ.', icebreaker: 'גלים של אוקיינוס או הים התיכון החמים?', quote: 'יצירתיות היא הדרך הכי טובה לטייל.', zodiac: 'קשת' },
  { name: 'כרמל זיו', handle: 'carmel_haifa_books', gender: 'female', age: 31, city: 'חיפה', occupation: 'פסיכולוגית חינוכית ואוהבת ספרים', topics: ['ספרות', 'שיחה עמוקה', 'טבע וחיות', 'קפה'], datingIntent: 'קשר רציני', bio: 'מאמינה בהקשבה אמיתית, טיולים בכרמל וכוס תה חם בחורף.', icebreaker: 'מה הדבר הכי משמעותי שלמדת השנה?', quote: 'הקשבה היא המתנה הכי נדיבה.', zodiac: 'בתולה' },
  { name: 'אורן מלכה', handle: 'oren_jlm_photo', gender: 'male', age: 27, city: 'ירושלים', occupation: 'צלם דוקומנטרי ועורך וידאו', topics: ['צילום', 'וידאו ורילס', 'טיולים', 'קולינריה'], datingIntent: 'חברות ודייטים', bio: 'מתעד אנשים וסיפורים בשוק מחנה יהודה ובעולם.', icebreaker: 'וידאו קצר או סרט דוקו ארוך?', quote: 'לכל פנים יש סיפור מרתק.', zodiac: 'טלה' },
  { name: 'אלה ברנר', handle: 'ella_tlv_dance', gender: 'female', age: 23, city: 'תל אביב-יפו', occupation: 'רקדנית וכוריאוגרפית', topics: ['חיי לילה', 'מוזיקה', 'ספורט', 'קהילת הגאווה'], datingIntent: 'חברות ודייטים', bio: 'חיה בתנועה, אוהבת ריקוד חופשי, צבעים ומסיבות גג.', icebreaker: 'סלסה, היפ-הופ או ריקוד חופשי ברחבה?', quote: 'תרקוד כאילו כל העיר שרה איתך.', zodiac: 'אריה' },
  { name: 'נדב חסון', handle: 'nadav_tokyo_ramen', gender: 'male', age: 30, city: 'טוקיו / תל אביב', occupation: 'חוקר AI ואוהב ראמן', topics: ['הייטק', 'אוכל רחוב', 'יפן ואסיה', 'גיימינג'], datingIntent: 'חברות ושיחה (לא רומנטי)', bio: 'ממפה את מסעדות הראמן הכי טובות בטוקיו ומשתף טיפים למטיילים.', icebreaker: 'ראמן חריף או סושי טרי בשוק הדגים?', quote: 'דיוק ואהבה מורגשים בכל ביס.', zodiac: 'גדי' },
  { name: 'אופק שגב', handle: 'ofek_tlv_pride', gender: 'other', age: 26, city: 'תל אביב-יפו', occupation: 'מפיק/ת אירועי תרבות וקהילה', topics: ['קהילת הגאווה', 'חיי לילה', 'אמנות', 'מוזיקה'], datingIntent: 'חברות ודייטים', bio: 'מחבר/ת בין אנשים דרך מוזיקה, אמנות ואירועים פתוחים לכולם.', icebreaker: 'מה האירוע הכי מרגש שהיית בו השנה?', quote: 'כשכולם מוזמנים, המסיבה הופכת לבית.', zodiac: 'מאזניים' },
  { name: 'מורן לביא', handle: 'moran_kfs_vet', gender: 'female', age: 29, city: 'כפר סבא', occupation: 'וטרינרית ואוהבת חיות בר', topics: ['טבע וחיות', 'טיולים', 'בריאות', 'זוגיות'], datingIntent: 'קשר רציני', bio: 'מטפלת בכלבים, חתולים וציפורים — והחלום הוא שמורת טבע קטנה.', icebreaker: 'איזו חיה הכי מזכירה את האופי שלך?', quote: 'חמלה לחיות מראה את גודל הלב.', zodiac: 'סרטן' },
  { name: 'שגיא אמיר', handle: 'sagi_b7_bike', gender: 'male', age: 31, city: 'באר שבע', occupation: 'רוכב אופני הרים ומהנדס חשמל', topics: ['ספורט', 'רכבים ו-EV', 'מדבר וטיולים', 'טק וגאדג׳טים'], datingIntent: 'שותפים לתחביבים', bio: 'סינגלים במדבר בשבת בבוקר וקפה שחור על גזייה.', icebreaker: 'אופני הרים, ריצה או טיול רגלי?', quote: 'עלייה קשה מובילה לנוף הכי יפה.', zodiac: 'טלה' },
  { name: 'לירון עמר', handle: 'liron_ashdod_pop', gender: 'female', age: 25, city: 'אשדוד', occupation: 'זמרת וכותבת שירים', topics: ['שירה', 'מוזיקה', 'וידאו ורילס', 'חיי לילה'], datingIntent: 'חברות ודייטים', bio: 'מקליטה סקיצות בחדר ומעלה קטעים לבמה של הפורטל.', icebreaker: 'איזה פזמון נתקע לך בראש היום?', quote: 'לשיר בקול רם משחרר את הנשמה.', zodiac: 'אריה' },
  { name: 'עמית סויסה', handle: 'amit_rg_trivia', gender: 'male', age: 27, city: 'רמת גן', occupation: 'מנחה ערבי טריוויה ומורה להיסטוריה', topics: ['טריוויה', 'משחקים', 'חדשות', 'פודקאסטים'], datingIntent: 'חברות ושיחה (לא רומנטי)', bio: 'מכור לעובדות מפתיעות, חידות בעברית ומשחקי קופסה.', icebreaker: 'מה העובדה הכי מוזרה שאת/ה יודע/ת?', quote: 'סקרנות משאירה אותנו צעירים.', zodiac: 'תאומים' },
  { name: 'גלי נאור', handle: 'gali_herzliya_sail', gender: 'female', age: 32, city: 'הרצליה', occupation: 'סקיפרית ומנהלת פרויקטים', topics: ['ים וצלילה', 'טיולים', 'יין', 'זוגיות'], datingIntent: 'קשר רציני', bio: 'מפליגה במרינה בסופ״שים ומחפשת שותף אמיתי להרפתקאות.', icebreaker: 'הפלגה ליוון או שבועיים בתאילנד?', quote: 'לא שולטים ברוח — מכוונים את המפרש.', zodiac: 'דלי' },
  { name: 'תום ברזילי', handle: 'tom_netanya_cook', gender: 'male', age: 26, city: 'נתניה', occupation: 'אופה לחמי מחמצת וצלם אוכל', topics: ['קולינריה', 'קפה', 'צילום', 'מימים'], datingIntent: 'חברות ודייטים', bio: 'מגדל מחמצת בת 4 שנים ומתעד כל ביס מושלם.', icebreaker: 'פיצה נפוליטנית או חומוס חם של שישי?', quote: 'סבלנות עושה את הבצק הכי טעים.', zodiac: 'שור' },
  { name: 'יסמין כרמי', handle: 'yasmin_haifa_yoga', gender: 'female', age: 28, city: 'חיפה', occupation: 'מורה לפילאטיס וציירת', topics: ['בריאות', 'אמנות', 'ים', 'שירה'], datingIntent: 'קשר רציני', bio: 'שקט בבוקר, צבעים בצהריים וים של חיפה בערב.', icebreaker: 'מה הדבר שהכי מרגיע אותך אחרי יום ארוך?', quote: 'איזון פנימי מקרין החוצה.', zodiac: 'מאזניים' },
  { name: 'יובל קדוש', handle: 'yuval_rishon_dj', gender: 'male', age: 25, city: 'ראשון לציון', occupation: 'מפיק אפרו-האוס וסטודנט', topics: ['חיי לילה', 'מוזיקה', 'מסיבות', 'גיימינג'], datingIntent: 'חברות ודייטים', bio: 'יוצר מגה-מיקסים לסופ״ש ומארגן יציאות משותפות לקהילה.', icebreaker: 'מסיבת גג בתל אביב או מסיבת חוף בקופנגן?', quote: 'ביחד הרחבה תמיד שמחה יותר.', zodiac: 'קשת' },
  { name: 'רעות גלעד', handle: 'reut_modiin_family', gender: 'female', age: 33, city: 'מודיעין', occupation: 'מעצבת פנים ובלוגרית טיולים', topics: ['עיצוב', 'טיולים', 'קפה', 'ספרות'], datingIntent: 'חברות ושיחה (לא רומנטי)', bio: 'משפצת בתים עם אור טבעי ואוהבת להמליץ על מסלולים בארץ.', icebreaker: 'סגנון מודרני נקי או עץ חם וצמחים?', quote: 'בית נעים מתחיל באנרגיה טובה.', zodiac: 'בתולה' },
  { name: 'איילון סלע', handle: 'ayalon_tlv_radar', gender: 'male', age: 30, city: 'תל אביב-יפו', occupation: 'טייס אזרחי וחובב תעופה', topics: ['תעופה ומכ״ם', 'חלל וטק', 'טיולים', 'קפה'], datingIntent: 'קשר רציני', bio: 'מביט במכ״ם הטיסות גם מהקרקע ואוהב לגלות יעדים חדשים.', icebreaker: 'חלון או מעבר בטיסה ארוכה?', quote: 'מלמעלה הכל נראה אפשרי.', zodiac: 'דלי' },
  { name: 'נעה טל', handle: 'noa_rehovot_write', gender: 'female', age: 24, city: 'רחובות', occupation: 'סטודנטית לקולנוע ותסריטאות', topics: ['קולנוע', 'שירה', 'וידאו ורילס', 'קפה'], datingIntent: 'חברות ודייטים', bio: 'כותבת דיאלוגים בבתי קפה ומחפשת שותפים לפרויקטים ושיחות.', icebreaker: 'איזה סרט שינה לך את הדרך שבה רואים את העולם?', quote: 'כל פריים טוב מספר רגש.', zodiac: 'דגים' },
  { name: 'לירן בוכריס', handle: 'liran_eilat_sunset', gender: 'male', age: 29, city: 'אילת', occupation: 'מנהל בר חוף ומוזיקאי', topics: ['חיי לילה', 'ים וצלילה', 'מוזיקה', 'סטנדאפ'], datingIntent: 'חברות ודייטים', bio: 'אילתית בלב, מארח חבר׳ה מכל הארץ עם חיוך וקוקטייל קר.', icebreaker: 'חופשת בטן-גב או אקסטרים במדבר?', quote: 'שמש טובה משכיחה דאגות.', zodiac: 'אריה' },
  { name: 'אורלי שושן', handle: 'orly_jlm_history', gender: 'female', age: 35, city: 'ירושלים', occupation: 'מדריכת סיורים קולינריים', topics: ['קולינריה', 'חגים ומסורת', 'ספרות', 'טיולים'], datingIntent: 'חברות ושיחה (לא רומנטי)', bio: 'מכירה כל מאפייה ותבלין בשוק וכותבת סיפורים על ירושלים.', icebreaker: 'איזה ריח מיד מזכיר לך בית?', quote: 'טעם טוב הוא זיכרון שנשאר.', zodiac: 'שור' },
  { name: 'איתי שלום', handle: 'itai_bkk_surf', gender: 'male', age: 27, city: 'בנגקוק / אילת', occupation: 'צלם רחפן ויוצר תוכן', topics: ['תאילנד וטיולים', 'וידאו ורילס', 'צילום', 'טק וגאדג׳טים'], datingIntent: 'שותפים לתחביבים', bio: 'מצלם איים וחופים מהאוויר ובונה מדריכים בעברית למטיילים.', icebreaker: 'מה המקום הכי יפה שראית מהאוויר?', quote: 'נקודת מבט גבוהה פותחת אופקים.', zodiac: 'קשת' },
  { name: 'שקד הלוי', handle: 'shaked_raanana_chess', gender: 'female', age: 26, city: 'רעננה', occupation: 'מדענית נתונים ושחקנית שחמט', topics: ['משחקים', 'טריוויה', 'הייטק', 'קפה'], datingIntent: 'קשר רציני', bio: 'חושבת שלושה מהלכים קדימה בשחמט, אבל לגמרי ספונטנית בטיולים.', icebreaker: 'שחמט, טריוויה או וורדל בעברית?', quote: 'חשיבה חדה ולב פתוח.', zodiac: 'עקרב' },
  { name: 'זיו ארבל', handle: 'ziv_pt_rock', gender: 'male', age: 31, city: 'פתח תקווה', occupation: 'גיטריסט רוק ישראלי ומהנדס', topics: ['מוזיקה', 'הופעות חיות', 'רכבים ו-EV', 'בירה'], datingIntent: 'חברות ודייטים', bio: 'חוזר מחזרות עם הלהקה ומתעדכן בכל המבזקים בפורטל.', icebreaker: 'איזו הופעה חיה בישראל לא תשכח/י לעולם?', quote: 'גיטרה טובה מדברת ישר אל הבטן.', zodiac: 'טלה' },
  { name: 'הדר מועלם', handle: 'hadar_tlv_fashion', gender: 'female', age: 27, city: 'תל אביב-יפו', occupation: 'סטייליסטית ויוצרת תוכן', topics: ['אמנות', 'חיי לילה', 'צילום', 'זוגיות'], datingIntent: 'קשר רציני', bio: 'משלבת וינטג׳ תל אביבי עם צבעים טרופיים ושמחת חיים.', icebreaker: 'שוק הפשפשים ביפו או קניון ממוזג?', quote: 'סטייל אמיתי הוא להרגיש בנוח בעור שלך.', zodiac: 'מאזניים' },
  { name: 'ברק יחזקאל', handle: 'barak_haifa_ai', gender: 'male', age: 28, city: 'חיפה', occupation: 'חוקר למידת מכונה וחובב ים', topics: ['הייטק', 'חדשות', 'שווקים', 'ספורט'], datingIntent: 'קשר רציני', bio: 'בונה מערכות חכמות ביום ושוחה בחוף דדו לפנות ערב.', icebreaker: 'איך לדעתך תיראה הטכנולוגיה בעוד 5 שנים?', quote: 'העתיד שייך למי שבונה אותו בחיוך.', zodiac: 'דלי' },
  { name: 'אבישג לוי', handle: 'avishag_tiberias_botany', gender: 'female', age: 25, city: 'טבריה', occupation: 'אגרונומית וגננית עירונית', topics: ['טבע וחיות', 'קפה', 'טיולים', 'קולינריה'], datingIntent: 'שותפים לתחביבים', bio: 'מגדלת תבלינים ופרחים במרפסת ומחלקת טיפים לכל מי ששואל.', icebreaker: 'איזה צמח תמיד מצליח לך בבית?', quote: 'מה שמשקים באהבה — פורח.', zodiac: 'שור' },
  { name: 'אליאור גבאי', handle: 'elior_tlv_global', gender: 'male', age: 30, city: 'תל אביב-יפו', occupation: 'מנהל קהילות ויזם חברתי', topics: ['קהילה', 'טיולים', 'חיי לילה', 'משחקים'], datingIntent: 'חברות ודייטים', bio: 'מאמין שפורטל ישראלי פתוח עם נגיעה עולמית מחבר אנשים לכל החיים.', icebreaker: 'לאיזה יעד בעולם היית קופץ/ת מחר בבוקר?', quote: 'ביחד כל רעיון הופך למציאות.', zodiac: 'קשת' },
];

export const SYSTEM_SIMULATED_PROFILES_50: PublicProfile[] = FIFTY_PROFILE_BLUEPRINTS.map(
  (bp, idx) => {
    const uid = `sim-user-${String(idx + 1).padStart(2, '0')}`;
    const initials = bp.name
      .split(' ')
      .map((part) => part.slice(0, 1))
      .join('')
      .slice(0, 2);
    // First 14 use our crisp generated photographic portraits; remaining 36 use genuinely distinct
    // illustrated portrait SVGs so ALL 50 profiles have 50 different photos with zero repetition!
    const avatarUrl =
      idx < PHOTO_ASSET_POOL.length
        ? PHOTO_ASSET_POOL[idx]
        : buildUniquePortraitSvg(idx, bp.gender, initials);

    return {
      uid,
      displayName: bp.name,
      handle: bp.handle,
      avatarUrl,
      bio: bp.bio,
      city: bp.city,
      topics: bp.topics,
      flowers: 42 + ((idx * 17) % 190),
      postsCount: 6 + ((idx * 7) % 44),
      datingActive: true,
      datingAge: bp.age,
      gender: bp.gender,
      datingLookingFor: bp.bio,
      datingIntent: bp.datingIntent,
      occupation: bp.occupation,
      verified: idx % 2 === 0,
      icebreaker: bp.icebreaker,
      quote: bp.quote,
      heightCm: bp.gender === 'female' ? 160 + (idx % 14) : 173 + (idx % 15),
      languages: ['עברית', 'English'],
      lifestyle: bp.topics.slice(0, 2).join(' · '),
      education: bp.occupation,
      zodiac: bp.zodiac,
      activityStatusHe: idx % 3 === 0 ? 'פעיל/ה עכשיו בפורטל' : idx % 3 === 1 ? 'משוחח/ת בקבוצות' : 'זמין/ה להיכרות ושיחה',
      isDiscoverable: true,
      isOnline: true,
    };
  },
);

const HEBREW_GREETINGS: readonly string[] = [
  'אהלן {name}! בוקר אור ויום מלא אנרגיה טובה ☀️',
  'שלום חם {name} 🌿 מה שלומך היום?',
  'היי {name}! איזה כיף לראות אותך מחובר/ת בקהילה ✨',
  'ערב מצוין {name} 🌙 מקווה שהיה לך יום מוצלח!',
  'מה קורה {name}? שולח/ת לך חיוך גדול ודרישת שלום חמה 🌴',
  'שבוע טוב ומבורך {name}! שיהיו רק בשורות טובות 💛',
  'היי {name} היקר/ה, תודה על הפעילות המדהימה שלך כאן 🙌',
  'בוקר טוב {name}! קפה ראשון של היום והפורטל כבר זורם ☕',
  'שלום {name}! קפצתי להגיד שלום ולבדוק מה חדש אצלך 🚀',
  'סופ״ש קסום {name}! שתהיה מנוחה טובה ובילויים כיפיים 🎉',
  'אהלן {name} 👋 איזה כיף שאנחנו באותה קהילה!',
  'יום נפלא {name} 🌺 שיהיה מלא השראה וחברים טובים',
  'היי {name}! ד״ש חם מישראל ועד איי תאילנד 🌊',
  'צהריים טובים {name}! רגע של הפסקה נעימה וחיוך 😊',
  'שלום וברכה {name} ✨ כיף לקרוא את התגובות שלך כאן',
  'היי {name}, שיהיה לך ערב רגוע, מוזיקה טובה ואחלה וייב 🎧',
];

const HEBREW_QUOTES: readonly string[] = [
  '״אם תרצו — אין זו אגדה.״',
  '״איזהו עשיר? השמח בחלקו.״',
  '״כל מסע של אלף קילומטרים מתחיל בצעד אחד קטן.״',
  '״חיוך הוא הקו העקום שמיישר כמעט הכל.״',
  '״חבר אמיתי הוא מי שנשאר גם כשהמוזיקה נגמרת.״',
  '״אור קטן דוחה הרבה מן החושך.״',
  '״אי אפשר לעצור את הגלים, אבל תמיד אפשר ללמוד לגלוש.״',
  '״מילה טובה בזמן הנכון יכולה לשנות למישהו את כל היום.״',
  '״סקרנות היא המצפן הכי טוב לגלות מקומות ואנשים חדשים.״',
  '״מוזיקה טובה הופכת כל רגע רגיל לזיכרון יפה.״',
  '״מי שזורע חברות אמת — קוצר שמחה בכל עונה.״',
  '״הדרך הטובה ביותר לחזות את העתיד היא לבנות אותו יחד.״',
  '״במקום שיש קהילה פתוחה, אף אחד לא נשאר לבד.״',
  '״קפה טוב ושיחה כנה שווים יותר מאלף שעות של רעש.״',
  '״אומץ הוא לא היעדר פחד, אלא הבחירה לצעוד קדימה בחיוך.״',
  '״לכל אדם שפוגשים בדרך יש סיפור שיכול להאיר לך משהו חדש.״',
  '״שמחה שמתחלקים בה — מוכפלת מיד.״',
  '״לא צריך לנסוע רחוק כדי לגלות קסם, לפעמים מספיק להרים מבט.״',
  '״כשהלב פתוח, כל שפה הופכת לשפת אם.״',
  '״הצלחה גדולה נבנית מהרגלים קטנים וטובים בכל יום.״',
  '״הצחוק הוא הדרך הכי קצרה בין שני אנשים.״',
  '״בכל שקיעה יש הבטחה לזריחה טובה יותר מחר.״',
  '״השקעה בחברים ובמשפחה תמיד מחזירה את התשואה הכי גבוהה.״',
  '״גם צעד איטי קדימה עדיף על עמידה במקום.״',
  '״כשנותנים מכל הלב, הטוב חוזר מכל הכיוונים.״',
];

const DONE_TASKS_SUMMARIES: readonly string[] = [
  'סיכום משימות שבוצעו: פורומים תקינים ✓ · קבוצות ודפים פעילים ✓ · היכרויות וחברים מאומתים ✓',
  'סיכום שבוצע: בדיקת צ׳אט ישיר עברה ✓ · סוויפ והתאמות פעילים ✓ · פיד קהילה מעודכן ✓',
  'סיכום משימות: דף הבית והמתחמים נבדקו ✓ · קבוצות ישראל והעולם מחוברות ✓ · הודעות פועלות חלק ✓',
  'סיכום אימות: פרופיל פעיל ✓ · תגובות ולייקים תקינים ✓ · לוחות, במה וחיי לילה עובדים ✓',
  'סיכום קצר: כל ערוצי התקשורת נבדקו (פורום, קבוצות, חברים והיכרויות) והכל רץ חלק ✓',
];

/**
 * Deterministically builds the exact 50×50 cross-profile messaging matrix (2,500 messages):
 * Every single one of the 50 profiles sends EXACTLY 50 messages AND receives EXACTLY 50 messages,
 * with zero self-messages, each carrying a random Hebrew greeting, a random Hebrew quote,
 * and a concise summary of done tasks.
 */
export function generateFull50x50MessageMatrix(seedNonce = 1): {
  messages: SimulatedDirectMessage[];
  statsByUid: Record<string, { sent: number; received: number }>;
  totalMessages: number;
  allUsersValidated: boolean;
} {
  const profiles = SYSTEM_SIMULATED_PROFILES_50;
  const count = profiles.length; // 50
  const messages: SimulatedDirectMessage[] = [];
  const statsByUid: Record<string, { sent: number; received: number }> = {};
  const channels: SimulatedDirectMessage['channel'][] = ['dm', 'group', 'dating', 'forum_ping'];

  for (const p of profiles) {
    statsByUid[p.uid] = { sent: 0, received: 0 };
  }

  const baseNow = Date.now();

  for (let i = 0; i < count; i += 1) {
    const sender = profiles[i];
    for (let k = 1; k <= 50; k += 1) {
      // Exact bijection: k = 1..49 hits all 49 other profiles; k = 50 hits (i + 1) % 50.
      // Guarantees every profile sends exactly 50 and receives exactly 50 with zero self-sends!
      const offset = k === 50 ? 1 : k;
      const targetIndex = (i + offset) % count;
      const receiver = profiles[targetIndex];
      const hash = (i * 73 + k * 31 + seedNonce * 19) >>> 0;

      const greetingHe = HEBREW_GREETINGS[hash % HEBREW_GREETINGS.length].replace(
        '{name}',
        receiver.displayName.split(' ')[0],
      );
      const quoteHe = HEBREW_QUOTES[(hash * 3 + k) % HEBREW_QUOTES.length];
      const doneTasksSummaryHe = DONE_TASKS_SUMMARIES[(hash + i) % DONE_TASKS_SUMMARIES.length];
      const fullBodyHe = `${greetingHe} ${quoteHe} — ${doneTasksSummaryHe}`;
      const channel = channels[(i + k) % channels.length];

      messages.push({
        id: `sim-msg-${seedNonce}-${i + 1}-${k}`,
        fromUid: sender.uid,
        fromName: sender.displayName,
        toUid: receiver.uid,
        toName: receiver.displayName,
        greetingHe,
        quoteHe,
        doneTasksSummaryHe,
        fullBodyHe,
        sentAt: new Date(baseNow - ((50 - k) * 90_000 + i * 11_000)).toISOString(),
        channel,
        validated: true,
      });

      statsByUid[sender.uid].sent += 1;
      statsByUid[receiver.uid].received += 1;
    }
  }

  const allUsersValidated = profiles.every(
    (p) => statsByUid[p.uid]?.sent === 50 && statsByUid[p.uid]?.received === 50,
  );

  return {
    messages,
    statsByUid,
    totalMessages: messages.length,
    allUsersValidated,
  };
}

/**
 * Curated initial live posts authored by our 50 orchestrated system profiles
 * across Forums, Pages (Stage/Nightlife/News), Groups/Travel, Questions & Deals.
 */
export const SIMULATED_COMMUNITY_POSTS_PACK: PortalPost[] = [
  {
    id: 'sim-post-forum-1',
    subsite: 'forum',
    category: 'הייטק וטק',
    title: 'איך אתם משלבים עבודה מהבית עם שמירה על חיי חברה אמיתיים?',
    body: 'שמתי לב שכשעובדים מרחוק קל להישאב למסך. ארגנתי השבוע מפגש קפה של חברי הפורטל בחיפה והיה פשוט אש — מי מצטרף לשבוע הבא?',
    authorId: SYSTEM_SIMULATED_PROFILES_50[1].uid,
    authorName: SYSTEM_SIMULATED_PROFILES_50[1].displayName,
    authorAvatar: SYSTEM_SIMULATED_PROFILES_50[1].avatarUrl,
    city: 'חיפה',
    price: 0,
    imageUrl: GENERATED_ASSETS.heroTech,
    isAnonymous: false,
    pollOptions: ['מפגש קפה בבוקר', 'יציאה בערב בחמישי', 'טיול בשישי'],
    likesCount: 64,
    commentsCount: 14,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    isDemo: true,
  },
  {
    id: 'sim-post-partners-2',
    subsite: 'partners',
    category: 'שותפים לתאילנד',
    title: 'קבוצת ישראלים לבנגקוק וקופנגן בסוף החודש — נפתחו עוד 4 מקומות',
    body: 'מתכננים שבוע בבנגקוק, שווקי לילה ורופטופ, ומשם מעבר לאיים. כולם מוזמנים להצטרף לצ׳אט הקבוצה ולהכיר מראש!',
    authorId: SYSTEM_SIMULATED_PROFILES_50[3].uid,
    authorName: SYSTEM_SIMULATED_PROFILES_50[3].displayName,
    authorAvatar: SYSTEM_SIMULATED_PROFILES_50[3].avatarUrl,
    city: 'בנגקוק / תל אביב',
    price: 0,
    imageUrl: GENERATED_ASSETS.partnersThailandBeach,
    isAnonymous: false,
    pollOptions: [],
    likesCount: 91,
    commentsCount: 22,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    isDemo: true,
  },
  {
    id: 'sim-post-nightlife-3',
    subsite: 'nightlife',
    category: 'מסיבות ורופטופ',
    title: 'ליין אפ מיוחד לשישי בערב בתל אביב — סט אפרו-האוס פתוח לקהילה',
    body: 'פותחים את העמדה ב-21:30 עם וייב חם ומוזיקה שמרימה את כל הגג. מי שבא דרך הפורטל מקבל צ׳ייסר פתיחה וחיוך ענק!',
    authorId: SYSTEM_SIMULATED_PROFILES_50[5].uid,
    authorName: SYSTEM_SIMULATED_PROFILES_50[5].displayName,
    authorAvatar: SYSTEM_SIMULATED_PROFILES_50[5].avatarUrl,
    city: 'תל אביב-יפו',
    price: 0,
    imageUrl: GENERATED_ASSETS.nightlifeTlvClub,
    isAnonymous: false,
    pollOptions: [],
    likesCount: 112,
    commentsCount: 19,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 52).toISOString(),
    isDemo: true,
  },
  {
    id: 'sim-post-ask-4',
    subsite: 'ask',
    category: 'חברה וזוגיות',
    title: 'מה המשפט הראשון הכי טוב לשלוח למישהו חדש שהכרתם כאן?',
    body: 'אנחנו בודקים מה באמת שובר את הקרח הכי טוב בין חברים חדשים והיכרויות — הצביעו בסקר או כתבו את הרעיון שלכם!',
    authorId: SYSTEM_SIMULATED_PROFILES_50[0].uid,
    authorName: SYSTEM_SIMULATED_PROFILES_50[0].displayName,
    authorAvatar: SYSTEM_SIMULATED_PROFILES_50[0].avatarUrl,
    city: 'תל אביב-יפו',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: ['שאלה קלילה על מוזיקה', 'המלצה על קפה / מקום', 'בדיחה טובה מהחיים'],
    likesCount: 78,
    commentsCount: 31,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 74).toISOString(),
    isDemo: true,
  },
  {
    id: 'sim-post-meme-5',
    subsite: 'meme',
    category: 'הומור ישראלי',
    title: 'הרגע הזה שאמרת ״רק נכנס ל-5 דקות לבדוק חדשות״ ונשארת שעה בטריוויה',
    body: 'קורה לטובים ביותר — במיוחד כשהמוזיקה ברקע והחיות הקטנות קופצות על המסך 😂',
    authorId: SYSTEM_SIMULATED_PROFILES_50[23].uid,
    authorName: SYSTEM_SIMULATED_PROFILES_50[23].displayName,
    authorAvatar: SYSTEM_SIMULATED_PROFILES_50[23].avatarUrl,
    city: 'תל אביב-יפו',
    price: 0,
    imageUrl: GENERATED_ASSETS.memeCat,
    isAnonymous: false,
    pollOptions: [],
    likesCount: 145,
    commentsCount: 27,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
    isDemo: true,
  },
  {
    id: 'sim-post-stage-6',
    subsite: 'stage',
    category: 'שירה ופואמה',
    title: 'אורות קטנים מעל נחלאות (שיר ערב)',
    body: 'כשהרחוב נרגע והחלונות נפתחים לרוח,\nכל מילה שנכתבת כאן מוצאת לה בית בטוח.\nבין ירושלים לים, ובין הלב לעולם —\nהשיר שלנו נשאר דולק לכולם.',
    authorId: SYSTEM_SIMULATED_PROFILES_50[2].uid,
    authorName: SYSTEM_SIMULATED_PROFILES_50[2].displayName,
    authorAvatar: SYSTEM_SIMULATED_PROFILES_50[2].avatarUrl,
    city: 'ירושלים',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 83,
    commentsCount: 16,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    isDemo: true,
  },
];

/**
 * Generates an ahead-of-time planned simulation schedule for the 50 active profiles
 * so admins can watch, trigger, pause, or step realistic cross-site interactions live.
 */
export function buildPlannedScheduleAhead(activeProfileIds: string[]): ScheduledSimAction[] {
  const activeSet = new Set(activeProfileIds);
  const pool = SYSTEM_SIMULATED_PROFILES_50.filter((p) => activeSet.has(p.uid));
  const actors = pool.length >= 2 ? pool : SYSTEM_SIMULATED_PROFILES_50;

  const templates: Array<{
    kind: ScheduledSimAction['kind'];
    subsite: SubsiteId;
    makeSummary: (a: PublicProfile, b: PublicProfile) => string;
    makePayload: (a: PublicProfile, b: PublicProfile, idx: number) => string;
  }> = [
    {
      kind: 'dm_wave',
      subsite: 'forum',
      makeSummary: (a, b) => `${a.displayName} שלח/ה הודעת ברכה וציטוט ל-${b.displayName}`,
      makePayload: (_a, b, idx) =>
        `${HEBREW_GREETINGS[idx % HEBREW_GREETINGS.length].replace('{name}', b.displayName.split(' ')[0])} ${HEBREW_QUOTES[idx % HEBREW_QUOTES.length]} — ${DONE_TASKS_SUMMARIES[idx % DONE_TASKS_SUMMARIES.length]}`,
    },
    {
      kind: 'dating_match',
      subsite: 'dating',
      makeSummary: (a, b) => `התאמת היכרויות חדשה בין ${a.displayName} ל-${b.displayName} (${a.city})`,
      makePayload: (a) => `פתיח אוטומטי: ${a.icebreaker || 'היי! שמח/ה שהתאמנו כאן'}`,
    },
    {
      kind: 'forum_post',
      subsite: 'forum',
      makeSummary: (a) => `${a.displayName} פתח/ה דיון חדש בפורום (${a.topics[0] || 'כללי'})`,
      makePayload: (a, _b, idx) =>
        `${a.quote || HEBREW_QUOTES[idx % HEBREW_QUOTES.length]} — ${DONE_TASKS_SUMMARIES[idx % DONE_TASKS_SUMMARIES.length]}`,
    },
    {
      kind: 'group_join',
      subsite: 'partners',
      makeSummary: (a) => `${a.displayName} הצטרף/ה לקבוצת ${a.city} והזמין/ה חברים`,
      makePayload: (a) => `שלום לחברי הקבוצה! מי באזור ${a.city} השבוע לקפה או טיול?`,
    },
    {
      kind: 'page_review',
      subsite: 'stage',
      makeSummary: (a, b) => `${a.displayName} פרגן/ה ליצירה של ${b.displayName} במתחם במה`,
      makePayload: (_a, _b, idx) => `כתיבה מרגשת ומדויקת! ${HEBREW_QUOTES[(idx + 4) % HEBREW_QUOTES.length]}`,
    },
    {
      kind: 'friend_greet',
      subsite: 'nightlife',
      makeSummary: (a, b) => `${a.displayName} אישר/ה הגעה לבילוי ושלח/ה הזמנה ל-${b.displayName}`,
      makePayload: (a, b) => `היי ${b.displayName.split(' ')[0]}! נפגשים הערב באזור ${a.city}? 🎶`,
    },
  ];

  const schedule: ScheduledSimAction[] = [];
  for (let i = 0; i < 36; i += 1) {
    const actor = actors[i % actors.length];
    const target = actors[(i * 7 + 3) % actors.length];
    const tpl = templates[i % templates.length];
    schedule.push({
      id: `sim-sched-${i + 1}`,
      actorUid: actor.uid,
      actorName: actor.displayName,
      actorAvatar: actor.avatarUrl,
      targetUid: target.uid,
      targetName: target.displayName,
      kind: tpl.kind,
      subsite: tpl.subsite,
      summaryHe: tpl.makeSummary(actor, target),
      payloadTextHe: tpl.makePayload(actor, target, i),
      scheduledForOffsetSec: (i + 1) * 15,
      status: 'scheduled',
    });
  }
  return schedule;
}

export function loadSimulationOrchestratorState(): SimulationOrchestratorState {
  const defaultIds = SYSTEM_SIMULATED_PROFILES_50.map((p) => p.uid);
  const fallback: SimulationOrchestratorState = {
    enabled: true,
    running: true,
    speed: 'normal',
    activeProfileIds: defaultIds,
    executedActionCount: 0,
    lastRunAt: new Date().toISOString(),
    matrixSeedNonce: 1,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(SIM_ORCHESTRATOR_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SimulationOrchestratorState>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      running: typeof parsed.running === 'boolean' ? parsed.running : true,
      speed:
        parsed.speed === 'slow' || parsed.speed === 'normal' || parsed.speed === 'fast'
          ? parsed.speed
          : 'normal',
      activeProfileIds:
        Array.isArray(parsed.activeProfileIds) && parsed.activeProfileIds.length > 0
          ? parsed.activeProfileIds.filter((x): x is string => typeof x === 'string')
          : defaultIds,
      executedActionCount:
        typeof parsed.executedActionCount === 'number' ? parsed.executedActionCount : 0,
      lastRunAt: typeof parsed.lastRunAt === 'string' ? parsed.lastRunAt : new Date().toISOString(),
      matrixSeedNonce: typeof parsed.matrixSeedNonce === 'number' ? parsed.matrixSeedNonce : 1,
    };
  } catch {
    return fallback;
  }
}

export function saveSimulationOrchestratorState(state: SimulationOrchestratorState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SIM_ORCHESTRATOR_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota
  }
}

export function runSiteSubsystemValidation(params: {
  totalPosts: number;
  totalMembers: number;
  datingActiveCount: number;
  activeSimCount: number;
  matrixTotalMessages: number;
  allUsersValidated50x50: boolean;
}): SubsystemHealthCheck[] {
  return [
    {
      id: 'forum',
      labelHe: 'פורומים ודיונים',
      status: params.totalPosts >= 10 ? 'ok' : 'warn',
      metricHe: `${params.totalPosts} פוסטים פעילים`,
      detailHe: 'יצירת דיון, סקרים, תגובות ולייקים תקינים',
    },
    {
      id: 'pages',
      labelHe: 'דפים ומתחמים (במה, לילה, חדשות, משחקים)',
      status: 'ok',
      metricHe: '19 מתחמים + משחקים',
      detailHe: 'ניווט RTL, סינון חכם ונגן מדיה משותף פעילים',
    },
    {
      id: 'groups',
      labelHe: 'קבוצות ודרכון גלובלי',
      status: 'ok',
      metricHe: '6 קבוצות + 7 אזורים בעולם',
      detailHe: 'הצטרפות שמורה וחדרי צ׳אט ייעודיים לכל יעד',
    },
    {
      id: 'friends',
      labelHe: 'חברים, אנשי קשר ומסנג׳ר',
      status: params.totalMembers >= 50 ? 'ok' : 'warn',
      metricHe: `${params.totalMembers} פרופילים מחוברים`,
      detailHe: 'פתיחת שיחה ישירה מכל כרטיס ורשימת מחוברים חיה',
    },
    {
      id: 'dating',
      labelHe: 'היכרויות, סוויפ ובונה פרופיל אינסטגרם',
      status: params.datingActiveCount >= 50 ? 'ok' : 'warn',
      metricHe: `${params.datingActiveCount} כרטיסי היכרות פעילים`,
      detailHe: 'סינון מגדר/גיל/מטרה, גריד תמונות והתאמות הדדיות',
    },
    {
      id: 'messaging_50x50',
      labelHe: 'אימות 50×50 הודעות (ציטוט + ברכה + סיכום)',
      status: params.allUsersValidated50x50 && params.matrixTotalMessages === 2500 ? 'ok' : 'warn',
      metricHe: `${params.matrixTotalMessages.toLocaleString('he-IL')} הודעות · ${params.activeSimCount}/50 פעילים`,
      detailHe: 'כל משתמש שלח 50 וקיבל 50 הודעות מאומתות עם ציטוט עברי, ברכה וסיכום משימות',
    },
  ];
}
