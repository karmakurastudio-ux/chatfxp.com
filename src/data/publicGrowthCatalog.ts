/**
 * Single Source of Truth for Public Growth, Clean-URL SSR & Safe Sharing (chatfxp.com)
 *
 * STRICT PRIVACY INVARIANT:
 * - Contains ONLY approved, adult-safe, public content.
 * - ZERO member counts, generated profiles, dating, shlish, babylee, girls-only,
 *   private messages, or teen / school content.
 */

export type PublicInterestId =
  | 'tech'
  | 'forum'
  | 'nightlife'
  | 'travel'
  | 'news'
  | 'shabbat'
  | 'marketplace'
  | 'memes'
  | 'ask';

export interface PublicInterestTopic {
  id: PublicInterestId;
  labelHe: string;
  shortDescHe: string;
  href: string;
}

export interface PublicThreadReplyPreview {
  id: string;
  authorLabelHe: string;
  bodyHe: string;
  timeLabelHe: string;
}

export interface PublicPollPreview {
  questionHe: string;
  options: Array<{ labelHe: string; votesHintHe: string }>;
}

export interface PublicThreadEntry {
  slug: string;
  sectionId: 'forum' | 'sector51' | 'tips' | 'ask' | 'marketplace' | 'travel' | 'nightlife' | 'meme';
  sectionTitleHe: string;
  interestIds: PublicInterestId[];
  kind: 'thread' | 'trip' | 'poll' | 'event' | 'guide';
  titleHe: string;
  metaDescriptionHe: string;
  excerptHe: string;
  bodyParagraphsHe: string[];
  /** Compact 1200x630 progressive JPEG for WhatsApp / OpenGraph previews */
  ogImageJpg: string;
  /** Lightweight WebP sibling for in-page UI rendering */
  uiImageWebp: string;
  imageAltHe: string;
  publishedIso: string;
  lastmodIso: string;
  publishedLabelHe: string;
  cityHe?: string;
  eventDateIso?: string;
  poll?: PublicPollPreview;
  replies: PublicThreadReplyPreview[];
}

export interface PublicNewsItem {
  id: string;
  topicId: 'tech' | 'news' | 'forum';
  topicLabelHe: string;
  sourceHe: string;
  titleHe: string;
  summaryHe: string;
  externalUrl: string;
  publishedIso: string;
}

export interface PublicNightlifeEvent {
  id: string;
  cityHe: string;
  titleHe: string;
  venueHe: string;
  dateLabelHe: string;
  startDateIso: string;
  summaryHe: string;
  uiImageWebp: string;
  ogImageJpg: string;
  threadSlug: string;
}

export interface PublicTravelGuide {
  id: string;
  destinationHe: string;
  titleHe: string;
  seasonHe: string;
  summaryHe: string;
  highlightsHe: string[];
  uiImageWebp: string;
  ogImageJpg: string;
  threadSlug: string;
}

export interface PublicShabbatCityTime {
  cityHe: string;
  candleLighting: string;
  havdalah: string;
}

export const PUBLIC_WEEKLY_SHABBAT = {
  parashaHe: 'פרשת השבוע — ויחי',
  dateLabelHe: 'שבת קודש · י״ב בטבת',
  summaryHe:
    'יעקב מברך את בניו ואת נכדיו לפני פטירתו ומסיים את ספר בראשית. מסר מרכזי לפרשה: אחדות משפחתית, הוקרת הטוב וחיזוק הדורות הבאים.',
  cities: [
    { cityHe: 'תל אביב-יפו', candleLighting: '16:22', havdalah: '17:23' },
    { cityHe: 'ירושלים', candleLighting: '16:01', havdalah: '17:21' },
    { cityHe: 'חיפה', candleLighting: '16:12', havdalah: '17:22' },
    { cityHe: 'באר שבע', candleLighting: '16:26', havdalah: '17:25' },
    { cityHe: 'אילת', candleLighting: '16:31', havdalah: '17:29' },
  ] as readonly PublicShabbatCityTime[],
  lastmodIso: '2026-12-24',
} as const;

export const PUBLIC_INTEREST_TOPICS: readonly PublicInterestTopic[] = [
  { id: 'forum', labelHe: 'דיונים וכללי', shortDescHe: 'שיחות יומיומיות, רשת ומוטוריקה', href: '/forum' },
  { id: 'tech', labelHe: 'חומרה וטכנולוגיה', shortDescHe: 'מחשבים, סיבים, סקירות ו-AI', href: '/forum' },
  { id: 'news', labelHe: 'חדשות וכלכלה', shortDescHe: 'מבזקים נבחרים וקישורי עומק', href: '/news' },
  { id: 'nightlife', labelHe: 'חיי לילה והופעות', shortDescHe: 'ברים, מסיבות וערים מובילות', href: '/nightlife' },
  { id: 'travel', labelHe: 'טיולים ושותפים', shortDescHe: 'תאילנד, אירופה, דרום אמריקה וישראל', href: '/travel' },
  { id: 'shabbat', labelHe: 'שבת ומסורת', shortDescHe: 'פרשת השבוע וזמני הדלקת נרות', href: '/shabbat' },
  { id: 'marketplace', labelHe: 'יד שנייה וצרכנות', shortDescHe: 'דילים, מחשבים וטיפים לקנייה בטוחה', href: '/forum' },
  { id: 'ask', labelHe: 'ייעוץ וקריירה', shortDescHe: 'שכר, עבודה היברידית וסקרים', href: '/forum' },
  { id: 'memes', labelHe: 'הומור ישראלי', shortDescHe: 'קליל, מצחיק ומחובר ליומיום', href: '/forum' },
];

