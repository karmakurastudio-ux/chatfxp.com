import type { SubsiteId } from '../types/portal';

export type ContextualMediaEngine = 'spotify' | 'youtube-mix' | 'rss-podcast';
export type ContextualMediaKind = 'show' | 'episode' | 'playlist' | 'track' | 'album' | 'artist';

export interface SubsiteTrendingMediaItem {
  id: string;
  engine: ContextualMediaEngine;
  kind: ContextualMediaKind;
  spotifyId: string;
  youtubeId?: string;
  youtubeChannelKey?: string;
  rssShowKey?: string;
  title: string;
  subtitle: string;
  tagHe: string;
  isLive?: boolean;
  /** Base popularity weight (0-100) used to float the hottest trending pick */
  hotWeight: number;
  /** Audience targeting for age-smart algorithm */
  audience?: 'all' | 'teen' | 'adult';
  /** Optional hobby IDs for boosted relevance */
  hobbyMatch?: readonly string[];
  /** Optional lead-generation CTA button to guide user to relevant community/deals */
  leadCtaHe?: string;
  leadSubsite?: SubsiteId;
}

export interface ContextualMediaOptions {
  gender?: 'unspecified' | 'female' | 'male' | 'other';
  city?: string;
  isIsrael?: boolean;
  hobbies?: readonly string[];
  pets?: readonly string[];
  unhealthyIds?: ReadonlySet<string>;
}

export interface SubsiteMediaBundle {
  headlineHe: string;
  badgeHe: string;
  items: readonly SubsiteTrendingMediaItem[];
}

