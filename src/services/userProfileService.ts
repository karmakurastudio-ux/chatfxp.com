import { apiFetch } from './apiClient';
import type { SubsiteId } from '../types/portal';

export type PortalAuthProvider = 'google' | 'email_otp';

export interface DiscoveryTopicSpec {
  id: string;
  labelHe: string;
  subtitleHe: string;
  subsites: SubsiteId[];
  keywords: string[];
}

export const ONBOARDING_DISCOVERY_TOPICS: readonly DiscoveryTopicSpec[] = [
  {
    id: 'news_rss',
    labelHe: 'חדשות ו-RSS',
    subtitleHe: 'מבזקים חיים, כלכלה, ביטחון ודיווחים מהשטח',
    subsites: ['news', 'forum'],
    keywords: ['חדשות', 'מבזק', 'rss', 'כלכלה', 'עדכון'],
  },
  {
    id: 'tabloids',
    labelHe: 'צהובונים ורכילות',
    subtitleHe: 'ביצה, סלבס, טרנדים חמים וסיפורי היום',
    subsites: ['meme', 'forum', 'nightlife'],
    keywords: ['רכילות', 'סלב', 'צהובון', 'ביצה', 'ויראלי'],
  },
  {
    id: 'tech',
    labelHe: 'טכנולוגיה ו-AI',
    subtitleHe: 'בינה מלאכותית, סטארטאפים, חלל, גיימינג ו-EV',
    subsites: ['sector51', 'forum', 'jobs'],
    keywords: ['טכנולוגיה', 'ai', 'הייטק', 'קוד', 'סייבר', 'חלל', 'ev'],
  },
  {
    id: 'dj_music',
    labelHe: 'DJ ומוזיקה',
    subtitleHe: 'סטים חיים, מסיבות, ליינים והמלצות פלייליסטים',
    subsites: ['nightlife', 'stage'],
    keywords: ['dj', 'מוזיקה', 'סט', 'מסיבה', 'שיר', 'פלייליסט', 'הופעה'],
  },
  {
    id: 'torah',
    labelHe: 'שיעורי תורה ורוחניות',
    subtitleHe: 'פרשת השבוע, סידור קולי, זמני היום ושיעורים קצרים',
    subsites: ['ask', 'stage', 'forum'],
    keywords: ['תורה', 'פרשה', 'שיעור', 'שבת', 'תהילים', 'סידור', 'רוחניות'],
  },
  {
    id: 'dating_reels',
    labelHe: 'רילס ומאמני היכרויות',
    subtitleHe: 'טיפים לדייטים, זוגיות, ביטחון עצמי ורילס קצרים',
    subsites: ['dating', 'shlish', 'proud', 'ask'],
    keywords: ['דייט', 'היכרויות', 'זוגיות', 'מאמן', 'רילס', 'אהבה'],
  },
  {
    id: 'lifestyle',
    labelHe: 'לייף סטייל וטיולים',
    subtitleHe: 'תאילנד, אירופה, אוכל, יד שנייה ושותפים לטיול',
    subsites: ['partners', 'hevre', 'tips', 'marketplace', 'mekusharim'],
    keywords: ['טיול', 'תאילנד', 'לייף סטייל', 'אוכל', 'מסעדה', 'חו״ל'],
  },
] as const;

export interface PortalUserRecord {
  id: string;
  full_name: string;
  email: string;
  dob: string;
  username: string;
  alt_nickname: string;
  use_alt_nickname_default: boolean;
  auth_provider: PortalAuthProvider;
  avatar_url: string;
  created_at: string;
  updated_at: string;
  is_active: boolean;
  onboarding_completed: boolean;
  preferred_topics: string[];
  is_system_profile?: boolean;
}

export interface PortalUserProfileDraft {
  full_name: string;
  email: string;
  dob: string;
  username: string;
  alt_nickname?: string;
  use_alt_nickname_default?: boolean;
  auth_provider?: PortalAuthProvider;
  avatar_url?: string;
  preferred_topics?: string[];
  onboarding_completed?: boolean;
}

const STORAGE_PREFIX = 'chatfxp-user-record-v1:';
const PENDING_DRAFT_KEY = 'chatfxp-pending-reg-profile-v1';

