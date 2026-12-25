import { GENERATED_ASSETS, type PublicProfile } from '../types/portal';

export type NightlifeRegionGroup =
  | 'israel'
  | 'asia'
  | 'europe'
  | 'americas'
  | 'middle_east'
  | 'oceania';

export interface CityNightlifeVenue {
  id: string;
  nameHe: string;
  typeHe: string;
  districtHe: string;
  vibeHe: string;
  peakHoursHe: string;
  tipHe: string;
  baseCheckIns: number;
}

export interface GlobalNightlifeCityGuide {
  id: string;
  cityHe: string;
  countryHe: string;
  countryCode: string;
  regionGroup: NightlifeRegionGroup;
  timeZone: string;
  headlineHe: string;
  districtsHe: readonly string[];
  hebrewInsiderTipHe: string;
  signatureDrinkHe: string;
  accentFrom: string;
  accentTo: string;
  venues: readonly CityNightlifeVenue[];
}

export interface NightlifeMoodOption {
  id: string;
  labelHe: string;
  shortHe: string;
}

export interface NightlifeTrackOption {
  id: string;
  title: string;
  artist: string;
  vibeHe: string;
  mediaUrl: string;
  bpm: number;
}

export interface NightlifeProfileCardData {
  id: string;
  uid: string;
  displayName: string;
  handle: string;
  avatarUrl: string;
  cityHe: string;
  countryHe: string;
  isAbroad: boolean;
  moodId: string;
  vibeTags: string[];
  anthemTrackId: string;
  customTrackLabel?: string;
  voiceIntroText: string;
  voiceDurationLabel: string;
  voiceAudioDataUrl?: string;
  checkedInVenue?: string;
  checkedInCity?: string;
  cheersCount: number;
  isOnlineNow: boolean;
  isCurrentUser?: boolean;
  profileRef?: PublicProfile;
}

export const NIGHTLIFE_MOODS: readonly NightlifeMoodOption[] = [
  { id: 'heading-out', labelHe: 'בדרך לבר', shortHe: 'בדרך לבר' },
  { id: 'looking-crew', labelHe: 'מחפש/ת חבר׳ה להערב', shortHe: 'מחפש/ת חבר׳ה' },
  { id: 'on-dancefloor', labelHe: 'כבר ברחבה', shortHe: 'כבר ברחבה' },
  { id: 'chill-cocktails', labelHe: 'צ׳יל וקוקטייל', shortHe: 'קוקטייל וצ׳יל' },
  { id: 'open-tips', labelHe: 'פתוח/ה להמלצה בעיר', shortHe: 'פתוח/ה להמלצה' },
];

export const NIGHTLIFE_VIBE_TAGS: readonly string[] = [
  'רופטופ ונוף',
  'טכנו ודיפ האוס',
  'קוקטיילים',
  'הופעה חיה',
  'מיינסטרים והיפ הופ',
  'לייט נייט ואוכל',
  'חוף ושקיעה',
  'ג׳אז ויין',
  'קריוקי וצחוקים',
  'מטיילים וישראלים בחו״ל',
];

export const NIGHTLIFE_ANTHEM_TRACKS: readonly NightlifeTrackOption[] = [
  {
    id: 'anthem-1075-megamix',
    title: 'מגה מיקס 107.5 FM — סט פתיחת ערב',
    artist: 'רדיו חיפה 107.5',
    vibeHe: 'קלאב ומיינסטרים ישראלי',
    mediaUrl: 'https://1075.fm/shows/%D7%9E%D7%92%D7%94-%D7%9E%D7%99%D7%A7%D7%A1',
    bpm: 126,
  },
  {
    id: 'anthem-tlv-deep',
    title: 'Tel Aviv Rooftop Sunset — Deep House Mix',
    artist: 'Rothschild Sessions',
    vibeHe: 'דיפ האוס ושקיעה',
    mediaUrl: 'https://www.youtube.com/watch?v=5qap5aO4i9A',
    bpm: 122,
  },
  {
    id: 'anthem-berlin-melodic',
    title: 'Afterhours Melodic Techno — Live Set',
    artist: 'Kreuzberg Nightshift',
    vibeHe: 'מלודיק טכנו',
    mediaUrl: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
    bpm: 128,
  },
  {
    id: 'anthem-shanghai-lounge',
    title: 'Bund Skyline Groove — Nu-Disco & Cocktails',
    artist: 'Asia Late Lounge',
    vibeHe: 'נו-דיסקו ורופטופ',
    mediaUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    bpm: 118,
  },
  {
    id: 'anthem-med-party',
    title: 'חפלה ים תיכונית & אפרו-האוס',
    artist: 'Mediterranean Beats',
    vibeHe: 'אפרו-האוס ושמח',
    mediaUrl: 'https://www.youtube.com/watch?v=DWcJFNfaw9c',
    bpm: 124,
  },
];