export const SUBSITE_TRENDING_MEDIA: Record<SubsiteId, SubsiteMediaBundle> = {
  proud: {
    headlineHe: 'פלייליסט גאווה, דיוות ו-NY House',
    badgeHe: 'גאווה · חם עכשיו',
    items: [
      {
        id: 'ctx-proud-offer',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'q8sk7L5idfo',
        youtubeChannelKey: 'offer-nissim',
        title: 'Offer Nissim · עופר ניסים (ערוץ רשמי חי)',
        subtitle: 'סטים ורמיקסים רשמיים מתעדכנים · אייקון חיי הלילה והגאווה',
        tagHe: 'Offer Nissim',
        hotWeight: 98,
      },
      {
        id: 'ctx-proud-gaga',
        engine: 'spotify',
        kind: 'artist',
        spotifyId: '1HY2Jd0NmPuamShAr6KMms',
        title: 'Lady Gaga · ליידי גאגא',
        subtitle: 'Born This Way, Chromatica וכל להיטי הדיווה ב-Spotify',
        tagHe: 'Lady Gaga',
        hotWeight: 96,
      },
      {
        id: 'ctx-proud-madonna',
        engine: 'spotify',
        kind: 'artist',
        spotifyId: '6tbjWDEIzxoDsBA1FuhfPW',
        title: 'Madonna · מדונה',
        subtitle: 'Vogue, Hung Up וקלאסיקות המועדונים של מלכת הפופ',
        tagHe: 'Madonna',
        hotWeight: 94,
      },
      {
        id: 'ctx-proud-pride-playlist',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DX59HcpGmPXYR',
        title: 'Spotify · Pride Party & Club Anthems',
        subtitle: 'פלייליסט מסיבת גאווה מתעדכן · פופ, דיוות והאוס',
        tagHe: 'Pride Mix',
        hotWeight: 95,
      },
      {
        id: 'ctx-proud-dance',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DXaXB8fQg7xif',
        title: 'Dance Party · NY House & Circuit',
        subtitle: 'האוס, דאנס ורמיקסים מקפיצים לרחבה ב-Spotify',
        tagHe: 'NY House',
        hotWeight: 92,
      },
    ],
  },

  shlish: {
    headlineHe: 'הרצאות רבנים טרנדיות בעברית · זוגיות ואמונה',
    badgeHe: 'שיעורים · חם עכשיו',
    items: [
      {
        id: 'ctx-shlish-zamir',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'QlPLIvcsxAQ',
        youtubeChannelKey: 'rav-zamir',
        title: 'הרב זמיר כהן · זוגיות, אמונה ושלום בית (חי)',
        subtitle: 'הערוץ הרשמי של הרב זמיר כהן · מתעדכן אוטומטית',
        tagHe: 'הרב זמיר כהן',
        hotWeight: 98,
      },
      {
        id: 'ctx-shlish-ullman',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'rmG6oB5qJaI',
        youtubeChannelKey: 'alon-ulman',
        title: 'אלון אולמן · חוסן, זוגיות וביטחון עצמי',
        subtitle: 'הרצאות השראה והעצמה בעברית לפני פגישות ודייטים',
        tagHe: 'השראה וזוגיות',
        hotWeight: 94,
      },
      {
        id: 'ctx-shlish-music',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DX4sWSpwq3LiO',
        title: 'Peaceful Piano · נעימות רגועות לשבת וערב',
        subtitle: 'פסקול רגוע ונעים לקריאת פרופילים והודעות',
        tagHe: 'רגוע',
        hotWeight: 90,
      },
    ],
  },

  news: {
    headlineHe: 'שידורי חדשות חיים ופודקאסטים אקטואליים',
    badgeHe: 'שידור חי · חדשות',
    items: [
      {
        id: 'ctx-news-kan11',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'V93Cl1aX0eU',
        youtubeChannelKey: 'kan11-live',
        title: 'כאן חדשות · אולפן ומשדרים חיים',
        subtitle: 'עדכונים שוטפים, מבזקים ומהדורות תאגיד השידור הישראלי',
        tagHe: 'כאן 11 LIVE',
        isLive: true,
        hotWeight: 99,
      },
      {
        id: 'ctx-news-n12',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'V93Cl1aX0eU',
        youtubeChannelKey: 'n12-news',
        title: 'החדשות N12 · המהדורה והכתבות החמות',
        subtitle: 'כתבות אקטואליה ומבזקים מעודכנים מ-N12',
        tagHe: 'חדשות 12',
        isLive: true,
        hotWeight: 97,
      },
      {
        id: 'ctx-news-dov',
        engine: 'rss-podcast',
        kind: 'show',
        spotifyId: '6bcWODxao3AI48YzWpF6g5',
        rssShowKey: 'dov',
        title: 'לשחרר את הדב · סיכום השבוע בהומור',
        subtitle: 'פודקאסט אקטואליה והומור ישראלי מלא (מתעדכן אוטומטית)',
        tagHe: 'פודקאסט עברית',
        hotWeight: 92,
      },
    ],
  },

  tips: {
    headlineHe: 'קואוצ׳רים, מנטורים ופודקאסטים להתפתחות אישית',
    badgeHe: 'קואוצ׳ינג · חם',
    items: [
      {
        id: 'ctx-tips-ullman',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'rmG6oB5qJaI',
        youtubeChannelKey: 'alon-ulman',
        title: 'אלון אולמן · קוד המנצח ופריצת תקרות (חי)',
        subtitle: 'אימון מנטלי בעברית · הצבת מטרות והרגלי הצלחה',
        tagHe: 'קואוצ׳ינג עברית',
        hotWeight: 98,
      },
      {
        id: 'ctx-tips-huberman',
        engine: 'spotify',
        kind: 'show',
        spotifyId: '79CkJF3UJTHFV8Dse3Oy0P',
        title: 'Huberman Lab · מדע הפוקוס, הרגלים ושינה',
        subtitle: 'פרוטוקולים מעשיים ומבוססי מדע לשדרוג היומיום',
        tagHe: 'מדע וביצועים',
        hotWeight: 96,
      },
      {
        id: 'ctx-tips-lofi',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DWWQRwui0ExPn',
        title: 'Deep Focus & Flow · lofi beats',
        subtitle: 'פסקול למיקוד עמוק ותכנון שבועי',
        tagHe: 'פוקוס',
        hotWeight: 90,
      },
    ],
  },

  jobs: {
    headlineHe: 'טיפי גיוס, הכנה לראיונות וקואוצ׳ינג קריירה',
    badgeHe: 'קריירה וגיוס · חם',
    items: [
      {
        id: 'ctx-jobs-interview-he',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'HG68Ymazo18',
        title: 'איך לעבור ראיון עבודה ולנצח במו״מ על שכר',
        subtitle: 'טיפים ממגייסות ומנהלי פיתוח · תשובות לשאלות קשות',
        tagHe: 'ראיון עבודה',
        hotWeight: 98,
      },
      {
        id: 'ctx-jobs-cv-tips',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'Tt08KmFfIYQ',
        title: 'כתיבת קורות חיים שעוברים סינון ATS ומגייסים',
        subtitle: 'טעויות נפוצות ודוגמאות חיות לשדרוג מיידי של ה-CV',
        tagHe: 'טיפים ל-CV',
        hotWeight: 95,
      },
      {
        id: 'ctx-jobs-lex-tech',
        engine: 'spotify',
        kind: 'show',
        spotifyId: '2MAi0BvDc6GTFvKFPXnkCL',
        title: 'Lex Fridman · AI, הנדסה וקריירת הייטק',
        subtitle: 'שיחות עומק עם מייסדי טכנולוגיה ומהנדסים מובילים',
        tagHe: 'הייטק ו-AI',
        hotWeight: 93,
      },
      {
        id: 'ctx-jobs-focus',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DWWQRwui0ExPn',
        title: 'מוזיקת ריכוז לכתיבת קו״ח ותרגול קוד',
        subtitle: 'lofi beats · מושלם לסשן הגשת מועמדויות',
        tagHe: 'לעבודה',
        hotWeight: 88,
      },
    ],
  },

  nightlife: {
    headlineHe: 'DJ Mega Mixes, האוס ומסיבות לילה חמות',
    badgeHe: 'חיי לילה · DJ Mix',
    items: [
      {
        id: 'ctx-night-maxim',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'UbLIF8xuR1s',
        title: 'מקסים · מזרחית והאוס מגה מיקס (DJ Mix)',
        subtitle: 'מיקס מסיבות, דאנס והאוס ישראלי ברצף',
        tagHe: 'DJ מקסים',
        hotWeight: 98,
      },
      {
        id: 'ctx-night-offer',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'q8sk7L5idfo',
        youtubeChannelKey: 'offer-nissim',
        title: 'Offer Nissim · סטים למועדונים (חי)',
        subtitle: 'האוס תל אביבי ואנרגיית שישי בלילה',
        tagHe: 'Offer Nissim',
        hotWeight: 96,
      },
      {
        id: 'ctx-night-sairex',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'yj-9VFpM2DQ',
        title: 'DJ SAIREX · אפרו האוס, טכנו ומזרחית לייב',
        subtitle: 'לייב סט מועדונים 2026',
        tagHe: 'Afro House',
        hotWeight: 95,
      },
      {
        id: 'ctx-night-mint',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DX4dyzvuaRJ0n',
        title: 'Spotify · mint (House & Electronic)',
        subtitle: 'האוס ואלקטרוני הכי חם בעולם עכשיו',
        tagHe: 'Club House',
        hotWeight: 92,
      },
    ],
  },

  sector51: {
    headlineHe: 'הייטק, AI מקומי, חומרה וביטים לקידוד',
    badgeHe: 'Sector51 · Tech',
    items: [
      {
        id: 'ctx-s51-lex',
        engine: 'spotify',
        kind: 'show',
        spotifyId: '2MAi0BvDc6GTFvKFPXnkCL',
        title: 'Lex Fridman · AI, GPUs וחדשנות',
        subtitle: 'השיחות החמות בעולם ה-AI, Open Source וחומרה',
        tagHe: 'AI & Tech',
        hotWeight: 97,
      },
      {
        id: 'ctx-s51-mimofr',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '6z69NxGmRyHCMFhOZ8H1Va',
        youtubeId: '9kmxVkPfgeQ',
        youtubeChannelKey: 'mimofr',
        title: 'mimofr · Synth & Ambient Coding Beats',
        subtitle: 'ביטים אלקטרוניים מעודכנים בזמן בניית מפרטים וקוד',
        tagHe: 'mimofr',
        hotWeight: 95,
      },
      {
        id: 'ctx-s51-lofi',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DWWQRwui0ExPn',
        title: 'Coding & Benchmark Flow · lofi',
        subtitle: 'מוזיקת רקע רגועה להשוואת מפרטים ב-KSP ו-Ivory',
        tagHe: 'Coding Flow',
        hotWeight: 90,
      },
    ],
  },

  hevre: {
    headlineHe: 'נוסטלגיה ישראלית, צחוקים ושירי חבר׳ה',
    badgeHe: 'חבר׳ה · נוסטלגיה',
    items: [
      {
        id: 'ctx-hevre-keves',
        engine: 'rss-podcast',
        kind: 'show',
        spotifyId: '',
        rssShowKey: 'keves',
        title: 'כבש הכבשים · צחוקים של חברים',
        subtitle: 'נועם סלע ודור יתח · בדיוק כמו שיחת חבר׳ה מהתיכון',
        tagHe: 'סטנדאפ',
        hotWeight: 96,
      },
      {
        id: 'ctx-hevre-shahar',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'CZZpzX1Cw6U',
        youtubeChannelKey: 'shahar-new',
        title: 'שחר חסון · חדש בלבד',
        subtitle: 'קטעים חדשים שכולם שולחים בקבוצת המחזור',
        tagHe: 'שחר חסון',
        hotWeight: 95,
      },
      {
        id: 'ctx-hevre-party',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DXaXB8fQg7xif',
        title: 'Dance Party · להיטי מסיבות מחזור',
        subtitle: 'פסקול קצבי למפגש חבר׳ה ונוסטלגיה',
        tagHe: 'פלייליסט',
        hotWeight: 90,
      },
    ],
  },

  mekusharim: {
    headlineHe: 'וייב תל אביבי, דילים ומוזיקת שופינג ומסיבות',
    badgeHe: 'מקושרים · טרנד',
    items: [
      {
        id: 'ctx-mek-dance',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DXaXB8fQg7xif',
        title: 'Spotify · Dance Party & Viral Hits',
        subtitle: 'הלהיטים הכי ויראליים של מקדמי הדילים והפופ-אפים',
        tagHe: 'Viral Hits',
        hotWeight: 96,
      },
      {
        id: 'ctx-mek-lidor',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'L1Z3Rc7_jDw',
        title: 'DJ Lidor · רמיקסים מזרחית ולועזית 2026',
        subtitle: 'וייב של ירידי אוכל, מותגים ומסיבות גג',
        tagHe: 'DJ Remix',
        hotWeight: 94,
      },
      {
        id: 'ctx-mek-comedy',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: '1eEQTw3f81U',
        youtubeChannelKey: 'comedy-bar',
        title: 'קומבי בר · קטעים חמים מהבמה',
        subtitle: 'צחוקים קצרים בין דיל לדיל',
        tagHe: 'קומדי בר',
        hotWeight: 91,
      },
    ],
  },

  stage: {
    headlineHe: 'פסקולים ליוצרים, כתיבה והופעות לייב',
    badgeHe: 'במה · יוצרים',
    items: [
      {
        id: 'ctx-stage-piano',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DX4sWSpwq3LiO',
        title: 'Peaceful Piano · השראה לכתיבה ויצירה',
        subtitle: 'פסקול מרגיע לקריאת סיפורים ושירים בבמה',
        tagHe: 'השראה',
        hotWeight: 96,
      },
      {
        id: 'ctx-stage-mimofr',
        engine: 'spotify',
        kind: 'artist',
        spotifyId: '6z69NxGmRyHCMFhOZ8H1Va',
        title: 'mimofr · Ambient & Indie Beats',
        subtitle: 'סאונד אווירתי ליוצרים, קולנוענים ומשוררים',
        tagHe: 'אווירה',
        hotWeight: 94,
      },
      {
        id: 'ctx-stage-keves-live',
        engine: 'rss-podcast',
        kind: 'show',
        spotifyId: '',
        rssShowKey: 'keves-live',
        title: 'כבש לייב · שיחות במה וסטנדאפ',
        subtitle: 'פרקים חיים מאחורי הקלעים של הבמה הישראלית',
        tagHe: 'לייב',
        hotWeight: 92,
      },
    ],
  },

  schoolsux: {
    headlineHe: 'מוזיקת ריכוז לסיכומים, בגרויות ועבודות',
    badgeHe: 'לימודים · פוקוס',
    items: [
      {
        id: 'ctx-school-lofi',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DWWQRwui0ExPn',
        title: 'lofi beats · פלייליסט הלמידה #1',
        subtitle: 'ריכוז נקי ליומן קריאה, סיכומים ובגרויות',
        tagHe: 'ריכוז #1',
        hotWeight: 99,
      },
      {
        id: 'ctx-school-piano',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DX4sWSpwq3LiO',
        title: 'Peaceful Piano · פסנתר לבחינות',
        subtitle: 'מוריד לחץ ועוזר לזכור חומר לפני מתכונת',
        tagHe: 'רוגע',
        hotWeight: 94,
      },
      {
        id: 'ctx-school-huberman',
        engine: 'spotify',
        kind: 'show',
        spotifyId: '79CkJF3UJTHFV8Dse3Oy0P',
        title: 'Huberman Lab · איך ללמוד מהר יותר מדעית',
        subtitle: 'טכניקות זיכרון ופוקוס מבוססות מחקר',
        tagHe: 'טיפי למידה',
        hotWeight: 92,
      },
    ],
  },

  forum: {
    headlineHe: 'סטנדאפ עברית חם וביטים לדיוני הקהילה',
    badgeHe: 'פורום · טרנדינג',
    items: [
      {
        id: 'ctx-forum-shahar',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'CZZpzX1Cw6U',
        youtubeChannelKey: 'shahar-new',
        title: 'שחר חסון · חדש בלבד',
        subtitle: 'קטעי הסטנדאפ הכי חמים ומדוברים השבוע',
        tagHe: 'חם בפורום',
        hotWeight: 98,
      },
      {
        id: 'ctx-forum-keves',
        engine: 'rss-podcast',
        kind: 'show',
        spotifyId: '',
        rssShowKey: 'keves',
        title: 'כבש הכבשים · פרקים מלאים',
        subtitle: 'נועם סלע ודור יתח · פודקאסט הסטנדאפ המוביל',
        tagHe: 'פודקאסט',
        hotWeight: 96,
      },
      {
        id: 'ctx-forum-dov',
        engine: 'rss-podcast',
        kind: 'show',
        spotifyId: '6bcWODxao3AI48YzWpF6g5',
        rssShowKey: 'dov',
        title: 'לשחרר את הדב',
        subtitle: 'דב נבון ונדב פרישמן · הומור ושיחות עומק',
        tagHe: 'מומלץ',
        hotWeight: 94,
      },
      {
        id: 'ctx-forum-mimofr',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '6z69NxGmRyHCMFhOZ8H1Va',
        youtubeId: '9kmxVkPfgeQ',
        youtubeChannelKey: 'mimofr',
        title: 'mimofr · ביטים ברקע',
        subtitle: 'ביטים ומיקסים חדשים בזמן גלישה בפורום',
        tagHe: 'Beats',
        hotWeight: 91,
      },
    ],
  },

  dating: {
    headlineHe: 'פסקול לדייטים, שיחות ערב ווייב רומנטי',
    badgeHe: 'היכרויות · וייב',
    items: [
      {
        id: 'ctx-dating-piano',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DX4sWSpwq3LiO',
        title: 'ערב רגוע ורומנטי · Piano & Chill',
        subtitle: 'פסקול נעים בזמן שמכירים ומדברים בצ׳אט',
        tagHe: 'Chill',
        hotWeight: 94,
      },
      {
        id: 'ctx-dating-yitzhaki',
        engine: 'rss-podcast',
        kind: 'show',
        spotifyId: '',
        rssShowKey: 'yitzhaki',
        title: 'בגג של יצחקי · שיחות לילה וזוגיות',
        subtitle: 'סטנדאפ וסיפורי דייטים מצחיקים',
        tagHe: 'דייטים',
        hotWeight: 95,
      },
      {
        id: 'ctx-dating-dance',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DXaXB8fQg7xif',
        title: 'Getting Ready · אנרגיה לפני יציאה לדייט',
        subtitle: 'להיטים מקפיצים לפני שיוצאים לבלות',
        tagHe: 'לפני דייט',
        hotWeight: 92,
      },
    ],
  },

  girls: {
    headlineHe: 'פופ, דיוות, פודקאסטים ולייף סטייל לבנות',
    badgeHe: 'בנות · פלייליסט',
    items: [
      {
        id: 'ctx-girls-gaga',
        engine: 'spotify',
        kind: 'artist',
        spotifyId: '1HY2Jd0NmPuamShAr6KMms',
        title: 'Lady Gaga · Pop Icons',
        subtitle: 'פופ, העצמה ואנרגיה גבוהה במתחם הבנות',
        tagHe: 'Pop Diva',
        hotWeight: 96,
      },
      {
        id: 'ctx-girls-madonna',
        engine: 'spotify',
        kind: 'artist',
        spotifyId: '6tbjWDEIzxoDsBA1FuhfPW',
        title: 'Madonna · להיטי נצח',
        subtitle: 'פסקול קלאסי ובועט לערב בנות',
        tagHe: 'Icon',
        hotWeight: 94,
      },
      {
        id: 'ctx-girls-dance',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DXaXB8fQg7xif',
        title: 'Girls Night & Feel Good Pop',
        subtitle: 'הפלייליסט הכי מרים בספוטיפיי',
        tagHe: 'Feel Good',
        hotWeight: 92,
      },
    ],
  },

  babylee: {
    headlineHe: 'מוזיקה רגועה להורים, שינה ושיחות משפחה',
    badgeHe: 'משפחה · רוגע',
    items: [
      {
        id: 'ctx-baby-piano',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DX4sWSpwq3LiO',
        title: 'Peaceful Piano · רוגע להורים וקטנטנים',
        subtitle: 'צלילים רכים ונעימים לשעות הערב',
        tagHe: 'רגוע',
        hotWeight: 97,
      },
      {
        id: 'ctx-baby-lofi',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DWWQRwui0ExPn',
        title: 'Gentle Chill & Lofi',
        subtitle: 'אווירה שלווה בזמן שמכירים שותפים להורות',
        tagHe: 'שלווה',
        hotWeight: 92,
      },
    ],
  },

  partners: {
    headlineHe: 'פלייליסט אימונים, טיולים ואנרגיה לשותפים',
    badgeHe: 'שותפים · אקשן',
    items: [
      {
        id: 'ctx-part-mint',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DX4dyzvuaRJ0n',
        title: 'Workout & Travel Energy · mint',
        subtitle: 'אלקטרוני והאוס קצבי לריצה, חדר כושר וטיולים',
        tagHe: 'אימון וטיול',
        hotWeight: 96,
      },
      {
        id: 'ctx-part-sairex',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'yj-9VFpM2DQ',
        title: 'סט נסיעות וטיולים · DJ SAIREX',
        subtitle: 'מיקס רציף לנסיעה משותפת לאילת או לצפון',
        tagHe: 'Road Trip',
        hotWeight: 94,
      },
    ],
  },

  marketplace: {
    headlineHe: 'צרכנות חכמה, כסף ומוזיקת גלישה',
    badgeHe: 'יד2 · כסף חכם',
    items: [
      {
        id: 'ctx-mkt-lofi',
        engine: 'spotify',
        kind: 'playlist',
        spotifyId: '37i9dQZF1DWWQRwui0ExPn',
        title: 'lofi beats · גלישה רגועה במודעות',
        subtitle: 'להשוות מחירים ולמצוא מציאות בלי לחץ',
        tagHe: 'Chill',
        hotWeight: 94,
      },
      {
        id: 'ctx-mkt-amiram',
        engine: 'rss-podcast',
        kind: 'show',
        spotifyId: '6FMwhXdlY3KTmKalpA0Oj5',
        rssShowKey: 'amiram',
        title: 'אמירם וחברים · צחוקים על החיים והמחירים',
        subtitle: 'פודקאסט הומור ישראלי מושלם ברקע',
        tagHe: 'הומור',
        hotWeight: 93,
      },
    ],
  },

  ask: {
    headlineHe: 'מדע, שאלות גדולות ושיחות עומק',
    badgeHe: 'שאל · השראה',
    items: [
      {
        id: 'ctx-ask-huberman',
        engine: 'spotify',
        kind: 'show',
        spotifyId: '79CkJF3UJTHFV8Dse3Oy0P',
        title: 'Huberman Lab · תשובות מדעיות לשאלות יומיומיות',
        subtitle: 'מוח, התנהגות, בריאות והחלטות נכונות',
        tagHe: 'מדע',
        hotWeight: 96,
      },
      {
        id: 'ctx-ask-lex',
        engine: 'spotify',
        kind: 'show',
        spotifyId: '2MAi0BvDc6GTFvKFPXnkCL',
        title: 'Lex Fridman · פילוסופיה, טכנולוגיה והיסטוריה',
        subtitle: 'שאלות עומק עם המוחות החדים בעולם',
        tagHe: 'שיחות עומק',
        hotWeight: 94,
      },
      {
        id: 'ctx-ask-tzach',
        engine: 'rss-podcast',
        kind: 'show',
        spotifyId: '',
        rssShowKey: 'tzach-noam',
        title: 'צח רוקח ונועם אונגר · נו מה עכשיו?',
        subtitle: 'תשובות מצחיקות לשאלות שכולם מתביישים לשאול',
        tagHe: 'קומי',
        hotWeight: 93,
      },
    ],
  },

  meme: {
    headlineHe: 'סטנדאפ אש וקטעי צחוק הכי חמים עכשיו',
    badgeHe: 'מימים · סטנדאפ',
    items: [
      {
        id: 'ctx-meme-factory',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'kW7hDkZoY70',
        youtubeChannelKey: 'standup-factory',
        title: 'סטנד אפ פקטורי · קטעים ויראליים',
        subtitle: 'הסטנדאפיסטים הכי מצחיקים מתעדכן חי',
        tagHe: 'Standup Factory',
        hotWeight: 98,
      },
      {
        id: 'ctx-meme-shahar',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: 'CZZpzX1Cw6U',
        youtubeChannelKey: 'shahar-new',
        title: 'שחר חסון · חדש בלבד',
        subtitle: 'הפאנצ׳ים הכי חדשים של שחר חסון',
        tagHe: 'שחר חסון',
        hotWeight: 97,
      },
      {
        id: 'ctx-meme-comedybar',
        engine: 'youtube-mix',
        kind: 'track',
        spotifyId: '',
        youtubeId: '1eEQTw3f81U',
        youtubeChannelKey: 'comedy-bar',
        title: 'קומבי בר · Comedy Bar T.V',
        subtitle: 'קטעי קהל ואלתורים מהקומדי בר',
        tagHe: 'קומדי בר',
        hotWeight: 95,
      },
      {
        id: 'ctx-meme-keves-live',
        engine: 'rss-podcast',
        kind: 'show',
        spotifyId: '',
        rssShowKey: 'keves-live',
        title: 'כבש לייב · Keves LIVE',
        subtitle: 'צחוקים בלי פילטר בשידור חי',
        tagHe: 'כבש לייב',
        hotWeight: 94,
      },
    ],
  },
};

