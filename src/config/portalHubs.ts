import {
  Baby,
  Briefcase,
  Cpu,
  Feather,
  Flame,
  GraduationCap,
  Heart,
  HelpCircle,
  LayoutGrid,
  Megaphone,
  MessageSquare,
  Moon,
  Newspaper,
  Plane,
  Rainbow,
  Shield,
  Smile,
  Sparkles,
  Store,
  Users,
  type LucideIcon,
} from 'lucide-react';
import {
  SUBSITES,
  SUBSITE_CHAT_ROOM_MAP,
  type PostSubsiteId,
  type SubsiteConfig,
  type SubsiteId,
} from '../types/portal';
import {
  ROOT_DOMAIN,
  getEffectiveDomain,
  resolveSubsiteFromHostname,
} from './domains';

export type HubGroupId = 'primary' | 'communities' | 'dating_life' | 'knowledge';

export type AdaptiveComposerMode =
  | 'discussion'
  | 'boards'
  | 'qa_poll'
  | 'nightlife_event'
  | 'poem_verse'
  | 'dating_profile'
  | 'job_listing'
  | 'travel_partner'
  | 'girls_private'
  | 'meme_viral'
  | 'study_summary'
  | 'hardware_deal';

export interface AdaptiveHubComposerConfig {
  mode: AdaptiveComposerMode;
  actionTitleHe: string;
  submitLabelHe: string;
  titlePlaceholderHe: string;
  bodyPlaceholderHe: string;
  categoryLabelHe: string;
  categories: string[];
  showCityField: boolean;
  showPriceField: boolean;
  priceLabelHe?: string;
  showVenueField?: boolean;
  venuePlaceholderHe?: string;
  showPollFields?: boolean;
  showMediaUrlField: boolean;
  mediaPlaceholderHe: string;
  showAnonymousToggle: boolean;
  supportsPersonaAlias: boolean;
  isVerseEditor?: boolean;
  writeSubsite: PostSubsiteId | 'girls' | 'dating_profile';
}

export interface PortalHubSpec {
  id: SubsiteId;
  subsiteConfig: SubsiteConfig;
  subdomain: string;
  labelHe: string;
  shortLabelHe: string;
  subtitleHe: string;
  icon: LucideIcon;
  group: HubGroupId;
  defaultRoomId: string;
  composer: AdaptiveHubComposerConfig;
}

const HUB_META_BY_ID: Record<
  SubsiteId,
  {
    icon: LucideIcon;
    group: HubGroupId;
    labelHe?: string;
    subtitleHe: string;
    composer: Omit<AdaptiveHubComposerConfig, 'categories'>;
  }
