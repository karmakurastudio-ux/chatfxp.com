import { useCallback, useEffect, useState } from 'react';

const STREAK_STORAGE_KEY = 'chatfxp-daily-streak-v1';
const VOTES_STORAGE_KEY = 'chatfxp-karma-votes-v1';

interface StreakStorageState {
  streakDays: number;
  lastVisitDate: string;
  lastClaimDate: string;
  karmaPoints: number;
  weekVisited: number[]; // day-of-week indices 0..6
}

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
}

function getYesterdayKey(): string {
  const d = new Date(Date.now() - 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

function loadOrAdvanceStreak(): StreakStorageState {
  const today = getTodayKey();
  const yesterday = getYesterdayKey();
  const dow = new Date().getDay();

  const fallback: StreakStorageState = {
    streakDays: 3,
    lastVisitDate: today,
    lastClaimDate: '',
    karmaPoints: 145,
    weekVisited: Array.from(new Set([(dow + 5) % 7, (dow + 6) % 7, dow])),
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STREAK_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<StreakStorageState>;
    let streakDays = Number(parsed.streakDays) || 1;
    const lastVisit = parsed.lastVisitDate || today;
    const weekVisited = Array.isArray(parsed.weekVisited) ? [...parsed.weekVisited] : [];

    if (lastVisit !== today) {
      streakDays = lastVisit === yesterday ? streakDays + 1 : 1;
      if (!weekVisited.includes(dow)) weekVisited.push(dow);
    } else if (!weekVisited.includes(dow)) {
      weekVisited.push(dow);
    }

    const updated: StreakStorageState = {
      streakDays,
      lastVisitDate: today,
      lastClaimDate: parsed.lastClaimDate || '',
      karmaPoints: typeof parsed.karmaPoints === 'number' ? parsed.karmaPoints : 145,
      weekVisited: weekVisited.slice(-7),
    };
    window.localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return fallback;
  }
}

export type VoteDirection = -1 | 0 | 1;

function loadVotesMap(): Record<string, VoteDirection> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(VOTES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, VoteDirection>) : {};
  } catch {
    return {};
  }
}

export function useUserStreakAndKarma() {
  const [state, setState] = useState<StreakStorageState>(loadOrAdvanceStreak);
  const [votesMap, setVotesMap] = useState<Record<string, VoteDirection>>(loadVotesMap);
  const [justCelebrated, setJustCelebrated] = useState(false);
  const [lastDelta, setLastDelta] = useState<number>(0);

  const today = getTodayKey();
  const claimedToday = state.lastClaimDate === today;

  useEffect(() => {
    try {
      window.localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    try {
      window.localStorage.setItem(VOTES_STORAGE_KEY, JSON.stringify(votesMap));
    } catch {
      // ignore quota errors
    }
  }, [votesMap]);

  const awardKarma = useCallback((delta: number) => {
    if (delta === 0) return;
    setState((prev) => ({
      ...prev,
      karmaPoints: Math.max(0, prev.karmaPoints + delta),
    }));
    setLastDelta(delta);
    setTimeout(() => setLastDelta(0), 1600);
  }, []);

  const claimDailyStreak = useCallback(() => {
    if (state.lastClaimDate === today) return false;
    setState((prev) => ({
      ...prev,
      streakDays: prev.streakDays + 1,
      lastClaimDate: today,
      karmaPoints: prev.karmaPoints + 15,
    }));
    setLastDelta(15);
    setJustCelebrated(true);
    setTimeout(() => setJustCelebrated(false), 2400);
    setTimeout(() => setLastDelta(0), 2000);
    return true;
  }, [state.lastClaimDate, today]);

  const voteOnTarget = useCallback((targetKey: string, direction: 1 | -1): VoteDirection => {
    let nextDir: VoteDirection = 0;
    setVotesMap((prev) => {
      const current = prev[targetKey] || 0;
      nextDir = current === direction ? 0 : direction;
      return { ...prev, [targetKey]: nextDir };
    });
    // Small karma reward for participating in community voting
    setState((prev) => ({
      ...prev,
      karmaPoints: Math.max(0, prev.karmaPoints + (direction === 1 ? 2 : 1)),
    }));
    return nextDir;
  }, []);

  return {
    streakDays: state.streakDays,
    karmaPoints: state.karmaPoints,
    weekVisited: state.weekVisited,
    claimedToday,
    justCelebrated,
    lastDelta,
    votesMap,
    claimDailyStreak,
    awardKarma,
    voteOnTarget,
  };
}
