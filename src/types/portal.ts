import type { Timestamp } from 'firebase/firestore';

export type SubsiteId =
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

export type PostSubsiteId = Exclude<SubsiteId, 'dating' | 'shlish' | 'babylee' | 'news' | 'girls'>;
export type MemberGender = 'unspecified' | 'female' | 'male' | 'other';
export type AgeGroup = '14-18' | '18-21' | '21-25' | '25+';

export type UserRoleTier = 'founder' | 'admin' | 'sub_admin' | 'system_user' | 'user';

export interface UserRoleAssignment {
  uid: string;
  role: UserRoleTier;
  assignedSubsites: string[];
  assignedBy: string;
  assignedByEmail: string;
  note?: string;
  updatedAt?: Timestamp | string;
}

export interface ModeratorApplication {
  id: string;
  applicantUid: string;
  applicantName: string;
  applicantHandle: string;
  applicantAvatar: string;
  subsite: SubsiteId;
  accountAgeDays: number;
  postsCount: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewNote?: string;
  createdAt?: Timestamp | string;
  createdAtMs?: number;
  updatedAt?: Timestamp | string;
}

export interface SystemPersona {
  id: string;
  displayName: string;
  handle: string;
  avatarUrl: string;
  badgeLabel: string;
  bio: string;
  isActive: boolean;
  createdBy: string;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: UserRoleTier;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt?: Timestamp | string;
  createdAtMs?: number;
}

export interface GlobalPortalConfig {
  monetizationEnabled: boolean;
  adsEnabled: boolean;
  affiliateCardsEnabled: boolean;
  slotForumFeedEnabled?: boolean;
  slotChatLobbyEnabled?: boolean;
  slotNewsEnabled?: boolean;
  slotMediaEnabled?: boolean;
  globalAnnouncementText: string;
  globalAnnouncementActive: boolean;
  updatedBy?: string;
  updatedAt?: Timestamp | string;
}

export type TriageItemKind =
  | 'error'
  | 'auth_failure'
  | 'broken_link'
  | 'media_failure'
  | 'flagged_post'
  | 'mod_application';

export type TriageKind = TriageItemKind;
export type TriageStatus = 'waiting' | 'in_progress' | 'resolved';

export interface TriageItem {
  id: string;
  kind: TriageItemKind;
  title: string;
  details: string;
  subsite: string;
  status: TriageStatus;
  taggedFounder: boolean;
  taggedByUid?: string;
  sourcePath: string;
  reporterUid: string;
  resolutionNote?: string;
  createdAt?: Timestamp | string;
  createdAtMs?: number;
  updatedAt?: Timestamp | string;
}

