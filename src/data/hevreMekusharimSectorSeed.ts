import { GENERATED_ASSETS, type PortalPost } from '../types/portal';

// ============================================================
// 1. HEVRE.CHATFXP.COM — Israeli High Schools, Universities & IDF Alumni
// ============================================================

export type InstitutionKind = 'highschool' | 'university' | 'army';

export interface HevreInstitution {
  id: string;
  nameHe: string;
  kind: InstitutionKind;
  city: string;
  foundedYear: number;
  alumniCount: number;
  activeCohorts: string[];
  mottoHe: string;
}

export interface HevreAlumniMember {
  id: string;
  uid: string;
  displayName: string;
  avatarUrl: string;
  institutionId: string;
  institutionName: string;
  kind: InstitutionKind;
  graduationYear: number;
  classLabel: string;
  cityNow: string;
  todayRoleHe: string;
  memoryNoteHe: string;
  isOnline: boolean;
}

export const HEVRE_INSTITUTIONS: readonly HevreInstitution[] = [
  {
    id: 'hs-bengurion-pt',
    nameHe: 'תיכון בן גוריון · פתח תקווה',
    kind: 'highschool',
    city: 'פתח תקווה',
    foundedYear: 1972,
    alumniCount: 4120,
    activeCohorts: ['2025', '2021', '2017', '2013', '2008'],
    mottoHe: 'מגמות מדעים, סייבר, חברים מהשכבה ומפגשי בוגרים בפתח תקווה',
  },
  {
    id: 'hs-blich-rg',
    nameHe: 'תיכון בליך · רמת גן',
    kind: 'highschool',
    city: 'רמת גן',
    foundedYear: 1961,
    alumniCount: 4820,
    activeCohorts: ['2025', '2022', '2018', '2014', '2009'],
    mottoHe: 'מדגמי הבחירות, המגמות והחבר׳ה מהדשא של בליך',
  },
  {
    id: 'hs-gymnasia-tlv',
    nameHe: 'הגימנסיה העברית הרצליה · ת״א',
    kind: 'highschool',
    city: 'תל אביב-יפו',
    foundedYear: 1905,
    alumniCount: 5340,
    activeCohorts: ['2026', '2021', '2017', '2012', '2006'],
    mottoHe: 'מגמת מוזיקה, קולנוע, תיאטרון ומחזורים מאז 1905',
  },
  {
    id: 'hs-reali-haifa',
    nameHe: 'בית הספר הריאלי העברי · חיפה',
    kind: 'highschool',
    city: 'חיפה',
    foundedYear: 1913,
    alumniCount: 4190,
    activeCohorts: ['2025', '2020', '2016', '2011'],
    mottoHe: 'והצנע לכת · סניף בית בירם והדר',
  },
  {
    id: 'hs-leyada-jlm',
    nameHe: 'תיכון ליד״ה · ירושלים',
    kind: 'highschool',
    city: 'ירושלים',
    foundedYear: 1935,
    alumniCount: 3610,
    activeCohorts: ['2024', '2019', '2015', '2010'],
    mottoHe: 'התיכון שליד האוניברסיטה — בית הכרם',
  },
  {
    id: 'hs-realit-rlz',
    nameHe: 'הגימנסיה הריאלית · ראשון לציון',
    kind: 'highschool',
    city: 'ראשון לציון',
    foundedYear: 1939,
    alumniCount: 3940,
    activeCohorts: ['2025', '2021', '2016', '2012'],
    mottoHe: 'שכבות י״ב, טקסי סיום והטיול השנתי לאילת',
  },
  {
    id: 'hs-makif-vav-bs',
    nameHe: 'תיכון מקיף ו׳ · באר שבע',
    kind: 'highschool',
    city: 'באר שבע',
    foundedYear: 1974,
    alumniCount: 2870,
    activeCohorts: ['2025', '2020', '2015', '2010'],
    mottoHe: 'קהילת הבוגרים והחברים מהנגב',
  },
  {
    id: 'uni-tau',
    nameHe: 'אוניברסיטת תל אביב (TAU)',
    kind: 'university',
    city: 'תל אביב-יפו',
    foundedYear: 1956,
    alumniCount: 9420,
    activeCohorts: ['2026', '2024', '2021', '2018'],
    mottoHe: 'מדעי המחשב, הנדסה, משפטים, כלכלה והדשא של גילמן',
  },
  {
    id: 'uni-technion',
    nameHe: 'הטכניון · מכון טכנולוגי לישראל',
    kind: 'university',
    city: 'חיפה',
    foundedYear: 1924,
    alumniCount: 7860,
    activeCohorts: ['2026', '2023', '2020', '2016'],
    mottoHe: 'נווה שאנן, מעונות קנדה, אולמן והלילות לפני המבחן בחדו״א 2מ׳',
  },
  {
    id: 'uni-huji',
    nameHe: 'האוניברסיטה העברית · ירושלים',
    kind: 'university',
    city: 'ירושלים',
    foundedYear: 1925,
    alumniCount: 6810,
    activeCohorts: ['2025', '2022', '2019', '2015'],
    mottoHe: 'הר הצופים, גבעת רם ועין כרם',
  },
  {
    id: 'uni-bgu',
    nameHe: 'אוניברסיטת בן-גוריון בנגב (BGU)',
    kind: 'university',
    city: 'באר שבע',
    foundedYear: 1969,
    alumniCount: 7340,
    activeCohorts: ['2026', '2023', '2019', '2016'],
    mottoHe: 'שכונה ד׳, רחוב רינגלבלום וקהילת הסטודנטים הכי חמה בארץ',
  },
  {
    id: 'uni-reichman',
    nameHe: 'אוניברסיטת רייכמן · הרצליה',
    kind: 'university',
    city: 'הרצליה',
    foundedYear: 1994,
    alumniCount: 4650,
    activeCohorts: ['2025', '2022', '2019'],
    mottoHe: 'יזמות, מדעי המחשב, ממשל ותקשורת',
  },
  {
    id: 'idf-8200',
    nameHe: 'יחידה 8200 · חיל המודיעין',
    kind: 'army',
    city: 'תל אביב-יפו',
    foundedYear: 1952,
    alumniCount: 6150,
    activeCohorts: ['מרץ 24', 'אוגוסט 21', 'נובמבר 18', 'מרץ 15'],
    mottoHe: 'גלילות, בסיסי הדרום ובוגרי קורסי סייבר ושפות',
  },
  {
    id: 'idf-golani',
    nameHe: 'חטיבת גולני · גדודים 12/13/51 וסיירת',
    kind: 'army',
    city: 'חיפה',
    foundedYear: 1948,
    alumniCount: 5490,
    activeCohorts: ['נוב 23', 'מרץ 21', 'אוג 18', 'נוב 14'],
    mottoHe: 'החברים מהטירונות בבא״ח והמילואים לכל החיים',
  },
];

