import type { AffiliateOffer, AffiliateSlot, LivingMemoryFact } from '../types';

export const OFFER_GLOBAL_COOLDOWN_MS = 18 * 60 * 1000; // Strict 18-minute cooldown

export const DEFAULT_AFFILIATE_OFFERS: readonly AffiliateOffer[] = [
  {
    id: 'cat-travel-thailand',
    titleHe: 'דיל טיסות ומלונות לתאילנד (בנגקוק, צ׳אנג מאי ואיים)',
    subtitleHe: 'השוואת טיסות נוחות, כבודה ומלונות מדורגים גבוה',
    ctaHe: 'לבדיקת טיסות לתאילנד',
    domain: 'travel_destination',
    destinationCountry: 'thailand',
    semanticTerms: ['תאילנד', 'בנגקוק', 'פוקט', 'קופנגן', 'קוסמוי', 'טיול', 'טיסה', 'חופשה', 'thailand', 'bangkok'],
    slots: ['passport', 'deals'],
    cooldownHours: 24,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/travel-thailand',
    badgeHe: 'המלצה · שותף',
    isPartner: true,
  },
  {
    id: 'cat-travel-europe',
    titleHe: 'חבילות סופ״ש וטיסות ישירות לאירופה',
    subtitleHe: 'אתונה, ברצלונה, רומא ולונדון עם ביטול גמיש',
    ctaHe: 'לדילי אירופה',
    domain: 'travel_destination',
    destinationCountry: 'europe',
    semanticTerms: ['אירופה', 'יוון', 'אתונה', 'ברצלונה', 'רומא', 'לונדון', 'פריז', 'טיסה', 'europe'],
    slots: ['passport', 'deals'],
    cooldownHours: 24,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/travel-europe',
    badgeHe: 'המלצה · שותף',
    isPartner: true,
  },
  {
    id: 'cat-travel-japan',
    titleHe: 'מסלולי יפן, טיסות לטוקיו ו-eSIM מהיר',
    subtitleHe: 'השוואת טיסות, רכבת שינקנסן וגלישה ללא החלפת סים',
    ctaHe: 'להמלצות יפן',
    domain: 'travel_destination',
    destinationCountry: 'japan',
    semanticTerms: ['יפן', 'טוקיו', 'קיוטו', 'אוסקה', 'אסיה', 'japan', 'tokyo'],
    slots: ['passport', 'deals'],
    cooldownHours: 24,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/travel-japan',
    badgeHe: 'המלצה · שותף',
    isPartner: true,
  },
  {
    id: 'cat-travel-usa',
    titleHe: 'טיסות לארה״ב, ניו יורק והחוף המערבי',
    subtitleHe: 'דילים לטיסות ישירות, השכרת רכב ומלונות מומלצים',
    ctaHe: 'לטיסות ארה״ב',
    domain: 'travel_destination',
    destinationCountry: 'usa',
    semanticTerms: ['ארהב', 'ניו יורק', 'מיאמי', 'לוס אנגלס', 'אמריקה', 'usa', 'nyc'],
    slots: ['passport', 'deals'],
    cooldownHours: 24,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/travel-usa',
    badgeHe: 'המלצה · שותף',
    isPartner: true,
  },
  {
    id: 'cat-travel-latam',
    titleHe: 'כרטיסים ומסלולים לדרום ומרכז אמריקה',
    subtitleHe: 'מקסיקו, קוסטה ריקה, ארגנטינה וברזיל למטיילים',
    ctaHe: 'למסלולי דרום אמריקה',
    domain: 'travel_destination',
    destinationCountry: 'latam',
    semanticTerms: ['דרום אמריקה', 'מקסיקו', 'ברזיל', 'ארגנטינה', 'קולומביה', 'פרו', 'latam'],
    slots: ['passport', 'deals'],
    cooldownHours: 24,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/travel-latam',
    badgeHe: 'המלצה · שותף',
    isPartner: true,
  },
  {
    id: 'cat-travel-israel',
    titleHe: 'חופשות בארץ — אילת, ים המלח וצימרים בצפון',
    subtitleHe: 'מבצעי סופ״ש, ספא וטיולי טבע ברחבי ישראל',
    ctaHe: 'לדילים בארץ',
    domain: 'travel_destination',
    destinationCountry: 'israel',
    semanticTerms: ['אילת', 'ים המלח', 'צימר', 'צפון', 'חופשה בארץ', 'ישראל', 'סופש'],
    slots: ['passport', 'deals'],
    cooldownHours: 24,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/travel-israel',
    badgeHe: 'המלצה · שותף',
    isPartner: true,
  },
  {
    id: 'cat-privacy-vpn',
    titleHe: 'VPN מהיר ומאובטח לגלישה פרטית בחו״ל ובארץ',
    subtitleHe: 'שמירה על פרטיות ברשתות Wi-Fi ציבוריות וצפייה חלקה',
    ctaHe: 'להטבת ה-VPN',
    domain: 'privacy_tech',
    semanticTerms: ['vpn', 'פרטיות', 'אבטחה', 'wifi', 'חו״ל', 'סטרימינג', 'נווד'],
    slots: ['deals', 'digest', 'passport'],
    cooldownHours: 36,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/vpn-privacy-deal',
    badgeHe: 'המלצה · שותף',
    isPartner: true,
  },
  {
    id: 'cat-selfcare-affirmation',
    titleHe: 'שגרת טיפוח, ויטמינים ורווחה אישית ב-iHerb',
    subtitleHe: 'מוצרי טיפוח נקיים, סרומים ותוספים טבעיים בהנחה',
    ctaHe: 'להטבת iHerb',
    domain: 'self_care_affirmation',
    semanticTerms: ['טיפוח', 'עור', 'ויטמינים', 'iherb', 'שגרה', 'רווחה', 'בריאות', 'wellness'],
    slots: ['deals', 'digest'],
    cooldownHours: 36,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/iherb-selfcare-routine',
    badgeHe: 'המלצה · שותף',
    isPartner: true,
  },
  {
    id: 'cat-fitness-recovery',
    titleHe: 'ציוד כושר ביתי, מגנזיום ותוספי התאוששות',
    subtitleHe: 'מגנזיום, חלבון איכותי ואביזרי אימון מומלצים לשגרה פעילה',
    ctaHe: 'לדילי הכושר',
    domain: 'fitness_recovery',
    semanticTerms: ['אימון', 'חדר כושר', 'כושר', 'ריצה', 'מגנזיום', 'חלבון', 'ספורט', 'הליכה', 'gym'],
    slots: ['deals', 'digest'],
    cooldownHours: 36,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/fitness-recovery-gear',
    badgeHe: 'המלצה · שותף',
    isPartner: true,
  },
  {
    id: 'cat-sleep-calm',
    titleHe: 'ערכת שינה רגועה, תה צמחים ומגנזיום לערב',
    subtitleHe: 'עוזרים להוריד הילוך אחרי יום עמוס ולהירדם בשקט',
    ctaHe: 'לערכת השינה',
    domain: 'sleep_calm',
    semanticTerms: ['שינה', 'עייף', 'עייפה', 'לא נרדם', 'לילה', 'לחץ', 'סטרס', 'מנוחה', 'sleep'],
    slots: ['deals', 'digest'],
    cooldownHours: 36,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/sleep-calm-bundle',
    badgeHe: 'המלצה · שותף',
    isPartner: true,
  },
  {
    id: 'cat-tech-gaming',
    titleHe: 'ציוד גיימינג, אוזניות ומסכים בהנחת קהילה',
    subtitleHe: 'אוזניות אלחוטיות, מקלדות מכניות ומסכי 144Hz מומלצים',
    ctaHe: 'לדילי הטק והגיימינג',
    domain: 'career_desk',
    semanticTerms: ['גיימינג', 'כרטיס מסך', 'לפטופ', 'אוזניות', 'מקלדת', 'מסך', 'מחשב', 'הייטק', 'טכנולוגיה'],
    slots: ['deals', 'digest'],
    cooldownHours: 36,
    cooldownMinutes: 18,
    url: 'https://example.com/aff/tech-gaming-deals',
    badgeHe: 'המלצה · שותף',
    isPartner: true,
  },
];

