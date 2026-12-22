import { doc, increment, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import type { AbExperiment, UserPrivacyConsent } from '../types/portal';

const COOKIE_NAME = 'cfxp_exp_v1';
const IMPRESSION_SESSION_SET = new Set<string>();

type VariantLetter = 'A' | 'B';

function readCookieMap(): Record<string, VariantLetter> {
  if (typeof document === 'undefined') return {};
  try {
    const match = document.cookie
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${COOKIE_NAME}=`));
    if (!match) return {};
    const raw = decodeURIComponent(match.slice(COOKIE_NAME.length + 1));
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, VariantLetter> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v === 'A' || v === 'B') clean[k] = v;
    }
    return clean;
  } catch {
    return {};
  }
}

function writeCookieMap(map: Record<string, VariantLetter>): void {
  if (typeof document === 'undefined') return;
  try {
    const maxAgeSeconds = 60 * 60 * 24 * 60; // 60 days first-party cookie
    const encoded = encodeURIComponent(JSON.stringify(map));
    const secureFlag = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${COOKIE_NAME}=${encoded}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secureFlag}`;
  } catch {
    // Ignore cookie write errors in restricted iframes
  }
}

export function clearFirstPartyExperimentCookies(): void {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = `${COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;
  } catch {
    // Ignore
  }
}

/**
 * Assigns a deterministic first-party cookie variation (A or B) for an active experiment.
 * Strictly respects the user's "הנתונים שלי" analytics/personalization consent toggle.
 * When consent is disabled, defaults cleanly to Variant A without writing any analytics cookie.
 */
export function getAssignedVariant(
  experimentKey: string,
  consent: Pick<UserPrivacyConsent, 'analyticsPersonalization'>,
): VariantLetter {
  if (!consent.analyticsPersonalization) {
    return 'A';
  }
  const existing = readCookieMap();
  if (existing[experimentKey] === 'A' || existing[experimentKey] === 'B') {
    return existing[experimentKey];
  }
  const assigned: VariantLetter = Math.random() < 0.5 ? 'A' : 'B';
  writeCookieMap({ ...existing, [experimentKey]: assigned });
  return assigned;
}

/**
 * Records a consent-aware first-party impression, click, or conversion in Firestore.
 */
export async function recordExperimentMetric(
  experiment: AbExperiment,
  variant: VariantLetter,
  metric: 'impression' | 'click' | 'conversion',
  consent: Pick<UserPrivacyConsent, 'analyticsPersonalization'>,
): Promise<void> {
  if (!consent.analyticsPersonalization || !experiment.isActive) return;

  if (metric === 'impression') {
    const key = `${experiment.id}:${variant}`;
    if (IMPRESSION_SESSION_SET.has(key)) return;
    IMPRESSION_SESSION_SET.add(key);
  }

  const fieldMap: Record<typeof metric, keyof AbExperiment> = {
    impression: variant === 'A' ? 'impressionsA' : 'impressionsB',
    click: variant === 'A' ? 'clicksA' : 'clicksB',
    conversion: variant === 'A' ? 'conversionsA' : 'conversionsB',
  };

  try {
    await updateDoc(doc(db, 'abExperiments', experiment.id), {
      [fieldMap[metric]]: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Silent fail on network/offline or signed-out strict write policies
  }
}
