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
      'בגג של יצחקי',
      'הכבש לייב',
      'לשחרר את הדוב',
      'דיבורים',
      'סטנדאפ וצחוקים',
      'השקעות וכסף',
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
  country?: string;
  countryCode?: string;
  timeZone?: string;
  isAbroad?: boolean;
  searchAliases?: readonly string[];
}

export const ISRAEL_ONLY_CITIES: readonly IsraelCity[] = [
  // תל אביב והמרכז
  { name: 'תל אביב-יפו', region: 'תל אביב והמרכז', lat: 32.0853, lng: 34.7818, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['tel aviv', 'tlv', 'תא'] },
  { name: 'ראשון לציון', region: 'תל אביב והמרכז', lat: 31.973, lng: 34.7925, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['rishon', 'rishon lezion'] },
  { name: 'רמת גן', region: 'תל אביב והמרכז', lat: 32.068, lng: 34.8248, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['ramat gan'] },
  { name: 'גבעתיים', region: 'תל אביב והמרכז', lat: 32.0722, lng: 34.8125, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['givatayim'] },
  { name: 'חולון', region: 'תל אביב והמרכז', lat: 32.0158, lng: 34.7874, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['holon'] },
  { name: 'בת ים', region: 'תל אביב והמרכז', lat: 32.0171, lng: 34.7454, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['bat yam'] },
  { name: 'פתח תקווה', region: 'תל אביב והמרכז', lat: 32.084, lng: 34.8878, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['petah tikva'] },
  { name: 'בני ברק', region: 'תל אביב והמרכז', lat: 32.0834, lng: 34.8344, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['bnei brak'] },
  { name: 'רחובות', region: 'תל אביב והמרכז', lat: 31.8928, lng: 34.8113, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['rehovot'] },
  { name: 'נס ציונה', region: 'תל אביב והמרכז', lat: 31.9293, lng: 34.7987, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['ness ziona'] },
  { name: 'יבנה', region: 'תל אביב והמרכז', lat: 31.8781, lng: 34.7398, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['yavne'] },
  { name: 'מודיעין-מכבים-רעות', region: 'תל אביב והמרכז', lat: 31.8969, lng: 35.0095, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['modiin'] },
  { name: 'לוד', region: 'תל אביב והמרכז', lat: 31.9514, lng: 34.8953, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['lod'] },
  { name: 'רמלה', region: 'תל אביב והמרכז', lat: 31.9275, lng: 34.8625, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['ramla'] },
  { name: 'שוהם', region: 'תל אביב והמרכז', lat: 31.9987, lng: 34.9456, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['shoham'] },
  { name: 'גדרה', region: 'תל אביב והמרכז', lat: 31.8146, lng: 34.7799, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['gedera'] },
  { name: 'קרית אונו', region: 'תל אביב והמרכז', lat: 32.0636, lng: 34.8553, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['kiryat ono'] },
  // השרון
  { name: 'הרצליה', region: 'השרון', lat: 32.1624, lng: 34.8447, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['herzliya'] },
  { name: 'רעננה', region: 'השרון', lat: 32.1848, lng: 34.8713, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['raanana'] },
  { name: 'כפר סבא', region: 'השרון', lat: 32.175, lng: 34.9069, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['kfar saba'] },
  { name: 'הוד השרון', region: 'השרון', lat: 32.15, lng: 34.8932, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['hod hasharon'] },
  { name: 'נתניה', region: 'השרון', lat: 32.3215, lng: 34.8532, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['netanya'] },
  { name: 'חדרה', region: 'השרון', lat: 32.434, lng: 34.9197, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['hadera'] },
  { name: 'פרדס חנה-כרכור', region: 'השרון', lat: 32.4712, lng: 34.9675, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['pardes hanna'] },
  { name: 'זכרון יעקב', region: 'השרון', lat: 32.5708, lng: 34.9519, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['zichron yaakov'] },
  { name: 'קיסריה', region: 'השרון', lat: 32.5189, lng: 34.9045, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['caesarea'] },
  // ירושלים והסביבה ויישובי יו״ש
  { name: 'ירושלים', region: 'ירושלים והסביבה', lat: 31.7683, lng: 35.2137, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['jerusalem', 'jlm'] },
  { name: 'בית שמש', region: 'ירושלים והסביבה', lat: 31.747, lng: 34.9881, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['beit shemesh'] },
  { name: 'מעלה אדומים', region: 'ירושלים והסביבה', lat: 31.7767, lng: 35.2981, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['maale adumim'] },
  { name: 'מבשרת ציון', region: 'ירושלים והסביבה', lat: 31.8018, lng: 35.1507, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['mevaseret'] },
  { name: 'אפרת וגוש עציון', region: 'יישובי יהודה ושומרון', lat: 31.6531, lng: 35.1492, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['efrat', 'gush etzion'] },
  { name: 'אריאל', region: 'יישובי יהודה ושומרון', lat: 32.1065, lng: 35.1845, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['ariel'] },
  { name: 'מודיעין עילית', region: 'יישובי יהודה ושומרון', lat: 31.9322, lng: 35.0442, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['modiin illit'] },
  { name: 'ביתר עילית', region: 'יישובי יהודה ושומרון', lat: 31.6986, lng: 35.1157, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['beitar illit'] },
  // חיפה, הגליל והגולן
  { name: 'חיפה', region: 'חיפה והצפון', lat: 32.794, lng: 34.9896, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['haifa'] },
  { name: 'הקריות', region: 'חיפה והצפון', lat: 32.8304, lng: 35.0777, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['krayot', 'kiryat bialik', 'kiryat motzkin'] },
  { name: 'עכו', region: 'חיפה והצפון', lat: 32.9278, lng: 35.0818, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['acre', 'akko'] },
  { name: 'נהריה', region: 'חיפה והצפון', lat: 33.0089, lng: 35.0981, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['nahariya'] },
  { name: 'כרמיאל', region: 'חיפה והצפון', lat: 32.9136, lng: 35.2961, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['karmiel'] },
  { name: 'יקנעם עילית', region: 'חיפה והצפון', lat: 32.6594, lng: 35.1101, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['yokneam'] },
  { name: 'עפולה', region: 'חיפה והצפון', lat: 32.6079, lng: 35.2897, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['afula'] },
  { name: 'נוף הגליל ונצרת', region: 'חיפה והצפון', lat: 32.707, lng: 35.323, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['nazareth', 'nof hagalil'] },
  { name: 'טבריה', region: 'חיפה והצפון', lat: 32.7922, lng: 35.5312, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['tiberias'] },
  { name: 'צפת', region: 'חיפה והצפון', lat: 32.9646, lng: 35.496, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['safed', 'tzfat'] },
  { name: 'ראש פינה', region: 'חיפה והצפון', lat: 32.9693, lng: 35.5422, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['rosh pina'] },
  { name: 'קריית שמונה', region: 'חיפה והצפון', lat: 33.2073, lng: 35.5721, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['kiryat shmona'] },
  { name: 'קצרין ורמת הגולן', region: 'חיפה והצפון', lat: 32.9922, lng: 35.6914, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['katzrin', 'golan'] },
  { name: 'מטולה', region: 'חיפה והצפון', lat: 33.279, lng: 35.579, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['metula'] },
  // הדרום והערבה
  { name: 'אשדוד', region: 'הדרום והנגב', lat: 31.8044, lng: 34.6553, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['ashdod'] },
  { name: 'אשקלון', region: 'הדרום והנגב', lat: 31.6688, lng: 34.5743, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['ashkelon'] },
  { name: 'באר שבע', region: 'הדרום והנגב', lat: 31.253, lng: 34.7915, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['beer sheva', 'beersheba'] },
  { name: 'עומר ולהבים', region: 'הדרום והנגב', lat: 31.2647, lng: 34.8473, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['omer', 'lehavim'] },
  { name: 'שדרות ועוטף עזה', region: 'הדרום והנגב', lat: 31.525, lng: 34.5969, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['sderot'] },
  { name: 'דימונה', region: 'הדרום והנגב', lat: 31.0695, lng: 35.0334, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['dimona'] },
  { name: 'ערד', region: 'הדרום והנגב', lat: 31.2588, lng: 35.2128, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['arad'] },
  { name: 'מצפה רמון', region: 'הדרום והנגב', lat: 30.6094, lng: 34.8011, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['mitzpe ramon'] },
  { name: 'אילת', region: 'הדרום והנגב', lat: 29.5577, lng: 34.9519, country: 'ישראל', countryCode: 'IL', timeZone: 'Asia/Jerusalem', searchAliases: ['eilat'] },
];

