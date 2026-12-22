import { SYSTEM_SIMULATED_PROFILES_50 } from '../data/systemProfiles50';

/**
 * Daily Missions & 50-Profile Live Leaderboard Engine (100% In-House, Zero Firestore Burn).
 * Tracks daily quest progress in localStorage and builds a lively ranked leaderboard across
 * the 50 active profiles plus the current player/user.
 */

const DAILY_MISSIONS_KEY = 'chatfxp_daily_missions_v1';

export type DailyMissionId = 'trivia_3' | 'reflex_100' | 'memory_win' | 'word_play' | 'social_reply';

export interface DailyMissionSpec {
  id: DailyMissionId;
  titleHe: string;
  descHe: string;
  target: number;
  xpReward: number;
}

export const DAILY_MISSION_SPECS: DailyMissionSpec[] = [
  {
    id: 'trivia_3',
    titleHe: 'אלוף הטריוויה',
    descHe: 'ענו נכון על 3 שאלות טריוויה היום',
    target: 3,
    xpReward: 40,
  },
  {
    id: 'reflex_100',
    titleHe: 'מהירות אור',
    descHe: 'הגיעו ל-100 נקודות בסבב צייד האור',
    target: 100,
    xpReward: 45,
  },
  {
    id: 'memory_win',
    titleHe: 'סייר הג׳ונגל',
    descHe: 'סיימו לוח אחד בזיכרון הג׳ונגל',
    target: 1,
    xpReward: 50,
  },
  {
    id: 'word_play',
    titleHe: 'בלש מילים',
    descHe: 'נחשו או פתרו את מילת היום בעברית',
    target: 1,
    xpReward: 35,
  },
  {
    id: 'social_reply',
    titleHe: 'שיחה חמה',
    descHe: 'הגיבו לפוסט או שלחו הודעה מהתיבה',
    target: 1,
    xpReward: 30,
  },
];

export interface DailyMissionsState {
  dateKey: string;
  progress: Record<DailyMissionId, number>;
  claimed: Record<DailyMissionId, boolean>;
}

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
}

function emptyState(dateKey: string): DailyMissionsState {
  return {
    dateKey,
    progress: {
      trivia_3: 0,
      reflex_100: 0,
      memory_win: 0,
      word_play: 0,
      social_reply: 0,
    },
    claimed: {
      trivia_3: false,
      reflex_100: false,
      memory_win: false,
      word_play: false,
      social_reply: false,
    },
  };
}

export function loadDailyMissions(): DailyMissionsState {
  const today = getTodayKey();
  if (typeof window === 'undefined') return emptyState(today);
  try {
    const raw = window.localStorage.getItem(DAILY_MISSIONS_KEY);
    if (!raw) return emptyState(today);
    const parsed = JSON.parse(raw) as Partial<DailyMissionsState>;
    if (parsed.dateKey !== today) return emptyState(today);
    const base = emptyState(today);
    return {
      dateKey: today,
      progress: { ...base.progress, ...(parsed.progress || {}) },
      claimed: { ...base.claimed, ...(parsed.claimed || {}) },
    };
  } catch {
    return emptyState(today);
  }
}

export function saveDailyMissions(state: DailyMissionsState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DAILY_MISSIONS_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function bumpDailyMission(
  missionId: DailyMissionId,
  amount = 1,
  mode: 'add' | 'max' = 'add',
): DailyMissionsState {
  const current = loadDailyMissions();
  const prev = current.progress[missionId] || 0;
  const spec = DAILY_MISSION_SPECS.find((m) => m.id === missionId);
  const nextRaw = mode === 'max' ? Math.max(prev, amount) : prev + amount;
  const capped = spec ? Math.min(spec.target, nextRaw) : nextRaw;
  const next: DailyMissionsState = {
    ...current,
    progress: { ...current.progress, [missionId]: capped },
  };
  saveDailyMissions(next);
  return next;
}

export function claimDailyMission(missionId: DailyMissionId): {
  state: DailyMissionsState;
  xpAwarded: number;
} {
  const current = loadDailyMissions();
  const spec = DAILY_MISSION_SPECS.find((m) => m.id === missionId);
  if (!spec || current.claimed[missionId]) return { state: current, xpAwarded: 0 };
  if ((current.progress[missionId] || 0) < spec.target) {
    return { state: current, xpAwarded: 0 };
  }
  const next: DailyMissionsState = {
    ...current,
    claimed: { ...current.claimed, [missionId]: true },
  };
  saveDailyMissions(next);
  return { state: next, xpAwarded: spec.xpReward };
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  avatarUrl: string;
  city: string;
  score: number;
  streakDays: number;
  level: number;
  topGameHe: string;
  isCurrentUser?: boolean;
}

const TOP_GAME_LABELS = ['טריוויה חיה', 'צייד האור', 'זיכרון הג׳ונגל', 'מילת היום'];

/**
 * Computes a live, day-shifted 50-profile leaderboard ranked alongside the current user.
 */
export function buildLive50ProfileLeaderboard(params: {
  currentUserName?: string;
  currentUserAvatar?: string;
  currentUserCity?: string;
  currentUserScore: number;
  currentUserStreak?: number;
}): LeaderboardEntry[] {
  const daySeed = new Date().getDate() + new Date().getMonth() * 31;

  const entries: LeaderboardEntry[] = SYSTEM_SIMULATED_PROFILES_50.map((p, idx) => {
    const hash =
      p.uid.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) * 17 +
      (idx + 1) * 97 +
      daySeed * 43;
    const baseScore = 420 + (hash % 2850) + (p.postsCount || 0) * 12;
    const streakDays = 1 + (hash % 19);
    const level = Math.max(1, Math.floor(baseScore / 260));
    return {
      uid: p.uid,
      displayName: p.displayName,
      avatarUrl: p.avatarUrl,
      city: p.city || 'ישראל',
      score: baseScore,
      streakDays,
      level,
      topGameHe: TOP_GAME_LABELS[hash % TOP_GAME_LABELS.length],
    };
  });

  const userScore = Math.max(0, Math.round(params.currentUserScore));
  entries.push({
    uid: 'current-player-self',
    displayName: params.currentUserName || 'את/ה (הפרופיל שלך)',
    avatarUrl: params.currentUserAvatar || '',
    city: params.currentUserCity || 'ישראל',
    score: userScore,
    streakDays: Math.max(1, params.currentUserStreak || 1),
    level: Math.max(1, Math.floor(userScore / 260) + 1),
    topGameHe: 'כל המשחקים',
    isCurrentUser: true,
  });

  return entries.sort((a, b) => b.score - a.score);
}