export const PUBLIC_INTEREST_IDS = new Set<string>(PUBLIC_INTEREST_TOPICS.map((t) => t.id));

export const CLEAN_PUBLIC_PAGES = [
  {
    path: '/',
    key: 'home',
    titleHe: 'פורומים וצ׳אט חי בעברית | chatfxp',
    h1He: 'פורומים וצ׳אט חי בעברית — הקהילה הישראלית העצמאית',
    descriptionHe:
      'קראו דיונים פתוחים, חדשות, חיי לילה, מדריכי טיולים וזמני שבת בעברית — והצטרפו בחינם כדי להגיב, לשתף ולהזמין חברים ב-chatfxp.',
    ogImageJpg: '/images/portal_hero_tech.jpg',
    uiImageWebp: '/images/portal_hero_tech.webp',
    priority: '1.0',
    changefreq: 'hourly' as const,
    lastmodIso: '2026-12-24',
  },
  {
    path: '/forum',
    key: 'forum',
    titleHe: 'פורומים ודיונים פתוחים בעברית | chatfxp',
    h1He: 'פורומים ודיונים פתוחים בעברית',
    descriptionHe:
      'כל הדיונים הפעילים בעברית על מחשבים, סיבים אופטיים, מוטוריקה, קריירה, צרכנות ויד שנייה — קריאה פתוחה לכולם.',
    ogImageJpg: '/images/motors_coastal_road.jpg',
    uiImageWebp: '/images/motors_coastal_road.webp',
    priority: '0.9',
    changefreq: 'hourly' as const,
    lastmodIso: '2026-12-24',
  },
  {
    path: '/news',
    key: 'news',
    titleHe: 'חדשות, כלכלה וטכנולוגיה — קישורים נבחרים | chatfxp',
    h1He: 'חדשות, כלכלה וטכנולוגיה בעברית',
    descriptionHe:
      'ריכוז קישורים עדכני ממקורות חדשות ישראליים בתחומי כלכלה, הייטק, צרכנות ותרבות — בלי רעש ובקריאה נקייה.',
    ogImageJpg: '/images/portal_hero_tech.jpg',
    uiImageWebp: '/images/portal_hero_tech.webp',
    priority: '0.9',
    changefreq: 'hourly' as const,
    lastmodIso: '2026-12-24',
  },
  {
    path: '/nightlife',
    key: 'nightlife',
    titleHe: 'חיי לילה, הופעות ואירועים בישראל ובעולם | chatfxp',
    h1He: 'חיי לילה, הופעות ואירועים מובילים',
    descriptionHe:
      'המלצות עדכניות לברים, מסיבות והופעות בתל אביב, חיפה, אילת, בנגקוק וקופנגן — עם שיתוף מהיר ל-WhatsApp.',
    ogImageJpg: '/images/nightlife_tlv_club.jpg',
    uiImageWebp: '/images/nightlife_tlv_club.webp',
    priority: '0.9',
    changefreq: 'daily' as const,
    lastmodIso: '2026-12-24',
  },
  {
    path: '/travel',
    key: 'travel',
    titleHe: 'מדריכי טיולים ושותפים לחו״ל ולישראל | chatfxp',
    h1He: 'מדריכי טיולים ושותפים לחו״ל ולישראל',
    descriptionHe:
      'תכנון מסלולים לתאילנד, דרום אמריקה, אירופה וישראל, עונות מומלצות ודיוני שותפים פתוחים — קראו והזמינו חברים לטיול.',
    ogImageJpg: '/images/partners_thailand_beach.jpg',
    uiImageWebp: '/images/partners_thailand_beach.webp',
    priority: '0.9',
    changefreq: 'daily' as const,
    lastmodIso: '2026-12-24',
  },
  {
    path: '/shabbat',
    key: 'shabbat',
    titleHe: 'זמני שבת ופרשת השבוע לפי עיר בישראל | chatfxp',
    h1He: 'זמני שבת ופרשת השבוע — תל אביב, ירושלים, חיפה ועוד',
    descriptionHe:
      'זמני הדלקת נרות והבדלה מעודכנים לכל עיר בישראל לצד סיכום שבועי קצר לפרשת השבוע — נוח לשיתוף משפחתי.',
    ogImageJpg: '/images/proud_telaviv_pride.jpg',
    uiImageWebp: '/images/proud_telaviv_pride.webp',
    priority: '0.85',
    changefreq: 'weekly' as const,
    lastmodIso: PUBLIC_WEEKLY_SHABBAT.lastmodIso,
  },
] as const;