function hashScore(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h % 1000) / 1000;
}

/**
 * Age-smart, fun Hebrew & Tech Unboxing enrichment pool injected dynamically
 * by the context-based lead-generating recommendation algorithm.
 */
const CONTEXTUAL_HEBREW_ENRICHMENT_POOL: readonly (SubsiteTrendingMediaItem & {
  subsites?: readonly SubsiteId[];
  genderBoost?: 'female' | 'male';
})[] = [
  {
    id: 'ctx-teen-noa-kirel',
    engine: 'youtube-mix',
    kind: 'track',
    spotifyId: '',
    youtubeId: 'qocdqF2-MhU',
    youtubeChannelKey: 'noa-kirel',
    title: 'נועה קירל · להיטים וקליפים חדשים בישראל',
    subtitle: 'פופ ישראלי טרנדי חי מהערוץ הרשמי',
    tagHe: 'מוזיקה בישראל',
    hotWeight: 96,
    audience: 'all',
    genderBoost: 'female',
    hobbyMatch: ['מוזיקה וסטנדאפ', 'music', 'fashion'],
    leadCtaHe: 'דיוני מוזיקה בפורום',
    leadSubsite: 'forum',
  },
  {
    id: 'ctx-teen-tuna-ravid',
    engine: 'youtube-mix',
    kind: 'track',
    spotifyId: '',
    youtubeId: 'ssCtbp9PPdM',
    youtubeChannelKey: 'tuna-official',
    title: 'טונה · היפ-הופ עברי חם (ערוץ רשמי חי)',
    subtitle: 'השירים הכי מושמעים בתיכון ובאוניברסיטה בישראל',
    tagHe: 'היפ-הופ עברי',
    hotWeight: 96,
    audience: 'all',
    hobbyMatch: ['מוזיקה וסטנדאפ', 'תיכון ואוניברסיטה', 'music'],
    leadCtaHe: 'חברים מהתיכון בחבר׳ה',
    leadSubsite: 'hevre',
  },
  {
    id: 'ctx-tech-unboxing-il',
    engine: 'youtube-mix',
    kind: 'track',
    spotifyId: '',
    youtubeId: 'hOI72vkUiYc',
    youtubeChannelKey: 'unbox-therapy',
    title: 'Unbox Therapy · אנבוקסינג גאדג׳טים וחומרה',
    subtitle: 'סמארטפונים, אוזניות גיימינג, מקלדות ומפרטי AI (מתעדכן חי)',
    tagHe: 'אנבוקסינג · טק',
    hotWeight: 99,
    audience: 'all',
    subsites: ['sector51', 'forum', 'marketplace', 'schoolsux'],
    hobbyMatch: ['טכנולוגיה ו-AI', 'gaming', 'tech'],
    leadCtaHe: 'השווה מחירים ב-Sector51',
    leadSubsite: 'sector51',
  },
  {
    id: 'ctx-tech-linus',
    engine: 'youtube-mix',
    kind: 'track',
    spotifyId: '',
    youtubeId: 'LE1G-j-CUIw',
    youtubeChannelKey: 'linus-tech',
    title: 'Linus Tech Tips · סקירות GPU, PC וחומרה',
    subtitle: 'השוואות כרטיסי מסך, מחשבי AI לוקאליים וגיימינג',
    tagHe: 'חומרה ו-GPU',
    hotWeight: 97,
    audience: 'all',
    subsites: ['sector51', 'jobs', 'forum'],
    hobbyMatch: ['טכנולוגיה ו-AI', 'gaming', 'tech'],
    leadCtaHe: 'מחירי KSP & Ivory',
    leadSubsite: 'sector51',
  },
  {
    id: 'ctx-teen-shahar-clean',
    engine: 'youtube-mix',
    kind: 'track',
    spotifyId: '',
    youtubeId: 'CZZpzX1Cw6U',
    youtubeChannelKey: 'shahar-new',
    title: 'שחר חסון · קטעי סטנדאפ ויראליים (YouTube חי)',
    subtitle: 'הפאנצ׳ים הכי מדוברים עכשיו ביוטיוב ישראל',
    tagHe: 'סטנדאפ · ויראלי',
    hotWeight: 97,
    audience: 'all',
    subsites: ['meme', 'forum', 'schoolsux', 'hevre'],
    hobbyMatch: ['מוזיקה וסטנדאפ', 'standup', 'gaming'],
    leadCtaHe: 'עוד צחוקים ב-9GAG מימים',
    leadSubsite: 'meme',
  },
  {
    id: 'ctx-hebrew-standup-spotify-alt',
    engine: 'spotify',
    kind: 'show',
    spotifyId: '6bcWODxao3AI48YzWpF6g5',
    rssShowKey: 'dov',
    title: 'לשחרר את הדב · סטנדאפ ישראלי ב-Spotify',
    subtitle: 'פודקאסט הסטנדאפ הישראלי המוביל (תחלופה אוטומטית חיה)',
    tagHe: 'סטנדאפ Spotify',
    hotWeight: 95,
    audience: 'all',
    subsites: ['meme', 'forum', 'hevre', 'ask'],
    hobbyMatch: ['מוזיקה וסטנדאפ', 'standup'],
    leadCtaHe: 'קפוץ ל-9GAG מימים',
    leadSubsite: 'meme',
  },
  {
    id: 'ctx-travel-partners-lead',
    engine: 'spotify',
    kind: 'playlist',
    spotifyId: '37i9dQZF1DX4WYpdgoIcn6',
    title: 'Chill Hits · פסקול נוודים וטיולים',
    subtitle: 'פסקול מושלם לטיול בחו״ל, עבודה אונליין ומציאת שותפים בעיר שלך',
    tagHe: 'טיול ועבודה מרחוק',
    hotWeight: 95,
    audience: 'adult',
    subsites: ['partners', 'marketplace', 'nightlife'],
    hobbyMatch: ['טיולים ונוודות', 'travel'],
    leadCtaHe: 'מצא שותפים בעיר שלך עכשיו',
    leadSubsite: 'partners',
  },
  {
    id: 'ctx-local-deals-lead',
    engine: 'youtube-mix',
    kind: 'track',
    spotifyId: '',
    youtubeId: '1eEQTw3f81U',
    youtubeChannelKey: 'comedy-bar',
    title: 'ערב סטנדאפ ודילים חמים בישראל · קומדי בר LIVE',
    subtitle: 'קטעים חמים מהבמה + כרטיסים ודילים לקהילה',
    tagHe: 'בילויים ודילים',
    hotWeight: 94,
    audience: 'adult',
    subsites: ['mekusharim', 'nightlife', 'dating', 'marketplace'],
    hobbyMatch: ['דילים ויד שנייה', 'מוזיקה וסטנדאפ', 'standup', 'food'],
    leadCtaHe: 'מבצעים וקופונים במקושרים',
    leadSubsite: 'mekusharim',
  },
];