> = {
  forum: {
    icon: MessageSquare,
    group: 'primary',
    labelHe: 'פורומים',
    subtitleHe: 'דיונים וקהילות',
    composer: {
      mode: 'discussion',
      actionTitleHe: 'פתיחת דיון חדש בפורום',
      submitLabelHe: 'פרסם דיון',
      titlePlaceholderHe: 'כותרת הדיון או השאלה שלך...',
      bodyPlaceholderHe: 'שתף דעה, שאלה או דיון — קישורי Spotify ו-YouTube יוטמעו אוטומטית.',
      categoryLabelHe: 'פורום',
      showCityField: true,
      showPriceField: false,
      showPollFields: true,
      showMediaUrlField: true,
      mediaPlaceholderHe: 'קישור Spotify או YouTube (אופציונלי)',
      showAnonymousToggle: true,
      supportsPersonaAlias: false,
      writeSubsite: 'forum',
    },
  },
  marketplace: {
    icon: Store,
    group: 'primary',
    labelHe: 'לוחות ומכירות',
    subtitleHe: 'יד שנייה, דירות ודילים',
    composer: {
      mode: 'boards',
      actionTitleHe: 'פרסום מודעה חדשה בלוח',
      submitLabelHe: 'פרסם מודעה',
      titlePlaceholderHe: 'מה מוכרים או מחפשים? (דגם, מצב, גודל)...',
      bodyPlaceholderHe: 'פרטים מלאים, אזור איסוף, תנאים ודרך יצירת קשר...',
      categoryLabelHe: 'מדור בלוח',
      showCityField: true,
      showPriceField: true,
      priceLabelHe: 'מחיר (₪)',
      showMediaUrlField: true,
      mediaPlaceholderHe: 'קישור סרטון הדגמה ב-YouTube (אופציונלי)',
      showAnonymousToggle: false,
      supportsPersonaAlias: false,
      writeSubsite: 'marketplace',
    },
  },
  ask: {
    icon: HelpCircle,
    group: 'primary',
    labelHe: 'שאל / Q&A',
    subtitleHe: 'דילמות, שאלות וסקרים',
    composer: {
      mode: 'qa_poll',
      actionTitleHe: 'שאלה חדשה או סקר לקהילה',
      submitLabelHe: 'פרסם שאלה',
      titlePlaceholderHe: 'מה הדילמה או השאלה שתרצה לשאול?',
      bodyPlaceholderHe: 'תן רקע קצר כדי שתקבל תשובות מדויקות וענייניות מהקהילה...',
      categoryLabelHe: 'תחום השאלה',
      showCityField: false,
      showPriceField: false,
      showPollFields: true,
      showMediaUrlField: true,
      mediaPlaceholderHe: 'קישור Spotify או YouTube קשור (אופציונלי)',
      showAnonymousToggle: true,
      supportsPersonaAlias: false,
      writeSubsite: 'ask',
    },
  },
  dating: {
    icon: Heart,
    group: 'primary',
    labelHe: 'היכרויות',
    subtitleHe: 'התאמות, קרבה וצ׳אט',
    composer: {
      mode: 'dating_profile',
      actionTitleHe: 'עדכון כרטיס היכרויות / פתיח',
      submitLabelHe: 'שמור ועדכן כרטיס',
      titlePlaceholderHe: 'משפט פתיחה קצר שיגרום לאנשים לשלוח הודעה...',
      bodyPlaceholderHe: 'ספר/י בכמה מילים על עצמך, תחומי עניין ומה מחפשים...',
      categoryLabelHe: 'אזור',
      showCityField: true,
      showPriceField: false,
      showMediaUrlField: true,
      mediaPlaceholderHe: 'שיר פרופיל ב-Spotify או YouTube (אופציונלי)',
      showAnonymousToggle: false,
      supportsPersonaAlias: true,
      writeSubsite: 'dating_profile',
    },
  },
  stage: {
    icon: Feather,
    group: 'primary',
    labelHe: 'שירה ובמה',
    subtitleHe: 'שירים, סיפורים ויצירה',
    composer: {
      mode: 'poem_verse',
      actionTitleHe: 'פרסום יצירה חדשה בבמה',
      submitLabelHe: 'פרסם יצירה',
      titlePlaceholderHe: 'שם השיר, הפואמה או הסיפור...',
      bodyPlaceholderHe: 'כתוב כאן את הבתים, השורות או הפרק... (שבירות שורה נשמרות)',
      categoryLabelHe: 'ז׳אנר ספרותי',
      showCityField: false,
      showPriceField: false,
      showMediaUrlField: true,
      mediaPlaceholderHe: 'פסקול מלווה ליצירה (Spotify / YouTube)',
      showAnonymousToggle: true,
      supportsPersonaAlias: false,
      isVerseEditor: true,
      writeSubsite: 'stage',
    },
  },
  nightlife: {
    icon: Moon,
    group: 'primary',
    labelHe: 'חיי לילה',
    subtitleHe: 'מועדונים, מסיבות וגלריות',
    composer: {
      mode: 'nightlife_event',
      actionTitleHe: 'פרסום אירוע, ליין או גלריית לילה',
      submitLabelHe: 'פרסם לחיי הלילה',
      titlePlaceholderHe: 'שם המסיבה, הליין או הסט...',
      bodyPlaceholderHe: 'ליין-אפ, שעות פתיחה, אווירה, קישור לכרטיסים או סט מוזיקלי...',
      categoryLabelHe: 'אזור / סצנה',
      showCityField: true,
      showPriceField: true,
      priceLabelHe: 'כניסה / כרטיס (₪)',
      showVenueField: true,
      venuePlaceholderHe: 'שם המועדון / המקום (למשל: קולאבו, גגרין, האומן 17)',
      showMediaUrlField: true,
      mediaPlaceholderHe: 'סט DJ או פלייליסט מסיבה (Spotify / YouTube)',
      showAnonymousToggle: false,
      supportsPersonaAlias: true,
      writeSubsite: 'nightlife',
    },
  },
  tips: {
    icon: Sparkles,
    group: 'knowledge',
    labelHe: 'טיפים ופרחים',
    subtitleHe: 'עצות מהירות ודירוג תורמים',
    composer: {
      mode: 'qa_poll',
      actionTitleHe: 'שאלת טיפ או עצה קהילתית',
      submitLabelHe: 'פרסם טיפ',
      titlePlaceholderHe: 'במה צריך עזרה או איזה טיפ שווה לשתף?',
      bodyPlaceholderHe: 'כתוב עצה פרקטית או שאלה ממוקדת — תשובות טובות זוכות בפרחים.',
      categoryLabelHe: 'נושא',
      showCityField: false,
      showPriceField: false,
      showMediaUrlField: true,
      mediaPlaceholderHe: 'קישור מדריך YouTube (אופציונלי)',
      showAnonymousToggle: true,
      supportsPersonaAlias: false,
      writeSubsite: 'tips',
    },
  },
  news: {
    icon: Newspaper,
    group: 'knowledge',
    labelHe: 'חדשות ומדורים',
    subtitleHe: 'מבזקים, פרשה וסורק אבטחה',
    composer: {
      mode: 'discussion',
      actionTitleHe: 'שיתוף מבזק או דיון חדשותי',
      submitLabelHe: 'פרסם לדיון',
      titlePlaceholderHe: 'כותרת המבזק או הנושא החם...',
      bodyPlaceholderHe: 'סיכום קצר או דעה שלך על הידיעה...',
      categoryLabelHe: 'מדור',
      showCityField: false,
      showPriceField: false,
      showMediaUrlField: true,
      mediaPlaceholderHe: 'קישור כתבת וידאו ב-YouTube (אופציונלי)',
      showAnonymousToggle: false,
      supportsPersonaAlias: false,
      writeSubsite: 'forum',
    },
  },
  meme: {
    icon: Smile,
    group: 'communities',
    labelHe: 'מימים והומור',
    subtitleHe: 'צחוקים, סטנדאפ ויראלי',
    composer: {
      mode: 'meme_viral',
      actionTitleHe: 'העלאת מיים או קטע מצחיק',
      submitLabelHe: 'פרסם מיים',
      titlePlaceholderHe: 'הפאנץ׳ או הכותרת הכי מצחיקה...',
      bodyPlaceholderHe: 'בדיחה, סטטוס מצחיק או קישור לקטע סטנדאפ קצר...',
      categoryLabelHe: 'סגנון הומור',
      showCityField: false,
      showPriceField: false,
      showMediaUrlField: true,
      mediaPlaceholderHe: 'קישור YouTube Shorts / סטנדאפ / Spotify',
      showAnonymousToggle: false,
      supportsPersonaAlias: false,
      writeSubsite: 'meme',
    },
  },
  jobs: {
    icon: Briefcase,
    group: 'communities',
    labelHe: 'עבודה ודרושים',
    subtitleHe: 'משרות ו-Wanted',
    composer: {
      mode: 'job_listing',
      actionTitleHe: 'פרסום משרה או מודעת Wanted',
      submitLabelHe: 'פרסם מודעת עבודה',
      titlePlaceholderHe: 'תפקיד מבוקש / משרה פנויה...',
      bodyPlaceholderHe: 'היקף משרה, שכר שעתי/חודשי, דרישות ואופן פנייה...',
      categoryLabelHe: 'סוג מודעה',
      showCityField: true,
      showPriceField: true,
      priceLabelHe: 'שכר משוער (₪)',
      showMediaUrlField: false,
      mediaPlaceholderHe: '',
      showAnonymousToggle: false,
      supportsPersonaAlias: false,
      writeSubsite: 'jobs',
    },
  },
  partners: {
    icon: Plane,
    group: 'communities',
    labelHe: 'שותפים לטיול',
    subtitleHe: 'תאילנד, אירופה והארץ',
    composer: {
      mode: 'travel_partner',
      actionTitleHe: 'חיפוש שותפים לטיול',
      submitLabelHe: 'פרסם בקשת שותפות',
      titlePlaceholderHe: 'יעד ותאריכים משוערים (למשל: תאילנד נובמבר)...',
      bodyPlaceholderHe: 'סגנון הטיול, תקציב משוער, גילאים ומסלול מתוכנן...',
      categoryLabelHe: 'אזור יעד',
      showCityField: true,
      showPriceField: true,
      priceLabelHe: 'תקציב משוער (₪)',
      showMediaUrlField: true,
      mediaPlaceholderHe: 'פלייליסט דרך ב-Spotify / וולוג ב-YouTube',
      showAnonymousToggle: false,
      supportsPersonaAlias: false,
      writeSubsite: 'partners',
    },
  },
  proud: {
    icon: Rainbow,
    group: 'communities',
    labelHe: 'גאווה',
    subtitleHe: 'קהילת הלהט״ב ואירועים',
    composer: {
      mode: 'discussion',
      actionTitleHe: 'פוסט חדש בקהילת הגאווה',
      submitLabelHe: 'פרסם לקהילה',
      titlePlaceholderHe: 'כותרת הפוסט, האירוע או ההתייעצות...',
      bodyPlaceholderHe: 'מרחב פתוח, בטוח ומכבד לשיתוף, אירועים ותמיכה...',
      categoryLabelHe: 'קטגוריה',
      showCityField: true,
      showPriceField: false,
      showMediaUrlField: true,
      mediaPlaceholderHe: 'קישור Spotify / YouTube (אופציונלי)',
      showAnonymousToggle: true,
      supportsPersonaAlias: false,
      writeSubsite: 'proud',
    },
  },
  girls: {
    icon: Shield,
    group: 'communities',
    labelHe: 'בנות בלבד',
    subtitleHe: 'קהילה סגורה לנשים ונערות',
    composer: {
      mode: 'girls_private',
      actionTitleHe: 'פוסט חדש במתחם בנות בלבד',
      submitLabelHe: 'פרסם לבנות בלבד',
      titlePlaceholderHe: 'כותרת ההתייעצות או השיתוף...',
      bodyPlaceholderHe: 'שתפי בחופשיות — ניתן גם באנונימיות מלאה.',
      categoryLabelHe: 'נושא',
      showCityField: true,
      showPriceField: false,
      showMediaUrlField: true,
      mediaPlaceholderHe: 'קישור Spotify / YouTube (אופציונלי)',
      showAnonymousToggle: true,
      supportsPersonaAlias: false,
      writeSubsite: 'girls',
    },
  },
  shlish: {
    icon: Flame,
    group: 'dating_life',
    labelHe: 'שליש דתיים',
    subtitleHe: 'היכרויות למגזר הדתי',
    composer: {
      mode: 'dating_profile',
      actionTitleHe: 'עדכון כרטיס היכרויות — שליש',
      submitLabelHe: 'שמור כרטיס',
      titlePlaceholderHe: 'כמה מילים לפתיחה...',
      bodyPlaceholderHe: 'ספר/י על הערכים, האורח חיים ומה חשוב לך בקשר...',
      categoryLabelHe: 'מגזר',
      showCityField: true,
      showPriceField: false,
      showMediaUrlField: false,
      mediaPlaceholderHe: '',
      showAnonymousToggle: false,
      supportsPersonaAlias: false,
      writeSubsite: 'dating_profile',
    },
  },
  babylee: {
    icon: Baby,
    group: 'dating_life',
    labelHe: 'הורות משותפת',
    subtitleHe: 'בייבילי · שותפות למשפחה',
    composer: {
      mode: 'dating_profile',
      actionTitleHe: 'עדכון כרטיס הורות משותפת',
      submitLabelHe: 'שמור כרטיס',
      titlePlaceholderHe: 'החזון ההורי שלך במשפט...',
      bodyPlaceholderHe: 'אזור מגורים, מודל הורות מועדף וציפיות...',
      categoryLabelHe: 'מודל הורות',
      showCityField: true,
      showPriceField: false,
      showMediaUrlField: false,
      mediaPlaceholderHe: '',
      showAnonymousToggle: false,
      supportsPersonaAlias: false,
      writeSubsite: 'dating_profile',
    },
  },
  schoolsux: {
    icon: GraduationCap,
    group: 'knowledge',
    labelHe: 'סיכומים לבגרות',
    subtitleHe: 'יומני קריאה ועבודות',
    composer: {
      mode: 'study_summary',
      actionTitleHe: 'שיתוף סיכום או יומן קריאה',
      submitLabelHe: 'פרסם סיכום',
      titlePlaceholderHe: 'מקצוע ונושא הסיכום (למשל: היסטוריה ב׳ — מלחמת העולם)...',
      bodyPlaceholderHe: 'הדבק כאן סיכום מסודר, נקודות מפתח או שאלות חזרה...',
      categoryLabelHe: 'מקצוע',
      showCityField: false,
      showPriceField: false,
      showMediaUrlField: true,
      mediaPlaceholderHe: 'סרטון הסבר ב-YouTube (אופציונלי)',
      showAnonymousToggle: true,
      supportsPersonaAlias: false,
      writeSubsite: 'schoolsux',
    },
  },
  hevre: {
    icon: Users,
    group: 'communities',
    labelHe: 'חבר׳ה · מחזורים',
    subtitleHe: 'תיכון, אוניברסיטה וצבא',
    composer: {
      mode: 'discussion',
      actionTitleHe: 'פוסט חדש בלוח המחזורים — חבר׳ה',
      submitLabelHe: 'פרסם למחזור',
      titlePlaceholderHe: 'מחפש חברים ממחזור / מוסד / יחידה...',
      bodyPlaceholderHe: 'ציין שנת סיום, שם תיכון/אוניברסיטה או יחידה וזיכרון משותף...',
      categoryLabelHe: 'קטגוריה',
      showCityField: true,
      showPriceField: false,
      showMediaUrlField: true,
      mediaPlaceholderHe: 'שיר נוסטלגי מהתקופה (Spotify / YouTube)',
      showAnonymousToggle: false,
      supportsPersonaAlias: false,
      writeSubsite: 'hevre',
    },
  },
  mekusharim: {
    icon: Megaphone,
    group: 'communities',
    labelHe: 'מקושרים · דילים',
    subtitleHe: 'יח״צ, אוכל ומעריצים',
    composer: {
      mode: 'boards',
      actionTitleHe: 'פרסום דיל, קופון או עדכון מעריצים',
      submitLabelHe: 'פרסם דיל',
      titlePlaceholderHe: 'שם המבצע, המסעדה או האירוע...',
      bodyPlaceholderHe: 'פרטי ההטבה, קוד קופון, תוקף ומיקום...',
      categoryLabelHe: 'קטגוריית קידום',
      showCityField: true,
      showPriceField: true,
      priceLabelHe: 'מחיר מבצע (₪)',
      showMediaUrlField: true,
      mediaPlaceholderHe: 'סרטון / סטורי ב-YouTube (אופציונלי)',
      showAnonymousToggle: false,
      supportsPersonaAlias: false,
      writeSubsite: 'mekusharim',
    },
  },
  sector51: {
    icon: Cpu,
    group: 'primary',
    labelHe: 'רדאר, חלל, EV וגיימינג',
    subtitleHe: 'רדאר טיסות וספינות חי, שיגורי טילים, EV וגיימינג',
    composer: {
      mode: 'hardware_deal',
      actionTitleHe: 'שיתוף דיון גיקים, EV, חלל או חומרה',
      submitLabelHe: 'פרסם לזירת הגיקים',
      titlePlaceholderHe: 'טיסה, שיגור, דגם EV, סקוואד גיימינג או מפרט...',
      bodyPlaceholderHe: 'פרטים, קישור לרדאר או סרטון, טיפים לקהילה...',
      categoryLabelHe: 'תחום',
      showCityField: false,
      showPriceField: true,
      priceLabelHe: 'תקציב / מחיר (₪)',
      showMediaUrlField: true,
      mediaPlaceholderHe: 'סרטון YouTube (אופציונלי)',
      showAnonymousToggle: false,
      supportsPersonaAlias: false,
      writeSubsite: 'sector51',
    },
  },
};

