import { ISRAEL_CITIES } from '../types/portal';

export type SiddurNusach = 'אשכנז' | 'ספרד' | 'עדות המזרח';
export type SiddurOccasion = 'חול' | 'שבת' | 'חגים ומועדים';

export interface SiddurPrayerEntry {
  id: string;
  occasion: SiddurOccasion;
  titleHe: string;
  timeHintHe: string;
  nusachText: Record<SiddurNusach, string>;
  noteHe: string;
}

export const SIDDUR_PRAYERS: readonly SiddurPrayerEntry[] = [
  {
    id: 'modeh-shacharit',
    occasion: 'חול',
    titleHe: 'ברכות השחר ומודה אני',
    timeHintHe: 'עם ההתעוררות · שחרית',
    nusachText: {
      'אשכנז':
        'מוֹדֶה אֲנִי לְפָנֶיךָ מֶלֶךְ חַי וְקַיָּם, שֶׁהֶחֱזַרְתָּ בִּי נִשְׁמָתִי בְּחֶמְלָה, רַבָּה אֱמוּנָתֶךָ.\nבָּרוּךְ אַתָּה ה׳ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם, אֲשֶׁר נָתַן לַשֶּׂכְוִי בִינָה לְהַבְחִין בֵּין יוֹם וּבֵין לָיְלָה.',
      'ספרד':
        'מוֹדֶה אֲנִי לְפָנֶיךָ מֶלֶךְ חַי וְקַיָּם, שֶׁהֶחֱזַרְתָּ בִּי נִשְׁמָתִי בְּחֶמְלָה, רַבָּה אֱמוּנָתֶךָ.\nאֱלֹהַי, נְשָׁמָה שֶׁנָּתַתָּ בִּי טְהוֹרָה הִיא, אַתָּה בְרָאתָהּ, אַתָּה יְצַרְתָּהּ, אַתָּה נְפַחְתָּהּ בִּי.',
      'עדות המזרח':
        'מוֹדֶה אֲנִי לְפָנֶיךָ מֶלֶךְ חַי וְקַיָּם, שֶׁהֶחֱזַרְתָּ בִּי נִשְׁמָתִי בְּחֶמְלָה, רַבָּה אֱמוּנָתֶךָ.\nיְהִי רָצוֹן מִלְּפָנֶיךָ ה׳ אֱלֹהֵינוּ וֵאלֹהֵי אֲבוֹתֵינוּ שֶׁתַּרְגִּילֵנוּ בְּתוֹרָתֶךָ וְתַדְבִּיקֵנוּ בְּמִצְוֹתֶיךָ.',
    },
    noteHe: 'פתיחה יומית של הכרת תודה והתחדשות בבוקר.',
  },
  {
    id: 'shema',
    occasion: 'חול',
    titleHe: 'קריאת שמע ישראל',
    timeHintHe: 'שחרית וערבית · לפני סוף זמן ק״ש',
    nusachText: {
      'אשכנז':
        'שְׁמַע יִשְׂרָאֵל ה׳ אֱלֹהֵינוּ ה׳ אֶחָד.\n(בלחש: בָּרוּךְ שֵׁם כְּבוֹד מַלְכוּתוֹ לְעוֹלָם וָעֶד.)\nוְאָהַבְתָּ אֵת ה׳ אֱלֹהֶיךָ בְּכָל לְבָבְךָ וּבְכָל נַפְשְׁךָ וּבְכָל מְאֹדֶךָ. וְהָיוּ הַדְּבָרִים הָאֵלֶּה אֲשֶׁר אָנֹכִי מְצַוְּךָ הַיּוֹם עַל לְבָבֶךָ.',
      'ספרד':
        'שְׁמַע יִשְׂרָאֵל ה׳ אֱלֹהֵינוּ ה׳ אֶחָד.\n(בלחש: בָּרוּךְ שֵׁם כְּבוֹד מַלְכוּתוֹ לְעוֹלָם וָעֶד.)\nוְאָהַבְתָּ אֵת ה׳ אֱלֹהֶיךָ בְּכָל לְבָבְךָ וּבְכָל נַפְשְׁךָ וּבְכָל מְאֹדֶךָ. וְשִׁנַּנְתָּם לְבָנֶיךָ וְדִבַּרְתָּ בָּם בְּשִׁבְתְּךָ בְּבֵיתֶךָ וּבְלֶכְתְּךָ בַדֶּרֶךְ.',
      'עדות המזרח':
        'אֵל מֶלֶךְ נֶאֱמָן. שְׁמַע יִשְׂרָאֵל ה׳ אֱלֹהֵינוּ ה׳ אֶחָד.\n(בלחש: בָּרוּךְ שֵׁם כְּבוֹד מַלְכוּתוֹ לְעוֹלָם וָעֶד.)\nוְאָהַבְתָּ אֵת ה׳ אֱלֹהֶיךָ בְּכָל לְבָבְךָ וּבְכָל נַפְשְׁךָ וּבְכָל מְאֹדֶךָ.',
    },
    noteHe: 'מכסים את העיניים ביד ימין בפסוק הראשון לצורך כוונה מלאה.',
  },
  {
    id: 'mincha-ashrei',
    occasion: 'חול',
    titleHe: 'אשרי יושבי ביתך (תפילת מנחה)',
    timeHintHe: 'מחצות וחצי ועד השקיעה',
    nusachText: {
      'אשכנז':
        'אַשְׁרֵי יוֹשְׁבֵי בֵיתֶךָ, עוֹד יְהַלְלוּךָ סֶּלָה. תְּהִלָּה לְדָוִד, אֲרוֹמִמְךָ אֱלוֹהַי הַמֶּלֶךְ וַאֲבָרְכָה שִׁמְךָ לְעוֹלָם וָעֶד. פּוֹתֵחַ אֶת יָדֶךָ וּמַשְׂבִּיעַ לְכָל חַי רָצוֹן.',
      'ספרד':
        'אַשְׁרֵי יוֹשְׁבֵי בֵיתֶךָ, עוֹד יְהַלְלוּךָ סֶּלָה. קָרוֹב ה׳ לְכָל קֹרְאָיו, לְכֹל אֲשֶׁר יִקְרָאֻהוּ בֶאֱמֶת. וַאֲנַחְנוּ נְבָרֵךְ יָהּ מֵעַתָּה וְעַד עוֹלָם הַלְלוּיָהּ.',
      'עדות המזרח':
        'לַמְנַצֵּחַ... אַשְׁרֵי יוֹשְׁבֵי בֵיתֶךָ, עוֹד יְהַלְלוּךָ סֶּלָה. פּוֹתֵחַ אֶת יָדֶךָ וּמַשְׂבִּיעַ לְכָל חַי רָצוֹן. צַדִּיק ה׳ בְּכָל דְּרָכָיו וְחָסִיד בְּכָל מַעֲשָׂיו.',
    },
    noteHe: 'נוהגים לכוון במיוחד בפסוק "פותח את ידיך ומשביע לכל חי רצון".',
  },
  {
    id: 'kabbalat-shabbat',
    occasion: 'שבת',
    titleHe: 'לכה דודי וקבלת שבת',
    timeHintHe: 'ערב שבת · לקראת שקיעה',
    nusachText: {
      'אשכנז':
        'לְכָה דוֹדִי לִקְרַאת כַּלָּה, פְּנֵי שַׁבָּת נְקַבְּלָה. שָׁמוֹר וְזָכוֹר בְּדִבּוּר אֶחָד, הִשְׁמִיעָנוּ אֵל הַמְּיֻחָד. בּוֹאִי בְשָׁלוֹם עֲטֶרֶת בַּעְלָהּ, גַּם בְּשִׂמְחָה וּבְצָהֳלָה.',
      'ספרד':
        'לְכָה דוֹדִי לִקְרַאת כַּלָּה, פְּנֵי שַׁבָּת נְקַבְּלָה. לִקְרַאת שַׁבָּת לְכוּ וְנֵלְכָה, כִּי הִיא מְקוֹר הַבְּרָכָה. בּוֹאִי בְשָׁלוֹם עֲטֶרֶת בַּעְלָהּ, גַּם בְּרִנָּה וּבְצָהֳלָה.',
      'עדות המזרח':
        'לְכָה דוֹדִי לִקְרַאת כַּלָּה, פְּנֵי שַׁבָּת נְקַבְּלָה. מִזְמוֹר שִׁיר לְיוֹם הַשַּׁבָּת, טוֹב לְהֹדוֹת לַה׳ וּלְזַמֵּר לְשִׁמְךָ עֶלְיוֹן.',
    },
    noteHe: 'בבית האחרון ("בואי בשלום") פונים לכיוון פתח בית הכנסת או מערב.',
  },
  {
    id: 'havdalah',
    occasion: 'שבת',
    titleHe: 'סדר הבדלה למוצאי שבת',
    timeHintHe: 'צאת השבת · על יין, בשמים ונר',
    nusachText: {
      'אשכנז':
        'הִנֵּה אֵל יְשׁוּעָתִי אֶבְטַח וְלֹא אֶפְחָד... בָּרוּךְ אַתָּה ה׳ בּוֹרֵא פְּרִי הַגָּפֶן. בּוֹרֵא מִינֵי בְשָׂמִים. בּוֹרֵא מְאוֹרֵי הָאֵשׁ. הַמַּבְדִּיל בֵּין קֹדֶשׁ לְחוֹל.',
      'ספרד':
        'כּוֹס יְשׁוּעוֹת אֶשָּׂא וּבְשֵׁם ה׳ אֶקְרָא... בָּרוּךְ אַתָּה ה׳ בּוֹרֵא פְּרִי הַגָּפֶן, בּוֹרֵא מִינֵי בְשָׂמִים, בּוֹרֵא מְאוֹרֵי הָאֵשׁ, הַמַּבְדִּיל בֵּין קֹדֶשׁ לְחֹל.',
      'עדות המזרח':
        'סַבְרִי מָרָנָן (לחיים): בָּרוּךְ אַתָּה ה׳ בּוֹרֵא פְּרִי הַגָּפֶן. בּוֹרֵא עֲצֵי/עִשְׂבֵי בְשָׂמִים. בּוֹרֵא מְאוֹרֵי הָאֵשׁ. הַמַּבְדִּיל בֵּין קֹדֶשׁ לְחֹל וּבֵין אוֹר לְחֹשֶׁךְ.',
    },
    noteHe: 'בברכת "בורא מאורי האש" מביטים באצבעות הידיים מול אור הנר.',
  },
  {
    id: 'hallel-festival',
    occasion: 'חגים ומועדים',
    titleHe: 'הלל ושמחת החג',
    timeHintHe: 'שלוש רגלים, חנוכה וראש חודש',
    nusachText: {
      'אשכנז':
        'בָּרוּךְ אַתָּה ה׳ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ לִקְרוֹא אֶת הַהַלֵּל.\nזֶה הַיּוֹם עָשָׂה ה׳, נָגִילָה וְנִשְׂמְחָה בוֹ. אָנָּא ה׳ הוֹשִׁיעָה נָּא, אָנָּא ה׳ הַצְלִיחָה נָּא.',
      'ספרד':
        'בָּרוּךְ אַתָּה ה׳ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ לִקְרוֹא אֶת הַהַלֵּל.\nהוֹדוּ לַה׳ כִּי טוֹב כִּי לְעוֹלָם חַסְדּוֹ. מִן הַמֵּצַר קָרָאתִי יָּהּ עָנָנִי בַּמֶּרְחָב יָהּ.',
      'עדות המזרח':
        'בָּרוּךְ אַתָּה ה׳ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ לִגְמוֹר אֶת הַהַלֵּל.\nזֶה הַיּוֹם עָשָׂה ה׳ נָגִילָה וְנִשְׂמְחָה בוֹ.',
    },
    noteHe: 'נאמר בשמחה ובשירה בחגים ובימי הלל.',
  },
];

