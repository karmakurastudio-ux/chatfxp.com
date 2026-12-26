import {
  getGscAccessToken,
  inspectSingleUrl,
  isAuthorizedGscRequest,
  isUrlOnRootDomain,
  parseServiceAccount,
  readCachedGscReport,
  runDailyGscSync,
  submitAndCheckSitemap,
  verifyGscProperty,
} from './gsc';
import type { PreviewInventoryItem, SeoFaqItem } from './seoAutoLoop';
import {
  getActiveOverrideForPath,
  KV_SEO_AUDIT_LOG_KEY,
  loadSeoAuditLog,
  loadSeoOverrides,
  loadSeoOverridesCached,
  rollbackSeoOverridePath,
  runWeeklySeoAutoLoop,
} from './seoAutoLoop';

interface DomainMeta {
  subsite: string;
  defaultDomain: string;
  titleHe: string;
  descriptionHe: string;
  imagePath: string;
  imageCaption: string;
}

interface Env {
  FEED_CACHE: KVNamespace;
  AI?: {
    run(model: string, input: Record<string, unknown>): Promise<unknown>;
  };
  AI_MODEL?: string;
  ROOT_DOMAIN?: string;
  GSC_SERVICE_ACCOUNT_JSON?: string;
  GSC_SITE_URL?: string;
  CLOUDFLARE_WORKER_SECRET?: string;
}

interface KvPublicPost {
  id: string;
  subsite: string;
  category: string;
  title: string;
  body: string;
  authorName: string;
  city: string;
  tags: string[];
  likesCount: number;
  commentsCount: number;
  isPublic: boolean;
  createdAt: string;
}

interface KvRssItem {
  id?: string;
  title: string;
  link: string;
  summary?: string;
  publishedAt?: string;
  source?: string;
  category?: string;
}

interface KvDailySnapshot {
  dateKey?: string;
  bibleQuote?: {
    verseNikudHe?: string;
    citationHe?: string;
    parashaHe?: string;
    commentaryHe?: string;
  };
  enrichedCalendar?: {
    todayIso?: string;
    dayOfWeekHe?: string;
    hebrewDateHe?: string;
  };
}

interface CuratedThreadMeta {
  slug: string;
  subsite: string;
  categoryHe: string;
  titleHe: string;
  summaryHe: string;
  bodyHe: string;
  authorHe: string;
  cityHe: string;
  tags: readonly string[];
  publishedAt: string;
  imagePath: string;
}

const DOMAIN_CATALOG: readonly DomainMeta[] = [
  { subsite: 'portal', defaultDomain: 'chatfxp.com', titleHe: 'chatfxp.com — פורטל קהילות חברתי מונע AI בעברית | פורומים, שאלות ותשובות, במה יוצרת וצ׳אט חי', descriptionHe: 'chatfxp.com הוא פורטל חברתי ישראלי בעברית מונע AI, בהשראת תרבות הקהילות הקלאסית של fxp.co.il, stage.co.il, askp.co.il, stips.co.il ו-fresh.co.il — פורומים פעילים, שאלות ותשובות, במה יוצרת, קהילות מקומיות וצ׳אט חי בזמן אמת.', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'chatfxp.com — פורטל קהילות חברתי מונע AI בעברית' },
  { subsite: 'forum', defaultDomain: 'forum.chatfxp.com', titleHe: 'פורומים, דיונים וקהילות — forum.chatfxp.com', descriptionHe: 'תיכון ובגרויות, צבא ומלש"בים, ויכוחים, מוטוריקה, טכנולוגיה ודיבורים ב-chatfxp.com', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'דיונים חמים בפורומים של chatfxp.com' },
  { subsite: 'jobs', defaultDomain: 'jobs.chatfxp.com', titleHe: 'דרושים, עבודה לנוער, חיילים ו-Wanted — jobs.chatfxp.com', descriptionHe: 'לוח דרושים קהילתי לנוער 14-18, חיילים 18-21, הייטק ומודעות Wanted אישיות', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'לוח דרושים קהילתי' },
  { subsite: 'partners', defaultDomain: 'partners.chatfxp.com', titleHe: 'שותפים לטיולים בארץ ובחו"ל — partners.chatfxp.com', descriptionHe: 'מציאת שותפים לתאילנד, דרום אמריקה, אירופה, אילת וטיולים בארץ', imagePath: '/images/partners_thailand_beach.jpg', imageCaption: 'שותפים לטיולים בארץ ובחו״ל' },
  { subsite: 'nightlife', defaultDomain: 'nightlife.chatfxp.com', titleHe: 'חיי לילה וגלריות מועדונים — nightlife.chatfxp.com', descriptionHe: 'גלריות צלמים ממועדונים ומסיבות בישראל ובתאילנד', imagePath: '/images/nightlife_tlv_club.jpg', imageCaption: 'חיי לילה ומועדונים' },
  { subsite: 'proud', defaultDomain: 'proud.chatfxp.com', titleHe: 'גאווה · קהילת הלהט"ב ונוער גאה — proud.chatfxp.com', descriptionHe: 'מרחב בטוח, צבעוני ותומך לקהילת הלהט"ב בישראל', imagePath: '/images/proud_telaviv_pride.jpg', imageCaption: 'קהילת הגאווה בישראל' },
  { subsite: 'girls', defaultDomain: 'girls.chatfxp.com', titleHe: 'בנות בלבד · קהילה סגורה לנשים ונערות — girls.chatfxp.com', descriptionHe: 'מרחב פרטי ומאומת לנשים ונערות בלבד', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'בנות בלבד' },
  { subsite: 'marketplace', defaultDomain: 'marketplace.chatfxp.com', titleHe: 'לוח יד שנייה ודילים לפי GPS — marketplace.chatfxp.com', descriptionHe: 'נדל"ן, רכב, אלקטרוניקה ומוצרי יד שנייה בקרבתך', imagePath: '/images/market_apartment_tlv.jpg', imageCaption: 'לוח יד שנייה ודילים' },
  { subsite: 'dating', defaultDomain: 'dating.chatfxp.com', titleHe: 'היכרויות וחברים קרובים — dating.chatfxp.com', descriptionHe: 'התאמה לפי קרבת GPS, תחומי עניין וצ׳אט ישיר בזמן אמת', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'היכרויות וחברים' },
  { subsite: 'shlish', defaultDomain: 'shlish.chatfxp.com', titleHe: 'שליש · היכרויות למגזר הדתי והמסורתי — shlish.chatfxp.com', descriptionHe: 'היכרויות רציניות למגזר הדתי-לאומי, התורני והמסורתי', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'שליש היכרויות' },
  { subsite: 'babylee', defaultDomain: 'babylee.chatfxp.com', titleHe: 'בייבילי · הורות משותפת ושותפות למשפחה — babylee.chatfxp.com', descriptionHe: 'מציאת שותפים ושותפות להורות משותפת בישראל', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'בייבילי הורות משותפת' },
  { subsite: 'tips', defaultDomain: 'tips.chatfxp.com', titleHe: 'טיפים ופרחים — tips.chatfxp.com', descriptionHe: 'שאלות קצרות, עצות חכמות ודירוג תורמים עם פרחי קהילה', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'טיפים ופרחים' },
  { subsite: 'ask', defaultDomain: 'ask.chatfxp.com', titleHe: 'שאל את הקהילה · ייעוץ אנונימי וסקרים — ask.chatfxp.com', descriptionHe: 'דילמות אמיתיות, התייעצות אנונימית וסקרי הצבעה קהילתיים', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'שאל את הקהילה' },
  { subsite: 'news', defaultDomain: 'news.chatfxp.com', titleHe: 'חדשות RSS, פרשת השבוע וכלי אבטחה — news.chatfxp.com', descriptionHe: 'צהובונים, מוזיקה, כלכלה, טק, פרשת השבוע וסורק אבטחה', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'חדשות RSS ומבזקים' },
  { subsite: 'meme', defaultDomain: 'meme.chatfxp.com', titleHe: 'מימים והומור בעברית — meme.chatfxp.com', descriptionHe: 'הפיד הכי מצחיק ברשת עם הצבעות ויוצר מימים', imagePath: '/images/meme_cat_coder.jpg', imageCaption: 'מימים והומור ישראלי' },
  { subsite: 'stage', defaultDomain: 'stage.chatfxp.com', titleHe: 'במה · שירה, ספרות, מילים לשירים ובמה אישית — stage.chatfxp.com', descriptionHe: 'במה ליצירות מקוריות, משוב עמיתים, המלצות מהלב ועמוד יוצר אישי עם פסקול', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'הבמה האישית' },
  { subsite: 'schoolsux', defaultDomain: 'schoolsux.chatfxp.com', titleHe: 'סקולסאקס · סיכומים לבגרות, יומני קריאה ועבודות תלמידים — schoolsux.chatfxp.com', descriptionHe: 'מאגר סיכומים לבגרויות, יומני קריאה, כרטיסיות שינון ושיתוף עבודות עצמיות של תלמידים', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'סקולסאקס סיכומים לבגרות' },
  { subsite: 'hevre', defaultDomain: 'hevre.chatfxp.com', titleHe: 'חבר׳ה · חברים מהתיכון, מהאוניברסיטה וממחזורי הצבא — hevre.chatfxp.com', descriptionHe: 'מצאו ושמרו חברים מהתיכון, מהמכללה, מהאוניברסיטה ומיחידת השירות לפי מחזור וכיתה', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'חבר׳ה ומחזורי צבא' },
  { subsite: 'mekusharim', defaultDomain: 'mekusharim.chatfxp.com', titleHe: 'מקושרים · קהל מעריצים, יח״צ, דילים לאוכל ומוצרים — mekusharim.chatfxp.com', descriptionHe: 'פלטפורמת קידום למקדמים, מסעדות, מותגים ועמודי מעריצים בהשראת mekusharim.co.il', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'מקושרים' },
  { subsite: 'sector51', defaultDomain: 'sector51.chatfxp.com', titleHe: 'סקטור 51 · חומרה, KSP & Ivory, מחשבי AI לוקאליים ושוק מחירי GPU — sector51.chatfxp.com', descriptionHe: 'המלצות מפרטים למחשבי AI לוקאליים, אוזניות, סאונד, כרטיסי מסך והשוואת מוצרים חדשים ב-KSP ו-Ivory', imagePath: '/images/portal_hero_tech.jpg', imageCaption: 'סקטור 51 חומרה ו-AI' },
];

const EXCLUDED_PRIVATE_SUBSITES = new Set(['dating', 'shlish', 'babylee', 'girls', 'schoolsux']);

const PUBLIC_CATEGORY_CATALOG = DOMAIN_CATALOG.filter(
  (d) => d.subsite !== 'portal' && !EXCLUDED_PRIVATE_SUBSITES.has(d.subsite),
);

