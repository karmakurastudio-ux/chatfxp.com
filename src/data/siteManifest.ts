import { SUBSITES, type SubsiteId } from '../types/portal';

export type ManifestItemKind = 'action' | 'subsite' | 'belonging' | 'tool';

export type PortalQuickActionId =
  | 'new-post'
  | 'my-posts'
  | 'edit-profile'
  | 'quick-setup'
  | 'open-chat'
  | 'toggle-music'
  | 'open-favorites'
  | 'toggle-simple-mode'
  | 'publish-travel-case-study';

export type UserPrimaryGoal =
  | 'travel-partners'
  | 'school-alumni'
  | 'discussions'
  | 'marketplace'
  | 'jobs'
  | 'dating';

export interface UserBelongingProfile {
  city: string;
  highSchool: string;
  university: string;
  primaryGoal: UserPrimaryGoal;
  travelDestinations: string;
  travelTimeframe: string;
  monthlyBudgetUsd: number;
  workStyle: string;
  completedAt?: number;
}

export const ADMIN_CASE_STUDY_BELONGING: UserBelongingProfile = {
  city: 'פתח תקווה',
  highSchool: 'תיכון בן גוריון · פתח תקווה',
  university: 'אוניברסיטת תל אביב (TAU)',
  primaryGoal: 'travel-partners',
  travelDestinations: 'סין (עד ינואר) ← מעבר לווייטנאם',
  travelTimeframe: 'סין עד ינואר ואז וייטנאם',
  monthlyBudgetUsd: 1000,
  workStyle: 'עבודה אונליין מרחוק (נוודות דיגיטלית)',
};

export const SIMPLE_MODE_CORE_SUBSITES: readonly SubsiteId[] = [
  'forum',
  'partners',
  'hevre',
  'marketplace',
  'dating',
  'news',
];

const BELONGING_STORAGE_KEY = 'chatfxp-user-belonging-v1';
const SIMPLE_MODE_STORAGE_KEY = 'chatfxp-simple-mode-v1';

export function loadUserBelonging(): UserBelongingProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(BELONGING_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserBelongingProfile>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      city: typeof parsed.city === 'string' ? parsed.city : '',
      highSchool: typeof parsed.highSchool === 'string' ? parsed.highSchool : '',
      university: typeof parsed.university === 'string' ? parsed.university : '',
      primaryGoal:
        parsed.primaryGoal === 'travel-partners' ||
        parsed.primaryGoal === 'school-alumni' ||
        parsed.primaryGoal === 'discussions' ||
        parsed.primaryGoal === 'marketplace' ||
        parsed.primaryGoal === 'jobs' ||
        parsed.primaryGoal === 'dating'
          ? parsed.primaryGoal
          : 'discussions',
      travelDestinations:
        typeof parsed.travelDestinations === 'string' ? parsed.travelDestinations : '',
      travelTimeframe: typeof parsed.travelTimeframe === 'string' ? parsed.travelTimeframe : '',
      monthlyBudgetUsd:
        typeof parsed.monthlyBudgetUsd === 'number' && Number.isFinite(parsed.monthlyBudgetUsd)
          ? parsed.monthlyBudgetUsd
          : 1000,
      workStyle: typeof parsed.workStyle === 'string' ? parsed.workStyle : '',
      completedAt: typeof parsed.completedAt === 'number' ? parsed.completedAt : undefined,
    };
  } catch {
    return null;
  }
}