// ── BOOK OF PSALMS (ALL 150 CHAPTERS MAPPED TO WEEKDAY & MONTH DAY) ──
export interface PsalmChapterEntry {
  chapter: number;
  hebrewNum: string;
  weekdayIndex: number; // 0=ראשון .. 6=שבת
  weekdayHe: string;
  monthDay: number; // 1..30
  themeHe: string;
  openingVerseHe: string;
}

const HEB_ONES = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
const HEB_TENS = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];

export function numberToHebrewLetters(n: number): string {
  if (n <= 0) return '';
  let rem = n;
  let out = '';
  if (rem >= 100) {
    out += 'ק';
    rem -= 100;
  }
  if (rem === 15) {
    out += 'טו';
    rem = 0;
  } else if (rem === 16) {
    out += 'טז';
    rem = 0;
  } else {
    if (rem >= 10) {
      out += HEB_TENS[Math.floor(rem / 10)] || '';
      rem %= 10;
    }
    if (rem > 0) {
      out += HEB_ONES[rem] || '';
    }
  }
  return out.length === 1 ? `${out}׳` : `${out.slice(0, -1)}״${out.slice(-1)}`;
}

const WEEKDAY_RANGES: { dayIdx: number; labelHe: string; end: number }[] = [
  { dayIdx: 0, labelHe: 'יום ראשון', end: 29 },
  { dayIdx: 1, labelHe: 'יום שני', end: 50 },
  { dayIdx: 2, labelHe: 'יום שלישי', end: 72 },
  { dayIdx: 3, labelHe: 'יום רביעי', end: 89 },
  { dayIdx: 4, labelHe: 'יום חמישי', end: 106 },
  { dayIdx: 5, labelHe: 'יום שישי', end: 119 },
  { dayIdx: 6, labelHe: 'שבת קודש', end: 150 },
];

