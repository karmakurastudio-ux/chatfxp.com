/**
 * Client-side Growth, Sharing, Invite Attribution & Retention Helpers (chatfxp.com)
 * Privacy-first: zero third-party cookies, zero PII in anonymous funnel events.
 */

import {
  PUBLIC_INTEREST_IDS,
  isSafePublicGrowthPath,
  sanitizePublicGrowthPath,
  type PublicInterestId,
} from '../data/publicGrowthCatalog.ts';

const STORAGE_SESSION_KEY = 'cfxp_growth_session_id';
const STORAGE_INTERESTS_KEY = 'cfxp_growth_interests_v1';
const STORAGE_INVITE_KEY = 'cfxp_pending_invite_code';
const STORAGE_RETURN_KEY = 'cfxp_pending_auth_return';
const STORAGE_SIGNUP_AT_KEY = 'cfxp_member_signup_at';
const STORAGE_FIRST_POST_DONE_KEY = 'cfxp_first_post_recorded';
const STORAGE_RETURN_D7_DAY_KEY = 'cfxp_return_d7_recorded_day';
const STORAGE_REPLY_ALERTS_KEY = 'cfxp_optin_reply_alerts';
const STORAGE_WEEKLY_DIGEST_KEY = 'cfxp_optin_weekly_digest';
const STORAGE_SUBSCRIBED_THREADS_KEY = 'cfxp_subscribed_threads';

export type GrowthEventType =
  | 'visit'
  | 'signup'
  | 'first_post'
  | 'return_d7'
  | 'invite_created'
  | 'invite_opened'
  | 'invite_converted';

export interface PendingAuthReturn {
  returnPath: string;
  pendingAction?: 'reply' | 'follow' | 'message' | 'vote' | 'post';
  inviteCode?: string;
}

function safeLocalStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function safeSessionStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

export function getOrCreateSessionKey(): string {
  const store = safeLocalStorage();
  if (!store) return 'anon';
  let existing = store.getItem(STORAGE_SESSION_KEY);
  if (existing && /^[a-zA-Z0-9_-]{8,48}$/.test(existing)) return existing;
  existing = `s_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`;
  store.setItem(STORAGE_SESSION_KEY, existing);
  return existing;
}

function detectSourceBucket(): 'organic' | 'whatsapp' | 'invite' | 'direct' {
  if (typeof window === 'undefined') return 'direct';
  const params = new URLSearchParams(window.location.search);
  if (params.get('inv')) return 'invite';
  const utm = (params.get('utm_source') || '').toLowerCase();
  if (utm.includes('whatsapp') || utm === 'wa') return 'whatsapp';
  const ref = (document.referrer || '').toLowerCase();
  if (ref.includes('whatsapp') || ref.includes('wa.me')) return 'whatsapp';
  if (
    ref.includes('google.') ||
    ref.includes('bing.') ||
    ref.includes('duckduckgo.') ||
    ref.includes('yahoo.')
  ) {
    return 'organic';
  }
  return 'direct';
}

function detectDeviceClass(): 'mobile' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  return window.innerWidth <= 768 ? 'mobile' : 'desktop';
}