function sanitizeText(value: unknown, maxLen: number): string {
  return String(value ?? '').trim().slice(0, maxLen);
}

function sanitizeDob(value: unknown): string {
  const str = String(value ?? '').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(str) ? str : '';
}

function sanitizeTopics(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const validIds = new Set(ONBOARDING_DISCOVERY_TOPICS.map((t) => t.id));
  const out: string[] = [];
  for (const item of value) {
    const clean = sanitizeText(item, 40);
    if (!clean) continue;
    if (validIds.has(clean) || clean.length >= 2) {
      if (!out.includes(clean)) out.push(clean);
    }
    if (out.length >= 10) break;
  }
  return out;
}

function normalizeRecord(raw: Partial<PortalUserRecord> & { id: string }): PortalUserRecord {
  const now = new Date().toISOString();
  const provider: PortalAuthProvider = raw.auth_provider === 'google' ? 'google' : 'email_otp';
  return {
    id: sanitizeText(raw.id, 128),
    full_name: sanitizeText(raw.full_name, 80),
    email: sanitizeText(raw.email, 160).toLowerCase(),
    dob: sanitizeDob(raw.dob),
    username: sanitizeText(raw.username, 40),
    alt_nickname: sanitizeText(raw.alt_nickname, 40),
    use_alt_nickname_default: Boolean(raw.use_alt_nickname_default),
    auth_provider: provider,
    avatar_url: sanitizeText(raw.avatar_url, 500),
    created_at: typeof raw.created_at === 'string' && raw.created_at ? raw.created_at : now,
    updated_at: typeof raw.updated_at === 'string' && raw.updated_at ? raw.updated_at : now,
    is_active: raw.is_active !== false,
    onboarding_completed: Boolean(raw.onboarding_completed),
    preferred_topics: sanitizeTopics(raw.preferred_topics),
    is_system_profile: Boolean(raw.is_system_profile),
  };
}

export function isUserProfileComplete(record: Partial<PortalUserRecord> | null | undefined): boolean {
  if (!record) return false;
  return Boolean(
    sanitizeText(record.full_name, 80).length >= 2 &&
      sanitizeText(record.email, 160).includes('@') &&
      sanitizeDob(record.dob) &&
      sanitizeText(record.username, 40).length >= 2,
  );
}

export function calculateAgeFromDob(dob: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const [y, m, d] = dob.split('-').map(Number);
  const birth = new Date(y, m - 1, d);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 125 ? age : null;
}

export function savePendingRegistrationDraft(draft: PortalUserProfileDraft | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!draft) {
      window.sessionStorage.removeItem(PENDING_DRAFT_KEY);
      return;
    }
    window.sessionStorage.setItem(PENDING_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore storage errors
  }
}

export function consumePendingRegistrationDraft(): PortalUserProfileDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_DRAFT_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(PENDING_DRAFT_KEY);
    return JSON.parse(raw) as PortalUserProfileDraft;
  } catch {
    return null;
  }
}

export function loadLocalUserProfile(uid: string): PortalUserRecord | null {
  if (typeof window === 'undefined' || !uid) return null;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PortalUserRecord>;
    return normalizeRecord({ ...parsed, id: uid });
  } catch {
    return null;
  }
}

export const ONBOARDING_FLAG_PREFIX = 'chatfxp-onboarding-v1-';

export function hasCompletedOnboardingLocal(uid: string): boolean {
  if (typeof window === 'undefined' || !uid) return false;
  try {
    if (window.localStorage.getItem(`${ONBOARDING_FLAG_PREFIX}${uid}`) === '1') {
      return true;
    }
    const local = loadLocalUserProfile(uid);
    return Boolean(local?.onboarding_completed);
  } catch {
    return false;
  }
}

export function markOnboardingCompletedLocal(uid: string): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.setItem(`${ONBOARDING_FLAG_PREFIX}${uid}`, '1');
    const existing = loadLocalUserProfile(uid);
    if (existing && !existing.onboarding_completed) {
      window.localStorage.setItem(
        `${STORAGE_PREFIX}${uid}`,
        JSON.stringify({ ...existing, onboarding_completed: true }),
      );
    }
  } catch {
    // ignore storage errors
  }
}

