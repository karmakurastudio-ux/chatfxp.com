export interface SeoSubsiteMeta {
  id:
    | 'forum'
    | 'jobs'
    | 'partners'
    | 'nightlife'
    | 'proud'
    | 'girls'
    | 'marketplace'
    | 'dating'
    | 'shlish'
    | 'babylee'
    | 'tips'
    | 'ask'
    | 'news'
    | 'meme'
    | 'stage'
    | 'schoolsux'
    | 'hevre'
    | 'mekusharim'
    | 'sector51';
  subdomain: string;
  pageTitle: string;
  metaDescription: string;
  priority: string;
  changefreq: 'always' | 'hourly' | 'daily';
}

export interface SeoArticleEntry {
  id: string;
  subsite: 'forum' | 'jobs' | 'partners' | 'nightlife' | 'proud' | 'marketplace' | 'tips' | 'ask' | 'meme' | 'stage' | 'schoolsux' | 'hevre' | 'mekusharim' | 'sector51';
  category: string;
  title: string;
  summary: string;
  publishedHoursAgo: number;
}

export const SEO_SUBSITES: readonly SeoSubsiteMeta[] = [
  {
    id: 'forum',
    subdomain: 'forum.chatfxp.com',
    pageTitle: 'פורומים, דיונים, תיכון, צבא ומוטוריקה | chatfxp.com',
    metaDescription:
      'הצטרפו לדיונים חמים בתיכון ובגרויות, צבא ומלש"בים, מוטוריקה ורכב, סקופים, טכנולוגיה וקריירה בקהילת chatfxp.com.',
    priority: '1.0',
    changefreq: 'hourly',
  },
  {
    id: 'jobs',
    subdomain: 'jobs.chatfxp.com',
    pageTitle: 'דרושים, עבודה לנוער 14-18, חיילים ומחפשי עבודה | jobs.chatfxp.com',
    metaDescription:
      'לוח משרות ו-Wanted בישראל: מגייסים מפרסמים משרות לנוער, חיילים וצעירים ומשתמשים מפרסמים פרופיל מחפש עבודה.',
    priority: '0.9',
    changefreq: 'hourly',
  },
  {
    id: 'partners',
    subdomain: 'partners.chatfxp.com',
    pageTitle: 'שותפים לטיולים בארץ ובחו"ל — תאילנד, דרום אמריקה וישראל | partners.chatfxp.com',
    metaDescription:
      'מצאו שותפים לטיול הגדול אחרי צבא לתאילנד, דרום אמריקה ואירופה או לטיולי סופ"ש בישראל.',
    priority: '0.9',
    changefreq: 'hourly',
  },
  {
    id: 'nightlife',
    subdomain: 'nightlife.chatfxp.com',
    pageTitle: 'חיי לילה וגלריות צלמים ממועדוני ישראל ותאילנד | nightlife.chatfxp.com',
    metaDescription:
      'הפקות וגלריות צילום ממועדונים ומסיבות בתל אביב, חיפה, אילת, קופנגן ובנגקוק + ארכיון לילה ישראלי נוסטלגי.',
    priority: '0.9',
    changefreq: 'hourly',
  },
  {
    id: 'proud',
    subdomain: 'proud.chatfxp.com',
    pageTitle: 'גאווה — קהילת הלהט"ב, נוער גאה ואירועים | proud.chatfxp.com',
    metaDescription:
      'קהילת הלהט"ב של chatfxp.com: נוער גאה, חיילים, היכרויות, אירועי גאווה ומרחב ייעוץ תומך ובטוח.',
    priority: '0.8',
    changefreq: 'hourly',
  },
  {
    id: 'girls',
    subdomain: 'girls.chatfxp.com',
    pageTitle: 'בנות בלבד — קהילה סגורה לנשים ונערות | girls.chatfxp.com',
    metaDescription:
      'קהילת הבנות הסגורה והמאומתת של chatfxp.com — גישה לנשים ולמנהלות מערכת בלבד.',
    priority: '0.7',
    changefreq: 'daily',
  },
  {
    id: 'marketplace',
    subdomain: 'marketplace.chatfxp.com',
    pageTitle: 'לוח יד שנייה, נדל"ן ודילים | marketplace.chatfxp.com',
    metaDescription:
      'קנו ומכרו דירות, מחשבים, סמארטפונים ורכבים לפי מיקום GPS עם הודעה ישירה למוכר בלוח chatfxp.',
    priority: '0.9',
    changefreq: 'hourly',
  },
  {
    id: 'dating',
    subdomain: 'dating.chatfxp.com',
    pageTitle: 'היכרויות וחברים קרובים לפי עניין | dating.chatfxp.com',
    metaDescription:
      'הכירו אנשים חדשים באזור שלכם בישראל לפי קרבת GPS, התאמת תחומי עניין וצ׳אט ישיר בזמן אמת.',
    priority: '0.8',
    changefreq: 'daily',
  },
  {
    id: 'shlish',
    subdomain: 'shlish.chatfxp.com',
    pageTitle: 'שליש — היכרויות למגזר הדתי והמסורתי | shlish.chatfxp.com',
    metaDescription:
      'היכרויות רציניות למגזר הדתי-לאומי, התורני והמסורתי בישראל עם התאמת ערכים, שבת, כשרות ושיחה מכבדת.',
    priority: '0.8',
    changefreq: 'daily',
  },
  {
    id: 'babylee',
    subdomain: 'babylee.chatfxp.com',
    pageTitle: 'בייבילי — הורות משותפת ושותפות למשפחה | babylee.chatfxp.com',
    metaDescription:
      'קהילת הורות משותפת בישראל: מצאו שותפים ושותפות להבאת ילד לעולם לפי חזון הורי, אזור מגורים ותיאום ציפיות.',
    priority: '0.8',
    changefreq: 'daily',
  },
  {
    id: 'tips',
    subdomain: 'tips.chatfxp.com',
    pageTitle: 'טיפים, מדריכים ופרחי קהילה | tips.chatfxp.com',
    metaDescription:
      'קבלו עצות קצרות, מדריכי צרכנות, טיפים ללימודים וטכנולוגיה ודרגו תשובות מועילות בקהילת chatfxp.',
    priority: '0.9',
    changefreq: 'hourly',
  },
  {
    id: 'ask',
    subdomain: 'ask.chatfxp.com',
    pageTitle: 'שאל את הקהילה וסקרי ייעוץ | ask.chatfxp.com',
    metaDescription:
      'התייעצו באופן אנונימי או גלוי על זוגיות, קריירה, לימודים וכסף והצביעו בסקרי קהילה אמיתיים.',
    priority: '0.9',
    changefreq: 'hourly',
  },
  {
    id: 'news',
    subdomain: 'news.chatfxp.com',
    pageTitle: 'חדשות RSS חיות, מכ"ם טיסות וים וסורק אבטחה | news.chatfxp.com',
    metaDescription:
      'מבזקי חדשות וכלכלה בזמן אמת מישראל לצד מעקב טיסות ואוניות, מזג אוויר, מט"ח, דלק, בדיקת IP וסורק קישורים.',
    priority: '0.9',
    changefreq: 'always',
  },
  {
    id: 'meme',
    subdomain: 'meme.chatfxp.com',
    pageTitle: 'מימים והומור ישראלי | meme.chatfxp.com',
    metaDescription:
      'המימים הכי מצחיקים בעברית על הייטק, גיימינג ויומיום בישראל עם הצבעות ותגובות בזמן אמת.',
    priority: '0.8',
    changefreq: 'hourly',
  },
  {
    id: 'stage',
    subdomain: 'stage.chatfxp.com',
    pageTitle: 'במה · ספרות, שירה, סיפורים ובמה אישית מהלב | stage.chatfxp.com',
    metaDescription:
      'מרחב ספרותי ליוצרים ב-stage.chatfxp.com: שירים, פואמות, סיפורים קצרים, פרקי ספרים, משוב עמיתים, המלצות מהלב ובמה אישית בסגנון MySpace.',
    priority: '0.9',
    changefreq: 'hourly',
  },
  {
    id: 'schoolsux',
    subdomain: 'schoolsux.chatfxp.com',
    pageTitle: 'סקולסאקס · סיכומים לבגרות, יומני קריאה ועבודות תלמידים | schoolsux.chatfxp.com',
    metaDescription:
      'סיכומים לבגרויות, יומני קריאה (Book Reports), כרטיסיות שינון ועבודות שכתבו תלמידים ותיכוניסטים בשיתוף חופשי ב-schoolsux.chatfxp.com.',
    priority: '0.9',
    changefreq: 'hourly',
  },
  {
    id: 'hevre',
    subdomain: 'hevre.chatfxp.com',
    pageTitle: 'חבר׳ה · חברים מהתיכון, האוניברסיטה ומחזורי גיוס | hevre.chatfxp.com',
    metaDescription:
      'מצאו ושמרו חברים מהתיכון, מהאוניברסיטה ומהיחידה ב-hevre.chatfxp.com — לוח מחזורים, ספרי מחזור ומפגשי בוגרים.',
    priority: '0.9',
    changefreq: 'hourly',
  },
  {
    id: 'mekusharim',
    subdomain: 'mekusharim.chatfxp.com',
    pageTitle: 'מקושרים · מקדמים, דילים לאוכל ומוצרים וקהל מעריצים | mekusharim.chatfxp.com',
    metaDescription:
      'זירת קידום למקדמים, מסעדות, מותגים וקהל מעריצים בהשראת mekusharim.co.il — קופונים, השקות וקהילות אוהדים.',
    priority: '0.9',
    changefreq: 'hourly',
  },
  {
    id: 'sector51',
    subdomain: 'sector51.chatfxp.com',
    pageTitle: 'סקטור 51 · חומרה, KSP & Ivory, מחשבי AI לוקאליים ושוק מחירי GPU | sector51.chatfxp.com',
    metaDescription:
      'המלצות מפרטים למחשב AI לוקאלי, אוזניות, סאונד ומעקב שוק מחירי כרטיסי מסך עם השוואת מוצרים חדשים ב-KSP ו-Ivory.',
    priority: '0.9',
    changefreq: 'hourly',
  },
];