export function recordGrowthEvent(
  eventType: GrowthEventType,
  opts?: { landingPath?: string; inviteCode?: string },
): void {
  if (typeof window === 'undefined') return;
  const landingPath = sanitizePublicGrowthPath(opts?.landingPath ?? window.location.pathname);
  const payload = {
    eventType,
    sessionKey: getOrCreateSessionKey(),
    landingPath,
    sourceBucket: opts?.inviteCode ? 'invite' : detectSourceBucket(),
    deviceClass: detectDeviceClass(),
    ...(opts?.inviteCode ? { inviteCode: opts.inviteCode.slice(0, 32) } : {}),
  };

  try {
    void fetch('/api/growth/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // non-blocking analytics
  }
}

export function loadSelectedInterests(): PublicInterestId[] {
  const store = safeLocalStorage();
  if (!store) return [];
  try {
    const raw = store.getItem(STORAGE_INTERESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is PublicInterestId => typeof x === 'string' && PUBLIC_INTEREST_IDS.has(x))
      .slice(0, 3);
  } catch {
    return [];
  }
}

export function saveSelectedInterests(interests: readonly PublicInterestId[]): PublicInterestId[] {
  const clean = Array.from(
    new Set(interests.filter((x): x is PublicInterestId => PUBLIC_INTEREST_IDS.has(x))),
  ).slice(0, 3);
  const store = safeLocalStorage();
  if (store) {
    store.setItem(STORAGE_INTERESTS_KEY, JSON.stringify(clean));
  }
  return clean;
}

export function savePendingInviteCode(code: string): void {
  const trimmed = code.trim();
  if (!/^inv_[a-zA-Z0-9]{4,24}$/.test(trimmed)) return;
  safeSessionStorage()?.setItem(STORAGE_INVITE_KEY, trimmed);
  safeLocalStorage()?.setItem(STORAGE_INVITE_KEY, trimmed);
}

export function readPendingInviteCode(): string | null {
  const raw =
    safeSessionStorage()?.getItem(STORAGE_INVITE_KEY) ||
    safeLocalStorage()?.getItem(STORAGE_INVITE_KEY) ||
    '';
  return /^inv_[a-zA-Z0-9]{4,24}$/.test(raw) ? raw : null;
}

export function clearPendingInviteCode(): void {
  safeSessionStorage()?.removeItem(STORAGE_INVITE_KEY);
  safeLocalStorage()?.removeItem(STORAGE_INVITE_KEY);
}

export function savePendingAuthReturn(info: PendingAuthReturn): void {
  if (!isSafePublicGrowthPath(info.returnPath)) return;
  const payload: PendingAuthReturn = {
    returnPath: info.returnPath,
    ...(info.pendingAction ? { pendingAction: info.pendingAction } : {}),
    ...(info.inviteCode ? { inviteCode: info.inviteCode } : {}),
  };
  safeSessionStorage()?.setItem(STORAGE_RETURN_KEY, JSON.stringify(payload));
}

export function consumePendingAuthReturn(): PendingAuthReturn | null {
  const store = safeSessionStorage();
  if (!store) return null;
  const raw = store.getItem(STORAGE_RETURN_KEY);
  if (!raw) return null;
  store.removeItem(STORAGE_RETURN_KEY);
  try {
    const parsed = JSON.parse(raw) as Partial<PendingAuthReturn>;
    if (!isSafePublicGrowthPath(parsed.returnPath)) return null;
    return {
      returnPath: parsed.returnPath!,
      pendingAction: parsed.pendingAction,
      inviteCode: parsed.inviteCode,
    };
  } catch {
    return null;
  }
}

export function recordSignupAndInviteConversion(landingPath?: string): void {
  const store = safeLocalStorage();
  if (store && !store.getItem(STORAGE_SIGNUP_AT_KEY)) {
    store.setItem(STORAGE_SIGNUP_AT_KEY, new Date().toISOString());
  }
  const inviteCode = readPendingInviteCode();
  recordGrowthEvent('signup', {
    landingPath: sanitizePublicGrowthPath(landingPath ?? (typeof window !== 'undefined' ? window.location.pathname : '/')),
    inviteCode: inviteCode ?? undefined,
  });
  if (inviteCode) {
    recordGrowthEvent('invite_converted', { landingPath, inviteCode });
    void fetch(`/api/invites/${encodeURIComponent(inviteCode)}/convert`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
    }).catch(() => undefined);
    clearPendingInviteCode();
  }
}

export function recordFirstPostIfNeeded(): void {
  const store = safeLocalStorage();
  if (!store) return;
  if (store.getItem(STORAGE_FIRST_POST_DONE_KEY) === '1') return;
  store.setItem(STORAGE_FIRST_POST_DONE_KEY, '1');
  recordGrowthEvent('first_post');
}