export const PUBLIC_THREADS: readonly PublicThreadEntry[] = [
  {
    slug: 'pc-build-2026-5500',
    sectionId: 'sector51',
    sectionTitleHe: 'חומרה ומחשבים',
    interestIds: ['tech', 'forum', 'marketplace'],
    kind: 'guide',
    titleHe: 'מפרט מחשב מומלץ ל-2026 בתקציב 5,500 ש״ח — השוואת חלקים',
    metaDescriptionHe:
      'השוואת מעבדים, כרטיסי מסך וזיכרון DDR5 לגיימינג ב-1440p ועבודה יומיומית בתקציב מאוזן ללא צווארי בקבוק.',
    excerptHe:
      'איך מחלקים נכון תקציב של 5,500 ש״ח למחשב עבודה וגיימינג בישראל, בלי ליפול על ספק כוח חלש או מארז סגור.',
    bodyParagraphsHe: [
      'כשבונים מחשב בתקציב ביניים בישראל, כדאי לחלק כ-40% מהתקציב לכרטיס המסך, לבחור ספק כוח איכותי בתקן Gold ולוח אם עם שני חריצי M.2 לשדרוג עתידי.',
      'הקפידו על זוג סטיקים של DDR5 לעבודה ב-Dual Channel והשוו תנאי אחריות יבואן רשמי מול יבוא מקביל לפני הרכישה.',
    ],
    ogImageJpg: '/images/portal_hero_tech.jpg',
    uiImageWebp: '/images/portal_hero_tech.webp',
    imageAltHe: 'מפרט מחשב וחומרה מומלצת לשנת 2026',
    publishedIso: '2026-12-19',
    lastmodIso: '2026-12-23',
    publishedLabelHe: 'מדריך מאושר · חומרה',
    poll: {
      questionHe: 'על מה הכי חשוב לא להתפשר במפרט ב-5,500 ש״ח?',
      options: [
        { labelHe: 'כרטיס מסך חזק יותר', votesHintHe: 'הכי מבוקש לגיימינג' },
        { labelHe: 'ספק כוח וקירור שקט', votesHintHe: 'שקט לטווח ארוך' },
        { labelHe: 'נפח SSD של 2TB', votesHintHe: 'מקום לעבודה ומשחקים' },
      ],
    },
    replies: [
      {
        id: 'r-pc-1',
        authorLabelHe: 'תגובה מאושרת · חובב חומרה',
        bodyHe: 'מסכים לגמרי על ספק הכוח — עדיף לקחת 650W–750W Gold איכותי ולא לחסוך בדיוק שם.',
        timeLabelHe: 'לפני יום',
      },
      {
        id: 'r-pc-2',
        authorLabelHe: 'תגובה מאושרת · עורך וידאו',
        bodyHe: 'למי שעובד עם קבצי וידאו, 32GB זיכרון מורגשים מהדקה הראשונה הרבה יותר משדרוג קטן במעבד.',
        timeLabelHe: 'לפני 14 שעות',
      },
    ],
  },
  {
    slug: 'fiber-israel-private-router',
    sectionId: 'forum',
    sectionTitleHe: 'פורומים ודיונים',
    interestIds: ['forum', 'tech'],
    kind: 'thread',
    titleHe: 'סיבים אופטיים בישראל: פינג לאירופה וחיבור ראוטר פרטי',
    metaDescriptionHe:
      'איך בוחרים מתאם סיב מאושר, מורידים עלויות שכירות חודשית ומשפרים יציבות חיבור לגיימינג ועבודה מרחוק.',
    excerptHe:
      'השוואת GPON מול P2P, חיסכון בשכירות נתב וטיפים להורדת פינג בחיבור ביתי בישראל.',
    bodyParagraphsHe: [
      'לפני שמחליפים את הנתב של הספקית בנתב פרטי, חשוב לבדוק אם התשתית בבית היא GPON או P2P ולוודא שממיר הסיב מאושר אצל הספק.',
      'הגדרת Wi-Fi 6E בערוץ פנוי וחיבור קווי לעמדת העבודה חוסכים רוב תקלות הפינג והניתוקים בשיחות וידאו ומשחקים.',
    ],
    ogImageJpg: '/images/portal_hero_tech.jpg',
    uiImageWebp: '/images/portal_hero_tech.webp',
    imageAltHe: 'בדיקת סיבים אופטיים וחיבור ראוטר פרטי בישראל',
    publishedIso: '2026-12-18',
    lastmodIso: '2026-12-22',
    publishedLabelHe: 'דיון מאושר · רשת ותקשורת',
    replies: [
      {
        id: 'r-fib-1',
        authorLabelHe: 'תגובה מאושרת · מהנדס רשת',
        bodyHe: 'גם בדירות קטנות, כבל רשת Cat6 קצר למחשב הראשי משפר יציבות יותר מכל משדר.',
        timeLabelHe: 'לפני יומיים',
      },
    ],
  },
  {
    slug: 'salary-vs-hybrid-poll',
    sectionId: 'ask',
    sectionTitleHe: 'שאל את הקהילה',
    interestIds: ['ask', 'forum', 'news'],
    kind: 'poll',
    titleHe: 'הצעת עבודה עם שכר גבוה יותר מול עבודה היברידית — מה עדיף?',
    metaDescriptionHe:
      'סקר קהילה וחישוב אמיתי של זמני נסיעה, עלויות דלק ותחבורה ציבורית ואיזון בית-עבודה.',
    excerptHe:
      'איך מחשבים את השכר השעתי האמיתי כולל פקקים, חניה ושני ימי עבודה מהבית?',
    bodyParagraphsHe: [
      'כאשר משווים שתי הצעות עבודה, כדאי לחשב את השכר השעתי האמיתי כולל שעות נסיעה הלוך וחזור, הוצאות חניה או רכבת וגמישות יומית — ולא להסתכל רק על שורת הברוטו.',
      'רבים מדווחים שתוספת של 1,500 ש״ח ברוטו נשחקת במהירות כשנוספו 10 שעות נסיעה שבועיות.',
    ],
    ogImageJpg: '/images/market_apartment_tlv.jpg',
    uiImageWebp: '/images/market_apartment_tlv.webp',
    imageAltHe: 'השוואה בין שכר גבוה לעבודה היברידית בישראל',
    publishedIso: '2026-12-20',
    lastmodIso: '2026-12-24',
    publishedLabelHe: 'סקר פתוח · קריירה',
    poll: {
      questionHe: 'מה הייתם בוחרים?',
      options: [
        { labelHe: 'עבודה היברידית (יומיים-שלושה מהבית)', votesHintHe: 'חיסכון בזמן ונסיעות' },
        { labelHe: '+15% שכר במשרה מלאה מהמשרד', votesHintHe: 'מיקסום הכנסה חודשית' },
        { labelHe: 'תלוי במרחק מהבית (עד 25 דקות)', votesHintHe: 'שיקול פרקטי' },
      ],
    },
    replies: [
      {
        id: 'r-sal-1',
        authorLabelHe: 'תגובה מאושרת · מנהלת מוצר',
        bodyHe: 'שעות נסיעה הן כמו ירידה בשכר השעתי. שווה לרשום הכל בטבלה פשוטה לפני שחותמים.',
        timeLabelHe: 'לפני 8 שעות',
      },
    ],
  },
  {
    slug: 'thailand-first-trip-guide',
    sectionId: 'travel',
    sectionTitleHe: 'טיולים ושותפים',
    interestIds: ['travel', 'nightlife'],
    kind: 'trip',
    titleHe: 'תאילנד ל-18 יום: מסלול חכם מבנגקוק לאיים + חיפוש שותפים',
    metaDescriptionHe:
      'חלוקת ימים מאוזנת בין בנגקוק, צ׳אנג מאי, קופנגן וקראבי — עונה מומלצת, טיסות פנים וטיפים להזמנת חברים לטיול.',
    excerptHe:
      'מסלול ברור בלי לרוץ יותר מדי, עם המלצות לעונות נוחות, תקציב ריאלי ואפשרות להזמין חבר לטיול.',
    bodyParagraphsHe: [
      'לטיול ראשון של 18 יום כדאי לבחור 3 בסיסים בלבד: 3 ימים בבנגקוק, 4–5 ימים בצפון או בקראבי, והשבוע הנותר באיים הדרומיים כדי לא לבזבז ימים שלמים על מעבורות.',
      'העונה היבשה והנוחה ביותר לרוב האזורים היא דצמבר–מרץ. כדאי לשמור עותק דיגיטלי של ביטוח הנסיעות והדרכון ולסגור מעברים ארוכים מראש.',
    ],
    ogImageJpg: '/images/partners_thailand_beach.jpg',
    uiImageWebp: '/images/partners_thailand_beach.webp',
    imageAltHe: 'חופי תאילנד ומסלול טיול מומלץ ל-18 יום',
    publishedIso: '2026-12-21',
    lastmodIso: '2026-12-24',
    publishedLabelHe: 'מדריך טיול · תאילנד',
    cityHe: 'בנגקוק וקופנגן',
    replies: [
      {
        id: 'r-th-1',
        authorLabelHe: 'תגובה מאושרת · מטיילת',
        bodyHe: 'להישאר לפחות 4 לילות בכל אי שינה את כל הטיול — הרבה יותר רגוע ופחות אריזות.',
        timeLabelHe: 'לפני 6 שעות',
      },
    ],
  },
  {
    slug: 'tlv-weekend-nightlife-picks',
    sectionId: 'nightlife',
    sectionTitleHe: 'חיי לילה ואירועים',
    interestIds: ['nightlife', 'forum'],
    kind: 'event',
    titleHe: 'סופ״ש בתל אביב: ברים שקטים, ליינים והופעות חיות מומלצות',
    metaDescriptionHe:
      'סיכום שבועי של מקומות בילוי בתל אביב — רופטופים, ברים עם מוזיקה חיה וערבי DJ לשישי ושבת.',
    excerptHe:
      'איפה כדאי לשבת בחמישי–שבת בתל אביב לפי סגנון מוזיקה: מאלקטרוני ועד ג׳אז וקוקטיילים.',
    bodyParagraphsHe: [
      'במרכז העיר ובפלורנטין תמצאו שילוב מוצלח בין ברים אינטימיים להופעות חיות קטנות. לערבי חמישי עמוסים מומלץ להזמין מקום מראש.',
      'שימו לב לשעות סיום תחבורה ולקביעת נקודת מפגש מסודרת עם החברים לפני שנכנסים לאירוע.',
    ],
    ogImageJpg: '/images/nightlife_tlv_club.jpg',
    uiImageWebp: '/images/nightlife_tlv_club.webp',
    imageAltHe: 'חיי לילה וברים מומלצים לסופ״ש בתל אביב',
    publishedIso: '2026-12-22',
    lastmodIso: '2026-12-24',
    publishedLabelHe: 'אירוע שבועי · תל אביב',
    cityHe: 'תל אביב',
    eventDateIso: '2026-12-25',
    replies: [
      {
        id: 'r-nl-1',
        authorLabelHe: 'תגובה מאושרת · חובב הופעות',
        bodyHe: 'להתחיל מוקדם בפלורנטין ולהמשיך ברגל לרוטשילד — זה הערב הכי כיפי בחורף.',
        timeLabelHe: 'לפני 5 שעות',
      },
    ],
  },
  {
    slug: 'safe-online-shopping-tips',
    sectionId: 'tips',
    sectionTitleHe: 'טיפים ומדריכים',
    interestIds: ['marketplace', 'tech', 'ask'],
    kind: 'guide',
    titleHe: '5 בדיקות לפני שמזינים אשראי באתר קניות או בעסקת יד שנייה',
    metaDescriptionHe:
      'איך מזהים חנות מתחזה תוך חצי דקה: בדיקת דומיין, פרטי עסק, מדיניות ביטול וכללי בטיחות בעסקאות יד שנייה.',
    excerptHe:
      'צ׳קליסט קצר שמונע רוב עקיצות הקניות אונליין ושומר על הכסף והפרטים האישיים.',
    bodyParagraphsHe: [
      'בדקו תמיד שהכתובת בסרגל הדפדפן תואמת בדיוק לשם המותג, חפשו פרטי יצירת קשר אמיתיים ומדיניות החזרות ברורה.',
      'בעסקאות יד שנייה מומלץ להיפגש במקום ציבורי, לבדוק את המוצר פיזית ולקבל חשבונית או צילום אחריות.',
    ],
    ogImageJpg: '/images/meme_cat_coder.jpg',
    uiImageWebp: '/images/meme_cat_coder.webp',
    imageAltHe: 'בטיחות ברשת וקניות חכמות אונליין',
    publishedIso: '2026-12-17',
    lastmodIso: '2026-12-21',
    publishedLabelHe: 'מדריך מאושר · צרכנות',
    replies: [
      {
        id: 'r-tip-1',
        authorLabelHe: 'תגובה מאושרת · צרכן',
        bodyHe: 'כרטיס נטען או אמצעי עם הגנת קונה פתרו לי לא מעט כאב ראש בקניות מחו״ל.',
        timeLabelHe: 'לפני 3 ימים',
      },
    ],
  },
  {
    slug: 'ev-charging-year-israel',
    sectionId: 'forum',
    sectionTitleHe: 'פורומים ודיונים',
    interestIds: ['forum', 'news', 'marketplace'],
    kind: 'thread',
    titleHe: 'שנה עם רכב חשמלי בישראל: עלויות טעינה ביתית, ביטוח ותחזוקה',
    metaDescriptionHe:
      'פירוט מסודר של עלויות טעינה בבניין משותף, טיפולים שנתיים ותכנון נסיעות ארוכות לצפון ולאילת.',
    excerptHe:
      'מה באמת משתלם אחרי שנה של נסיעות יומיות, ומה כדאי לבדוק מול ועד הבית לפני הקנייה?',
    bodyParagraphsHe: [
      'עמדת טעינה ביתית מוזילה משמעותית את העלות לקילומטר לעומת טעינה ציבורית מהירה. לפני רכישה כדאי לבדוק חיבור ללוח הדירתי ואישור ועד בית.',
      'כדאי להשוות הצעות ביטוח מקיף מכמה חברות ולהביא בחשבון ירידת ערך ואחריות סוללה.',
    ],
    ogImageJpg: '/images/motors_coastal_road.jpg',
    uiImageWebp: '/images/motors_coastal_road.webp',
    imageAltHe: 'רכב חשמלי וכביש החוף בישראל',
    publishedIso: '2026-12-16',
    lastmodIso: '2026-12-22',
    publishedLabelHe: 'סקירה מאושרת · מוטוריקה',
    replies: [
      {
        id: 'r-ev-1',
        authorLabelHe: 'תגובה מאושרת · נהג ותיק',
        bodyHe: 'החיסכון הגדול הוא באמת רק כשיש עמדה ביתית מסודרת; בלי זה העלויות דומות להיברידי.',
        timeLabelHe: 'לפני יומיים',
      },
    ],
  },
  {
    slug: 'south-america-route-tips',
    sectionId: 'travel',
    sectionTitleHe: 'טיולים ושותפים',
    interestIds: ['travel', 'forum', 'ask'],
    kind: 'trip',
    titleHe: 'דרום אמריקה: איך לתכנן תקציב חודשי ומעברים בין ארגנטינה לפרו',
    metaDescriptionHe:
      'מדריך מעשי למסלול הפופולרי בדרום אמריקה — תקציב ריאלי, ציוד חובה ומציאת שותפים לטיול.',
    excerptHe:
      'טבלת סדר עדיפויות לחיסכון בטיסות פנים, ציוד לגובה וטיפים לתיאום מסלול עם חברים.',
    bodyParagraphsHe: [
      'כדאי לבנות את המסלול לפי עונות: דרום ארגנטינה וצ׳ילה בנובמבר–מרץ, ופרו/בוליביה בחודשים היבשים יותר כדי ליהנות ממסלולי הטרקים בבטחה.',
      'חיסכון קטן מדי יום בלינה ואוכל מקומי משאיר תקציב לטיול קרחון או סיור חד-פעמי בלתי נשכח.',
    ],
    ogImageJpg: '/images/nightlife_bangkok_rooftop.jpg',
    uiImageWebp: '/images/nightlife_bangkok_rooftop.webp',
    imageAltHe: 'תכנון טיול גדול ושותפים לדרום אמריקה',
    publishedIso: '2026-12-20',
    lastmodIso: '2026-12-23',
    publishedLabelHe: 'מדריך טיול · דרום אמריקה',
    cityHe: 'בואנוס איירס וקוסקו',
    replies: [],
  },
];

