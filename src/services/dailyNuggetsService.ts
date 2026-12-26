/**
 * Daily Feed Nuggets Service — Single Daily Pack Cache + Lightweight Local Persistence.
 *
 * Designed for zero per-scroll network/AI calls:
 * - Resolves today's `YYYY-MM-DD` date key once.
 * - Reads/writes a single cached `DailyNuggetsPack` in localStorage; ready to swap in a
 *   backend daily pack URL later without changing any UI component.
 * - Enforces the default cap of 1 nugget per category per day, with deterministic daily
 *   rotation and user-controlled "הצג עוד כזה" / "דלג" overrides.
 */

import {
  formatHebrewDate20YearsAgo,
  LOCAL_FALLBACK_NUGGETS,
  NUGGET_ROTATION_ORDER,
  type DailyNuggetCategory,
  type DailyNuggetItem,
  type DailyNuggetsPack,
  type NuggetVoteOption,
} from '../data/dailyNuggetsPack';

const PACK_CACHE_KEY = 'chatfxp-daily-nuggets-pack-v1';
const INTERACTION_STATE_KEY = 'chatfxp-daily-nuggets-state-v1';
const PACK_VERSION = 1;

export interface DailyNuggetsInteractionState {
  /** Map of nuggetId -> true */
  likedIds: Record<string, boolean>;
  /** Map of nuggetId -> true (saved for later / saved to learning) */
  savedIds: Record<string, boolean>;
  /** Map of nuggetId -> 'knew' | 'surprised' */
  votes: Record<string, NuggetVoteOption>;
  /** Map of quiz nuggetId -> { answer, isCorrect } */
  quizResults: Record<string, { answer: string; isCorrect: boolean }>;
  /** Map of poll nuggetId -> chosen option id */
  pollVotes: Record<string, string>;
  /** Map of empowerment nuggetId -> true */
  acceptedChallenges: Record<string, boolean>;
  /** Date-scoped dismissed categories/nuggets: { [dateKey]: string[] } */
  dismissedByDate: Record<string, string[]>;
  /** Per-category rotation offset when user clicks "הצג עוד כזה" / "הבא" */
  categoryOffsetsByDate: Record<string, Partial<Record<DailyNuggetCategory, number>>>;
}

const DEFAULT_INTERACTION_STATE: DailyNuggetsInteractionState = {
  likedIds: {},
  savedIds: {},
  votes: {},
  quizResults: {},
  pollVotes: {},
  acceptedChallenges: {},
  dismissedByDate: {},
  categoryOffsetsByDate: {},
};

export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashStringToUint(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Loads today's daily nuggets pack from localStorage cache or creates the local fallback pack.
 * In the future, a single daily JSON pack from the backend can populate `PACK_CACHE_KEY`
 * without altering any feed rendering code.
 */
export function loadDailyNuggetsPack(now: Date = new Date()): DailyNuggetsPack {
  const dateKey = getTodayDateKey(now);
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(PACK_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DailyNuggetsPack;
        if (
          parsed &&
          parsed.version === PACK_VERSION &&
          parsed.dateKey === dateKey &&
          Array.isArray(parsed.items) &&
          parsed.items.length > 0
        ) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors and fall back cleanly
    }
  }

  const fallbackPack: DailyNuggetsPack = {
    version: PACK_VERSION,
    dateKey,
    source: 'local-fallback',
    items: LOCAL_FALLBACK_NUGGETS,
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PACK_CACHE_KEY, JSON.stringify(fallbackPack));
    } catch {
      // ignore quota errors
    }
  }

  return fallbackPack;
}

export function loadNuggetsInteractionState(): DailyNuggetsInteractionState {
  if (typeof window === 'undefined') return DEFAULT_INTERACTION_STATE;
  try {
    const raw = window.localStorage.getItem(INTERACTION_STATE_KEY);
    if (!raw) return DEFAULT_INTERACTION_STATE;
    const parsed = JSON.parse(raw) as Partial<DailyNuggetsInteractionState>;
    return {
      likedIds: parsed.likedIds && typeof parsed.likedIds === 'object' ? parsed.likedIds : {},
      savedIds: parsed.savedIds && typeof parsed.savedIds === 'object' ? parsed.savedIds : {},
      votes: parsed.votes && typeof parsed.votes === 'object' ? parsed.votes : {},
      quizResults: parsed.quizResults && typeof parsed.quizResults === 'object' ? parsed.quizResults : {},
      pollVotes: parsed.pollVotes && typeof parsed.pollVotes === 'object' ? parsed.pollVotes : {},
      acceptedChallenges:
        parsed.acceptedChallenges && typeof parsed.acceptedChallenges === 'object'
          ? parsed.acceptedChallenges
          : {},
      dismissedByDate:
        parsed.dismissedByDate && typeof parsed.dismissedByDate === 'object'
          ? parsed.dismissedByDate
          : {},
      categoryOffsetsByDate:
        parsed.categoryOffsetsByDate && typeof parsed.categoryOffsetsByDate === 'object'
          ? parsed.categoryOffsetsByDate
          : {},
    };
  } catch {
    return DEFAULT_INTERACTION_STATE;
  }
}

