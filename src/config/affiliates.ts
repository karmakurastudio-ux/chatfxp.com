import type { GlobalTravelZoneId } from './interestsAndTravel';

export type AffiliateSlot = 'passport' | 'deals' | 'digest';

export type NeedDomain =
  | 'pregnancy_baby'
  | 'self_care_affirmation'
  | 'fitness_recovery'
  | 'sleep_calm'
  | 'career_desk'
  | 'privacy_tech'
  | 'family_home'
  | 'travel_destination';

export interface SemanticAffiliateOffer {
  id: string;
  titleHe: string;
  subtitleHe: string;
  ctaHe: string;
  domain: NeedDomain;
  /** Semantic Hebrew + English terms matched strictly against recalled user needs */
  semanticTerms: readonly string[];
  /** Optional destination match — ONLY used when user explicitly selects that passport destination or mentions that trip */
  destinationCountry?: GlobalTravelZoneId;
  /** Allowed existing non-intrusive UI slots */
  slots: readonly AffiliateSlot[];
  /** Strict per-offer cooldown in hours so recommendations never feel pushy */
  cooldownHours: number;
  /**
   * Drop-in affiliate URL.
   * Replace placeholder `https://example.com/aff/...` links with live partner URLs,
   * or serve dynamically from Cloudflare `affiliates:catalog` via `/api/affiliates/match`.
   */
  url: string;
  /** Subtle transparent Hebrew partner disclosure */
  badgeHe: string;
}

export interface SemanticMatchResult {
  offer: SemanticAffiliateOffer;
  similarity: number;
  matchedReasonHe: string;
}

export const AFFILIATE_BADGE_HE = 'המלצה · שותף';

/** Minimum semantic similarity score required to surface a need-matched offer organically */
export const SEMANTIC_MATCH_THRESHOLD = 0.16;

/**
 * Local fallback mirror of Cloudflare `affiliates:catalog`.
 * Every offer is matched strictly via semantic similarity against the user's
 * actual recalled life context, milestones, and wellbeing needs — zero demographic buckets.
 */
