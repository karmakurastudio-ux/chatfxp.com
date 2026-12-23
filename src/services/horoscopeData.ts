import type {
  HoroscopeCachePayload,
  HoroscopeSignForecast,
  HoroscopeSignId,
  HoroscopeSignMeta,
} from '../types/portalSuite';

export const HOROSCOPE_SIGNS: readonly HoroscopeSignMeta[] = [
  {
    id: 'aries',
    nameHe: 'טלה',
    symbol: '♈',
    dateRange: '21.3–19.4',
    elementHe: 'אש',
    rulingPlanetHe: 'מאדים',
    luckyColorHe: 'אדום ארגמן',
    accentGradient: 'from-rose-500 to-orange-500',
  },
  {
    id: 'taurus',
    nameHe: 'שור',
    symbol: '♉',
    dateRange: '20.4–20.5',
    elementHe: 'אדמה',
    rulingPlanetHe: 'נוגה',
    luckyColorHe: 'ירוק אמרלד',
    accentGradient: 'from-emerald-600 to-teal-500',
  },
  {
    id: 'gemini',
    nameHe: 'תאומים',
    symbol: '♊',
    dateRange: '21.5–20.6',
    elementHe: 'אוויר',
    rulingPlanetHe: 'מרקורי',
    luckyColorHe: 'צהוב ענבר',
    accentGradient: 'from-amber-500 to-yellow-500',
  },
  {
    id: 'cancer',
    nameHe: 'סרטן',
    symbol: '♋',
    dateRange: '21.6–21.7',
    elementHe: 'מים',
    rulingPlanetHe: 'הירח',
    luckyColorHe: 'כסוף-תכלת',
    accentGradient: 'from-sky-500 to-indigo-500',
  },
  {
    id: 'leo',
    nameHe: 'אריה',
    symbol: '♌',
    dateRange: '22.7–22.8',
    elementHe: 'אש',
    rulingPlanetHe: 'השמש',
    luckyColorHe: 'זהב מלכותי',
    accentGradient: 'from-orange-500 to-amber-500',
  },
  {
    id: 'virgo',
    nameHe: 'בתולה',
    symbol: '♍',
    dateRange: '23.8–22.9',
    elementHe: 'אדמה',
    rulingPlanetHe: 'מרקורי',
    luckyColorHe: 'זית וירקרק',
    accentGradient: 'from-teal-600 to-emerald-500',
  },
  {
    id: 'libra',
    nameHe: 'מאזניים',
    symbol: '♎',
    dateRange: '23.9–22.10',
    elementHe: 'אוויר',
    rulingPlanetHe: 'נוגה',
    luckyColorHe: 'ורוד-ספיר',
    accentGradient: 'from-pink-500 to-violet-500',
  },
  {
    id: 'scorpio',
    nameHe: 'עקרב',
    symbol: '♏',
    dateRange: '23.10–21.11',
    elementHe: 'מים',
    rulingPlanetHe: 'פלוטו ומאדים',
    luckyColorHe: 'סגול עמוק',
    accentGradient: 'from-purple-600 to-fuchsia-600',
  },
  {
    id: 'sagittarius',
    nameHe: 'קשת',
    symbol: '♐',
    dateRange: '22.11–21.12',
    elementHe: 'אש',
    rulingPlanetHe: 'צדק',
    luckyColorHe: 'אינדיגו חשמלי',
    accentGradient: 'from-indigo-500 to-violet-600',
  },
  {
    id: 'capricorn',
    nameHe: 'גדי',
    symbol: '♑',
    dateRange: '22.12–19.1',
    elementHe: 'אדמה',
    rulingPlanetHe: 'שבתאי',
    luckyColorHe: 'גרפיט וטורקיז',
    accentGradient: 'from-slate-600 to-cyan-600',
  },
  {
    id: 'aquarius',
    nameHe: 'דלי',
    symbol: '♒',
    dateRange: '20.1–18.2',
    elementHe: 'אוויר',
    rulingPlanetHe: 'אורנוס',
    luckyColorHe: 'תכלת ניאון',
    accentGradient: 'from-cyan-500 to-blue-600',
  },
  {
    id: 'pisces',
    nameHe: 'דגים',
    symbol: '♓',
    dateRange: '19.2–20.3',
    elementHe: 'מים',
    rulingPlanetHe: 'נפטון',
    luckyColorHe: 'טורקיז-לבנדר',
    accentGradient: 'from-violet-500 to-sky-500',
  },
];