const CLEAN_PUBLIC_PATHS = [
  { path: '/', titleHe: 'chatfxp.com — פורטל קהילות חברתי מונע AI בעברית', descriptionHe: 'פורטל חברתי ישראלי בעברית מונע AI בהשראת fxp, stage, askp, stips ו-fresh', imagePath: '/images/portal_hero_tech.jpg', priority: '1.0' },
  { path: '/topics', titleHe: 'אינדקס דיונים, מדריכים וקטגוריות ציבוריות | chatfxp', descriptionHe: 'תצוגה מקדימה פתוחה לכל הקטגוריות והדיונים הפומביים בקהילת chatfxp.com בעברית', imagePath: '/images/portal_hero_tech.jpg', priority: '0.95' },
  { path: '/forum', titleHe: 'פורומים ודיונים | chatfxp', descriptionHe: 'דיונים פתוחים, טכנולוגיה, רכב, צרכנות והומור ישראלי', imagePath: '/images/portal_hero_tech.jpg', priority: '0.95' },
  { path: '/news', titleHe: 'חדשות וכלכלה | chatfxp', descriptionHe: 'מבזקי חדשות ישראליים, כלכלה, שווקים וטכנולוגיה', imagePath: '/images/portal_hero_tech.jpg', priority: '0.9' },
  { path: '/nightlife', titleHe: 'חיי לילה והופעות | chatfxp', descriptionHe: 'ברים, מועדונים, רופטופים וליינים חמים בישראל ובחו״ל', imagePath: '/images/nightlife_tlv_club.jpg', priority: '0.9' },
  { path: '/travel', titleHe: 'טיולים ושותפים | chatfxp', descriptionHe: 'מציאת שותפים לטיול הגדול בתאילנד, אירופה ודרום אמריקה', imagePath: '/images/partners_thailand_beach.jpg', priority: '0.9' },
  { path: '/shabbat', titleHe: 'פרשת השבוע וזמני שבת | chatfxp', descriptionHe: 'זמני הדלקת נרות, יציאת שבת ופרשת השבוע בישראל', imagePath: '/images/portal_hero_tech.jpg', priority: '0.85' },
] as const;

const PUBLIC_THREAD_SLUGS: readonly CuratedThreadMeta[] = [
  {
    slug: 'pc-build-2026-5500',
    subsite: 'sector51',
    categoryHe: 'חומרה וטכנולוגיה',
    titleHe: 'מפרט מחשב גיימינג ו-AI ב-5,500 ש״ח בישראל 2026',
    summaryHe: 'השוואת חלקים ומחירים ב-KSP ו-Ivory למפרט מאוזן ב-1440p והרצת מודלים מקומיים.',
    bodyHe: 'ריכזנו בקהילת סקטור 51 המלצה עדכנית למפרט מחשב ב-5,500 ש״ח הכולל מעבד AMD Ryzen 5 / Core i5 מהדור החדש, 32GB זיכרון DDR5, כרטיס מסך עם 12GB–16GB VRAM ל-1440p ו-AI מקומי, וכונן NVMe 1TB מהיר. בתוך הדיון חברי הקהילה משווים בין מחירים בארץ למשלוח מחו״ל ומשתפים תוצאות ביצועים אמיתיות.',
    authorHe: 'עידו ברק',
    cityHe: 'רמת גן',
    tags: ['חומרה', 'גיימינג', 'AI מקומי', 'KSP'],
    publishedAt: '2026-12-25T10:00:00.000Z',
    imagePath: '/images/portal_hero_tech.jpg',
  },
  {
    slug: 'fiber-israel-private-router',
    subsite: 'forum',
    categoryHe: 'פורומים וטכנולוגיה',
    titleHe: 'סיבים אופטיים בישראל — המלצות לראוטר פרטי והגדרות',
    summaryHe: 'איך לשפר פינג לאירופה, לוותר על השכרת ראוטר מהספקית ולהגדיר מתאם SFP/ONT בבית.',
    bodyHe: 'חברי הקהילה ב-chatfxp.com משווים בין ספקיות הסיבים בישראל (בזק, פרטנר, סלקום וגילת), מסבירים אילו מתאמי סיב מאושרים לעבודה עם ראוטר פרטי בתקן Wi-Fi 6E / Wi-Fi 7, ואיך להוריד פינג במשחקים ושיחות וידאו מול שרתים באירופה.',
    authorHe: 'איתי לוי',
    cityHe: 'תל אביב-יפו',
    tags: ['סיבים אופטיים', 'אינטרנט', 'רשתות', 'גיימינג'],
    publishedAt: '2026-12-25T09:30:00.000Z',
    imagePath: '/images/portal_hero_tech.jpg',
  },
  {
    slug: 'salary-vs-hybrid-poll',
    subsite: 'jobs',
    categoryHe: 'קריירה ודרושים',
    titleHe: 'סקר הייטק: העלאת שכר או עבודה היברידית מהבית?',
    summaryHe: 'דיון וסקר קהילתי על איזון בית-עבודה, ימי משרד ושחיקה מול תוספת שכר ברוטו.',
    bodyHe: 'בסקר פתוח בפורטל הקהילות הישראלי דנים עובדי הייטק, סטודנטים וחיילים משוחררים מה עדיף היום: עוד 12% בשכר ברוטו עם ארבעה ימים במשרד, או עבודה היברידית גמישה עם 3 ימים מהבית וחצי שעה פחות בפקקי איילון.',
    authorHe: 'נועה שמיר',
    cityHe: 'הרצליה',
    tags: ['הייטק', 'קריירה', 'עבודה היברידית', 'סקר'],
    publishedAt: '2026-12-25T09:00:00.000Z',
    imagePath: '/images/portal_hero_tech.jpg',
  },
  {
    slug: 'thailand-first-trip-guide',
    subsite: 'partners',
    categoryHe: 'טיולים ושותפים',
    titleHe: 'מדריך טיול ראשון לתאילנד — מסלול, תקציב וטיפים',
    summaryHe: 'מסלול 18 יום מבנגקוק לצ׳אנג מאי ולאיים הדרומיים עם חלוקת תקציב וחיפוש שותפים.',
    bodyHe: 'מדריך מרוכז למטיילים ישראלים וחיילים משוחררים שטסים לתאילנד בפעם הראשונה: איך לשלב בנגקוק, צ׳אנג מאי, קופנגן ופוקט בלי להישחק מנסיעות, כמה עולה יום ממוצע כולל לינה ומעבורות, ואיך להכיר שותפים אמינים לדרך.',
    authorHe: 'דניאל כהן',
    cityHe: 'חיפה',
    tags: ['תאילנד', 'טיול גדול', 'שותפים לטיול', 'חופשה'],
    publishedAt: '2026-12-25T08:30:00.000Z',
    imagePath: '/images/partners_thailand_beach.jpg',
  },
  {
    slug: 'tlv-weekend-nightlife-picks',
    subsite: 'nightlife',
    categoryHe: 'חיי לילה והופעות',
    titleHe: 'המלצות חיי לילה לסופ״ש בתל אביב — ברים, גגות ומועדונים',
    summaryHe: 'בחירת הקהילה לערבי חמשוש, ברים שקטים בפלורנטין, גגות וליינים אלקטרוניים.',
    bodyHe: 'מה קורה בסופ״ש הקרוב בתל אביב, חיפה וירושלים? חברי מתחם חיי הלילה מרכזים המלצות על ברים עם סאונד מעולה שאפשר גם לדבר בהם, מסיבות גג בשקיעה, ואירועי מוזיקה חיה ו-DJ לחמשוש.',
    authorHe: 'מאיה רוזן',
    cityHe: 'תל אביב-יפו',
    tags: ['חיי לילה', 'תל אביב', 'חמשוש', 'ברים'],
    publishedAt: '2026-12-25T08:00:00.000Z',
    imagePath: '/images/nightlife_tlv_club.jpg',
  },
  {
    slug: 'safe-online-shopping-tips',
    subsite: 'marketplace',
    categoryHe: 'צרכנות ויד שנייה',
    titleHe: 'צ׳ק-ליסט לקנייה בטוחה אונליין וביד שנייה בישראל',
    summaryHe: '5 בדיקות פשוטות לפני שמעבירים תשלום או מזינים אשראי בקנייה ברשת וביד שנייה.',
    bodyHe: 'לפני שקונים סמארטפון, כרטיס מסך או רהיט ביד שנייה: איך בודקים מספר סידורי ואחריות, למה להימנע מקישורי תשלום חיצוניים חשודים, ואיך לזהות אתרי פישינג בעברית בעזרת כלי האבטחה של הקהילה.',
    authorHe: 'עומר אברהמי',
    cityHe: 'ראשון לציון',
    tags: ['צרכנות', 'יד שנייה', 'אבטחת מידע', 'טיפים'],
    publishedAt: '2026-12-25T07:30:00.000Z',
    imagePath: '/images/market_apartment_tlv.jpg',
  },
  {
    slug: 'ev-charging-year-israel',
    subsite: 'forum',
    categoryHe: 'רכב ומוטוריקה',
    titleHe: 'שנה עם רכב חשמלי בישראל — עלויות טעינה ותחזוקה אמיתיות',
    summaryHe: 'סיכום מספרים אמיתי אחרי 18,000 ק״מ: טעינה ביתית, ביטוח, צמיגים וטעינה מהירה בדרך לאילת.',
    bodyHe: 'אחרי שנה מלאה עם רכב חשמלי בארץ, חברי פורום מוטוריקה מפרטים עלויות חשמל אמיתיות בעמדה ביתית מול תחנות ציבוריות, עלות ביטוח מקיף, ירידת טווח בקיץ הישראלי עם מזגן, וזמינות מטענים מהירים בערבה.',
    authorHe: 'יובל דהן',
    cityHe: 'מודיעין',
    tags: ['רכב חשמלי', 'מוטוריקה', 'צרכנות', 'ישראל'],
    publishedAt: '2026-12-25T07:00:00.000Z',
    imagePath: '/images/portal_hero_tech.jpg',
  },
  {
    slug: 'south-america-route-tips',
    subsite: 'partners',
    categoryHe: 'טיולים ושותפים',
    titleHe: 'מסלול דרום אמריקה אחרי צבא — תכנון עונות וטיפים',
    summaryHe: 'חלוקת חודשים נכונה בין ארגנטינה, צ׳ילה, פרו ובוליביה + תקציב חודשי וציוד.',
    bodyHe: 'מדריך קהילתי לתכנון הטיול הגדול בדרום אמריקה: מתי עדיף להתחיל בדרום (הגל היורד או העולה), איך להיערך לגבהים בקוסקו ולה פאס, כמה לשריין בחודש כולל טרקים וטיסות פנים, ואיך למצוא שותפים לטרקים.',
    authorHe: 'רועי מזרחי',
    cityHe: 'ירושלים',
    tags: ['דרום אמריקה', 'טיול אחרי צבא', 'שותפים', 'טרקים'],
    publishedAt: '2026-12-25T06:30:00.000Z',
    imagePath: '/images/partners_thailand_beach.jpg',
  },
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

function toIsoDate(value?: string): string {
  if (value) {
    const ms = Date.parse(value);
    if (!Number.isNaN(ms)) return new Date(ms).toISOString().split('T')[0];
  }
  return new Date().toISOString().split('T')[0];
}

function formatHeDate(value?: string): string {
  const ms = value ? Date.parse(value) : NaN;
  const d = Number.isNaN(ms) ? new Date() : new Date(ms);
  return d.toLocaleDateString('he-IL', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Jerusalem' });
}

function isSafeSlug(slug: string): boolean {
  return /^[a-zA-Z0-9_-]{2,96}$/.test(slug);
}

function resolveDomainMeta(hostname: string): DomainMeta {
  const host = hostname.toLowerCase().replace(/^www\./, '');
  if (host === 'chatfxp.com' || host.endsWith('.workers.dev') || host === 'localhost') {
    return DOMAIN_CATALOG[0];
  }
  const exact = DOMAIN_CATALOG.find((d) => d.defaultDomain === host);
  if (exact) return exact;
  const firstLabel = host.split('.')[0];
  const prefix = DOMAIN_CATALOG.find((d) => d.subsite === firstLabel);
  return prefix || DOMAIN_CATALOG[0];
}

function findPublicCategory(subsite: string): DomainMeta | null {
  const key = subsite.trim().toLowerCase();
  if (!key || key === 'portal' || EXCLUDED_PRIVATE_SUBSITES.has(key)) return null;
  return PUBLIC_CATEGORY_CATALOG.find((d) => d.subsite === key) || null;
}

async function loadPublicKvPosts(env: Env): Promise<KvPublicPost[]> {
  try {
    const raw = await env.FEED_CACHE.get('content:ai_workers_feed');
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    const arr = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { posts?: unknown[] }).posts)
        ? (parsed as { posts: unknown[] }).posts
        : [];
    const out: KvPublicPost[] = [];
    const seen = new Set<string>();
    for (const item of arr) {
      if (!item || typeof item !== 'object') continue;
      const p = item as Record<string, unknown>;
      const id = String(p.id || '').trim();
      const subsite = String(p.subsite || 'forum').trim().toLowerCase();
      const title = String(p.title || '').trim();
      if (!id || !isSafeSlug(id) || !title || seen.has(id)) continue;
      if (p.isPublic === false || EXCLUDED_PRIVATE_SUBSITES.has(subsite)) continue;
      seen.add(id);
      out.push({
        id,
        subsite: findPublicCategory(subsite) ? subsite : 'forum',
        category: String(p.category || 'קהילה').trim(),
        title,
        body: String(p.body || '').trim(),
        authorName: String(p.authorName || 'חבר קהילה').trim(),
        city: String(p.city || 'ישראל').trim(),
        tags: Array.isArray(p.tags) ? p.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 6) : [],
        likesCount: typeof p.likesCount === 'number' && Number.isFinite(p.likesCount) ? p.likesCount : 0,
        commentsCount: typeof p.commentsCount === 'number' && Number.isFinite(p.commentsCount) ? p.commentsCount : 0,
        isPublic: true,
        createdAt: typeof p.createdAt === 'string' && !Number.isNaN(Date.parse(p.createdAt))
          ? p.createdAt
          : new Date().toISOString(),
      });
    }
    return out.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch {
    return [];
  }
}