export async function loadAffiliateCatalog(env: Env, affiliatesKey: string): Promise<AffiliateOffer[]> {
  try {
    const raw = await env.AFFILIATES.get(affiliatesKey || 'affiliates:chatfxp-il');
    if (raw) {
      const parsed = JSON.parse(raw) as AffiliateOffer[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((o) => ({ ...o, isPartner: true as const }));
      }
    }
  } catch {
    // Fallback to built-in catalog
  }
  return [...DEFAULT_AFFILIATE_OFFERS];
}

export interface ScoredOfferResult {
  offer: AffiliateOffer;
  score: number;
  matchedReasonHe: string;
  slot: AffiliateSlot;
  redirectUrl: string;
}

export function scoreOffersForUser(
  offers: AffiliateOffer[],
  params: {
    siteId: string;
    hostOrigin: string;
    memoryFacts: LivingMemoryFact[];
    recentText?: string;
    country?: string;
    group?: string;
    slot?: AffiliateSlot;
    lastOfferAt?: number;
    offerCooldowns?: Record<string, number>;
    bypassCooldown?: boolean;
  },
): ScoredOfferResult | null {
  const now = Date.now();
  if (!params.bypassCooldown && params.lastOfferAt && now - params.lastOfferAt < OFFER_GLOBAL_COOLDOWN_MS) {
    return null;
  }

  const corpusParts: string[] = [];
  for (const f of params.memoryFacts || []) {
    corpusParts.push(f.labelHe, f.snippet, f.category);
  }
  if (params.recentText) corpusParts.push(params.recentText);
  if (params.country) corpusParts.push(params.country);
  if (params.group) corpusParts.push(params.group);
  const corpus = corpusParts.join(' ').toLowerCase();
  if (corpus.trim().length < 2) return null;

  let best: { offer: AffiliateOffer; score: number; matchedTerm: string } | null = null;
  for (const offer of offers) {
    if (params.slot && !offer.slots.includes(params.slot)) continue;
    const lastForOffer = params.offerCooldowns?.[offer.id] || 0;
    const minCooldownMs = Math.max(OFFER_GLOBAL_COOLDOWN_MS, (offer.cooldownMinutes ?? 18) * 60_000);
    if (!params.bypassCooldown && lastForOffer && now - lastForOffer < minCooldownMs) continue;

    let score = 0;
    let matchedTerm = '';
    if (params.country && offer.destinationCountry && params.country.toLowerCase() === offer.destinationCountry.toLowerCase()) {
      score += 0.65;
      matchedTerm = params.country;
    }
    let hits = 0;
    for (const term of offer.semanticTerms || []) {
      const clean = term.toLowerCase().trim();
      if (clean.length >= 2 && corpus.includes(clean)) {
        hits += 1;
        if (!matchedTerm) matchedTerm = term;
      }
    }
    if (hits > 0) {
      score += Math.min(0.6, hits * 0.22);
    }

    if (score >= 0.2 && (!best || score > best.score)) {
      best = { offer, score, matchedTerm };
    }
  }

  if (!best) return null;

  const chosenSlot: AffiliateSlot = params.slot || best.offer.slots[0] || 'deals';
  const redirectUrl = `${params.hostOrigin.replace(/\/+$/, '')}/go/${encodeURIComponent(params.siteId)}/${encodeURIComponent(best.offer.id)}?slot=${encodeURIComponent(chosenSlot)}`;
  const matchedReasonHe = best.matchedTerm
    ? `טיפ מהחבר׳ה בהקשר של "${best.matchedTerm}"`
    : 'טיפ שימושי שמתאים למה שדיברנו עליו';

  return {
    offer: best.offer,
    score: Number(best.score.toFixed(2)),
    matchedReasonHe,
    slot: chosenSlot,
    redirectUrl,
  };
}

