import type {
  CompanionActionId,
  CompanionId,
  CompanionLevelInfo,
  CompanionSpec,
  CompanionUserState,
} from '../types';
import { logError } from './http';

export const DEFAULT_COMPANION_ID: CompanionId = 'dog';
export const COMPANION_XP_PER_LEVEL = 40;
export const COMPANION_MAX_XP = 10_000_000;
export const COMPANION_COMBO_RESET_MS = 12_000;
export const COMPANION_MAX_COMBO = 10;
export const COMPANION_PET_XP_AWARD = 4;
export const COMPANION_CATCH_BASE_XP = 8;
export const COMPANION_CATCH_COMBO_XP = 12;
export const COMPANION_KV_TTL_SEC = 30 * 24 * 60 * 60; // 30 days for guest session persistence
export const COMPANION_CATALOG_VERSION = '2026-12-29.v2';

export const COMPANION_ACTIONS: readonly CompanionActionId[] = [
  'pet',
  'throw_ball',
  'throw_mango',
] as const;

export const COMPANION_SPECS: readonly CompanionSpec[] = [
  {
    id: 'dog',
    shortLabelHe: 'כלב',
    nameHe: 'מיילו · גולדן חברותי',
    emoji: '🐶',
    movementStyle: 'walk',
    isAerial: false,
    isLegacy: true,
    assetUrl: '/api/companions/dog/asset.svg',
    supportedActions: COMPANION_ACTIONS,
    palette: { bgFrom: '#F59E0B', bgTo: '#D97706', accent: '#FEF3C7' },
  },
  {
    id: 'cat',
    shortLabelHe: 'חתול',
    nameHe: 'לונה · חתולה רגועה',
    emoji: '🐱',
    movementStyle: 'walk',
    isAerial: false,
    isLegacy: true,
    assetUrl: '/api/companions/cat/asset.svg',
    supportedActions: COMPANION_ACTIONS,
    palette: { bgFrom: '#10B981', bgTo: '#047857', accent: '#D1FAE5' },
  },
  {
    id: 'bird',
    shortLabelHe: 'ציפור',
    nameHe: 'צוף · ציפור ג׳ונגל',
    emoji: '🐦',
    movementStyle: 'fly',
    isAerial: true,
    isLegacy: true,
    assetUrl: '/api/companions/bird/asset.svg',
    supportedActions: COMPANION_ACTIONS,
    palette: { bgFrom: '#0EA5E9', bgTo: '#0284C7', accent: '#E0F2FE' },
  },
  {
    id: 'capybara',
    shortLabelHe: 'קפיברה',
    nameHe: 'צ׳יל · קפיברה רגועה',
    emoji: '🦫',
    movementStyle: 'walk',
    isAerial: false,
    isLegacy: true,
    assetUrl: '/api/companions/capybara/asset.svg',
    supportedActions: COMPANION_ACTIONS,
    palette: { bgFrom: '#B45309', bgTo: '#78350F', accent: '#FDE68A' },
  },
  {
    id: 'fox',
    shortLabelHe: 'שועל',
    nameHe: 'שוקו · שועל סקרן',
    emoji: '🦊',
    movementStyle: 'walk',
    isAerial: false,
    isLegacy: true,
    assetUrl: '/api/companions/fox/asset.svg',
    supportedActions: COMPANION_ACTIONS,
    palette: { bgFrom: '#EA580C', bgTo: '#C2410C', accent: '#FFEDD5' },
  },
  {
    id: 'red_panda',
    shortLabelHe: 'פנדה אדומה',
    nameHe: 'רובי · פנדה אדומה',
    emoji: '🐾',
    movementStyle: 'walk',
    isAerial: false,
    isLegacy: true,
    assetUrl: '/api/companions/red_panda/asset.svg',
    supportedActions: COMPANION_ACTIONS,
    palette: { bgFrom: '#E11D48', bgTo: '#9F1239', accent: '#FFE4E6' },
  },
  {
    id: 'pigeon',
    shortLabelHe: 'יונה',
    nameHe: 'יוני · יונת כיכר חברותית',
    emoji: '🕊️',
    movementStyle: 'fly',
    isAerial: true,
    isLegacy: false,
    assetUrl: '/api/companions/pigeon/asset.svg',
    supportedActions: COMPANION_ACTIONS,
    palette: { bgFrom: '#64748B', bgTo: '#334155', accent: '#E2E8F0' },
  },
  {
    id: 'owl',
    shortLabelHe: 'ינשוף',
    nameHe: 'לילה · ינשוף חכם',
    emoji: '🦉',
    movementStyle: 'fly',
    isAerial: true,
    isLegacy: false,
    assetUrl: '/api/companions/owl/asset.svg',
    supportedActions: COMPANION_ACTIONS,
    palette: { bgFrom: '#6366F1', bgTo: '#3730A3', accent: '#E0E7FF' },
  },
  {
    id: 'bat',
    shortLabelHe: 'עטלף',
    nameHe: 'סער · עטלף לילה סקרן',
    emoji: '🦇',
    movementStyle: 'glide',
    isAerial: true,
    isLegacy: false,
    assetUrl: '/api/companions/bat/asset.svg',
    supportedActions: COMPANION_ACTIONS,
    palette: { bgFrom: '#7C3AED', bgTo: '#4C1D95', accent: '#EDE9FE' },
  },
  {
    id: 'hamster',
    shortLabelHe: 'אוגר',
    nameHe: 'בוטן · אוגר זריז',
    emoji: '🐹',
    movementStyle: 'scurry',
    isAerial: false,
    isLegacy: false,
    assetUrl: '/api/companions/hamster/asset.svg',
    supportedActions: COMPANION_ACTIONS,
    palette: { bgFrom: '#D97706', bgTo: '#92400E', accent: '#FEF3C7' },
  },
] as const;

