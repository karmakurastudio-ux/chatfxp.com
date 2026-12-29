export type CompanionPetId =
  | 'dog'
  | 'cat'
  | 'bird'
  | 'capybara'
  | 'fox'
  | 'red_panda'
  | 'pigeon'
  | 'owl'
  | 'bat'
  | 'hamster';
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
  {
    id: 'pigeon',
    shortLabelHe: 'יונה',
    nameHe: 'שלום · יונת עיר',
    emoji: '🕊️',
    accentClass: 'text-slate-600 dark:text-slate-300',
  },
  {
    id: 'owl',
    shortLabelHe: 'ינשוף',
    nameHe: 'תנשמת · ינשוף לילה',
    emoji: '🦉',
    accentClass: 'text-amber-700 dark:text-amber-200',
  },
  {
    id: 'bat',
    shortLabelHe: 'עטלף',
    nameHe: 'נוקס · עטלף לילה',
    emoji: '🦇',
    accentClass: 'text-indigo-600 dark:text-indigo-300',
  },
  {
    id: 'hamster',
    shortLabelHe: 'אוגר',
    nameHe: 'ג׳ינג׳י · אוגר זריז',
    emoji: '🐹',
    accentClass: 'text-amber-600 dark:text-amber-300',
  },
] as const;

export const COMPANION_PET_BY_ID: Record<CompanionPetId, CompanionPetSpec> = {
  dog: COMPANION_PET_SPECS[0],
  cat: COMPANION_PET_SPECS[1],
  bird: COMPANION_PET_SPECS[2],
  capybara: COMPANION_PET_SPECS[3],
  fox: COMPANION_PET_SPECS[4],
  red_panda: COMPANION_PET_SPECS[5],
  pigeon: COMPANION_PET_SPECS[6],
  owl: COMPANION_PET_SPECS[7],
  bat: COMPANION_PET_SPECS[8],
  hamster: COMPANION_PET_SPECS[9],
};

const COMPANION_PET_ALIAS_MAP: Record<string, CompanionPetId> = {
  dog: 'dog',
  'כלב': 'dog',
  'מיילו': 'dog',
  cat: 'cat',
  'חתול': 'cat',
  'חתולה': 'cat',
  'לונה': 'cat',
  bird: 'bird',
  'ציפור': 'bird',
  'צוף': 'bird',
  capybara: 'capybara',
  'קפיברה': 'capybara',
  'צ׳יל': 'capybara',
  fox: 'fox',
  'שועל': 'fox',
  'שוקו': 'fox',
  red_panda: 'red_panda',
  'red-panda': 'red_panda',
  redpanda: 'red_panda',
  'פנדה אדומה': 'red_panda',
  'פנדה': 'red_panda',
  'רובי': 'red_panda',
  pigeon: 'pigeon',
  dove: 'pigeon',
  'יונה': 'pigeon',
  'שלום': 'pigeon',
  owl: 'owl',
  'ינשוף': 'owl',
  'תנשמת': 'owl',
  bat: 'bat',
  'עטלף': 'bat',
  'נוקס': 'bat',
  hamster: 'hamster',
  'אוגר': 'hamster',
  'ג׳ינג׳י': 'hamster',
};

const FLYING_COMPANION_IDS = new Set<CompanionPetId>(['bird', 'pigeon', 'owl', 'bat']);

export function normalizeCompanionPetId(raw: unknown): CompanionPetId {
  if (typeof raw !== 'string') return 'dog';
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return 'dog';
  const direct = COMPANION_PET_ALIAS_MAP[cleaned];
  if (direct) return direct;
  const normalizedSlug = cleaned.replace(/[\s-]+/g, '_');
  const fromSlug = COMPANION_PET_ALIAS_MAP[normalizedSlug];
  if (fromSlug) return fromSlug;
  const prefix = cleaned.split('·')[0]?.trim();
  if (prefix && COMPANION_PET_ALIAS_MAP[prefix]) {
    return COMPANION_PET_ALIAS_MAP[prefix];
  }
  return 'dog';
}

export function getCompanionPetSpec(raw: unknown): CompanionPetSpec {
  const id = normalizeCompanionPetId(raw);
  return COMPANION_PET_BY_ID[id] ?? COMPANION_PET_SPECS[0];
}

export function isFlyingCompanionPet(raw: unknown): boolean {
  return FLYING_COMPANION_IDS.has(normalizeCompanionPetId(raw));
}

const PET_CHOICE_STORAGE_KEY = 'chatfxp-pet-choice-v1';
const PET_XP_STORAGE_KEY = 'chatfxp-pet-xp-v1';
export const PET_XP_PER_LEVEL = 40;

export function loadSavedPetChoice(): CompanionPetId {
  if (typeof window === 'undefined') return 'dog';
  try {
    const saved = window.localStorage.getItem(PET_CHOICE_STORAGE_KEY);
    if (saved) return normalizeCompanionPetId(saved);
  } catch {
    // ignore storage errors
  }
  return 'dog';
}

export function savePetChoice(petId: CompanionPetId | string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PET_CHOICE_STORAGE_KEY, normalizeCompanionPetId(petId));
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
  petId: CompanionPetId | string,
  treat: 'coffee' | 'mango',
): string {
  const petFirstName = getCompanionPetSpec(petId).nameHe.split(' · ')[0];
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
