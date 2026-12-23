export type ExploreRoutePath = '/explore' | '/explore/features' | '/explore/technology';

export type ExperienceModePreviewId = 'secular' | 'traditional' | 'observant';

export interface ExploreVerticalCard {
  id: string;
  titleHe: string;
  titleEn: string;
  descriptionHe: string;
  descriptionEn: string;
  highlightsHe: string[];
  targetRoute: ExploreRoutePath;
  previewSectionId?: string;
  badgeHe: string;
}

export interface ExploreMetric {
  value: string;
  labelHe: string;
  labelEn: string;
}

export interface ExploreNewsFixture {
  id: string;
  sourceHe: string;
  categoryHe: string;
  headlineHe: string;
  timeAgoHe: string;
}

export interface ExploreMarketFixture {
  symbol: string;
  labelHe: string;
  value: string;
  changePct: string;
  positive: boolean;
}

export interface ExploreHoroscopeFixture {
  id: string;
  nameHe: string;
  nameEn: string;
  symbol: string;
  dates: string;
  elementHe: string;
  forecastHe: string;
  tipHe: string;
  energyScore: number;
}

export interface ExploreCommunityCircleFixture {
  id: string;
  type: 'hevruta' | 'yeshiva' | 'shidduchim';
  tagHe: string;
  titleHe: string;
  subtitleHe: string;
  descriptionHe: string;
  membersLabelHe: string;
  scheduleHe: string;
}

export interface ExploreExperienceModeFixture {
  id: ExperienceModePreviewId;
  labelHe: string;
  labelEn: string;
  summaryHe: string;
  visibleModulesHe: string[];
  homeEmphasisHe: string;
}

export interface ExploreTechLayer {
  id: string;
  categoryHe: string;
  categoryEn: string;
  titleHe: string;
  titleEn: string;
  summaryHe: string;
  summaryEn: string;
  specs: string[];
}

export interface ExploreFaqItem {
  questionHe: string;
  answerHe: string;
}

export const EXPLORE_METRICS: ExploreMetric[] = [
  { value: '12+', labelHe: 'מתחמי קהילה פעילים', labelEn: 'Active Community Verticals' },
  { value: '3', labelHe: 'מצבי חוויה מותאמים', labelEn: 'Adaptive Experience Tiers' },
  { value: '6', labelHe: 'שפות RTL ו-LTR', labelEn: 'RTL & LTR Languages' },
  { value: '150', labelHe: 'פרקי תהילים וסידור מונחה', labelEn: 'Psalms & Guided Siddur' },
];

