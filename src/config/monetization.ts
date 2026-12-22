import type { SubsiteId } from '../types/portal';

export interface SmartPlacementSlot {
  slotId: string;
  placement: 'right-rail' | 'left-rail' | 'in-feed' | 'bottom-bar';
  subsites: SubsiteId[] | 'all';
  labelHe: string;
  titleHe: string;
  subtitleHe: string;
  ctaHe: string;
  targetUrl: string;
  affiliateTag: string;
  partnerName: string;
}

/**
 * Native community highlights & partner picks for chatfxp.com.
 * 100% first-party, organic portal cards — zero third-party ad scripts or trackers.
 */
export const SMART_PLACEMENTS: readonly SmartPlacementSlot[] = [
  {
    slotId: 'cfxp-right-cloud',
    placement: 'right-rail',
    subsites: ['forum', 'news', 'tips'],
    labelHe: 'תשתית הפורטל · Edge',
    titleHe: 'ניהול תת-דומיינים מהיר עם Cloudflare Workers',
    subtitleHe: 'חברו את תת-הדומיינים שלכם ל-chatfxp.com עם תעודת SSL אוטומטית וטעינה מיידית.',
    ctaHe: 'ללוח הדומיינים',
    targetUrl: '#cloudflare-worker',
    affiliateTag: 'portal_infra',
    partnerName: 'Cloudflare Edge',
  },
  {
    slotId: 'cfxp-right-deals',
    placement: 'right-rail',
    subsites: [
      'marketplace',
      'dating',
      'shlish',
      'babylee',
      'ask',
      'meme',
      'jobs',
      'partners',
      'nightlife',
      'proud',
      'girls',
      'stage',
      'schoolsux',
      'hevre',
      'mekusharim',
      'sector51',
    ],
    labelHe: 'בחירת הקהילה · צרכנות ופנאי',
    titleHe: 'דילים מומלצים, יד שנייה ושירותים לקהילה',
    subtitleHe: 'מודעות והמלצות אמיתיות של חברי chatfxp.com לפי האזור והתחום שבו אתם גולשים.',
    ctaHe: 'מעבר למרקטפלייס',
    targetUrl: '#subsite-marketplace',
    affiliateTag: 'portal_market',
    partnerName: 'קהילת chatfxp',
  },
  {
    slotId: 'cfxp-left-security',
    placement: 'left-rail',
    subsites: 'all',
    labelHe: 'כלי הקהילה · בטיחות ברשת',
    titleHe: 'בדיקת קישורים, DNS ואבטחת דומיינים בחינם',
    subtitleHe: 'סרקו כל קישור חשוד לפני כניסה או רכישה ישירות ממרכז החדשות והכלים של האתר.',
    ctaHe: 'בדוק קישור עכשיו',
    targetUrl: '#subsite-news',
    affiliateTag: 'portal_safety',
    partnerName: 'chatfxp Tools',
  },
];

export function getPlacementForSubsite(
  placement: SmartPlacementSlot['placement'],
  subsite: SubsiteId,
): SmartPlacementSlot {
  const exact = SMART_PLACEMENTS.find(
    (s) => s.placement === placement && Array.isArray(s.subsites) && s.subsites.includes(subsite),
  );
  if (exact) return exact;
  return (
    SMART_PLACEMENTS.find((s) => s.placement === placement) || SMART_PLACEMENTS[0]
  );
}
