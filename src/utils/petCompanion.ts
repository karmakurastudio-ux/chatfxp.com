export type CompanionPetId = 'dog' | 'cat' | 'bird' | 'capybara' | 'fox' | 'red_panda';
export type CompanionTreatId = 'mango' | 'toy' | 'coffee';
export type CompanionMoodId = 'calm' | 'music' | 'cozy' | 'nightlife' | 'sleepy' | 'happy';

export interface CompanionPetSpec {
  id: CompanionPetId;
  shortLabelHe: string;
  nameHe: string;
  emoji: string;
  accentClass: string;
}

export const COMPANION_PET_SPECS: readonly CompanionPetSpec[] = [
  {
    id: 'dog',
    shortLabelHe: 'כלב',
    nameHe: 'מיילו · גולדן חברותי',
    emoji: '🐶',
    accentClass: 'text-amber-600 dark:text-amber-300',
  },
  {
    id: 'cat',
    shortLabelHe: 'חתול',
    nameHe: 'לונה · חתולה רגועה',
    emoji: '🐱',
    accentClass: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    id: 'bird',
    shortLabelHe: 'ציפור',
    nameHe: 'צוף · ציפור ג׳ונגל',
    emoji: '🐦',
    accentClass: 'text-sky-600 dark:text-sky-300',
  },
  {
    id: 'capybara',
    shortLabelHe: 'קפיברה',
    nameHe: 'צ׳יל · קפיברה רגועה',
    emoji: '🦫',
    accentClass: 'text-amber-700 dark:text-amber-300',
  },
  {
    id: 'fox',
    shortLabelHe: 'שועל',
    nameHe: 'שוקו · שועל סקרן',
    emoji: '🦊',
    accentClass: 'text-orange-600 dark:text-orange-300',
  },
  {
    id: 'red_panda',
    shortLabelHe: 'פנדה אדומה',
    nameHe: 'רובי · פנדה אדומה',
    emoji: '🐾',
    accentClass: 'text-rose-600 dark:text-rose-300',
  },
] as const;

export const COMPANION_PET_BY_ID: Record<CompanionPetId, CompanionPetSpec> = {
  dog: COMPANION_PET_SPECS[0],
  cat: COMPANION_PET_SPECS[1],
  bird: COMPANION_PET_SPECS[2],
  capybara: COMPANION_PET_SPECS[3],
  fox: COMPANION_PET_SPECS[4],
  red_panda: COMPANION_PET_SPECS[5],
};

const VALID_PET_IDS = new Set<string>(COMPANION_PET_SPECS.map((spec) => spec.id));
const PET_CHOICE_STORAGE_KEY = 'chatfxp-pet-choice-v1';
const PET_XP_STORAGE_KEY = 'chatfxp-pet-xp-v1';
export const PET_XP_PER_LEVEL = 40;

export function loadSavedPetChoice(): CompanionPetId {
  if (typeof window === 'undefined') return 'dog';
  try {
    const saved = window.localStorage.getItem(PET_CHOICE_STORAGE_KEY);
    if (saved && VALID_PET_IDS.has(saved)) return saved as CompanionPetId;
  } catch {
    // ignore storage errors
  }
  return 'dog';
}

export function savePetChoice(petId: CompanionPetId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PET_CHOICE_STORAGE_KEY, petId);
  } catch {
    // ignore storage errors
  }
}

export interface PetLevelInfo {
  totalXp: number;
  level: number;
  xpInLevel: number;
  xpPerLevel: number;
  progressPct: number;
}

export function getPetLevelInfo(totalXp: number): PetLevelInfo {
  const safeXp = Number.isFinite(totalXp) && totalXp > 0 ? Math.floor(totalXp) : 0;
  const level = Math.floor(safeXp / PET_XP_PER_LEVEL) + 1;
  const xpInLevel = safeXp % PET_XP_PER_LEVEL;
  const progressPct = Math.min(100, Math.round((xpInLevel / PET_XP_PER_LEVEL) * 100));
  return {
    totalXp: safeXp,
    level,
    xpInLevel,
    xpPerLevel: PET_XP_PER_LEVEL,
    progressPct,
  };
}

export function loadPetXp(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(PET_XP_STORAGE_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

const PET_XP_EVENT = 'chatfxp:pet-xp-updated';

export function addPetXp(delta: number): number {
  const next = loadPetXp() + Math.max(0, Math.floor(delta));
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PET_XP_STORAGE_KEY, String(next));
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new CustomEvent<number>(PET_XP_EVENT, { detail: next }));
  }
  return next;
}

export function subscribePetXp(handler: (totalXp: number) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const wrapped = (ev: Event) => {
    const custom = ev as CustomEvent<number>;
    handler(typeof custom.detail === 'number' ? custom.detail : loadPetXp());
  };
  const onStorage = (ev: StorageEvent) => {
    if (ev.key === PET_XP_STORAGE_KEY) {
      handler(loadPetXp());
    }
  };
  window.addEventListener(PET_XP_EVENT, wrapped);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(PET_XP_EVENT, wrapped);
    window.removeEventListener('storage', onStorage);
  };
}

export function buildPetTreatMessage(
  petId: CompanionPetId,
  treat: 'coffee' | 'mango',
): string {
  const petFirstName = COMPANION_PET_BY_ID[petId].nameHe.split(' · ')[0];
  if (treat === 'coffee') {
    return `☕ שלחתי את ${petFirstName} אליך עם כוס קפה חמה! מה שלומך היום?`;
  }
  return `🥭 שלחתי את ${petFirstName} אליך עם מנגו טרי מהג׳ונגל! בא לך לדבר קצת?`;
}

// Lightweight client event bus so likes, daily tasks, petting, and play tosses animate smoothly
const HAPPY_EVENT = 'chatfxp:pet-happy-hop';
const TOSS_EVENT = 'chatfxp:pet-play-toss';
const CUDDLE_EVENT = 'chatfxp:pet-cuddle-hearts';

export interface PetTossEventDetail {
  treat: Exclude<CompanionTreatId, 'coffee'>;
}

export function emitPetHappyHop(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(HAPPY_EVENT));
}

export function emitPetPlayToss(treat: Exclude<CompanionTreatId, 'coffee'>): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<PetTossEventDetail>(TOSS_EVENT, { detail: { treat } }));
}

export function emitPetCuddle(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CUDDLE_EVENT));
}

export function subscribePetHappyHop(handler: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(HAPPY_EVENT, handler);
  return () => window.removeEventListener(HAPPY_EVENT, handler);
}

export function subscribePetPlayToss(handler: (detail: PetTossEventDetail) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const wrapped = (ev: Event) => {
    const custom = ev as CustomEvent<PetTossEventDetail>;
    handler(custom.detail || { treat: 'mango' });
  };
  window.addEventListener(TOSS_EVENT, wrapped);
  return () => window.removeEventListener(TOSS_EVENT, wrapped);
}

export function subscribePetCuddle(handler: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(CUDDLE_EVENT, handler);
  return () => window.removeEventListener(CUDDLE_EVENT, handler);
}