export const EXPLORE_VERTICALS: ExploreVerticalCard[] = [
  {
    id: 'news-markets',
    titleHe: 'חדשות RSS ושווקים בזמן אמת',
    titleEn: 'Live Hebrew News RSS & Markets',
    descriptionHe:
      'אגרגציית מבזקים ממקורות מובילים בישראל, שערי מט״ח חיים ומדדי בורסה בממשק נקי ומהיר.',
    descriptionEn:
      'Real-time Hebrew RSS aggregation paired with live FX currency rates and market snapshots.',
    highlightsHe: ['מבזקי Google News RSS', 'שערי דולר/אירו מ-Frankfurter FX', 'מדדי ת״א-35, נאסד״ק וקריפטו'],
    targetRoute: '/explore/features',
    previewSectionId: 'preview-news',
    badgeHe: 'עדכון חי',
  },
  {
    id: 'horoscope',
    titleHe: 'הורוסקופ יומי ושנתי (12 מזלות)',
    titleEn: 'Daily & Yearly Hebrew Horoscope',
    descriptionHe:
      'תחזית יומית מפורטת לכל 12 המזלות, יסודות, מדדי אנרגיה והתאמות זוגיות וחבריות בעברית.',
    descriptionEn:
      'Daily and yearly forecasts across all 12 zodiac signs with elemental traits and compatibility.',
    highlightsHe: ['מעבר מהיר בין 12 מזלות', 'התאמה אישית ומדד יומי', 'כלי טארוט ומחשבון גימטריה'],
    targetRoute: '/explore/features',
    previewSectionId: 'preview-horoscope',
    badgeHe: 'יומי ושנתי',
  },
  {
    id: 'siddur-tehillim',
    titleHe: 'סידור, תהילים, עומר ומצפן ירושלים',
    titleEn: 'Guided Siddur, Tehillim & Zmanim',
    descriptionHe:
      'קורא תפילות בטיפוגרפיה מקראית (Frank Ruhl Libre) עם ניקוד מלא, קריינות עברית עמוקה והדגשת מילה-אחר-מילה.',
    descriptionEn:
      'Biblical serif Hebrew reader with full nikud, slow low-pitch Hebrew TTS, and word-by-word focus highlighting.',
    highlightsHe: ['נוסח אשכנז, ספרד ועדות המזרח', 'קריינות מונחית בקצב איטי/רגיל', 'עוזר ״העץ או האדמה?״ וזמני שבת'],
    targetRoute: '/explore/features',
    previewSectionId: 'preview-siddur',
    badgeHe: 'קריאה מונחית',
  },
  {
    id: 'hevruta-shidduchim',
    titleHe: 'חברותא, חוגי ישיבה ושידוכים ערכיים',
    titleEn: 'Hevruta Study, Yeshiva Circles & Shidduchim',
    descriptionHe:
      'קבוצות לימוד דף יומי ופרשת שבוע לצד מתחם היכרויות ושידוכים מכבד וממוקד ערכי משפחה.',
    descriptionEn:
      'Structured Torah study groups and respectful, values-oriented marriage-minded introductions.',
    highlightsHe: ['תיאום חברותא לפי נושא ושעה', 'דיוני פרשת השבוע בקהילה', 'היכרויות ממוקדות ערכים ללא רעש'],
    targetRoute: '/explore/features',
    previewSectionId: 'preview-circles',
    badgeHe: 'קהילה וערכים',
  },
  {
    id: 'forums-reels',
    titleHe: 'פורומים, רילס, לוח יד שנייה ומוזיקה',
    titleEn: 'Forums, Reels, Marketplace & Music',
    descriptionHe:
      'דיונים מדורגים, טוקבקים משורשרים, סקרים, סרטונים קצרים, המלצות חומרה ומתחם גיימינג ואתגרים.',
    descriptionEn:
      'Threaded Israeli forums, polls, short-form reels, hardware recommendations, and community games.',
    highlightsHe: ['טוקבקים משורשרים וסקרים חיים', 'רילס ונגן רקע חכם', 'ממשק נגיש ותמיכה ב-6 שפות'],
    targetRoute: '/explore/technology',
    badgeHe: 'הפורטל המלא',
  },
  {
    id: 'adaptive-modes',
    titleHe: '3 מצבי חוויה: חופשי, מסורתי ודתי',
    titleEn: '3-Tier Adaptive Experience Modes',
    descriptionHe:
      'כל משתמש בוחר את סגנון הפיד והמתחמים המועדפים עליו — מחוויית קהילה כללית ועד פורטל תורני ומסורתי.',
    descriptionEn:
      'Seamless switching between Secular, Traditional, and Observant community modes with tailored discovery.',
    highlightsHe: ['מצב כללי (Secular)', 'מצב מסורתי (Traditional)', 'מצב תורני-דתי (Observant)'],
    targetRoute: '/explore/features',
    previewSectionId: 'preview-modes',
    badgeHe: 'התאמה אישית',
  },
];