export const AFFILIATE_CATALOG: readonly SemanticAffiliateOffer[] = [
  {
    id: 'cat-pregnancy-essentials',
    titleHe: 'סל תוספי הריון, ויטמינים ומוצרי תינוק ב-iHerb',
    subtitleHe: 'חומצה פולית, ברזל עדין ומוצרי טיפוח בטוחים במשלוח מהיר לישראל',
    ctaHe: 'לסל ההיריון והתינוק',
    domain: 'pregnancy_baby',
    semanticTerms: [
      'הריון',
      'בהריון',
      'לידה',
      'תינוק',
      'תינוקת',
      'הנקה',
      'עגלה',
      'בדיקת דופק',
      'שליש',
      'אמא',
      'הורות',
      'pregnancy',
      'baby',
      'prenatal',
    ],
    slots: ['deals', 'digest'],
    cooldownHours: 36,
    url: 'https://example.com/aff/iherb-pregnancy-baby',
    badgeHe: AFFILIATE_BADGE_HE,
  },
  {
    id: 'cat-selfcare-affirmation',
    titleHe: 'שגרת טיפוח, עור ורווחה אישית בהנחה',
    subtitleHe: 'מוצרי טיפוח נקיים, סרומים וויטמינים ליום-יום מרגיע ומעצים',
    ctaHe: 'להטבת הטיפוח',
    domain: 'self_care_affirmation',
    semanticTerms: [
      'טיפוח',
      'עור',
      'ביוטי',
      'שגרה',
      'תהליך',
      'הורמונים',
      'מעבר',
      'טרנס',
      'קוויר',
      'גאווה',
      'הרגשה טובה',
      'ביטחון עצמי',
      'skincare',
      'wellness',
      'selfcare',
    ],
    slots: ['deals', 'digest'],
    cooldownHours: 36,
    url: 'https://example.com/aff/iherb-selfcare-routine',
    badgeHe: AFFILIATE_BADGE_HE,
  },
  {
    id: 'cat-fitness-recovery',
    titleHe: 'ציוד כושר ביתי, תוספי התאוששות ונעלי ריצה',
    subtitleHe: 'מגנזיום, חלבון איכותי ואביזרי אימון מומלצים לשגרה פעילה',
    ctaHe: 'לדילי הכושר',
    domain: 'fitness_recovery',
    semanticTerms: [
      'אימון',
      'חדר כושר',
      'כושר',
      'ריצה',
      'מרתון',
      'משקולות',
      'פילאטיס',
      'יוגה',
      'הליכה',
      'שחייה',
      'תזונה',
      'חלבון',
      'gym',
      'workout',
      'fitness',
      'running',
    ],
    slots: ['deals', 'digest'],
    cooldownHours: 24,
    url: 'https://example.com/aff/fitness-recovery-gear',
    badgeHe: AFFILIATE_BADGE_HE,
  },
  {
    id: 'cat-sleep-calm',
    titleHe: 'שינה טובה יותר: מגנזיום, תה קמומיל ומסכת שינה',
    subtitleHe: 'כלים פשוטים להורדת מתח בסוף היום ולהירדמות רגועה יותר',
    ctaHe: 'לעזרי השינה',
    domain: 'sleep_calm',
    semanticTerms: [
      'שינה',
      'עייף',
      'עייפה',
      'נדודי שינה',
      'לא נרדם',
      'ער בלילה',
      'מאוחר',
      'לחוץ',
      'לחוצה',
      'מתח',
      'חרדה',
      'עומס',
      'מנוחה',
      'sleep',
      'tired',
      'insomnia',
      'calm',
    ],
    slots: ['deals', 'digest'],
    cooldownHours: 30,
    url: 'https://example.com/aff/sleep-calm-bundle',
    badgeHe: AFFILIATE_BADGE_HE,
  },
  {
    id: 'cat-career-ergonomics',
    titleHe: 'שדרוג עמדת עבודה, מסכים ואוזניות לריכוז',
    subtitleHe: 'ציוד ארגונומי, אוזניות סינון רעשים ואביזרי לפטופ ליום עבודה חד',
    ctaHe: 'לציוד העמדה',
    domain: 'career_desk',
    semanticTerms: [
      'עבודה',
      'ראיון',
      'קידום',
      'קריירה',
      'סטארטאפ',
      'פרויקט',
      'תואר',
      'לימודים',
      'מבחן',
      'פרילנס',
      'קוד',
      'משרד',
      'לפטופ',
      'career',
      'desk',
      'work',
      'study',
    ],
    slots: ['deals', 'digest'],
    cooldownHours: 24,
    url: 'https://example.com/aff/workstation-ergonomics',
    badgeHe: AFFILIATE_BADGE_HE,
  },
  {
    id: 'cat-privacy-vpn',
    titleHe: 'VPN מהיר ופרטיות גלישה ב-68% הנחה',
    subtitleHe: 'הגנה על Wi-Fi ציבורי, עבודה מרחוק וגישה מאובטחת מכל מקום',
    ctaHe: 'להטבת הפרטיות',
    domain: 'privacy_tech',
    semanticTerms: [
      'אבטחה',
      'פרטיות',
      'vpn',
      'נווד',
      'עבודה מרחוק',
      'חומרה',
      'מחשב',
      'גיימינג',
      'סטרימינג',
      'privacy',
      'security',
      'remote',
    ],
    slots: ['deals', 'digest'],
    cooldownHours: 36,
    url: 'https://example.com/aff/vpn-privacy-deal',
    badgeHe: AFFILIATE_BADGE_HE,
  },
  {
    id: 'cat-family-home',
    titleHe: 'מוצרי בית, ארגון ומשפחה במשלוח מהיר',
    subtitleHe: 'פתרונות חכמים למטבח, לבית וליום-יום המשפחתי במחיר משתלם',
    ctaHe: 'לדילים לבית',
    domain: 'family_home',
    semanticTerms: [
      'בית',
      'משפחה',
      'ילדים',
      'הורים',
      'מעבר דירה',
      'דירה',
      'שבת',
      'אירוח',
      'בישול',
      'מטבח',
      'family',
      'home',
    ],
    slots: ['deals', 'digest'],
    cooldownHours: 36,
    url: 'https://example.com/aff/family-home-essentials',
    badgeHe: AFFILIATE_BADGE_HE,
  },

  // ── EXPLICIT DESTINATION DEALS (Triggered ONLY by explicit Passport click or stated travel plan) ──
  {
    id: 'cat-travel-thailand',
    titleHe: 'השוואת טיסות ומלונות לתאילנד (בנגקוק והאיים)',
    subtitleHe: 'מוצג רק כי בחרת יעד תאילנד — השוואת טיסות, eSIM ולינה',
    ctaHe: 'לבדיקת טיסות לתאילנד',
    domain: 'travel_destination',
    destinationCountry: 'thailand',
    semanticTerms: ['תאילנד', 'בנגקוק', 'פוקט', 'קוסמוי', 'קופנגן', 'צאנג מאי', 'thailand', 'bangkok'],
    slots: ['passport', 'deals'],
    cooldownHours: 24,
    url: 'https://example.com/aff/travel-thailand',
    badgeHe: AFFILIATE_BADGE_HE,
  },
  {
    id: 'cat-travel-europe',
    titleHe: 'טיסות קצרות, מלונות ו-eSIM ליעדי אירופה',
    subtitleHe: 'ברלין, אתונה, לונדון, פראג ואמסטרדם — השוואת מחירים שקופה',
    ctaHe: 'לטיסות באירופה',
    domain: 'travel_destination',
    destinationCountry: 'europe',
    semanticTerms: ['אירופה', 'ברלין', 'אתונה', 'לונדון', 'פראג', 'אמסטרדם', 'יוון', 'איטליה', 'europe'],
    slots: ['passport', 'deals'],
    cooldownHours: 24,
    url: 'https://example.com/aff/travel-europe',
    badgeHe: AFFILIATE_BADGE_HE,
  },
  {
    id: 'cat-travel-japan',
    titleHe: 'טיסות ליפן, JR Pass וגלישת eSIM בטוקיו',
    subtitleHe: 'כל מה שצריך למסלול בטוקיו, קיוטו ואוסקה במקום אחד',
    ctaHe: 'לדילים ליפן',
    domain: 'travel_destination',
    destinationCountry: 'japan',
    semanticTerms: ['יפן', 'טוקיו', 'קיוטו', 'סיאול', 'אסיה', 'japan', 'tokyo'],
    slots: ['passport', 'deals'],
    cooldownHours: 24,
    url: 'https://example.com/aff/travel-japan',
    badgeHe: AFFILIATE_BADGE_HE,
  },
  {
    id: 'cat-travel-usa',
    titleHe: 'טיסות לארה״ב, השכרת רכב ומלונות',
    subtitleHe: 'ניו יורק, מיאמי, לוס אנג׳לס וסן פרנסיסקו',
    ctaHe: 'לטיסות לארה״ב',
    domain: 'travel_destination',
    destinationCountry: 'usa',
    semanticTerms: ['ארהב', 'ארצות הברית', 'ניו יורק', 'מיאמי', 'קליפורניה', 'usa', 'nyc'],
    slots: ['passport', 'deals'],
    cooldownHours: 24,
    url: 'https://example.com/aff/travel-usa',
    badgeHe: AFFILIATE_BADGE_HE,
  },
  {
    id: 'cat-travel-latam',
    titleHe: 'טיסות, ביטוח נסיעות וציוד לטיול בדרום אמריקה',
    subtitleHe: 'מסלולים גמישים לארגנטינה, ברזיל, פרו וקוסטה ריקה',
    ctaHe: 'לדילים לדרום אמריקה',
    domain: 'travel_destination',
    destinationCountry: 'latam',
    semanticTerms: ['דרום אמריקה', 'ארגנטינה', 'ברזיל', 'פרו', 'קוסטה ריקה', 'מקסיקו', 'טרק', 'latam'],
    slots: ['passport', 'deals'],
    cooldownHours: 24,
    url: 'https://example.com/aff/travel-latam',
    badgeHe: AFFILIATE_BADGE_HE,
  },
  {
    id: 'cat-travel-israel',
    titleHe: 'חופשות בארץ — צימרים ומלונות סופ״ש',
    subtitleHe: 'השוואת אירוח בצפון, בירושלים, בים המלח ובאילת',
    ctaHe: 'לאירוח בארץ',
    domain: 'travel_destination',
    destinationCountry: 'israel',
    semanticTerms: ['אילת', 'צימר', 'ים המלח', 'חופשה בארץ', 'סופש בצפון', 'מלון בארץ'],
    slots: ['passport', 'deals'],
    cooldownHours: 24,
    url: 'https://example.com/aff/travel-israel',
    badgeHe: AFFILIATE_BADGE_HE,
  },
] as const;