const FEATURED_PSALMS: Record<number, { themeHe: string; openingVerseHe: string }> = {
  1: {
    themeHe: 'דרך הצדיק וברכת התורה',
    openingVerseHe: 'אַשְׁרֵי הָאִישׁ אֲשֶׁר לֹא הָלַךְ בַּעֲצַת רְשָׁעִים... וְהָיָה כְּעֵץ שָׁתוּל עַל פַּלְגֵי מָיִם אֲשֶׁר פִּרְיוֹ יִתֵּן בְּעִתּוֹ.',
  },
  20: {
    themeHe: 'תפילה להצלחה והגנה בשעת צרה',
    openingVerseHe: 'יַעַנְךָ ה׳ בְּיוֹם צָרָה, יְשַׂגֶּבְךָ שֵׁם אֱלֹהֵי יַעֲקֹב. יִשְׁלַח עֶזְרְךָ מִקֹּדֶשׁ וּמִצִּיּוֹן יִסְעָדֶךָּ.',
  },
  23: {
    themeHe: 'מזמור לדוד — ביטחון ושלווה',
    openingVerseHe: 'מִזְמוֹר לְדָוִד: ה׳ רֹעִי לֹא אֶחְסָר. בִּנְאוֹת דֶּשֶׁא יַרְבִּיצֵנִי, עַל מֵי מְנֻחוֹת יְנַהֲלֵנִי. נַפְשִׁי יְשׁוֹבֵב, יַנְחֵנִי בְמַעְגְּלֵי צֶדֶק לְמַעַן שְׁמוֹ.',
  },
  27: {
    themeHe: 'לדוד ה׳ אורי וישעי — אומץ ואמונה',
    openingVerseHe: 'לְדָוִד ה׳ אוֹרִי וְיִשְׁעִי מִמִּי אִירָא, ה׳ מָעוֹז חַיַּי מִמִּי אֶפְחָד. אַחַת שָׁאַלְתִּי מֵאֵת ה׳ אוֹתָהּ אֲבַקֵּשׁ.',
  },
  30: {
    themeHe: 'מזמור שיר חנוכת הבית — הודיה על ריפוי',
    openingVerseHe: 'אֲרוֹמִמְךָ ה׳ כִּי דִלִּיתָנִי... הָפַכְתָּ מִסְפְּדִי לְמָחוֹל לִי, פִּתַּחְתָּ שַׂקִּי וַתְּאַזְּרֵנִי שִׂמְחָה.',
  },
  91: {
    themeHe: 'יושב בסתר עליון — שמירה וברכה',
    openingVerseHe: 'יֹשֵׁב בְּסֵתֶר עֶלְיוֹן בְּצֵל שַׁדַּי יִתְלוֹנָן. כִּי מַלְאָכָיו יְצַוֶּה לָּךְ לִשְׁמָרְךָ בְּכָל דְּרָכֶיךָ.',
  },
  100: {
    themeHe: 'מזמור לתודה — הכרת הטוב ושמחה',
    openingVerseHe: 'מִזְמוֹר לְתוֹדָה: הָרִיעוּ לַה׳ כָּל הָאָרֶץ. עִבְדוּ אֶת ה׳ בְּשִׂמְחָה, בֹּאוּ לְפָנָיו בִּרְנָנָה.',
  },
  121: {
    themeHe: 'שיר למעלות — שמירה בדרכים',
    openingVerseHe: 'שִׁיר לַמַּעֲלוֹת: אֶשָּׂא עֵינַי אֶל הֶהָרִים מֵאַיִן יָבֹא עֶזְרִי. עֶזְרִי מֵעִם ה׳ עֹשֵׂה שָׁמַיִם וָאָרֶץ. הִנֵּה לֹא יָנוּם וְלֹא יִישָׁן שׁוֹמֵר יִשְׂרָאֵל.',
  },
  126: {
    themeHe: 'שיר המעלות בשוב ה׳ את שיבת ציון',
    openingVerseHe: 'שִׁיר הַמַּעֲלוֹת: בְּשׁוּב ה׳ אֶת שִׁיבַת צִיּוֹן הָיִינוּ כְּחֹלְמִים. הַזֹּרְעִים בְּדִמְעָה בְּרִנָּה יִקְצֹרוּ.',
  },
  130: {
    themeHe: 'ממעמקים קראתיך — תפילת עומק',
    openingVerseHe: 'שִׁיר הַמַּעֲלוֹת: מִמַּעֲמַקִּים קְרָאתִיךָ ה׳. אֲדֹנָי שִׁמְעָה בְקוֹלִי, תִּהְיֶינָה אָזְנֶיךָ קַשֻּׁבוֹת לְקוֹל תַּחֲנוּנָי.',
  },
  150: {
    themeHe: 'הללויה — שירת ההודיה המסיימת',
    openingVerseHe: 'הַלְלוּיָהּ הַלְלוּ אֵל בְּקָדְשׁוֹ... הַלְלוּהוּ בְּתֵקַע שׁוֹפָר, הַלְלוּהוּ בְּנֵבֶל וְכִנּוֹר. כֹּל הַנְּשָׁמָה תְּהַלֵּל יָהּ הַלְלוּיָהּ.',
  },
};