async function loadPublicKvRss(env: Env): Promise<{ updatedAt: string; items: KvRssItem[] }> {
  try {
    const coalescedRaw = await env.FEED_CACHE.get('snapshot:rss:v1');
    if (coalescedRaw) {
      const parsed = JSON.parse(coalescedRaw) as { updatedAt?: string; il?: KvRssItem[] };
      if (Array.isArray(parsed.il) && parsed.il.length > 0) {
        return {
          updatedAt: parsed.updatedAt || new Date().toISOString(),
          items: parsed.il.slice(0, 20),
        };
      }
    }
    const raw = await env.FEED_CACHE.get('feeds:il');
    if (raw) {
      const parsed = JSON.parse(raw) as { updatedAt?: string; items?: KvRssItem[] };
      if (Array.isArray(parsed.items) && parsed.items.length > 0) {
        return {
          updatedAt: parsed.updatedAt || new Date().toISOString(),
          items: parsed.items.slice(0, 20),
        };
      }
    }
  } catch {
    // ignore KV read/parse error
  }
  return { updatedAt: new Date().toISOString(), items: [] };
}

async function loadPublicDailySnapshot(env: Env): Promise<KvDailySnapshot | null> {
  try {
    const raw = await env.FEED_CACHE.get('snapshot:daily:v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as KvDailySnapshot;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

interface HtmlShellOptions {
  title: string;
  description: string;
  canonical: string;
  ogType: 'website' | 'article';
  imageUrl: string;
  robots?: string;
  jsonLd: unknown;
  rootDomain: string;
  bodyHtml: string;
}

function renderPublicHtmlShell(opts: HtmlShellOptions): string {
  const robots = opts.robots || 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  const navLinks = PUBLIC_CATEGORY_CATALOG.slice(0, 8)
    .map(
      (cat) =>
        `<a class="pill" href="/category/${escapeHtml(cat.subsite)}">${escapeHtml(cat.titleHe.split('—')[0].split('·')[0].trim())}</a>`,
    )
    .join('');

  return `<!doctype html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(opts.title)}</title>
  <meta name="description" content="${escapeHtml(opts.description)}" />
  <meta name="robots" content="${escapeHtml(robots)}" />
  <meta name="googlebot" content="${escapeHtml(robots)}" />
  <meta name="theme-color" content="#0f5e43" />
  <link rel="canonical" href="${escapeHtml(opts.canonical)}" />
  <link rel="icon" href="/favicon.ico" sizes="any" />
  <link rel="sitemap" type="application/xml" title="Sitemap" href="/sitemap.xml" />
  <link rel="alternate" type="application/rss+xml" title="chatfxp.com RSS" href="/rss.xml" />
  <link rel="alternate" type="text/plain" title="LLMs Info" href="/llms.txt" />
  <meta property="og:type" content="${opts.ogType}" />
  <meta property="og:locale" content="he_IL" />
  <meta property="og:site_name" content="chatfxp.com" />
  <meta property="og:url" content="${escapeHtml(opts.canonical)}" />
  <meta property="og:title" content="${escapeHtml(opts.title)}" />
  <meta property="og:description" content="${escapeHtml(opts.description)}" />
  <meta property="og:image" content="${escapeHtml(opts.imageUrl)}" />
  <meta property="og:image:alt" content="${escapeHtml(opts.title)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(opts.title)}" />
  <meta name="twitter:description" content="${escapeHtml(opts.description)}" />
  <meta name="twitter:image" content="${escapeHtml(opts.imageUrl)}" />
  <script type="application/ld+json">${safeJsonLd(opts.jsonLd)}</script>
  <style>
    :root{color-scheme:dark light;--bg:#071511;--card:#0e231c;--border:rgba(167,243,208,.18);--ink:#f1f5f9;--muted:#a7c4b8;--accent:#10b981;--accent-dark:#0f5e43}
    *{box-sizing:border-box}
    body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Heebo,Arial,sans-serif;background:radial-gradient(circle at 15% 0%,#0f3528 0%,#071511 55%);color:var(--ink);line-height:1.7;min-height:100vh}
    a{color:#6ee7b7;text-decoration:none}
    a:hover{text-decoration:underline}
    header{position:sticky;top:0;z-index:20;background:rgba(7,21,17,.92);backdrop-filter:blur(12px);border-bottom:1px solid var(--border)}
    .wrap{max-width:960px;margin:0 auto;padding:0 18px}
    .topbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;flex-wrap:wrap}
    .brand{font-weight:800;font-size:1.1rem;color:#fff;letter-spacing:-.01em}
    .brand span{color:#34d399}
    .cta{display:inline-flex;align-items:center;gap:8px;background:var(--accent);color:#042419;font-weight:800;padding:9px 16px;border-radius:999px;font-size:.92rem;text-decoration:none}
    .cta:hover{background:#34d399;text-decoration:none}
    .cta-secondary{display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,.08);color:#e2e8f0;font-weight:700;padding:8px 14px;border-radius:999px;font-size:.88rem;border:1px solid var(--border)}
    nav.cats{display:flex;gap:8px;overflow-x:auto;padding:0 0 12px}
    .pill{white-space:nowrap;font-size:.84rem;padding:5px 12px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid var(--border);color:#d1fae5}
    .pill:hover{background:rgba(16,185,129,.18);text-decoration:none}
    main{padding:26px 0 48px}
    .crumb{font-size:.86rem;color:var(--muted);margin-bottom:14px}
    .card{background:var(--card);border:1px solid var(--border);border-radius:18px;padding:22px;margin-bottom:18px;box-shadow:0 14px 34px rgba(0,0,0,.28)}
    h1{margin:0 0 10px;font-size:clamp(1.45rem,2.8vw,2rem);line-height:1.3;color:#fff}
    h2{margin:0 0 12px;font-size:1.2rem;color:#d1fae5}
    h3{margin:0 0 6px;font-size:1.03rem;color:#fff}
    .meta{display:flex;flex-wrap:wrap;gap:10px;font-size:.86rem;color:var(--muted);margin-bottom:14px}
    .badge{display:inline-block;padding:3px 10px;border-radius:999px;background:rgba(16,185,129,.16);border:1px solid rgba(52,211,153,.35);color:#6ee7b7;font-size:.8rem;font-weight:700}
    .tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}
    .tag{font-size:.78rem;padding:3px 9px;border-radius:8px;background:rgba(255,255,255,.06);color:#cbd5e1}
    .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:14px}
    .item{display:block;background:rgba(255,255,255,.03);border:1px solid var(--border);border-radius:14px;padding:15px}
    .item:hover{border-color:#34d399;text-decoration:none}
    .item p{margin:6px 0 0;font-size:.88rem;color:var(--muted)}
    .cta-box{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;background:linear-gradient(135deg,rgba(15,94,67,.48),rgba(6,44,32,.85));border:1px solid rgba(52,211,153,.35);border-radius:18px;padding:20px;margin-top:20px}
    .quote{border-right:3px solid #34d399;padding-right:14px;margin:0;color:#ecfdf5}
    footer{border-top:1px solid var(--border);padding:22px 0 36px;font-size:.84rem;color:var(--muted)}
    .foot-links{display:flex;flex-wrap:wrap;gap:14px;margin-top:8px}
  </style>
</head>
<body>
  <header>
    <div class="wrap">
      <div class="topbar">
        <a class="brand" href="https://${escapeHtml(opts.rootDomain)}/">chat<span>fxp</span>.com · פורטל הקהילות הישראלי</a>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <a class="cta-secondary" href="/topics">כל הנושאים הציבוריים</a>
          <a class="cta" href="https://${escapeHtml(opts.rootDomain)}/?auth=signin">כניסה לפורטל המלא</a>
        </div>
      </div>
      <nav class="cats" aria-label="קטגוריות ציבוריות">
        <a class="pill" href="/topics">אינדקס ראשי</a>
        ${navLinks}
      </nav>
    </div>
  </header>
  <main class="wrap">
    ${opts.bodyHtml}
  </main>
  <footer>
    <div class="wrap">
      <div>chatfxp.com — פורטל קהילות חברתי ישראלי בעברית מונע AI · תצוגה מקדימה ציבורית פתוחה ללא צורך בהרשמה.</div>
      <div class="foot-links">
        <a href="https://${escapeHtml(opts.rootDomain)}/">דף הבית</a>
        <a href="/topics">נושאים וקטגוריות</a>
        <a href="/rss.xml">RSS חי</a>
        <a href="/sitemap.xml">Sitemap</a>
        <a href="/llms.txt">LLMs.txt</a>
        <a href="https://${escapeHtml(opts.rootDomain)}/?auth=signin">התחברות / הרשמה</a>
      </div>
    </div>
  </footer>
</body>
</html>`;
}

function renderNotFoundHtml(rootDomain: string, requestedPath: string, reasonHe: string): Response {
  const canonical = `https://${rootDomain}${requestedPath}`;
  const html = renderPublicHtmlShell({
    title: 'העמוד לא נמצא (404) | chatfxp.com',
    description: reasonHe,
    canonical,
    ogType: 'website',
    imageUrl: `https://${rootDomain}/images/portal_hero_tech.jpg`,
    robots: 'noindex, nofollow',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: '404 — העמוד לא נמצא',
      url: canonical,
      inLanguage: 'he-IL',
    },
    rootDomain,
    bodyHtml: `
      <article class="card">
        <span class="badge">שגיאה 404</span>
        <h1>התוכן שחיפשת לא נמצא או אינו ציבורי</h1>
        <p>${escapeHtml(reasonHe)}</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
          <a class="cta" href="/topics">מעבר לאינדקס הנושאים הציבוריים</a>
          <a class="cta-secondary" href="https://${escapeHtml(rootDomain)}/">חזרה לדף הבית של chatfxp.com</a>
        </div>
      </article>
    `,
  });
  return new Response(html, {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

function renderFaqSectionHtml(faq: SeoFaqItem[]): string {
  if (!Array.isArray(faq) || faq.length === 0) return '';
  return `<section class="card" aria-label="שאלות נפוצות">
    <h2>שאלות נפוצות</h2>
    <div style="display:grid;gap:12px">
      ${faq
        .map(
          (item) => `<div style="background:rgba(255,255,255,.03);border:1px solid var(--border);border-radius:12px;padding:13px">
            <h3 style="margin:0 0 6px;color:#d1fae5">${escapeHtml(item.question)}</h3>
            <p style="margin:0;font-size:.92rem;color:#cbd5e1">${escapeHtml(item.answer)}</p>
          </div>`,
        )
        .join('')}
    </div>
  </section>`;
}

function buildFaqJsonLd(faq: SeoFaqItem[]): Record<string, unknown> | null {
  if (!Array.isArray(faq) || faq.length === 0) return null;
  return {
    '@type': 'FAQPage',
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

async function renderTopicPreview(env: Env, rootDomain: string, rawSlug: string): Promise<Response> {
  const slug = rawSlug.trim();
  if (!slug || !isSafeSlug(slug)) {
    return renderNotFoundHtml(rootDomain, `/topic/${encodeURIComponent(slug)}`, 'כתובת הדיון אינה תקינה או שאינה קיימת.');
  }

  const curated = PUBLIC_THREAD_SLUGS.find((t) => t.slug === slug);
  const [kvPosts, overridesMap] = await Promise.all([loadPublicKvPosts(env), loadSeoOverridesCached(env)]);
  const kvPost = curated ? null : kvPosts.find((p) => p.id === slug) || null;

  if (!curated && !kvPost) {
    return renderNotFoundHtml(
      rootDomain,
      `/topic/${encodeURIComponent(slug)}`,
      'הדיון או המדריך שביקשת לא נמצא במאגר הציבורי של chatfxp.com.',
    );
  }

  const subsite = curated ? curated.subsite : kvPost!.subsite;
  const catMeta = findPublicCategory(subsite) || PUBLIC_CATEGORY_CATALOG[0];
  const categoryLabel = curated ? curated.categoryHe : kvPost!.category;
  const title = curated ? curated.titleHe : kvPost!.title;
  const body = curated ? curated.bodyHe : kvPost!.body;
  const summary = curated ? curated.summaryHe : kvPost!.body.slice(0, 165);
  const authorName = curated ? curated.authorHe : kvPost!.authorName;
  const city = curated ? curated.cityHe : kvPost!.city;
  const tags = curated ? [...curated.tags] : kvPost!.tags;
  const publishedAt = curated ? curated.publishedAt : kvPost!.createdAt;
  const likesCount = curated ? 18 : kvPost!.likesCount;
  const commentsCount = curated ? 6 : kvPost!.commentsCount;
  const imageUrl = `https://${rootDomain}${curated ? curated.imagePath : catMeta.imagePath}`;
  const topicPath = `/topic/${encodeURIComponent(slug)}`;
  const canonical = `https://${rootDomain}${topicPath}`;
  const loginCtaUrl = `https://${rootDomain}/?auth=signin&subsite=${encodeURIComponent(subsite)}`;

  const kvOverride = getActiveOverrideForPath(overridesMap, topicPath);
  const pageTitle = kvOverride?.title || `${title} | ${categoryLabel} — chatfxp.com`;
  const pageDescription = kvOverride?.description || summary;
  const introOverrideHtml = kvOverride?.introHe
    ? `<p style="font-size:.98rem;color:#a7f3d0;background:rgba(16,185,129,.08);border:1px solid rgba(52,211,153,.22);border-radius:12px;padding:12px 14px;margin:12px 0 0">${escapeHtml(kvOverride.introHe)}</p>`
    : '';
  const faqHtml = kvOverride?.faq ? renderFaqSectionHtml(kvOverride.faq) : '';
  const faqJsonLd = kvOverride?.faq ? buildFaqJsonLd(kvOverride.faq) : null;

  const related = [
    ...kvPosts
      .filter((p) => p.id !== slug && p.subsite === subsite)
      .slice(0, 4)
      .map((p) => ({ slug: p.id, title: p.title, summary: p.body.slice(0, 110) })),
    ...PUBLIC_THREAD_SLUGS.filter((t) => t.slug !== slug && t.subsite === subsite)
      .slice(0, 3)
      .map((t) => ({ slug: t.slug, title: t.titleHe, summary: t.summaryHe })),
  ].slice(0, 4);

  const graph: unknown[] = [
    {
      '@type': 'WebSite',
      '@id': `https://${rootDomain}/#website`,
      url: `https://${rootDomain}/`,
      name: 'chatfxp.com — פורטל הקהילות הישראלי',
      inLanguage: 'he-IL',
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'chatfxp.com', item: `https://${rootDomain}/` },
        { '@type': 'ListItem', position: 2, name: 'נושאים ציבוריים', item: `https://${rootDomain}/topics` },
        { '@type': 'ListItem', position: 3, name: categoryLabel, item: `https://${rootDomain}/category/${subsite}` },
        { '@type': 'ListItem', position: 4, name: title, item: canonical },
      ],
    },
    {
      '@type': 'DiscussionForumPosting',
      '@id': `${canonical}#post`,
      url: canonical,
      headline: title,
      text: body,
      description: pageDescription,
      datePublished: publishedAt,
      dateModified: publishedAt,
      inLanguage: 'he-IL',
      image: imageUrl,
      author: {
        '@type': 'Person',
        name: authorName,
      },
      publisher: {
        '@type': 'Organization',
        name: 'chatfxp.com',
        url: `https://${rootDomain}/`,
      },
      isPartOf: { '@id': `https://${rootDomain}/#website` },
      interactionStatistic: [
        {
          '@type': 'InteractionCounter',
          interactionType: 'https://schema.org/LikeAction',
          userInteractionCount: likesCount,
        },
        {
          '@type': 'InteractionCounter',
          interactionType: 'https://schema.org/CommentAction',
          userInteractionCount: commentsCount,
        },
      ],
    },
  ];
  if (faqJsonLd) graph.push(faqJsonLd);
  const jsonLd = { '@context': 'https://schema.org', '@graph': graph };

  const relatedHtml =
    related.length > 0
      ? `<section class="card">
          <h2>דיונים קשורים בקטגוריית ${escapeHtml(categoryLabel)}</h2>
          <div class="grid">
            ${related
              .map(
                (r) => `<a class="item" href="/topic/${escapeHtml(r.slug)}">
                  <h3>${escapeHtml(r.title)}</h3>
                  <p>${escapeHtml(r.summary)}</p>
                </a>`,
              )
              .join('')}
          </div>
        </section>`
      : '';

  const html = renderPublicHtmlShell({
    title: pageTitle,
    description: pageDescription,
    canonical,
    ogType: 'article',
    imageUrl,
    jsonLd,
    rootDomain,
    bodyHtml: `
      <div class="crumb">
        <a href="https://${escapeHtml(rootDomain)}/">chatfxp.com</a> /
        <a href="/topics">נושאים ציבוריים</a> /
        <a href="/category/${escapeHtml(subsite)}">${escapeHtml(categoryLabel)}</a>
      </div>
      <article class="card">
        <div class="meta">
          <a class="badge" href="/category/${escapeHtml(subsite)}">${escapeHtml(categoryLabel)}</a>
          <span>מאת: <strong>${escapeHtml(authorName)}</strong></span>
          <span>מיקום: ${escapeHtml(city)}</span>
          <time datetime="${escapeHtml(publishedAt)}">${escapeHtml(formatHeDate(publishedAt))}</time>
        </div>
        <h1>${escapeHtml(title)}</h1>
        ${introOverrideHtml}
        <p style="font-size:1.05rem;color:#e2e8f0;margin-top:12px">${escapeHtml(body)}</p>
        ${
          tags.length > 0
            ? `<div class="tags">${tags.map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}</div>`
            : ''
        }
        <div class="cta-box">
          <div>
            <strong style="display:block;font-size:1.05rem;color:#fff">רוצים להגיב, להצביע ולהצטרף לצ׳אט החי?</strong>
            <span style="font-size:.9rem;color:#a7f3d0">התחברו בחינם ל-chatfxp.com וקבלו גישה מלאה לכל הפורומים, החדרים החיים וההודעות.</span>
          </div>
          <a class="cta" href="${escapeHtml(loginCtaUrl)}">כניסה לפורטל המלא ולהשתתפות בדיון</a>
        </div>
      </article>
      ${faqHtml}
      ${relatedHtml}
    `,
  });

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=900',
      'X-SEO-Override': kvOverride ? 'active' : 'none',
    },
  });
}

async function renderCategoryPreview(env: Env, rootDomain: string, rawCategory: string): Promise<Response> {
  const catMeta = findPublicCategory(rawCategory);
  if (!catMeta) {
    return renderNotFoundHtml(
      rootDomain,
      `/category/${encodeURIComponent(rawCategory)}`,
      'הקטגוריה שביקשת אינה קיימת או שהיא אזור פרטי לחברים רשומים בלבד.',
    );
  }

  const [kvPosts, rssData, overridesMap] = await Promise.all([
    loadPublicKvPosts(env),
    catMeta.subsite === 'news' ? loadPublicKvRss(env) : Promise.resolve({ updatedAt: '', items: [] as KvRssItem[] }),
    loadSeoOverridesCached(env),
  ]);

  const catKvPosts = kvPosts.filter((p) => p.subsite === catMeta.subsite);
  const catCurated = PUBLIC_THREAD_SLUGS.filter((t) => t.subsite === catMeta.subsite);
  const topicCards = [
    ...catCurated.map((t) => ({
      slug: t.slug,
      title: t.titleHe,
      summary: t.summaryHe,
      author: t.authorHe,
      date: t.publishedAt,
      badge: 'מדריך מומלץ',
    })),
    ...catKvPosts.map((p) => ({
      slug: p.id,
      title: p.title,
      summary: p.body.slice(0, 145),
      author: p.authorName,
      date: p.createdAt,
      badge: p.category,
    })),
  ];

  // If a smaller public category currently has 0 KV posts, show top general community threads so the landing page stays informative
  const fallbackGeneral =
    topicCards.length === 0
      ? kvPosts.slice(0, 6).map((p) => ({
          slug: p.id,
          title: p.title,
          summary: p.body.slice(0, 145),
          author: p.authorName,
          date: p.createdAt,
          badge: p.category,
        }))
      : [];

  const displayCards = topicCards.length > 0 ? topicCards : fallbackGeneral;
  const catPath = `/category/${catMeta.subsite}`;
  const canonical = `https://${rootDomain}${catPath}`;
  const imageUrl = `https://${rootDomain}${catMeta.imagePath}`;
  const shortTitle = catMeta.titleHe.split('—')[0].trim();

  const kvOverride = getActiveOverrideForPath(overridesMap, catPath);
  const pageTitle = kvOverride?.title || `${shortTitle} | קטגוריה ציבורית — chatfxp.com`;
  const pageDescription = kvOverride?.description || catMeta.descriptionHe;
  const introOverrideHtml = kvOverride?.introHe
    ? `<p style="color:#a7f3d0;background:rgba(16,185,129,.08);border:1px solid rgba(52,211,153,.22);border-radius:12px;padding:11px 14px;margin:12px 0 0;font-size:.95rem">${escapeHtml(kvOverride.introHe)}</p>`
    : '';
  const faqHtml = kvOverride?.faq ? renderFaqSectionHtml(kvOverride.faq) : '';
  const faqJsonLd = kvOverride?.faq ? buildFaqJsonLd(kvOverride.faq) : null;

  const graph: unknown[] = [
    {
      '@type': 'WebSite',
      '@id': `https://${rootDomain}/#website`,
      url: `https://${rootDomain}/`,
      name: 'chatfxp.com — פורטל הקהילות הישראלי',
      inLanguage: 'he-IL',
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'chatfxp.com', item: `https://${rootDomain}/` },
        { '@type': 'ListItem', position: 2, name: 'נושאים ציבוריים', item: `https://${rootDomain}/topics` },
        { '@type': 'ListItem', position: 3, name: shortTitle, item: canonical },
      ],
    },
    {
      '@type': 'CollectionPage',
      '@id': `${canonical}#collection`,
      url: canonical,
      name: pageTitle,
      description: pageDescription,
      inLanguage: 'he-IL',
      isPartOf: { '@id': `https://${rootDomain}/#website` },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: displayCards.length,
        itemListElement: displayCards.slice(0, 20).map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `https://${rootDomain}/topic/${item.slug}`,
          name: item.title,
        })),
      },
    },
  ];
  if (faqJsonLd) graph.push(faqJsonLd);
  const jsonLd = { '@context': 'https://schema.org', '@graph': graph };

  const newsSectionHtml =
    catMeta.subsite === 'news' && rssData.items.length > 0
      ? `<section class="card">
          <h2>מבזקים וחדשות חיות מישראל (מתעדכן אוטומטית)</h2>
          <div class="grid">
            ${rssData.items
              .slice(0, 10)
              .map(
                (n) => `<a class="item" href="${escapeHtml(n.link)}" target="_blank" rel="noopener noreferrer">
                  <span class="badge">${escapeHtml(n.source || 'חדשות')}</span>
                  <h3 style="margin-top:8px">${escapeHtml(n.title)}</h3>
                  <p>${escapeHtml((n.summary || '').slice(0, 120))}</p>
                </a>`,
              )
              .join('')}
          </div>
        </section>`
      : '';

  const html = renderPublicHtmlShell({
    title: pageTitle,
    description: pageDescription,
    canonical,
    ogType: 'website',
    imageUrl,
    jsonLd,
    rootDomain,
    bodyHtml: `
      <div class="crumb">
        <a href="https://${escapeHtml(rootDomain)}/">chatfxp.com</a> /
        <a href="/topics">נושאים ציבוריים</a> /
        <span>${escapeHtml(shortTitle)}</span>
      </div>
      <section class="card">
        <span class="badge">מתחם ציבורי פתוח · ${escapeHtml(catMeta.subsite)}</span>
        <h1 style="margin-top:10px">${escapeHtml(shortTitle)}</h1>
        <p style="color:#cbd5e1;margin:0">${escapeHtml(pageDescription)}</p>
        ${introOverrideHtml}
        <div class="cta-box">
          <div>
            <strong style="display:block;color:#fff">הצטרפו למתחם ${escapeHtml(shortTitle)} בפורטל האינטראקטיבי</strong>
            <span style="font-size:.88rem;color:#a7f3d0">פרסום פוסטים, תגובות בזמן אמת וצ׳אט קהילתי חי.</span>
          </div>
          <a class="cta" href="https://${escapeHtml(rootDomain)}/?auth=signin&amp;subsite=${escapeHtml(catMeta.subsite)}">כניסה למתחם המלא</a>
        </div>
      </section>
      <section class="card">
        <h2>${topicCards.length > 0 ? `דיונים ומדריכים אחרונים (${displayCards.length})` : 'דיונים נבחרים מהקהילה'}</h2>
        <div class="grid">
          ${displayCards
            .slice(0, 24)
            .map(
              (item) => `<a class="item" href="/topic/${escapeHtml(item.slug)}">
                <span class="badge">${escapeHtml(item.badge)}</span>
                <h3 style="margin-top:8px">${escapeHtml(item.title)}</h3>
                <p>${escapeHtml(item.summary)}</p>
                <div class="meta" style="margin:10px 0 0;font-size:.78rem">
                  <span>${escapeHtml(item.author)}</span>
                  <span>·</span>
                  <time datetime="${escapeHtml(item.date)}">${escapeHtml(formatHeDate(item.date))}</time>
                </div>
              </a>`,
            )
            .join('')}
        </div>
      </section>
      ${faqHtml}
      ${newsSectionHtml}
    `,
  });

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=900',
      'X-SEO-Override': kvOverride ? 'active' : 'none',
    },
  });
}