export const EXPLORE_NEWS_FIXTURES: ExploreNewsFixture[] = [
  {
    id: 'n1',
    sourceHe: 'מבזקי טכנולוגיה · RSS',
    categoryHe: 'הייטק וחדשנות',
    headlineHe: 'חברות ענן ישראליות מרחיבות פריסת שירותי Edge לקיצור זמני תגובה למובייל',
    timeAgoHe: 'תצוגה לדוגמה · היום',
  },
  {
    id: 'n2',
    sourceHe: 'כלכלה ושווקים · RSS',
    categoryHe: 'שוק ההון',
    headlineHe: 'מסחר ער במניות הטכנולוגיה בתל אביב לצד יציבות בשערי המט״ח המרכזיים',
    timeAgoHe: 'תצוגה לדוגמה · היום',
  },
  {
    id: 'n3',
    sourceHe: 'מזג אוויר ותעופה · RSS',
    categoryHe: 'ישראל והסביבה',
    headlineHe: 'תחזית נוחה ברוב אזורי הארץ ועדכוני עומס תנועה בנתב״ג לקראת סוף השבוע',
    timeAgoHe: 'תצוגה לדוגמה · היום',
  },
  {
    id: 'n4',
    sourceHe: 'תרבות וקהילה · RSS',
    categoryHe: 'קהילות ברשת',
    headlineHe: 'השיח הישראלי בפורומים מתמקד בבינה מלאכותית בעברית, גיימינג וכלים יומיים',
    timeAgoHe: 'תצוגה לדוגמה · היום',
  },
];

export const EXPLORE_MARKET_FIXTURES: ExploreMarketFixture[] = [
  { symbol: 'TA-35', labelHe: 'מדד ת״א 35', value: '2,418.6', changePct: '+0.84%', positive: true },
  { symbol: 'USD/ILS', labelHe: 'דולר יציג', value: '3.64 ₪', changePct: '-0.22%', positive: false },
  { symbol: 'EUR/ILS', labelHe: 'אירו יציג', value: '3.92 ₪', changePct: '+0.15%', positive: true },
  { symbol: 'NASDAQ', labelHe: 'נאסד״ק 100', value: '21,140', changePct: '+1.12%', positive: true },
];