export const ALL_150_PSALMS: readonly PsalmChapterEntry[] = Array.from({ length: 150 }, (_, idx) => {
  const ch = idx + 1;
  const wk = WEEKDAY_RANGES.find((r) => ch <= r.end) || WEEKDAY_RANGES[6];
  const monthDay = Math.min(30, Math.ceil(ch / 5));
  const featured = FEATURED_PSALMS[ch];
  return {
    chapter: ch,
    hebrewNum: numberToHebrewLetters(ch),
    weekdayIndex: wk.dayIdx,
    weekdayHe: wk.labelHe,
    monthDay,
    themeHe:
      featured?.themeHe ||
      (ch >= 120 && ch <= 134
        ? 'שיר המעלות · עלייה, אחדות ושלום'
        : ch <= 41
        ? 'ספר ראשון · תפילות דוד, ביטחון וישועה'
        : ch <= 72
        ? 'ספר שני · כיסופים, חיזוק ואמונה'
        : ch <= 89
        ? 'ספר שלישי · מזמורי אסף ובני קרח'
        : ch <= 106
        ? 'ספר רביעי · תפילת משה והודיה על הבריאה'
        : 'ספר חמישי · הלל, הודיה ותקווה'),
    openingVerseHe:
      featured?.openingVerseHe ||
      `פרק ${numberToHebrewLetters(ch)} בתהילים (${wk.labelHe} · יום ${monthDay} בחודש). פרק מומלץ לקריאה יומית, כוונה אישית והודיה.`,
  };
});