/**
 * Verified self-healing backup pool (Hebrew comedians & Spotify playlists guaranteed live)
 * used automatically whenever any track/podcast/video fails so playback never stalls without admin presence.
 */
export const AUTO_HEAL_FALLBACK_POOL: readonly SubsiteTrendingMediaItem[] = [
  {
    id: 'heal-keves-rss',
    engine: 'rss-podcast',
    kind: 'show',
    spotifyId: '',
    rssShowKey: 'keves',
    title: 'כבש הכבשים · פודקאסט סטנדאפ חי',
    subtitle: 'נועם סלע ודור יתח · פרקים מלאים (מעבר אוטומטי חי)',
    tagHe: 'סטנדאפ חי',
    hotWeight: 96,
  },
  {
    id: 'heal-dov-spotify',
    engine: 'spotify',
    kind: 'show',
    spotifyId: '6bcWODxao3AI48YzWpF6g5',
    rssShowKey: 'dov',
    title: 'לשחרר את הדב · סטנדאפ עברית (Spotify)',
    subtitle: 'דב נבון ונדב פרישמן · חלופת סטנדאפ מאומתת ב-Spotify',
    tagHe: 'סטנדאפ Spotify',
    hotWeight: 95,
  },
  {
    id: 'heal-amiram-spotify',
    engine: 'spotify',
    kind: 'show',
    spotifyId: '6FMwhXdlY3KTmKalpA0Oj5',
    rssShowKey: 'amiram',
    title: 'אמירם וחברים טובים · הומור ישראלי (Spotify)',
    subtitle: 'סטנדאפ והומור ישראלי ישיר מ-Spotify',
    tagHe: 'סטנדאפ Spotify',
    hotWeight: 94,
  },
  {
    id: 'heal-comedybar-yt',
    engine: 'youtube-mix',
    kind: 'track',
    spotifyId: '',
    youtubeId: '1eEQTw3f81U',
    youtubeChannelKey: 'comedy-bar',
    title: 'קומבי בר · Comedy Bar T.V (YouTube חי)',
    subtitle: 'סטנדאפ ישראלי מתעדכן חי · שחר חסון, דניאל כהן ועוד',
    tagHe: 'קומדי בר',
    hotWeight: 95,
  },
  {
    id: 'heal-standup-factory-yt',
    engine: 'youtube-mix',
    kind: 'track',
    spotifyId: '',
    youtubeId: 'kW7hDkZoY70',
    youtubeChannelKey: 'standup-factory',
    title: 'סטנד אפ פקטורי · קטעים חמים (YouTube חי)',
    subtitle: 'הופעות סטנדאפ עדכניות בעברית',
    tagHe: 'Standup Factory',
    hotWeight: 94,
  },
  {
    id: 'heal-lofi-spotify',
    engine: 'spotify',
    kind: 'playlist',
    spotifyId: '37i9dQZF1DWWQRwui0ExPn',
    title: 'lofi beats · מוזיקת רקע מאומתת',
    subtitle: 'פלייליסט Spotify רשמי וזמין תמיד',
    tagHe: 'Spotify חי',
    hotWeight: 90,
  },
];