export const PUBLIC_NEWS_ITEMS: readonly PublicNewsItem[] = [
  {
    id: 'news-tech-1',
    topicId: 'tech',
    topicLabelHe: 'טכנולוגיה והייטק',
    sourceHe: 'גיקטיים',
    titleHe: 'עדכוני פיתוח, חומרה ותשתיות ענן בשוק הישראלי',
    summaryHe: 'גישה מהירה לכתבות הטכנולוגיה הבולטות של השבוע לצד דיון פתוח בפורום.',
    externalUrl: 'https://www.geektime.co.il/',
    publishedIso: '2026-12-24',
  },
  {
    id: 'news-econ-1',
    topicId: 'news',
    topicLabelHe: 'כלכלה וצרכנות',
    sourceHe: 'כלכליסט',
    titleHe: 'כלכלה, יוקר מחיה ושוק העבודה בישראל',
    summaryHe: 'כותרות הכלכלה המרכזיות לקריאה מהירה ומעבר לדיון קריירה והשוואת תנאים.',
    externalUrl: 'https://www.calcalist.co.il/',
    publishedIso: '2026-12-24',
  },
  {
    id: 'news-culture-1',
    topicId: 'forum',
    topicLabelHe: 'תרבות וחיי לילה',
    sourceHe: 'Time Out תל אביב',
    titleHe: 'הופעות, מסעדות ואירועי סוף השבוע בתל אביב',
    summaryHe: 'עדכוני תרבות, הופעות ומקומות חדשים לסופ״ש הקרוב.',
    externalUrl: 'https://timeout.co.il/',
    publishedIso: '2026-12-24',
  },
  {
    id: 'news-general-1',
    topicId: 'news',
    topicLabelHe: 'חדשות כלליות',
    sourceHe: 'כאן חדשות',
    titleHe: 'מבזקים וסיקור מרכזי מישראל ומהעולם',
    summaryHe: 'מקור ציבורי מאוזן לעדכונים שוטפים בעברית.',
    externalUrl: 'https://www.kan.org.il/content/kan-news/',
    publishedIso: '2026-12-24',
  },
];

