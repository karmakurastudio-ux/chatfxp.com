import {
  Feather,
  Flame,
  HelpCircle,
  Home,
  MessageCircle,
  MessageSquare,
  Music2,
  ShoppingBag,
  Terminal,
  type LucideIcon,
} from 'lucide-react';
import type { PostSubsiteId, PortalPost, SubsiteId } from '../types/portal';

export type UniversalSectionId =
  | 'home'
  | 'forum'
  | 'chat'
  | 'ask'
  | 'stage'
  | 'dating'
  | 'marketplace'
  | 'media'
  | 'retro';

export interface SectionComposerConfig {
  titlePlaceholderHe: string;
  bodyPlaceholderHe: string;
  categories: readonly string[];
  categoryLabelHe: string;
  showMediaUrlField: boolean;
  mediaPlaceholderHe: string;
  showPriceField?: boolean;
  showCityField?: boolean;
  supportsPersonaAlias?: boolean;
}

export interface UniversalSectionSpec {
  id: UniversalSectionId;
  labelHe: string;
  shortLabelHe: string;
  subdomain: string;
  descriptionHe: string;
  icon: LucideIcon;
  /** Primary Firestore subsite ID used when creating posts & scoping moderation */
  writeSubsite: PostSubsiteId;
  /** All legacy/Firestore subsites aggregated into this section's stream */
  matchedSubsites: readonly SubsiteId[];
  /** Default real-time chat room for this section */
  defaultRoomId: string;
  /** Enables discreet Persona Alias toggle (18+ Dating & Nightlife) */
  supportsPersonaAlias?: boolean;
  /** Uses clean typographic monospace styling for Retro 90s / DOS stream */
  isRetroDos?: boolean;
  /** Emphasizes literary typography in Full-Screen Reader View */
  isLiteraryStage?: boolean;
  composer: SectionComposerConfig;
}