export const GLOBAL_NIGHTLIFE_CITY_GUIDES: readonly GlobalNightlifeCityGuide[] = [
  // ── ISRAEL ──
  {
    id: 'guide-tlv',
    cityHe: 'תל אביב-יפו',
    countryHe: 'ישראל',
    countryCode: 'IL',
    regionGroup: 'israel',
    timeZone: 'Asia/Jerusalem',
    headlineHe: 'ברים שכונתיים, רופטופים פתוחים ורחבות טכנו עד הזריחה',
    districtsHe: ['שדרות רוטשילד', 'פלורנטין', 'שוק הפשפשים יפו', 'נחלת בנימין', 'נמל תל אביב'],
    hebrewInsiderTipHe: 'הערב מתחיל באמת מ-22:30 בנחלת בנימין או פלורנטין, והרחבות המרכזיות מתמלאות אחרי חצות.',
    signatureDrinkHe: 'ג׳ין בזיליקום / ערק אשכוליות',
    accentFrom: '#0f5e43',
    accentTo: '#134e4a',
    venues: [
      {
        id: 'tlv-teder',
        nameHe: 'תדר · בית רומנו',
        typeHe: 'חצר תרבות, פיצה ותקלוט חי',
        districtHe: 'דרך יפו 9',
        vibeHe: 'אינדי, דיסקו, קהל מקומי פתוח',
        peakHoursHe: '21:30–02:30',
        tipHe: 'שווה להגיע לפני 22:00 לתפוס שולחן בחצר המרכזית.',
        baseCheckIns: 64,
      },
      {
        id: 'tlv-kuli',
        nameHe: 'כולי עלמא',
        typeHe: 'בר-מועדון רב חללים ואמנות',
        districtHe: 'מקווה ישראל 10',
        vibeHe: 'אלקטרוני, היפ הופ וגלריית לילה',
        peakHoursHe: '23:00–04:00',
        tipHe: 'כניסה חינם — בערבי חמישי ושישי מומלץ להקדים לפני 23:30.',
        baseCheckIns: 82,
      },
      {
        id: 'tlv-imperial',
        nameHe: 'אימפריאל קראפט קוקטייל בר',
        typeHe: 'בר קוקטיילים אינטימי',
        districtHe: 'הירקון 66',
        vibeHe: 'שיחה טובה, תאורה חמה ומיקסולוגיה',
        peakHoursHe: '20:30–01:00',
        tipHe: 'מומלץ להזמין מקום על הבר מראש לחוויית קוקטיילים אישית.',
        baseCheckIns: 39,
      },
      {
        id: 'tlv-phi',
        nameHe: 'פיי גארדן (Phi Garden)',
        typeHe: 'גינת טכנו ואלקטרוניקה',
        districtHe: 'אחד העם 54',
        vibeHe: 'דיפ האוס, טכנו ורחבה פתוחה',
        peakHoursHe: '00:00–05:30',
        tipHe: 'ליינאפים מקומיים מעולים וקהל קבוע שאוהב מוזיקה נקייה.',
        baseCheckIns: 51,
      },
    ],
  },
  {
    id: 'guide-jlm',
    cityHe: 'ירושלים',
    countryHe: 'ישראל',
    countryCode: 'IL',
    regionGroup: 'israel',
    timeZone: 'Asia/Jerusalem',
    headlineHe: 'סמטאות מחנה יהודה בלילה, ברים באבן ירושלמית והופעות חיות',
    districtsHe: ['שוק מחנה יהודה', 'נחלת שבעה', 'מתחם התחנה', 'עמק רפאים'],
    hebrewInsiderTipHe: 'בלילות חמישי שוק מחנה יהודה הופך למסיבת רחוב אחת גדולה — תתחילו בדרינק בשוק ועברו להופעה בנחלת שבעה.',
    signatureDrinkHe: 'בירה בוטיק ירושלמית / קוקטייל רימונים',
    accentFrom: '#1e3a5f',
    accentTo: '#312e81',
    venues: [
      {
        id: 'jlm-shuk',
        nameHe: 'קזינו דה פריז · מחנה יהודה',
        typeHe: 'בר שוק ומוזיקה חיה',
        districtHe: 'מחנה יהודה',
        vibeHe: 'שמח, צפוף וחברותי',
        peakHoursHe: '21:30–02:00',
        tipHe: 'חמישי בערב זה השיא — אווירה שאין בשום עיר אחרת.',
        baseCheckIns: 46,
      },
      {
        id: 'jlm-gatsby',
        nameHe: 'גטסבי קוקטייל רום',
        typeHe: 'ספיקאיזי וקוקטיילים',
        districtHe: 'הלל 18',
        vibeHe: 'סטייל קלאסי, ג׳אז ושיחה רגועה',
        peakHoursHe: '21:00–01:30',
        tipHe: 'כניסה מאחורי ספרייה סודית — מושלם לדייט או ערב שקט.',
        baseCheckIns: 33,
      },
      {
        id: 'jlm-yellow',
        nameHe: 'הצוללת הצהובה',
        typeHe: 'מועדון הופעות חיות',
        districtHe: 'הרכבים 13',
        vibeHe: 'רוק, אינדי, ג׳אז ואנרגיה ירושלמית',
        peakHoursHe: '21:00–00:30',
        tipHe: 'שווה לבדוק את לוח ההופעות מראש ולשלב עם בר לפני.',
        baseCheckIns: 29,
      },
    ],
  },
  {
    id: 'guide-haifa',
    cityHe: 'חיפה',
    countryHe: 'ישראל',
    countryCode: 'IL',
    regionGroup: 'israel',
    timeZone: 'Asia/Jerusalem',
    headlineHe: 'העיר התחתית המתעוררת, ברים על ציר מוריה ובריזה מהכרמל',
    districtsHe: ['העיר התחתית', 'ציר מוריה', 'מסדה', 'חוף דדו'],
    hebrewInsiderTipHe: 'רחוב הנמל והסמטאות של העיר התחתית מרכזים את רוב הברים והמסיבות השוות של חמישי ושישי.',
    signatureDrinkHe: 'שפריץ הדרים / בירה מהחבית',
    accentFrom: '#0c4a6e',
    accentTo: '#155e75',
    venues: [
      {
        id: 'hfa-hanamal',
        nameHe: 'מתחם רחוב הנמל',
        typeHe: 'ברים פתוחים ומוזיקה חיה',
        districtHe: 'העיר התחתית',
        vibeHe: 'סטודנטים, מוזיקה מגוונת ואווירה משוחררת',
        peakHoursHe: '21:30–02:30',
        tipHe: 'קל לעבור בין 3–4 ברים ברגל בלי להזיז רכב.',
        baseCheckIns: 38,
      },
      {
        id: 'hfa-masada',
        nameHe: 'סצינת רחוב מסדה',
        typeHe: 'ברי שכונה, יין ואינדי',
        districtHe: 'הדר הכרמל',
        vibeHe: 'אמנותי, חמים ולא מתאמץ',
        peakHoursHe: '20:30–01:00',
        tipHe: 'מושלם לפתיחת ערב עם יין ומוזיקה טובה.',
        baseCheckIns: 27,
      },
    ],
  },
  {
    id: 'guide-eilat',
    cityHe: 'אילת',
    countryHe: 'ישראל',
    countryCode: 'IL',
    regionGroup: 'israel',
    timeZone: 'Asia/Jerusalem',
    headlineHe: 'ברי חוף בים האדום, מסיבות חופשה ולייט נייט בטיילת',
    districtsHe: ['החוף הצפוני', 'מרכז התיירות', 'חוף הדקל', 'המרינה'],
    hebrewInsiderTipHe: 'מתחילים בשקיעה בחוף הדקל או המרינה, וממשיכים לברים של מרכז התיירות והחוף הצפוני.',
    signatureDrinkHe: 'מוחיטו אננס צונן',
    accentFrom: '#9a3412',
    accentTo: '#0f766e',
    venues: [
      {
        id: 'elt-mikes',
        nameHe: 'ברי הטיילת והמרינה',
        typeHe: 'דאנסברים ומוזיקה חיה',
        districtHe: 'החוף הצפוני',
        vibeHe: 'חופשה, מיינסטרים ושמח',
        peakHoursHe: '22:00–03:30',
        tipHe: 'ערב חמישי ושישי עמוסים בישראלים בחופשה — הכי קל להכיר חבר׳ה.',
        baseCheckIns: 44,
      },
      {
        id: 'elt-beach',
        nameHe: 'שקיעה ולייב בחוף הדקל',
        typeHe: 'בר חוף וצ׳יל אאוט',
        districtHe: 'חוף הדקל',
        vibeHe: 'רגוע, בריזה, קוקטיילים ומוזיקת עולם',
        peakHoursHe: '18:00–23:30',
        tipHe: 'תגיעו שעה לפני השקיעה לתפוס כריות מול המים.',
        baseCheckIns: 35,
      },
    ],
  },
  // ── ASIA & CHINA ──
  {
    id: 'guide-shanghai',
    cityHe: 'שנגחאי',
    countryHe: 'סין',
    countryCode: 'CN',
    regionGroup: 'asia',
    timeZone: 'Asia/Shanghai',
    headlineHe: 'רופטופים מול קו הרקיע של פודונג, ספיקאיזי ברובע הצרפתי וקלאבים עד הבוקר',
    districtsHe: ['הבונד (The Bund)', 'הרובע הצרפתי (French Concession)', 'שין-טיין-די (Xintiandi)', 'ג׳ינג-אן (Jing׳an)', 'Found 158'],
    hebrewInsiderTipHe: 'אזור Found 158 והרובע הצרפתי מלאים בברים בינלאומיים ובקבוצות ישראלים ואקספטים. שווה לשלב שקיעה על הבונד ואז לעבור ל-Jing׳an.',
    signatureDrinkHe: 'קוקטייל יוזו וג׳ינג׳ר / ג׳ין תה יסמין',
    accentFrom: '#7c2d12',
    accentTo: '#1e1b4b',
    venues: [
      {
        id: 'sha-flair',
        nameHe: 'Flair Rooftop · קומה 58',
        typeHe: 'רופטופ נוף פנורמי',
        districtHe: 'פודונג · מול הבונד',
        vibeHe: 'יוקרתי, נוף משוגע למגדל הפנינה וקוקטיילים',
        peakHoursHe: '20:30–01:00',
        tipHe: 'שווה להגיע לפני 21:30 כדי להספיק לראות את כל אורות הבונד דולקים.',
        baseCheckIns: 41,
      },
      {
        id: 'sha-speaklow',
        nameHe: 'Speak Low · הרובע הצרפתי',
        typeHe: 'ספיקאיזי מפורסם ב-3 קומות',
        districtHe: 'Fuxing Middle Rd',
        vibeHe: 'מיקסולוגיה ברמה עולמית, אינטימי ומסקרן',
        peakHoursHe: '21:30–02:00',
        tipHe: 'הכניסה דרך דלת סודית בחנות ציוד ברים — כל קומה עם תפריט ואווירה אחרת.',
        baseCheckIns: 36,
      },
      {
        id: 'sha-found158',
        nameHe: 'מתחם Found 158',
        typeHe: 'כיכר ברים, טאפאס ורחבות ריקודים',
        districtHe: 'ג׳ולו רוד (Julu Rd)',
        vibeHe: 'בינלאומי, קל להכיר אנשים ופתוח עד מאוחר',
        peakHoursHe: '22:30–04:00',
        tipHe: 'המקום הכי נוח בשנגחאי לדילוג בין ברים ודאנסברים בלי נסיעות.',
        baseCheckIns: 49,
      },
    ],
  },
  {
    id: 'guide-beijing',
    cityHe: 'בייג׳ינג',
    countryHe: 'סין',
    countryCode: 'CN',
    regionGroup: 'asia',
    timeZone: 'Asia/Shanghai',
    headlineHe: 'ברי קוקטיילים נסתרים בחוטונגים העתיקים לצד מועדוני הענק של סאנליטון',
    districtsHe: ['סאנליטון (Sanlitun)', 'החוטונגים של גולואו (Gulou)', 'האו-האי (Houhai)', 'CBD'],
    hebrewInsiderTipHe: 'לערב איכותי ואותנטי לכו לברי הקראפט והספיקאיזי בחוטונגים של Gulou; למסיבות וקהל בינלאומי סאנליטון הוא הלב.',
    signatureDrinkHe: 'בירה בוטיק מקומית / קוקטייל אוסמנטוס',
    accentFrom: '#7f1d1d',
    accentTo: '#1f2937',
    venues: [
      {
        id: 'bj-sanlitun',
        nameHe: 'סאנליטון & מגדל הברים',
        typeHe: 'רופטופים, ברים ומועדונים',
        districtHe: 'צ׳אויאנג · סאנליטון',
        vibeHe: 'אנרגטי, בינלאומי ודינמי',
        peakHoursHe: '22:00–03:30',
        tipHe: 'מומלץ להתחיל ברופטופ או בר קוקטיילים ב-Taikoo Li ומשם להמשיך לרחבה.',
        baseCheckIns: 31,
      },
      {
        id: 'bj-gulou',
        nameHe: 'סמטאות החוטונג · גולואו',
        typeHe: 'ברי בירה בוטיק ומוזיקה חיה',
        districtHe: 'Gulou / Fangjia Hutong',
        vibeHe: 'אינטימי, מוזיקאים מקומיים ואווירה חמה',
        peakHoursHe: '20:30–01:30',
        tipHe: 'קל מאוד לפתוח שיחה על הבר — אזור אהוב על סטודנטים, יוצרים ומטיילים.',
        baseCheckIns: 24,
      },
    ],
  },
  {
    id: 'guide-hongkong',
    cityHe: 'הונג קונג',
    countryHe: 'הונג קונג',
    countryCode: 'HK',
    regionGroup: 'asia',
    timeZone: 'Asia/Hong_Kong',
    headlineHe: 'סוהו, לאן קוואי פונג וברי הקוקטיילים המדורגים בעולם מול המפרץ',
    districtsHe: ['סוהו (SoHo Central)', 'לאן קוואי פונג (LKF)', 'צים שא צוי (TST)', 'וואן צ׳אי'],
    hebrewInsiderTipHe: 'סוהו (Peel Street ו-Staunton) מציע את הברים הכי טובים לערב רגוע וחברתי, ו-LKF נמצא 5 דקות הליכה משם למסיבות.',
    signatureDrinkHe: 'קוקטייל ליצ׳י וג׳ין / נגרוני',
    accentFrom: '#1e3a8a',
    accentTo: '#4c1d95',
    venues: [
      {
        id: 'hk-peel',
        nameHe: 'Peel Street & סוהו',
        typeHe: 'ברי רחוב, קוקטיילים ויין',
        districtHe: 'Central · SoHo',
        vibeHe: 'בינלאומי, תוסס וקל להתערבב',
        peakHoursHe: '21:00–02:00',
        tipHe: 'אנשים עומדים עם כוסות ברחוב המשופע — אווירה פתוחה במיוחד.',
        baseCheckIns: 34,
      },
      {
        id: 'hk-ozone',
        nameHe: 'רופטופ המפרץ · TST',
        typeHe: 'סקיי-בר מול אורות הונג קונג',
        districtHe: 'Kowloon / TST',
        vibeHe: 'נוף עוצר נשימה, דיפ האוס וסטייל',
        peakHoursHe: '21:30–01:30',
        tipHe: 'שווה לתאם קוד לבוש סמארט-קז׳ואל מראש.',
        baseCheckIns: 28,
      },
    ],
  },
  {
    id: 'guide-bangkok',
    cityHe: 'בנגקוק',
    countryHe: 'תאילנד',
    countryCode: 'TH',
    regionGroup: 'asia',
    timeZone: 'Asia/Bangkok',
    headlineHe: 'רופטופים בשמי העיר, ברי ספיקאיזי בתונגלור ולילות שוק תוססים',
    districtsHe: ['תונגלור (Thonglor)', 'סוקומוויט 11', 'צ׳יינה-טאון (Soi Nana)', 'קאו סאן'],
    hebrewInsiderTipHe: 'תונגלור ו-Soi Nana בצ׳יינה-טאון הם האזורים הכי חמים לקוקטיילים ומוזיקה; הרבה ישראלים נפגשים גם סביב סוקומוויט.',
    signatureDrinkHe: 'מנגו ספייסי מרגריטה',
    accentFrom: '#854d0e',
    accentTo: '#14532d',
    venues: [
      {
        id: 'bkk-thonglor',
        nameHe: 'תונגלור · ברי הג׳אז והקוקטיילים',
        typeHe: 'ברים נסתרים ורופטופים',
        districtHe: 'Thonglor / Ekkamai',
        vibeHe: 'מוזיקה חיה, סטייל מקומי ובינלאומי',
        peakHoursHe: '21:30–02:30',
        tipHe: 'מושלם לקפיצה מבר לבר עם חבר׳ה.',
        baseCheckIns: 53,
      },
      {
        id: 'bkk-sky',
        nameHe: 'Tichuca & סקיי-ברים בסוקומוויט',
        typeHe: 'רופטופ ג׳ונגל ומסיבת ערב',
        districtHe: 'Sukhumvit',
        vibeHe: 'טרופי, צבעוני, האוס ושמח',
        peakHoursHe: '19:30–00:30',
        tipHe: 'שווה להגיע עם השקיעה לפני שהתור למעלית מתארך.',
        baseCheckIns: 47,
      },
    ],
  },
  {
    id: 'guide-tokyo',
    cityHe: 'טוקיו',
    countryHe: 'יפן',
    countryCode: 'JP',
    regionGroup: 'asia',
    timeZone: 'Asia/Tokyo',
    headlineHe: 'ברי ויניל בשיבויה, סמטאות גולדן גאי בשינג׳וקו וקלאבים באיכות סאונד נדירה',
    districtsHe: ['שיבויה', 'גולדן גאי שינג׳וקו', 'שימוקיטאזאווה', 'רופונגי'],
    hebrewInsiderTipHe: 'אל תפספסו בר ויניל (Listening Bar) בשיבויה או ערב בסמטאות גולדן גאי — כל בר מחזיק 8 מושבים וכולם מדברים עם כולם.',
    signatureDrinkHe: 'הייבול יפני / וויסקי על קרח מגולף',
    accentFrom: '#312e81',
    accentTo: '#831843',
    venues: [
      {
        id: 'tyo-goldengai',
        nameHe: 'סמטאות גולדן גאי',
        typeHe: 'מיני-ברים באווירה נוסטלגית',
        districtHe: 'שינג׳וקו',
        vibeHe: 'אינטימי, שיחות עם מקומיים ומטיילים',
        peakHoursHe: '21:00–03:00',
        tipHe: 'חפשו שלטים באנגלית בכניסה כדי לדעת איזה ברים מקבלים אורחים חדשים בשמחה.',
        baseCheckIns: 37,
      },
      {
        id: 'tyo-womb',
        nameHe: 'שיבויה · ברי ויניל ורחבות סאונד',
        typeHe: 'קלאב אלקטרוני וברים',
        districtHe: 'Shibuya Dogenzaka',
        vibeHe: 'טכנו, האוס וסאונד מושלם',
        peakHoursHe: '23:30–05:00',
        tipHe: 'קחו בחשבון שהרכבות חוזרות לפעול ב-05:00 בבוקר — לכן הלילה נמשך עד הזריחה.',
        baseCheckIns: 33,
      },
    ],
  },
  // ── EUROPE ──
  {
    id: 'guide-london',
    cityHe: 'לונדון',
    countryHe: 'בריטניה',
    countryCode: 'GB',
    regionGroup: 'europe',
    timeZone: 'Europe/London',
    headlineHe: 'פאבים היסטוריים, ברי קוקטיילים בסוהו ורחבות אלקטרוניקה בשורדיץ׳',
    districtsHe: ['סוהו', 'שורדיץ׳', 'דאלסטון', 'קמדן'],
    hebrewInsiderTipHe: 'הפאבים נסגרים מוקדם יחסית (23:00), אז ממשיכים לברים מאוחרים בסוהו או למתחמים של מזרח לונדון.',
    signatureDrinkHe: 'ג׳ין טוניק בוטני / אספרסו מרטיני',
    accentFrom: '#1e293b',
    accentTo: '#0f4c5c',
    venues: [
      {
        id: 'ldn-soho',
        nameHe: 'סוהו · Kingly Court ורחוב אולד קומפטון',
        typeHe: 'ברי קוקטיילים, ג׳אז ודיינינג',
        districtHe: 'Soho',
        vibeHe: 'שוקק, מגוון ומלא בישראלים ולונדונים',
        peakHoursHe: '20:00–01:30',
        tipHe: 'קח רכבת לילה (Night Tube) בסופ״ש — חוסך מוניות.',
        baseCheckIns: 48,
      },
      {
        id: 'ldn-shoreditch',
        nameHe: 'שורדיץ׳ · Redchurch & Brick Lane',
        typeHe: 'ברים אורבניים, רופטופים ומוזיקה אלקטרונית',
        districtHe: 'East London',
        vibeHe: 'יצירתי, האוס ואינדי',
        peakHoursHe: '21:30–03:30',
        tipHe: 'מושלם לקפיצה בין 3 ברים בערב אחד.',
        baseCheckIns: 42,
      },
    ],
  },
  {
    id: 'guide-berlin',
    cityHe: 'ברלין',
    countryHe: 'גרמניה',
    countryCode: 'DE',
    regionGroup: 'europe',
    timeZone: 'Europe/Berlin',
    headlineHe: 'בירת הטכנו העולמית, ברים חמימים בנויקלן ולילות שמתחילים בראשון בבוקר',
    districtsHe: ['קרויצברג', 'פרידריכסהיין', 'נויקלן', 'מיטה'],
    hebrewInsiderTipHe: 'בברלין קהילה ישראלית ענקית — תתחילו בבר בנויקלן (Weserstraße) ותצאו למועדונים מאוחר יותר, אחרי 01:00.',
    signatureDrinkHe: 'ברלינר קינדל / קלאב מאטה וודקה',
    accentFrom: '#18181b',
    accentTo: '#3f3f46',
    venues: [
      {
        id: 'ber-weser',
        nameHe: 'ציר Weserstraße · נויקלן',
        typeHe: 'ברים אינטימיים, נרות ויין',
        districtHe: 'Neukölln',
        vibeHe: 'נינוח, קהילה צעירה וחופשית',
        peakHoursHe: '21:30–02:30',
        tipHe: 'בלי קוד לבוש מיותר — פשוט לבוא בנוח.',
        baseCheckIns: 52,
      },
      {
        id: 'ber-spreeterrasse',
        nameHe: 'רחבות הטכנו על נהר השפרה',
        typeHe: 'קלאבים פתוחים ודיפ אלקטרוני',
        districtHe: 'Kreuzberg / Friedrichshain',
        vibeHe: 'מוזיקה נקייה, בלי צילום פלאש ורחבה עד הצהריים',
        peakHoursHe: '01:00–10:00',
        tipHe: 'מגיעים בזוגות או שלישיות קטנות ובאנרגיה רגועה בכניסה.',
        baseCheckIns: 61,
      },
    ],
  },
  {
    id: 'guide-barcelona',
    cityHe: 'ברצלונה',
    countryHe: 'ספרד',
    countryCode: 'ES',
    regionGroup: 'europe',
    timeZone: 'Europe/Madrid',
    headlineHe: 'טאפאס וורמוט באל בורן, קוקטיילים מובילים בעולם ומסיבות על החוף',
    districtsHe: ['אל בורן (El Born)', 'הרובע הגותי', 'אישמפלה', 'ברצלונטה'],
    hebrewInsiderTipHe: 'בברצלונה אוכלים מאוחר — ארוחה ויין ב-21:30, ברי קוקטיילים באל בורן ב-23:30 ומועדונים מ-01:30.',
    signatureDrinkHe: 'ורמוט מקומי / קאווה צוננת',
    accentFrom: '#9a3412',
    accentTo: '#1e3a8a',
    venues: [
      {
        id: 'bcn-born',
        nameHe: 'סמטאות אל בורן · קוקטיילים וטאפאס',
        typeHe: 'ספיקאיזי וברי יין',
        districtHe: 'El Born',
        vibeHe: 'חם, ים תיכוני וסטייל גבוה',
        peakHoursHe: '22:00–02:30',
        tipHe: 'קל לשלב 2 ברי קוקטיילים מפורסמים במרחק הליכה קצר.',
        baseCheckIns: 45,
      },
      {
        id: 'bcn-razz',
        nameHe: 'פובלנו · מתחמי ההופעות והרחבות',
        typeHe: 'מועדונים רב-חללים',
        districtHe: 'Poblenou',
        vibeHe: 'אינדי, אלקטרוני ופופ ספרדי',
        peakHoursHe: '01:00–05:30',
        tipHe: 'כדאי להזמין כרטיס דיגיטלי מוקדם בסופ״ש.',
        baseCheckIns: 39,
      },
    ],
  },
  // ── MIDDLE EAST ──
  {
    id: 'guide-dubai',
    cityHe: 'דובאי',
    countryHe: 'איחוד האמירויות',
    countryCode: 'AE',
    regionGroup: 'middle_east',
    timeZone: 'Asia/Dubai',
    headlineHe: 'ביץ׳ קלאבים בשקיעה, רופטופים ב-DIFC ומסיבות יוקרה מול הבורג׳',
    districtsHe: ['DIFC', 'פאלם ג׳ומיירה', 'דובאי מרינה', 'דאונטאון'],
    hebrewInsiderTipHe: 'הרבה ישראלים מבלים בשקיעה ב-West Beach בפאלם וממשיכים לברים והמסעדות התוססות ב-DIFC.',
    signatureDrinkHe: 'פאשן פרוט מרטיני',
    accentFrom: '#92400e',
    accentTo: '#1e293b',
    venues: [
      {
        id: 'dxb-westbeach',
        nameHe: 'Palm West Beach · ביץ׳ קלאבים',
        typeHe: 'בר חוף ומוזיקת שקיעה',
        districtHe: 'Palm Jumeirah',
        vibeHe: 'שקיעה מול המרינה, אפרו-האוס ונוף מרהיב',
        peakHoursHe: '17:30–00:30',
        tipHe: 'מומלץ להזמין מיטת חוף או שולחן לפני השקיעה.',
        baseCheckIns: 43,
      },
      {
        id: 'dxb-difc',
        nameHe: 'מתחם הלילה של DIFC',
        typeHe: 'דיינינג-קלאבים ולאונג׳ים',
        districtHe: 'DIFC',
        vibeHe: 'אלגנטי, קוקטיילים ומוזיקת האוס',
        peakHoursHe: '21:30–02:30',
        tipHe: 'קוד לבוש סמארט-אלגנט כמעט בכל המקומות.',
        baseCheckIns: 36,
      },
    ],
  },
  // ── AMERICAS ──
  {
    id: 'guide-nyc',
    cityHe: 'ניו יורק',
    countryHe: 'ארצות הברית',
    countryCode: 'US',
    regionGroup: 'americas',
    timeZone: 'America/New_York',
    headlineHe: 'רופטופים במנהטן, ברי ג׳אז בווסט וילג׳ ורחבות מחתרתיות בברוקלין',
    districtsHe: ['לואר איסט סייד', 'ווסט וילג׳', 'וויליאמסבורג ברוקלין', 'בושוויק'],
    hebrewInsiderTipHe: 'לערב אינטימי וקוקטיילים — ווסט וילג׳; לרופטופים ומסיבות אלקטרוניות שמרגישות כמו תל אביב על סטרואידים — וויליאמסבורג ובושוויק.',
    signatureDrinkHe: 'ספייסי מרגריטה / מנהטן קלאסי',
    accentFrom: '#1e3a8a',
    accentTo: '#0f172a',
    venues: [
      {
        id: 'nyc-les',
        nameHe: 'Lower East Side · ברי הקוקטיילים והמוזיקה',
        typeHe: 'ספיקאיזי, דאנסברים והופעות',
        districtHe: 'Manhattan · LES',
        vibeHe: 'קצב מהיר, היפ הופ, אינדי וקהל פתוח',
        peakHoursHe: '21:30–03:30',
        tipHe: 'אל תשכחו תעודה מזהה פיזית (דרכון או רישיון) — בודקים בכל כניסה.',
        baseCheckIns: 58,
      },
      {
        id: 'nyc-williamsburg',
        nameHe: 'וויליאמסבורג · רופטופים מול מנהטן',
        typeHe: 'רופטופים וברי יין',
        districtHe: 'Brooklyn',
        vibeHe: 'נוף לאיסט ריבר, דיפ האוס וקהילה יצירתית',
        peakHoursHe: '19:30–02:00',
        tipHe: 'כיף לשלב שקיעה על הגג עם המשך למועדון בבושוויק.',
        baseCheckIns: 49,
      },
    ],
  },
  {
    id: 'guide-miami',
    cityHe: 'מיאמי',
    countryHe: 'ארצות הברית',
    countryCode: 'US',
    regionGroup: 'americas',
    timeZone: 'America/New_York',
    headlineHe: 'אמנות רחוב וברים בווינווד, מסיבות בריכה בסאות׳ ביץ׳ וקהילה ישראלית חמה',
    districtsHe: ['ווינווד (Wynwood)', 'סאות׳ ביץ׳', 'בריקל (Brickell)'],
    hebrewInsiderTipHe: 'ווינווד מלא בגלריות פתוחות, ברים בחוץ ומוזיקה לטינית ואלקטרונית — קל מאוד להרגיש בבית.',
    signatureDrinkHe: 'מוחיטו ליים ומנטה טרייה',
    accentFrom: '#0e7490',
    accentTo: '#701a75',
    venues: [
      {
        id: 'mia-wynwood',
        nameHe: 'ווינווד · חצרות הברים והגרפיטי',
        typeHe: 'ברים פתוחים ודיג׳ייז',
        districtHe: 'Wynwood',
        vibeHe: 'צבעוני, חם, רגאטון והאוס',
        peakHoursHe: '21:30–03:00',
        tipHe: 'רוב המקומות פתוחים עם אוויר פתוח — מושלם לערבי חמישי ושישי.',
        baseCheckIns: 44,
      },
    ],
  },
  // ── OCEANIA ──
  {
    id: 'guide-sydney',
    cityHe: 'סידני',
    countryHe: 'אוסטרליה',
    countryCode: 'AU',
    regionGroup: 'oceania',
    timeZone: 'Australia/Sydney',
    headlineHe: 'שקיעות בבונדיי ביץ׳, ברי קוקטיילים בסורי הילס ומוזיקה מול הנמל',
    districtsHe: ['בונדיי ביץ׳', 'סורי הילס', 'ניוטאון', 'דרלינג הרבור'],
    hebrewInsiderTipHe: 'הערב בסידני מתחיל מוקדם — דרינק שקיעה בבונדיי ב-18:30 ואז מעבר לברים האיכותיים של סורי הילס.',
    signatureDrinkHe: 'אפרול שפריץ / סאוור פסיפלורה',
    accentFrom: '#0369a1',
    accentTo: '#0f766e',
    venues: [
      {
        id: 'syd-bondi',
        nameHe: 'ברי השקיעה של בונדיי ביץ׳',
        typeHe: 'בר חוף ומוזיקה קלה',
        districtHe: 'Bondi Beach',
        vibeHe: 'גולשים, מטיילים ישראלים ואווירה קלילה',
        peakHoursHe: '18:00–23:30',
        tipHe: 'מקום מעולה לפגוש ישראלים ומקומיים אחרי יום בים.',
        baseCheckIns: 32,
      },
    ],
  },
];