// ── COUNTING THE OMER (49 DAYS) ──
const OMER_SEFIROT = ['חסד', 'גבורה', 'תפארת', 'נצח', 'הוד', 'יסוד', 'מלכות'] as const;

export interface OmerDayInfo {
  day: number;
  weeks: number;
  remainderDays: number;
  countTextHe: string;
  sefirahHe: string;
  blessingHe: string;
}

export function getOmerDayInfo(day: number): OmerDayInfo {
  const safeDay = Math.min(49, Math.max(1, Math.round(day)));
  const weeks = Math.floor(safeDay / 7);
  const remainderDays = safeDay % 7;
  const innerIdx = (safeDay - 1) % 7;
  const outerIdx = Math.floor((safeDay - 1) / 7);
  const sefirahHe = `${OMER_SEFIROT[innerIdx]} שב${OMER_SEFIROT[outerIdx]}`;

  let countTextHe = `היום ${safeDay} ימים לעומר`;
  if (safeDay === 1) countTextHe = 'היום יום אחד לעומר';
  else if (weeks > 0 && remainderDays === 0) {
    countTextHe = `היום ${safeDay} יום, שהם ${weeks === 1 ? 'שבוע אחד' : `${weeks} שבועות`} לעומר`;
  } else if (weeks > 0) {
    countTextHe = `היום ${safeDay} יום, שהם ${weeks === 1 ? 'שבוע אחד' : `${weeks} שבועות`} ו-${
      remainderDays === 1 ? 'יום אחד' : `${remainderDays} ימים`
    } לעומר`;
  }

  return {
    day: safeDay,
    weeks,
    remainderDays,
    countTextHe,
    sefirahHe,
    blessingHe:
      'בָּרוּךְ אַתָּה ה׳ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ עַל סְפִירַת הָעֹמֶר.',
  };
}

// ── JERUSALEM / KOTEL COMPASS ──
const KOTEL_LAT = 31.7767;
const KOTEL_LNG = 35.2345;

export interface KotelCompassResult {
  bearingDeg: number;
  cardinalHe: string;
  distanceKm: number;
  originLabel: string;
}

export function calculateBearingToKotel(lat: number, lng: number, originLabel: string): KotelCompassResult {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;

  const phi1 = toRad(lat);
  const phi2 = toRad(KOTEL_LAT);
  const dLambda = toRad(KOTEL_LNG - lng);

  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  const bearingDeg = Math.round((toDeg(Math.atan2(y, x)) + 360) % 360);

  // Haversine distance
  const dPhi = toRad(KOTEL_LAT - lat);
  const a =
    Math.sin(dPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
  const distanceKm = Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));

  const dirs = ['צפון', 'צפון-מזרח', 'מזרח', 'דרום-מזרח', 'דרום', 'דרום-מערב', 'מערב', 'צפון-מערב'];
  const cardinalHe = dirs[Math.round(bearingDeg / 45) % 8] || 'מזרח';

  return { bearingDeg, cardinalHe, distanceKm, originLabel };
}

export function getCityCoordinates(cityName: string): { lat: number; lng: number; name: string } {
  const match =
    ISRAEL_CITIES.find((c) => c.name === cityName || cityName.includes(c.name.split('-')[0])) ||
    ISRAEL_CITIES[0];
  return { lat: match.lat, lng: match.lng, name: match.name };
}