export const HEVRE_ALUMNI_SEED: readonly HevreAlumniMember[] = [
  {
    id: 'al-noa-blich',
    uid: 'seed-hevre-noa',
    displayName: 'נועה מזרחי',
    avatarUrl: GENERATED_ASSETS.avatarNoa,
    institutionId: 'hs-blich-rg',
    institutionName: 'תיכון בליך · רמת גן',
    kind: 'highschool',
    graduationYear: 2018,
    classLabel: 'י״ב 4 · מגמת תקשורת',
    cityNow: 'תל אביב-יפו',
    todayRoleHe: 'מנהלת מוצר בסטארטאפ פינטק',
    memoryNoteHe: 'עדיין זוכרת את הטיול השנתי לאילת והמערכון בספר המחזור!',
    isOnline: true,
  },
  {
    id: 'al-omer-technion',
    uid: 'seed-hevre-omer',
    displayName: 'עומר לוי',
    avatarUrl: GENERATED_ASSETS.avatarOmer,
    institutionId: 'uni-technion',
    institutionName: 'הטכניון · מכון טכנולוגי לישראל',
    kind: 'university',
    graduationYear: 2023,
    classLabel: 'מדעי המחשב · מסלול AI',
    cityNow: 'חיפה',
    todayRoleHe: 'מהנדס ML ומערכות לוקאליות',
    memoryNoteHe: 'מי זוכר את הלילות בקפיטריה של אולמן לפני המבחן במערכות הפעלה?',
    isOnline: true,
  },
  {
    id: 'al-maya-tau',
    uid: 'seed-hevre-maya',
    displayName: 'מאיה שפירא',
    avatarUrl: GENERATED_ASSETS.avatarMaya,
    institutionId: 'uni-tau',
    institutionName: 'אוניברסיטת תל אביב (TAU)',
    kind: 'university',
    graduationYear: 2024,
    classLabel: 'פסיכולוגיה וכלכלה',
    cityNow: 'תל אביב-יפו',
    todayRoleHe: 'חוקרת UX ומעצבת מוצר',
    memoryNoteHe: 'מארגנת מפגש בוגרים של מחזור 2024 ברוטשילד בחודש הבא!',
    isOnline: true,
  },
  {
    id: 'al-tomer-bgu',
    uid: 'seed-hevre-tomer',
    displayName: 'תומר כהן',
    avatarUrl: GENERATED_ASSETS.avatarTomer,
    institutionId: 'uni-bgu',
    institutionName: 'אוניברסיטת בן-גוריון בנגב (BGU)',
    kind: 'university',
    graduationYear: 2022,
    classLabel: 'הנדסת תוכנה · שכונה ד׳',
    cityNow: 'באר שבע',
    todayRoleHe: 'ראש צוות Full-Stack',
    memoryNoteHe: 'אין על ערבי רביעי ברחוב רינגלבלום — מי מהמחזור עדיין בדרום?',
    isOnline: false,
  },
  {
    id: 'al-yael-leyada',
    uid: 'seed-hevre-yael',
    displayName: 'יעל ברק',
    avatarUrl: GENERATED_ASSETS.avatarShlishYael,
    institutionId: 'hs-leyada-jlm',
    institutionName: 'תיכון ליד״ה · ירושלים',
    kind: 'highschool',
    graduationYear: 2019,
    classLabel: 'י״ב 2 · מגמת פיזיקה וספרות',
    cityNow: 'ירושלים',
    todayRoleHe: 'סטודנטית לרפואה בעין כרם',
    memoryNoteHe: 'מחפשת את התמונות מהמסע לפולין ומטקס הסיום שלנו!',
    isOnline: true,
  },
  {
    id: 'al-yuval-8200',
    uid: 'seed-hevre-yuval',
    displayName: 'יובל דהן',
    avatarUrl: GENERATED_ASSETS.avatarYuval,
    institutionId: 'idf-8200',
    institutionName: 'יחידה 8200 · חיל המודיעין',
    kind: 'army',
    graduationYear: 2021,
    classLabel: 'אוגוסט 21 · צוות מחקר',
    cityNow: 'הרצליה',
    todayRoleHe: 'מייסד שותף בסייבר',
    memoryNoteHe: 'פתחנו קבוצת נטוורקינג ודרושים לכל בוגרי המחזור שלנו.',
    isOnline: true,
  },
  {
    id: 'al-lihi-gymnasia',
    uid: 'seed-hevre-lihi',
    displayName: 'ליהי אברהמי',
    avatarUrl: GENERATED_ASSETS.avatarLihi,
    institutionId: 'hs-gymnasia-tlv',
    institutionName: 'הגימנסיה העברית הרצליה · ת״א',
    kind: 'highschool',
    graduationYear: 2021,
    classLabel: 'י״ב 6 · מגמת קולנוע',
    cityNow: 'תל אביב-יפו',
    todayRoleHe: 'עורכת וידאו ויוצרת תוכן',
    memoryNoteHe: 'למישהו יש עדיין את הסרט גמר שלנו מ-2021 בגוגל דרייב?',
    isOnline: false,
  },
  {
    id: 'al-rotem-reali',
    uid: 'seed-hevre-rotem',
    displayName: 'רותם גלעד',
    avatarUrl: GENERATED_ASSETS.avatarRotem,
    institutionId: 'hs-reali-haifa',
    institutionName: 'בית הספר הריאלי העברי · חיפה',
    kind: 'highschool',
    graduationYear: 2020,
    classLabel: 'בית בירם · י״ב 3',
    cityNow: 'חיפה',
    todayRoleHe: 'מהנדסת חומרה באזור מת״מ',
    memoryNoteHe: 'אפשר לעשות מפגש מחזור בחוף דדו בשישי אחה״צ!',
    isOnline: true,
  },
];