/**
 * Context-based lead-generating media algorithm:
 * Shuffles the subsite's contextual Spotify & YouTube items while floating the hottest
 * Hebrew/age-safe/gender/hobby/location-aware trending picks for the current 15-minute window,
 * automatically skipping any unhealthy items detected by the self-heal monitor.
 */
export function getShuffledTrendingForSubsite(
  subsite: SubsiteId,
  shuffleNonce = 0,
  options: ContextualMediaOptions = {},
): {
  headlineHe: string;
  badgeHe: string;
  contextReasonHe: string;
  items: SubsiteTrendingMediaItem[];
  topPick: SubsiteTrendingMediaItem;
} {
  const bundle = SUBSITE_TRENDING_MEDIA[subsite] || SUBSITE_TRENDING_MEDIA.forum;
  const hobbySet = new Set(options.hobbies || []);
  const unhealthy = options.unhealthyIds;
  const timeBucket = Math.floor(Date.now() / (15 * 60 * 1000));

  // Merge subsite-native items with matching enrichment picks
  const enrichmentMatches = CONTEXTUAL_HEBREW_ENRICHMENT_POOL.filter((item) => {
    if (unhealthy?.has(item.id)) return false;
    const subsiteHit = !item.subsites || item.subsites.includes(subsite);
    const hobbyHit = Boolean(item.hobbyMatch?.some((h) => hobbySet.has(h)));
    return subsiteHit || hobbyHit;
  });

  const combinedMap = new Map<string, SubsiteTrendingMediaItem & { genderBoost?: 'female' | 'male' }>();
  for (const item of bundle.items) {
    if (unhealthy?.has(item.id)) continue;
    combinedMap.set(item.id, item);
  }
  for (const item of enrichmentMatches) {
    if (!combinedMap.has(item.id)) {
      combinedMap.set(item.id, item);
    }
  }
  if (combinedMap.size === 0) {
    for (const heal of AUTO_HEAL_FALLBACK_POOL) {
      if (!unhealthy?.has(heal.id)) combinedMap.set(heal.id, heal);
    }
  }

  const scored = Array.from(combinedMap.values()).map((item) => {
    const jitter = hashScore(`${item.id}:${timeBucket}:${shuffleNonce}`) * 12;
    const liveBoost = item.isLive ? 4 : 0;
    const genderBoost =
      options.gender && item.genderBoost && options.gender === item.genderBoost ? 6 : 0;
    const hobbyBoost = item.hobbyMatch?.some((h) => hobbySet.has(h)) ? 6 : 0;
    const leadBoost = item.leadSubsite === subsite ? 5 : 0;
    return {
      item,
      score: item.hotWeight + liveBoost + genderBoost + hobbyBoost + leadBoost + jitter,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const items = scored.map((s) => s.item);

  const petsNote =
    options.pets && options.pets.length > 0 ? ` · 🐾 ${options.pets[0]}` : '';
  const contextReasonHe =
    options.isIsrael === false && options.city
      ? `חם בעברית + מותאם למטיילים (${options.city})${petsNote}`
      : `חם בישראל עכשיו · מותאם לפרופיל ולתחום שבו אתה גולש${petsNote}`;

  return {
    headlineHe: bundle.headlineHe,
    badgeHe: bundle.badgeHe,
    contextReasonHe,
    items,
    topPick: items[0] || AUTO_HEAL_FALLBACK_POOL[0],
  };
}

/**
 * Self-healing picker: when a specific item/stream fails (e.g. an artist has YouTube but not Spotify
 * or a video/feed becomes unavailable), automatically shuffles to the next verified live pick
 * matching the current subsite & vibe — zero dead player, zero admin needed.
 */
export function getAutoHealReplacement(
  failedId: string,
  subsite: SubsiteId,
  unhealthyIds: ReadonlySet<string>,
  options: ContextualMediaOptions = {},
  nonce = 0,
): SubsiteTrendingMediaItem {
  const nextUnhealthy = new Set(unhealthyIds);
  nextUnhealthy.add(failedId);
  const bundle = getShuffledTrendingForSubsite(subsite, nonce + 1, {
    ...options,
    unhealthyIds: nextUnhealthy,
  });
  const candidate = bundle.items.find((i) => !nextUnhealthy.has(i.id));
  if (candidate) return candidate;
  const backup = AUTO_HEAL_FALLBACK_POOL.find((i) => !nextUnhealthy.has(i.id));
  return backup || AUTO_HEAL_FALLBACK_POOL[0];
}

/**
 * Recommends a complementary or newly launched subsite to subtly pop/blink in the nav bar
 * when the user switches tabs, helping discover relevant spaces without clutter.
 */
export const CONTEXTUAL_TAB_HINTS: Partial<Record<SubsiteId, { target: SubsiteId; reasonHe: string }>> = {
  forum: { target: 'hevre', reasonHe: 'חדש · מצא חברים מהתיכון והאוניברסיטה בחבר׳ה' },
  hevre: { target: 'mekusharim', reasonHe: 'חדש · דילים ומועדוני מעריצים במקושרים' },
  marketplace: { target: 'mekusharim', reasonHe: 'מבצעים, קופונים ומקדמי מותגים במקושרים' },
  news: { target: 'sector51', reasonHe: 'Sector51 · השוואת KSP/Ivory ושוק כרטיסי המסך' },
  jobs: { target: 'sector51', reasonHe: 'מפרטי AI מקומי וחומרה להייטקיסטים ב-Sector51' },
  dating: { target: 'shlish', reasonHe: 'היכרויות שומרי מסורת ושיעורים בשליש' },
  nightlife: { target: 'proud', reasonHe: 'מסיבות גאווה, עופר ניסים ו-NY House' },
  schoolsux: { target: 'hevre', reasonHe: 'חפש את הכיתה והתיכון שלך ב-hevre.chatfxp.com' },
  tips: { target: 'jobs', reasonHe: 'טיפי גיוס, קו״ח וראיונות עבודה בדרושים' },
};