export const SEED_TONIGHT_PROFILES: readonly NightlifeProfileCardData[] = [
  {
    id: 'nl-prof-maya-tlv',
    uid: 'member-maya-tlv',
    displayName: 'מאיה רוזן',
    handle: 'maya_tlv',
    avatarUrl: GENERATED_ASSETS.avatarNoa,
    cityHe: 'תל אביב-יפו',
    countryHe: 'ישראל',
    isAbroad: false,
    moodId: 'heading-out',
    vibeTags: ['רופטופ ונוף', 'טכנו ודיפ האוס', 'קוקטיילים'],
    anthemTrackId: 'anthem-tlv-deep',
    voiceIntroText: 'היי כולם, יוצאת עוד שעה לכיוון רוטשילד ותדר. אם יש כאן חבר׳ה שאוהבים דיפ האוס ודרינק טוב — שלחו הודעה!',
    voiceDurationLabel: '0:06',
    checkedInVenue: 'תדר · בית רומנו',
    checkedInCity: 'תל אביב-יפו',
    cheersCount: 19,
    isOnlineNow: true,
  },
  {
    id: 'nl-prof-daniel-shanghai',
    uid: 'member-daniel-sha',
    displayName: 'דניאל כרמי',
    handle: 'daniel_sha',
    avatarUrl: GENERATED_ASSETS.avatarOmer,
    cityHe: 'שנגחאי',
    countryHe: 'סין',
    isAbroad: true,
    moodId: 'looking-crew',
    vibeTags: ['רופטופ ונוף', 'מטיילים וישראלים בחו״ל', 'קוקטיילים'],
    anthemTrackId: 'anthem-shanghai-lounge',
    voiceIntroText: 'שבוע ראשון שלי בשנגחאי! בערב הולך לדרינק מול הבונד ואז ל-Found 158. יש פה עוד דוברי עברית בסביבה?',
    voiceDurationLabel: '0:07',
    checkedInVenue: 'מתחם Found 158',
    checkedInCity: 'שנגחאי',
    cheersCount: 24,
    isOnlineNow: true,
  },
  {
    id: 'nl-prof-noam-jlm',
    uid: 'member-noam-jlm',
    displayName: 'נועם ביטון',
    handle: 'noam_jlm',
    avatarUrl: GENERATED_ASSETS.avatarShlishYonatan,
    cityHe: 'ירושלים',
    countryHe: 'ישראל',
    isAbroad: false,
    moodId: 'chill-cocktails',
    vibeTags: ['הופעה חיה', 'ג׳אז ויין', 'לייט נייט ואוכל'],
    anthemTrackId: 'anthem-med-party',
    voiceIntroText: 'חמישי במחנה יהודה מרגיש היום כמו פסטיבל. תופסים בירה קרה ושולחן קטן, מי שמגיע לאזור שיגיד שלום.',
    voiceDurationLabel: '0:05',
    checkedInVenue: 'קזינו דה פריז · מחנה יהודה',
    checkedInCity: 'ירושלים',
    cheersCount: 14,
    isOnlineNow: true,
  },
  {
    id: 'nl-prof-yael-berlin',
    uid: 'member-yael-ber',
    displayName: 'יעל שגב',
    handle: 'yael_ber',
    avatarUrl: GENERATED_ASSETS.avatarShlishYael,
    cityHe: 'ברלין',
    countryHe: 'גרמניה',
    isAbroad: true,
    moodId: 'on-dancefloor',
    vibeTags: ['טכנו ודיפ האוס', 'מטיילים וישראלים בחו״ל', 'לייט נייט ואוכל'],
    anthemTrackId: 'anthem-berlin-melodic',
    voiceIntroText: 'מתחילים בבר נרות בנויקלן ואחרי חצות עוברים לרחבה על השפרה. הליינאפ הערב מטורף!',
    voiceDurationLabel: '0:05',
    checkedInVenue: 'ציר Weserstraße · נויקלן',
    checkedInCity: 'ברלין',
    cheersCount: 31,
    isOnlineNow: true,
  },
  {
    id: 'nl-prof-ori-bkk',
    uid: 'member-ori-bkk',
    displayName: 'אורי גולן',
    handle: 'ori_asia',
    avatarUrl: GENERATED_ASSETS.avatarYuval,
    cityHe: 'בנגקוק',
    countryHe: 'תאילנד',
    isAbroad: true,
    moodId: 'open-tips',
    vibeTags: ['רופטופ ונוף', 'מיינסטרים והיפ הופ', 'מטיילים וישראלים בחו״ל'],
    anthemTrackId: 'anthem-1075-megamix',
    voiceIntroText: 'יוצאים חבורה קטנה לרופטופ בסוקומוויט ומשם לתונגלור. אם יש לכם המלצה חמה לבר ג׳אז או קוקטיילים תכתבו לי!',
    voiceDurationLabel: '0:06',
    checkedInVenue: 'Tichuca & סקיי-ברים בסוקומוויט',
    checkedInCity: 'בנגקוק',
    cheersCount: 22,
    isOnlineNow: true,
  },
  {
    id: 'nl-prof-shir-ldn',
    uid: 'member-shir-ldn',
    displayName: 'שיר אברהמי',
    handle: 'shir_ldn',
    avatarUrl: GENERATED_ASSETS.avatarMaya,
    cityHe: 'לונדון',
    countryHe: 'בריטניה',
    isAbroad: true,
    moodId: 'chill-cocktails',
    vibeTags: ['קוקטיילים', 'הופעה חיה', 'מטיילים וישראלים בחו״ל'],
    anthemTrackId: 'anthem-shanghai-lounge',
    voiceIntroText: 'בסוהו הערב לקוקטייל וג׳אז חי. תמיד כיף לפגוש עוד ישראלים שמסתובבים במרכז לונדון.',
    voiceDurationLabel: '0:04',
    checkedInVenue: 'סוהו · Kingly Court ורחוב אולד קומפטון',
    checkedInCity: 'לונדון',
    cheersCount: 17,
    isOnlineNow: true,
  },
  {
    id: 'nl-prof-tomer-nyc',
    uid: 'member-tomer-nyc',
    displayName: 'תומר לוין',
    handle: 'tomer_nyc',
    avatarUrl: GENERATED_ASSETS.avatarOmer,
    cityHe: 'ניו יורק',
    countryHe: 'ארצות הברית',
    isAbroad: true,
    moodId: 'looking-crew',
    vibeTags: ['רופטופ ונוף', 'מיינסטרים והיפ הופ', 'מטיילים וישראלים בחו״ל'],
    anthemTrackId: 'anthem-tlv-deep',
    voiceIntroText: 'שקיעה על גג בוויליאמסבורג ואחר כך לואר איסט סייד. מי שבניו יורק ובא לו להצטרף — דלת פתוחה!',
    voiceDurationLabel: '0:05',
    checkedInVenue: 'וויליאמסבורג · רופטופים מול מנהטן',
    checkedInCity: 'ניו יורק',
    cheersCount: 27,
    isOnlineNow: true,
  },
  {
    id: 'nl-prof-linoy-haifa',
    uid: 'member-linoy-hfa',
    displayName: 'לינוי חן',
    handle: 'linoy_hfa',
    avatarUrl: GENERATED_ASSETS.avatarNoa,
    cityHe: 'חיפה',
    countryHe: 'ישראל',
    isAbroad: false,
    moodId: 'heading-out',
    vibeTags: ['קריוקי וצחוקים', 'קוקטיילים', 'חוף ושקיעה'],
    anthemTrackId: 'anthem-1075-megamix',
    voiceIntroText: 'העיר התחתית בחיפה בוערת הערב! שמים מגה מיקס באוטו ויוצאים לרחוב הנמל.',
    voiceDurationLabel: '0:04',
    checkedInVenue: 'מתחם רחוב הנמל',
    checkedInCity: 'חיפה',
    cheersCount: 16,
    isOnlineNow: true,
  },
];