export const EXPLORE_HOROSCOPE_FIXTURES: ExploreHoroscopeFixture[] = [
  {
    id: 'aries',
    nameHe: 'טלה',
    nameEn: 'Aries',
    symbol: '♈',
    dates: '21.3 – 19.4',
    elementHe: 'אש',
    forecastHe: 'יום מצוין ליוזמה מקצועית ולשיחה פתוחה שמקדמת רעיון שדחיתם השבוע.',
    tipHe: 'הקשיבו לפרט קטן בשיחת צהריים.',
    energyScore: 88,
  },
  {
    id: 'taurus',
    nameHe: 'שור',
    nameEn: 'Taurus',
    symbol: '♉',
    dates: '20.4 – 20.5',
    elementHe: 'אדמה',
    forecastHe: 'יציבות כלכלית וסידור משימות ביתיות מביאים תחושת שקט וביטחון מחודש.',
    tipHe: 'שמרו על קצב רגוע ואל תמהרו להתחייב.',
    energyScore: 81,
  },
  {
    id: 'gemini',
    nameHe: 'תאומים',
    nameEn: 'Gemini',
    symbol: '♊',
    dates: '21.5 – 20.6',
    elementHe: 'אוויר',
    forecastHe: 'תקשורת חדה מושכת אליכם שיתופי פעולה מפתיעים ומפגש חברתי מעורר השראה.',
    tipHe: 'רשמו את ההברקה הראשונה של הבוקר.',
    energyScore: 91,
  },
  {
    id: 'cancer',
    nameHe: 'סרטן',
    nameEn: 'Cancer',
    symbol: '♋',
    dates: '21.6 – 22.7',
    elementHe: 'מים',
    forecastHe: 'קרבה משפחתית ואינטואיציה חזקה עוזרות לכם לקבל החלטה נכונה בלב שלם.',
    tipHe: 'הקדישו זמן איכות לאדם קרוב.',
    energyScore: 84,
  },
  {
    id: 'leo',
    nameHe: 'אריה',
    nameEn: 'Leo',
    symbol: '♌',
    dates: '23.7 – 22.8',
    elementHe: 'אש',
    forecastHe: 'נוכחות טבעית וכריזמה פותחות דלתות בדיונים חשובים ומחזקות הערכה בסביבה.',
    tipHe: 'פרגנו לשותף והכפילו את ההשפעה.',
    energyScore: 93,
  },
  {
    id: 'virgo',
    nameHe: 'בתולה',
    nameEn: 'Virgo',
    symbol: '♍',
    dates: '23.8 – 22.9',
    elementHe: 'אדמה',
    forecastHe: 'דיוק ותכנון מסודר חוסכים זמן יקר ומביאים סגירה חלקה של משימה מורכבת.',
    tipHe: 'שחררו פרפקציוניזם מיותר בשעות הערב.',
    energyScore: 86,
  },
  {
    id: 'libra',
    nameHe: 'מאזניים',
    nameEn: 'Libra',
    symbol: '♎',
    dates: '23.9 – 22.10',
    elementHe: 'אוויר',
    forecastHe: 'איזון בין קריירה לחיים אישיים מחזיר הרמוניה ומבהיר ציפיות במערכת יחסים.',
    tipHe: 'בחרו בפתרון ההוגן גם אם הוא שקט.',
    energyScore: 85,
  },
  {
    id: 'scorpio',
    nameHe: 'עקרב',
    nameEn: 'Scorpio',
    symbol: '♏',
    dates: '23.10 – 21.11',
    elementHe: 'מים',
    forecastHe: 'מיקוד עמוק מאפשר לכם לפצח אתגר שנראה מסובך ולקבל תובנה אסטרטגית.',
    tipHe: 'סמכו על שיקול הדעת הפנימי שלכם.',
    energyScore: 89,
  },
  {
    id: 'sagittarius',
    nameHe: 'קשת',
    nameEn: 'Sagittarius',
    symbol: '♐',
    dates: '22.11 – 21.12',
    elementHe: 'אש',
    forecastHe: 'סקרנות ואופטימיות פותחות הזדמנות ללמידה חדשה, טיול קצר או היכרות מעניינת.',
    tipHe: 'שמרו מרחב להפתעה ספונטנית.',
    energyScore: 90,
  },
  {
    id: 'capricorn',
    nameHe: 'גדי',
    nameEn: 'Capricorn',
    symbol: '♑',
    dates: '22.12 – 19.1',
    elementHe: 'אדמה',
    forecastHe: 'התמדה שקטה מניבה תוצאות מדידות בעבודה ומחזקת את תחושת השליטה בלוח הזמנים.',
    tipHe: 'קחו הפסקה קצרה להתרעננות אחה״צ.',
    energyScore: 83,
  },
  {
    id: 'aquarius',
    nameHe: 'דלי',
    nameEn: 'Aquarius',
    symbol: '♒',
    dates: '20.1 – 18.2',
    elementHe: 'אוויר',
    forecastHe: 'חשיבה מקורית בולטת לטובה בשיח קבוצתי ומביאה תמיכה לרעיון טכנולוגי או חברתי.',
    tipHe: 'שתפו את החזון בשפה פשוטה ובהירה.',
    energyScore: 87,
  },
  {
    id: 'pisces',
    nameHe: 'דגים',
    nameEn: 'Pisces',
    symbol: '♓',
    dates: '19.2 – 20.3',
    elementHe: 'מים',
    forecastHe: 'יצירתיות ורגישות גבוהה מעניקות עומק מיוחד ליצירה, למוזיקה ולשיחות לב אל לב.',
    tipHe: 'הגדירו גבול בריא לשמירה על האנרגיה.',
    energyScore: 82,
  },
];

export const EXPLORE_SIDDUR_SAMPLE = {
  titleHe: 'מוֹדֶה אֲנִי — תצוגת קורא מונחה',
  nusachHe: 'עדות המזרח · Frank Ruhl Libre',
  whenToSayHe: 'נאמר מיד עם ההתעוררות בבוקר כהודיה על פתיחת היום.',
  words: [
    'מוֹדֶה',
    'אֲנִי',
    'לְפָנֶיךָ',
    'מֶלֶךְ',
    'חַי',
    'וְקַיָּם,',
    'שֶׁהֶחֱזַרְתָּ',
    'בִּי',
    'נִשְׁמָתִי',
    'בְּחֶמְלָה,',
    'רַבָּה',
    'אֱמוּנָתֶךָ.',
  ],
};