const ORDERED_HUB_IDS: readonly SubsiteId[] = [
  // Primary featured Portal Hubs (top of Slide-Out Left Drawer)
  'sector51',
  'nightlife',
  'forum',
  'stage',
  'ask',
  'dating',
  'marketplace',
  // All remaining active hubs (zero clipping — 19/19 live!)
  'tips',
  'news',
  'meme',
  'jobs',
  'partners',
  'proud',
  'girls',
  'shlish',
  'babylee',
  'schoolsux',
  'hevre',
  'mekusharim',
];

export const PORTAL_HUBS: readonly PortalHubSpec[] = ORDERED_HUB_IDS.map((id) => {
  const sub = SUBSITES.find((s) => s.id === id) || SUBSITES[0];
  const meta = HUB_META_BY_ID[id];
  const categories = sub.categoriesHe.filter((c) => c !== 'הכל');
  return {
    id,
    subsiteConfig: sub,
    subdomain: sub.subdomain,
    labelHe: meta.labelHe || sub.shortLabelHe,
    shortLabelHe: sub.shortLabelHe,
    subtitleHe: meta.subtitleHe,
    icon: meta.icon,
    group: meta.group,
    defaultRoomId: SUBSITE_CHAT_ROOM_MAP[id] || 'topic-general',
    composer: {
      ...meta.composer,
      categories: categories.length > 0 ? categories : ['כללי'],
    },
  };
});

