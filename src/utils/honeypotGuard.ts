/**
 * Lightweight client-side anti-scraper honeypot guard for chatfxp.com.
 * - Detects hidden honeypot route hits (disallowed in robots.txt) and hidden form trap fields.
 * - Applies a harmless client-side cooldown/flag without affecting normal users or compliant crawlers.
 */

const STORAGE_KEY = 'cfxp_hp_guard_v1';
const COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes harmless client-side sandbox cooldown

export const HONEYPOT_ROUTES = [
  '/_portal-archive-index',
  '/internal-crawler-trap',
] as const;

export interface HoneypotGuardRecord {
  hits: number;
  lastHitAt: number;
  cooldownUntil: number;
  reasons: string[];
}

export function isHoneypotPath(pathname: string): boolean {
  const normalized = (pathname || '/').split('?')[0].replace(/\/+$/, '') || '/';
  return HONEYPOT_ROUTES.some(
    (route) => normalized === route || normalized.startsWith(`${route}/`),
  );
}

export function readHoneypotRecord(): HoneypotGuardRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<HoneypotGuardRecord>;
    if (typeof parsed.hits !== 'number' || typeof parsed.cooldownUntil !== 'number') {
      return null;
    }
    return {
      hits: parsed.hits,
      lastHitAt: typeof parsed.lastHitAt === 'number' ? parsed.lastHitAt : Date.now(),
      cooldownUntil: parsed.cooldownUntil,
      reasons: Array.isArray(parsed.reasons) ? parsed.reasons.slice(0, 8) : [],
    };
  } catch {
    return null;
  }
}

export function recordHoneypotHit(
  reason: 'hidden_route' | 'hidden_form_field',
  detail?: string,
): HoneypotGuardRecord {
  const now = Date.now();
  const prev = readHoneypotRecord();
  const entryLabel = detail ? `${reason}:${detail}` : reason;
  const next: HoneypotGuardRecord = {
    hits: (prev?.hits ?? 0) + 1,
    lastHitAt: now,
    cooldownUntil: now + COOLDOWN_MS,
    reasons: [...(prev?.reasons ?? []), entryLabel].slice(-8),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors in private/restricted browsers
    }
  }
  return next;
}

export function isHoneypotRateLimited(): boolean {
  const rec = readHoneypotRecord();
  if (!rec) return false;
  return Date.now() < rec.cooldownUntil;
}

export function getHoneypotCooldownSeconds(): number {
  const rec = readHoneypotRecord();
  if (!rec) return 0;
  return Math.max(0, Math.ceil((rec.cooldownUntil - Date.now()) / 1000));
}