// ============================================================
// 2. MEKUSHARIM.CHATFXP.COM — Promoters, Food & Product Deals + Fan Bases
// ============================================================

export type PromoterCategory =
  | 'דילים לאוכל ומסעדות'
  | 'מבצעי מוצרים וקופונים'
  | 'יח״צ מסיבות והופעות'
  | 'אופנה, ביוטי ולייפסטייל'
  | 'קהל מעריצים ומועדוני אוהדים';

export interface MekusharimPromoterPage {
  id: string;
  uid: string;
  nameHe: string;
  handle: string;
  category: PromoterCategory;
  city: string;
  avatarUrl: string;
  verified: boolean;
  fansCount: number;
  activeDealTitle: string;
  couponCode: string;
  discountLabel: string;
  bioHe: string;
  perksHe: string[];
}

export const MEKUSHARIM_PROMOTERS_SEED: readonly MekusharimPromoterPage[] = [
  {
    id: 'promo-smash-tlv',
    uid: 'seed-promo-smash',
    nameHe: 'סמאש בורגר שוק הכרמל · לילה',
    handle: 'smash_carmel',
    category: 'דילים לאוכל ומסעדות',
    city: 'תל אביב-יפו',
    avatarUrl: GENERATED_ASSETS.avatarDj,
    verified: true,
    fansCount: 4280,
    activeDealTitle: '1+1 על דאבל סמאש + צ׳יפס כמהין לחברי המועדון בימי א׳–ג׳ אחרי 21:00',
    couponCode: 'MEKUSHARIM11',
    discountLabel: '1+1 לחברי מועדון',
    bioHe: 'המטבח הלילי הכי מבוקש במרכז — שולחים קופונים סודיים ותפריט טעימות ראשון לקהל המעריצים שלנו כאן.',
    perksHe: ['קופון חודשי סודי', 'תור VIP בחמישי בלילה', 'טעימות מנות חדשות חינם'],
  },
  {
    id: 'promo-ramen-haifa',
    uid: 'seed-promo-ramen',
    nameHe: 'יוזו ראמן & סושי בר · כרמל',
    handle: 'yuzu_haifa',
    category: 'דילים לאוכל ומסעדות',
    city: 'חיפה',
    avatarUrl: GENERATED_ASSETS.avatarArtist,
    verified: true,
    fansCount: 2640,
    activeDealTitle: 'קומבו זוגי 24 יחידות + 2 קוקטיילים ב-149 ₪ במקום 218 ₪',
    couponCode: 'YUZUFAN30',
    discountLabel: '32% הנחה',
    bioHe: 'אוכל אסייתי אותנטי על ציר מוריה — קהילת המעריצים מקבלת גישה ראשונה לערבי אומקאסה ומבצעי משלוח.',
    perksHe: ['משלוח חינם בחיפה והקריות', 'קינוח מתנה ביום הולדת', 'ערבי שף סגורים'],
  },
  {
    id: 'promo-rooftop-line',
    uid: 'seed-promo-night',
    nameHe: 'הפקות גג & אפטר · תל אביב ואילת',
    handle: 'rooftop_tlv_vip',
    category: 'יח״צ מסיבות והופעות',
    city: 'תל אביב-יפו',
    avatarUrl: GENERATED_ASSETS.nightlifeTlvClub,
    verified: true,
    fansCount: 6890,
    activeDealTitle: 'רשימות חינם עד 00:30 + כרטיס מוקדמות ב-60 ₪ לשישי בגג רוטשילד',
    couponCode: 'ROOFVIP60',
    discountLabel: 'כניסה חינם / מוקדמות',
    bioHe: 'יחצ״נים ומפיקי מסיבות האוס, טכנו ומיזרחית — הצטרפו לקהל המעריצים וקבלו לינקים לרשימות לפני שנגמר.',
    perksHe: ['קישורי מוקדמות 48 שעות לפני כולם', 'צ׳ייסר קבלת פנים', 'שולחנות VIP בהנחת קהילה'],
  },
  {
    id: 'promo-gadget-drop',
    uid: 'seed-promo-gadget',
    nameHe: 'דיל-דרופ ישראל · קופוני מוצרים',
    handle: 'dealdrop_il',
    category: 'מבצעי מוצרים וקופונים',
    city: 'ראשון לציון',
    avatarUrl: GENERATED_ASSETS.avatarCoder,
    verified: true,
    fansCount: 5120,
    activeDealTitle: 'קבוצת רכישה לשואב שוטף אלחוטי + מכונת אספרסו ב-28% מתחת למחיר השוק',
    couponCode: 'DROPIL28',
    discountLabel: '28% קבוצת רכישה',
    bioHe: 'מארגנים קבוצות רכישה ישירות מול יבואנים רשמיים בישראל למוצרי חשמל, מטבח וגאדג׳טים.',
    perksHe: ['אחריות יבואן רשמי', 'התראת צניחת מחיר בזמן אמת', 'הגרלות מוצרים לחברי המועדון'],
  },
  {
    id: 'promo-streetwear-il',
    uid: 'seed-promo-fashion',
    nameHe: 'אורבן פופ-אפ · סטריטוור ישראלי',
    handle: 'urban_popup_il',
    category: 'אופנה, ביוטי ולייפסטייל',
    city: 'ירושלים',
    avatarUrl: GENERATED_ASSETS.avatarLihi,
    verified: false,
    fansCount: 1930,
    activeDealTitle: 'מכירת דרופ קפסולה מוגבלת — 25% הנחה ל-100 המעריצים הראשונים',
    couponCode: 'POPUP25',
    discountLabel: '25% דרופ ראשון',
    bioHe: 'מותג רחוב ישראלי עצמאי — חולצות אוברסייז, סניקרס וכובעים במהדורות קצרות.',
    perksHe: ['גישה מוקדמת לכל דרופ', 'החלפה חינם עם שליח', 'הזמנות לאירועי השקה'],
  },
  {
    id: 'promo-standup-club',
    uid: 'seed-promo-standup',
    nameHe: 'מועדון אוהדי הסטנדאפ הישראלי',
    handle: 'standup_fans_il',
    category: 'קהל מעריצים ומועדוני אוהדים',
    city: 'תל אביב-יפו',
    avatarUrl: GENERATED_ASSETS.avatarGamer,
    verified: true,
    fansCount: 8410,
    activeDealTitle: 'כרטיסי הדקה ה-90 ב-55 ₪ לערבי חומר חדש והופעות הפתעה',
    couponCode: 'LAUGH55',
    discountLabel: 'כרטיסים ב-55 ₪',
    bioHe: 'קהילת המעריצים הכי גדולה לסטנדאפ עברי — עדכונים על הופעות חומר חדש, קופוני כרטיסים וביקורות קהל.',
    perksHe: ['התראות על הופעות סודיות', 'קופונים לזוגות וחברים', 'דיוני פרקים ופודקאסטים'],
  },
];