export const COMPANION_IDS: readonly CompanionId[] = COMPANION_SPECS.map((s) => s.id);

export const COMPANION_BY_ID: Readonly<Record<CompanionId, CompanionSpec>> = Object.freeze(
  COMPANION_SPECS.reduce(
    (acc, spec) => {
      acc[spec.id] = spec;
      return acc;
    },
    {} as Record<CompanionId, CompanionSpec>,
  ),
);

const COMPANION_ID_SET = new Set<string>(COMPANION_IDS);

const ACTION_ALIAS_MAP: Readonly<Record<string, CompanionActionId>> = Object.freeze({
  pet: 'pet',
  cuddle: 'pet',
  'ליטוף': 'pet',
  throw_ball: 'throw_ball',
  ball: 'throw_ball',
  toy: 'throw_ball',
  throw_toy: 'throw_ball',
  'זרוק כדור': 'throw_ball',
  'כדור': 'throw_ball',
  throw_mango: 'throw_mango',
  mango: 'throw_mango',
  'זרוק מנגו': 'throw_mango',
  'מנגו': 'throw_mango',
});

export const ACTION_METADATA: Readonly<
  Record<
    CompanionActionId,
    { id: CompanionActionId; labelHe: string; treatLabelHe: string; baseXp: number; comboXp: number }
  >
> = Object.freeze({
  pet: {
    id: 'pet',
    labelHe: 'ליטוף',
    treatLabelHe: 'ליטוף',
    baseXp: COMPANION_PET_XP_AWARD,
    comboXp: COMPANION_PET_XP_AWARD,
  },
  throw_ball: {
    id: 'throw_ball',
    labelHe: 'זרוק כדור',
    treatLabelHe: 'כדור',
    baseXp: COMPANION_CATCH_BASE_XP,
    comboXp: COMPANION_CATCH_COMBO_XP,
  },
  throw_mango: {
    id: 'throw_mango',
    labelHe: 'זרוק מנגו',
    treatLabelHe: 'מנגו',
    baseXp: COMPANION_CATCH_BASE_XP,
    comboXp: COMPANION_CATCH_COMBO_XP,
  },
});

export function normalizeCompanionId(raw: unknown): CompanionId | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return null;
  return COMPANION_ID_SET.has(cleaned) ? (cleaned as CompanionId) : null;
}

export function isValidCompanionId(raw: unknown): raw is CompanionId {
  return normalizeCompanionId(raw) !== null;
}