async function renderTopicsIndex(env: Env, rootDomain: string): Promise<Response> {
  const [kvPosts, daily, overridesMap] = await Promise.all([
    loadPublicKvPosts(env),
    loadPublicDailySnapshot(env),
    loadSeoOverridesCached(env),
  ]);
  const canonical = `https://${rootDomain}/topics`;
  const imageUrl = `https://${rootDomain}/images/portal_hero_tech.jpg`;
  const countsBySubsite = new Map<string, number>();
  for (const p of kvPosts) {
    countsBySubsite.set(p.subsite, (countsBySubsite.get(p.subsite) || 0) + 1);
  }

  const kvOverride = getActiveOverrideForPath(overridesMap, '/topics');
  const pageTitle = kvOverride?.title || 'אינדקס דיונים, מדריכים וקטגוריות ציבוריות | chatfxp.com';
  const pageDescription =
    kvOverride?.description ||
    'גלו דיונים פתוחים, מדריכי קהילה, חדשות, חומרה, חיי לילה וטיולים בעברית ב-chatfxp.com — פתוח לקריאה ללא הרשמה.';
  const introOverrideHtml = kvOverride?.introHe
    ? `<p style="color:#a7f3d0;background:rgba(16,185,129,.08);border:1px solid rgba(52,211,153,.22);border-radius:12px;padding:11px 14px;margin:12px 0 0;font-size:.95rem">${escapeHtml(kvOverride.introHe)}</p>`
    : '';
  const faqHtml = kvOverride?.faq ? renderFaqSectionHtml(kvOverride.faq) : '';
  const faqJsonLd = kvOverride?.faq ? buildFaqJsonLd(kvOverride.faq) : null;

  const graph: unknown[] = [
    {
      '@type': 'WebSite',
      '@id': `https://${rootDomain}/#website`,
      url: `https://${rootDomain}/`,
      name: 'chatfxp.com — פורטל קהילות חברתי מונע AI בעברית',
      inLanguage: 'he-IL',
    },
    {
      '@type': 'CollectionPage',
      '@id': `${canonical}#collection`,
      url: canonical,
      name: pageTitle,
      description: pageDescription,
      inLanguage: 'he-IL',
      isPartOf: { '@id': `https://${rootDomain}/#website` },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: PUBLIC_THREAD_SLUGS.length + Math.min(kvPosts.length, 20),
        itemListElement: [
          ...PUBLIC_THREAD_SLUGS.map((t, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            url: `https://${rootDomain}/topic/${t.slug}`,
            name: t.titleHe,
          })),
          ...kvPosts.slice(0, 20).map((p, i) => ({
            '@type': 'ListItem',
            position: PUBLIC_THREAD_SLUGS.length + i + 1,
            url: `https://${rootDomain}/topic/${p.id}`,
            name: p.title,
          })),
        ],
      },
    },
  ];
  if (faqJsonLd) graph.push(faqJsonLd);
  const jsonLd = { '@context': 'https://schema.org', '@graph': graph };

  const dailyQuoteHtml = daily?.bibleQuote?.verseNikudHe
    ? `<section class="card">
        <h2>פסוק והשראה יומית (${escapeHtml(daily.dateKey || toIsoDate())})</h2>
        <blockquote class="quote">
          <div style="font-size:1.1rem;font-weight:700">${escapeHtml(daily.bibleQuote.verseNikudHe)}</div>
          <div style="font-size:.86rem;color:#a7f3d0;margin-top:4px">${escapeHtml(daily.bibleQuote.citationHe || '')} — ${escapeHtml(daily.bibleQuote.commentaryHe || '')}</div>
        </blockquote>
      </section>`
    : '';

  const html = renderPublicHtmlShell({
    title: pageTitle,
    description: pageDescription,
    canonical,
    ogType: 'website',
    imageUrl,
    jsonLd,
    rootDomain,
    bodyHtml: `
      <section class="card">
        <span class="badge">תצוגה מקדימה ציבורית · מתעדכן מהענן</span>
        <h1 style="margin-top:10px">אינדקס הנושאים והקהילות של chatfxp.com</h1>
        <p style="color:#cbd5e1;margin:0">כל הדיונים והמדריכים הציבוריים הפתוחים לקריאה חופשית בעברית — לצד גישה מהירה לפורטל האינטראקטיבי המלא.</p>
        ${introOverrideHtml}
        <div class="cta-box">
          <div>
            <strong style="display:block;color:#fff">מוכנים להצטרף לשיחה החיה?</strong>
            <span style="font-size:.88rem;color:#a7f3d0">התחברו ל-chatfxp.com כדי להגיב, לפתוח אשכולות ולדבר בחדרי הצ׳אט.</span>
          </div>
          <a class="cta" href="https://${escapeHtml(rootDomain)}/?auth=signin">כניסה לפורטל המלא</a>
        </div>
      </section>
      ${dailyQuoteHtml}
      <section class="card">
        <h2>קטגוריות ציבוריות (${PUBLIC_CATEGORY_CATALOG.length})</h2>
        <div class="grid">
          ${PUBLIC_CATEGORY_CATALOG.map((cat) => {
            const cnt = countsBySubsite.get(cat.subsite) || 0;
            const label = cat.titleHe.split('—')[0].trim();
            return `<a class="item" href="/category/${escapeHtml(cat.subsite)}">
              <h3>${escapeHtml(label)}</h3>
              <p>${escapeHtml(cat.descriptionHe)}</p>
              <div class="meta" style="margin:8px 0 0;font-size:.78rem"><span>${cnt > 0 ? `${cnt} דיונים חיים` : 'מתחם פתוח'}</span></div>
            </a>`;
          }).join('')}
        </div>
      </section>
      <section class="card">
        <h2>מדריכים ודיונים מובחרים</h2>
        <div class="grid">
          ${PUBLIC_THREAD_SLUGS.map(
            (t) => `<a class="item" href="/topic/${escapeHtml(t.slug)}">
              <span class="badge">${escapeHtml(t.categoryHe)}</span>
              <h3 style="margin-top:8px">${escapeHtml(t.titleHe)}</h3>
              <p>${escapeHtml(t.summaryHe)}</p>
            </a>`,
          ).join('')}
        </div>
      </section>
      ${
        kvPosts.length > 0
          ? `<section class="card">
              <h2>דיונים חיים אחרונים מהקהילה (${Math.min(kvPosts.length, 20)})</h2>
              <div class="grid">
                ${kvPosts
                  .slice(0, 20)
                  .map(
                    (p) => `<a class="item" href="/topic/${escapeHtml(p.id)}">
                      <span class="badge">${escapeHtml(p.category)}</span>
                      <h3 style="margin-top:8px">${escapeHtml(p.title)}</h3>
                      <p>${escapeHtml(p.body.slice(0, 130))}</p>
                      <div class="meta" style="margin:8px 0 0;font-size:.78rem">
                        <span>${escapeHtml(p.authorName)}</span>
                        <span>·</span>
                        <time datetime="${escapeHtml(p.createdAt)}">${escapeHtml(formatHeDate(p.createdAt))}</time>
                      </div>
                    </a>`,
                  )
                  .join('')}
              </div>
            </section>`
          : ''
      }
      ${faqHtml}
    `,
  });

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=900',
      'X-SEO-Override': kvOverride ? 'active' : 'none',
    },
  });
}