// ============================================================
// 3. SECTOR51.CHATFXP.COM — Hardware, KSP & Ivory Affiliate + AI Box + GPU Price Shock
// ============================================================

export type SectorCategory = 'gpu' | 'ai-box' | 'headset' | 'sound' | 'cpu-ssd';

export interface AffiliateProductItem {
  id: string;
  name: string;
  brand: string;
  category: SectorCategory;
  categoryHe: string;
  isNewArrival: boolean;
  kspPriceIls: number;
  ivoryPriceIls: number;
  kspSearchQuery: string;
  ivorySearchQuery: string;
  specsHighlightHe: string;
  verdictHe: string;
  rating: number;
}

export interface GpuPriceShockRow {
  model: string;
  vendor: 'NVIDIA' | 'AMD';
  vramGb: number;
  msrpIls: number;
  streetIls: number;
  shockPct: number; // positive = overpriced shock, negative = below MSRP deal
  fps1440p: number;
  fps4k: number;
  aiTokensPerSec70b: string;
  statusHe: 'שוק מחיר קיצוני' | 'יקר מהמומלץ' | 'מחיר הוגן' | 'מציאת שוק';
  buyAdviceHe: string;
  searchTerm: string;
}

export interface CuratedSpecBuild {
  id: string;
  track: 'ai-box' | 'headsets' | 'sound' | 'gaming-gpu';
  tierHe: string;
  titleHe: string;
  budgetIls: number;
  summaryHe: string;
  perfMetricLabel: string;
  perfMetricValue: string;
  parts: {
    roleHe: string;
    model: string;
    priceIls: number;
    storePref: 'KSP' | 'Ivory';
    searchTerm: string;
  }[];
  proTipHe: string;
}

export function buildKspAffiliateUrl(query: string): string {
  return `https://ksp.co.il/web/cat/?search=${encodeURIComponent(query)}&utm_source=sector51.chatfxp.com&utm_medium=community_affiliate&utm_campaign=launch_free`;
}

export function buildIvoryAffiliateUrl(query: string): string {
  return `https://www.ivory.co.il/catalog.php?act=cat&q=${encodeURIComponent(query)}&utm_source=sector51.chatfxp.com&utm_medium=community_affiliate&utm_campaign=launch_free`;
}