export function saveNuggetsInteractionState(state: DailyNuggetsInteractionState): void {
  if (typeof window === 'undefined') return;
  try {
    // Keep only recent 5 date keys for dismissed/offset maps so localStorage stays tiny
    const trimDateMap = <T,>(map: Record<string, T>): Record<string, T> => {
      const keys = Object.keys(map).sort().slice(-5);
      const next: Record<string, T> = {};
      for (const k of keys) next[k] = map[k];
      return next;
    };
    const compact: DailyNuggetsInteractionState = {
      ...state,
      dismissedByDate: trimDateMap(state.dismissedByDate),
      categoryOffsetsByDate: trimDateMap(state.categoryOffsetsByDate),
    };
    window.localStorage.setItem(INTERACTION_STATE_KEY, JSON.stringify(compact));
  } catch {
    // ignore storage errors
  }
}

/**
 * Selects AT MOST ONE nugget per category for today (9 distinct slots max per day),
 * rotated deterministically by date, and respecting user "הצג עוד כזה" offsets & "דלג" dismissals.
 */
export function selectDailyNuggetsQueue(
  pack: DailyNuggetsPack,
  state: DailyNuggetsInteractionState,
  now: Date = new Date(),
): DailyNuggetItem[] {
  const dateKey = pack.dateKey || getTodayDateKey(now);
  const { monthDay } = formatHebrewDate20YearsAgo(now);
  const dismissedSet = new Set(state.dismissedByDate[dateKey] ?? []);
  const offsets = state.categoryOffsetsByDate[dateKey] ?? {};

  // Group pack items by category
  const byCat = new Map<DailyNuggetCategory, DailyNuggetItem[]>();
  for (const item of pack.items) {
    const arr = byCat.get(item.category) ?? [];
    arr.push(item);
    byCat.set(item.category, arr);
  }

  // Rotate category order subtly per day so visitors see varied lead-ins across days
  const daySeed = hashStringToUint(dateKey);
  const shift = daySeed % NUGGET_ROTATION_ORDER.length;
  const orderedCategories = [
    ...NUGGET_ROTATION_ORDER.slice(shift),
    ...NUGGET_ROTATION_ORDER.slice(0, shift),
  ];

  const queue: DailyNuggetItem[] = [];

  for (const cat of orderedCategories) {
    if (dismissedSet.has(cat)) continue;
    const pool = byCat.get(cat);
    if (!pool || pool.length === 0) continue;

    const userOffset = offsets[cat] ?? 0;

    // For "Today 20 Years Ago", prefer an exact MM-DD calendar match on offset 0
    if (cat === 'history_20y' && userOffset === 0) {
      const exactMatch = pool.find(
        (item) => item.category === 'history_20y' && item.monthDay === monthDay,
      );
      if (exactMatch && !dismissedSet.has(exactMatch.id)) {
        queue.push(exactMatch);
        continue;
      }
    }

    const baseIdx = hashStringToUint(`${dateKey}:${cat}`) % pool.length;
    const picked = pool[(baseIdx + userOffset) % pool.length];
    if (picked && !dismissedSet.has(picked.id)) {
      queue.push(picked);
    }
  }

  return queue;
}

export function getCategoryPoolCount(
  pack: DailyNuggetsPack,
  category: DailyNuggetCategory,
): number {
  let count = 0;
  for (const item of pack.items) {
    if (item.category === category) count += 1;
  }
  return count;
}

/**
 * Pure placement helper: decides which nugget (if any) should be woven after feed item `index`.
 * - Default cadence: first nugget after item index 2 (3rd post), then every `everyN` posts
 *   (default 5 → after posts 3, 8, 13, 18, 23...).
 * - Never floods: returns null once today's capped queue (max 1 per category) is exhausted.
 */
export function getNuggetForFeedSlot(
  queue: readonly DailyNuggetItem[],
  itemIndex: number,
  options?: { firstAfterIndex?: number; everyN?: number; queueOffset?: number },
): DailyNuggetItem | null {
  const firstAfter = options?.firstAfterIndex ?? 2;
  const everyN = options?.everyN ?? 5;
  const queueOffset = options?.queueOffset ?? 0;

  if (itemIndex < firstAfter) return null;
  if ((itemIndex - firstAfter) % everyN !== 0) return null;

  const slotIdx = Math.floor((itemIndex - firstAfter) / everyN) + queueOffset;
  if (slotIdx < 0 || slotIdx >= queue.length) return null;
  return queue[slotIdx] ?? null;
}