export const PUBLIC_NIGHTLIFE_EVENTS: readonly PublicNightlifeEvent[] = [
  {
    id: 'ev-tlv-friday',
    cityHe: 'תל אביב',
    titleHe: 'ערבי DJ וברים אינטימיים בפלורנטין ורוטשילד',
    venueHe: 'מתחם פלורנטין / רוטשילד',
    dateLabelHe: 'חמישי–שבת · 21:30',
    startDateIso: '2026-12-25',
    summaryHe: 'המלצות מעודכנות לברים שקטים, מוזיקה חיה וליינים אלקטרוניים לסוף השבוע.',
    uiImageWebp: '/images/nightlife_tlv_club.webp',
    ogImageJpg: '/images/nightlife_tlv_club.jpg',
    threadSlug: 'tlv-weekend-nightlife-picks',
  },
  {
    id: 'ev-bangkok-rooftop',
    cityHe: 'בנגקוק',
    titleHe: 'גגות תצפית ומסעדות לילה בבנגקוק',
    venueHe: 'Sukhumvit / Silom',
    dateLabelHe: 'פתוח כל ערב · 18:00',
    startDateIso: '2026-12-26',
    summaryHe: 'בחירת רופטופים עם נוף פתוח ומחירים נוחים למטיילים ישראלים בעיר.',
    uiImageWebp: '/images/nightlife_bangkok_rooftop.webp',
    ogImageJpg: '/images/nightlife_bangkok_rooftop.jpg',
    threadSlug: 'thailand-first-trip-guide',
  },
  {
    id: 'ev-koh-phangan',
    cityHe: 'קופנגן',
    titleHe: 'לילות חוף ומוזיקה חיה באי הדרומי',
    venueHe: 'Haad Rin / Srithanu',
    dateLabelHe: 'עונתי · דצמבר–מרץ',
    startDateIso: '2026-12-27',
    summaryHe: 'איזון בין מסיבות חוף לערבים רגועים על המים — כולל טיפים לתחבורה בטוחה.',
    uiImageWebp: '/images/nightlife_thailand_fullmoon.webp',
    ogImageJpg: '/images/nightlife_thailand_fullmoon.jpg',
    threadSlug: 'thailand-first-trip-guide',
  },
];