export function normalizeCompanionAction(raw: unknown): CompanionActionId | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!cleaned) return null;
  return Object.prototype.hasOwnProperty.call(ACTION_ALIAS_MAP, cleaned)
    ? ACTION_ALIAS_MAP[cleaned]
    : null;
}

export function clampCompanionXp(raw: unknown, fallback = 0): number {
  const num = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
  if (!Number.isFinite(num)) return Math.max(0, Math.min(COMPANION_MAX_XP, Math.floor(fallback)));
  if (num <= 0) return 0;
  return Math.min(COMPANION_MAX_XP, Math.floor(num));
}

export function computeCompanionLevelInfo(totalXp: number): CompanionLevelInfo {
  const safeXp = clampCompanionXp(totalXp, 0);
  const level = Math.floor(safeXp / COMPANION_XP_PER_LEVEL) + 1;
  const xpInLevel = safeXp % COMPANION_XP_PER_LEVEL;
  const xpToNextLevel = COMPANION_XP_PER_LEVEL - xpInLevel;
  const progressPct = Math.min(100, Math.round((xpInLevel / COMPANION_XP_PER_LEVEL) * 100));
  return {
    totalXp: safeXp,
    level,
    xpInLevel,
    xpPerLevel: COMPANION_XP_PER_LEVEL,
    xpToNextLevel,
    progressPct,
  };
}