export const UNIVERSAL_SECTIONS: readonly UniversalSectionSpec[] = [
  {
    id: 'home',
    labelHe: 'ראשי',
    shortLabelHe: 'ראשי',
    subdomain: 'chatfxp.com',
    descriptionHe: 'זרם מאוחד מכל קהילות הפורטל, היצירה והמדיה',
    icon: Home,
    writeSubsite: 'forum',
    matchedSubsites: [
      'forum',
      'stage',
      'ask',
      'marketplace',
      'nightlife',
      'sector51',
      'jobs',
      'partners',
      'tips',
      'meme',
      'schoolsux',
      'hevre',
      'mekusharim',
      'proud',
    ],
    defaultRoomId: 'topic-general',
    composer: {
      titlePlaceholderHe: 'כותרת קצרה וברורה...',
      bodyPlaceholderHe: 'כתוב או הכתב בקול את הפוסט שלך (קישורי Spotify ו-YouTube נטמעים אוטומטית)...',
      categories: ['דיון כללי', 'עדכון קהילה', 'המלצה', 'תרבות ומוזיקה'],
      categoryLabelHe: 'קטגוריה',
      showMediaUrlField: true,
      mediaPlaceholderHe: 'קישור Spotify או YouTube (אופציונלי)',
    },
  },
  {
    id: 'forum',
    labelHe: 'פורומים',
    shortLabelHe: 'פורומים',
    subdomain: 'forum.chatfxp.com',
    descriptionHe: 'דיונים חיים, טכנולוגיה, קריירה, לימודים וקהילות נושא',
    icon: MessageSquare,
    writeSubsite: 'forum',
    matchedSubsites: ['forum', 'jobs', 'partners', 'schoolsux', 'hevre', 'mekusharim', 'tips', 'meme', 'proud'],
    defaultRoomId: 'topic-general',
    composer: {
      titlePlaceholderHe: 'נושא הדיון...',
      bodyPlaceholderHe: 'שתף שאלה, דעה, או מדריך — אפשר גם להכתיב בקול...',
      categories: ['דיון כללי', 'טכנולוגיה ו-AI', 'עבודה וקריירה', 'טיולים', 'טיפים', 'הומור'],
      categoryLabelHe: 'פורום',
      showMediaUrlField: true,
      mediaPlaceholderHe: 'קישור YouTube או Spotify לדיון (אופציונלי)',
    },
  },
  {
    id: 'chat',
    labelHe: 'צ׳אט חי',
    shortLabelHe: 'צ׳אט',
    subdomain: 'chat.chatfxp.com',
    descriptionHe: 'חדרי שיחה בזמן אמת ודיונים מהירים',
    icon: MessageCircle,
    writeSubsite: 'forum',
    matchedSubsites: ['forum', 'nightlife', 'meme'],
    defaultRoomId: 'topic-general',
    composer: {
      titlePlaceholderHe: 'נושא לשיחה מהירה...',
      bodyPlaceholderHe: 'הודעה לקהילה או הזמנה לחדר צ׳אט...',
      categories: ['לובי כללי', 'שיחת לילה', 'מוזיקה חיה', 'היכרויות'],
      categoryLabelHe: 'חדר',
      showMediaUrlField: true,
      mediaPlaceholderHe: 'שיר או סרטון לשיתוף (אופציונלי)',
    },
  },
  {
    id: 'ask',
    labelHe: 'שאלות ותשובות',
    shortLabelHe: 'שאלות',
    subdomain: 'ask.chatfxp.com',
    descriptionHe: 'שאל את הקהילה וקבל תשובות מהירות ומעשיות',
    icon: HelpCircle,
    writeSubsite: 'ask',
    matchedSubsites: ['ask', 'tips', 'schoolsux'],
    defaultRoomId: 'topic-ask',
    composer: {
      titlePlaceholderHe: 'מה השאלה שלך?',
      bodyPlaceholderHe: 'פרט את ההקשר כדי לקבל תשובה מדויקת — אפשר להכתיב בקול...',
      categories: ['טכנולוגיה', 'חיים ויום-יום', 'לימודים', 'קריירה וכסף', 'רכב וצרכנות'],
      categoryLabelHe: 'תחום',
      showMediaUrlField: true,
      mediaPlaceholderHe: 'קישור וידאו או מקור רלוונטי (אופציונלי)',
    },
  },
  {
    id: 'stage',
    labelHe: 'במה וספרות',
    shortLabelHe: 'במה',
    subdomain: 'stage.chatfxp.com',
    descriptionHe: 'שירה, סיפורים קצרים, מילות שירים ופרקים בקריאה נקייה',
    icon: Feather,
    writeSubsite: 'stage',
    matchedSubsites: ['stage'],
    defaultRoomId: 'topic-stage',
    isLiteraryStage: true,
    composer: {
      titlePlaceholderHe: 'שם היצירה, השיר או הפרק...',
      bodyPlaceholderHe: 'כתוב בית, פרק או סיפור — או לחץ על המיקרופון להכתבה קולית חופשית...',
      categories: ['שירה ופואמה', 'סיפור קצר', 'מילות שיר', 'פרק בספר', 'טור אישי'],
      categoryLabelHe: 'ז׳אנר',
      showMediaUrlField: true,
      mediaPlaceholderHe: 'פסקול Spotify או קליפ YouTube ליצירה (אופציונלי)',
    },
  },
  {
    id: 'dating',
    labelHe: 'היכרויות ולילה 18+',
    shortLabelHe: 'לילה 18+',
    subdomain: 'dating.chatfxp.com',
    descriptionHe: 'היכרויות, בילויים ושיחות לילה עם אפשרות כינוי בדוי דיסקרטי',
    icon: Flame,
    writeSubsite: 'nightlife',
    matchedSubsites: ['nightlife', 'dating', 'proud'],
    defaultRoomId: 'topic-nightlife',
    supportsPersonaAlias: true,
    composer: {
      titlePlaceholderHe: 'כותרת קצרה להיכרות או לבילוי הלילה...',
      bodyPlaceholderHe: 'ספר/י על הווייב, המסיבה או מי תרצה להכיר (ניתן לפרסם תחת כינוי בדוי)...',
      categories: ['היכרות ושיחה', 'חיי לילה ומסיבות', 'דייט ספונטני', 'וידוי לילה'],
      categoryLabelHe: 'אווירה',
      showMediaUrlField: true,
      mediaPlaceholderHe: 'שיר או סט Spotify/YouTube שמתאים לווייב',
      showCityField: true,
      supportsPersonaAlias: true,
    },
  },
  {
    id: 'marketplace',
    labelHe: 'לוח ומרקט',
    shortLabelHe: 'לוח',
    subdomain: 'marketplace.chatfxp.com',
    descriptionHe: 'קנייה, מכירה, דילים והחלפות בין חברי הקהילה',
    icon: ShoppingBag,
    writeSubsite: 'marketplace',
    matchedSubsites: ['marketplace', 'jobs', 'mekusharim'],
    defaultRoomId: 'topic-marketplace',
    composer: {
      titlePlaceholderHe: 'מה למכירה או להחלפה?',
      bodyPlaceholderHe: 'מצב הפריט, מפרט, איסוף או משלוח...',
      categories: ['אלקטרוניקה וגיימינג', 'כלי נגינה ואודיו', 'יד שנייה', 'דירות ושותפים', 'שירותים'],
      categoryLabelHe: 'קטגוריה',
      showMediaUrlField: true,
      mediaPlaceholderHe: 'קישור וידאו הדגמה (אופציונלי)',
      showPriceField: true,
      showCityField: true,
    },
  },
  {
    id: 'media',
    labelHe: 'מוזיקה ווידאו',
    shortLabelHe: 'מדיה',
    subdomain: 'media.chatfxp.com',
    descriptionHe: 'פלייליסטים של Spotify, סרטוני YouTube, פודקאסטים ושידורים',
    icon: Music2,
    writeSubsite: 'forum',
    matchedSubsites: ['forum', 'stage', 'nightlife', 'meme'],
    defaultRoomId: 'topic-music',
    composer: {
      titlePlaceholderHe: 'שם השיר, הפלייליסט או הסרטון...',
      bodyPlaceholderHe: 'למה כדאי להאזין או לצפות? הדבק קישור Spotify או YouTube...',
      categories: ['פלייליסט Spotify', 'סרטון YouTube', 'פודקאסט', 'סט חי', 'המלצת קריאה'],
      categoryLabelHe: 'פורמט',
      showMediaUrlField: true,
      mediaPlaceholderHe: 'הדבק קישור Spotify או YouTube (נטמע אוטומטית)',
    },
  },
  {
    id: 'retro',
    labelHe: 'רטרו 90s / DOS',
    shortLabelHe: '90s DOS',
    subdomain: 'retro.chatfxp.com',
    descriptionHe: 'נוסטלגיה של BBS, IRC, חומרת 90s, משחקי DOS וטקסט נקי',
    icon: Terminal,
    writeSubsite: 'sector51',
    matchedSubsites: ['sector51'],
    defaultRoomId: 'topic-sector51',
    isRetroDos: true,
    composer: {
      titlePlaceholderHe: 'נושא רטרו / חומרה / BBS...',
      bodyPlaceholderHe: 'הודעת לוח בסגנון קלאסי — משחקי DOS, קוד, חומרה או סיפורי IRC...',
      categories: ['BBS ו-IRC', 'משחקי DOS', 'חומרה ורטרו', 'קוד ו-ANSI', 'ארכיון 90s'],
      categoryLabelHe: 'לוח',
      showMediaUrlField: true,
      mediaPlaceholderHe: 'קישור YouTube / Chiptune / Spotify (אופציונלי)',
    },
  },
] as const;