export const SECTOR51_TOP_PRODUCTS: readonly AffiliateProductItem[] = [
  {
    id: 's51-rtx5080',
    name: 'ASUS TUF Gaming GeForce RTX 5080 16GB GDDR7',
    brand: 'ASUS / NVIDIA',
    category: 'gpu',
    categoryHe: 'כרטיס מסך',
    isNewArrival: true,
    kspPriceIls: 5490,
    ivoryPriceIls: 5590,
    kspSearchQuery: 'RTX 5080',
    ivorySearchQuery: 'RTX 5080',
    specsHighlightHe: '16GB GDDR7 · DLSS 4 Multi-Frame Gen · PCIe 5.0 · 360W TDP',
    verdictHe: 'מלך ה-4K וה-AI הבייתי אם תופסים במלאי קרוב למחיר הרשמי.',
    rating: 9.4,
  },
  {
    id: 's51-rx9070xt',
    name: 'Sapphire PULSE AMD Radeon RX 9070 XT 16GB',
    brand: 'Sapphire / AMD',
    category: 'gpu',
    categoryHe: 'כרטיס מסך',
    isNewArrival: true,
    kspPriceIls: 3190,
    ivoryPriceIls: 3140,
    kspSearchQuery: 'RX 9070 XT',
    ivorySearchQuery: 'RX 9070 XT',
    specsHighlightHe: '16GB GDDR6 · FSR 4 · RDNA 4 · עוקף את שוק מחירי NVIDIA ב-1440p/4K',
    verdictHe: 'התמורה הכי שפויה לשקל מול שוק מחירי כרטיסי המסך של 2026.',
    rating: 9.5,
  },
  {
    id: 's51-mac-studio-m4',
    name: 'Apple Mac Studio M4 Max · 64GB Unified / 1TB',
    brand: 'Apple',
    category: 'ai-box',
    categoryHe: 'מחשב AI לוקאלי',
    isNewArrival: true,
    kspPriceIls: 10990,
    ivoryPriceIls: 11150,
    kspSearchQuery: 'Mac Studio M4 Max',
    ivorySearchQuery: 'Mac Studio M4',
    specsHighlightHe: '64GB Unified Memory · 546GB/s Bandwidth · שקט מוחלט 45W · מריץ Llama 70B Q4',
    verdictHe: 'קופסת AI לוקאלית חסכונית בחשמל ושקטה להרצת Ollama ו-LM Studio 24/7.',
    rating: 9.7,
  },
  {
    id: 's51-ryzen-9800x3d',
    name: 'AMD Ryzen 7 9800X3D · AM5 96MB 3D V-Cache',
    brand: 'AMD',
    category: 'cpu-ssd',
    categoryHe: 'מעבד גיימינג',
    isNewArrival: true,
    kspPriceIls: 2149,
    ivoryPriceIls: 2190,
    kspSearchQuery: 'Ryzen 7 9800X3D',
    ivorySearchQuery: '9800X3D',
    specsHighlightHe: '8 ליבות / 16 נימים · 5.2GHz · הכי מהיר בעולם לגיימינג',
    verdictHe: 'הבחירה האוטומטית לכל מפרט גיימינג רציני מעל 7,000 ₪.',
    rating: 9.8,
  },
  {
    id: 's51-maxwell',
    name: 'Audeze Maxwell Wireless Planar Magnetic Headset',
    brand: 'Audeze',
    category: 'headset',
    categoryHe: 'אוזניות גיימינג ואודיופיל',
    isNewArrival: true,
    kspPriceIls: 1390,
    ivoryPriceIls: 1420,
    kspSearchQuery: 'Audeze Maxwell',
    ivorySearchQuery: 'Audeze Maxwell',
    specsHighlightHe: 'דרייברים מגנטיים 90mm · 80 שעות סוללה · סינון רעשים AI למיקרופון',
    verdictHe: 'האוזניות האלחוטיות עם הסאונד הכי טוב לגיימינג ומוזיקה ביחד.',
    rating: 9.6,
  },
  {
    id: 's51-nova-pro',
    name: 'SteelSeries Arctis Nova Pro Wireless (Multi-System)',
    brand: 'SteelSeries',
    category: 'headset',
    categoryHe: 'אוזניות גיימינג',
    isNewArrival: false,
    kspPriceIls: 1299,
    ivoryPriceIls: 1279,
    kspSearchQuery: 'Arctis Nova Pro Wireless',
    ivorySearchQuery: 'Arctis Nova Pro Wireless',
    specsHighlightHe: 'ANC אקטיבי · 2 סוללות להחלפה חמה (ללא טעינה) · Base Station OLED',
    verdictHe: 'מנצח בנוחות ליום עבודה + משחקים בלילה בזכות הסוללות המתחלפות.',
    rating: 9.3,
  },
  {
    id: 's51-edifier-s351db',
    name: 'Edifier S351DB 2.1 Active Sound System (150W RMS)',
    brand: 'Edifier',
    category: 'sound',
    categoryHe: 'מערכת סאונד 2.1',
    isNewArrival: true,
    kspPriceIls: 1349,
    ivoryPriceIls: 1389,
    kspSearchQuery: 'Edifier S351DB',
    ivorySearchQuery: 'Edifier S351DB',
    specsHighlightHe: 'סאב 8 אינץ׳ · טוויטרי טיטניום · Bluetooth aptX + כניסה אופטית',
    verdictHe: 'בס מרעיד חדר וסאונד נקי לשולחן מחשב או סלון בלי רסיבר.',
    rating: 9.4,
  },
  {
    id: 's51-sonos-beam2',
    name: 'Sonos Beam Gen 2 · Dolby Atmos Compact Soundbar',
    brand: 'Sonos',
    category: 'sound',
    categoryHe: 'סאונדבר Atmos',
    isNewArrival: true,
    kspPriceIls: 1990,
    ivoryPriceIls: 1949,
    kspSearchQuery: 'Sonos Beam Gen 2',
    ivorySearchQuery: 'Sonos Beam Gen 2',
    specsHighlightHe: 'Dolby Atmos · HDMI eARC · AirPlay 2 · ניתן להרחבה עם Sub Mini',
    verdictHe: 'סאונדבר מדויק לסלון ישראלי עם דיאלוגים צלולים וחיבור קליל.',
    rating: 9.2,
  },
  {
    id: 's51-samsung-990pro',
    name: 'Samsung 990 PRO 4TB NVMe PCIe 4.0 M.2 SSD',
    brand: 'Samsung',
    category: 'cpu-ssd',
    categoryHe: 'אחסון NVMe',
    isNewArrival: true,
    kspPriceIls: 1320,
    ivoryPriceIls: 1295,
    kspSearchQuery: 'Samsung 990 PRO 4TB',
    ivorySearchQuery: 'Samsung 990 PRO 4TB',
    specsHighlightHe: '7,450MB/s קריאה · חובה לטעינה מהירה של מודלי AI ומשחקי AAA',
    verdictHe: 'אמין, מהיר ומושלם לאחסון משקולות GGUF של 30GB–70GB.',
    rating: 9.6,
  },
];

