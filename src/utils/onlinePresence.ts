import { SYSTEM_SIMULATED_PROFILES_50 } from '../data/systemProfiles50';
import { getDeviceTimeZone } from '../features/locale';
import type { PublicProfile } from '../types/portal';

export interface OnlinePresenceEntry {
  profile: PublicProfile;
  isCompanion: boolean;
  badgeHe?: string;
  statusHe: string;
}

const ROTATING_STATUSES_HE = [
  'פנוי/ה לשיחה',
  'גולש/ת בפיד',
  'במתחם מימים',
  'במוזיקה',
  'בקריאת חדשות',
  'מתכנן/ת טיול',
  'מגיב/ה בפורומים',
  'בלייב וידאו',
] as const;

function getIsraelHourAndDay(nowMs: number): { hour: number; dayOfWeek: number } {
  const date = new Date(nowMs);
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: getDeviceTimeZone(),
      weekday: 'short',
      hour: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const weekday = parts.find((p) => p.type === 'weekday')?.value || 'Sun';
    const hourRaw = Number(parts.find((p) => p.type === 'hour')?.value ?? date.getHours());
    const map: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return {
      hour: Number.isFinite(hourRaw) ? hourRaw % 24 : date.getHours(),
      dayOfWeek: map[weekday] ?? date.getDay(),
    };
  } catch {
    return { hour: date.getHours(), dayOfWeek: date.getDay() };
  }
}

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Computes a realistic, Israel-time-aware dynamic online count target.
 * - Late night (02:00-06:00 IL): 3-5 active
 * - Daytime (06:00-18:00 IL): 7-12 active
 * - Evening (18:00-02:00 IL) & Israeli weekends (Thu eve / Fri / Sat): 10-18 active
 */
export function getTargetCompanionOnlineCount(windowSeed: number, nowMs = Date.now()): number {
  const { hour, dayOfWeek } = getIsraelHourAndDay(nowMs);
  const isIsraeliWeekend =
    dayOfWeek === 5 || dayOfWeek === 6 || (dayOfWeek === 4 && hour >= 18);

  let min: number;
  let max: number;
  if (hour >= 2 && hour < 6) {
    min = 3;
    max = 5;
  } else if (isIsraeliWeekend || hour >= 18 || hour < 2) {
    min = 10;
    max = 18;
  } else {
    min = 7;
    max = 12;
  }

  const jitter = deterministicHash(`count:${windowSeed}:${hour}:${dayOfWeek}`) % (max - min + 1);
  return Math.min(SYSTEM_SIMULATED_PROFILES_50.length, min + jitter);
}

/**
 * Builds the live online presence roster:
 * 1) Real signed-in active members ALWAYS appear first (no companion badge).
 * 2) Portal companions rotate deterministically per 20-minute Israel-time window
 *    with varied natural statuses and an honest `מלווה קהילה` badge.
 * 3) Zero hardcoded 6-item cap — the returned array length matches the displayed badge count exactly.
 */
export function getDynamicOnlinePresence(options?: {
  realMembers?: PublicProfile[];
  excludeUid?: string | null;
  nowMs?: number;
  windowMinutes?: number;
}): OnlinePresenceEntry[] {
  const nowMs = options?.nowMs ?? Date.now();
  const windowMinutes = options?.windowMinutes ?? 20;
  const windowSeed = Math.floor(nowMs / (windowMinutes * 60_000));
  const excludeUid = options?.excludeUid ?? null;

  const companionUids = new Set(SYSTEM_SIMULATED_PROFILES_50.map((p) => p.uid));
  const realEntries: OnlinePresenceEntry[] = [];
  const seenUids = new Set<string>();

  for (const m of options?.realMembers ?? []) {
    if (!m?.uid || m.uid === excludeUid || seenUids.has(m.uid)) continue;
    if (companionUids.has(m.uid)) continue;
    if (!m.isOnline) continue;
    seenUids.add(m.uid);
    realEntries.push({
      profile: { ...m, isOnline: true },
      isCompanion: false,
      statusHe: 'מחובר/ת עכשיו',
    });
  }

  const targetCount = getTargetCompanionOnlineCount(windowSeed, nowMs);
  const scoredCompanions = SYSTEM_SIMULATED_PROFILES_50.filter((p) => p.uid !== excludeUid).map(
    (p) => ({
      profile: p,
      score: deterministicHash(`${windowSeed}:${p.uid}`),
      statusIdx: deterministicHash(`status:${windowSeed}:${p.uid}`) % ROTATING_STATUSES_HE.length,
    }),
  );
  scoredCompanions.sort((a, b) => a.score - b.score);

  const companionEntries: OnlinePresenceEntry[] = scoredCompanions
    .slice(0, targetCount)
    .map(({ profile, statusIdx }) => ({
      profile: { ...profile, isOnline: true },
      isCompanion: true,
      badgeHe: 'מלווה קהילה',
      statusHe: ROTATING_STATUSES_HE[statusIdx],
    }));

  return [...realEntries, ...companionEntries];
}