// ── RABBEINU TAM + LIVE NEXT-ZMAN COUNTDOWN + FAST-DAY ALERT ──
export function addMinutesToHHMM(hhmm: string, deltaMin: number): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const total = (h * 60 + m + deltaMin + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function computeNextZmanCountdown(
  orderedZmanim: { labelHe: string; timeHHMM: string }[],
  now: Date = new Date(),
): { nextLabelHe: string; nextTimeHHMM: string; countdownHe: string } {
  const nowStr = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jerusalem',
  });
  const [nh, nm, ns] = nowStr.split(':').map(Number);
  const nowSec = (nh || 0) * 3600 + (nm || 0) * 60 + (ns || 0);

  for (const z of orderedZmanim) {
    const [zh, zm] = z.timeHHMM.split(':').map(Number);
    if (!Number.isFinite(zh) || !Number.isFinite(zm)) continue;
    const zSec = zh * 3600 + zm * 60;
    if (zSec > nowSec) {
      const diff = zSec - nowSec;
      const hrs = Math.floor(diff / 3600);
      const mins = Math.floor((diff % 3600) / 60);
      const secs = diff % 60;
      return {
        nextLabelHe: z.labelHe,
        nextTimeHHMM: z.timeHHMM,
        countdownHe: `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
      };
    }
  }

  const first = orderedZmanim[0] || { labelHe: 'עלות השחר', timeHHMM: '05:19' };
  const [fh, fm] = first.timeHHMM.split(':').map(Number);
  const diff = 86400 - nowSec + ((fh || 5) * 3600 + (fm || 19) * 60);
  const hrs = Math.floor(diff / 3600);
  const mins = Math.floor((diff % 3600) / 60);
  const secs = diff % 60;
  return {
    nextLabelHe: `${first.labelHe} (מחר)`,
    nextTimeHHMM: first.timeHHMM,
    countdownHe: `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
  };
}

export interface FastDayAlertInfo {
  titleHe: string;
  hebrewDateHe: string;
  startsHe: string;
  endsHe: string;
  isActiveSoon: boolean;
}

export function getFastDayAlert(date: Date = new Date()): FastDayAlertInfo {
  // Detect Hebrew month/day via Intl to trigger real seasonal alert when close to a fast day
  try {
    const parts = new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
      day: 'numeric',
      month: 'long',
    }).formatToParts(date);
    const day = Number(parts.find((p) => p.type === 'day')?.value || '1');
    const month = parts.find((p) => p.type === 'month')?.value || '';

    if (month.includes('טבת') && day >= 7 && day <= 15) {
      return {
        titleHe: 'צום עשרה בטבת',
        hebrewDateHe: 'י׳ בטבת',
        startsHe: 'עלות השחר (05:19)',
        endsHe: 'צאת הכוכבים (17:12)',
        isActiveSoon: true,
      };
    }
    if (month.includes('אדר') && day >= 10 && day <= 14) {
      return {
        titleHe: 'תענית אסתר',
        hebrewDateHe: 'י״ג באדר',
        startsHe: 'עלות השחר',
        endsHe: 'צאת הכוכבים (לפני קריאת המגילה)',
        isActiveSoon: true,
      };
    }
    if (month.includes('תמוז') && day >= 14 && day <= 18) {
      return {
        titleHe: 'צום שבעה עשר בתמוז',
        hebrewDateHe: 'י״ז בתמוז',
        startsHe: 'עלות השחר',
        endsHe: 'צאת הכוכבים',
        isActiveSoon: true,
      };
    }
    if (month.includes('אב') && day >= 6 && day <= 10) {
      return {
        titleHe: 'צום תשעה באב',
        hebrewDateHe: 'ט׳ באב',
        startsHe: 'שקיעת החמה (ערב הצום)',
        endsHe: 'צאת הכוכבים',
        isActiveSoon: true,
      };
    }
  } catch {
    // Fallback
  }

  return {
    titleHe: 'לוח הצומות הקרוב: תענית אסתר · י״ז בתמוז · ט׳ באב',
    hebrewDateHe: 'מעקב זמני צומות אוטומטי',
    startsHe: 'עלות השחר',
    endsHe: 'צאת הכוכבים',
    isActiveSoon: false,
  };
}

// ── PERSONAL HEBREW DATE REMINDERS ──
export interface HebrewReminderEntry {
  id: string;
  labelHe: string;
  kind: 'יום הולדת עברי' | 'בר/בת מצווה' | 'יארצייט / אזכרה' | 'יום נישואין';
  hebrewDay: number;
  hebrewMonthHe: string;
  nextGregorianEstimateHe: string;
}

export const HEBREW_MONTHS_LIST = [
  'תשרי',
  'חשוון',
  'כסלו',
  'טבת',
  'שבט',
  'אדר',
  'ניסן',
  'אייר',
  'סיוון',
  'תמוז',
  'אב',
  'אלול',
] as const;