export const GPU_PRICE_SHOCK_TABLE: readonly GpuPriceShockRow[] = [
  {
    model: 'NVIDIA RTX 5090 32GB',
    vendor: 'NVIDIA',
    vramGb: 32,
    msrpIls: 9400,
    streetIls: 12890,
    shockPct: 37,
    fps1440p: 245,
    fps4k: 162,
    aiTokensPerSec70b: '42 tok/s (32B Q6)',
    statusHe: 'שוק מחיר קיצוני',
    buyAdviceHe: 'לחכות לירידת מלאי — פרמיית השקה של +3,490 ₪ מעל MSRP.',
    searchTerm: 'RTX 5090',
  },
  {
    model: 'NVIDIA RTX 5080 16GB',
    vendor: 'NVIDIA',
    vramGb: 16,
    msrpIls: 4650,
    streetIls: 5490,
    shockPct: 18,
    fps1440p: 195,
    fps4k: 118,
    aiTokensPerSec70b: '68 tok/s (14B Q8)',
    statusHe: 'יקר מהמומלץ',
    buyAdviceHe: 'לקנות רק בדגמי MSRP סביב 5,100–5,500 ₪, לא לשלם 6,500+.',
    searchTerm: 'RTX 5080',
  },
  {
    model: 'NVIDIA RTX 5070 Ti 16GB',
    vendor: 'NVIDIA',
    vramGb: 16,
    msrpIls: 3550,
    streetIls: 4190,
    shockPct: 18,
    fps1440p: 168,
    fps4k: 96,
    aiTokensPerSec70b: '58 tok/s (14B Q6)',
    statusHe: 'יקר מהמומלץ',
    buyAdviceHe: '16GB VRAM נהדר ל-ComfyUI וגיימינג, שווה לעקוב אחרי מבצעי סופ״ש.',
    searchTerm: 'RTX 5070 Ti',
  },
  {
    model: 'AMD Radeon RX 9070 XT 16GB',
    vendor: 'AMD',
    vramGb: 16,
    msrpIls: 2950,
    streetIls: 3140,
    shockPct: 6,
    fps1440p: 162,
    fps4k: 91,
    aiTokensPerSec70b: '49 tok/s (ROCm 14B)',
    statusHe: 'מציאת שוק',
    buyAdviceHe: 'מנצח עלות/תועלת ב-2026 — קרוב מאוד ל-MSRP בישראל.',
    searchTerm: 'RX 9070 XT',
  },
  {
    model: 'NVIDIA RTX 5070 12GB',
    vendor: 'NVIDIA',
    vramGb: 12,
    msrpIls: 2650,
    streetIls: 2890,
    shockPct: 9,
    fps1440p: 138,
    fps4k: 74,
    aiTokensPerSec70b: '72 tok/s (8B Q8)',
    statusHe: 'מחיר הוגן',
    buyAdviceHe: 'טוב ל-1440p; למודלי AI כבדים עדיף לעלות ל-16GB VRAM.',
    searchTerm: 'RTX 5070',
  },
  {
    model: 'NVIDIA RTX 3090 24GB (יד 2 / מחודש)',
    vendor: 'NVIDIA',
    vramGb: 24,
    msrpIls: 3200,
    streetIls: 2750,
    shockPct: -14,
    fps1440p: 134,
    fps4k: 78,
    aiTokensPerSec70b: '38 tok/s (32B Q4)',
    statusHe: 'מציאת שוק',
    buyAdviceHe: 'הסוד של בוני מחשבי AI לוקאליים: 24GB VRAM CUDA במחיר הזול ביותר.',
    searchTerm: 'RTX 4070 Super',
  },
];