function normalizeTokens(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/["'״׳.,!?()[\]{}:;/\\-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

/**
 * Lightweight client-side semantic similarity over recalled memory keywords & summaries.
 * Mirrors the server-side vector similarity over `affiliates:catalog` until the Worker responds.
 */
export function computeSemanticNeedSimilarity(
  recalledTerms: readonly string[],
  offer: SemanticAffiliateOffer,
): { score: number; matchedKeyword: string | null } {
  if (recalledTerms.length === 0) return { score: 0, matchedKeyword: null };

  const memoryJoined = recalledTerms.join(' ').toLowerCase();
  const memoryTokens = new Set(normalizeTokens(memoryJoined));
  if (memoryTokens.size === 0) return { score: 0, matchedKeyword: null };

  let weightedHits = 0;
  let firstMatched: string | null = null;

  for (const term of offer.semanticTerms) {
    const cleanTerm = term.toLowerCase();
    if (memoryJoined.includes(cleanTerm)) {
      weightedHits += cleanTerm.includes(' ') ? 1.6 : 1.15;
      if (!firstMatched) firstMatched = term;
      continue;
    }
    const termTokens = normalizeTokens(cleanTerm);
    for (const tok of termTokens) {
      if (memoryTokens.has(tok)) {
        weightedHits += 0.75;
        if (!firstMatched) firstMatched = term;
      } else {
        // Gentle prefix stem overlap for Hebrew inflections (e.g. אימונים / אימון, הריוני / הריון)
        for (const memTok of memoryTokens) {
          if (memTok.length >= 4 && tok.length >= 4 && (memTok.startsWith(tok.slice(0, 4)) || tok.startsWith(memTok.slice(0, 4)))) {
            weightedHits += 0.45;
            if (!firstMatched) firstMatched = term;
            break;
          }
        }
      }
    }
  }

  if (weightedHits === 0) return { score: 0, matchedKeyword: null };
  const denom = Math.sqrt(offer.semanticTerms.length) * Math.sqrt(Math.max(3, Math.min(18, memoryTokens.size)));
  const score = Math.min(1, Number((weightedHits / Math.max(1.5, denom)).toFixed(3)));
  return { score, matchedKeyword: firstMatched };
}

/**
 * Match offers from `affiliates:catalog` strictly against recalled user needs + strict cooldowns.
 * Never returns demographic guesses when no actual need exists.
 */
export function matchSemanticAffiliateOffers(params: {
  slot: AffiliateSlot;
  recalledTerms: readonly string[];
  offerCooldowns: Record<string, number>;
  explicitCountry?: GlobalTravelZoneId | null;
  now?: number;
  limit?: number;
  remoteCatalog?: readonly SemanticAffiliateOffer[];
}): SemanticMatchResult[] {
  const {
    slot,
    recalledTerms,
    offerCooldowns,
    explicitCountry = null,
    now = Date.now(),
    limit = 4,
    remoteCatalog,
  } = params;

  const catalog = remoteCatalog && remoteCatalog.length > 0 ? remoteCatalog : AFFILIATE_CATALOG;
  const eligible = catalog.filter((offer) => {
    if (!offer.slots.includes(slot)) return false;
    const cooldownUntil = offerCooldowns[offer.id] || 0;
    if (cooldownUntil > now) return false;
    return true;
  });

  // Passport slot: ONLY match when the user explicitly clicked a destination in "דרכון גלובלי"
  // or actively recalled a matching travel plan (never assume Thailand flights by default!)
  if (slot === 'passport') {
    if (!explicitCountry) return [];
    const exactDest = eligible.find((o) => o.destinationCountry === explicitCountry);
    if (!exactDest) return [];
    return [
      {
        offer: exactDest,
        similarity: 0.9,
        matchedReasonHe: 'מותאם ליעד שבחרת בדרכון הגלובלי',
      },
    ];
  }

  const scored: SemanticMatchResult[] = [];
  for (const offer of eligible) {
    // Do not float travel deals in Deals/Digest unless the user actually mentioned that trip/destination
    const { score, matchedKeyword } = computeSemanticNeedSimilarity(recalledTerms, offer);
    if (score >= SEMANTIC_MATCH_THRESHOLD && matchedKeyword) {
      scored.push({
        offer,
        similarity: score,
        matchedReasonHe: `קשור למה ששיתפת (${matchedKeyword})`,
      });
    }
  }

  scored.sort((a, b) => b.similarity - a.similarity);
  return scored.slice(0, limit);
}