export const PRIMARY_PORTAL_HUBS: readonly PortalHubSpec[] = PORTAL_HUBS.filter(
  (h) => h.group === 'primary',
);

export const EXTENDED_PORTAL_HUBS: readonly PortalHubSpec[] = PORTAL_HUBS.filter(
  (h) => h.group !== 'primary',
);

export function getPortalHubById(id: SubsiteId): PortalHubSpec {
  return PORTAL_HUBS.find((h) => h.id === id) || PORTAL_HUBS[0];
}

export function isValidSubsiteId(raw: string | null | undefined): raw is SubsiteId {
  if (!raw) return false;
  return SUBSITES.some((s) => s.id === raw);
}

/**
 * Resolves the active subdomain from:
 * 1) Explicit query parameter (?subsite=ask or ?section=stage)
 * 2) Current hostname subdomain (e.g., ask.chatfxp.com, nightlife.chatfxp.com, dating.chatfxp.com)
 * 3) Default fallback ('forum')
 */
export function resolveInitialSubsiteFromUrl(
  customDomains?: Partial<Record<SubsiteId, string>>,
): SubsiteId {
  if (typeof window === 'undefined') return 'forum';
  try {
    const params = new URLSearchParams(window.location.search);
    const qSub = (params.get('subsite') || params.get('hub') || params.get('section') || '')
      .trim()
      .toLowerCase();

    if (isValidSubsiteId(qSub)) return qSub;
    // Legacy UniversalSectionId aliases
    if (qSub === 'forums' || qSub === 'home' || qSub === 'chat') return 'forum';
    if (qSub === 'qa') return 'ask';
    if (qSub === 'poems' || qSub === 'literature') return 'stage';
    if (qSub === 'boards') return 'marketplace';
    if (qSub === 'media') return 'meme';

    const byHost = resolveSubsiteFromHostname(window.location.hostname, customDomains);
    if (byHost) return byHost;
  } catch {
    // ignore URL parse error
  }
  return 'forum';
}

