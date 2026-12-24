export type CompanionPetId = 'dog' | 'cat' | 'bird';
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
] as const;

export const COMPANION_PET_BY_ID: Record<CompanionPetId, CompanionPetSpec> = {
  dog: COMPANION_PET_SPECS[0],
  cat: COMPANION_PET_SPECS[1],
  bird: COMPANION_PET_SPECS[2],
};

const PET_CHOICE_STORAGE_KEY = 'chatfxp-pet-choice-v1';

export function loadSavedPetChoice(): CompanionPetId {
  if (typeof window === 'undefined') return 'dog';
  try {
    const saved = window.localStorage.getItem(PET_CHOICE_STORAGE_KEY);
    if (saved === 'dog' || saved === 'cat' || saved === 'bird') return saved;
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

// Lightweight client event bus so likes, daily tasks, and social nudges trigger a happy hop cleanly
const HAPPY_EVENT = 'chatfxp:pet-happy-hop';
const TOSS_EVENT = 'chatfxp:pet-play-toss';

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