export const SEO_ARTICLE_ENTRIES: readonly SeoArticleEntry[] = [
  {
    id: 'article-forum-bagrut-581',
    subsite: 'forum',
    category: 'תיכון ובגרויות',
    title: 'שאלון 581 במתמטיקה 5 יח"ל: איך מתכננים מרתון פתרון בגרויות בחודש האחרון?',
    summary: 'תוכנית עבודה מסודרת לתלמידי י"א-י"ב על חדו"א, גאומטריה והסתברות בלי להישבר לפני המגן.',
    publishedHoursAgo: 1,
  },
  {
    id: 'article-forum-idf-gamma-8200',
    subsite: 'forum',
    category: 'צבא ומלש"בים',
    title: 'מלש"בים 2026: מה באמת שואלים במיון גאמא-סייבר ואיך מתכוננים לראיון האישי?',
    summary: 'טיפים מבוגרי מיונים על בניית פרויקט אישי, הכנה לצו ראשון ודפ"ר 90 ושילוב לימודי תיכון.',
    publishedHoursAgo: 2,
  },
  {
    id: 'article-forum-idf-sayerot',
    subsite: 'forum',
    category: 'צבא ומלש"בים',
    title: 'הכנה ליום סיירות וגיבוש מטכ"ל/שייטת: תוכנית כושר של 12 שבועות בלי פציעות',
    summary: 'חלוקת אימוני ריצה בחול, ספרינטים, תזונה ושינה למלש"בים שמתאמנים לגיוס קרבי.',
    publishedHoursAgo: 4,
  },
  {
    id: 'article-forum-debate-ai-juniors',
    subsite: 'forum',
    category: 'דיונים וויכוחים',
    title: 'ויכוח פתוח: האם כלי AI מחסלים את משרות הג׳וניורים או פשוט משנים מה שצריך ללמוד?',
    summary: 'דיון סוער בין מפתחים ותיקים לסטודנטים למדעי המחשב על עתיד שוק העבודה בישראל.',
    publishedHoursAgo: 3,
  },
  {
    id: 'article-forum-motors-sport-il',
    subsite: 'forum',
    category: 'מוטוריקה ורכב',
    title: 'מבחן נהיגה בכביש הצפון: רכב ספורט קופה קלאסי מול חשמלית עם 500 כ"ס — מה מרגש יותר?',
    summary: 'השוואת תחושת הגה, עלויות תחזוקה, ביטוח וטסטים בישראל לחובבי הגה ומוטוריקה.',
    publishedHoursAgo: 2,
  },
  {
    id: 'article-forum-motors-a1-moto',
    subsite: 'forum',
    category: 'מוטוריקה ורכב',
    title: 'מדריך אופנוע ראשון לרישיון A1 בישראל: ביטוח חובה, מיגון חובה והשוואת דגמים',
    summary: 'כל מה שרוכב חדש צריך לדעת על עלויות ביטוח, טיפולים שוטפים ובחירת כלי אמין ליומיום.',
    publishedHoursAgo: 7,
  },
  {
    id: 'article-forum-scoop-5g-sa',
    subsite: 'forum',
    category: 'סקופים וחדשות',
    title: 'סקופ תקשורת: בדיקת שטח ראשונה לרשתות 5G SA עצמאיות בישראל — מהירות העלאה וזמן תגובה',
    summary: 'תוצאות מדידה מוקדמות מתל אביב, חיפה וירושלים והשפעה צפויה על מחירי חבילות הסלולר.',
    publishedHoursAgo: 1,
  },
  {
    id: 'article-forum-debate-transit',
    subsite: 'forum',
    category: 'דיונים וויכוחים',
    title: 'דיון השבוע: אגרת גודש בכניסה לגוש דן — פתרון אמיתי לפקקים או מס נוסף על העובדים?',
    summary: 'האם קודם צריך להשלים את המטרו והרכבת הקלה או שאגרת גודש תפנה מיד את איילון?',
    publishedHoursAgo: 5,
  },
  {
    id: 'article-forum-pc-2026',
    subsite: 'forum',
    category: 'טכנולוגיה וגיימינג',
    title: 'מפרט מחשב מומלץ ל-2026 בתקציב 5,500 ש"ח — מדריך והשוואת חלקים',
    summary: 'השוואת מעבדים, כרטיסי מסך וזיכרון DDR5 לגיימינג ב-1440p ועבודה יומיומית בתקציב מאוזן.',
    publishedHoursAgo: 6,
  },
  {
    id: 'article-forum-cloudflare-sso',
    subsite: 'forum',
    category: 'תכנות ורשת',
    title: 'ארכיטקטורת Cloudflare Workers לתת-דומיינים עם כניסת Google אחת',
    summary: 'איך מנתבים את כל תת-הדומיינים לאפליקציה אחת מהירה עם ביצועי קצה גבוהים ואבטחת Firestore.',
    publishedHoursAgo: 8,
  },
  {
    id: 'article-forum-fiber-israel',
    subsite: 'forum',
    category: 'תכנות ורשת',
    title: 'בדיקת סיבים אופטיים בישראל 2026: ניתוב לגיימינג, פינג לאירופה וראוטר פרטי',
    summary: 'מדידות אמיתיות של חברי הקהילה בשרתי פרנקפורט ולונדון ואיך לחבר מתאם סיב פרטי בלי לשלם שכירות.',
    publishedHoursAgo: 10,
  },
  {
    id: 'article-forum-hitech-salary',
    subsite: 'forum',
    category: 'כסף וקריירה',
    title: 'שוק ההייטק הישראלי ב-2026: איך מכינים פורטפוליו שבאמת מביא ראיונות',
    summary: 'תובנות של מפתחים ומגייסים מתל אביב על פרויקטי קוד פתוח, קורות חיים ממוקדים ומשא ומתן על שכר.',
    publishedHoursAgo: 14,
  },
  {
    id: 'article-forum-ev-charging',
    subsite: 'forum',
    category: 'מוטוריקה ורכב',
    title: 'שנה עם רכב חשמלי בישראל: עלויות טעינה ביתית, ביטוח ותחזוקה אמיתית',
    summary: 'פירוט מלא בשקלים אחרי 22,000 קילומטר, כולל עמדת טעינה בבניין משותף וטיולים לאילת ולגולן.',
    publishedHoursAgo: 19,
  },
  {
    id: 'article-market-tlv-bauhaus',
    subsite: 'marketplace',
    category: 'נדל"ן',
    title: 'דירת 3 חדרים משופצת בבניין באוהאוס עם מרפסת שמש — לב תל אביב',
    summary: 'דירה מוארת ללא תיווך, תקרות גבוהות ומטבח חדש בקרבת שדרות רוטשילד. זמינה לכניסה מיידית.',
    publishedHoursAgo: 2,
  },
  {
    id: 'article-market-workstation',
    subsite: 'marketplace',
    category: 'אלקטרוניקה',
    title: 'עמדת עבודה שלמה: מקלדת מכנית אלחוטית + מסך 4K IPS 27 אינץ׳',
    summary: 'שמור כחדש כולל אריזות מקוריות ואחריות יבואן, איסוף מרמת גן או משלוח באזור המרכז.',
    publishedHoursAgo: 5,
  },
  {
    id: 'article-market-ebike-haifa',
    subsite: 'marketplace',
    category: 'רכב',
    title: 'אופניים חשמליים מתקפלים סוללת 48V עם בלמים הידראוליים — חיפה',
    summary: 'מתאימים במיוחד לעליות של חיפה ולנסיעה ברכבת. טווח 55 ק"מ בטעינה אחת, כולל מנעול U כבד.',
    publishedHoursAgo: 14,
  },
  {
    id: 'article-market-coffee-setup',
    subsite: 'marketplace',
    category: 'בית וגינה',
    title: 'מכונת אספרסו ידנית + מטחנת קפה קונית שמורה בקנאות — הרצליה',
    summary: 'סט קפה ביתי מלא לחובבי אספרסו, עברה ניקוי אבנית מסודר ומגיעה עם ידית נייקד וטמפר מכויל.',
    publishedHoursAgo: 26,
  },
  {
    id: 'article-tips-phishing-check',
    subsite: 'tips',
    category: 'צרכנות',
    title: 'מדריך בטיחות ברשת: 5 בדיקות לפני שמזינים אשראי באתר קניות חדש',
    summary: 'איך מזהים אתר פישינג תוך 20 שניות בעזרת סורק ה-DNS והדומיינים ב-news.chatfxp.com.',
    publishedHoursAgo: 2,
  },
  {
    id: 'article-tips-study-50-10',
    subsite: 'tips',
    category: 'לימודים',
    title: 'שיטת 50/10 ללמידה למבחני סמסטר, בגרויות ופסיכומטרי בלי להישחק',
    summary: 'חלוקת זמן מעשית שמשלבת פתרון מבחני עבר עם הפסקות פעילות לשיפור זיכרון וריכוז.',
    publishedHoursAgo: 8,
  },
  {
    id: 'article-tips-supermarket-save',
    subsite: 'tips',
    category: 'צרכנות',
    title: 'איך חתכנו 700 ש"ח בחודש מסל הקניות המשפחתי בלי לוותר על איכות',
    summary: 'השוואת מחיר ל-100 גרם, תכנון תפריט שבועי קצר ושימוש נכון ברשימת קניות משותפת.',
    publishedHoursAgo: 16,
  },
  {
    id: 'article-tips-battery-health',
    subsite: 'tips',
    category: 'טכנולוגיה',
    title: 'שמירה על בריאות סוללת הלפטופ והסמארטפון: מיתוסים מול עובדות',
    summary: 'למה הגבלת טעינה ל-80% בשולחן העבודה מכפילה את חיי הסוללה ומה באמת שוחק אותה.',
    publishedHoursAgo: 31,
  },
  {
    id: 'article-ask-salary-vs-hybrid',
    subsite: 'ask',
    category: 'קריירה ולימודים',
    title: 'הצעת עבודה עם שכר גבוה ב-25% אבל 5 ימים במשרד — הייתם עוברים?',
    summary: 'דילמה קלאסית בין חיסכון מהיר יותר לדירה לבין איכות חיים וזמן נסיעות יומי.',
    publishedHoursAgo: 4,
  },
  {
    id: 'article-ask-prearmy-gap-year',
    subsite: 'ask',
    category: 'קריירה ולימודים',
    title: 'לפני גיוס: לצאת למכינה קדם-צבאית או שנת שירות או להתגייס ישר באוגוסט?',
    summary: 'תלמיד י"ב מתלבט אם לדחות גיוס בשנה לטובת מכינה או להתחיל ישר את המסלול הצבאי.',
    publishedHoursAgo: 3,
  },
  {
    id: 'article-ask-rent-vs-buy',
    subsite: 'ask',
    category: 'כסף והחלטות',
    title: 'להמשיך לשכור במרכז ולהשקיע במדד או לקנות דירה ראשונה בפריפריה?',
    summary: 'זוג בני 29 עם הון עצמי של 450 אלף ש"ח מתלבט בין משכנתא לשוק ההון — הצביעו והגיבו.',
    publishedHoursAgo: 12,
  },
  {
    id: 'article-ask-friends-trip',
    subsite: 'ask',
    category: 'משפחה וחברים',
    title: 'איך קובעים תקציב הוגן לטיול חברים בחו"ל כשלכל אחד יכולת כלכלית שונה?',
    summary: 'רוצים לצאת 6 חברים לאירופה בסתיו בלי שאף אחד ירגיש לא בנוח עם עלויות המלון והמסעדות.',
    publishedHoursAgo: 22,
  },
  {
    id: 'article-ask-dating-first-meet',
    subsite: 'ask',
    category: 'זוגיות',
    title: 'דייט ראשון אחרי שיחה מעולה בצ׳אט: קפה קליל בטיילת או בר שכונתי?',
    summary: 'מה עובד הכי טוב כדי לשבור את הקרח בלי לחץ מיותר? בואו להצביע בסקר הקהילה.',
    publishedHoursAgo: 35,
  },
  {
    id: 'article-meme-css-night',
    subsite: 'meme',
    category: 'הייטק',
    title: 'כששינית שורה אחת ב-CSS בשעה 01:40 בלילה ופתאום כל האתר עבר לשמאל',
    summary: 'הרגעים שכל מפתח פרונטאנד בעברית ו-RTL מכיר מקרוב מדי.',
    publishedHoursAgo: 1,
  },
  {
    id: 'article-meme-telaviv-rent',
    subsite: 'meme',
    category: 'יומיום בישראל',
    title: 'מודעת דירה "משופצת אדריכלית": חלון שפונה למזגן של השכן ומרפסת לעציץ אחד',
    summary: 'קומדיית הנדל"ן של המרכז בגרסת קהילת chatfxp.',
    publishedHoursAgo: 9,
  },
  {
    id: 'article-meme-friday-deploy',
    subsite: 'meme',
    category: 'הייטק',
    title: 'המבט של ראש הצוות כשמישהו מציע "רק פוש קטן לפרודקשן" בחמישי ב-16:55',
    summary: 'כלל הברזל של הפיתוח הישראלי לפני שבת.',
    publishedHoursAgo: 20,
  },
];

