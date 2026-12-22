import { SYSTEM_SIMULATED_PROFILES_50 } from '../data/systemProfiles50';
import type { PublicProfile } from '../types/portal';

/**
 * Shared localStorage keys & live sync event for Friends, Flowers, and 3D Pet Bonds.
 */
export const FRIENDS_STORAGE_KEY = 'chatfxp-friends-v1';
export const EXTRA_FLOWERS_KEY = 'chatfxp-profile-flowers-v1';
export const ANIMAL_BOND_STORAGE_KEY = 'chatfxp-nano-animals-bond-v1';
export const SOCIAL_STORAGE_EVENT = 'chatfxp-social-storage-updated';

export function emitSocialStorageUpdate(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(SOCIAL_STORAGE_EVENT));
  } catch {
    /* ignore */
  }
}

export function loadFriendUids(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FRIENDS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function saveFriendUids(uids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(Array.from(new Set(uids))));
    emitSocialStorageUpdate();
  } catch {
    /* ignore */
  }
}

export function loadExtraFlowersMap(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(EXTRA_FLOWERS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function saveExtraFlowersMap(map: Record<string, number>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(EXTRA_FLOWERS_KEY, JSON.stringify(map));
    emitSocialStorageUpdate();
  } catch {
    /* ignore */
  }
}

export function loadAnimalBondsMap(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ANIMAL_BOND_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

/**
 * Resolves any member reference (from Posts, Comments, Chat, Reels, or Search)
 * into a full PublicProfile suitable for ProfilePeekDrawer.
 */
export function resolvePublicProfileForPeek(
  params: {
    uid?: string | null;
    displayName?: string | null;
    avatarUrl?: string | null;
    city?: string | null;
  },
  extraMembers: readonly PublicProfile[] = [],
): PublicProfile | null {
  const uid = (params.uid || '').trim();
  const displayName = (params.displayName || '').trim();
  if (!uid && !displayName) return null;

  const pool = extraMembers.length > 0
    ? [...extraMembers, ...SYSTEM_SIMULATED_PROFILES_50]
    : SYSTEM_SIMULATED_PROFILES_50;

  if (uid) {
    const byUid = pool.find((p) => p.uid === uid);
    if (byUid) return byUid;
  }

  if (displayName) {
    const lowerName = displayName.toLowerCase();
    const byName = pool.find(
      (p) =>
        p.displayName.toLowerCase() === lowerName ||
        p.handle.toLowerCase() === lowerName.replace(/^@/, ''),
    );
    if (byName) return byName;
  }

  const fallbackUid = uid || `member-${displayName.replace(/\s+/g, '-').toLowerCase()}`;
  const cleanHandle = (displayName || 'member')
    .replace(/[^\w\u0590-\u05ff]/g, '')
    .toLowerCase()
    .slice(0, 18) || 'member';

  return {
    uid: fallbackUid,
    displayName: displayName || 'חבר קהילה',
    handle: cleanHandle,
    avatarUrl: params.avatarUrl || '',
    bio: 'חבר פעיל בקהילת chatfxp — משתתף בדיונים, צ׳אט חי ושיתופי תוכן.',
    city: params.city || 'ישראל',
    occupation: 'חבר קהילה',
    topics: ['פורום', 'צ׳אט חי', 'מוזיקה'],
    isOnline: true,
    isDiscoverable: true,
    flowers: 14,
    postsCount: 6,
    datingActive: false,
    datingAge: 0,
    datingLookingFor: '',
  };
}
