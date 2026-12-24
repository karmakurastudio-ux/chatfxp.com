/**
 * Shared public homepage data for `/` (server-rendered & client-hydrated identically).
 * Strictly excludes: member counts, generated profiles, dating, private profiles, and content by minors.
 */

export interface PublicHomeSection {
  id: string;
  titleHe: string;
  descriptionHe: string;
  href: string;
  tagHe: string;
}

export interface ApprovedPublicPost {
  id: string;
  sectionId: string;
  sectionTitleHe: string;
  titleHe: string;
  excerptHe: string;
  bodyHe: string;
  href: string;
  publishedDateHe: string;
}

export const PUBLIC_HOME_META = {
  title: 'פורומים וצ׳אט חי בעברית | chatfxp',
  description:
    'הצטרפו לשיחות חיות, פורומים פעילים, לוח יד שנייה, טיפים וקהילות מקומיות בעברית — קהילה ישראלית עצמאית בזמן אמת ב-chatfxp.',
  canonicalPath: '/',
  h1: 'פורומים וצ׳אט חי בעברית — הקהילה הישראלית העצמאית',
  explanation:
    'chatfxp הוא פורטל קהילות ישראלי עצמאי בעברית לדיונים מקצועיים, שיחות חיות, חומרה ומחשבים, לוח יד שנייה, טיפים ושאלות יומיומיות — במקום אחד, פתוח ונוח לקריאה.',
} as const;

export const PUBLIC_HOME_SECTIONS: readonly PublicHomeSection[] = [
  {
    id: 'forum',
    titleHe: 'פורומים ודיונים',
    descriptionHe: 'שאלות, המלצות, הייטק, מוטוריקה, תקשורת ודיונים פתוחים בעברית.',
    href: '/?subsite=forum',
    tagHe: 'דיונים',
  },
  {
    id: 'sector51',
    titleHe: 'חומרה, מחשבים וגיימינג',
    descriptionHe: 'בניית מפרטי מחשב, השוואת כרטיסי מסך, אוזניות וציוד היקפי.',
    href: '/?subsite=sector51',
    tagHe: 'חומרה',
  },
  {
    id: 'marketplace',
    titleHe: 'לוח יד שנייה ונדל״ן',
    descriptionHe: 'מודעות ישירות בין חברים לדירות, מחשבים, סמארטפונים וציוד ביתי.',
    href: '/?subsite=marketplace',
    tagHe: 'לוח',
  },
  {
    id: 'ask',
    titleHe: 'שאל את הקהילה וייעוץ',
    descriptionHe: 'התייעצויות על קריירה, שכירות, צרכנות והחלטות יומיומיות.',
    href: '/?subsite=ask',
    tagHe: 'ייעוץ',
  },
  {
    id: 'tips',
    titleHe: 'טיפים ומדריכים',
    descriptionHe: 'מדריכים קצרים לצרכנות חכמה, בטיחות ברשת וייעול יומיומי.',
    href: '/?subsite=tips',
    tagHe: 'מדריכים',
  },
  {
    id: 'news',
    titleHe: 'חדשות, כלכלה וטכנולוגיה',
    descriptionHe: 'קישורים למבזקי RSS ממקורות ישראליים מובילים לצד דיון קהילתי.',
    href: '/?subsite=news',
    tagHe: 'עדכונים',
  },
  {
    id: 'stage',
    titleHe: 'במה, שירה וספרות',
    descriptionHe: 'סיפורים קצרים, שירים מקוריים, ביקורות ספרים ומשוב ליוצרים.',
    href: '/?subsite=stage',
    tagHe: 'יצירה',
  },
  {
    id: 'nightlife',
    titleHe: 'חיי לילה ואירועים',
    descriptionHe: 'המלצות לברים, הופעות, מסיבות ובילויים בתל אביב, חיפה וירושלים.',
    href: '/?subsite=nightlife',
    tagHe: 'תרבות',
  },
  {
    id: 'partners',
    titleHe: 'שותפים לטיולים בארץ ובחו״ל',
    descriptionHe: 'תכנון מסלולים, המלצות טיסה ומציאת שותפים לטיולים בעולם.',
    href: '/?subsite=partners',
    tagHe: 'טיולים',
  },
  {
    id: 'meme',
    titleHe: 'מימים והומור ישראלי',
    descriptionHe: 'קצת הפוגה קלילה על הייטק, דירות במרכז ויומיום בישראל.',
    href: '/?subsite=meme',
    tagHe: 'הומור',
  },
];