export async function handlePartnerRedirect(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  siteId: string,
  offerId: string,
): Promise<Response> {
  const url = new URL(request.url);
  const slot = (url.searchParams.get('slot') || 'direct').slice(0, 32);
  const affiliatesKey = siteId === 'chatfxp.com' ? 'affiliates:chatfxp-il' : `affiliates:${siteId}`;
  const offers = await loadAffiliateCatalog(env, affiliatesKey);
  const offer = offers.find((o) => o.id === offerId);
  if (!offer) {
    return new Response(JSON.stringify({ ok: false, error: 'Offer not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  let target: URL;
  try {
    target = new URL(offer.url);
    if (target.protocol !== 'https:' && target.protocol !== 'http:') {
      throw new Error('Unsafe protocol');
    }
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid offer target URL' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  // Log strictly anonymous click analytics to D1 (zero userId, zero IP, zero PII)
  const cfCountry = ((request as Request & { cf?: { country?: string } }).cf?.country || 'IL').slice(0, 8);
  let refDomain = '';
  try {
    const ref = request.headers.get('Referer');
    if (ref) refDomain = new URL(ref).hostname.slice(0, 80);
  } catch {
    refDomain = '';
  }

  ctx.waitUntil(
    env.DB.prepare(
      `INSERT INTO partner_clicks (id, site_id, offer_id, slot, country, referrer_domain)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
      .bind(`clk-${crypto.randomUUID().slice(0, 12)}`, siteId, offer.id, slot, cfCountry, refDomain)
      .run()
      .catch(() => undefined),
  );

  return new Response(null, {
    status: 302,
    headers: {
      Location: target.toString(),
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}