export function getSectionById(id: UniversalSectionId): UniversalSectionSpec {
  return UNIVERSAL_SECTIONS.find((s) => s.id === id) || UNIVERSAL_SECTIONS[0];
}

export function mapSubsiteToSectionId(subsite: SubsiteId): UniversalSectionId {
  switch (subsite) {
    case 'stage':
      return 'stage';
    case 'dating':
    case 'nightlife':
      return 'dating';
    case 'marketplace':
      return 'marketplace';
    case 'ask':
      return 'ask';
    case 'sector51':
      return 'retro';
    default:
      return 'forum';
  }
}

export function resolveInitialSectionFromUrl(): UniversalSectionId {
  if (typeof window === 'undefined') return 'home';
  const host = window.location.hostname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const secParam = (params.get('section') || '').toLowerCase() as UniversalSectionId;
  if (UNIVERSAL_SECTIONS.some((s) => s.id === secParam)) {
    return secParam;
  }
  const subParam = (params.get('subsite') || '').toLowerCase() as SubsiteId;
  if (subParam) {
    return mapSubsiteToSectionId(subParam);
  }
  if (host.startsWith('stage.')) return 'stage';
  if (host.startsWith('dating.') || host.startsWith('nightlife.')) return 'dating';
  if (host.startsWith('marketplace.')) return 'marketplace';
  if (host.startsWith('ask.')) return 'ask';
  if (host.startsWith('retro.') || host.startsWith('sector51.')) return 'retro';
  if (host.startsWith('media.')) return 'media';
  if (host.startsWith('forum.')) return 'forum';
  return 'home';
}

