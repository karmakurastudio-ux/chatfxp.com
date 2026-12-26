import type { PublicProfile } from '../../types/portal';

export interface SavedDatingBookmark {
  uid: string;
  savedAt: string;
  note?: string;
}

export interface DatingFollowAlertItem {
  id: string;
  uid: string;
  displayName: string;
  avatarUrl?: string;
  kind: 'online' | 'match' | 'icebreaker' | 'follow';
  messageHe: string;
  createdAt: string;
  read: boolean;
}

export interface DatingSocialRetentionState {
  bookmarks: Record<string, SavedDatingBookmark>;
  followedUids: string[];
  alerts: DatingFollowAlertItem[];
}

function getStorageKey(currentUid: string | null): string {
  return `chatfxp-dating-social-v1:${currentUid || 'guest'}`;
}

export function loadDatingSocialState(currentUid: string | null): DatingSocialRetentionState {
  if (typeof window === 'undefined') {
    return { bookmarks: {}, followedUids: [], alerts: [] };
  }
  try {
    const raw = window.localStorage.getItem(getStorageKey(currentUid));
    if (!raw) return { bookmarks: {}, followedUids: [], alerts: [] };
    const parsed = JSON.parse(raw) as Partial<DatingSocialRetentionState>;
    const bookmarks =
      parsed && typeof parsed.bookmarks === 'object' && parsed.bookmarks !== null
        ? parsed.bookmarks
        : {};
    const followedUids = Array.isArray(parsed?.followedUids)
      ? parsed.followedUids.filter((u): u is string => typeof u === 'string')
      : [];
    const alerts = Array.isArray(parsed?.alerts)
      ? parsed.alerts.filter(
          (a): a is DatingFollowAlertItem =>
            Boolean(a && typeof a.id === 'string' && typeof a.uid === 'string'),
        )
      : [];
    return { bookmarks, followedUids, alerts };
  } catch {
    return { bookmarks: {}, followedUids: [], alerts: [] };
  }
}

export function saveDatingSocialState(
  currentUid: string | null,
  state: DatingSocialRetentionState,
): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(getStorageKey(currentUid), JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function buildFollowAlertsFromProfiles(
  profiles: PublicProfile[],
  followedUids: string[],
  existingAlerts: DatingFollowAlertItem[],
): DatingFollowAlertItem[] {
  if (followedUids.length === 0) return existingAlerts.slice(0, 40);
  const byId = new Set(existingAlerts.map((a) => a.id));
  const followedSet = new Set(followedUids);
  const next: DatingFollowAlertItem[] = [...existingAlerts];

  for (const profile of profiles) {
    if (!followedSet.has(profile.uid)) continue;
    if (profile.isOnline) {
      const id = `online:${profile.uid}`;
      if (!byId.has(id)) {
        byId.add(id);
        next.unshift({
          id,
          uid: profile.uid,
          displayName: profile.displayName,
          avatarUrl: profile.avatarUrl,
          kind: 'online',
          messageHe: `${profile.displayName} מחובר/ת עכשיו · זה זמן מעולה לפתוח שיחה`,
          createdAt: new Date().toISOString(),
          read: false,
        });
      }
    }
    if (profile.icebreaker) {
      const id = `ice:${profile.uid}`;
      if (!byId.has(id)) {
        byId.add(id);
        next.push({
          id,
          uid: profile.uid,
          displayName: profile.displayName,
          avatarUrl: profile.avatarUrl,
          kind: 'icebreaker',
          messageHe: `שובר קרח מ-${profile.displayName}: "${profile.icebreaker}"`,
          createdAt: new Date().toISOString(),
          read: true,
        });
      }
    }
  }

  return next.slice(0, 40);
}

export function formatSavedRelativeHe(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'נשמר לאחרונה';
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (diffMin < 1) return 'נשמר עכשיו';
  if (diffMin < 60) return `לפני ${diffMin} דק׳`;
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) return `לפני ${diffHours} שעות`;
  const diffDays = Math.round(diffHours / 24);
  if (diffDays === 1) return 'אתמול';
  return `לפני ${diffDays} ימים`;
}