export function getCityLocalNightStatus(timeZone: string): {
  localTime: string;
  phaseHe: string;
} {
  try {
    const now = new Date();
    const localTime = new Intl.DateTimeFormat('he-IL', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone,
    }).format(now);
    const hourStr = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      hour12: false,
      timeZone,
    }).format(now);
    const hour = Number.parseInt(hourStr, 10) % 24;
    if (hour >= 22 || hour < 4) {
      return { localTime, phaseHe: 'שיא חיי הלילה עכשיו' };
    }
    if (hour >= 18 && hour < 22) {
      return { localTime, phaseHe: 'שעת דרינק ושקיעה' };
    }
    if (hour >= 4 && hour < 7) {
      return { localTime, phaseHe: 'אפטר וזריחה' };
    }
    return { localTime, phaseHe: 'מתכוננים לערב' };
  } catch {
    return { localTime: '--:--', phaseHe: 'פתוח הערב' };
  }
}

export function findCityGuideByName(cityName: string): GlobalNightlifeCityGuide | undefined {
  const q = (cityName || '').trim().toLowerCase();
  if (!q) return undefined;
  return GLOBAL_NIGHTLIFE_CITY_GUIDES.find(
    (g) =>
      g.cityHe.toLowerCase() === q ||
      q.includes(g.cityHe.split('-')[0].toLowerCase()) ||
      g.countryHe.toLowerCase() === q,
  );
}