export const SECTOR51_CURATED_BUILDS: readonly CuratedSpecBuild[] = [
  {
    id: 'build-ai-starter',
    track: 'ai-box',
    tierHe: 'AI לוקאלי · חכם ומשתלם (24GB–32GB)',
    titleHe: 'מחשב AI לוקאלי ל-Ollama, ComfyUI ו-Whisper ללא ענן',
    budgetIls: 7650,
    summaryHe: 'מריץ מודלים של 14B–32B מקומית במהירות גבוהה, יוצר תמונות Flux ב-8 שניות ושומר על 100% פרטיות בלי תשלום חודשי ל-API.',
    perfMetricLabel: 'מהירות מודל 14B Q6 / Flux',
    perfMetricValue: '58 tok/s · 8s תמונה',
    parts: [
      { roleHe: 'כרטיס מסך (CUDA 16GB)', model: 'RTX 5070 Ti 16GB GDDR7', priceIls: 4190, storePref: 'KSP', searchTerm: 'RTX 5070 Ti' },
      { roleHe: 'מעבד', model: 'AMD Ryzen 7 7700 (AM5)', priceIls: 1190, storePref: 'Ivory', searchTerm: 'Ryzen 7 7700' },
      { roleHe: 'זיכרון RAM (חובה ל-Offload)', model: '64GB (2x32GB) DDR5 6000MHz CL30', priceIls: 890, storePref: 'KSP', searchTerm: '64GB DDR5 6000' },
      { roleHe: 'אחסון מודלים', model: 'Samsung 990 PRO 2TB NVMe', priceIls: 690, storePref: 'Ivory', searchTerm: 'Samsung 990 PRO 2TB' },
      { roleHe: 'ספק כוח + לוח B650', model: 'B650M + 850W Gold ATX 3.1', priceIls: 690, storePref: 'KSP', searchTerm: '850W Gold ATX 3.1' },
    ],
    proTipHe: 'לעבודה עם Llama 70B מקומי בלי לקנות שני כרטיסי מסך, שקלו גם Mac Studio M4 Max 64GB שצורך עשירית חשמל.',
  },
  {
    id: 'build-ai-beast',
    track: 'ai-box',
    tierHe: 'AI לוקאלי · תחנת עבודה Pro (64GB Unified / Dual GPU)',
    titleHe: 'תחנת AI מקומית ל-70B, Fine-Tuning ו-Coding Agents',
    budgetIls: 11890,
    summaryHe: 'שקט מוחלט על השולחן עם 64GB זיכרון אחוד מהיר (546GB/s) + כונן NVMe חיצוני Thunderbolt לארכיון מודלים.',
    perfMetricLabel: 'תמיכת מודלים מקומיים',
    perfMetricValue: 'עד 70B Q4 · 19 tok/s',
    parts: [
      { roleHe: 'יחידת עיבוד AI', model: 'Apple Mac Studio M4 Max 64GB / 1TB', priceIls: 10990, storePref: 'KSP', searchTerm: 'Mac Studio M4 Max' },
      { roleHe: 'הרחבת אחסון מודלים', model: 'Samsung T9 2TB USB 3.2 Gen 2x2', priceIls: 900, storePref: 'Ivory', searchTerm: 'Samsung T9 2TB' },
    ],
    proTipHe: 'התקינו Ollama + Open WebUI ב-Docker ותוכלו לגשת למחשב ה-AI הביתי שלכם גם מהנייד דרך Tailscale.',
  },
  {
    id: 'build-headset-pro',
    track: 'headsets',
    tierHe: 'אוזניות · בחירת העורכים 2026',
    titleHe: 'סט אוזניות מנצח לגיימינג תחרותי, פודקאסטים ומוזיקה',
    budgetIls: 1390,
    summaryHe: 'אם נמאס לכם מאוזניות גיימינג עם בס בוץ — שדרוג לדרייבר Planar Magnetic או Open-Back משנה לחלוטין את חוויית המשחק והשמע.',
    perfMetricLabel: 'סוללה / דיוק במה',
    perfMetricValue: '80 שעות · Planar 90mm',
    parts: [
      { roleHe: 'אלחוטי #1 (אודיופיל + גיימינג)', model: 'Audeze Maxwell Wireless', priceIls: 1390, storePref: 'KSP', searchTerm: 'Audeze Maxwell' },
      { roleHe: 'אלחוטי #2 (ANC + 2 סוללות)', model: 'SteelSeries Arctis Nova Pro Wireless', priceIls: 1279, storePref: 'Ivory', searchTerm: 'Arctis Nova Pro Wireless' },
      { roleHe: 'חוטי סטודיו (בלי סוללה)', model: 'Beyerdynamic DT 900 PRO X', priceIls: 1049, storePref: 'KSP', searchTerm: 'Beyerdynamic DT 900' },
      { roleHe: 'תקציב מנצח עד 400 ₪', model: 'HyperX Cloud III Wireless', priceIls: 399, storePref: 'Ivory', searchTerm: 'HyperX Cloud III' },
    ],
    proTipHe: 'לשיחות דיסקורד ופודקאסטים: שילוב אוזניות סטודיו Beyerdynamic עם מיקרופון USB כמו Fifine / Shure MV6 נשמע טוב פי 3 מכל מיקרופון מובנה.',
  },
  {
    id: 'build-sound-desk',
    track: 'sound',
    tierHe: 'מערכות סאונד · שולחן מחשב וסלון',
    titleHe: 'סאונד נקי וממלא חדר — מוניטורים 2.1, סאונדבר ו-DAC',
    budgetIls: 1890,
    summaryHe: 'שדרוג רציני מרמקולי פלסטיק זולים: רמקולים אקטיביים מעץ עם סאב אמיתי או מוניטורי אולפן עם כרטיס קול חיצוני.',
    perfMetricLabel: 'הספק נקי RMS',
    perfMetricValue: '150W RMS · 24-bit/192kHz',
    parts: [
      { roleHe: 'שולחן מחשב 2.1 (בס + פירוט)', model: 'Edifier S351DB 150W RMS', priceIls: 1349, storePref: 'KSP', searchTerm: 'Edifier S351DB' },
      { roleHe: 'סלון Dolby Atmos', model: 'Sonos Beam Gen 2', priceIls: 1949, storePref: 'Ivory', searchTerm: 'Sonos Beam Gen 2' },
      { roleHe: 'מוניטור אולפן מדויק', model: 'Adam Audio D3V / KRK Rokit 5 G5', priceIls: 1490, storePref: 'KSP', searchTerm: 'KRK Rokit 5' },
      { roleHe: 'DAC / מגבר אוזניות', model: 'FiiO K7 Balanced Desktop DAC/Amp', priceIls: 849, storePref: 'KSP', searchTerm: 'FiiO DAC' },
    ],
    proTipHe: 'סטנד מבודד רעידות ב-80 ₪ שמרים את הרמקולים לגובה האוזניים ישפר את הסטריאו יותר משדרוג ב-1,000 ₪.',
  },
  {
    id: 'build-gaming-shockproof',
    track: 'gaming-gpu',
    tierHe: 'גיימינג 1440p/4K · עוקף את שוק מחירי ה-GPU',
    titleHe: 'מפרט גיימינג חכם 2026 בלי ליפול למס ההשקה של RTX 5090',
    budgetIls: 7890,
    summaryHe: 'משלב את מעבד הגיימינג הטוב בעולם (9800X3D) עם RX 9070 XT 16GB כדי לקבל 160+ FPS ב-1440p Ultra בלי לשלם 13,000 ₪ על כרטיס מסך.',
    perfMetricLabel: 'ביצועי 1440p Ultra',
    perfMetricValue: '162 FPS ממוצע · 16GB VRAM',
    parts: [
      { roleHe: 'כרטיס מסך (עוקף Price Shock)', model: 'Sapphire PULSE RX 9070 XT 16GB', priceIls: 3140, storePref: 'Ivory', searchTerm: 'RX 9070 XT' },
      { roleHe: 'מעבד גיימינג #1', model: 'AMD Ryzen 7 9800X3D', priceIls: 2149, storePref: 'KSP', searchTerm: 'Ryzen 7 9800X3D' },
      { roleHe: 'זיכרון מהיר', model: '32GB (2x16GB) DDR5 6000MHz CL30', priceIls: 469, storePref: 'KSP', searchTerm: '32GB DDR5 6000' },
      { roleHe: 'לוח אם + קירור + NVMe 2TB', model: 'B650 Tomahawk + Phantom Spirit + 2TB', priceIls: 1480, storePref: 'Ivory', searchTerm: 'B650 Tomahawk' },
      { roleHe: 'מארז Airflow + ספק 850W', model: 'Lian Li Lancool 216 + 850W Gold', priceIls: 652, storePref: 'KSP', searchTerm: 'Lian Li Lancool' },
    ],
    proTipHe: 'רוצים DLSS 4 ו-CUDA ל-AI? החליפו את הכרטיס ל-RTX 5070 Ti 16GB (תוספת ~1,050 ₪) על אותו מפרט בדיוק.',
  },
];