export function saveUserBelonging(profile: UserBelongingProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BELONGING_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSimpleModePreference(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIMPLE_MODE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveSimpleModePreference(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SIMPLE_MODE_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export interface SiteManifestItem {
  id: string;
  kind: ManifestItemKind;
  titleHe: string;
  shortDescHe: string;
  groupHe: string;
  keywords: string[];
  subsite?: SubsiteId;
  actionId?: PortalQuickActionId;
  baseRank: number;
  goalAffinity?: UserPrimaryGoal[];
}

export const PORTAL_ACTION_MANIFEST: readonly SiteManifestItem[] = [
  {
    id: 'act-new-post',
    kind: 'action',
    titleHe: 'פתיחת פוסט / דיון חדש',
    shortDescHe: 'כתוב שאלה, מודעת שותפים, מכירה או סיפור במרחב הנוכחי',
    groupHe: 'פעולות מהירות',
    keywords: ['פוסט', 'חדש', 'כתוב', 'פרסם', 'דיון', 'לפתוח', 'open post', 'new post', 'write'],
    actionId: 'new-post',
    baseRank: 100,
  },
  {
    id: 'act-my-posts',
    kind: 'action',
    titleHe: 'הפוסטים שלי · ניהול, עריכה ומחיקה',
    shortDescHe: 'כל הפוסטים שפרסמת במקום אחד עם צפיות, עריכה ומחיקה מהירה',
    groupHe: 'ניהול אישי',
    keywords: ['הפוסטים שלי', 'ערוך', 'עריכה', 'ניהול', 'מחק', 'פוסט שלי', 'edit post', 'manage'],
    actionId: 'my-posts',
    baseRank: 98,
  },
  {
    id: 'act-edit-profile',
    kind: 'action',
    titleHe: 'עריכת פרופיל, תמונה והגדרות חשבון',
    shortDescHe: 'עדכון שם, עיר, תיאור אישי, אווטאר, ערוצי YouTube ודומיינים',
    groupHe: 'ניהול אישי',
    keywords: ['פרופיל', 'עריכת פרופיל', 'חשבון', 'תמונה', 'הגדרות', 'profile', 'edit profile', 'avatar'],
    actionId: 'edit-profile',
    baseRank: 96,
  },
  {
    id: 'act-quick-setup',
    kind: 'belonging',
    titleHe: 'הגדרה מהירה ושייכות (עיר, תיכון, אוניברסיטה ומטרה)',
    shortDescHe: 'הגדר תוך 30 שניות את העיר, התיכון, האוניברסיטה והיעד שלך כדי להתאים את האתר',
    groupHe: 'השייכות שלי',
    keywords: [
      'שייכות',
      'הגדרה',
      'אונבורדינג',
      'תיכון',
      'אוניברסיטה',
      'עיר',
      'בן גוריון',
      'פתח תקווה',
      'תל אביב',
      'setup',
      'onboarding',
      'belonging',
    ],
    actionId: 'quick-setup',
    baseRank: 95,
  },
  {
    id: 'act-simple-mode',
    kind: 'tool',
    titleHe: 'החלף בין מצב פשוט למצב מלא',
    shortDescHe: 'צמצם את הפורטל ל-6 מרחבים ברורים או הצג את כל 19 הקהילות',
    groupHe: 'תצוגה',
    keywords: ['פשוט', 'מצב פשוט', 'מלא', 'סדר', 'פחות עומס', 'simple mode', 'clean'],
    actionId: 'toggle-simple-mode',
    baseRank: 90,
  },
  {
    id: 'act-open-chat',
    kind: 'action',
    titleHe: 'צ׳אט חי ושיחות וידאו ישירות',
    shortDescHe: 'פתח את חדר הצ׳אט המתאים למרחב הנוכחי וראה מי מחובר עכשיו',
    groupHe: 'תקשורת',
    keywords: ['צאט', 'צ׳אט', 'שיחה', 'וידאו', 'מצלמה', 'הודעה', 'chat', 'p2p'],
    actionId: 'open-chat',
    baseRank: 86,
  },
  {
    id: 'act-toggle-music',
    kind: 'tool',
    titleHe: 'נגן מוזיקה, סטנדאפ ו-Spotify (ממוזער ברקע)',
    shortDescHe: 'הפעל או פתח את נגן הרקע המותאם למרחב שבו אתה גולש',
    groupHe: 'מדיה',
    keywords: ['מוזיקה', 'ספוטיפיי', 'סטנדאפ', 'פודקאסט', 'שחר חסון', 'כבש', 'spotify', 'music'],
    actionId: 'toggle-music',
    baseRank: 84,
  },
  {
    id: 'act-favorites',
    kind: 'action',
    titleHe: 'הדיונים השמורים שלי (מועדפים)',
    shortDescHe: 'חזור מהר לכל פוסט שסימנת בכוכב',
    groupHe: 'ניהול אישי',
    keywords: ['מועדפים', 'שמורים', 'כוכב', 'favorites', 'saved'],
    actionId: 'open-favorites',
    baseRank: 80,
  },
];

const SUBSITE_EXTRA_KEYWORDS: Partial<Record<SubsiteId, string[]>> = {
  partners: [
    'סין',
    'וייטנאם',
    'תאילנד',
    'נוודים',
    'עבודה אונליין',
    'תקציב',
    '1000',
    'טיול',
    'שותפים',
    'china',
    'vietnam',
    'nomad',
    'travel',
  ],
  hevre: [
    'חברה',
    'חבר׳ה',
    'תיכון',
    'בן גוריון',
    'אוניברסיטה',
    'אוניברסיטת תל אביב',
    'מחזור',
    'בוגרים',
    'בית ספר',
    'school',
    'university',
    'alumni',
  ],
  forum: ['פורום', 'דיונים', 'בגרויות', 'צבא', 'רכב', 'פתח תקווה', 'קהילה'],
  marketplace: ['יד שנייה', 'קנייה', 'מכירה', 'דירה', 'נדלן', 'רכב', 'לוח'],
  jobs: ['עבודה', 'דרושים', 'הייטק', 'עבודה מרחוק', 'אונליין', 'נוער'],
  news: ['חדשות', 'מבזקים', 'טיסות', 'מניות', 'קריפטו', 'אבטחה', 'rss'],
  sector51: ['חומרה', 'מחשב', 'ksp', 'ivory', 'gpu', 'ai', 'אוזניות'],
  mekusharim: ['מקושרים', 'דילים', 'קופונים', 'אוכל', 'מעריצים'],
  schoolsux: ['סיכומים', 'בגרות', 'יומן קריאה', 'שיעורי בית'],
  stage: ['במה', 'שירה', 'סיפורים', 'כתיבה', 'ספרות'],
  dating: ['היכרויות', 'דייטים', 'זוגיות'],
  shlish: ['שליש', 'דתיים', 'מסורתי', 'שידוכים'],
  babylee: ['בייבילי', 'הורות משותפת', 'ילדים'],
  proud: ['גאווה', 'להטב', 'מסיבות'],
  nightlife: ['חיי לילה', 'מועדונים', 'מסיבות', 'צלמים'],
};

const SUBSITE_GOAL_AFFINITY: Partial<Record<SubsiteId, UserPrimaryGoal[]>> = {
  partners: ['travel-partners'],
  hevre: ['school-alumni'],
  schoolsux: ['school-alumni'],
  forum: ['discussions'],
  ask: ['discussions'],
  tips: ['discussions'],
  marketplace: ['marketplace'],
  jobs: ['jobs', 'travel-partners'],
  dating: ['dating'],
  shlish: ['dating'],
};

export const SITE_SUBSITE_MANIFEST: readonly SiteManifestItem[] = SUBSITES.map((sub, idx) => ({
  id: `sub-${sub.id}`,
  kind: 'subsite',
  titleHe: sub.shortLabelHe,
  shortDescHe: sub.descriptionHe,
  groupHe: SIMPLE_MODE_CORE_SUBSITES.includes(sub.id) ? 'מרחבים מרכזיים' : 'קהילות מתמחות',
  keywords: [
    sub.id,
    sub.shortLabelHe,
    sub.titleHe,
    ...sub.categoriesHe,
    ...(SUBSITE_EXTRA_KEYWORDS[sub.id] || []),
  ],
  subsite: sub.id,
  baseRank: SIMPLE_MODE_CORE_SUBSITES.includes(sub.id) ? 88 - idx : 64 - idx,
  goalAffinity: SUBSITE_GOAL_AFFINITY[sub.id],
}));

export const FULL_SITE_MANIFEST: readonly SiteManifestItem[] = [
  ...PORTAL_ACTION_MANIFEST,
  ...SITE_SUBSITE_MANIFEST,
];

export interface RankedManifestResult {
  item: SiteManifestItem;
  score: number;
  reasonHe?: string;
}

export function searchAndRankManifest(
  rawQuery: string,
  belonging: UserBelongingProfile | null,
  activeSubsite: SubsiteId,
): RankedManifestResult[] {
  const q = rawQuery.trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  const results: RankedManifestResult[] = [];

  for (const item of FULL_SITE_MANIFEST) {
    let score = item.baseRank;
    let reasonHe: string | undefined;

    // Personalization boost based on user belonging & goal
    if (belonging) {
      if (item.goalAffinity?.includes(belonging.primaryGoal)) {
        score += 22;
        reasonHe = 'מומלץ לפי המטרה שלך';
      }
      if (item.subsite === 'hevre' && (belonging.highSchool || belonging.university)) {
        score += 18;
        reasonHe = belonging.highSchool || belonging.university;
      }
      if (item.subsite === 'partners' && belonging.travelDestinations) {
        score += 26;
        reasonHe = `${belonging.travelDestinations} · $${belonging.monthlyBudgetUsd}/חודש`;
      }
    }

    if (item.subsite === activeSubsite) {
      score -= 8; // Slightly de-prioritize navigating to the space we're already on
    }

    if (tokens.length === 0) {
      // Empty query: float top quick actions + top personalized spaces
      if (item.kind === 'action' || item.kind === 'belonging' || (belonging && reasonHe)) {
        results.push({ item, score, reasonHe });
      }
      continue;
    }

    const haystack = `${item.titleHe} ${item.shortDescHe} ${item.keywords.join(' ')}`.toLowerCase();
    let matchedTokens = 0;
    for (const tok of tokens) {
      if (item.titleHe.toLowerCase().includes(tok)) {
        score += 45;
        matchedTokens += 1;
      } else if (haystack.includes(tok)) {
        score += 24;
        matchedTokens += 1;
      }
    }

    // Also match against the user's saved belonging strings!
    if (belonging) {
      const belongingText = `${belonging.city} ${belonging.highSchool} ${belonging.university} ${belonging.travelDestinations}`.toLowerCase();
      if (
        tokens.some((tok) => belongingText.includes(tok)) &&
        (item.subsite === 'hevre' || item.subsite === 'partners' || item.actionId === 'quick-setup')
      ) {
        score += 32;
        matchedTokens += 1;
      }
    }

    if (matchedTokens > 0) {
      results.push({ item, score, reasonHe });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

/**
 * Returns the ordered list of subsites to show in Simple Mode:
 * 6 core essentials + automatically floats personalized belonging spaces first.
 */
export function getSimpleModeSubsites(
  belonging: UserBelongingProfile | null,
  activeSubsite: SubsiteId,
): SubsiteId[] {
  const ordered: SubsiteId[] = [];
  const pushUnique = (id: SubsiteId) => {
    if (!ordered.includes(id)) ordered.push(id);
  };

  // Float the user's highest-affinity space right after forum
  pushUnique('forum');
  if (belonging?.primaryGoal === 'travel-partners' || belonging?.travelDestinations) {
    pushUnique('partners');
  }
  if (belonging?.highSchool || belonging?.university || belonging?.primaryGoal === 'school-alumni') {
    pushUnique('hevre');
  }
  if (belonging?.primaryGoal === 'jobs') pushUnique('jobs');
  if (belonging?.primaryGoal === 'dating') pushUnique('dating');
  if (belonging?.primaryGoal === 'marketplace') pushUnique('marketplace');

  for (const id of SIMPLE_MODE_CORE_SUBSITES) {
    pushUnique(id);
  }
  // Always keep the currently active subsite visible even if it's a specialty space
  pushUnique(activeSubsite);

  return ordered.slice(0, 7);
}