/** Curated seed posts for Media & Retro 90s/DOS so every section starts rich & playable */
export const EXTRA_SECTION_SEEDS: PortalPost[] = [
  {
    id: 'seed-media-lofi-tlv',
    subsite: 'forum',
    category: 'פלייליסט Spotify',
    title: 'פלייליסט לילה לקריאה, קוד וכתיבה שקטה',
    body: 'אוסף ביטים רגועים ואינסטרומנטליים שעובדים מעולה ברקע בזמן כתיבת שירים או גלישה בפורטל.\nhttps://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO',
    authorId: 'seed-editorial-media',
    authorName: 'מערכת המוזיקה',
    authorAvatar: 'https://api.dicebear.com/9.x/glass/svg?seed=sounddesk',
    city: 'תל אביב-יפו',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 42,
    commentsCount: 7,
    isPublic: true,
    isPinned: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
    isDemo: true,
  },
  {
    id: 'seed-media-yt-live',
    subsite: 'forum',
    category: 'סרטון YouTube',
    title: 'סט אמביינט ולו-פיי חי לשעות הקטנות',
    body: 'הפעל בנגן PiP קומפקטי והמשך לגלוש בין הקהילות והסיפורים בלי להפסיק את המוזיקה.\nhttps://www.youtube.com/watch?v=jfKfPfyJRdk',
    authorId: 'seed-editorial-media2',
    authorName: 'ערוץ הלילה',
    authorAvatar: 'https://api.dicebear.com/9.x/glass/svg?seed=nightstream',
    city: 'חיפה',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 31,
    commentsCount: 5,
    isPublic: true,
    isPinned: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
    isDemo: true,
  },
  {
    id: 'seed-retro-bbs-1996',
    subsite: 'sector51',
    category: 'BBS ו-IRC',
    title: 'מי זוכר התחברות ב-14.4K למודם אחרי 22:00 בערב?',
    body: 'שורה אחת של ATDT, צפצוף אנלוגי שמעיר את כל הבית, ומיד אחר כך כניסה לערוץ #israel ב-mIRC או ללוח הודעות מקומי עם תפריט ASCII נקי.\nמה היה המשחק DOS הראשון שהתקנתם מדיסקטים?',
    authorId: 'seed-retro-sysop',
    authorName: 'SysOp_96',
    authorAvatar: 'https://api.dicebear.com/9.x/identicon/svg?seed=sysop96',
    city: 'רמת גן',
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 64,
    commentsCount: 19,
    isPublic: true,
    isPinned: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    isDemo: true,
  },
];