function buildFallbackForecasts(): Record<HoroscopeSignId, HoroscopeSignForecast> {
  const todayIso = new Date().toISOString().slice(0, 10);

  return {
    aries: {
      signId: 'aries',
      signNameHe: 'טלה',
      symbol: '♈',
      dateRange: '21.3–19.4',
      updatedAtIso: todayIso,
      dailyHeadlineHe: 'יוזמה נועזת פותחת דלת שחיכיתם לה',
      dailySummaryHe:
        'מאדים מעניק לכם הבוקר אנרגיית ביצוע חדה. זה הזמן לקדם שיחה שדחיתם, להציג רעיון בעבודה או לסגור משימה אישית בלי להמתין לאישור חיצוני.',
      weeklySummaryHe:
        'השבוע מסמן מעבר מהתלבטות לפעולה: בתחילת השבוע עדיף לאסוף עובדות, ומרביעי ואילך נפתח חלון הזדמנויות מובהק לקשרים מקצועיים ודייטים ספונטניים.',
      dailyScores: { love: 84, career: 91, energy: 95, luck: 82 },
      overview:
        'שנה של פריצת תקרות זכוכית ובניית עצמאות אמיתית. שבתאי מלמד אתכם לתעל את האש הטבעית שלכם לתוכנית ארוכת טווח, ובמקום להישרף מהר — לכבוש יעדים יציבים ומתגמלים.',
      love: {
        singles:
          'משיכה מיידית סביב פעילות חברתית, ספורט או נסיעה קצרה. המפתח השנה הוא לא למהר לפסול אחרי פגישה אחת ולתת לכימיה הרגשית מרחב להבשיל.',
        couples:
          'הזוגיות מבקשת ריגוש מחודש ויוזמות משותפות מחוץ לשגרה. שיחה כנה על חלומות לשנה הקרובה תייצר תחושת שותפות עמוקה יותר.',
        compatibleSigns: ['אריה', 'קשת', 'דלי'],
        bestMonthsForLove: ['אפריל', 'יולי', 'נובמבר'],
      },
      careerAndMoney:
        'תפקיד ניהולי, פרויקט עצמאי או שדרוג שכר עומדים על הפרק. הימנעו מהוצאות אימפולסיביות בתחילת הרבעון השני והשקיעו במיומנות שמבדלת אתכם.',
      emotionalDilemma:
        'הפער בין הרצון להוביל לבד לבין הצורך האנושי להישען על אחרים. כשאתם מאפשרים עזרה, אתם לא מאבדים כוח — אתם מכפילים אותו.',
      numerology: {
        annualNumber: 1,
        titleHe: 'שנת ההתחלות החדשות',
        explanation:
          'מספר 1 מסמל זריעת זרעים למחזור בן 9 שנים: החלטות אמיצות שתקבלו השנה יגדירו את הכיוון המקצועי והאישי שלכם לשנים קדימה.',
      },
      tarotCard: {
        cardNameHe: 'המרכבה',
        cardNameEn: 'The Chariot',
        symbolism: 'מיקוד, שליטה במושכות, ניצחון דרך משמעת וכוח רצון.',
        message: 'הכיוון ברור — אל תתפזרו לשלושה מסלולים במקביל, החזיקו בהגה וקחו את ההובלה.',
      },
      crystal: {
        stoneNameHe: 'קרנליאן (Carnelian)',
        planetLinkHe: 'מאדים · יסוד האש',
        properties: 'מחזקת אומץ, יצירתיות ומיקוד מעשי ומאזנת פזיזות רגשית.',
      },
      timeline: {
        challengingMonths: ['פברואר', 'ספטמבר'],
        opportunityMonths: ['אפריל', 'יוני', 'נובמבר'],
        peakMonthNoteHe: 'אפריל ונובמבר מביאים פריצת דרך אישית והכרה פומבית.',
      },
      profile: {
        elementHe: 'אש',
        rulingPlanetHe: 'מאדים',
        modalityHe: 'יוזם',
        coreStrengths: ['אומץ טבעי', 'יוזמה מהירה', 'כנות ישירה', 'יכולת סחיפה'],
        shadowTraits: ['חוסר סבלנות', 'תגובתיות אימפולסיבית', 'קושי לוותר על שליטה'],
        compatibilityMatrix: [
          { signNameHe: 'אריה', score: 95, noteHe: 'תשוקה, הומור והדדיות חזקה' },
          { signNameHe: 'קשת', score: 93, noteHe: 'הרפתקאות וראש פתוח' },
          { signNameHe: 'מאזניים', score: 86, noteHe: 'השלמה מגנטית בין אש לאוויר' },
          { signNameHe: 'סרטן', score: 62, noteHe: 'דורש רגישות לקצב שונה' },
        ],
      },
    },

    taurus: {
      signId: 'taurus',
      signNameHe: 'שור',
      symbol: '♉',
      dateRange: '20.4–20.5',
      updatedAtIso: todayIso,
      dailyHeadlineHe: 'יציבות שקטה מנצחת את הרעש שמסביב',
      dailySummaryHe:
        'יום מעולה להחלטות פיננסיות, סידור הבית ושיחה רגועה עם אדם קרוב. כוחכם היום הוא בקור הרוח ובדיוק שלכם.',
      weeklySummaryHe:
        'נוגה מחזקת את כושר המשיכה והשקט הפנימי שלכם. אמצע השבוע מיטיב עם משא ומתן, וסוף השבוע מזמן אירוח חמים או טיול טבע.',
      dailyScores: { love: 88, career: 86, energy: 79, luck: 85 },
      overview:
        'שנה של ביסוס כלכלי, התבגרות רגשית ושיחרור הרגלים שכבר לא משרתים אתכם. השינויים שהפחידו אתכם בעבר מתבררים כקרש קפיצה לביטחון עמוק יותר.',
      love: {
        singles:
          'קשר יציב ואמיתי עשוי לצמוח מתוך מעגל חברים קיים או סביבת עבודה. חפשו עקביות במעשים ולא רק מילים יפות.',
        couples:
          'שנה נהדרת להחלטות משותפות על מגורים, תקציב וחוויות איכות. השקיעו במחווה קטנה ורומנטית גם בשבוע עמוס.',
        compatibleSigns: ['בתולה', 'גדי', 'סרטן'],
        bestMonthsForLove: ['מאי', 'אוגוסט', 'דצמבר'],
      },
      careerAndMoney:
        'צמיחה הדרגתית ובטוחה בהכנסה, במיוחד בתחומים של עיצוב, נדל״ן, טכנולוגיה פרקטית וניהול משאבים. זמן מצוין לבנות כרית חיסכון.',
      emotionalDilemma:
        'היאחזות במוכר גם כשהוא כבר צפוף מדי. שחרור מבוקר יאפשר לשפע חדש להיכנס לחייכם.',
      numerology: {
        annualNumber: 4,
        titleHe: 'שנת הבנייה והיסודות',
        explanation:
          'מספר 4 מתגמל התמדה, סדר ודיוק. כל לבנה שתניחו השנה בבריאות, בזוגיות או בקריירה תחזיק לשנים רבות.',
      },
      tarotCard: {
        cardNameHe: 'הקיסרית',
        cardNameEn: 'The Empress',
        symbolism: 'שפע, פריחה, חושניות, יצירה וטיפוח הבית.',
        message: 'הזינו את עצמכם באסתטיקה, במנוחה וביצירה — השפע צומח מתוך נחת.',
      },
      crystal: {
        stoneNameHe: 'רוז קוורץ (Rose Quartz)',
        planetLinkHe: 'נוגה · יסוד האדמה',
        properties: 'מרככת עקשנות, פותחת את הלב לאמון ושומרת על שלווה ביתית.',
      },
      timeline: {
        challengingMonths: ['מרץ', 'אוקטובר'],
        opportunityMonths: ['מאי', 'יולי', 'דצמבר'],
        peakMonthNoteHe: 'מאי ודצמבר מסמנים שיא ביציבות הכלכלית ובחיי הלב.',
      },
      profile: {
        elementHe: 'אדמה',
        rulingPlanetHe: 'נוגה',
        modalityHe: 'קבוע',
        coreStrengths: ['נאמנות מוחלטת', 'טעם מעולה', 'התמדה', 'שקט פנימי'],
        shadowTraits: ['עקשנות', 'קושי עם שינויים פתאומיים', 'רכושנות רגשית'],
        compatibilityMatrix: [
          { signNameHe: 'בתולה', score: 94, noteHe: 'הרמוניה מעשית ואמון עמוק' },
          { signNameHe: 'גדי', score: 92, noteHe: 'בניית אימפריה זוגית יציבה' },
          { signNameHe: 'סרטן', score: 90, noteHe: 'חום, ביתיות ורגישות הדדית' },
          { signNameHe: 'דלי', score: 61, noteHe: 'קצבים שונים של חופש ושגרה' },
        ],
      },
    },

    gemini: {
      signId: 'gemini',
      signNameHe: 'תאומים',
      symbol: '♊',
      dateRange: '21.5–20.6',
      updatedAtIso: todayIso,
      dailyHeadlineHe: 'שיחה אחת מדויקת משנה את כל התמונה',
      dailySummaryHe:
        'מרקורי מחדד את כושר השכנוע והסקרנות שלכם. הודעה מפתיעה או פגישה קצרה עשויה להוליד שיתוף פעולה מבריק.',
      weeklySummaryHe:
        'שבוע תוסס של למידה, נטוורקינג ותנועה. הקפידו לתעד רעיונות טובים ולבחור משימה אחת עיקרית לסיום לפני סוף השבוע.',
      dailyScores: { love: 83, career: 90, energy: 89, luck: 88 },
      overview:
        'שנה של הרחבת אופקים, תקשורת חכמה ומעבר מרעיונות מופשטים לתוצרים מוחשיים. הכישרון שלכם לחבר בין אנשים ועולמות הופך לנכס המרכזי שלכם.',
      love: {
        singles:
          'היכרות מרתקת דרך כנס, קורס, רשתות חברתיות או שיחה שנונה שנמשכת אל תוך הלילה. אינטלקט והומור הם המפתח.',
        couples:
          'אווררו את השגרה בטיולים קצרים, פודקאסט משותף או תחביב חדש. הקשבה נקייה מהסחות דעת תעמיק את הקרבה.',
        compatibleSigns: ['מאזניים', 'דלי', 'אריה'],
        bestMonthsForLove: ['יוני', 'ספטמבר', 'פברואר'],
      },
      careerAndMoney:
        'הזדמנויות מעולות בתוכן, שיווק, הייטק, הוראה ומסחר. היזהרו מפיזור בין יותר מדי ערוצי הכנסה — התמקדו בשניים החזקים ביותר.',
      emotionalDilemma:
        'הנטייה לנתח רגשות דרך הראש במקום להרגיש אותם באמת. תנו לעצמכם רגעי שקט בלי מסכים.',
      numerology: {
        annualNumber: 5,
        titleHe: 'שנת השינוי והתנועה',
        explanation:
          'מספר 5 מזרים חופש, נסיעות והזדמנויות לא צפויות. גמישות מחשבתית תביא תוצאות מהירות.',
      },
      tarotCard: {
        cardNameHe: 'הקוסם',
        cardNameEn: 'The Magician',
        symbolism: 'יצירתיות, כושר ביטוי, כל הכלים כבר נמצאים על השולחן.',
        message: 'יש לכם את כל הידע הנדרש כדי להתחיל — הפסיקו לחכות לתזמון מושלם.',
      },
      crystal: {
        stoneNameHe: 'סיטרין (Citrine)',
        planetLinkHe: 'מרקורי · יסוד האוויר',
        properties: 'מעודדת בהירות מחשבתית, אופטימיות וזרימה יצירתית ושפע.',
      },
      timeline: {
        challengingMonths: ['אפריל', 'נובמבר'],
        opportunityMonths: ['יוני', 'אוגוסט', 'ינואר'],
        peakMonthNoteHe: 'יוני מביא קפיצת מדרגה בתקשורת, בחשיפה ובקשרים חדשים.',
      },
      profile: {
        elementHe: 'אוויר',
        rulingPlanetHe: 'מרקורי',
        modalityHe: 'משתנה',
        coreStrengths: ['שנינות ומהירות מחשבה', 'סקרנות אינסופית', 'גמישות', 'קסם חברתי'],
        shadowTraits: ['פיזור קשב', 'התלבטות כרונית', 'חוסר מנוחה'],
        compatibilityMatrix: [
          { signNameHe: 'מאזניים', score: 95, noteHe: 'שיחות שלא נגמרות וזרימה קלילה' },
          { signNameHe: 'דלי', score: 93, noteHe: 'מקוריות וחופש הדדי' },
          { signNameHe: 'אריה', score: 87, noteHe: 'שמחת חיים ובמה משותפת' },
          { signNameHe: 'עקרב', score: 63, noteHe: 'מסקרן אך דורש תיאום עומק' },
        ],
      },
    },

    cancer: {
      signId: 'cancer',
      signNameHe: 'סרטן',
      symbol: '♋',
      dateRange: '21.6–21.7',
      updatedAtIso: todayIso,
      dailyHeadlineHe: 'האינטואיציה שלכם קולעת בול — הקשיבו לבטן',
      dailySummaryHe:
        'הירח מאיר את תחום הבית והמשפחה ומעניק לכם חדות רגשית נדירה. שיחה קרובה תמיס מתח ישן ותשאיר תחושת הקלה עמוקה.',
      weeklySummaryHe:
        'שבוע מרגש של סגירת מעגלים והתחלות חמות. באמצע השבוע מומלץ לשמור על גבולות ברורים בעבודה, ולקראת שבת צפויה בשורה משמחת מהמעגל הקרוב.',
      dailyScores: { love: 92, career: 83, energy: 81, luck: 90 },
      overview:
        'שנה מכוננת של צמיחה אישית, ביטחון רגשי ופריחה מקצועית. צדק פותח בפניכם דלתות שנסגרו בעבר ומזכיר לכם שהרגישות שלכם היא לא חולשה אלא מצפן מדויק.',
      love: {
        singles:
          'פוטנציאל גבוה לקשר עמוק עם תחושת "בית" כבר מהמפגש הראשון. אל תסתתרו מאחורי שריון ציני — כנות עדינה תמגנט את האדם הנכון.',
        couples:
          'העמקת האינטימיות וטיפוח הקן המשותף. מצוין לתכנון פרויקט משפחתי, מעבר דירה או טקס שבועי קבוע שמוקדש רק לשניכם.',
        compatibleSigns: ['עקרב', 'דגים', 'שור'],
        bestMonthsForLove: ['יוני', 'יולי', 'נובמבר'],
      },
      careerAndMoney:
        'עלייה בביטחון המקצועי וביכולת לבקש את התמורה שמגיעה לכם. פרויקטים שקשורים לקהילה, חינוך, טיפול, נדל״ן או יזמות משפחתית צומחים במהירות.',
      emotionalDilemma:
        'האיזון בין נתינה אינסופית לכל מי שסביבכם לבין דאגה לצרכים שלכם. אמירת "לא" עדינה תשמור על הלב שלכם פתוח.',
      numerology: {
        annualNumber: 6,
        titleHe: 'שנת הלב, הבית וההרמוניה',
        explanation:
          'מספר 6 מביא ריפוי למשפחה, זוגיות מאוזנת ואחריות מבחירה שמתגמלת בסיפוק רגשי עמוק.',
      },
      tarotCard: {
        cardNameHe: 'הכוכב',
        cardNameEn: 'The Star',
        symbolism: 'תקווה, ריפוי רגשי, השראה והדרכה שקטה מלמעלה.',
        message: 'הסערה מאחוריכם — סמכו על הקצב הטבעי של הדברים, אתם בדיוק במקום הנכון.',
      },
      crystal: {
        stoneNameHe: 'אבן ירח (Moonstone)',
        planetLinkHe: 'הירח · יסוד המים',
        properties: 'מאזנת רגשות, מחזקת אינטואיציה ותומכת בהתחלות חדשות ורכות.',
      },
      timeline: {
        challengingMonths: ['מרץ', 'אוקטובר'],
        opportunityMonths: ['יוני', 'יולי', 'דצמבר'],
        peakMonthNoteHe: 'יוני-יולי מביאים רוח גבית נדירה ליוזמות אישיות ולאהבה.',
      },
      profile: {
        elementHe: 'מים',
        rulingPlanetHe: 'הירח',
        modalityHe: 'יוזם',
        coreStrengths: ['אמפתיה עמוקה', 'אינטואיציה חדה', 'נאמנות למשפחה', 'דמיון עשיר'],
        shadowTraits: ['פגיעות יתר', 'הסתגרות בשריון', 'קושי לשחרר את העבר'],
        compatibilityMatrix: [
          { signNameHe: 'עקרב', score: 96, noteHe: 'חיבור נשמתי ונאמנות טוטאלית' },
          { signNameHe: 'דגים', score: 94, noteHe: 'רוך, דמיון והבנה ללא מילים' },
          { signNameHe: 'שור', score: 90, noteHe: 'יציבות, חום וביתיות' },
          { signNameHe: 'טלה', score: 62, noteHe: 'ישירות מול רגישות — דורש גשר' },
        ],
      },
    },

    leo: {
      signId: 'leo',
      signNameHe: 'אריה',
      symbol: '♌',
      dateRange: '22.7–22.8',
      updatedAtIso: todayIso,
      dailyHeadlineHe: 'הכריזמה שלכם מושכת את האנשים הנכונים',
      dailySummaryHe:
        'השמש מאירה לכם פנים: זה יום להיראות, להוביל מצגת, להעלות יצירה או להזמין מישהו קרוב לערב מושקע.',
      weeklySummaryHe:
        'אנרגיית יצירה ושמחת חיים עולה בהדרגה לאורך השבוע. אל תיתנו לביקורת שולית להוריד לכם את הביטחון — התוצאות ידברו בעד עצמן.',
      dailyScores: { love: 90, career: 89, energy: 93, luck: 86 },
      overview:
        'שנה של נראות, יצירה והגדרה מחודשת של המנהיגות שלכם. כשאתם פועלים מנדיבות ולא מאגו, דלתות נפתחות בקלות מפתיעה.',
      love: {
        singles:
          'מגנטיות טבעית גבוהה במיוחד באירועים, מסיבות והופעות. היכרות עם אדם שרואה גם את הצד הרך שמאחורי הביטחון שלכם.',
        couples:
          'חזרה לרומנטיקה הגדולה, פרגון הדדי והשקעה בדייט שבועי בלי טלפונים. שמרו מקום גם לצרכים של בן/בת הזוג במרכז הבמה.',
        compatibleSigns: ['טלה', 'קשת', 'מאזניים'],
        bestMonthsForLove: ['יולי', 'אוגוסט', 'דצמבר'],
      },
      careerAndMoney:
        'הכרה בכישרון שלכם והזדמנות להוביל פרויקט מתוקשר או מותג אישי. היזהרו מהבטחות ראוותניות ובדקו את האותיות הקטנות בחוזים.',
      emotionalDilemma:
        'הצורך במחיאות כפיים חיצוניות מול הידיעה השקטה של הערך העצמי שלכם גם כשלא כולם צופים.',
      numerology: {
        annualNumber: 3,
        titleHe: 'שנת היצירה והביטוי העצמי',
        explanation:
          'מספר 3 מעצים קסם אישי, אמנות, קהל והנאה מהדרך. דברו את האמת שלכם בקול ברור.',
      },
      tarotCard: {
        cardNameHe: 'השמש',
        cardNameEn: 'The Sun',
        symbolism: 'שמחה, הצלחה גלויה, חום לב ובהירות מוחלטת.',
        message: 'צאו לאור — האותנטיות והלב הרחב שלכם הם המגנט הכי חזק שיש.',
      },
      crystal: {
        stoneNameHe: 'עין הנמר (Tiger Eye)',
        planetLinkHe: 'השמש · יסוד האש',
        properties: 'מחזקת ביטחון עצמי שקט, חדות החלטות והגנה אנרגטית.',
      },
      timeline: {
        challengingMonths: ['פברואר', 'נובמבר'],
        opportunityMonths: ['מאי', 'אוגוסט', 'דצמבר'],
        peakMonthNoteHe: 'אוגוסט מביא במה גדולה, הזדמנות יצירתית וחיזוק בולט באהבה.',
      },
      profile: {
        elementHe: 'אש',
        rulingPlanetHe: 'השמש',
        modalityHe: 'קבוע',
        coreStrengths: ['לב רחב ונדיב', 'כריזמה טבעית', 'יצירתיות', 'נאמנות אמיצה'],
        shadowTraits: ['גאווה פגיעה', 'דרמטיות', 'צורך באישור מתמיד'],
        compatibilityMatrix: [
          { signNameHe: 'טלה', score: 95, noteHe: 'אנרגיה מחשמלת ושותפות לדרך' },
          { signNameHe: 'קשת', score: 94, noteHe: 'התלהבות, הומור ואופקים רחבים' },
          { signNameHe: 'מאזניים', score: 89, noteHe: 'סטייל, רומנטיקה ואסתטיקה' },
          { signNameHe: 'גדי', score: 65, noteHe: 'שני מנהיגים — דורש חלוקת תפקידים' },
        ],
      },
    },

    virgo: {
      signId: 'virgo',
      signNameHe: 'בתולה',
      symbol: '♍',
      dateRange: '23.8–22.9',
      updatedAtIso: todayIso,
      dailyHeadlineHe: 'דיוק קטן חוסך היום שעות של מאמץ',
      dailySummaryHe:
        'יום מעולה לסידור סדרי עדיפויות, סגירת קצוות פתוחים ודאגה לבריאות ולתזונה. תגלו פתרון אלגנטי לבעיה שתקעה אחרים.',
      weeklySummaryHe:
        'העומס יורד ברגע שמשחררים שלמות מיותרת. חמישי-שישי מביאים סיפוק ממשי מעבודה שנעשתה בחוכמה ובשקט.',
      dailyScores: { love: 81, career: 94, energy: 84, luck: 83 },
      overview:
        'שנה של זיקוק, התייעלות והפיכת מומחיות שקטה לסמכות מבוקשת. אתם לומדים להבחין בין שיפור בריא לבין ביקורת עצמית מעכבת.',
      love: {
        singles:
          'משיכה לאנשים אינטליגנטיים, אמינים וצנועים. הרשו לעצמכם ליהנות מהקסם של הלא-צפוי בלי צ׳קליסט קשוח.',
        couples:
          'מעשים קטנים של דאגה מחזקים את הקשר יותר מהצהרות גדולות. תאמו ציפיות בשלווה ובלי לצבור תסכול בשקט.',
        compatibleSigns: ['שור', 'גדי', 'סרטן'],
        bestMonthsForLove: ['מאי', 'ספטמבר', 'ינואר'],
      },
      careerAndMoney:
        'מצוינות באנליטיקה, בריאות, מוצר, הנדסה, כספים וארגון. הצעת ייעוץ או תפקיד מקצועי בכיר מביאה גם קפיצה בתגמול.',
      emotionalDilemma:
        'הרצון לתקן את כולם כדי להרגיש בשליטה. לפעמים הנוכחות השקטה שלכם מרפאה יותר מכל עצה.',
      numerology: {
        annualNumber: 7,
        titleHe: 'שנת העומק והחוכמה',
        explanation:
          'מספר 7 תומך בלמידה מתקדמת, מחקר פנימי ודיוק הבחירות שלכם הרחק מהמולת ההמון.',
      },
      tarotCard: {
        cardNameHe: 'הנזיר',
        cardNameEn: 'The Hermit',
        symbolism: 'תבונה, התבוננות שקטה, אור פנימי שמאיר את הצעד הבא.',
        message: 'התשובה כבר אצלכם — קחו שעה של שקט ותשמעו אותה בבירור.',
      },
      crystal: {
        stoneNameHe: 'אמזונייט (Amazonite)',
        planetLinkHe: 'מרקורי · יסוד האדמה',
        properties: 'מרגיעה חשיבת יתר, מסייעת בתקשורת רכה ומאזנת מתח.',
      },
      timeline: {
        challengingMonths: ['יוני', 'דצמבר'],
        opportunityMonths: ['מאי', 'ספטמבר', 'ינואר'],
        peakMonthNoteHe: 'ספטמבר מסמן קציר פירות על עבודה עקבית לאורך השנה.',
      },
      profile: {
        elementHe: 'אדמה',
        rulingPlanetHe: 'מרקורי',
        modalityHe: 'משתנה',
        coreStrengths: ['עין לפרטים', 'אמינות גבוהה', 'תבונה מעשית', 'רצון אמיתי לעזור'],
        shadowTraits: ['פרפקציוניזם', 'ביקורתיות עצמית', 'דאגנות יתר'],
        compatibilityMatrix: [
          { signNameHe: 'שור', score: 94, noteHe: 'יציבות, כבוד ושקט נפשי' },
          { signNameHe: 'גדי', score: 95, noteHe: 'צוות מנצח עם שפה משותפת' },
          { signNameHe: 'סרטן', score: 88, noteHe: 'דאגה הדדית ועומק משפחתי' },
          { signNameHe: 'קשת', score: 63, noteHe: 'סדר מול ספונטניות — מעניין ומאתגר' },
        ],
      },
    },

    libra: {
      signId: 'libra',
      signNameHe: 'מאזניים',
      symbol: '♎',
      dateRange: '23.9–22.10',
      updatedAtIso: todayIso,
      dailyHeadlineHe: 'איזון עדין וסטייל טבעי כובשים את היום',
      dailySummaryHe:
        'יום נהדר לגישור, שיתופי פעולה אסתטיים והחלטה זוגית או חברתית שדחיתם. אל תפחדו לבחור צד כשאתם יודעים מה נכון לכם.',
      weeklySummaryHe:
        'נוגה מאירה את החיים החברתיים שלכם ומזמנת מפגשים איכותיים. אמצע השבוע מתאים לסגירת הסכם הוגן ולרענון המרחב האישי.',
      dailyScores: { love: 91, career: 85, energy: 83, luck: 87 },
      overview:
        'שנה של מערכות יחסים בוגרות, שותפויות רווחיות והצבת גבולות בריאים בלי לאבד את הנעימות המפורסמת שלכם.',
      love: {
        singles:
          'רומנטיקה אלגנטית באוויר — חיבור שמתחיל באסתטיקה משותפת, מוזיקה או שיחה מעוררת השראה ומתפתח לקשר הדדי.',
        couples:
          'תיאום ציפיות הוגן מחזיר את הקלילות והחברות לזוגיות. זמן מצוין לחופשה קצרה או לעיצוב מחדש של הבית.',
        compatibleSigns: ['תאומים', 'דלי', 'אריה'],
        bestMonthsForLove: ['אוקטובר', 'פברואר', 'יוני'],
      },
      careerAndMoney:
        'הצלחה בשותפויות עסקיות, משפט, עיצוב, יחסי ציבור ותיווך. זכרו לבקש הסכם כתוב וברור כבר בתחילת הדרך.',
      emotionalDilemma:
        'ריצוי הסביבה על חשבון הרצון האישי שלכם. הרמוניה אמיתית מתחילה כשאתם כנים עם עצמכם.',
      numerology: {
        annualNumber: 2,
        titleHe: 'שנת השותפות והדיפלומטיה',
        explanation:
          'מספר 2 מדגיש בריתות, הקשבה ועבודה חכמה בשניים. שיתוף פעולה אחד מדויק שווה פי עשרה ממאמץ בודד.',
      },
      tarotCard: {
        cardNameHe: 'הצדק',
        cardNameEn: 'Justice',
        symbolism: 'הגינות, שקיפות, החלטה מאוזנת שמחזירה שלווה.',
        message: 'הכריעו מתוך יושרה פנימית — ברגע שתבחרו, הספקות יתפוגגו.',
      },
      crystal: {
        stoneNameHe: 'לפיס לזולי (Lapis Lazuli)',
        planetLinkHe: 'נוגה · יסוד האוויר',
        properties: 'מחזקת ביטוי אמת באלגנטיות, הרמוניה ובהירות בקבלת החלטות.',
      },
      timeline: {
        challengingMonths: ['ינואר', 'יולי'],
        opportunityMonths: ['פברואר', 'יוני', 'אוקטובר'],
        peakMonthNoteHe: 'אוקטובר פותח דף חדש ומרגש בשותפויות ובזוגיות.',
      },
      profile: {
        elementHe: 'אוויר',
        rulingPlanetHe: 'נוגה',
        modalityHe: 'יוזם',
        coreStrengths: ['דיפלומטיה וקסם', 'חוש צדק', 'עין אסתטית', 'שיתופיות'],
        shadowTraits: ['התלבטות ממושכת', 'הימנעות מעימות נחוץ', 'תלות באישור זוגי'],
        compatibilityMatrix: [
          { signNameHe: 'תאומים', score: 95, noteHe: 'קלילות, הומור ותקשורת טלפתית' },
          { signNameHe: 'דלי', score: 92, noteHe: 'חזון משותף וחברות אמיצה' },
          { signNameHe: 'אריה', score: 89, noteHe: 'רומנטיקה זוהרת ופרגון' },
          { signNameHe: 'גדי', score: 66, noteHe: 'צריך גשר בין רכות לנוקשות' },
        ],
      },
    },

    scorpio: {
      signId: 'scorpio',
      signNameHe: 'עקרב',
      symbol: '♏',
      dateRange: '23.10–21.11',
      updatedAtIso: todayIso,
      dailyHeadlineHe: 'חשיפה אחת אמיצה הופכת לחוזקה הגדולה שלכם',
      dailySummaryHe:
        'אתם קולטים היום מה שאחרים מפספסים בין השורות. נצלו את החדות הזו לפתרון אסטרטגי ולשיחה כנה במקום לחשדנות.',
      weeklySummaryHe:
        'שבוע של התחדשות עמוקה: נושא כלכלי או רגשי שנמרח זמן רב מגיע סוף-סוף להכרעה נקייה ומשחררת.',
      dailyScores: { love: 89, career: 92, energy: 88, luck: 84 },
      overview:
        'שנה של טרנספורמציה מדויקת והתעצמות אישית. אתם משילים קליפות ישנות ובונים מציאות שבה יש לכם יותר חופש, עומק והשפעה.',
      love: {
        singles:
          'כימיה עוצמתית שלא משאירה מקום למשחקים שטחיים. קשר משמעותי נבנה כשאתם משחררים מבחני אמון ופותחים דלת באמת.',
        couples:
          'שנה של התחדשות תשוקה ואמון מחודש. שיחות עומק כנות הופכות את הזוגיות למרחב הבטוח ביותר שלכם.',
        compatibleSigns: ['סרטן', 'דגים', 'גדי'],
        bestMonthsForLove: ['מרץ', 'יולי', 'נובמבר'],
      },
      careerAndMoney:
        'מהלך אסטרטגי חד בעבודה, השקעה חכמה או מעבר לתחום עם השפעה גבוהה (סייבר, מחקר, פיננסים, פסיכולוגיה או ניהול משברים).',
      emotionalDilemma:
        'הפחד מפגיעות שמייצר צורך בשליטה מוחלטת. אמון מדוד הוא הכרטיס שלכם לאינטימיות אמיתית.',
      numerology: {
        annualNumber: 8,
        titleHe: 'שנת העוצמה וההישגים',
        explanation:
          'מספר 8 מחבר בין נחישות פנימית להצלחה חומרית ומקצועית ניכרת. פעלו ביושרה ותקטפו תוצאות גדולות.',
      },
      tarotCard: {
        cardNameHe: 'הכוח',
        cardNameEn: 'Strength',
        symbolism: 'עוצמה שקטה, איפוק רגשי, שליטה עדינה בלהבה הפנימית.',
        message: 'הכוח האמיתי שלכם הוא ברוגע ובנוכחות — אין צורך להפעיל לחץ.',
      },
      crystal: {
        stoneNameHe: 'אובסידיאן (Obsidian)',
        planetLinkHe: 'פלוטו · יסוד המים',
        properties: 'מגנה מאנרגיות רעילות, מחדדת אמת פנימית ומסייעת בשחרור מטענים.',
      },
      timeline: {
        challengingMonths: ['פברואר', 'אוגוסט'],
        opportunityMonths: ['מרץ', 'יולי', 'נובמבר'],
        peakMonthNoteHe: 'נובמבר מביא התחדשות מוחלטת ומהלך מנצח.',
      },
      profile: {
        elementHe: 'מים',
        rulingPlanetHe: 'פלוטו ומאדים',
        modalityHe: 'קבוע',
        coreStrengths: ['עומק רגשי', 'נחישות בלתי מתפשרת', 'נאמנות טוטאלית', 'ראיית רנטגן'],
        shadowTraits: ['חשדנות', 'שמירת טינה', 'נטייה לקיצוניות'],
        compatibilityMatrix: [
          { signNameHe: 'סרטן', score: 96, noteHe: 'עומק רגשי והגנה הדדית' },
          { signNameHe: 'דגים', score: 94, noteHe: 'אינטואיציה, תשוקה ורוך' },
          { signNameHe: 'גדי', score: 90, noteHe: 'ברית עוצמתית של אמון והישגים' },
          { signNameHe: 'תאומים', score: 63, noteHe: 'דורש תיאום בין קלילות לעומק' },
        ],
      },
    },

    sagittarius: {
      signId: 'sagittarius',
      signNameHe: 'קשת',
      symbol: '♐',
      dateRange: '22.11–21.12',
      updatedAtIso: todayIso,
      dailyHeadlineHe: 'הזדמנות מרעננת מרחיבה לכם את האופק',
      dailySummaryHe:
        'צדק מזרים אופטימיות ורצון ללמוד או לצאת לדרך. רעיון שמתבשל אצלכם בשבועות האחרונים מקבל היום סימן ירוק.',
      weeklySummaryHe:
        'שבוע מצוין לתכנון חופשה, קורס חדש או פרויקט בינלאומי. שמרו על סדר בסיסי בלוח הזמנים כדי לא לפספס פרט חשוב.',
      dailyScores: { love: 87, career: 88, energy: 94, luck: 92 },
      overview:
        'שנה של הרפתקאות משמעותיות, התפתחות אינטלקטואלית ופריצת גבולות גיאוגרפיים ומחשבתיים. אתם מחפשים אמת גדולה יותר — ומוצאים אותה.',
      love: {
        singles:
          'היכרות מלהיבה בטיול, בסדנה, בלימודים או עם אדם מרקע תרבותי שונה. החיבור נדלק דרך הומור וסקרנות הדדית.',
        couples:
          'תכננו יעד חדש יחד — נסיעה, למידה משותפת או הרפתקת סופ״ש. חופש נשימה הדדי רק מחזק את המחויבות.',
        compatibleSigns: ['טלה', 'אריה', 'דלי'],
        bestMonthsForLove: ['אפריל', 'אוגוסט', 'דצמבר'],
      },
      careerAndMoney:
        'צמיחה בעבודה גלובלית, תיירות, תקשורת, אקדמיה, שיווק ויזמות. השקיעו בחזון גדול אך צרפו אליכם איש/אשת ביצוע מדויקים.',
      emotionalDilemma:
        'הבריחה להרפתקה הבאה ברגע שמתעורר רגש כבד. הישארות לרגע בשיחה כנה תבנה יציבות בלי לפגוע בחופש.',
      numerology: {
        annualNumber: 9,
        titleHe: 'שנת הסיכום והמעוף',
        explanation:
          'מספר 9 סוגר פרק ישן בהכרת תודה ומפנה מסלול המראה לפרק גדול ובוגר יותר.',
      },
      tarotCard: {
        cardNameHe: 'גלגל המזל',
        cardNameEn: 'Wheel of Fortune',
        symbolism: 'תזמון קוסמי, תפנית מפתיעה לטובה ותנועה מתמדת.',
        message: 'הרוח משתנה לטובתכם — אל תיתקעו בעבר, תפסו את הגל החדש.',
      },
      crystal: {
        stoneNameHe: 'טורקיז (Turquoise)',
        planetLinkHe: 'צדק · יסוד האש',
        properties: 'אבן הדרך והנוסעים — מחזקת מזל, שמחת לב והגנה במסעות.',
      },
      timeline: {
        challengingMonths: ['מרץ', 'ספטמבר'],
        opportunityMonths: ['אפריל', 'יולי', 'דצמבר'],
        peakMonthNoteHe: 'דצמבר מעניק תנופה נדירה לחלומות גדולים ונסיעות.',
      },
      profile: {
        elementHe: 'אש',
        rulingPlanetHe: 'צדק',
        modalityHe: 'משתנה',
        coreStrengths: ['אופטימיות מדבקת', 'אהבת אמת וחופש', 'הומור', 'ראייה רחבה'],
        shadowTraits: ['חוסר טקט רגעי', 'קושי בהתמדה בשגרה', 'הבטחות מוגזמות'],
        compatibilityMatrix: [
          { signNameHe: 'אריה', score: 94, noteHe: 'חיים מלאי צבע, צחוק והשראה' },
          { signNameHe: 'טלה', score: 93, noteHe: 'אש נקייה והרפתקנות משותפת' },
          { signNameHe: 'דלי', score: 90, noteHe: 'חופש מחשבתי וחברות אמת' },
          { signNameHe: 'בתולה', score: 63, noteHe: 'תמונה גדולה מול פרטים קטנים' },
        ],
      },
    },

    capricorn: {
      signId: 'capricorn',
      signNameHe: 'גדי',
      symbol: '♑',
      dateRange: '22.12–19.1',
      updatedAtIso: todayIso,
      dailyHeadlineHe: 'התמדה שקטה מביאה תוצאה מוחשית היום',
      dailySummaryHe:
        'שבתאי מעניק לכם סמכות רגועה וכבוד מהסביבה. יום מצוין לסגור עסקה, לבנות תוכנית רבעונית או להשקיע בבריאות הגוף.',
      weeklySummaryHe:
        'אתם בעמדת כוח מקצועית. זכרו להשאיר גם זמן להנאה פשוטה ולא רק למשימות — חמישי בערב מושלם לאתנחתא איכותית.',
      dailyScores: { love: 82, career: 96, energy: 85, luck: 86 },
      overview:
        'שנה של קצירת פירות, קידום מבוסס ובניית מורשת אישית. אתם מגלים שאפשר להגיע לפסגה גם בלי לשחוק את הנפש בדרך.',
      love: {
        singles:
          'משיכה לאנשים בשלים, שאפתניים ואמינים. הורדת החומות הרשמיות תאפשר לקשר חם להפתיע אתכם.',
        couples:
          'יציבות מרשימה ותכנון יעדים משותפים לטווח ארוך. אל תשכחו לומר בקול רם את מה שאתם מרגישים בלב.',
        compatibleSigns: ['שור', 'בתולה', 'עקרב'],
        bestMonthsForLove: ['ינואר', 'מאי', 'אוקטובר'],
      },
      careerAndMoney:
        'אחת השנים החזקות שלכם לקידום ניהולי, יזמות יציבה, השקעות ארוכות טווח והגדלת נכסים. המוניטין שבניתם פותח דלתות לבד.',
      emotionalDilemma:
        'התחושה שאתם חייבים לשאת את כל העולם על הכתפיים. מותר לכם גם לנוח ולהיות פגיעים.',
      numerology: {
        annualNumber: 8,
        titleHe: 'שנת הבשלות וההנהגה',
        explanation:
          'מספר 8 מהדהד באופן מושלם עם טבעכם האסטרטגי ומעניק הכרה, יציבות ותמורה מלאה לעבודה קשה.',
      },
      tarotCard: {
        cardNameHe: 'הקיסר',
        cardNameEn: 'The Emperor',
        symbolism: 'סדר, אחריות, יסודות איתנים ומנהיגות יציבה.',
        message: 'בנו לפי הכללים שלכם — השקט והמשמעת שלכם הם יתרון לא הוגן.',
      },
      crystal: {
        stoneNameHe: 'גרנט (Garnet)',
        planetLinkHe: 'שבתאי · יסוד האדמה',
        properties: 'מחזקת כוח התמדה, חיוניות וביטחון בהגשמת יעדים ארוכים.',
      },
      timeline: {
        challengingMonths: ['אפריל', 'יולי'],
        opportunityMonths: ['ינואר', 'מאי', 'ספטמבר'],
        peakMonthNoteHe: 'ינואר וספטמבר מסמנים הישגים מקצועיים משמעותיים.',
      },
      profile: {
        elementHe: 'אדמה',
        rulingPlanetHe: 'שבתאי',
        modalityHe: 'יוזם',
        coreStrengths: ['אחריות ושיקול דעת', 'שאפתנות שקטה', 'אמינות', 'הומור יבש חד'],
        shadowTraits: ['וורקוהוליזם', 'קשיחות רגשית', 'פסימיות זהירה'],
        compatibilityMatrix: [
          { signNameHe: 'בתולה', score: 95, noteHe: 'הרמוניה של עשייה וכבוד הדדי' },
          { signNameHe: 'שור', score: 92, noteHe: 'בניית חיים יציבים ונעימים' },
          { signNameHe: 'עקרב', score: 90, noteHe: 'עוצמה שקטה ונאמנות עמוקה' },
          { signNameHe: 'טלה', score: 64, noteHe: 'מהירות מול תכנון — לומדים זה מזה' },
        ],
      },
    },

    aquarius: {
      signId: 'aquarius',
      signNameHe: 'דלי',
      symbol: '♒',
      dateRange: '20.1–18.2',
      updatedAtIso: todayIso,
      dailyHeadlineHe: 'רעיון מחוץ לקופסה הופך ללהיט של היום',
      dailySummaryHe:
        'אורנוס מפעיל את המקוריות שלכם: הצעה יוצאת דופן או זווית חשיבה רעננה בקבוצה תזכה לתמיכה מפתיעה.',
      weeklySummaryHe:
        'שבוע חברתי וחדשני במיוחד. חיבורים בקהילה, בטכנולוגיה או במיזם ערכי מקבלים תאוצה מרשימה.',
      dailyScores: { love: 85, career: 93, energy: 90, luck: 89 },
      overview:
        'שנה היסטורית של הגדרה עצמית, חדשנות והשפעה קהילתית. אתם מרגישים שהגיע הזמן להפסיק להתנצל על הייחודיות שלכם ולהוביל את העתיד.',
      love: {
        singles:
          'קשר לא שגרתי שמתחיל מחברות אמת ושיחות על העתיד. חפשו אדם שמעריץ את המוח שלכם ולא מנסה לכלוא אתכם.',
        couples:
          'שברו תבניות ישנות ובנו זוגיות בתנאים שמתאימים באמת לשניכם. הפתעה יצירתית באמצע השבוע תחזיר ניצוץ.',
        compatibleSigns: ['תאומים', 'מאזניים', 'קשת'],
        bestMonthsForLove: ['פברואר', 'יוני', 'אוקטובר'],
      },
      careerAndMoney:
        'פריחה בבינה מלאכותית, קהילות דיגיטליות, עיצוב עתידני, מדע ויזמות חברתית. מקור הכנסה חדשני עשוי להתחיל כפרויקט צד.',
      emotionalDilemma:
        'להישאר במרחק אינטלקטואלי בטוח מול לקפוץ למים הרגשיים עם אדם קרוב.',
      numerology: {
        annualNumber: 1,
        titleHe: 'שנת החלוציות והמקוריות',
        explanation:
          'מספר 1 דוחף אתכם לסלול שביל חדש לגמרי — אל תעתיקו נוסחאות של אחרים.',
      },
      tarotCard: {
        cardNameHe: 'השוטה',
        cardNameEn: 'The Fool',
        symbolism: 'קפיצת אמונה, חופש יצירתי והתחלה נקייה בלי פחד.',
        message: 'העזו לנסות את הדרך החדשה — העולם מוכן לרעיון שלכם עכשיו.',
      },
      crystal: {
        stoneNameHe: 'אמטיסט (Amethyst)',
        planetLinkHe: 'אורנוס · יסוד האוויר',
        properties: 'מחברת בין חדשנות לאינטואיציה שקטה ומרגיעה עומס מנטלי.',
      },
      timeline: {
        challengingMonths: ['מאי', 'נובמבר'],
        opportunityMonths: ['פברואר', 'יוני', 'אוקטובר'],
        peakMonthNoteHe: 'פברואר ואוקטובר מביאים פריצת דרך רעיונית וחברתית.',
      },
      profile: {
        elementHe: 'אוויר',
        rulingPlanetHe: 'אורנוס',
        modalityHe: 'קבוע',
        coreStrengths: ['חשיבה מקורית', 'הומניזם וקהילתיות', 'עצמאות', 'חזון עתידי'],
        shadowTraits: ['ריחוק רגשי', 'מרדנות לשם מרדנות', 'עקשנות רעיונית'],
        compatibilityMatrix: [
          { signNameHe: 'תאומים', score: 93, noteHe: 'מוח חריף, הומור וחדשנות' },
          { signNameHe: 'מאזניים', score: 92, noteHe: 'שיח פתוח, ערכים ואסתטיקה' },
          { signNameHe: 'קשת', score: 90, noteHe: 'חופש, מרחב והתלהבות' },
          { signNameHe: 'שור', score: 61, noteHe: 'מסורת מול מהפכה — דורש סבלנות' },
        ],
      },
    },

    pisces: {
      signId: 'pisces',
      signNameHe: 'דגים',
      symbol: '♓',
      dateRange: '19.2–20.3',
      updatedAtIso: todayIso,
      dailyHeadlineHe: 'השראה עדינה מתרגמת היום להישג אמיתי',
      dailySummaryHe:
        'נפטון מעניק לכם יום עשיר בחמלה, ביצירתיות ובחלומות מדויקים. קחו את הרעיון שהגיע הבוקר ותנו לו צורה ממשית.',
      weeklySummaryHe:
        'שבוע מרפא ויצירתי במיוחד. הקפידו לישון היטב ולסנן רעשי רקע של אנשים דרמטיים — השקט שלכם שווה זהב.',
      dailyScores: { love: 94, career: 84, energy: 82, luck: 91 },
      overview:
        'שנה של הגשמת חלומות בקרקע המציאות. אחרי תקופה של למידת גבולות, אתם מסוגלים סוף-סוף לתרגם השראה אמנותית ורוחנית להצלחה יציבה.',
      love: {
        singles:
          'רומנטיקה קולנועית וחיבור לב-אל-לב. שימו לב לראות את האדם שמולכם כפי שהוא באמת ולא רק את הפוטנציאל שלו.',
        couples:
          'רכות, מוזיקה, יצירה וטיולים ליד הים מעמיקים את הקשר. שתפו את בן/בת הזוג בחלומות הפנימיים שלכם.',
        compatibleSigns: ['סרטן', 'עקרב', 'שור'],
        bestMonthsForLove: ['פברואר', 'מרץ', 'יולי'],
      },
      careerAndMoney:
        'זרימה מצוינת באמנות, מוזיקה, וידאו, עיצוב, טיפול, חינוך וטכנולוגיה יצירתית. העריכו נכון את הזמן שלכם ותמחרו אותו בהתאם.',
      emotionalDilemma:
        'לספוג את המצוקות של כל החדר כאילו הן שלכם. חמלה בריאה שומרת על הפרדה ברורה.',
      numerology: {
        annualNumber: 7,
        titleHe: 'שנת ההשראה והמיקוד הפנימי',
        explanation:
          'מספר 7 מחדד את האינטואיציה הטבעית שלכם ומסייע לבחור בפרויקטים עם משמעות ונשמה.',
      },
      tarotCard: {
        cardNameHe: 'הכוהנת הגדולה',
        cardNameEn: 'The High Priestess',
        symbolism: 'חוכמה נסתרת, חלומות, הקשבה פנימית וסבלנות קסומה.',
        message: 'לא כל דבר צריך להסביר עכשיו — המתינו עוד צעד והתמונה תיחשף מעצמה.',
      },
      crystal: {
        stoneNameHe: 'אקוומרין (Aquamarine)',
        planetLinkHe: 'נפטון · יסוד המים',
        properties: 'מרגיעה סערות רגשיות, מבהירה תקשורת ומעניקה שלווה ימית.',
      },
      timeline: {
        challengingMonths: ['יוני', 'ספטמבר'],
        opportunityMonths: ['פברואר', 'מרץ', 'יולי'],
        peakMonthNoteHe: 'מרץ ויולי פותחים גל נדיר של יצירה, אהבה וסינכרוניות.',
      },
      profile: {
        elementHe: 'מים',
        rulingPlanetHe: 'נפטון',
        modalityHe: 'משתנה',
        coreStrengths: ['חמלה נדירה', 'יצירתיות אמנותית', 'אינטואיציה עמוקה', 'גמישות רגשית'],
        shadowTraits: ['בריחה מחיכוכים', 'טשטוש גבולות', 'אידיאליזציה יתר'],
        compatibilityMatrix: [
          { signNameHe: 'סרטן', score: 94, noteHe: 'עדינות, בית והבנה טלפתית' },
          { signNameHe: 'עקרב', score: 94, noteHe: 'עומק רגשי וקסם ממגנט' },
          { signNameHe: 'שור', score: 90, noteHe: 'קרקוע רך ואהבת יופי' },
          { signNameHe: 'תאומים', score: 66, noteHe: 'דמיון עשיר אך שפה רגשית שונה' },
        ],
      },
    },
  };
}