export function saveLocalUserProfile(record: PortalUserRecord): PortalUserRecord {
  const normalized = normalizeRecord(record);
  if (typeof window !== 'undefined' && normalized.id) {
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${normalized.id}`, JSON.stringify(normalized));
      if (normalized.onboarding_completed) {
        window.localStorage.setItem(`${ONBOARDING_FLAG_PREFIX}${normalized.id}`, '1');
      }
    } catch {
      // ignore quota errors
    }
  }
  return normalized;
}

export function deleteLocalUserProfile(uid: string): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.removeItem(`${STORAGE_PREFIX}${uid}`);
    window.localStorage.removeItem(`${ONBOARDING_FLAG_PREFIX}${uid}`);
  } catch {
    // ignore storage errors
  }
}

export async function fetchUserProfileRecord(
  uid: string,
  authToken?: string | null,
): Promise<PortalUserRecord | null> {
  const local = loadLocalUserProfile(uid);
  const localFlagDone = hasCompletedOnboardingLocal(uid);
  try {
    const headers: Record<string, string> = {};
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const res = await apiFetch('/api/users/me', { method: 'GET', headers });
    if (res.ok) {
      const data = (await res.json()) as { ok?: boolean; user?: Partial<PortalUserRecord> | null };
      if (data?.ok && data.user && (data.user.id || uid)) {
        const merged = normalizeRecord({
          ...(local || {}),
          ...data.user,
          id: data.user.id || uid,
          onboarding_completed:
            Boolean(data.user.onboarding_completed) ||
            Boolean(local?.onboarding_completed) ||
            localFlagDone,
          preferred_topics:
            Array.isArray(data.user.preferred_topics) && data.user.preferred_topics.length > 0
              ? data.user.preferred_topics
              : local?.preferred_topics || [],
        });
        return saveLocalUserProfile(merged);
      }
    }
  } catch {
    // Safe fallback to local record when Cloudflare Worker is not connected
  }
  if (local && localFlagDone && !local.onboarding_completed) {
    return saveLocalUserProfile({ ...local, onboarding_completed: true });
  }
  return local;
}

export async function upsertUserProfileRecord(
  record: Partial<PortalUserRecord> & { id: string },
  authToken?: string | null,
): Promise<PortalUserRecord> {
  const existing = loadLocalUserProfile(record.id);
  const now = new Date().toISOString();
  const next = saveLocalUserProfile(
    normalizeRecord({
      ...(existing || {}),
      ...record,
      id: record.id,
      created_at: existing?.created_at || record.created_at || now,
      updated_at: now,
      is_active: record.is_active !== false,
    }),
  );

  try {
    const headers: Record<string, string> = {};
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const res = await apiFetch('/api/users/me', {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        full_name: next.full_name,
        email: next.email,
        dob: next.dob,
        username: next.username,
        alt_nickname: next.alt_nickname,
        use_alt_nickname_default: next.use_alt_nickname_default,
        auth_provider: next.auth_provider,
        avatar_url: next.avatar_url,
        onboarding_completed: next.onboarding_completed,
        preferred_topics: next.preferred_topics,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { ok?: boolean; user?: Partial<PortalUserRecord> };
      if (data?.ok && data.user) {
        return saveLocalUserProfile(
          normalizeRecord({
            ...next,
            ...data.user,
            id: next.id,
            onboarding_completed: next.onboarding_completed || Boolean(data.user.onboarding_completed),
            preferred_topics: next.preferred_topics.length > 0
              ? next.preferred_topics
              : data.user.preferred_topics || [],
          }),
        );
      }
    }
  } catch {
    // Safe local persistence fallback when backend worker is unavailable
  }

  return next;
}

export async function deleteUserProfileAccount(
  uid: string,
  authToken?: string | null,
): Promise<{ ok: boolean }> {
  try {
    const headers: Record<string, string> = {};
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    await apiFetch('/api/users/me', { method: 'DELETE', headers });
  } catch {
    // Best-effort remote deletion; always clear local state below
  }
  deleteLocalUserProfile(uid);
  savePendingRegistrationDraft(null);
  return { ok: true };
}