function buildRobotsTxt(hostname: string): string {
  const host = hostname || 'chatfxp.com';
  const sharedRules = [
    'Allow: /',
    'Allow: /topics',
    'Allow: /topic/',
    'Allow: /category/',
    'Allow: /forum',
    'Allow: /news',
    'Allow: /nightlife',
    'Allow: /travel',
    'Allow: /shabbat',
    'Allow: /threads/',
    'Allow: /images/',
    'Disallow: /api/',
    'Disallow: /admin',
    'Disallow: /governance',
    'Disallow: /my-data',
    'Disallow: /settings',
    'Disallow: /inbox',
    'Disallow: /profile',
    'Disallow: /dating',
    'Disallow: /shlish',
    'Disallow: /babylee',
    'Disallow: /girls',
    'Disallow: /schoolsux',
    'Disallow: /category/dating',
    'Disallow: /category/shlish',
    'Disallow: /category/babylee',
    'Disallow: /category/girls',
    'Disallow: /category/schoolsux',
    'Disallow: /_portal-archive-index',
    'Disallow: /internal-crawler-trap',
    'Disallow: /*?q=',
    'Disallow: /*&q=',
    'Disallow: /*?subsite=dating',
    'Disallow: /*?subsite=shlish',
    'Disallow: /*?subsite=babylee',
    'Disallow: /*?subsite=girls',
    'Disallow: /*?subsite=schoolsux',
  ];
  return [
    '# chatfxp.com — Search Discovery, Public Snapshot & Privacy Crawl Policy',
    '# Identical private, dating, girls-only, teen, and honeypot disallow rules for EVERY crawler group.',
    '',
    'User-agent: *',
    ...sharedRules,
    '',
    'User-agent: Googlebot',
    ...sharedRules,
    '',
    'User-agent: Bingbot',
    ...sharedRules,
    '',
    `Sitemap: https://${host}/sitemap.xml`,
    `Sitemap: https://${host}/sitemap-forums.xml`,
    `Sitemap: https://${host}/sitemap-articles.xml`,
    `Sitemap: https://${host}/sitemap-media.xml`,
    `# LLMs Directory: https://${host}/llms.txt`,
    '',
  ].join('\n');
}