export function getLocalHoroscopeFallback(): HoroscopeCachePayload {
  const now = new Date();
  const nextRefresh = new Date(now);
  nextRefresh.setUTCHours(3, 0, 0, 0);
  if (nextRefresh.getTime() <= now.getTime()) {
    nextRefresh.setUTCDate(nextRefresh.getUTCDate() + 1);
  }
  return {
    source: 'local_fallback',
    generatedDateIso: now.toISOString().slice(0, 10),
    nextRefreshIso: nextRefresh.toISOString(),
    hebrewDateLabel: formatQuickHebrewDate(now),
    signs: buildFallbackForecasts(),
  };
}

function formatQuickHebrewDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return 'תשפ״ז';
  }
}

let cachedCatalogPromise: Promise<HoroscopeCachePayload> | null = null;

/**
 * Fetches daily cached Hebrew Horoscope JSON from our server/Cloudflare KV endpoint.
 * Zero per-visitor AI calls: always serves cached snapshot or seamless local fallback.
 */
export async function fetchHoroscopeCatalog(forceRefresh = false): Promise<HoroscopeCachePayload> {
  if (cachedCatalogPromise && !forceRefresh) {
    return cachedCatalogPromise;
  }

  cachedCatalogPromise = (async () => {
    try {
      const res = await fetch('/api/horoscope', {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const data = (await res.json()) as Partial<HoroscopeCachePayload> & { ok?: boolean };
        if (data && data.signs && data.signs.aries && data.signs.cancer) {
          return {
            source: data.source || 'express_cache',
            generatedDateIso: data.generatedDateIso || new Date().toISOString().slice(0, 10),
            nextRefreshIso: data.nextRefreshIso || new Date().toISOString(),
            hebrewDateLabel: data.hebrewDateLabel || formatQuickHebrewDate(new Date()),
            signs: data.signs as Record<HoroscopeSignId, HoroscopeSignForecast>,
          };
        }
      }
    } catch {
      // Fall through cleanly to local cached dataset
    }
    return getLocalHoroscopeFallback();
  })();

  return cachedCatalogPromise;
}