export interface AffiliateLink {
  slug: string;
  partnerName: string;
  destinationUrl: string;
  trackingId: string;
  fallbackUrl: string;
  isPaused: boolean;
  expiresAtIso?: string;
  clicksCount: number;
  impressionsCount: number;
  placementSurfaces: string[];
  imageUrl: string;
  headlineHe: string;
  summaryHe: string;
  ctaHe: string;
  tagLabelHe: 'תוכן מקודם' | 'שותף';
  createdBy: string;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface NativeSlotCard {
  id: string;
  slug: string;
  partnerName: string;
  internalPath: string;
  imageUrl: string;
  headlineHe: string;
  summaryHe: string;
  ctaHe: string;
  tagLabelHe: 'תוכן מקודם' | 'שותף';
  placementSurfaces: string[];
  isActive: boolean;
  viewsCount: number;
  clicksCount: number;
  updatedAt?: Timestamp | string;
}

export type EditorialStatus = 'draft' | 'scheduled' | 'published';

export interface EditorialArticle {
  id: string;
  personaId: string;
  personaName: string;
  personaAvatar: string;
  personaBadge: string;
  subsite: PostSubsiteId;
  category: string;
  title: string;
  body: string;
  imageUrl: string;
  affiliateSlug?: string;
  isPinned: boolean;
  status: EditorialStatus;
  scheduledForIso?: string;
  publishedPostId?: string;
  authorUid: string;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface AbExperiment {
  id: string;
  name: string;
  key: string;
  surface: 'feed' | 'chat_lobby' | 'news' | 'media' | 'home';
  isActive: boolean;
  variantALabel: string;
  variantBLabel: string;
  variantAConfig: string;
  variantBConfig: string;
  impressionsA: number;
  clicksA: number;
  conversionsA: number;
  impressionsB: number;
  clicksB: number;
  conversionsB: number;
  createdBy: string;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface SecurityAuditCheck {
  id: string;
  category: 'admin_panel' | 'my_data' | 'sub_admin_scope' | 'privilege_escalation' | 'hidden_api_env';
  roleTested: 'guest' | 'user' | 'sub_admin' | 'admin' | 'founder';
  labelHe: string;
  target: string;
  expected: 'blocked' | 'allowed';
  actual: 'blocked' | 'allowed';
  passed: boolean;
  detailHe: string;
}

export type ContextMediaProvider = 'spotify' | 'youtube';
export type ContextMediaKind =
  | 'track'
  | 'album'
  | 'playlist'
  | 'episode'
  | 'show'
  | 'artist'
  | 'video'
  | 'short'
  | 'live';

export interface ContextMediaSetting {
  contextKey: string;
  scopeType: 'section' | 'room';
  targetId: string;
  subsite: string;
  provider: ContextMediaProvider;
  mediaKind: ContextMediaKind;
  sourceUrl: string;
  embedUrl: string;
  titleHe: string;
  subtitleHe: string;
  isActive: boolean;
  updatedBy: string;
  updatedAt?: Timestamp | string;
}

export interface UserPrivacyConsent {
  essentialLocked: true;
  analyticsPersonalization: boolean;
  marketingAttribution: boolean;
  privacyPolicyVersion?: string;
  locale?: string;
  countryCode?: string;
  ageAttestation?: '13_17' | '18_plus';
  updatedAt?: string;
}

export interface SubsiteConfig {
  id: SubsiteId;
  subdomain: string;
  titleHe: string;
  shortLabelHe: string;
  descriptionHe: string;
  inspiredBy: string;
  categoriesHe: string[];
  accentText: string;
}

export const SUBSITES: readonly SubsiteConfig[] = [
  {
    id: 'forum',
    subdomain: 'forum.chatfxp.com',
    titleHe: 'פורומים, דיונים וקהילות',
    shortLabelHe: 'פורומים',
    descriptionHe: 'תיכון ובגרויות, מלש"בים וגיוס, ויכוחים חמים, מוטוריקה, סקופים, טכנולוגיה ודיבורים',
    inspiredBy: 'קהילות דיון ישראליות',
    categoriesHe: [
      'הכל',
      'תיכון ובגרויות',
      'צבא ומלש"בים',
      'חיילים ומשוחררים',
      'נוער ועבודה 14-18',
      'דיונים וויכוחים',
      'מוטוריקה ורכב',
      'סקופים וחדשות',
      'טכנולוגיה וגיימינג',
      'כסף וקריירה',
      'תכנות ורשת',
      'דיבורים',
    ],
    accentText: 'text-blue-600 dark:text-blue-400',
  },
  {
    id: 'jobs',
    subdomain: 'jobs.chatfxp.com',
    titleHe: 'דרושים, עבודה לנוער, חיילים ומחפשי עבודה',
    shortLabelHe: 'עבודה ודרושים',
    descriptionHe: 'מגייסים מפרסמים משרות לנוער 14-18, חיילים 18-21 והייטק — וגם מחפשי עבודה מפרסמים מודעת Wanted אישית',
    inspiredBy: 'לוח דרושים ו-Wanted קהילתי',
    categoriesHe: [
      'הכל',
      'משרה · נוער 14-18',
      'משרה · חיילים וצעירים 18-21',
      'משרה · הייטק ודיגיטל',
      'משרה · מסעדנות, חנויות ואירועים',
      'Wanted · מחפש/ת עבודה',
    ],
    accentText: 'text-cyan-600 dark:text-cyan-400',
  },
  {
    id: 'partners',
    subdomain: 'partners.chatfxp.com',
    titleHe: 'שותפים לטיולים בארץ ובחו"ל',
    shortLabelHe: 'שותפים לטיול',
    descriptionHe: 'מציאת שותפים לטיול הגדול אחרי צבא (תאילנד, דרום אמריקה, אירופה) וגם טיולי סופ"ש באילת, בצפון ובשביל ישראל',
    inspiredBy: 'קהילת שותפים לטיולים',
    categoriesHe: [
      'הכל',
      'תאילנד והמזרח',
      'דרום ומרכז אמריקה',
      'אירופה ופסטיבלים',
      'טיולים בארץ · צפון ודרום',
      'סופ"ש אילת וסיני',
    ],
    accentText: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'nightlife',
    subdomain: 'nightlife.chatfxp.com',
    titleHe: 'חיי לילה · גלריות צלמים ממועדוני ישראל ותאילנד',
    shortLabelHe: 'חיי לילה',
    descriptionHe: 'צלמי לילה מעלים גלריות ממועדונים ומסיבות בישראל ובתאילנד עם השלמה אוטומטית של מועדונים + ארכיון לילה נוסטלגי',
    inspiredBy: 'גלריות חיי לילה וצלמי מועדונים',
    categoriesHe: [
      'הכל',
      'ישראל · תל אביב והמרכז',
      'ישראל · חיפה, ירושלים ואילת',
      'תאילנד · קופנגן ופוקט',
      'תאילנד · בנגקוק ופטאיה',
      'ארכיון לילה נוסטלגי',
    ],
    accentText: 'text-fuchsia-600 dark:text-fuchsia-400',
  },
  {
    id: 'proud',
    subdomain: 'proud.chatfxp.com',
    titleHe: 'גאווה · קהילת הלהט"ב, נוער גאה ואירועים',
    shortLabelHe: 'גאווה 🏳️‍🌈',
    descriptionHe: 'מרחב בטוח, צבעוני ותומך לקהילת הלהט"ב בישראל — נוער גאה 14-21, חיילים, היכרויות, אירועי גאווה וייעוץ אנונימי',
    inspiredBy: 'קהילת הגאווה הישראלית',
    categoriesHe: [
      'הכל',
      'נוער גאה 14-21',
      'חיילים ומשוחררים גאים',
      'היכרויות וחברים',
      'אירועי גאווה ומסיבות',
      'ייעוץ ותמיכה אנונימית',
    ],
    accentText: 'text-purple-600 dark:text-purple-400',
  },
  {
    id: 'girls',
    subdomain: 'girls.chatfxp.com',
    titleHe: 'בנות בלבד · קהילה סגורה לנשים ונערות',
    shortLabelHe: 'בנות בלבד',
    descriptionHe: 'מרחב פרטי, בטוח ומאומת לנשים ונערות בלבד — ביוטי, אופנה, צבא ותיכון, יחסים, חברות ופריקות בלי בנים',
    inspiredBy: 'קהילת בנות בלבד',
    categoriesHe: [
      'הכל',
      'תיכון, צבא וחברות',
      'ביוטי, שיער וסטייל',
      'יחסים ופריקה',
      'טיפים, שופינג והמלצות',
      'שאלה אנונימית לבנות',
    ],
    accentText: 'text-pink-600 dark:text-pink-400',
  },
  {
    id: 'marketplace',
    subdomain: 'marketplace.chatfxp.com',
    titleHe: 'לוח יד שנייה ודילים',
    shortLabelHe: 'מרקטפלייס',
    descriptionHe: 'נדל"ן, רכב, אלקטרוניקה ומוצרי יד שנייה לפי מיקום GPS והודעה ישירה',
    inspiredBy: 'לוח מודעות מקומי',
    categoriesHe: ['הכל', 'נדל"ן', 'אלקטרוניקה', 'רכב', 'בית וגינה', 'דרושים'],
    accentText: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'dating',
    subdomain: 'dating.chatfxp.com',
    titleHe: 'היכרויות וחברים קרובים',
    shortLabelHe: 'היכרויות',
    descriptionHe: 'התאמה חכמה לפי מרחק GPS, טווח גילאים, תחומי עניין משותפים וצ׳אט ישיר בזמן אמת',
    inspiredBy: 'היכרויות מבוססות עניין',
    categoriesHe: ['הכל', 'תל אביב והמרכז', 'ירושלים', 'חיפה והצפון', 'באר שבע והדרום'],
    accentText: 'text-rose-600 dark:text-rose-400',
  },
  {
    id: 'shlish',
    subdomain: 'shlish.chatfxp.com',
    titleHe: 'שליש · היכרויות למגזר הדתי והמסורתי',
    shortLabelHe: 'שליש דתיים',
    descriptionHe: 'היכרויות רציניות למגזר הדתי-לאומי, התורני והמסורתי ברוח של כבוד, ערכים ובית נאמן',
    inspiredBy: 'היכרויות לציבור הדתי והמסורתי',
    categoriesHe: ['הכל', 'דתי לאומי', 'תורני', 'מסורתי', 'דתי לייט', 'חרדי מודרני'],
    accentText: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    id: 'babylee',
    subdomain: 'babylee.chatfxp.com',
    titleHe: 'בייבילי · הורות משותפת ושותפות למשפחה',
    shortLabelHe: 'הורות משותפת',
    descriptionHe: 'מציאת שותפים ושותפות להורות משותפת בישראל לפי חזון הורי, אזור מגורים ותיאום ציפיות מלא',
    inspiredBy: 'קהילת הורות משותפת',
    categoriesHe: ['הכל', '50/50 שוויוני', 'משמורת מדורגת', 'מגורים קרובים', 'הורות עם זוג'],
    accentText: 'text-teal-600 dark:text-teal-400',
  },
  {
    id: 'tips',
    subdomain: 'tips.chatfxp.com',
    titleHe: 'טיפים ופרחים',
    shortLabelHe: 'טיפים',
    descriptionHe: 'שאלות קצרות, עצות חכמות ודירוג תורמים עם פרחי קהילה',
    inspiredBy: 'שאלות ותשובות קהילתיות',
    categoriesHe: ['הכל', 'טכנולוגיה', 'לימודים', 'צרכנות', 'חיי יומיום', 'כושר ובריאות'],
    accentText: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'ask',
    subdomain: 'ask.chatfxp.com',
    titleHe: 'שאל את הקהילה',
    shortLabelHe: 'ייעוץ וסקרים',
    descriptionHe: 'דילמות אמיתיות, התייעצות אנונימית וסקרי הצבעה קהילתיים',
    inspiredBy: 'ייעוץ ודילמות אנונימיות',
    categoriesHe: ['הכל', 'זוגיות', 'קריירה ולימודים', 'משפחה וחברים', 'כסף והחלטות'],
    accentText: 'text-violet-600 dark:text-violet-400',
  },
  {
    id: 'news',
    subdomain: 'news.chatfxp.com',
    titleHe: 'חדשות חיות לפי מדורים, פרשת השבוע וכלי אבטחה',
    shortLabelHe: 'חדשות ומדורים',
    descriptionHe: 'צהובונים ורכילות, מוזיקה וסלבס, כלכלה, השקעות וטכנולוגיה, אנבוקסינג ומשפיענים, פרשת השבוע ובר מצווה + סורק אבטחה',
    inspiredBy: 'חדשות לפי מדורים + פרשת השבוע + אבטחה',
    categoriesHe: [
      'הכל',
      'צהובונים ורכילות',
      'מוזיקה וסלבס',
      'כלכלה ושווקים',
      'השקעות וטכנולוגיה',
      'אנבוקסינג ומשפיענים',
      'פרשת השבוע ובר מצווה',
    ],
    accentText: 'text-sky-600 dark:text-sky-400',
  },
  {
    id: 'meme',
    subdomain: 'meme.chatfxp.com',
    titleHe: 'מימים והומור',
    shortLabelHe: 'מימים',
    descriptionHe: 'מימים והומור בסגנון 9GAG בעברית — חם, עולה וחדש לפי נושאים בפיד אנכי ארוך',
    inspiredBy: '9GAG בעברית · פיד הומור ויראלי',
    categoriesHe: ['הכל', 'מצחיק', 'גיימינג', 'הייטק', 'יומיום בישראל', 'אנימה וגיבורים', 'בעלי חיים', 'מכוניות וטק', 'WTF'],
    accentText: 'text-orange-600 dark:text-orange-400',
  },
  {
    id: 'stage',
    subdomain: 'stage.chatfxp.com',
    titleHe: 'במה · ספרות, שירה, סיפורים, שירים ובמה אישית מהלב',
    shortLabelHe: 'במה ויצירה',
    descriptionHe: 'מרחב ספרותי קהילתי ליוצרים — שירים, פואמות, סיפורים קצרים, פרקי ספרים, משוב עמיתים בונה, המלצות מהלב ובמה אישית בסגנון MySpace',
    inspiredBy: 'במה חדשה + מרחב יוצרים אישי',
    categoriesHe: [
      'הכל',
      'שירה ופואמה',
      'סיפור קצר ונובלה',
      'מילים לשירים',
      'פרק מספר',
      'מהלב · יומן אישי',
    ],
    accentText: 'text-amber-700 dark:text-amber-400',
  },
  {
    id: 'schoolsux',
    subdomain: 'schoolsux.chatfxp.com',
    titleHe: 'סקולסאקס · סיכומים, יומני קריאה ועבודות תלמידים',
    shortLabelHe: 'סיכומים לבגרות',
    descriptionHe: 'מאגר סיכומים לבגרויות, יומני קריאה (Book Reports), עבודות חקר וכרטיסיות שינון שכתבו תלמידים ותיכוניסטים — שיתוף חופשי וייחודי',
    inspiredBy: 'סיכומים, יומני קריאה ועבודות תלמידים',
    categoriesHe: [
      'הכל',
      'ספרות ויומני קריאה',
      'היסטוריה לבגרות',
      'תנ"ך',
      'אזרחות',
      'ביולוגיה וטבע',
      'אנגלית ו-Book Report',
      'גיאוגרפיה ומדעים',
      'מחשבים, פיזיקה ומתמטיקה',
    ],
    accentText: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    id: 'hevre',
    subdomain: 'hevre.chatfxp.com',
    titleHe: 'חבר׳ה · חברים מהתיכון, מהאוניברסיטה וממחזורי הצבא',
    shortLabelHe: 'חבר׳ה · תיכון ואונ׳',
    descriptionHe: 'מצאו ושמרו חברים מהתיכון, מהמכללה, מהאוניברסיטה וממחזור הגיוס — ספרי מחזור, פגישות מחזור ואיפה כולם היום',
    inspiredBy: 'חבר׳ה — מחזורי תיכון, אוניברסיטה וצבא',
    categoriesHe: [
      'הכל',
      'תיכון ובית ספר',
      'אוניברסיטאות ומכללות',
      'צבא ומחזורי גיוס',
      'פגישות מחזור ואירועים',
      'איפה הם היום',
    ],
    accentText: 'text-sky-600 dark:text-sky-400',
  },
  {
    id: 'mekusharim',
    subdomain: 'mekusharim.chatfxp.com',
    titleHe: 'מקושרים · מקדמים, דילים לאוכל ומוצרים וקהל מעריצים',
    shortLabelHe: 'מקושרים · דילים ומעריצים',
    descriptionHe: 'זירת קידום למקדמים, עסקים, מסעדות ויוצרים — פרסום מבצעים, קופוני אוכל ומוצרים ובניית קהל מעריצים נאמן בהשראת mekusharim.co.il',
    inspiredBy: 'מקושרים (mekusharim.co.il) — יח״צ, דילים ומעריצים',
    categoriesHe: [
      'הכל',
      'דילים לאוכל ומסעדות',
      'מבצעי מוצרים וקופונים',
      'יח״צ מסיבות והופעות',
      'אופנה, ביוטי ולייפסטייל',
      'קהל מעריצים ומועדוני אוהדים',
    ],
    accentText: 'text-orange-600 dark:text-orange-400',
  },
  {
    id: 'sector51',
    subdomain: 'sector51.chatfxp.com',
    titleHe: 'סקטור 51 · חומרה, KSP & Ivory, מחשבי AI לוקאליים ושוק מחירי GPU',
    shortLabelHe: 'סקטור 51 · חומרה ו-AI',
    descriptionHe: 'מעבדת ההייטק והחומרה של chatfxp בשיתוף קטלוג KSP ו-Ivory (פתוח חינם כעת · מוכן לשותפות) — מחשב AI לוקאלי, אוזניות, סאונד ומדד שוק מחירי כרטיסי מסך',
    inspiredBy: 'סקטור 51 · חומרה, AI מקומי והשוואת KSP/Ivory',
    categoriesHe: [
      'הכל',
      'מחשב AI לוקאלי',
      'כרטיסי מסך ו-Price Shock',
      'אוזניות ואודיופיל',
      'מערכות סאונד ומוניטורים',
      'דילים חדשים · KSP & Ivory',
    ],
    accentText: 'text-cyan-600 dark:text-cyan-400',
  },
];

export const VALIDATION_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  handlePattern: /^[a-zA-Z0-9_\u0590-\u05FF-]+$/,
  displayNameMax: 60,
  handleMax: 32,
  handleKeyMax: 96,
  bioMax: 240,
  cityMax: 60,
  avatarUrlMax: 500,
  maxTopics: 8,
  titleMax: 140,
  bodyMax: 2500,
  categoryMax: 48,
  commentMax: 1000,
  messageMax: 1000,
  roomNameMax: 80,
  maxPollOptions: 4,
  sdpMax: 16000,
  candidateMax: 2000,
  sdpMidMax: 64,
} as const;

export const GENERATED_ASSETS = {
  heroTech: '/src/assets/images/portal_hero_tech_1796946817275.webp',
  memeCat: '/src/assets/images/meme_cat_coder_1796946816759.webp',
  marketApt: '/src/assets/images/market_apartment_tlv_1796946817791.webp',
  motorsRoad: '/src/assets/images/motors_coastal_road_1796959674255.webp',
  avatarNoa: '/src/assets/images/avatar_noa_1796946818262.webp',
  avatarOmer: '/src/assets/images/avatar_omer_1796946818274.webp',
  avatarMaya: '/src/assets/images/avatar_maya_1796946818259.webp',
  avatarShlishYael: '/src/assets/images/avatar_shlish_yael_1796959675463.webp',
  avatarShlishYonatan: '/src/assets/images/avatar_shlish_yonatan_1796959674296.webp',
  avatarBabyleeAlon: '/src/assets/images/avatar_babylee_alon_1796959676532.webp',
  avatarYuval: '/src/assets/images/avatar_member_yuval_1796962322166.webp',
  avatarLihi: '/src/assets/images/avatar_member_lihi_1796962323434.webp',
  avatarRotem: '/src/assets/images/avatar_member_rotem_1796962326383.webp',
  avatarTomer: '/src/assets/images/avatar_member_tomer_1796962325739.webp',
  avatarGamer: '/src/assets/images/avatar_set_gamer_1796984502219.webp',
  avatarDj: '/src/assets/images/avatar_set_dj_1796984503691.webp',
  avatarCoder: '/src/assets/images/avatar_set_coder_1796984503887.webp',
  avatarArtist: '/src/assets/images/avatar_set_artist_1796984504156.webp',
  nightlifeTlvClub: '/src/assets/images/nightlife_tlv_club_1797079824302.webp',
  nightlifeThailandFullmoon: '/src/assets/images/nightlife_thailand_fullmoon_1797079824522.webp',
  nightlifeBangkokRooftop: '/src/assets/images/nightlife_bangkok_rooftop_1797079825218.webp',
  partnersThailandBeach: '/src/assets/images/partners_thailand_beach_1797079825560.webp',
  proudTelAviv: '/src/assets/images/proud_telaviv_pride_1797079826167.webp',
} as const;

export const ENRICHED_AVATARS = [
  { id: 'gamer', label: 'גיימרית סטודיו', url: GENERATED_ASSETS.avatarGamer, group: 'creative' },
  { id: 'dj', label: 'דיג׳יי וויניל', url: GENERATED_ASSETS.avatarDj, group: 'creative' },
  { id: 'coder', label: 'מפתחת הייטק', url: GENERATED_ASSETS.avatarCoder, group: 'creative' },
  { id: 'artist', label: 'מאיירת וקפה', url: GENERATED_ASSETS.avatarArtist, group: 'creative' },
  { id: 'noa', label: 'נועה — תל אביב', url: GENERATED_ASSETS.avatarNoa, group: 'portrait' },
  { id: 'omer', label: 'עומר — הייטק', url: GENERATED_ASSETS.avatarOmer, group: 'portrait' },
  { id: 'maya', label: 'מאיה — קפה', url: GENERATED_ASSETS.avatarMaya, group: 'portrait' },
  { id: 'lihi', label: 'ליהי — נמל ת״א', url: GENERATED_ASSETS.avatarLihi, group: 'portrait' },
  { id: 'rotem', label: 'רותם — כרמל חיפה', url: GENERATED_ASSETS.avatarRotem, group: 'portrait' },
  { id: 'yuval', label: 'יובל — שדרה', url: GENERATED_ASSETS.avatarYuval, group: 'portrait' },
  { id: 'tomer', label: 'תומר — מרפסת', url: GENERATED_ASSETS.avatarTomer, group: 'portrait' },
  { id: 'yael', label: 'יעל — ירושלים', url: GENERATED_ASSETS.avatarShlishYael, group: 'portrait' },
  { id: 'yonatan', label: 'יונתן — פארק', url: GENERATED_ASSETS.avatarShlishYonatan, group: 'portrait' },
  { id: 'alon', label: 'אלון — תל אביב', url: GENERATED_ASSETS.avatarBabyleeAlon, group: 'portrait' },
  { id: 'cat', label: 'חתול קוד', url: GENERATED_ASSETS.memeCat, group: 'creative' },
  { id: 'motors', label: 'מוטוריקה', url: GENERATED_ASSETS.motorsRoad, group: 'creative' },
] as const;

export const ILLUSTRATED_AVATARS = [
  { id: 'owl', label: 'ינשוף לילה', url: 'avatar-svg:owl', bg: '#1E3A8A', fg: '#F8FAFC', emoji: '🦉' },
  { id: 'rocket', label: 'סטארטאפ טק', url: 'avatar-svg:rocket', bg: '#0F766E', fg: '#F8FAFC', emoji: '🚀' },
  { id: 'fox', label: 'שועל חכם', url: 'avatar-svg:fox', bg: '#C2410C', fg: '#FFF7ED', emoji: '🦊' },
  { id: 'wave', label: 'גולש חופים', url: 'avatar-svg:wave', bg: '#0369A1', fg: '#F0F9FF', emoji: '🌊' },
  { id: 'cactus', label: 'צבר ישראלי', url: 'avatar-svg:cactus', bg: '#15803D', fg: '#F0FDF4', emoji: '🌵' },
  { id: 'gamepad', label: 'שחקן פרו', url: 'avatar-svg:gamepad', bg: '#4338CA', fg: '#EEF2FF', emoji: '🎮' },
  { id: 'music', label: 'ביט ומוזיקה', url: 'avatar-svg:music', bg: '#A21CAF', fg: '#FDF4FF', emoji: '🎧' },
  { id: 'crown', label: 'ותיק קהילה', url: 'avatar-svg:crown', bg: '#B45309', fg: '#FFFBEB', emoji: '👑' },
] as const;

export interface IsraelCity {
  name: string;
  region: string;
  lat: number;
  lng: number;
}

export const ISRAEL_CITIES: readonly IsraelCity[] = [
  { name: 'תל אביב-יפו', region: 'תל אביב והמרכז', lat: 32.0853, lng: 34.7818 },
  { name: 'ירושלים', region: 'ירושלים', lat: 31.7683, lng: 35.2137 },
  { name: 'חיפה', region: 'חיפה והצפון', lat: 32.794, lng: 34.9896 },
  { name: 'ראשון לציון', region: 'תל אביב והמרכז', lat: 31.973, lng: 34.7925 },
  { name: 'רמת גן', region: 'תל אביב והמרכז', lat: 32.068, lng: 34.8248 },
  { name: 'הרצליה', region: 'תל אביב והמרכז', lat: 32.1624, lng: 34.8447 },
  { name: 'נתניה', region: 'תל אביב והמרכז', lat: 32.3215, lng: 34.8532 },
  { name: 'מודיעין-מכבים-רעות', region: 'תל אביב והמרכז', lat: 31.8969, lng: 35.0095 },
  { name: 'פתח תקווה', region: 'תל אביב והמרכז', lat: 32.084, lng: 34.8878 },
  { name: 'באר שבע', region: 'באר שבע והדרום', lat: 31.253, lng: 34.7915 },
  { name: 'אשדוד', region: 'באר שבע והדרום', lat: 31.8044, lng: 34.6553 },
  { name: 'אילת', region: 'באר שבע והדרום', lat: 29.5577, lng: 34.9519 },
];

export interface PublicProfile {
  uid: string;
  displayName: string;
  handle: string;
  handleKey?: string;
  avatarUrl: string;
  bio: string;
  city: string;
  topics: string[];
  flowers: number;
  postsCount: number;
  datingActive?: boolean;
  datingAge?: number;
  datingLookingFor?: string;
  isDiscoverable: boolean;
  isAdult?: boolean;
  isOnline: boolean;
  gender?: MemberGender;
  ageGroup?: AgeGroup;
  createdAt?: Timestamp | string;
  createdAtMs?: number;
  updatedAt?: Timestamp | string;
  // Client-enriched display & international dating metadata
  occupation?: string;
  datingIntent?:
    | 'חברות ושיחה (לא רומנטי)'
    | 'קשר רציני'
    | 'חברות ודייטים'
    | 'שותפים לתחביבים';
  verified?: boolean;
  icebreaker?: string;
  quote?: string;
  heightCm?: number;
  languages?: string[];
  lifestyle?: string;
  education?: string;
  zodiac?: string;
  activityStatusHe?: string;
  fullName?: string;
  dob?: string;
  username?: string;
  altNickname?: string;
  useAltNicknameDefault?: boolean;
  authProvider?: 'google' | 'email_otp';
  isActive?: boolean;
}

export interface AgeStatusRecord {
  uid: string;
  status: '13_17' | '18_plus' | 'unknown';
  source: string;
  updatedAt?: Timestamp | string;
}

export interface DatingCard {
  uid: string;
  displayName: string;
  avatarUrl: string;
  city: string;
  bio: string;
  topics: string[];
  datingAge: number;
  lookingFor: string;
  isActive: boolean;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface CommunityActivityItem {
  id: string;
  memberUid: string;
  memberName: string;
  memberAvatar: string;
  actionHe: string;
  subsite: SubsiteId;
  postId?: string;
  isTyping?: boolean;
  createdAt: string;
}

export interface ShlishProfile {
  uid: string;
  displayName: string;
  age: number;
  city: string;
  avatarUrl: string;
  sector: 'דתי לאומי' | 'תורני' | 'מסורתי' | 'דתי לייט' | 'חרדי מודרני';
  shabbat: string;
  kashrut: string;
  service: string;
  educationOrJob: string;
  bio: string;
  lookingFor: string;
  matchmakerNote: string;
  verified: boolean;
  isOnline: boolean;
}

export interface BabyleeProfile {
  uid: string;
  displayName: string;
  age: number;
  city: string;
  avatarUrl: string;
  roleLabel: string;
  model: '50/50 שוויוני' | 'משמורת מדורגת' | 'מגורים קרובים' | 'הורות עם זוג';
  timeline: string;
  financialReadiness: string;
  livingArrangement: string;
  occupation: string;
  bio: string;
  parentingValues: string[];
  verified: boolean;
  isOnline: boolean;
}

export interface PortalPost {
  id: string;
  subsite: PostSubsiteId;
  category: string;
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  city: string;
  price: number;
  imageUrl: string;
  isAnonymous: boolean;
  pollOptions: string[];
  likesCount: number;
  commentsCount: number;
  isPublic: boolean;
  isPinned?: boolean;
  isOfficialEditorial?: boolean;
  postedAsPersonaId?: string;
  author_type?: 'user' | 'ai_worker';
  tags?: string[];
  source?: 'firestore' | 'ai_worker_cron' | 'sim_planner' | 'rss_localized';
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
  isDemo?: boolean;
}

export type ViewerOriginKey =
  | 'originCenter'
  | 'originNorth'
  | 'originJerusalem'
  | 'originSouth'
  | 'originAbroad';

export type ViewerAgeBucketKey =
  | 'age14_18'
  | 'age18_21'
  | 'age21_25'
  | 'age25_34'
  | 'age35Plus';

export interface PostStat {
  postId: string;
  subsite: PostSubsiteId;
  authorId: string;
  viewsCount: number;
  originCenter: number;
  originNorth: number;
  originJerusalem: number;
  originSouth: number;
  originAbroad: number;
  age14_18: number;
  age18_21: number;
  age21_25: number;
  age25_34: number;
  age35Plus: number;
  updatedAt?: Timestamp | string;
}

export interface GirlsPost {
  id: string;
  subsite: 'girls';
  category: string;
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  city: string;
  imageUrl: string;
  isAnonymous: boolean;
  likesCount: number;
  commentsCount: number;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
  isDemo?: boolean;
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  body: string;
  isAnonymous: boolean;
  createdAt?: Timestamp | string;
}

export interface ChatRoom {
  id: string;
  type: 'topic' | 'direct';
  name: string;
  topic: string;
  isPublic: boolean;
  participantIds: string[];
  lastMessageText: string;
  lastMessageAt?: Timestamp | string;
  createdBy: string;
  createdAt?: Timestamp | string;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  text: string;
  createdAt?: Timestamp | string;
}

export type CallMode = 'video' | 'audio';

export interface CallPeer {
  roomId: string;
  uid: string;
  displayName: string;
  avatarUrl: string;
  mode: CallMode;
  camEnabled: boolean;
  micEnabled: boolean;
  screenSharing: boolean;
  joinedAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface CallSignal {
  id: string;
  roomId: string;
  fromUid: string;
  toUid: string;
  type: 'offer' | 'answer' | 'ice' | 'bye';
  sdp: string;
  candidate: string;
  sdpMid: string;
  sdpMLineIndex: number;
  createdAt?: Timestamp | string;
}

export interface RoomMember {
  roomId: string;
  uid: string;
  displayName: string;
  avatarUrl: string;
  city: string;
  subsite: string;
  joinedAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export type CallInviteStatus = 'ringing' | 'accepted' | 'rejected' | 'cancelled' | 'ended';

export interface CallInvite {
  id: string;
  roomId: string;
  callerUid: string;
  callerName: string;
  callerAvatar: string;
  calleeUid: string;
  calleeName: string;
  participantIds: string[];
  mode: CallMode;
  subsite: string;
  status: CallInviteStatus;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export const SUBSITE_CHAT_ROOM_MAP: Record<SubsiteId, string> = {
  forum: 'topic-general',
  jobs: 'topic-jobs',
  partners: 'topic-partners',
  nightlife: 'topic-nightlife',
  proud: 'topic-proud',
  girls: 'topic-girls',
  marketplace: 'topic-deals',
  dating: 'topic-tlv',
  shlish: 'topic-shlish',
  babylee: 'topic-babylee',
  tips: 'topic-tips',
  ask: 'topic-ask',
  news: 'topic-news',
  meme: 'topic-meme',
  stage: 'topic-stage',
  schoolsux: 'topic-schoolsux',
  hevre: 'topic-hevre',
  mekusharim: 'topic-mekusharim',
  sector51: 'topic-sector51',
};

export type RssTopicId =
  | 'tabloids'
  | 'music_celebs'
  | 'economy'
  | 'invest_tech'
  | 'unboxing_influencers'
  | 'parasha_barmitzvah';

export interface RssTopicMeta {
  id: RssTopicId;
  labelHe: string;
  shortLabelHe: string;
  descriptionHe: string;
  accentText: string;
}

export const RSS_TOPICS: readonly RssTopicMeta[] = [
  {
    id: 'tabloids',
    labelHe: 'צהובונים ורכילות',
    shortLabelHe: 'רכילות וצהובונים',
    descriptionHe: 'פפרצי, ביצה מקומית, פרידות, אירועים מתוקשרים ומה שכולם מדברים עליו',
    accentText: 'text-rose-700 dark:text-rose-400',
  },
  {
    id: 'music_celebs',
    labelHe: 'מוזיקה וסלבס',
    shortLabelHe: 'מוזיקה וסלבס',
    descriptionHe: 'סינגלים חדשים, הופעות, אלבומים, טלוויזיה וכוכבי הבידור בישראל ובעולם',
    accentText: 'text-fuchsia-700 dark:text-fuchsia-400',
  },
  {
    id: 'economy',
    labelHe: 'כלכלה ושווקים',
    shortLabelHe: 'כלכלה',
    descriptionHe: 'יוקר המחיה, נדל״ן, ריבית בנק ישראל, שער הדולר, צרכנות ומקרו-כלכלה',
    accentText: 'text-emerald-700 dark:text-emerald-400',
  },
  {
    id: 'invest_tech',
    labelHe: 'השקעות וטכנולוגיה',
    shortLabelHe: 'השקעות וטק',
    descriptionHe: 'שוק ההון, S&P 500, סטארטאפים, בינה מלאכותית, סייבר וגיוסי הון',
    accentText: 'text-blue-700 dark:text-blue-400',
  },
  {
    id: 'unboxing_influencers',
    labelHe: 'אנבוקסינג ומשפיענים',
    shortLabelHe: 'אנבוקסינג ומשפיענים',
    descriptionHe: 'פתיחות קופסה, סקירות גאדג׳טים, יוצרי טיקטוק ויוטיוב וטרנדים ברשת',
    accentText: 'text-amber-700 dark:text-amber-400',
  },
  {
    id: 'parasha_barmitzvah',
    labelHe: 'פרשת השבוע והכנה לבר מצווה',
    shortLabelHe: 'פרשת השבוע ובר מצווה',
    descriptionHe: 'פרשת השבוע, זמני שבת, דבר תורה קצר, מחשבון פרשת בר מצווה וצ׳קליסט מלא',
    accentText: 'text-indigo-700 dark:text-indigo-400',
  },
] as const;

export type RssSourceId =
  | 'ynet'
  | 'calcalist'
  | 'walla'
  | 'google'
  | 'geektime'
  | 'kan'
  | 'globes'
  | 'timeout';

export interface RssArticle {
  id: string;
  sourceId: RssSourceId;
  sourceName: string;
  topicId: RssTopicId;
  topicLabelHe: string;
  title: string;
  summary: string;
  link: string;
  publishedAt: string;
  categoryHe: string;
  isLive?: boolean;
  clusterSources?: string[];
  sourceCount?: number;
  detectedCity?: string;
  targetSubsite?: SubsiteId;
}

export interface WeeklyParashaInfo {
  parashaHe: string;
  bookHe: string;
  shabbatDateIso: string;
  shabbatDateHe: string;
  hebrewDateHe: string;
  haftarahHe: string;
  torahReadingHe: string;
  summaryHe: string;
  keyMessageHe: string;
  barMitzvahTipHe: string;
  candleLightingTlv: string;
  candleLightingJlm: string;
  havdalahTlv: string;
  live: boolean;
}

export interface BarMitzvahLookupResult {
  gregorianDob: string;
  afterSunset: boolean;
  hebrewBirthDateHe: string;
  barMitzvahHebrewDateHe: string;
  barMitzvahGregorianDateHe: string;
  shabbatDateHe: string;
  parashaHe: string;
  haftarahHintHe: string;
  tefillinStartHintHe: string;
  live: boolean;
}

export interface NetworkInfo {
  ip: string;
  ipVersion: string;
  country: string;
  city: string;
  language: string;
  host: string;
  protocol: string;
  os: string;
  browser: string;
  deviceType: string;
  checkedAt: string;
}

export interface SecurityScanResult {
  target: string;
  normalizedUrl: string;
  hostname: string;
  isDirectIp: boolean;
  resolvedIps: string[];
  hasMx: boolean;
  hasSpf: boolean;
  hasDmarc: boolean;
  overallStatus: 'clean' | 'warning' | 'danger';
  virusTotalConnected: boolean;
  virusTotalSummary: {
    malicious: number;
    suspicious: number;
    harmless: number;
    undetected: number;
  } | null;
  findings: {
    engine: string;
    status: 'clean' | 'warning' | 'danger';
    detail: string;
  }[];
  scannedAt: string;
}

export interface TrackedFlight {
  icao24: string;
  callsign: string;
  originCountry: string;
  routeHint: string;
  altitudeM: number;
  speedKmh: number;
  altitudeFt: number;
  speedKnots: number;
  heading: number;
  distanceKm: number;
  lat: number;
  lng: number;
  fr24Url: string;
  source: 'opensky' | 'corridor';
}

export interface BenGurionFlight {
  id: string;
  flightCode: string;
  airline: string;
  direction: 'arrival' | 'departure';
  cityHe: string;
  cityCode: string;
  countryHe: string;
  scheduledIso: string;
  estimatedIso: string;
  scheduledTimeHe: string;
  estimatedTimeHe: string;
  terminal: string;
  statusHe: string;
  statusEn: string;
  isDelayed: boolean;
  fr24Url: string;
}

export interface TrendingMarketAsset {
  symbol: string;
  name: string;
  priceUsd: number;
  changePct: number;
  kind: 'etf' | 'stock' | 'crypto';
  tagHe?: string;
  url: string;
}

export interface TrendingMarketsData {
  etfs: TrendingMarketAsset[];
  stocks: TrendingMarketAsset[];
  crypto: TrendingMarketAsset[];
  live: boolean;
  updatedAt: string;
}

export interface TrackedVessel {
  mmsi: string;
  name: string;
  typeHe: string;
  flag: string;
  destinationHe: string;
  statusHe: string;
  speedKnots: number;
  heading: number;
  distanceKm: number;
  lat: number;
  lng: number;
}

export type EventCategory = 'concert' | 'convention' | 'standup' | 'movie';

export interface NearbyEvent {
  id: string;
  titleHe: string;
  category: EventCategory;
  categoryHe: string;
  venueHe: string;
  cityHe: string;
  dateLabelHe: string;
  daysFromNow: number;
  priceFromIls: number;
  ticketProviderHe: string;
  ticketUrl: string;
  availabilityHe: string;
  distanceKm: number;
  lat: number;
  lng: number;
}

export interface IsraelPulseData {
  city: string;
  lat: number;
  lng: number;
  dayOfWeekHe: string;
  gregorianDateHe: string;
  hebrewDateHe: string;
  nextHoliday: {
    titleHe: string;
    dateIso: string;
    hebrewDate: string;
    daysUntil: number;
  };
  weather: {
    tempC: number;
    feelsLikeC: number;
    humidityPct: number;
    windKmh: number;
    conditionHe: string;
    highC: number;
    lowC: number;
    forecast: {
      dayHe: string;
      highC: number;
      lowC: number;
      conditionHe: string;
    }[];
    live: boolean;
  };
  economy: {
    usdIls: number;
    eurIls: number;
    gbpIls: number;
    gas95Ils: number;
    gasFullServiceExtraIls: number;
    vatRatePct: number;
    forexLive: boolean;
    updatedMonthHe: string;
  };
  flights: TrackedFlight[];
  flightsLive: boolean;
  tlvBoard?: {
    arrivals: BenGurionFlight[];
    departures: BenGurionFlight[];
    live: boolean;
    updatedAt: string;
  };
  vessels: TrackedVessel[];
  events: NearbyEvent[];
  updatedAt: string;
}