export function checkAndRecordDay7Return(): void {
  const store = safeLocalStorage();
  if (!store) return;
  const signupIso = store.getItem(STORAGE_SIGNUP_AT_KEY);
  if (!signupIso) return;
  const signupMs = Date.parse(signupIso);
  if (!Number.isFinite(signupMs)) return;
  const daysElapsed = (Date.now() - signupMs) / (24 * 60 * 60 * 1000);
  if (daysElapsed < 7) return;
  const todayKey = new Date().toISOString().slice(0, 10);
  if (store.getItem(STORAGE_RETURN_D7_DAY_KEY) === todayKey) return;
  store.setItem(STORAGE_RETURN_D7_DAY_KEY, todayKey);
  recordGrowthEvent('return_d7');
}

export function loadReturningPreferences(): {
  replyAlerts: boolean;
  weeklyDigest: boolean;
  subscribedThreads: string[];
} {
  const store = safeLocalStorage();
  if (!store) return { replyAlerts: false, weeklyDigest: false, subscribedThreads: [] };
  let subscribedThreads: string[] = [];
  try {
    const raw = JSON.parse(store.getItem(STORAGE_SUBSCRIBED_THREADS_KEY) || '[]');
    if (Array.isArray(raw)) {
      subscribedThreads = raw.filter((s): s is string => typeof s === 'string').slice(0, 50);
    }
  } catch {
    subscribedThreads = [];
  }
  return {
    replyAlerts: store.getItem(STORAGE_REPLY_ALERTS_KEY) === '1',
    weeklyDigest: store.getItem(STORAGE_WEEKLY_DIGEST_KEY) === '1',
    subscribedThreads,
  };
}

export function saveReturningPreferences(next: {
  replyAlerts?: boolean;
  weeklyDigest?: boolean;
  subscribedThreads?: string[];
}): void {
  const store = safeLocalStorage();
  if (!store) return;
  if (typeof next.replyAlerts === 'boolean') {
    store.setItem(STORAGE_REPLY_ALERTS_KEY, next.replyAlerts ? '1' : '0');
  }
  if (typeof next.weeklyDigest === 'boolean') {
    store.setItem(STORAGE_WEEKLY_DIGEST_KEY, next.weeklyDigest ? '1' : '0');
  }
  if (Array.isArray(next.subscribedThreads)) {
    store.setItem(
      STORAGE_SUBSCRIBED_THREADS_KEY,
      JSON.stringify(Array.from(new Set(next.subscribedThreads)).slice(0, 50)),
    );
  }
}

export async function createFriendInviteLink(
  targetPath: string,
  creatorUid?: string,
): Promise<{ code: string; url: string; targetPath: string }> {
  const safeTarget = sanitizePublicGrowthPath(targetPath);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://chatfxp.com';
  try {
    const res = await fetch('/api/invites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetPath: safeTarget, creatorUid: creatorUid || undefined }),
    });
    if (res.ok) {
      const data = (await res.json()) as { ok?: boolean; code?: string; url?: string; targetPath?: string };
      if (data.ok && data.code) {
        recordGrowthEvent('invite_created', { landingPath: safeTarget, inviteCode: data.code });
        return {
          code: data.code,
          targetPath: data.targetPath || safeTarget,
          url: `${origin}${data.targetPath || safeTarget}${safeTarget.includes('?') ? '&' : '?'}inv=${encodeURIComponent(data.code)}`,
        };
      }
    }
  } catch {
    // offline fallback
  }
  const fallbackCode = `inv_${Math.random().toString(36).slice(2, 10)}`;
  recordGrowthEvent('invite_created', { landingPath: safeTarget, inviteCode: fallbackCode });
  return {
    code: fallbackCode,
    targetPath: safeTarget,
    url: `${origin}${safeTarget}${safeTarget.includes('?') ? '&' : '?'}inv=${fallbackCode}`,
  };
}

export function buildWhatsAppShareUrl(titleHe: string, url: string): string {
  const text = `${titleHe}\n${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