export const PUBLIC_TRAVEL_GUIDES: readonly PublicTravelGuide[] = [
  {
    id: 'guide-thailand',
    destinationHe: 'תאילנד',
    titleHe: 'מסלול 18 יום: בנגקוק, צ׳אנג מאי וקופנגן',
    seasonHe: 'מומלץ: דצמבר–מרץ',
    summaryHe: 'מסלול נקי ומאוזן עם תקציב, מעבורות ודיון פתוח להזמנת שותפים לטיול.',
    highlightsHe: ['3 בסיסים בלי לרוץ', 'טיסות פנים חכמות', 'ביטוח ודרכון דיגיטלי'],
    uiImageWebp: '/images/partners_thailand_beach.webp',
    ogImageJpg: '/images/partners_thailand_beach.jpg',
    threadSlug: 'thailand-first-trip-guide',
  },
  {
    id: 'guide-south-america',
    destinationHe: 'דרום אמריקה',
    titleHe: 'ארגנטינה, צ׳ילה ופרו — תכנון תקציב ועונות',
    seasonHe: 'מומלץ: נובמבר–אפריל',
    summaryHe: 'חלוקת חודשים נכונה לפי מזג אוויר, ציוד לגובה וטיפים למציאת שותפים.',
    highlightsHe: ['בחירת עונה לפי אזור', 'חיסכון בלינה ואוכל מקומי', 'הערכות לטרקים'],
    uiImageWebp: '/images/nightlife_bangkok_rooftop.webp',
    ogImageJpg: '/images/nightlife_bangkok_rooftop.jpg',
    threadSlug: 'south-america-route-tips',
  },
  {
    id: 'guide-israel-north',
    destinationHe: 'צפון ודרום ישראל',
    titleHe: 'סופי שבוע בכביש החוף, גליל והערבה',
    seasonHe: 'כל השנה',
    summaryHe: 'רעיונות לנסיעת יום קלילה, עצירות קפה ותכנון מסלולים קצרים עם חברים.',
    highlightsHe: ['מסלולי חורף ירוקים', 'תכנון חניה ועצירות', 'שיתוף קל ב-WhatsApp'],
    uiImageWebp: '/images/motors_coastal_road.webp',
    ogImageJpg: '/images/motors_coastal_road.jpg',
    threadSlug: 'ev-charging-year-israel',
  },
];