export function createDefaultCompanionState(
  companionId: CompanionId = DEFAULT_COMPANION_ID,
  nowIso = new Date().toISOString(),
): CompanionUserState {
  const spec = COMPANION_BY_ID[companionId] ?? COMPANION_BY_ID[DEFAULT_COMPANION_ID];
  const levelInfo = computeCompanionLevelInfo(0);
  return {
    companionId: spec.id,
    petId: spec.id,
    companion: spec,
    xp: 0,
    totalXp: 0,
    level: levelInfo.level,
    levelInfo,
    combo: 0,
    lastCatchAtMs: 0,
    quietMode: false,
    petVisible: true,
    interactions: {
      pet: 0,
      throw_ball: 0,
      throw_mango: 0,
    },
    lastAction: null,
    lastInteractionAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export interface RawPersistedCompanionRecord {
  user_id?: string;
  companion_id?: unknown;
  companionId?: unknown;
  petId?: unknown;
  xp?: unknown;
  totalXp?: unknown;
  total_xp?: unknown;
  level?: unknown;
  combo?: unknown;
  last_catch_at_ms?: unknown;
  lastCatchAtMs?: unknown;
  quiet_mode?: unknown;
  quietMode?: unknown;
  petVisible?: unknown;
  crittersVisible?: unknown;
  pet_count?: unknown;
  ball_count?: unknown;
  mango_count?: unknown;
  interactions?: {
    pet?: unknown;
    throw_ball?: unknown;
    throw_mango?: unknown;
  };
  last_action?: unknown;
  lastAction?: unknown;
  last_interaction_at?: unknown;
  lastInteractionAt?: unknown;
  created_at?: unknown;
  createdAt?: unknown;
  updated_at?: unknown;
  updatedAt?: unknown;
}

function parseOptionalBoolean(val: unknown): boolean | null {
  if (typeof val === 'boolean') return val;
  if (val === 1 || val === '1' || val === 'true') return true;
  if (val === 0 || val === '0' || val === 'false') return false;
  return null;
}

function clampNonNegInt(val: unknown, max = 100_000_000): number {
  const n = typeof val === 'number' ? val : typeof val === 'string' && val.trim() !== '' ? Number(val) : NaN;
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(max, Math.floor(n));
}

/**
 * Backward-compatible state hydration from D1 rows, KV JSON, or legacy payloads.
 * Strictly preserves `bird` and all canonical companion IDs, XP, level, and quietMode.
 */
export function hydrateCompanionState(
  raw: RawPersistedCompanionRecord | null | undefined,
  nowIso = new Date().toISOString(),
): CompanionUserState {
  if (!raw || typeof raw !== 'object') {
    return createDefaultCompanionState(DEFAULT_COMPANION_ID, nowIso);
  }

  const candidateId = raw.companion_id ?? raw.companionId ?? raw.petId;
  const companionId = normalizeCompanionId(candidateId) ?? DEFAULT_COMPANION_ID;
  const spec = COMPANION_BY_ID[companionId];

  const explicitXp = raw.xp ?? raw.totalXp ?? raw.total_xp;
  let xp = clampCompanionXp(explicitXp, 0);

  // Backward-compatible safeguard: if a legacy record stored level > 1 without XP, never downgrade level.
  const rawLevel = clampNonNegInt(raw.level, 250_000);
  if (explicitXp === undefined && rawLevel > 1) {
    xp = Math.max(xp, (rawLevel - 1) * COMPANION_XP_PER_LEVEL);
  }

  const levelInfo = computeCompanionLevelInfo(xp);

  const explicitQuiet = parseOptionalBoolean(raw.quiet_mode ?? raw.quietMode);
  const explicitVisible = parseOptionalBoolean(raw.petVisible ?? raw.crittersVisible);
  const quietMode = explicitQuiet !== null ? explicitQuiet : explicitVisible !== null ? !explicitVisible : false;

  const combo = clampNonNegInt(raw.combo, COMPANION_MAX_COMBO);
  const lastCatchAtMs = clampNonNegInt(raw.last_catch_at_ms ?? raw.lastCatchAtMs, Number.MAX_SAFE_INTEGER);

  const petCount = clampNonNegInt(raw.pet_count ?? raw.interactions?.pet);
  const ballCount = clampNonNegInt(raw.ball_count ?? raw.interactions?.throw_ball);
  const mangoCount = clampNonNegInt(raw.mango_count ?? raw.interactions?.throw_mango);

  const lastAction = normalizeCompanionAction(raw.last_action ?? raw.lastAction);
  const rawLastInteraction = raw.last_interaction_at ?? raw.lastInteractionAt;
  const lastInteractionAt =
    typeof rawLastInteraction === 'string' && rawLastInteraction.trim().length > 0
      ? rawLastInteraction.trim()
      : null;

  const rawCreated = raw.created_at ?? raw.createdAt;
  const createdAt = typeof rawCreated === 'string' && rawCreated.trim() ? rawCreated.trim() : nowIso;
  const rawUpdated = raw.updated_at ?? raw.updatedAt;
  const updatedAt = typeof rawUpdated === 'string' && rawUpdated.trim() ? rawUpdated.trim() : nowIso;

  return {
    companionId,
    petId: companionId,
    companion: spec,
    xp: levelInfo.totalXp,
    totalXp: levelInfo.totalXp,
    level: levelInfo.level,
    levelInfo,
    combo,
    lastCatchAtMs,
    quietMode,
    petVisible: !quietMode,
    interactions: {
      pet: petCount,
      throw_ball: ballCount,
      throw_mango: mangoCount,
    },
    lastAction,
    lastInteractionAt,
    createdAt,
    updatedAt,
  };
}

export interface CompanionStatePatchInput {
  companionId?: unknown;
  petId?: unknown;
  companion_id?: unknown;
  xp?: unknown;
  totalXp?: unknown;
  total_xp?: unknown;
  quietMode?: unknown;
  quiet_mode?: unknown;
  petVisible?: unknown;
  crittersVisible?: unknown;
  mergeMaxXp?: unknown;
  resetComboOnSwitch?: unknown;
}

export type CompanionStateMergeResult =
  | { ok: true; state: CompanionUserState; switchedCompanion: boolean }
  | { ok: false; code: string; error: string };

/**
 * Validates and merges a state update into an existing CompanionUserState.
 * Never nulls out or drops `bird` (or any valid companion) on partial updates.
 */
export function mergeCompanionStateUpdate(
  current: CompanionUserState,
  patch: CompanionStatePatchInput,
  nowIso = new Date().toISOString(),
): CompanionStateMergeResult {
  const hasCompanionInput =
    patch.companionId !== undefined || patch.petId !== undefined || patch.companion_id !== undefined;
  let nextCompanionId: CompanionId = current.companionId;
  if (hasCompanionInput) {
    const rawId = patch.companionId ?? patch.petId ?? patch.companion_id;
    const normalized = normalizeCompanionId(rawId);
    if (!normalized) {
      return {
        ok: false,
        code: 'INVALID_COMPANION_ID',
        error: `מזהה חבר מלווה לא תקין. מזהים נתמכים: ${COMPANION_IDS.join(', ')}`,
      };
    }
    nextCompanionId = normalized;
  }

  const hasXpInput = patch.xp !== undefined || patch.totalXp !== undefined || patch.total_xp !== undefined;
  let nextXp = current.xp;
  if (hasXpInput) {
    const rawXp = patch.xp ?? patch.totalXp ?? patch.total_xp;
    const numeric = typeof rawXp === 'number' ? rawXp : typeof rawXp === 'string' && rawXp.trim() !== '' ? Number(rawXp) : NaN;
    if (!Number.isFinite(numeric) || numeric < 0 || numeric > COMPANION_MAX_XP) {
      return {
        ok: false,
        code: 'INVALID_XP_VALUE',
        error: `ערך XP לא תקין. נדרש מספר שלם בין 0 ל-${COMPANION_MAX_XP}.`,
      };
    }
    const clampedIncoming = Math.floor(numeric);
    nextXp = patch.mergeMaxXp === true ? Math.max(current.xp, clampedIncoming) : clampedIncoming;
  }

  const hasQuietInput =
    patch.quietMode !== undefined ||
    patch.quiet_mode !== undefined ||
    patch.petVisible !== undefined ||
    patch.crittersVisible !== undefined;
  let nextQuietMode = current.quietMode;
  if (hasQuietInput) {
    const explicitQuiet = parseOptionalBoolean(patch.quietMode ?? patch.quiet_mode);
    const explicitVisible = parseOptionalBoolean(patch.petVisible ?? patch.crittersVisible);
    if (explicitQuiet === null && explicitVisible === null) {
      return {
        ok: false,
        code: 'INVALID_QUIET_MODE',
        error: 'ערך מצב שקט (quietMode / petVisible) חייב להיות בוליאני.',
      };
    }
    nextQuietMode = explicitQuiet !== null ? explicitQuiet : !(explicitVisible as boolean);
  }

  const switchedCompanion = nextCompanionId !== current.companionId;
  const nextCombo =
    switchedCompanion && patch.resetComboOnSwitch !== false ? 0 : current.combo;
  const levelInfo = computeCompanionLevelInfo(nextXp);
  const spec = COMPANION_BY_ID[nextCompanionId];

  return {
    ok: true,
    switchedCompanion,
    state: {
      ...current,
      companionId: nextCompanionId,
      petId: nextCompanionId,
      companion: spec,
      xp: levelInfo.totalXp,
      totalXp: levelInfo.totalXp,
      level: levelInfo.level,
      levelInfo,
      combo: nextCombo,
      quietMode: nextQuietMode,
      petVisible: !nextQuietMode,
      updatedAt: nowIso,
    },
  };
}

export interface CompanionInteractionInput {
  action?: unknown;
  treat?: unknown;
  companionId?: unknown;
  petId?: unknown;
  quietMode?: unknown;
  petVisible?: unknown;
  wakeIfQuiet?: unknown;
}

export interface CompanionInteractionReceipt {
  action: CompanionActionId;
  actionLabelHe: string;
  companionId: CompanionId;
  xpAwarded: number;
  previousXp: number;
  newXp: number;
  previousLevel: number;
  newLevel: number;
  leveledUp: boolean;
  levelsGained: number;
  combo: number;
  messageHe: string;
}

export type CompanionInteractionResult =
  | { ok: true; state: CompanionUserState; interaction: CompanionInteractionReceipt }
  | { ok: false; code: string; error: string };

/**
 * Processes `pet` (ליטוף), `throw_ball` (זרוק כדור), and `throw_mango` (זרוק מנגו).
 * Guarantees `bird` and all canonical companion IDs are preserved across interactions and level-ups.
 */
export function applyCompanionInteraction(
  current: CompanionUserState,
  input: CompanionInteractionInput,
  nowMs = Date.now(),
): CompanionInteractionResult {
  const action = normalizeCompanionAction(input.action ?? input.treat);
  if (!action) {
    return {
      ok: false,
      code: 'INVALID_ACTION',
      error: 'פעולה לא תקינה. פעולות נתמכות: pet (ליטוף), throw_ball (זרוק כדור), throw_mango (זרוק מנגו).',
    };
  }

  let activeCompanionId: CompanionId = current.companionId;
  if (input.companionId !== undefined || input.petId !== undefined) {
    const normalizedId = normalizeCompanionId(input.companionId ?? input.petId);
    if (!normalizedId) {
      return {
        ok: false,
        code: 'INVALID_COMPANION_ID',
        error: `מזהה חבר מלווה לא תקין. מזהים נתמכים: ${COMPANION_IDS.join(', ')}`,
      };
    }
    activeCompanionId = normalizedId;
  }

  let nextQuietMode = current.quietMode;
  if (input.quietMode !== undefined || input.petVisible !== undefined) {
    const explicitQuiet = parseOptionalBoolean(input.quietMode);
    const explicitVisible = parseOptionalBoolean(input.petVisible);
    if (explicitQuiet === null && explicitVisible === null) {
      return {
        ok: false,
        code: 'INVALID_QUIET_MODE',
        error: 'ערך מצב שקט לא תקין.',
      };
    }
    nextQuietMode = explicitQuiet !== null ? explicitQuiet : !(explicitVisible as boolean);
  } else if (input.wakeIfQuiet === true) {
    nextQuietMode = false;
  }

  const prevLevelInfo = computeCompanionLevelInfo(current.xp);
  const spec = COMPANION_BY_ID[activeCompanionId];
  const petFirstName = spec.nameHe.split(' · ')[0];
  const meta = ACTION_METADATA[action];
  const nowIso = new Date(nowMs).toISOString();

  let nextCombo = current.combo;
  let nextLastCatchAtMs = current.lastCatchAtMs;
  let xpAwarded = meta.baseXp;

  if (action === 'throw_ball' || action === 'throw_mango') {
    const switched = activeCompanionId !== current.companionId;
    const withinComboWindow =
      !switched && current.lastCatchAtMs > 0 && nowMs - current.lastCatchAtMs < COMPANION_COMBO_RESET_MS;
    const prevCombo = withinComboWindow ? current.combo : 0;
    nextCombo = Math.min(COMPANION_MAX_COMBO, prevCombo + 1);
    nextLastCatchAtMs = nowMs;
    xpAwarded = nextCombo >= 3 ? COMPANION_CATCH_COMBO_XP : COMPANION_CATCH_BASE_XP;
  } else {
    // Pet/cuddle (`ליטוף`): keep combo if still fresh, otherwise clear stale combo without error
    if (current.lastCatchAtMs > 0 && nowMs - current.lastCatchAtMs >= COMPANION_COMBO_RESET_MS) {
      nextCombo = 0;
    }
    xpAwarded = COMPANION_PET_XP_AWARD;
  }

  const nextXp = Math.min(COMPANION_MAX_XP, prevLevelInfo.totalXp + xpAwarded);
  const nextLevelInfo = computeCompanionLevelInfo(nextXp);
  const levelsGained = Math.max(0, nextLevelInfo.level - prevLevelInfo.level);
  const leveledUp = levelsGained > 0;

  const nextInteractions = {
    pet: current.interactions.pet + (action === 'pet' ? 1 : 0),
    throw_ball: current.interactions.throw_ball + (action === 'throw_ball' ? 1 : 0),
    throw_mango: current.interactions.throw_mango + (action === 'throw_mango' ? 1 : 0),
  };

  let messageHe: string;
  if (action === 'pet') {
    messageHe = leveledUp
      ? `${petFirstName} נהנה מהליטוף ועלה לרמה ${nextLevelInfo.level}! (+${xpAwarded} XP)`
      : `${petFirstName} אהב את הליטוף ❤️ (+${xpAwarded} XP)`;
  } else if (leveledUp) {
    messageHe = `${petFirstName} תפס את ה${meta.treatLabelHe} ועלה לרמה ${nextLevelInfo.level}! 🎉 (+${xpAwarded} XP)`;
  } else if (nextCombo > 1) {
    messageHe = `${petFirstName} תפס ${meta.treatLabelHe}! קומבו x${nextCombo} (+${xpAwarded} XP)`;
  } else {
    messageHe = `${petFirstName} תפס את ה${meta.treatLabelHe}! (+${xpAwarded} XP)`;
  }

  const nextState: CompanionUserState = {
    companionId: activeCompanionId,
    petId: activeCompanionId,
    companion: spec,
    xp: nextLevelInfo.totalXp,
    totalXp: nextLevelInfo.totalXp,
    level: nextLevelInfo.level,
    levelInfo: nextLevelInfo,
    combo: nextCombo,
    lastCatchAtMs: nextLastCatchAtMs,
    quietMode: nextQuietMode,
    petVisible: !nextQuietMode,
    interactions: nextInteractions,
    lastAction: action,
    lastInteractionAt: nowIso,
    createdAt: current.createdAt || nowIso,
    updatedAt: nowIso,
  };

  return {
    ok: true,
    state: nextState,
    interaction: {
      action,
      actionLabelHe: meta.labelHe,
      companionId: activeCompanionId,
      xpAwarded,
      previousXp: prevLevelInfo.totalXp,
      newXp: nextLevelInfo.totalXp,
      previousLevel: prevLevelInfo.level,
      newLevel: nextLevelInfo.level,
      leveledUp,
      levelsGained,
      combo: nextCombo,
      messageHe,
    },
  };
}

let companionsTableReady = false;

export function resetCompanionsTableReadyForTests(): void {
  companionsTableReady = false;
}

const CREATE_TABLE_DDL = `CREATE TABLE IF NOT EXISTS user_companions (
  user_id TEXT PRIMARY KEY,
  companion_id TEXT NOT NULL DEFAULT 'dog' CHECK (
    companion_id IN (
      'dog', 'cat', 'bird', 'capybara', 'fox', 'red_panda',
      'pigeon', 'owl', 'bat', 'hamster'
    )
  ),
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
  combo INTEGER NOT NULL DEFAULT 0 CHECK (combo >= 0 AND combo <= 10),
  last_catch_at_ms INTEGER NOT NULL DEFAULT 0,
  quiet_mode INTEGER NOT NULL DEFAULT 0 CHECK (quiet_mode IN (0, 1)),
  pet_count INTEGER NOT NULL DEFAULT 0 CHECK (pet_count >= 0),
  ball_count INTEGER NOT NULL DEFAULT 0 CHECK (ball_count >= 0),
  mango_count INTEGER NOT NULL DEFAULT 0 CHECK (mango_count >= 0),
  last_action TEXT NOT NULL DEFAULT '',
  last_interaction_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

async function ensureCompanionsTable(db: D1Database): Promise<void> {
  if (companionsTableReady) return;
  await db.prepare(CREATE_TABLE_DDL).run();
  companionsTableReady = true;
}

export interface CompanionOwnerScope {
  ownerKey: string;
  storage: 'd1' | 'kv';
  authenticated: boolean;
}

export async function loadPersistedCompanionState(
  env: Env,
  scope: CompanionOwnerScope,
): Promise<{ state: CompanionUserState; existed: boolean; storage: 'd1' | 'kv' | 'default' }> {
  if (scope.storage === 'd1' && env.DB) {
    try {
      await ensureCompanionsTable(env.DB);
      const row = await env.DB.prepare(
        `SELECT user_id, companion_id, xp, level, combo, last_catch_at_ms, quiet_mode,
                pet_count, ball_count, mango_count, last_action, last_interaction_at,
                created_at, updated_at
         FROM user_companions
         WHERE user_id = ?
         LIMIT 1`,
      )
        .bind(scope.ownerKey)
        .first<RawPersistedCompanionRecord>();
      if (row) {
        return { state: hydrateCompanionState(row), existed: true, storage: 'd1' };
      }
      return { state: createDefaultCompanionState(), existed: false, storage: 'd1' };
    } catch (err) {
      logError('companions_d1_load_failed', err, { ownerKey: scope.ownerKey });
      // Fall through to KV backup if available
    }
  }

  if (env.FEED_CACHE) {
    try {
      const kvKey = `companion:state:${scope.authenticated ? 'u' : 's'}:${scope.ownerKey}`;
      const raw = await env.FEED_CACHE.get(kvKey);
      if (raw) {
        const parsed = JSON.parse(raw) as RawPersistedCompanionRecord;
        return { state: hydrateCompanionState(parsed), existed: true, storage: 'kv' };
      }
      return { state: createDefaultCompanionState(), existed: false, storage: 'kv' };
    } catch (err) {
      logError('companions_kv_load_failed', err, { ownerKey: scope.ownerKey });
    }
  }

  return { state: createDefaultCompanionState(), existed: false, storage: 'default' };
}

export async function savePersistedCompanionState(
  env: Env,
  scope: CompanionOwnerScope,
  state: CompanionUserState,
): Promise<{ persisted: boolean; storage: 'd1' | 'kv' | 'memory_fallback' }> {
  if (scope.storage === 'd1' && env.DB) {
    try {
      await ensureCompanionsTable(env.DB);
      await env.DB.prepare(
        `INSERT INTO user_companions (
           user_id, companion_id, xp, level, combo, last_catch_at_ms, quiet_mode,
           pet_count, ball_count, mango_count, last_action, last_interaction_at,
           created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           companion_id = excluded.companion_id,
           xp = excluded.xp,
           level = excluded.level,
           combo = excluded.combo,
           last_catch_at_ms = excluded.last_catch_at_ms,
           quiet_mode = excluded.quiet_mode,
           pet_count = excluded.pet_count,
           ball_count = excluded.ball_count,
           mango_count = excluded.mango_count,
           last_action = excluded.last_action,
           last_interaction_at = excluded.last_interaction_at,
           updated_at = excluded.updated_at`,
      )
        .bind(
          scope.ownerKey,
          state.companionId,
          state.xp,
          state.level,
          state.combo,
          state.lastCatchAtMs,
          state.quietMode ? 1 : 0,
          state.interactions.pet,
          state.interactions.throw_ball,
          state.interactions.throw_mango,
          state.lastAction ?? '',
          state.lastInteractionAt ?? '',
          state.createdAt,
          state.updatedAt,
        )
        .run();
      return { persisted: true, storage: 'd1' };
    } catch (err) {
      logError('companions_d1_save_failed', err, { ownerKey: scope.ownerKey, companionId: state.companionId });
      // Fall through to KV resilience backup
    }
  }

  if (env.FEED_CACHE) {
    try {
      const kvKey = `companion:state:${scope.authenticated ? 'u' : 's'}:${scope.ownerKey}`;
      await env.FEED_CACHE.put(kvKey, JSON.stringify(state), {
        expirationTtl: COMPANION_KV_TTL_SEC,
      });
      return { persisted: true, storage: 'kv' };
    } catch (err) {
      logError('companions_kv_save_failed', err, { ownerKey: scope.ownerKey, companionId: state.companionId });
    }
  }

  return { persisted: false, storage: 'memory_fallback' };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generates a crisp, self-contained SVG badge asset for any canonical companion ID
 * so companion asset URLs never 404 on Cloudflare Workers.
 */
export function renderCompanionAssetSvg(spec: CompanionSpec): string {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128" role="img" aria-label="' +
      escapeXml(spec.nameHe) +
      '">',
    '<defs>',
    `<linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${spec.palette.bgFrom}"/><stop offset="100%" stop-color="${spec.palette.bgTo}"/></linearGradient>`,
    '</defs>',
    '<rect width="128" height="128" rx="28" fill="url(#bg)"/>',
    `<circle cx="64" cy="54" r="34" fill="${spec.palette.accent}" fill-opacity="0.22"/>`,
    `<text x="64" y="68" text-anchor="middle" font-size="46">${escapeXml(spec.emoji)}</text>`,
    `<text x="64" y="109" text-anchor="middle" direction="rtl" fill="#FFFFFF" font-family="system-ui, Heebo, sans-serif" font-size="14" font-weight="700">${escapeXml(spec.shortLabelHe)}</text>`,
    '</svg>',
  ].join('');
}