export const EXPLORE_COMMUNITY_CIRCLES: ExploreCommunityCircleFixture[] = [
  {
    id: 'hevruta-daf',
    type: 'hevruta',
    tagHe: 'חברותא יומית',
    titleHe: 'קבוצת לימוד הדף היומי ופרשת השבוע',
    subtitleHe: 'לימוד מונחה בזוגות ובקבוצות קטנות · בוקר וערב',
    descriptionHe:
      'תיאום חברותות בעברית לפי רמת לימוד, שאלות ודיונים ממוקדים על פרשת השבוע וסיכומים קצרים לחברים.',
    membersLabelHe: '1,240 לומדים פעילים',
    scheduleHe: 'מפגשי בוקר 07:30 · ערב 21:00',
  },
  {
    id: 'yeshiva-circle',
    type: 'yeshiva',
    tagHe: 'חוגי ישיבה ובית מדרש',
    titleHe: 'מעגלי מחשבת ישראל, הלכה ומוסר',
    subtitleHe: 'שאלות הלכתיות יומיות · ברכות הנהנין וזמני היום',
    descriptionHe:
      'סביבה שקטה ומכבדת לדיון במקורות, ליבון סוגיות יומיות וקישור ישיר לסידור ולמחשבון זמני היום.',
    membersLabelHe: '890 חברים במעגלים',
    scheduleHe: 'שיעורים ודיונים פתוחים לאורך היום',
  },
  {
    id: 'shidduchim-values',
    type: 'shidduchim',
    tagHe: 'שידוכים והיכרויות ערכיות',
    titleHe: 'שליש ושידוכים — בניית בית נאמן',
    subtitleHe: 'היכרות ממוקדת ערכים, השקפה ואורח חיים',
    descriptionHe:
      'פרופילים מכבדים עם דגש על ערכי משפחה, השקפה ושיח רציני — ללא החלקות שטחיות וללא רעש מיותר.',
    membersLabelHe: 'קהילה מאומתת ומכבדת',
    scheduleHe: 'היכרויות ישירות ובליווי חברים/שדכנים',
  },
];

export const EXPLORE_EXPERIENCE_MODES: ExploreExperienceModeFixture[] = [
  {
    id: 'secular',
    labelHe: 'חופשי / כללי',
    labelEn: 'Secular / Open Portal',
    summaryHe:
      'פיד קהילה פתוח עם דגש על חדשות RSS, פורומים, רילס, חיי לילה, מרקטפלייס, טכנולוגיה, גיימינג והיכרויות.',
    visibleModulesHe: ['פיד קהילות ופורומים', 'חדשות RSS ושווקים', 'רילס, מוזיקה וחיי לילה', 'לוח יד שנייה והייטק'],
    homeEmphasisHe: 'דגש על תרבות ישראלית עכשווית, טכנולוגיה, בילויים ושיח מהיר.',
  },
  {
    id: 'traditional',
    labelHe: 'מסורתי',
    labelEn: 'Traditional Mode',
    summaryHe:
      'שילוב מאוזן בין הפורטל הישראלי לבין זמני שבת, פרשת השבוע, סידור זמין, הורוסקופ יומי וקהילות משפחה.',
    visibleModulesHe: ['חדשות וקהילות ישראליות', 'זמני כניסת שבת ופרשת שבוע', 'סידור וברכות בקליק', 'היכרויות ופורומי משפחה'],
    homeEmphasisHe: 'איזון טבעי בין קהילה יומיומית לבין מסורת ישראלית וזמני היום.',
  },
  {
    id: 'observant',
    labelHe: 'דתי / תורני',
    labelEn: 'Observant Mode',
    summaryHe:
      'חוויה נקייה ומכבדת המדגישה חברותא, חוגי ישיבה, סידור ותהילים בקריינות מונחית, זמני תפילה ושידוכים ערכיים.',
    visibleModulesHe: ['סידור, תהילים ועומר מונחה', 'חברותא וחוגי ישיבה', 'שידוכים והיכרויות ממוקדות ערכים', 'התראות זמני שחרית/מנחה/ערבית'],
    homeEmphasisHe: 'סביבה רגועה, צנועה וממוקדת לימוד, תפילה ובניית קהילה ערכית.',
  },
];