async function buildMainSitemap(env: Env, rootDomain: string): Promise<string> {
  const [kvPosts, rssData] = await Promise.all([loadPublicKvPosts(env), loadPublicKvRss(env)]);
  const todayIso = toIsoDate();
  const rssDate = toIsoDate(rssData.updatedAt);
  const baseImg = `https://${rootDomain}`;
  const latestBySubsite = new Map<string, string>();
  for (const p of kvPosts) {
    const d = toIsoDate(p.createdAt);
    const prev = latestBySubsite.get(p.subsite);
    if (!prev || d > prev) latestBySubsite.set(p.subsite, d);
  }

  const seenLocs = new Set<string>();
  const urls: string[] = [];
  const pushUrl = (loc: string, lastmod: string, changefreq: string, priority: string, img?: string, imgTitle?: string) => {
    if (seenLocs.has(loc)) return;
    seenLocs.add(loc);
    const imgXml = img
      ? `<image:image><image:loc>${escapeXml(img)}</image:loc>${imgTitle ? `<image:title>${escapeXml(imgTitle)}</image:title>` : ''}</image:image>`
      : '';
    urls.push(`  <url><loc>${escapeXml(loc)}</loc><lastmod>${lastmod}</lastmod><changefreq>${changefreq}</changefreq><priority>${priority}</priority>${imgXml}</url>`);
  };

  for (const p of CLEAN_PUBLIC_PATHS) {
    pushUrl(`${baseImg}${p.path}`, p.path === '/news' ? rssDate : todayIso, 'daily', p.priority, baseImg + p.imagePath, p.titleHe);
  }
  for (const cat of PUBLIC_CATEGORY_CATALOG) {
    const lm = cat.subsite === 'news' ? rssDate : latestBySubsite.get(cat.subsite) || todayIso;
    pushUrl(`${baseImg}/category/${cat.subsite}`, lm, 'hourly', '0.88', baseImg + cat.imagePath, cat.titleHe);
  }
  for (const d of PUBLIC_CATEGORY_CATALOG) {
    const lm = d.subsite === 'news' ? rssDate : latestBySubsite.get(d.subsite) || todayIso;
    pushUrl(`https://${d.defaultDomain}/`, lm, 'hourly', '0.85', baseImg + d.imagePath, d.titleHe);
  }
  for (const t of PUBLIC_THREAD_SLUGS) {
    const lm = toIsoDate(t.publishedAt);
    pushUrl(`${baseImg}/topic/${t.slug}`, lm, 'daily', '0.85', baseImg + t.imagePath, t.titleHe);
    pushUrl(`${baseImg}/threads/${t.slug}`, lm, 'daily', '0.80', baseImg + t.imagePath, t.titleHe);
  }
  for (const p of kvPosts) {
    const cat = findPublicCategory(p.subsite) || PUBLIC_CATEGORY_CATALOG[0];
    pushUrl(`${baseImg}/topic/${p.id}`, toIsoDate(p.createdAt), 'daily', '0.82', baseImg + cat.imagePath, p.title);
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...urls,
    '</urlset>',
  ].join('\n');
}

async function buildSubSitemap(env: Env, kind: 'forums' | 'articles' | 'media', rootDomain: string): Promise<string> {
  const todayIso = toIsoDate();
  const baseImg = `https://${rootDomain}`;
  if (kind === 'articles') {
    const kvPosts = await loadPublicKvPosts(env);
    const urls = [
      ...PUBLIC_THREAD_SLUGS.map((t) =>
        `  <url><loc>${escapeXml(`${baseImg}/topic/${t.slug}`)}</loc><lastmod>${toIsoDate(t.publishedAt)}</lastmod><changefreq>daily</changefreq><priority>0.85</priority><image:image><image:loc>${escapeXml(baseImg + t.imagePath)}</image:loc><image:title>${escapeXml(t.titleHe)}</image:title></image:image></url>`,
      ),
      ...PUBLIC_THREAD_SLUGS.map((t) =>
        `  <url><loc>${escapeXml(`${baseImg}/threads/${t.slug}`)}</loc><lastmod>${toIsoDate(t.publishedAt)}</lastmod><changefreq>daily</changefreq><priority>0.80</priority><image:image><image:loc>${escapeXml(baseImg + t.imagePath)}</image:loc><image:title>${escapeXml(t.titleHe)}</image:title></image:image></url>`,
      ),
      ...kvPosts.map((p) => {
        const cat = findPublicCategory(p.subsite) || PUBLIC_CATEGORY_CATALOG[0];
        return `  <url><loc>${escapeXml(`${baseImg}/topic/${p.id}`)}</loc><lastmod>${toIsoDate(p.createdAt)}</lastmod><changefreq>daily</changefreq><priority>0.82</priority><image:image><image:loc>${escapeXml(baseImg + cat.imagePath)}</image:loc><image:title>${escapeXml(p.title)}</image:title></image:image></url>`;
      }),
    ];
    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
      ...urls,
      '</urlset>',
    ].join('\n');
  }
  const map: Record<'forums' | 'media', string[]> = {
    forums: ['forum', 'ask', 'tips', 'jobs', 'hevre', 'proud'],
    media: ['nightlife', 'meme', 'marketplace', 'stage', 'sector51'],
  };
  const selected = PUBLIC_CATEGORY_CATALOG.filter((d) => map[kind].includes(d.subsite));
  const urls = selected.flatMap((d) => {
    const img = `${baseImg}${d.imagePath}`;
    return [
      `  <url><loc>${escapeXml(`https://${d.defaultDomain}/`)}</loc><lastmod>${todayIso}</lastmod><changefreq>hourly</changefreq><priority>0.85</priority><image:image><image:loc>${escapeXml(img)}</image:loc><image:title>${escapeXml(d.titleHe)}</image:title></image:image></url>`,
      `  <url><loc>${escapeXml(`${baseImg}/category/${d.subsite}`)}</loc><lastmod>${todayIso}</lastmod><changefreq>hourly</changefreq><priority>0.85</priority><image:image><image:loc>${escapeXml(img)}</image:loc><image:title>${escapeXml(d.titleHe)}</image:title></image:image></url>`,
    ];
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...urls,
    '</urlset>',
  ].join('\n');
}

async function buildLlmsTxt(env: Env, rootDomain: string): Promise<string> {
  const kvPosts = await loadPublicKvPosts(env);
  const countsBySubsite = new Map<string, number>();
  for (const p of kvPosts) {
    countsBySubsite.set(p.subsite, (countsBySubsite.get(p.subsite) || 0) + 1);
  }
  const lines = [
    '# chatfxp.com — פורטל קהילות חברתי מונע AI בעברית (Hebrew AI-Powered Israeli Community Portal)',
    '',
    '> chatfxp.com is a modern Hebrew (RTL) AI-powered social portal inspired by classic Israeli internet & community culture — echoing the spirit and nostalgia of **fxp.co.il** (forums & gaming), **stage.co.il** (creative writing, poetry & stage), **askp.co.il** & **stips.co.il** (peer Q&A and advice), and **fresh.co.il** (deep tech & community discussions), united with real-time live chat, Israeli news, nightlife, travel partners, and Shabbat times. Private messages, dating, girls-only rooms, and teen areas are excluded from indexing.',
    '',
    '## Public HTML Preview Pages (Server-Rendered, No Login Required)',
    `- [Public Topics & Categories Index](https://${rootDomain}/topics): Live directory of all public categories, guides, and discussions.`,
    ...PUBLIC_CATEGORY_CATALOG.map((d) => {
      const cnt = countsBySubsite.get(d.subsite) || 0;
      return `- [${d.titleHe.split('—')[0].trim()}](https://${rootDomain}/category/${d.subsite}): ${d.descriptionHe}${cnt > 0 ? ` (${cnt} live topics)` : ''}`;
    }),
    '',
    '## Clean Public Snapshot Pages',
    ...CLEAN_PUBLIC_PATHS.filter((p) => p.path !== '/topics').map((p) => `- [${p.titleHe}](https://${rootDomain}${p.path}): ${p.descriptionHe}`),
    '',
    '## Featured Public Guides & Live Topics',
    ...PUBLIC_THREAD_SLUGS.map((t) => `- [${t.titleHe}](https://${rootDomain}/topic/${t.slug}): ${t.summaryHe}`),
    ...kvPosts.slice(0, 12).map((p) => `- [${p.title}](https://${rootDomain}/topic/${p.id}) (${p.category} · ${toIsoDate(p.createdAt)})`),
    '',
    '## Machine-Readable Endpoints',
    `- [Full Directory](https://${rootDomain}/llms-full.txt)`,
    `- [AI Policy](https://${rootDomain}/ai.txt)`,
    `- [Dynamic XML Sitemap](https://${rootDomain}/sitemap.xml)`,
    `- [Public RSS Feed](https://${rootDomain}/rss.xml)`,
    `- [Public Feeds API](https://${rootDomain}/api/feeds?region=il)`,
    `- [Markets API](https://${rootDomain}/api/markets)`,
    '',
  ];
  return lines.join('\n');
}