// ============================================================
// 4. SEED COMMUNITY POSTS FOR ALL 3 NEW SUBSITES
// ============================================================

export const NEW_THREE_SUBSITES_POSTS: readonly PortalPost[] = [
  {
    id: 'hevre-reunion-blich-2018',
    subsite: 'hevre',
    category: 'פגישות מחזור ואירועים',
    title: 'בוגרי תיכון בליך מחזור 2018 (כיתות י״ב 1–12) — מתארגן מפגש 8 שנים!',
    body: 'היי חבר׳ה! עברו כמעט 8 שנים מאז מסיבת הסיום ומדגם הבחירות. פתחנו רשימת הגעה למפגש קליל בפארק הירקון / בר ברמת גן. תגיבו כאן עם הכיתה שלכם ומי בקשר עם החבר׳ה מהמגמה!',
    authorId: 'seed-hevre-noa',
    authorName: 'נועה מזרחי',
    authorAvatar: GENERATED_ASSETS.avatarNoa,
    city: 'רמת גן',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 38,
    commentsCount: 14,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
    isDemo: true,
  },
  {
    id: 'hevre-tau-cs-2024',
    subsite: 'hevre',
    category: 'אוניברסיטאות ומכללות',
    title: 'סטודנטים ובוגרי אוניברסיטת תל אביב 2022–2026: איפה כולם עובדים היום?',
    body: 'בואו נעשה שרשור התעדכנות ונטוורקינג אמיתי של חברים מהדשא של גילמן ושרייבר — אפשר לעזור אחד לשני עם הפניות להייטק, מלגות לתואר שני או סתם להיפגש לקפה.',
    authorId: 'seed-hevre-maya',
    authorName: 'מאיה שפירא',
    authorAvatar: GENERATED_ASSETS.avatarMaya,
    city: 'תל אביב-יפו',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 29,
    commentsCount: 9,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 210).toISOString(),
    isDemo: true,
  },
  {
    id: 'mekusharim-deal-smash',
    subsite: 'mekusharim',
    category: 'דילים לאוכל ומסעדות',
    title: 'בלעדי למקושרים: 1+1 על דאבל סמאש בורגר בשוק הכרמל + שתייה חינם לחברי מועדון',
    body: 'היי מעריצים! השבוע בין ראשון לשלישי אחרי 21:00 מציגים את הקוד MEKUSHARIM11 בקופה ומקבלים דאבל סמאש שני מתנה. מי שמצטרף לקהל המעריצים שלנו כאן מקבל התראה ראשונה גם לערב הטעימות בשישי!',
    authorId: 'seed-promo-smash',
    authorName: 'סמאש בורגר שוק הכרמל',
    authorAvatar: GENERATED_ASSETS.avatarDj,
    city: 'תל אביב-יפו',
    price: 58,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 64,
    commentsCount: 18,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
    isDemo: true,
  },
  {
    id: 'mekusharim-deal-gadget',
    subsite: 'mekusharim',
    category: 'מבצעי מוצרים וקופונים',
    title: 'קבוצת רכישה פתוחה ל-48 שעות: מכונת אספרסו טוחנת + מטחנה ב-28% הנחה עם קוד DROPIL28',
    body: 'סגרנו מול היבואן הרשמי מחיר קבוצתי מיוחד לקהילת mekusharim.chatfxp.com כולל אחריות לשנתיים ומשלוח חינם עד הבית. תכתבו בתגובות אם אתם רוצים שנסגור קבוצה הבאה למסכי OLED או אוזניות!',
    authorId: 'seed-promo-gadget',
    authorName: 'דיל-דרופ ישראל',
    authorAvatar: GENERATED_ASSETS.avatarCoder,
    city: 'ראשון לציון',
    price: 1290,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 47,
    commentsCount: 12,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 160).toISOString(),
    isDemo: true,
  },
  {
    id: 'sector51-gpu-shock-report',
    subsite: 'sector51',
    category: 'כרטיסי מסך ו-Price Shock',
    title: 'דוח שוק מחירי GPU בישראל: למה RX 9070 XT שובר את ה-RTX 5080 ביחס שקל ל-FPS',
    body: 'בדקנו הבוקר מחירים בפועל ב-KSP וב-Ivory: בזמן ש-RTX 5090 קפץ ל-12,890 ₪ (+37% מעל MSRP), ה-RX 9070 XT 16GB יושב על 3,140 ₪ ונותן 162 FPS ב-1440p. מי שחייב CUDA ל-AI לוקאלי — עדיף RTX 5070 Ti 16GB או RTX 3090 24GB מחודש.',
    authorId: 'seed-hevre-omer',
    authorName: 'עומר לוי · מעבדת Sector51',
    authorAvatar: GENERATED_ASSETS.avatarOmer,
    city: 'חיפה',
    price: 3140,
    imageUrl: GENERATED_ASSETS.heroTech,
    isAnonymous: false,
    pollOptions: [],
    likesCount: 82,
    commentsCount: 24,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
    isDemo: true,
  },
  {
    id: 'sector51-local-ai-box',
    subsite: 'sector51',
    category: 'מחשב AI לוקאלי',
    title: 'בניתי קופסת AI לוקאלית ב-7,650 ₪ מ-KSP ו-Ivory שמריצה Qwen 32B ו-Flux בבית',
    body: 'שילוב של RTX 5070 Ti 16GB + 64GB DDR5 CL30 + Samsung 990 PRO. עובד שקט עם Ollama + Open WebUI, אפס עלות חודשית ואפס שליחת מידע לענן. מצורף הפירוט המלא — שאלו אותי הכל בתגובות!',
    authorId: 'seed-hevre-yuval',
    authorName: 'יובל דהן',
    authorAvatar: GENERATED_ASSETS.avatarYuval,
    city: 'הרצליה',
    price: 7650,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 59,
    commentsCount: 16,
    isPublic: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
    isDemo: true,
  },
];