export const WORLD_CITIES: readonly IsraelCity[] = [
  // אסיה וסין
  { name: 'שנגחאי', region: 'אסיה · סין', lat: 31.2304, lng: 121.4737, country: 'סין', countryCode: 'CN', timeZone: 'Asia/Shanghai', isAbroad: true, searchAliases: ['shanghai', 'china', 'סין'] },
  { name: 'בייג׳ינג', region: 'אסיה · סין', lat: 39.9042, lng: 116.4074, country: 'סין', countryCode: 'CN', timeZone: 'Asia/Shanghai', isAbroad: true, searchAliases: ['beijing', 'peking', 'china', 'סין', 'בייג\'ינג'] },
  { name: 'שנזן', region: 'אסיה · סין', lat: 22.5431, lng: 114.0579, country: 'סין', countryCode: 'CN', timeZone: 'Asia/Shanghai', isAbroad: true, searchAliases: ['shenzhen', 'china', 'סין'] },
  { name: 'גואנגג׳ואו', region: 'אסיה · סין', lat: 23.1291, lng: 113.2644, country: 'סין', countryCode: 'CN', timeZone: 'Asia/Shanghai', isAbroad: true, searchAliases: ['guangzhou', 'canton', 'china', 'סין'] },
  { name: 'הונג קונג', region: 'אסיה · סין', lat: 22.3193, lng: 114.1694, country: 'הונג קונג', countryCode: 'HK', timeZone: 'Asia/Hong_Kong', isAbroad: true, searchAliases: ['hong kong', 'hk', 'china', 'סין'] },
  { name: 'טאיפיי', region: 'אסיה', lat: 25.033, lng: 121.5654, country: 'טאיוואן', countryCode: 'TW', timeZone: 'Asia/Taipei', isAbroad: true, searchAliases: ['taipei', 'taiwan'] },
  { name: 'טוקיו', region: 'אסיה', lat: 35.6762, lng: 139.6503, country: 'יפן', countryCode: 'JP', timeZone: 'Asia/Tokyo', isAbroad: true, searchAliases: ['tokyo', 'japan', 'יפן'] },
  { name: 'סיאול', region: 'אסיה', lat: 37.5665, lng: 126.978, country: 'דרום קוריאה', countryCode: 'KR', timeZone: 'Asia/Seoul', isAbroad: true, searchAliases: ['seoul', 'korea', 'קוריאה'] },
  { name: 'סינגפור', region: 'אסיה', lat: 1.3521, lng: 103.8198, country: 'סינגפור', countryCode: 'SG', timeZone: 'Asia/Singapore', isAbroad: true, searchAliases: ['singapore'] },
  { name: 'בנגקוק', region: 'אסיה', lat: 13.7563, lng: 100.5018, country: 'תאילנד', countryCode: 'TH', timeZone: 'Asia/Bangkok', isAbroad: true, searchAliases: ['bangkok', 'thailand', 'תאילנד'] },
  { name: 'פוקט', region: 'אסיה', lat: 7.8804, lng: 98.3923, country: 'תאילנד', countryCode: 'TH', timeZone: 'Asia/Bangkok', isAbroad: true, searchAliases: ['phuket', 'thailand', 'תאילנד'] },
  { name: 'צ׳יאנג מאי', region: 'אסיה', lat: 18.7883, lng: 98.9853, country: 'תאילנד', countryCode: 'TH', timeZone: 'Asia/Bangkok', isAbroad: true, searchAliases: ['chiang mai', 'thailand', 'תאילנד'] },
  { name: 'האנוי', region: 'אסיה', lat: 21.0285, lng: 105.8542, country: 'וייטנאם', countryCode: 'VN', timeZone: 'Asia/Ho_Chi_Minh', isAbroad: true, searchAliases: ['hanoi', 'vietnam', 'וייטנאם'] },
  { name: 'מומבאי', region: 'אסיה', lat: 19.076, lng: 72.8777, country: 'הודו', countryCode: 'IN', timeZone: 'Asia/Kolkata', isAbroad: true, searchAliases: ['mumbai', 'india', 'הודו'] },
  { name: 'ניו דלהי', region: 'אסיה', lat: 28.6139, lng: 77.209, country: 'הודו', countryCode: 'IN', timeZone: 'Asia/Kolkata', isAbroad: true, searchAliases: ['new delhi', 'delhi', 'india', 'הודו'] },
  { name: 'מנילה', region: 'אסיה', lat: 14.5995, lng: 120.9842, country: 'הפיליפינים', countryCode: 'PH', timeZone: 'Asia/Manila', isAbroad: true, searchAliases: ['manila', 'philippines'] },
  // המזרח התיכון והים התיכון
  { name: 'דובאי', region: 'המזרח התיכון', lat: 25.2048, lng: 55.2708, country: 'איחוד האמירויות', countryCode: 'AE', timeZone: 'Asia/Dubai', isAbroad: true, searchAliases: ['dubai', 'uae', 'אמירויות'] },
  { name: 'לרנקה', region: 'אירופה והים התיכון', lat: 34.9003, lng: 33.6232, country: 'קפריסין', countryCode: 'CY', timeZone: 'Asia/Nicosia', isAbroad: true, searchAliases: ['larnaca', 'cyprus', 'קפריסין'] },
  { name: 'לימסול', region: 'אירופה והים התיכון', lat: 34.7071, lng: 33.0226, country: 'קפריסין', countryCode: 'CY', timeZone: 'Asia/Nicosia', isAbroad: true, searchAliases: ['limassol', 'cyprus', 'קפריסין'] },
  { name: 'אתונה', region: 'אירופה והים התיכון', lat: 37.9838, lng: 23.7275, country: 'יוון', countryCode: 'GR', timeZone: 'Europe/Athens', isAbroad: true, searchAliases: ['athens', 'greece', 'יוון'] },
  // אירופה
  { name: 'לונדון', region: 'אירופה', lat: 51.5074, lng: -0.1278, country: 'בריטניה', countryCode: 'GB', timeZone: 'Europe/London', isAbroad: true, searchAliases: ['london', 'uk', 'england', 'בריטניה', 'אנגליה'] },
  { name: 'פריז', region: 'אירופה', lat: 48.8566, lng: 2.3522, country: 'צרפת', countryCode: 'FR', timeZone: 'Europe/Paris', isAbroad: true, searchAliases: ['paris', 'france', 'צרפת'] },
  { name: 'ברלין', region: 'אירופה', lat: 52.52, lng: 13.405, country: 'גרמניה', countryCode: 'DE', timeZone: 'Europe/Berlin', isAbroad: true, searchAliases: ['berlin', 'germany', 'גרמניה'] },
  { name: 'מינכן', region: 'אירופה', lat: 48.1351, lng: 11.582, country: 'גרמניה', countryCode: 'DE', timeZone: 'Europe/Berlin', isAbroad: true, searchAliases: ['munich', 'germany', 'גרמניה'] },
  { name: 'אמסטרדם', region: 'אירופה', lat: 52.3676, lng: 4.9041, country: 'הולנד', countryCode: 'NL', timeZone: 'Europe/Amsterdam', isAbroad: true, searchAliases: ['amsterdam', 'netherlands', 'הולנד'] },
  { name: 'מדריד', region: 'אירופה', lat: 40.4168, lng: -3.7038, country: 'ספרד', countryCode: 'ES', timeZone: 'Europe/Madrid', isAbroad: true, searchAliases: ['madrid', 'spain', 'ספרד'] },
  { name: 'ברצלונה', region: 'אירופה', lat: 41.3874, lng: 2.1686, country: 'ספרד', countryCode: 'ES', timeZone: 'Europe/Madrid', isAbroad: true, searchAliases: ['barcelona', 'spain', 'ספרד'] },
  { name: 'רומא', region: 'אירופה', lat: 41.9028, lng: 12.4964, country: 'איטליה', countryCode: 'IT', timeZone: 'Europe/Rome', isAbroad: true, searchAliases: ['rome', 'italy', 'איטליה'] },
  { name: 'מילאנו', region: 'אירופה', lat: 45.4642, lng: 9.19, country: 'איטליה', countryCode: 'IT', timeZone: 'Europe/Rome', isAbroad: true, searchAliases: ['milan', 'italy', 'איטליה'] },
  { name: 'פראג', region: 'אירופה', lat: 50.0755, lng: 14.4378, country: 'צ׳כיה', countryCode: 'CZ', timeZone: 'Europe/Prague', isAbroad: true, searchAliases: ['prague', 'czech'] },
  { name: 'וינה', region: 'אירופה', lat: 48.2082, lng: 16.3738, country: 'אוסטריה', countryCode: 'AT', timeZone: 'Europe/Vienna', isAbroad: true, searchAliases: ['vienna', 'austria', 'אוסטריה'] },
  { name: 'ציריך', region: 'אירופה', lat: 47.3769, lng: 8.5417, country: 'שווייץ', countryCode: 'CH', timeZone: 'Europe/Zurich', isAbroad: true, searchAliases: ['zurich', 'switzerland', 'שוויץ'] },
  { name: 'בודפשט', region: 'אירופה', lat: 47.4979, lng: 19.0402, country: 'הונגריה', countryCode: 'HU', timeZone: 'Europe/Budapest', isAbroad: true, searchAliases: ['budapest', 'hungary', 'הונגריה'] },
  { name: 'ליסבון', region: 'אירופה', lat: 38.7223, lng: -9.1393, country: 'פורטוגל', countryCode: 'PT', timeZone: 'Europe/Lisbon', isAbroad: true, searchAliases: ['lisbon', 'portugal', 'פורטוגל'] },
  { name: 'ורשה', region: 'אירופה', lat: 52.2297, lng: 21.0122, country: 'פולין', countryCode: 'PL', timeZone: 'Europe/Warsaw', isAbroad: true, searchAliases: ['warsaw', 'poland', 'פולין'] },
  { name: 'דבלין', region: 'אירופה', lat: 53.3498, lng: -6.2603, country: 'אירלנד', countryCode: 'IE', timeZone: 'Europe/Dublin', isAbroad: true, searchAliases: ['dublin', 'ireland', 'אירלנד'] },
  // אמריקה
  { name: 'ניו יורק', region: 'אמריקה', lat: 40.7128, lng: -74.006, country: 'ארצות הברית', countryCode: 'US', timeZone: 'America/New_York', isAbroad: true, searchAliases: ['new york', 'nyc', 'usa', 'ארהב', 'ארצות הברית'] },
  { name: 'לוס אנג׳לס', region: 'אמריקה', lat: 34.0522, lng: -118.2437, country: 'ארצות הברית', countryCode: 'US', timeZone: 'America/Los_Angeles', isAbroad: true, searchAliases: ['los angeles', 'la', 'usa', 'ארהב'] },
  { name: 'מיאמי', region: 'אמריקה', lat: 25.7617, lng: -80.1918, country: 'ארצות הברית', countryCode: 'US', timeZone: 'America/New_York', isAbroad: true, searchAliases: ['miami', 'florida', 'usa', 'ארהב'] },
  { name: 'סן פרנסיסקו', region: 'אמריקה', lat: 37.7749, lng: -122.4194, country: 'ארצות הברית', countryCode: 'US', timeZone: 'America/Los_Angeles', isAbroad: true, searchAliases: ['san francisco', 'sf', 'usa'] },
  { name: 'שיקגו', region: 'אמריקה', lat: 41.8781, lng: -87.6298, country: 'ארצות הברית', countryCode: 'US', timeZone: 'America/Chicago', isAbroad: true, searchAliases: ['chicago', 'usa'] },
  { name: 'בוסטון', region: 'אמריקה', lat: 42.3601, lng: -71.0589, country: 'ארצות הברית', countryCode: 'US', timeZone: 'America/New_York', isAbroad: true, searchAliases: ['boston', 'usa'] },
  { name: 'אוסטין', region: 'אמריקה', lat: 30.2672, lng: -97.7431, country: 'ארצות הברית', countryCode: 'US', timeZone: 'America/Chicago', isAbroad: true, searchAliases: ['austin', 'texas', 'usa'] },
  { name: 'טורונטו', region: 'אמריקה', lat: 43.6532, lng: -79.3832, country: 'קנדה', countryCode: 'CA', timeZone: 'America/Toronto', isAbroad: true, searchAliases: ['toronto', 'canada', 'קנדה'] },
  { name: 'מונטריאול', region: 'אמריקה', lat: 45.5017, lng: -73.5673, country: 'קנדה', countryCode: 'CA', timeZone: 'America/Toronto', isAbroad: true, searchAliases: ['montreal', 'canada', 'קנדה'] },
  { name: 'מקסיקו סיטי', region: 'אמריקה', lat: 19.4326, lng: -99.1332, country: 'מקסיקו', countryCode: 'MX', timeZone: 'America/Mexico_City', isAbroad: true, searchAliases: ['mexico city', 'mexico', 'מקסיקו'] },
  { name: 'בואנוס איירס', region: 'אמריקה', lat: -34.6037, lng: -58.3816, country: 'ארגנטינה', countryCode: 'AR', timeZone: 'America/Argentina/Buenos_Aires', isAbroad: true, searchAliases: ['buenos aires', 'argentina', 'ארגנטינה'] },
  { name: 'סאו פאולו', region: 'אמריקה', lat: -23.5505, lng: -46.6333, country: 'ברזיל', countryCode: 'BR', timeZone: 'America/Sao_Paulo', isAbroad: true, searchAliases: ['sao paulo', 'brazil', 'ברזיל'] },
  // אוקיאניה ואפריקה
  { name: 'סידני', region: 'אוקיאניה', lat: -33.8688, lng: 151.2093, country: 'אוסטרליה', countryCode: 'AU', timeZone: 'Australia/Sydney', isAbroad: true, searchAliases: ['sydney', 'australia', 'אוסטרליה'] },
  { name: 'מלבורן', region: 'אוקיאניה', lat: -37.8136, lng: 144.9631, country: 'אוסטרליה', countryCode: 'AU', timeZone: 'Australia/Melbourne', isAbroad: true, searchAliases: ['melbourne', 'australia', 'אוסטרליה'] },
  { name: 'אוקלנד', region: 'אוקיאניה', lat: -36.8485, lng: 174.7633, country: 'ניו זילנד', countryCode: 'NZ', timeZone: 'Pacific/Auckland', isAbroad: true, searchAliases: ['auckland', 'new zealand', 'ניו זילנד'] },
  { name: 'קייפטאון', region: 'אפריקה', lat: -33.9249, lng: 18.4241, country: 'דרום אפריקה', countryCode: 'ZA', timeZone: 'Africa/Johannesburg', isAbroad: true, searchAliases: ['cape town', 'south africa', 'דרום אפריקה'] },
];

export const ISRAEL_CITIES: readonly IsraelCity[] = [
  ...ISRAEL_ONLY_CITIES,
  ...WORLD_CITIES,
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
  isSeed?: boolean;
  hubId?: 'all' | 'tlv' | 'la' | 'nyc' | 'london' | 'berlin' | 'thailand';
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
  isSeed?: boolean;
  hubId?: 'all' | 'tlv' | 'la' | 'nyc' | 'london' | 'berlin' | 'thailand';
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