async function buildLlmsFullTxt(env: Env, rootDomain: string): Promise<string> {
  const kvPosts = await loadPublicKvPosts(env);
  const lines = [
    '# chatfxp.com — Full AI & Crawler Index',
    '',
    `Canonical Portal: https://${rootDomain}/`,
    'Language: he-IL (RTL) / en-US',
    'Architecture: Cloudflare Workers + Service Bindings + D1 + KV + Workers AI (Free-Tier First)',
    '',
    '## Public Verticals & Category Preview URLs',
    ...PUBLIC_CATEGORY_CATALOG.flatMap((d) => [
      `### ${d.subsite} — https://${rootDomain}/category/${d.subsite} (https://${d.defaultDomain}/)`,
      `- Title: ${d.titleHe}`,
      `- Description: ${d.descriptionHe}`,
      '',
    ]),
    '## Featured Public Guides',
    ...PUBLIC_THREAD_SLUGS.map((t) => `- [${t.titleHe}](https://${rootDomain}/topic/${t.slug}) — ${t.summaryHe}`),
    '',
    `## Latest Live Public Discussions (${kvPosts.length})`,
    ...kvPosts.map((p) => `- [${p.title}](https://${rootDomain}/topic/${p.id}) [${p.subsite} · ${toIsoDate(p.createdAt)}] — ${p.body.slice(0, 140)}`),
    '',
    '## Sitemaps & Syndication',
    `- https://${rootDomain}/sitemap.xml`,
    `- https://${rootDomain}/sitemap-forums.xml`,
    `- https://${rootDomain}/sitemap-articles.xml`,
    `- https://${rootDomain}/sitemap-media.xml`,
    `- https://${rootDomain}/rss.xml`,
    '',
  ];
  return lines.join('\n');
}

function buildAiTxt(rootDomain: string): string {
  return [
    '# ai.txt — AI Crawler & Indexing Policy for chatfxp.com',
    `Site: https://${rootDomain}/`,
    'Allow-Indexing: yes',
    'Allow-Summarization: yes',
    'Allow-Attribution: yes',
    `Preferred-Citation: chatfxp.com (https://${rootDomain}/)`,
    `Directory: https://${rootDomain}/llms.txt`,
    `Full-Directory: https://${rootDomain}/llms-full.txt`,
    `Sitemap: https://${rootDomain}/sitemap.xml`,
    'Disallow-Path: /api/',
    'Disallow-Path: /admin',
    'Disallow-Path: /governance',
    'Disallow-Path: /my-data',
    'Disallow-Path: /settings',
    'Disallow-Path: /dating',
    'Disallow-Path: /shlish',
    'Disallow-Path: /babylee',
    'Disallow-Path: /girls',
    'Disallow-Path: /schoolsux',
    'Disallow-Path: /category/dating',
    'Disallow-Path: /category/shlish',
    'Disallow-Path: /category/babylee',
    'Disallow-Path: /category/girls',
    'Disallow-Path: /category/schoolsux',
    'Disallow-Path: /_portal-archive-index',
    'Disallow-Path: /internal-crawler-trap',
    '',
  ].join('\n');
}

async function buildRssXml(env: Env, rootDomain: string): Promise<string> {
  const [kvPosts, rssData] = await Promise.all([loadPublicKvPosts(env), loadPublicKvRss(env)]);

  interface RssEntry {
    title: string;
    link: string;
    guid: string;
    description: string;
    category: string;
    pubMs: number;
  }

  const combined: RssEntry[] = [];

  for (const p of kvPosts.slice(0, 15)) {
    const link = `https://${rootDomain}/topic/${p.id}`;
    const pubMs = Date.parse(p.createdAt);
    combined.push({
      title: p.title,
      link,
      guid: link,
      description: p.body || `${p.category} · מאת ${p.authorName}`,
      category: p.category || p.subsite,
      pubMs: Number.isNaN(pubMs) ? Date.now() : pubMs,
    });
  }

  for (const item of rssData.items.slice(0, 15)) {
    const link = item.link || `https://${rootDomain}/news`;
    const pubMs = item.publishedAt ? Date.parse(item.publishedAt) : NaN;
    combined.push({
      title: item.title || '',
      link,
      guid: link,
      description: item.summary || item.source || 'חדשות ועדכונים מישראל',
      category: item.category || 'חדשות',
      pubMs: Number.isNaN(pubMs) ? Date.now() : pubMs,
    });
  }

  if (combined.length === 0) {
    for (const t of PUBLIC_THREAD_SLUGS) {
      const link = `https://${rootDomain}/topic/${t.slug}`;
      combined.push({
        title: t.titleHe,
        link,
        guid: link,
        description: t.summaryHe,
        category: t.categoryHe,
        pubMs: Date.parse(t.publishedAt) || Date.now(),
      });
    }
  }

  combined.sort((a, b) => b.pubMs - a.pubMs);

  const xmlItems = combined.slice(0, 30).map((item) => [
    '    <item>',
    `      <title>${escapeXml(item.title)}</title>`,
    `      <link>${escapeXml(item.link)}</link>`,
    `      <guid isPermaLink="true">${escapeXml(item.guid)}</guid>`,
    `      <description>${escapeXml(item.description)}</description>`,
    `      <category>${escapeXml(item.category)}</category>`,
    `      <pubDate>${escapeXml(new Date(item.pubMs).toUTCString())}</pubDate>`,
    '    </item>',
  ].join('\n'));

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>chatfxp.com — פורטל הקהילות הישראלי</title>',
    `    <link>https://${escapeXml(rootDomain)}/</link>`,
    '    <description>דיונים ציבוריים, מדריכים, חדשות ועדכונים חיים מכל מתחמי chatfxp.com</description>',
    '    <language>he</language>',
    `    <atom:link href="https://${escapeXml(rootDomain)}/rss.xml" rel="self" type="application/rss+xml" />`,
    `    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
    ...xmlItems,
    '  </channel>',
    '</rss>',
  ].join('\n');
}

async function getCoreInspectionUrls(env: Env, rootDomain: string): Promise<string[]> {
  const base = `https://${rootDomain}`;
  const urls: string[] = [
    `${base}/`,
    `${base}/topics`,
    `${base}/category/forum`,
    `${base}/category/news`,
    `${base}/category/nightlife`,
    `${base}/category/sector51`,
    `${base}/category/partners`,
  ];

  // Include top public /topic/<slug> URLs (newest KV public post if available + curated slugs)
  const kvPosts = await loadPublicKvPosts(env);
  for (const post of kvPosts.slice(0, 2)) {
    if (post.id && isSafeSlug(post.id)) {
      urls.push(`${base}/topic/${encodeURIComponent(post.id)}`);
    }
  }
  for (const curated of PUBLIC_THREAD_SLUGS) {
    if (urls.length >= 10) break;
    urls.push(`${base}/topic/${encodeURIComponent(curated.slug)}`);
  }
  return Array.from(new Set(urls)).slice(0, 10);
}