export const EXPLORE_TECH_LAYERS: ExploreTechLayer[] = [
  {
    id: 'frontend-rtl',
    categoryHe: 'חזית ועיצוב RTL',
    categoryEn: 'Frontend & RTL Architecture',
    titleHe: 'React 19 + TypeScript + Tailwind CSS (RTL-First)',
    titleEn: 'React 19, TypeScript & Tailwind RTL Engine',
    summaryHe:
      'ממשק חד-עמודי מהיר שנבנה מראש לכיוון קריאה עברי (RTL) עם טעינה עצלה של מודולים (Code Splitting), תמיכה במובייל ללא גלילה אופקית וטיפוגרפיה מותאמת (Heebo, Rubik, Frank Ruhl Libre).',
    summaryEn:
      'Strictly typed React + TypeScript SPA built RTL-first with Tailwind CSS, route-level lazy loading, overflow-safe mobile layouts, and Hebrew serif/sans typography.',
    specs: ['React 19 + Vite Bundle', 'TypeScript Strict Models', 'Tailwind CSS v4 RTL', 'Frank Ruhl Libre Biblical Font'],
  },
  {
    id: 'cloudflare-edge',
    categoryHe: 'תשתית ענן וביצועים',
    categoryEn: 'Edge Infrastructure & Caching',
    titleHe: 'Cloudflare Edge Workers & KV Caching',
    titleEn: 'Cloudflare Edge Workers & KV Cache Layer',
    summaryHe:
      'שכבת קצה גלובלית ב-Cloudflare Workers המגישה עדכוני RSS, שערי מטבע ומידע ציבורי באמצעות KV Caching להורדת עומס משרתי מקור והאצת זמני טעינה בישראל ובעולם.',
    summaryEn:
      'Serverless edge proxies powered by Cloudflare Workers and KV caching to aggregate feeds and deliver low-latency responses worldwide.',
    specs: ['Cloudflare Workers Runtime', 'Edge KV TTL Caching', 'Graceful Static Fallbacks', 'Low-Latency Global Routing'],
  },
  {
    id: 'live-data-feeds',
    categoryHe: 'אינטגרציות מידע חי',
    categoryEn: 'Live Data & Feeds',
    titleHe: 'Open-Meteo, Frankfurter FX ו-Google News RSS',
    titleEn: 'Open-Meteo Weather, Frankfurter FX & Google News RSS',
    summaryHe:
      'חיבורים פתוחים ומדויקים למזג אוויר לפי עיר בישראל (Open-Meteo), שערי חליפין רשמיים (Frankfurter FX) ואגרגציית מבזקי חדשות בעברית (Google News RSS) עם רענון מבוקר.',
    summaryEn:
      'Open-data integrations delivering real-time Israeli city weather, European Central Bank FX benchmarks, and structured Hebrew RSS news feeds.',
    specs: ['Open-Meteo Forecast API', 'Frankfurter FX Rates', 'Google News Hebrew RSS', 'Astronomical Zmanim & Shabbat Calc'],
  },
  {
    id: 'speech-ai',
    categoryHe: 'שמע, קול ובינה מלאכותית',
    categoryEn: 'Voice AI & Guided Speech',
    titleHe: 'Whisper Hebrew STT וקריינות Web Speech עברית',
    titleEn: 'Whisper Large v3 Turbo Hebrew STT & Guided Hebrew TTS',
    summaryHe:
      'תמלול קולי בעברית באמצעות @cf/openai/whisper-large-v3-turbo בצד השרת לצד מנוע קריינות מונחית בצד הלקוח (Web Speech he-IL, pitch 0.70, rate 0.78) עם הדגשת מילה-אחר-מילה ואמביינט Web Audio.',
    summaryEn:
      'Server-side Hebrew voice transcription via @cf/openai/whisper-large-v3-turbo paired with client-side low-pitch Hebrew TTS and synchronized word highlighting.',
    specs: ['@cf/openai/whisper-large-v3-turbo', 'Web Speech API (he-IL, 0.70 pitch)', 'Word-by-Word Karaoke Engine', 'Web Audio Harmonic Ambient Pad'],
  },
  {
    id: 'i18n-accessibility',
    categoryHe: 'נגישות וריבוי שפות',
    categoryEn: 'i18n & Accessibility',
    titleHe: 'מנוע i18n ל-6 שפות ותפריט ״נגיש בקליק״',
    titleEn: '6-Language RTL/LTR i18n & One-Click Accessibility Suite',
    summaryHe:
      'תמיכה דינמית בהחלפת כיוון מסמך (RTL/LTR) עבור עברית, אנגלית, רוסית, ערבית, צרפתית וספרדית, לצד כלי נגישות מובנים: הגדלת טקסט, ניגודיות גבוהה, הקראה קולית והיררכיית כותרות סמנטית.',
    summaryEn:
      'Dynamic RTL/LTR localization across 6 languages combined with built-in accessibility controls (font scaling, contrast modes, semantic landmarks, and voice narration).',
    specs: ['HE · EN · RU · AR · FR · ES', 'נגיש בקליק Accessibility Controls', 'Semantic ARIA & Landmarks', 'Keyboard-Friendly Navigation'],
  },
  {
    id: 'privacy-security',
    categoryHe: 'פרטיות, אבטחה וציות',
    categoryEn: 'Privacy, Security & Compliance',
    titleHe: 'GDPR, DMCA, אימות מאובטח ו-HTTPS/HSTS',
    titleEn: 'GDPR Rights, DMCA Workflow & Transport Security',
    summaryHe:
      'הגנה על פרטיות המשתמשים הכוללת מחיקת פרופיל עצמאית, מדיניות פרטיות ו-GDPR שקופה, מנגנון דיווח DMCA לזכויות יוצרים, התחברות Google/OTP/QR מאובטחת והצפנת HTTPS/HSTS מלאה.',
    summaryEn:
      'User-controlled profile deletion, transparent GDPR & privacy disclosures, DMCA copyright reporting, multi-factor Google/OTP/QR auth, and strict HTTPS/HSTS transport.',
    specs: ['GDPR & Self-Service Deletion', 'DMCA Copyright Channel', 'HTTPS / HSTS Security Headers', 'Google Auth · Email OTP · QR Pairing'],
  },
];