/**
 * Computes the canonical URL for a hub.
 * On real *.chatfxp.com production deployments, points to https://<subsite>.chatfxp.com
 * (keeping Cross-Subdomain SSO via .chatfxp.com).
 * On preview / localhost origins, uses /?subsite=<id> so navigation stays instant inside the shell.
 */
export function buildHubUrl(
  subsiteId: SubsiteId,
  customDomains?: Partial<Record<SubsiteId, string>>,
): string {
  const effectiveDomain = getEffectiveDomain(subsiteId, customDomains);
  if (typeof window === 'undefined') {
    return `https://${effectiveDomain}/`;
  }
  const host = window.location.hostname.toLowerCase();
  const isLiveRootFamily = host === ROOT_DOMAIN || host.endsWith(`.${ROOT_DOMAIN}`);
  if (isLiveRootFamily) {
    return `${window.location.protocol}//${effectiveDomain}/`;
  }
  return `/?subsite=${encodeURIComponent(subsiteId)}`;
}

/**
 * Updates browser address bar smoothly when switching hubs without tearing down the mobile shell.
 * If hosted on a live multi-subdomain deployment (*.chatfxp.com) and the target subdomain differs
 * from the current hostname, performs real cross-subdomain routing unless `stayInSpa` is requested.
 */