export function estimateNextGregorianForHebrewDate(hebrewDay: number, hebrewMonthHe: string): string {
  // Scan the next 365 days using Intl Hebrew calendar to find the exact upcoming Gregorian match!
  const today = new Date();
  try {
    const fmt = new Intl.DateTimeFormat('he-IL-u-ca-hebrew', {
      day: 'numeric',
      month: 'long',
    });
    for (let offset = 0; offset <= 385; offset++) {
      const candidate = new Date(today.getTime() + offset * 86400000);
      const parts = fmt.formatToParts(candidate);
      const d = Number(parts.find((p) => p.type === 'day')?.value || '0');
      const m = parts.find((p) => p.type === 'month')?.value || '';
      if (d === hebrewDay && m.includes(hebrewMonthHe.replace('יי', 'י'))) {
        return candidate.toLocaleDateString('he-IL', {
          weekday: 'short',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
      }
    }
  } catch {
    // Fallback
  }
  return 'בשנה העברית הקרובה';
}

// ── GEMATRIA & NUMEROLOGY CALCULATOR (100% CLIENT-SIDE, ZERO API CALLS) ──
const HEBREW_GEMATRIA_MAP: Record<string, number> = {
  א: 1, ב: 2, ג: 3, ד: 4, ה: 5, ו: 6, ז: 7, ח: 8, ט: 9,
  י: 10, כ: 20, ך: 20, ל: 30, מ: 40, ם: 40, נ: 50, ן: 50,
  ס: 60, ע: 70, פ: 80, ף: 80, צ: 90, ץ: 90,
  ק: 100, ר: 200, ש: 300, ת: 400,
};

const NUMEROLOGY_MEANINGS: Record<number, { titleHe: string; meaningHe: string }> = {
  1: { titleHe: 'מנהיגות והתחלה חדשה', meaningHe: 'אנרגיה של יוזמה, עצמאות, אומץ ופריצת דרך מקורית.' },
  2: { titleHe: 'הרמוניה ושותפות', meaningHe: 'רגישות, הקשבה, דיפלומטיה וחיבור עמוק בין אנשים.' },
  3: { titleHe: 'יצירה, שמחה וביטוי', meaningHe: 'קסם אישי, אופטימיות, כישרון מילולי וזרימה אמנותית.' },
  4: { titleHe: 'יציבות ובניית יסודות', meaningHe: 'אחריות, דיוק, התמדה והפיכת רעיונות למציאות איתנה.' },
  5: { titleHe: 'חופש, תנועה וסקרנות', meaningHe: 'גמישות מחשבתית, הרפתקנות, תקשורת מהירה והתחדשות.' },
  6: { titleHe: 'לב, משפחה ואסתטיקה', meaningHe: 'אהבה, נתינה, טיפוח הבית ואיזון רגשי עמוק.' },
  7: { titleHe: 'חוכמה, עומק ורוחניות', meaningHe: 'אינטואיציה חדה, מחקר פנימי, שקט ותבונה נדירה.' },
  8: { titleHe: 'עוצמה, שפע והישגיות', meaningHe: 'ראייה אסטרטגית, כוח ביצוע, מנהיגות והצלחה חומרית.' },
  9: { titleHe: 'חמלה, השראה ושליחות', meaningHe: 'ראייה רחבה, נדיבות, השפעה חברתית והשלמת מעגלים.' },
};

const FAMOUS_GEMATRIA_WORDS: Record<number, string[]> = {
  13: ['אהבה', 'אחד'],
  18: ['חי'],
  26: ['שם הויה'],
  32: ['לב'],
  72: ['חסד'],
  86: ['אלוהים', 'הטבע'],
  100: ['יופי'],
  137: ['קבלה'],
  207: ['אור', 'רז'],
  248: ['אברהם', 'רחם'],
  358: ['משיח'],
  376: ['שלום'],
  541: ['ישראל'],
};

export interface GematriaResult {
  cleanedHe: string;
  standardValue: number;
  reducedNumber: number; // 1..9
  lettersBreakdown: { char: string; value: number }[];
  numerologyTitleHe: string;
  numerologyMeaningHe: string;
  matchingWordsHe: string[];
}

export function calculateHebrewGematria(rawText: string): GematriaResult {
  const lettersBreakdown: { char: string; value: number }[] = [];
  let standardValue = 0;
  for (const ch of rawText) {
    const val = HEBREW_GEMATRIA_MAP[ch];
    if (val) {
      lettersBreakdown.push({ char: ch, value: val });
      standardValue += val;
    }
  }
  let reduced = standardValue;
  while (reduced > 9) {
    reduced = String(reduced)
      .split('')
      .reduce((acc, d) => acc + Number(d), 0);
  }
  const safeReduced = reduced || 1;
  const info = NUMEROLOGY_MEANINGS[safeReduced] || NUMEROLOGY_MEANINGS[1];

  return {
    cleanedHe: lettersBreakdown.map((l) => l.char).join(''),
    standardValue,
    reducedNumber: safeReduced,
    lettersBreakdown,
    numerologyTitleHe: info.titleHe,
    numerologyMeaningHe: info.meaningHe,
    matchingWordsHe: FAMOUS_GEMATRIA_WORDS[standardValue] || [],
  };
}

// ── DAILY TAROT / AFFIRMATION DRAW (CLOUDFLARE KV STUB + INSTANT FALLBACK) ──
export interface DailyTarotCardEntry {
  id: string;
  cardNameHe: string;
  cardNameEn: string;
  arcanaNum: string;
  elementHe: string;
  affirmationHe: string;
  interpretationHe: string;
  actionTipHe: string;
  source?: 'cloudflare_kv' | 'local_fallback';
}

export const DAILY_TAROT_DECK: readonly DailyTarotCardEntry[] = [
  {
    id: 'sun',
    cardNameHe: 'השמש',
    cardNameEn: 'The Sun',
    arcanaNum: 'XIX',
    elementHe: 'אש',
    affirmationHe: 'אני נפתח/ת לאור, לבהירות ולשמחה פשוטה היום.',
    interpretationHe: 'בהירות, הצלחה גלויה ואנרגיה חמה שממיסה ספקות ישנים.',
    actionTipHe: 'שתפו בשורה טובה או מחמאה כנה עם אדם קרוב עוד היום.',
  },
  {
    id: 'star',
    cardNameHe: 'הכוכב',
    cardNameEn: 'The Star',
    arcanaNum: 'XVII',
    elementHe: 'אוויר',
    affirmationHe: 'הדרך שלי מוארת גם כשאני רואה רק את הצעד הבא.',
    interpretationHe: 'ריפוי רגשי, השראה שקטה ותחושת תקווה מחודשת.',
    actionTipHe: 'רשמו חלום אחד שדחיתם ובצעו פעולה זעירה לקראתו.',
  },
  {
    id: 'magician',
    cardNameHe: 'הקוסם',
    cardNameEn: 'The Magician',
    arcanaNum: 'I',
    elementHe: 'אוויר',
    affirmationHe: 'כל הכלים והכישרונות שאני צריך/ה כבר נמצאים בידיי.',
    interpretationHe: 'זמן יוזמה, יצירתיות והפיכת רעיון מופשט לתוצאה מוחשית.',
    actionTipHe: 'התחילו את המשימה החשובה של היום ב-15 דקות ממוקדות.',
  },
  {
    id: 'empress',
    cardNameHe: 'הקיסרית',
    cardNameEn: 'The Empress',
    arcanaNum: 'III',
    elementHe: 'אדמה',
    affirmationHe: 'שפע, רוך ויצירה זורמים אליי בנחת.',
    interpretationHe: 'פריחה, טיפוח עצמי, יופי והזנת מערכות יחסים.',
    actionTipHe: 'פנקו את עצמכם בארוחה טובה, צמח חדש או הליכה בטבע.',
  },
  {
    id: 'strength',
    cardNameHe: 'הכוח',
    cardNameEn: 'Strength',
    arcanaNum: 'VIII',
    elementHe: 'אש',
    affirmationHe: 'העוצמה האמיתית שלי נובעת מרוגע, חמלה ואיפוק.',
    interpretationHe: 'שליטה עדינה במצב מאתגר — לב פתוח מנצח כוחניות.',
    actionTipHe: 'לפני תגובה מהירה, קחו נשימה עמוקה של 4 שניות.',
  },
  {
    id: 'wheel',
    cardNameHe: 'גלגל המזל',
    cardNameEn: 'Wheel of Fortune',
    arcanaNum: 'X',
    elementHe: 'אש',
    affirmationHe: 'אני מקבל/ת שינויים בסקרנות ומזהה הזדמנויות חדשות.',
    interpretationHe: 'תזמון מפתיע לטובה ותפנית מרעננת בשגרה.',
    actionTipHe: 'אמרו "כן" להזמנה ספונטנית או רעיון לא צפוי היום.',
  },
  {
    id: 'priestess',
    cardNameHe: 'הכוהנת הגדולה',
    cardNameEn: 'The High Priestess',
    arcanaNum: 'II',
    elementHe: 'מים',
    affirmationHe: 'האינטואיציה שלי מדויקת — אני מקשיב/ה לשקט הפנימי.',
    interpretationHe: 'תשובות מתגלות דרך הקשבה ולא דרך לחץ.',
    actionTipHe: 'קחו 10 דקות של שקט ללא מסכים לפני החלטה חשובה.',
  },
];

export async function fetchDailyTarotCard(): Promise<DailyTarotCardEntry> {
  try {
    const res = await fetch('/api/tarot/daily', { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const json = (await res.json()) as Partial<DailyTarotCardEntry>;
      if (json && json.cardNameHe && json.affirmationHe) {
        return {
          id: json.id || 'kv-daily',
          cardNameHe: json.cardNameHe,
          cardNameEn: json.cardNameEn || 'Daily Card',
          arcanaNum: json.arcanaNum || '★',
          elementHe: json.elementHe || 'אור',
          affirmationHe: json.affirmationHe,
          interpretationHe: json.interpretationHe || '',
          actionTipHe: json.actionTipHe || '',
          source: 'cloudflare_kv',
        };
      }
    }
  } catch {
    // Graceful fallback
  }
  const daySeed = Math.floor(Date.now() / 86400000);
  const picked = DAILY_TAROT_DECK[daySeed % DAILY_TAROT_DECK.length];
  return { ...picked, source: 'local_fallback' };
}