export const EXPLORE_FAQS: ExploreFaqItem[] = [
  {
    questionHe: 'מהו פורטל chatfxp.com ומה כלול בו?',
    answerHe:
      'chatfxp.com הוא פורטל קהילות ישראלי בעברית הכולל פורומים, חדשות RSS ושווקים, הורוסקופ יומי ושנתי, סידור ותהילים בקריינות מונחית, חברותא, היכרויות ושידוכים, רילס, משחקים ולוח יד שנייה.',
  },
  {
    questionHe: 'האם ניתן להכיר את יכולות הפורטל לפני התחברות?',
    answerHe:
      'כן. מתחם /explore פתוח לציבור ולמנועי חיפוש ללא צורך בהתחברות, ומציג תצוגות מקדימות אינטראקטיביות של חדשות ושווקים, הורוסקופ 12 מזלות, קורא סידור מונחה, חברותא, שידוכים ומצבי החוויה.',
  },
  {
    questionHe: 'כיצד פועלת הקריאה המונחית במתחם הסידור והתהילים?',
    answerHe:
      'קורא הסידור מציג את התפילות בגופן מקראי Frank Ruhl Libre עם ניקוד מלא, מציע בחירת נוסח (אשכנז, ספרד, עדות המזרח) ומאפשר השמעה קולית עברית איטית ונעימה עם מעקב מילה-אחר-מילה.',
  },
  {
    questionHe: 'אילו טכנולוגיות מניעות את chatfxp.com?',
    answerHe:
      'הפורטל בנוי על React, TypeScript ו-Tailwind CSS בעיצוב RTL, נתמך ב-Cloudflare Edge Workers ו-KV Caching, ומשלב Open-Meteo, Frankfurter FX, Google News RSS, תמלול Whisper בעברית ותקני אבטחה ונגישות מלאים.',
  },
];