export interface SeoPhotoEntry {
  path: string;
  subsite: SeoSubsiteMeta['id'];
  title: string;
  caption: string;
  geoLocation?: string;
}

export const SEO_IMAGE_CATALOG: readonly SeoPhotoEntry[] = [
  {
    path: '/images/portal_hero_tech.jpg',
    subsite: 'forum',
    title: 'פורום טכנולוגיה, תיכון, צבא ודיונים בישראל — chatfxp.com',
    caption: 'עמדת עבודה וטכנולוגיה מתקדמת בקהילת הפורומים והדיונים הישראלית chatfxp.com',
    geoLocation: 'תל אביב, ישראל',
  },
  {
    path: '/images/motors_coastal_road.jpg',
    subsite: 'forum',
    title: 'מוטוריקה, רכב ספורט ונסיעה בכביש החוף בישראל',
    caption: 'קהילת המוטוריקה והרכב של chatfxp.com — מבחני נהיגה, אופנועים וחשמליות בישראל',
    geoLocation: 'ישראל',
  },
  {
    path: '/images/market_apartment_tlv.jpg',
    subsite: 'marketplace',
    title: 'דירת 3 חדרים משופצת בתל אביב — לוח נדל"ן ויד שנייה chatfxp',
    caption: 'מודעות נדל"ן, דירות, מחשבים ויד שנייה ישירות מחברי קהילת marketplace.chatfxp.com',
    geoLocation: 'תל אביב, ישראל',
  },
  {
    path: '/images/nightlife_tlv_club.jpg',
    subsite: 'nightlife',
    title: 'חיי לילה ומועדונים בתל אביב — גלריית צלמים nightlife.chatfxp.com',
    caption: 'צילומי לילה מהפקות, מועדונים ומסיבות בתל אביב, חיפה ואילת',
    geoLocation: 'תל אביב, ישראל',
  },
  {
    path: '/images/nightlife_bangkok_rooftop.jpg',
    subsite: 'nightlife',
    title: 'רופטופ וחיי לילה בבנגקוק — ישראלים בתאילנד nightlife.chatfxp.com',
    caption: 'ברי גג, מוזיקה אלקטרונית והפקות לילה בבנגקוק למטיילים ישראלים',
    geoLocation: 'בנגקוק, תאילנד',
  },
  {
    path: '/images/nightlife_thailand_fullmoon.jpg',
    subsite: 'nightlife',
    title: 'מסיבת פול מון בקופנגן תאילנד — גלריית nightlife.chatfxp.com',
    caption: 'אווירת מסיבות החוף והפול מון של ישראלים בקופנגן ובאיי תאילנד',
    geoLocation: 'קופנגן, תאילנד',
  },
  {
    path: '/images/partners_thailand_beach.jpg',
    subsite: 'partners',
    title: 'שותפים לטיול הגדול בתאילנד ובחופים — partners.chatfxp.com',
    caption: 'מציאת שותפים לטיולים אחרי צבא בתאילנד, דרום אמריקה ואירופה',
    geoLocation: 'תאילנד',
  },
  {
    path: '/images/proud_telaviv_pride.jpg',
    subsite: 'proud',
    title: 'קהילת הגאווה ואירועי תל אביב — proud.chatfxp.com',
    caption: 'אירועי גאווה, מוזיקה, קהילת נוער גאה ומרחב בטוח ב-proud.chatfxp.com',
    geoLocation: 'תל אביב, ישראל',
  },
  {
    path: '/images/meme_cat_coder.jpg',
    subsite: 'meme',
    title: 'מימים על הייטק, תכנות והומור ישראלי — meme.chatfxp.com',
    caption: 'אוסף המימים הכי מצחיקים בעברית על פיתוח, CSS ויומיום בישראל',
    geoLocation: 'ישראל',
  },
];

export function getSeoImagesForSubsite(subsite: SeoSubsiteMeta['id']): readonly SeoPhotoEntry[] {
  const matched = SEO_IMAGE_CATALOG.filter((img) => img.subsite === subsite);
  return matched.length > 0 ? matched : [SEO_IMAGE_CATALOG[0]];
}