export const FORBIDDEN_PUBLIC_PATH_TOKENS = [
  '/api',
  '/admin',
  '/governance',
  '/my-data',
  '/settings',
  '/inbox',
  '/profile',
  'dating',
  'shlish',
  'babylee',
  'girls',
  'schoolsux',
  'teen',
  'minor',
] as const;

/**
 * Strictly validates that a redirect/invite/share path stays on our own origin
 * and points ONLY to safe public non-private, non-dating, non-teen pages.
 */
export function isSafePublicGrowthPath(rawPath: string | null | undefined): boolean {
  if (!rawPath || typeof rawPath !== 'string') return false;
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return false;
  if (trimmed.includes('\\') || trimmed.includes('..') || trimmed.length > 220) return false;

  const lower = trimmed.toLowerCase();
  const pathOnly = lower.split('?')[0].split('#')[0];

  for (const forbidden of FORBIDDEN_PUBLIC_PATH_TOKENS) {
    if (pathOnly === forbidden || pathOnly.startsWith(`${forbidden}/`) || lower.includes(forbidden)) {
      return false;
    }
  }

  if (
    pathOnly === '/' ||
    pathOnly === '/forum' ||
    pathOnly === '/news' ||
    pathOnly === '/nightlife' ||
    pathOnly === '/travel' ||
    pathOnly === '/shabbat'
  ) {
    return true;
  }

  if (pathOnly.startsWith('/threads/')) {
    const slug = pathOnly.slice('/threads/'.length);
    return /^[a-z0-9-]+$/.test(slug) && PUBLIC_THREADS.some((t) => t.slug === slug);
  }

  return false;
}