export const APPROVED_PUBLIC_POSTS: readonly ApprovedPublicPost[] = [
  {
    id: 'article-forum-pc-2026',
    sectionId: 'sector51',
    sectionTitleHe: 'חומרה, מחשבים וגיימינג',
    titleHe: 'מפרט מחשב מומלץ ל-2026 בתקציב 5,500 ש״ח — השוואת חלקים',
    excerptHe:
      'השוואת מעבדים, כרטיסי מסך וזיכרון DDR5 לגיימינג ב-1440p ועבודה יומיומית בתקציב מאוזן ללא צווארי בקבוק.',
    bodyHe:
      'כשבונים מחשב בתקציב ביניים בישראל, כדאי לחלק כ-40% מהתקציב לכרטיס המסך, לבחור ספק כוח איכותי בתקן Gold ולוח אם עם שני חריצי M.2 לשדרוג עתידי. מומלץ להשוות מחירים מול מלאי זמין בארץ לפני הזמנה ולבדוק תנאי אחריות יבואן רשמי.',
    href: '/?subsite=sector51&article=article-forum-pc-2026',
    publishedDateHe: 'מדריך מאושר · חומרה',
  },
  {
    id: 'article-forum-fiber-israel',
    sectionId: 'forum',
    sectionTitleHe: 'פורומים ודיונים',
    titleHe: 'בדיקת סיבים אופטיים בישראל: פינג לאירופה וחיבור ראוטר פרטי',
    excerptHe:
      'איך בוחרים מתאם סיב מאושר, מורידים עלויות שכירות חודשית ומשפרים יציבות חיבור לגיימינג ועבודה מרחוק.',
    bodyHe:
      'לפני שמחליפים את הנתב של הספקית בנתב פרטי, חשוב לבדוק אם התשתית בבית היא GPON או P2P ולוודא שממיר הסיב מאושר אצל הספק. הגדרת Wi-Fi 6E בערוץ פנוי וחיבור קווי לעמדת העבודה חוסכים רוב תקלות הפינג והניתוקים.',
    href: '/?subsite=forum&article=article-forum-fiber-israel',
    publishedDateHe: 'דיון מאושר · רשת ותקשורת',
  },
  {
    id: 'article-tips-phishing-check',
    sectionId: 'tips',
    sectionTitleHe: 'טיפים ומדריכים',
    titleHe: 'מדריך בטיחות ברשת: 5 בדיקות לפני שמזינים אשראי באתר קניות חדש',
    excerptHe:
      'איך מזהים חנות מתחזה תוך חצי דקה: בדיקת דומיין, פרטי עסק מלאים, תנאי ביטול ואמצעי תשלום בטוחים.',
    bodyHe:
      'בדקו תמיד שהכתובת בסרגל הדפדפן תואמת בדיוק לשם המותג, חפשו פרטי יצירת קשר אמיתיים ומדיניות החזרות ברורה, והעדיפו תשלום עם הגנת קונה או כרטיס נטען באתרים חדשים שאינכם מכירים.',
    href: '/?subsite=tips&article=article-tips-phishing-check',
    publishedDateHe: 'מדריך מאושר · בטיחות וצרכנות',
  },
  {
    id: 'article-market-workstation',
    sectionId: 'marketplace',
    sectionTitleHe: 'לוח יד שנייה ונדל״ן',
    titleHe: 'עמדת עבודה שלמה יד שנייה: מסך 4K IPS 27 אינץ׳ + מקלדת מכנית אלחוטית',
    excerptHe:
      'ציוד שמור במצב מצוין כולל אריזות מקוריות ואחריות יבואן, לאיסוף מאזור המרכז.',
    bodyHe:
      'מודעת דוגמה מאושרת ללוח היד השנייה של chatfxp. בעסקאות יד שנייה מומלץ לבדוק את המוצר פיזית במפגש במקום ציבורי, לוודא תקינות מסך ופיקסלים ולבקש חשבונית מקורית.',
    href: '/?subsite=marketplace&article=article-market-workstation',
    publishedDateHe: 'מודעה מאושרת · אלקטרוניקה',
  },
  {
    id: 'article-ask-salary-vs-hybrid',
    sectionId: 'ask',
    sectionTitleHe: 'שאל את הקהילה וייעוץ',
    titleHe: 'הצעת עבודה עם שכר גבוה יותר מול עבודה היברידית — איך מחשבים את ההבדל?',
    excerptHe:
      'שיקלול אמיתי של זמני נסיעה, עלויות דלק ותחבורה ציבורית ואיזון בית-עבודה לפני קבלת החלטה.',
    bodyHe:
      'כאשר משווים שתי הצעות עבודה, כדאי לחשב את השכר השעתי האמיתי כולל שעות נסיעה הלוך וחזור, הוצאות חניה או רכבת וגמישות יומית — ולא להסתכל רק על שורת הברוטו.',
    href: '/?subsite=ask&article=article-ask-salary-vs-hybrid',
    publishedDateHe: 'דיון מאושר · קריירה',
  },
  {
    id: 'article-forum-ev-charging',
    sectionId: 'forum',
    sectionTitleHe: 'פורומים ודיונים',
    titleHe: 'שנה עם רכב חשמלי בישראל: עלויות טעינה ביתית, ביטוח ותחזוקה אמיתית',
    excerptHe:
      'פירוט מסודר של עלויות טעינה בבניין משותף, טיפולים שנתיים ותכנון נסיעות ארוכות לצפון ולאילת.',
    bodyHe:
      'עמדת טעינה ביתית מוזילה משמעותית את העלות לקילומטר לעומת טעינה ציבורית מהירה. לפני רכישה כדאי לבדוק מול ועד הבית חיבור ללוח הדירתי ולהשוות הצעות ביטוח מקיף ממספר חברות.',
    href: '/?subsite=forum&article=article-forum-ev-charging',
    publishedDateHe: 'סקירה מאושרת · מוטוריקה',
  },
];

export const PUBLIC_SECTION_IDS = new Set(PUBLIC_HOME_SECTIONS.map((s) => s.id));