function noStoreJson(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function handleGscAdminRoutes(
  request: Request,
  url: URL,
  env: Env,
  rootDomain: string,
): Promise<Response | null> {
  const path = url.pathname;
  if (!path.startsWith('/api/seo/gsc/')) return null;

  if (!isAuthorizedGscRequest(request, env)) {
    return noStoreJson({ ok: false, error: 'Unauthorized' }, 401);
  }

  // GET /api/seo/gsc/status (?verify=1 to live-verify via GSC Sites API)
  if (path === '/api/seo/gsc/status' && request.method === 'GET') {
    const sa = parseServiceAccount(env.GSC_SERVICE_ACCOUNT_JSON);
    const cached = await readCachedGscReport(env);
    let verification = null;
    if (sa && url.searchParams.get('verify') === '1') {
      try {
        const token = await getGscAccessToken(sa);
        verification = await verifyGscProperty(token, rootDomain, env.GSC_SITE_URL);
      } catch (err) {
        verification = {
          verified: false,
          siteUrl: null,
          permissionLevel: null,
          canSubmitSitemap: false,
          availableProperties: [],
          error: err instanceof Error ? err.message : 'Auth verification failed',
        };
      }
    }
    return noStoreJson({
      ok: true,
      configured: Boolean(sa),
      serviceAccountEmail: sa?.clientEmail || null,
      projectId: sa?.projectId || null,
      rootDomain,
      configuredSiteUrlOverride: env.GSC_SITE_URL || null,
      verification,
      cachedReport: cached.metadata
        ? {
            exists: Boolean(cached.report),
            dateKey: cached.metadata.dateKey || cached.report?.dateKey || null,
            generatedAt: cached.metadata.generatedAt || cached.report?.generatedAt || null,
          }
        : { exists: Boolean(cached.report), dateKey: cached.report?.dateKey || null, generatedAt: cached.report?.generatedAt || null },
    });
  }

  // GET /api/seo/gsc/report — compact KV JSON summary ready for Google AI Studio
  if (path === '/api/seo/gsc/report' && request.method === 'GET') {
    const cached = await readCachedGscReport(env);
    if (!cached.report) {
      return noStoreJson(
        {
          ok: false,
          error: 'No cached GSC daily report yet. Run POST /api/seo/gsc/sync after configuring GSC_SERVICE_ACCOUNT_JSON.',
        },
        404,
      );
    }
    return noStoreJson({ ok: true, report: cached.report });
  }

  // POST /api/seo/gsc/submit-sitemap — submit https://chatfxp.com/sitemap.xml & log warnings/errors
  if (path === '/api/seo/gsc/submit-sitemap' && request.method === 'POST') {
    const sa = parseServiceAccount(env.GSC_SERVICE_ACCOUNT_JSON);
    if (!sa) {
      return noStoreJson({ ok: false, error: 'GSC_SERVICE_ACCOUNT_JSON secret is not configured.' }, 503);
    }
    const body = (await request.json().catch(() => ({}))) as { sitemapUrl?: string };
    const sitemapUrl = (body.sitemapUrl || `https://${rootDomain}/sitemap.xml`).trim();
    if (!isUrlOnRootDomain(sitemapUrl, rootDomain)) {
      return noStoreJson({ ok: false, error: `sitemapUrl must belong to ${rootDomain}` }, 400);
    }
    try {
      const token = await getGscAccessToken(sa);
      const property = await verifyGscProperty(token, rootDomain, env.GSC_SITE_URL);
      if (!property.verified || !property.siteUrl) {
        return noStoreJson({ ok: false, property, error: property.error || 'GSC property not verified.' }, 403);
      }
      if (!property.canSubmitSitemap) {
        return noStoreJson(
          {
            ok: false,
            property,
            error: `Service account has "${property.permissionLevel}" access; Full or Owner permission is required to submit sitemaps.`,
          },
          403,
        );
      }
      const sitemap = await submitAndCheckSitemap(token, property.siteUrl, sitemapUrl, rootDomain);
      return noStoreJson({ ok: sitemap.submitted && sitemap.errors === 0, property, sitemap });
    } catch (err) {
      return noStoreJson({ ok: false, error: err instanceof Error ? err.message : 'Sitemap submission failed' }, 502);
    }
  }

  // POST /api/seo/gsc/inspect — run urlInspection on a single chatfxp.com URL
  if (path === '/api/seo/gsc/inspect' && request.method === 'POST') {
    const sa = parseServiceAccount(env.GSC_SERVICE_ACCOUNT_JSON);
    if (!sa) {
      return noStoreJson({ ok: false, error: 'GSC_SERVICE_ACCOUNT_JSON secret is not configured.' }, 503);
    }
    const body = (await request.json().catch(() => ({}))) as { url?: string };
    const targetUrl = (url.searchParams.get('url') || body.url || `https://${rootDomain}/`).trim();
    if (!isUrlOnRootDomain(targetUrl, rootDomain)) {
      return noStoreJson({ ok: false, error: `Inspection URL must belong to ${rootDomain}` }, 400);
    }
    try {
      const token = await getGscAccessToken(sa);
      const property = await verifyGscProperty(token, rootDomain, env.GSC_SITE_URL);
      if (!property.verified || !property.siteUrl) {
        return noStoreJson({ ok: false, property, error: property.error || 'GSC property not verified.' }, 403);
      }
      const inspection = await inspectSingleUrl(token, property.siteUrl, targetUrl);
      return noStoreJson({ ok: !inspection.error, property: { siteUrl: property.siteUrl, permissionLevel: property.permissionLevel }, inspection });
    } catch (err) {
      return noStoreJson({ ok: false, error: err instanceof Error ? err.message : 'URL inspection failed' }, 502);
    }
  }

  // POST /api/seo/gsc/sync — full daily sync (verify -> submit sitemap -> analytics -> core inspections -> KV)
  if (path === '/api/seo/gsc/sync' && request.method === 'POST') {
    const coreUrls = await getCoreInspectionUrls(env, rootDomain);
    const result = await runDailyGscSync(env, coreUrls);
    return noStoreJson(result, result.ok ? 200 : result.error?.includes('not configured') ? 503 : 502);
  }

  return noStoreJson({ ok: false, error: `Unknown GSC route: ${path}` }, 404);
}

async function buildPreviewInventory(env: Env): Promise<PreviewInventoryItem[]> {
  const kvPosts = await loadPublicKvPosts(env);
  const items: PreviewInventoryItem[] = [
    {
      path: '/topics',
      title: 'אינדקס דיונים, מדריכים וקטגוריות ציבוריות | chatfxp.com',
      description: 'גלו דיונים פתוחים, מדריכי קהילה, חדשות, חומרה, חיי לילה וטיולים בעברית ב-chatfxp.com — פתוח לקריאה ללא הרשמה.',
      bodyText: 'כל הדיונים והמדריכים הציבוריים הפתוחים לקריאה חופשית בעברית — לצד גישה מהירה לפורטל האינטראקטיבי המלא.',
      kind: 'topics_index',
    },
  ];

  for (const cat of PUBLIC_CATEGORY_CATALOG) {
    const shortTitle = cat.titleHe.split('—')[0].trim();
    items.push({
      path: `/category/${cat.subsite}`,
      title: `${shortTitle} | קטגוריה ציבורית — chatfxp.com`,
      description: cat.descriptionHe,
      bodyText: cat.descriptionHe,
      kind: 'category',
      categoryHe: shortTitle,
    });
  }

  for (const t of PUBLIC_THREAD_SLUGS) {
    items.push({
      path: `/topic/${t.slug}`,
      title: `${t.titleHe} | ${t.categoryHe} — chatfxp.com`,
      description: t.summaryHe,
      bodyText: t.bodyHe,
      kind: 'topic',
      categoryHe: t.categoryHe,
    });
  }

  for (const p of kvPosts.slice(0, 25)) {
    if (!p.id || !isSafeSlug(p.id)) continue;
    items.push({
      path: `/topic/${p.id}`,
      title: `${p.title} | ${p.category} — chatfxp.com`,
      description: p.body.slice(0, 165),
      bodyText: p.body,
      kind: 'topic',
      categoryHe: p.category,
    });
  }

  return items;
}

async function handleSeoAutoRoutes(
  request: Request,
  url: URL,
  env: Env,
  rootDomain: string,
): Promise<Response | null> {
  const path = url.pathname;
  if (!path.startsWith('/api/seo/auto/')) return null;

  if (!isAuthorizedGscRequest(request, env)) {
    return noStoreJson({ ok: false, error: 'Unauthorized' }, 401);
  }

  // GET /api/seo/auto/status — audit log, override summary & structural issues for Google AI Studio
  if (path === '/api/seo/auto/status' && request.method === 'GET') {
    const [overridesMap, auditLog] = await Promise.all([
      loadSeoOverrides(env),
      loadSeoAuditLog(env),
    ]);
    const records = Object.values(overridesMap.overrides);
    const stats = {
      total: records.length,
      active: records.filter((r) => r.status === 'active').length,
      kept: records.filter((r) => r.status === 'kept').length,
      rolledBack: records.filter((r) => r.status === 'rolled_back').length,
    };
    return noStoreJson({
      ok: true,
      aiBindingConfigured: Boolean(env.AI),
      aiModel: env.AI_MODEL || '@cf/meta/llama-3.1-8b-instruct-fp8-fast',
      kvKeys: {
        gscReport: 'seo:gsc:daily_report:v1',
        overrides: 'seo:auto:overrides:v1',
        auditLog: 'seo:auto:audit_log:v1',
      },
      overrideStats: stats,
      lastWeeklyRunDate: auditLog.lastWeeklyRunDate,
      lastWeeklyRunAt: auditLog.lastWeeklyRunAt,
      weeklySummary: auditLog.weeklySummary,
      structuralIssuesForAiStudio: auditLog.structuralIssuesForAiStudio,
      entries: auditLog.entries,
    });
  }

  // GET /api/seo/auto/overrides — full KV override map
  if (path === '/api/seo/auto/overrides' && request.method === 'GET') {
    const overridesMap = await loadSeoOverrides(env);
    return noStoreJson({ ok: true, ...overridesMap });
  }

  // POST /api/seo/auto/run (?dryRun=1&maxRewrites=4&refreshGsc=1)
  if (path === '/api/seo/auto/run' && request.method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as {
      dryRun?: boolean;
      maxRewrites?: number;
      refreshGsc?: boolean;
    };
    const dryRun = url.searchParams.get('dryRun') === '1' || body.dryRun === true;
    const refreshGsc = url.searchParams.get('refreshGsc') === '1' || body.refreshGsc === true;
    const maxParam = Number(url.searchParams.get('maxRewrites') || body.maxRewrites || 4);
    const maxRewrites = Number.isFinite(maxParam) ? maxParam : 4;

    const [inventory, coreUrls] = await Promise.all([
      buildPreviewInventory(env),
      getCoreInspectionUrls(env, rootDomain),
    ]);
    const result = await runWeeklySeoAutoLoop(env, inventory, {
      dryRun,
      maxRewrites,
      forceRefreshGsc: refreshGsc,
      coreUrls,
    });
    return noStoreJson(result, result.ok ? 200 : 503);
  }

  // POST /api/seo/auto/rollback { "path": "/topic/..." }
  if (path === '/api/seo/auto/rollback' && request.method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { path?: string };
    const targetPath = (url.searchParams.get('path') || body.path || '').trim();
    if (!targetPath) {
      return noStoreJson({ ok: false, error: 'Missing required "path" parameter.' }, 400);
    }
    const result = await rollbackSeoOverridePath(env, targetPath);
    return noStoreJson(result, result.ok ? 200 : 404);
  }

  return noStoreJson({ ok: false, error: `Unknown SEO auto-loop route: ${path}` }, 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const rootDomain = env.ROOT_DOMAIN || 'chatfxp.com';
    const path = url.pathname;

    if (path === '/health' || path === '/api/health') {
      return Response.json({ ok: true, service: 'chatfxp-seo', ts: new Date().toISOString() });
    }

    // Authenticated Google Search Console API admin & automation routes (always no-store)
    const gscRes = await handleGscAdminRoutes(request, url, env, rootDomain);
    if (gscRes) return gscRes;

    // Authenticated Autonomous SEO Loop status, dry-run/live trigger & manual rollback routes (always no-store)
    const autoRes = await handleSeoAutoRoutes(request, url, env, rootDomain);
    if (autoRes) return autoRes;

    if (path === '/__seo/meta') {
      const targetHost = url.searchParams.get('host') || url.hostname;
      const targetPath = url.searchParams.get('path') || '/';
      const meta = resolveDomainMeta(targetHost);
      const canonical = `https://${targetHost}${targetPath === '/' ? '/' : targetPath}`;
      const overridesMap = await loadSeoOverridesCached(env);
      const ov = getActiveOverrideForPath(overridesMap, targetPath);
      return Response.json({
        ok: true,
        ...meta,
        titleHe: ov?.title || meta.titleHe,
        descriptionHe: ov?.description || meta.descriptionHe,
        overrideActive: Boolean(ov),
        canonical,
        imageUrl: `https://${rootDomain}${meta.imagePath}`,
      });
    }

    // Public server-rendered Hebrew HTML preview snapshots (identical for browsers & bots — zero cloaking)
    if (path === '/topics' || path === '/topics/') {
      return renderTopicsIndex(env, rootDomain);
    }
    if (path.startsWith('/topic/')) {
      const slug = decodeURIComponent(path.slice('/topic/'.length)).replace(/\/+$/, '');
      return renderTopicPreview(env, rootDomain, slug);
    }
    if (path.startsWith('/category/')) {
      const category = decodeURIComponent(path.slice('/category/'.length)).replace(/\/+$/, '');
      return renderCategoryPreview(env, rootDomain, category);
    }

    if (path === '/robots.txt') {
      return new Response(buildRobotsTxt(url.searchParams.get('host') || url.hostname), {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }
    if (path === '/sitemap.xml') {
      const xml = await buildMainSitemap(env, rootDomain);
      return new Response(xml, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=1800' },
      });
    }
    if (path === '/sitemap-forums.xml') {
      const xml = await buildSubSitemap(env, 'forums', rootDomain);
      return new Response(xml, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }
    if (path === '/sitemap-articles.xml') {
      const xml = await buildSubSitemap(env, 'articles', rootDomain);
      return new Response(xml, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=1800' },
      });
    }
    if (path === '/sitemap-media.xml') {
      const xml = await buildSubSitemap(env, 'media', rootDomain);
      return new Response(xml, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }
    if (path === '/rss.xml') {
      const rss = await buildRssXml(env, rootDomain);
      return new Response(rss, {
        headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=900' },
      });
    }
    if (path === '/llms.txt' || path === '/.well-known/llms.txt') {
      const txt = await buildLlmsTxt(env, rootDomain);
      return new Response(txt, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=1800' },
      });
    }
    if (path === '/llms-full.txt') {
      const txt = await buildLlmsFullTxt(env, rootDomain);
      return new Response(txt, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=1800' },
      });
    }
    if (path === '/ai.txt') {
      return new Response(buildAiTxt(rootDomain), {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }

    return Response.json({ ok: false, error: `Unknown SEO path: ${path}` }, { status: 404 });
  },

  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    if (!env.GSC_SERVICE_ACCOUNT_JSON) return;
    const rootDomain = env.ROOT_DOMAIN || 'chatfxp.com';
    ctx.waitUntil(
      (async () => {
        const coreUrls = await getCoreInspectionUrls(env, rootDomain);
        const res = await runDailyGscSync(env, coreUrls);
        if (!res.ok) {
          console.warn('[gsc_scheduled_sync_failed]', res.error || 'unknown');
          return;
        }
        // Run autonomous weekly SEO loop if >= 7 days since last weekly run
        const auditMeta = await env.FEED_CACHE.getWithMetadata<{ lastWeeklyRunDate?: string }>(KV_SEO_AUDIT_LOG_KEY);
        const lastDate = auditMeta.metadata?.lastWeeklyRunDate;
        const daysSince = lastDate ? (Date.now() - Date.parse(`${lastDate}T00:00:00Z`)) / 86_400_000 : 999;
        if (daysSince >= 7) {
          const inventory = await buildPreviewInventory(env);
          await runWeeklySeoAutoLoop(env, inventory, { coreUrls });
        }
      })(),
    );
  },
} satisfies ExportedHandler<Env>;