export function sanitizePublicGrowthPath(rawPath: string | null | undefined): string {
  return isSafePublicGrowthPath(rawPath) ? rawPath!.trim() : '/';
}

export function findCleanPublicPage(pathname: string) {
  const clean = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  return CLEAN_PUBLIC_PAGES.find((p) => p.path === clean);
}

export function findPublicThreadBySlug(slug: string | null | undefined): PublicThreadEntry | undefined {
  if (!slug) return undefined;
  const clean = slug.trim().toLowerCase();
  return PUBLIC_THREADS.find((t) => t.slug === clean);
}

export function filterThreadsByInterests(
  interests: readonly PublicInterestId[],
  threads: readonly PublicThreadEntry[] = PUBLIC_THREADS,
): PublicThreadEntry[] {
  if (!interests || interests.length === 0) return [...threads];
  const selected = new Set(interests);
  return [...threads].sort((a, b) => {
    const scoreA = a.interestIds.reduce((sum, id) => sum + (selected.has(id) ? 1 : 0), 0);
    const scoreB = b.interestIds.reduce((sum, id) => sum + (selected.has(id) ? 1 : 0), 0);
    if (scoreB !== scoreA) return scoreB - scoreA;
    return b.lastmodIso.localeCompare(a.lastmodIso);
  });
}

export function buildWeeklyDigestItems(interests: readonly PublicInterestId[]) {
  const rankedThreads = filterThreadsByInterests(interests).slice(0, 3);
  const wantNews = interests.length === 0 || interests.includes('news') || interests.includes('tech');
  const wantNightlife = interests.length === 0 || interests.includes('nightlife');
  const wantTravel = interests.length === 0 || interests.includes('travel');
  const wantShabbat = interests.length === 0 || interests.includes('shabbat');

  return {
    titleHe: 'הסיכום השבועי שלך מ-chatfxp',
    subtitleHe: 'עדכון שבועי אחד בלבד לפי תחומי העניין שבחרת — בלי תוכן פרטי, בלי היכרויות ובלי ספאם.',
    threads: rankedThreads.map((t) => ({
      titleHe: t.titleHe,
      excerptHe: t.excerptHe,
      href: `/threads/${t.slug}`,
      sectionTitleHe: t.sectionTitleHe,
    })),
    highlights: [
      ...(wantTravel
        ? [{ titleHe: PUBLIC_TRAVEL_GUIDES[0].titleHe, href: '/travel', tagHe: 'טיולים' }]
        : []),
      ...(wantNightlife
        ? [{ titleHe: PUBLIC_NIGHTLIFE_EVENTS[0].titleHe, href: '/nightlife', tagHe: 'חיי לילה' }]
        : []),
      ...(wantNews
        ? [{ titleHe: PUBLIC_NEWS_ITEMS[0].titleHe, href: '/news', tagHe: 'חדשות' }]
        : []),
      ...(wantShabbat
        ? [{ titleHe: `${PUBLIC_WEEKLY_SHABBAT.parashaHe} וזמני שבת`, href: '/shabbat', tagHe: 'שבת' }]
        : []),
    ].slice(0, 4),
  };
}

/** Map legacy ?subsite= query parameter to its new clean path (if public & allowed). */
export function mapLegacySubsiteToCleanPath(subsite: string): string | null {
  switch (subsite.trim().toLowerCase()) {
    case 'forum':
    case 'sector51':
    case 'marketplace':
    case 'tips':
    case 'ask':
    case 'meme':
    case 'stage':
      return '/forum';
    case 'news':
      return '/news';
    case 'nightlife':
      return '/nightlife';
    case 'partners':
      return '/travel';
    default:
      return null;
  }
}