export function syncBrowserUrlForHub(
  subsiteId: SubsiteId,
  customDomains?: Partial<Record<SubsiteId, string>>,
  options?: { allowRealSubdomainRedirect?: boolean },
): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  const isLiveRootFamily = host === ROOT_DOMAIN || host.endsWith(`.${ROOT_DOMAIN}`);
  const targetDomain = getEffectiveDomain(subsiteId, customDomains);

  if (options?.allowRealSubdomainRedirect && isLiveRootFamily && host !== targetDomain) {
    window.location.assign(`${window.location.protocol}//${targetDomain}/`);
    return true;
  }

  try {
    const url = new URL(window.location.href);
    url.searchParams.set('subsite', subsiteId);
    url.searchParams.delete('section');
    url.searchParams.delete('hub');
    window.history.pushState({ subsite: subsiteId }, '', url.toString());
  } catch {
    // ignore pushState errors in sandboxed iframes
  }
  return false;
}

export const HUB_GROUP_LABELS_HE: Record<HubGroupId, string> = {
  primary: 'מתחמי הפורטל',
  communities: 'קהילות ולוחות',
  dating_life: 'היכרויות ומשפחה',
  knowledge: 'חדשות, חומרה ולימודים',
};

export const PORTAL_HUB_OVERVIEW_ICON = LayoutGrid;
