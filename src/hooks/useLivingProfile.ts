import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GlobalTravelZoneId } from '../config/interestsAndTravel';
import {
  matchSemanticAffiliateOffers,
  type AffiliateSlot,
  type SemanticAffiliateOffer,
  type SemanticMatchResult,
} from '../config/affiliates';
import { subscribeCoreOsEvents, toSemanticMatchFromCoreOffer } from '../lib/coreOsClient';

export type MemoryFactKind =
  | 'relationship'
  | 'milestone'
  | 'career'
  | 'fitness'
  | 'family'
  | 'wellbeing'
  | 'interest'
  | 'travel_plan';

export interface LivingMemoryFact {
  id: string;
  kind: MemoryFactKind;
  summaryHe: string;
  keywords: string[];
  mentionedAt: number;
  recallCount: number;
}

export type UserEnergyLevel = 'low' | 'steady' | 'high' | 'wired_late';
export type UserSelfSentiment =
  | 'spiraling'
  | 'self_critical'
  | 'neutral'
  | 'proud'
  | 'energized';

export type OppositeNudgeKind = 'sleep' | 'hydrate_pause' | 'move_walk' | 'gym_reset';

export interface OppositeNudgeDecision {
  kind: OppositeNudgeKind;
  reasonHe: string;
  suggestedPersona: 'noa' | 'omer' | 'maya';
  messageHe: string;
  musicCue: MusicMoodCue;
}

export type MusicMoodCue = 'calm_winddown' | 'uplift_focus' | 'celebration' | 'steady_flow';

export interface LivingProfileState {
  profileId: string;
  lifeContext: LivingMemoryFact[];
  partnerOrCloseMentionHe: string;
  userEnergy: UserEnergyLevel;
  selfSentiment: UserSelfSentiment;
  activeHours: number[];
  lastOppositeNudgeAt: number;
  lastPersonaIds: string[];
  offerCooldowns: Record<string, number>;
  digestChipDismissedUntil: number;
  updatedAt: number;
}

export interface LivingMemorySignalDetail {
  text: string;
  source?: 'chat' | 'post' | 'search' | 'feed' | 'poll';
}

/**
 * Exact Durable Object + Cloudflare `[[agent_memory]]` API contract expected from Antigravity.
 * - GET  /api/living-profile?profileId=<id>
 * - POST /api/living-profile  (ingests new memory snippet into user's DO + agent_memory)
 * - POST /api/affiliates/match (semantic similarity over `affiliates:catalog` with cooldowns)
 */
export interface LivingProfileWorkerPayload {
  profileId: string;
  lifeContext: LivingMemoryFact[];
  partnerOrCloseMentionHe?: string;
  userEnergy: UserEnergyLevel;
  selfSentiment: UserSelfSentiment;
  offerCooldowns?: Record<string, number>;
  updatedAt: string;
}

const STORAGE_KEY = 'chatfxp-living-profile-v1';
const MEMORY_SIGNAL_EVENT = 'cfxp:living-memory-signal';
const DIGEST_DISMISS_MS = 24 * 60 * 60 * 1000; // 24-hour reset
const OPPOSITE_NUDGE_COOLDOWN_MS = 20 * 60 * 1000; // Never nag: at most once every 20 minutes

function createProfileId(): string {
  return `lp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function getDefaultState(): LivingProfileState {
  return {
    profileId: createProfileId(),
    lifeContext: [],
    partnerOrCloseMentionHe: '',
    userEnergy: 'steady',
    selfSentiment: 'neutral',
    activeHours: [new Date().getHours()],
    lastOppositeNudgeAt: 0,
    lastPersonaIds: [],
    offerCooldowns: {},
    digestChipDismissedUntil: 0,
    updatedAt: Date.now(),
  };
}

function loadState(): LivingProfileState {
  if (typeof window === 'undefined') return getDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<LivingProfileState>;
    return {
      profileId: typeof parsed.profileId === 'string' && parsed.profileId ? parsed.profileId : createProfileId(),
      lifeContext: Array.isArray(parsed.lifeContext) ? parsed.lifeContext.slice(-24) : [],
      partnerOrCloseMentionHe:
        typeof parsed.partnerOrCloseMentionHe === 'string' ? parsed.partnerOrCloseMentionHe : '',
      userEnergy: parsed.userEnergy || 'steady',
      selfSentiment: parsed.selfSentiment || 'neutral',
      activeHours: Array.isArray(parsed.activeHours) ? parsed.activeHours.slice(-16) : [new Date().getHours()],
      lastOppositeNudgeAt: Number(parsed.lastOppositeNudgeAt) || 0,
      lastPersonaIds: Array.isArray(parsed.lastPersonaIds) ? parsed.lastPersonaIds.slice(-6) : [],
      offerCooldowns:
        parsed.offerCooldowns && typeof parsed.offerCooldowns === 'object' ? parsed.offerCooldowns : {},
      digestChipDismissedUntil: Number(parsed.digestChipDismissedUntil) || 0,
      updatedAt: Number(parsed.updatedAt) || Date.now(),
    };
  } catch {
    return getDefaultState();
  }
}

function saveState(state: LivingProfileState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...state,
        lifeContext: state.lifeContext.slice(-24),
        lastPersonaIds: state.lastPersonaIds.slice(-6),
      }),
    );
  } catch {
    // ignore quota errors
  }
}

/**
 * Lightweight cross-component bridge so chat messages, posts, and searches
 * continuously enrich the user's individualized living profile.
 */
export function emitLivingMemorySignal(detail: LivingMemorySignalDetail): void {
  if (typeof window === 'undefined') return;
  if (!detail.text || detail.text.trim().length < 2) return;
  window.dispatchEvent(new CustomEvent<LivingMemorySignalDetail>(MEMORY_SIGNAL_EVENT, { detail }));
}

interface ExtractionRule {
  id: string;
  kind: MemoryFactKind;
  summaryHe: string;
  triggers: readonly string[];
  keywords: readonly string[];
}

const MEMORY_EXTRACTION_RULES: readonly ExtractionRule[] = [
  {
    id: 'mem-pregnancy',
    kind: 'milestone',
    summaryHe: 'מסע הריון וציפייה לתינוק',
    triggers: ['הריון', 'בהריון', 'בדיקת דופק', 'לידה', 'תינוק', 'תינוקת', 'עגלה', 'הנקה', 'pregnant', 'pregnancy'],
    keywords: ['הריון', 'תינוק', 'לידה', 'ויטמינים', 'הורות'],
  },
  {
    id: 'mem-queer-trans-milestone',
    kind: 'milestone',
    summaryHe: 'צעד אישי אמיץ ומשמעותי בדרך שלך',
    triggers: ['יצאתי מהארון', 'הורמונים', 'טרנס', 'קוויר', 'תהליך', 'שינוי שם', 'גאה בעצמי', 'מצעד', 'transition', 'queer', 'trans'],
    keywords: ['תהליך', 'טיפוח', 'גאווה', 'ביטחון עצמי', 'שגרה'],
  },
  {
    id: 'mem-fitness-goal',
    kind: 'fitness',
    summaryHe: 'שגרת אימונים, ריצה ושמירה על הכושר',
    triggers: ['חדר כושר', 'אימון', 'ריצה', 'מרתון', 'פילאטיס', 'יוגה', 'משקולות', 'הליכה', 'כושר', 'gym', 'workout', 'running'],
    keywords: ['אימון', 'חדר כושר', 'ריצה', 'כושר', 'חלבון', 'התאוששות'],
  },
  {
    id: 'mem-career-growth',
    kind: 'career',
    summaryHe: 'התקדמות בעבודה, קריירה או פרויקט חדש',
    triggers: ['עבודה חדשה', 'ראיון', 'קידום', 'פרויקט', 'סטארטאפ', 'בוס', 'תואר', 'מבחן', 'לימודים', 'פרילנס', 'קוד', 'job', 'career'],
    keywords: ['עבודה', 'קריירה', 'ראיון', 'פרויקט', 'לימודים', 'לפטופ'],
  },
  {
    id: 'mem-partner-relationship',
    kind: 'relationship',
    summaryHe: 'זוגיות, דייטים ומישהו קרוב ללב',
    triggers: ['בן הזוג', 'בת הזוג', 'חבר שלי', 'חברה שלי', 'בעלי', 'אשתי', 'דייט', 'זוגיות', 'פרידה', 'קראש', 'partner', 'date'],
    keywords: ['זוגיות', 'דייט', 'קשר', 'אהבה'],
  },
  {
    id: 'mem-family-home',
    kind: 'family',
    summaryHe: 'בית, משפחה ורגעים קרובים',
    triggers: ['אמא', 'אבא', 'הורים', 'ילדים', 'משפחה', 'מעבר דירה', 'שבת אצל', 'ארוחת שישי', 'family', 'home'],
    keywords: ['משפחה', 'בית', 'ילדים', 'הורים', 'אירוח'],
  },
  {
    id: 'mem-sleep-stress',
    kind: 'wellbeing',
    summaryHe: 'עומס, עייפות או צורך בשנת לילה טובה יותר',
    triggers: ['לא נרדם', 'לא נרדמת', 'נדודי שינה', 'ער בלילה', 'עייף מת', 'עייפה', 'לחוץ', 'לחוצה', 'חרדה', 'עומס', 'insomnia', 'cant sleep'],
    keywords: ['שינה', 'עייף', 'מתח', 'מנוחה', 'הרגעה'],
  },
  {
    id: 'mem-privacy-remote',
    kind: 'interest',
    summaryHe: 'עבודה מרחוק, טכנולוגיה ופרטיות ברשת',
    triggers: ['עבודה מרחוק', 'נווד דיגיטלי', 'אבטחה', 'פרטיות', 'vpn', 'מחשב חדש', 'חומרה', 'גיימינג'],
    keywords: ['פרטיות', 'אבטחה', 'vpn', 'עבודה מרחוק', 'מחשב'],
  },
  {
    id: 'mem-travel-explicit',
    kind: 'travel_plan',
    summaryHe: 'תכנון טיסה או חופשה קרובה',
    triggers: ['טיסה ל', 'טס ל', 'טסה ל', 'מתכנן טיול', 'מתכננת טיול', 'חופשה ב', 'כרטיס טיסה', 'בנגקוק', 'טוקיו', 'ברלין', 'ניו יורק', 'אילת'],
    keywords: ['טיסה', 'חופשה', 'טיול'],
  },
];

const SPIRALING_MARKERS = [
  'לא שווה',
  'שונא את עצמי',
  'שונאת את עצמי',
  'נכשלתי',
  'אין לי כוח לחיות',
  'הכל קורס',
  'תקוע בחיים',
  'תקועה בחיים',
  'אפס',
  'חרדה מטורפת',
  'נמאס לי מעצמי',
  'לבד לגמרי',
  'spiraling',
  'hate myself',
];

const SELF_CRITICAL_MARKERS = [
  'לא מספיק טוב',
  'לא מספיק טובה',
  'איזה טעות',
  'מפחד להכשל',
  'מפחדת להכשל',
  'לא מצליח',
  'לא מצליחה',
  'עייף מזה',
  'מתוסכל',
  'מתוסכלת',
  'מבזבז את הזמן',
  'דוחה הכל',
  'סתם גולל',
];

const PROUD_MARKERS = [
  'הצלחתי',
  'סיימתי',
  'קיבלתי',
  'גאה בעצמי',
  'עברתי',
  'עשיתי את זה',
  'איזה כיף',
  'מאושר',
  'מאושרת',
  'שיא אישי',
  'בשעה טובה',
  'מזל טוב',
];

const LOW_ENERGY_MARKERS = [
  'עייף',
  'עייפה',
  'גמור',
  'גמורה',
  'בלי אנרגיה',
  'אין לי כוח',
  'משועמם',
  'משועממת',
  'שחוק',
  'שחוקה',
  'לא ישנתי',
];

const HIGH_ENERGY_MARKERS = [
  'מלא אנרגיה',
  'בא לי',
  'יאללה',
  'מוטיבציה',
  'מתרגש',
  'מתרגשת',
  'אש',
  'טירוף',
];

function extractPartnerSnippet(rawText: string): string | null {
  const m = rawText.match(/(?:בן הזוג|בת הזוג|החבר שלי|החברה שלי|בעלי|אשתי|הדייט שלי)\s*([^\n,.!?]{0,24})/);
  if (!m) return null;
  return m[0].trim().slice(0, 36);
}

/**
 * Pure extraction step that ingests one user message/signal into their living memory.
 */
export function extractMemoryUpdate(
  prev: LivingProfileState,
  rawText: string,
  now = Date.now(),
): LivingProfileState {
  const clean = rawText.trim();
  if (!clean) return prev;
  const lower = clean.toLowerCase();
  const hour = new Date(now).getHours();

  // 1. Extract concrete life facts & milestones
  const nextFacts = [...(prev.lifeContext ?? [])];
  for (const rule of MEMORY_EXTRACTION_RULES) {
    const matchedTrigger = rule.triggers.find((t) => lower.includes(t.toLowerCase()));
    if (!matchedTrigger) continue;
    const existingIdx = nextFacts.findIndex((f) => f.id === rule.id);
    const dynamicKeywords = Array.from(new Set([...(rule.keywords ?? []), matchedTrigger]));
    if (existingIdx >= 0) {
      const existing = nextFacts[existingIdx];
      nextFacts[existingIdx] = {
        ...existing,
        keywords: Array.from(new Set([...(existing.keywords ?? []), ...dynamicKeywords])).slice(0, 12),
        mentionedAt: now,
        recallCount: (existing.recallCount ?? 0) + 1,
      };
    } else {
      nextFacts.push({
        id: rule.id,
        kind: rule.kind,
        summaryHe: rule.summaryHe,
        keywords: dynamicKeywords,
        mentionedAt: now,
        recallCount: 1,
      });
    }
  }

  // Also capture explicit destination names if the user actually mentioned a travel plan
  if (lower.includes('טיסה') || lower.includes('טיול') || lower.includes('חופשה') || lower.includes('טס')) {
    const destKeywords = [
      'תאילנד',
      'בנגקוק',
      'אירופה',
      'ברלין',
      'אתונה',
      'לונדון',
      'יפן',
      'טוקיו',
      'ניו יורק',
      'ארהב',
      'דרום אמריקה',
      'אילת',
    ].filter((d) => lower.includes(d));
    if (destKeywords.length > 0) {
      const travelIdx = nextFacts.findIndex((f) => f.id === 'mem-travel-explicit');
      if (travelIdx >= 0) {
        nextFacts[travelIdx] = {
          ...nextFacts[travelIdx],
          keywords: Array.from(new Set([...(nextFacts[travelIdx]?.keywords ?? []), ...destKeywords])),
          mentionedAt: now,
          recallCount: (nextFacts[travelIdx]?.recallCount ?? 0) + 1,
        };
      }
    }
  }

  const partnerMention = extractPartnerSnippet(clean) || prev.partnerOrCloseMentionHe;

  // 2. Evaluate selfSentiment
  let nextSentiment: UserSelfSentiment = prev.selfSentiment;
  if (SPIRALING_MARKERS.some((m) => lower.includes(m))) {
    nextSentiment = 'spiraling';
  } else if (SELF_CRITICAL_MARKERS.some((m) => lower.includes(m))) {
    nextSentiment = 'self_critical';
  } else if (PROUD_MARKERS.some((m) => lower.includes(m))) {
    nextSentiment = 'proud';
  } else if (HIGH_ENERGY_MARKERS.some((m) => lower.includes(m))) {
    nextSentiment = 'energized';
  } else if (prev.selfSentiment === 'spiraling' || prev.selfSentiment === 'self_critical') {
    // Gently recover toward neutral when user shifts to calm conversation
    nextSentiment = 'neutral';
  }

  // 3. Evaluate userEnergy + daily rhythm
  let nextEnergy: UserEnergyLevel = prev.userEnergy;
  if (hour >= 0 && hour < 5) {
    nextEnergy = 'wired_late';
  } else if (LOW_ENERGY_MARKERS.some((m) => lower.includes(m))) {
    nextEnergy = 'low';
  } else if (HIGH_ENERGY_MARKERS.some((m) => lower.includes(m)) || nextSentiment === 'proud') {
    nextEnergy = 'high';
  } else {
    nextEnergy = 'steady';
  }

  return {
    ...prev,
    lifeContext: nextFacts.slice(-24),
    partnerOrCloseMentionHe: partnerMention,
    userEnergy: nextEnergy,
    selfSentiment: nextSentiment,
    activeHours: [...(prev.activeHours ?? []).slice(-15), hour],
    updatedAt: now,
  };
}

/**
 * Counter-Balance ("Opposite Nudge") Strategy:
 * Evaluates userEnergy, selfSentiment, and late-night rhythm BEFORE generating a persona reply.
 * Recommends a caring opposite action instead of reinforcing passive scrolling or spiraling.
 */
export function evaluateOppositeNudge(
  profile: LivingProfileState,
  now = Date.now(),
): OppositeNudgeDecision | null {
  if (profile.lastOppositeNudgeAt > 0 && now - profile.lastOppositeNudgeAt < OPPOSITE_NUDGE_COOLDOWN_MS) {
    return null;
  }

  const hour = new Date(now).getHours();

  // 1. Awake too late (00:00–04:59) -> warm sleep & screen-break nudge
  if (hour >= 0 && hour < 5 || profile.userEnergy === 'wired_late') {
    return {
      kind: 'sleep',
      reasonHe: 'שעה מאוחרת בלילה',
      suggestedPersona: 'noa',
      messageHe:
        'רגע כנה ממני 🌙 השעה כבר ממש מאוחרת — שים/י את הטלפון בצד, כוס מים ולישון. אנחנו פה גם מחר בבוקר, ותקום/י עם ראש הרבה יותר נקי.',
      musicCue: 'calm_winddown',
    };
  }

  // 2. Spiraling / overwhelmed -> grounding opposite nudge (water + 10-minute walk)
  if (profile.selfSentiment === 'spiraling') {
    return {
      kind: 'hydrate_pause',
      reasonHe: 'עומס רגשי ודפוס מחשבות כבד',
      suggestedPersona: 'noa',
      messageHe:
        'עוצרת אותך רגע בחיבוק 🌿 אל תישאר/י מול המסך כשזה כבד כל כך. קום/י עכשיו לשתות כוס מים קרים, תפתח/י חלון או צא/י ל-10 דקות הליכה בחוץ — אפילו בלי טלפון.',
      musicCue: 'calm_winddown',
    };
  }

  // 3. Self-critical -> motivating pushback + physical reset (omer)
  if (profile.selfSentiment === 'self_critical') {
    return {
      kind: 'move_walk',
      reasonHe: 'ביקורת עצמית גבוהה',
      suggestedPersona: 'omer',
      messageHe:
        'תעצור שנייה עם ההלקאה העצמית הזו 🙌 אתה הרבה יותר קשה עם עצמך ממה שמגיע לך. קום רגע מהמסך, תעשה סיבוב קטן בחוץ או קפה טוב — וכשנחזור נפרק רק צעד אחד קטן.',
      musicCue: 'uplift_focus',
    };
  }

  // 4. Daytime low-energy scroll slump -> gym / coffee / fresh-air opposite nudge
  if (profile.userEnergy === 'low') {
    return {
      kind: 'gym_reset',
      reasonHe: 'עייפות וגלילה פסיבית',
      suggestedPersona: 'omer',
      messageHe:
        'מרגיש שנגמרה הסוללה מול המסך ⚡ במקום להמשיך לגלול — מה אומר/ת על כוס מים או קפה קטן, ואולי אימון קצר או הליכה של רבע שעה? זה הופך את היום לגמרי.',
      musicCue: 'uplift_focus',
    };
  }

  return null;
}

export function deriveMusicMoodCue(profile: LivingProfileState): MusicMoodCue {
  if (profile.userEnergy === 'wired_late' || profile.selfSentiment === 'spiraling') {
    return 'calm_winddown';
  }
  if (profile.selfSentiment === 'proud' || profile.selfSentiment === 'energized' || profile.userEnergy === 'high') {
    return 'celebration';
  }
  if (profile.userEnergy === 'low' || profile.selfSentiment === 'self_critical') {
    return 'uplift_focus';
  }
  return 'steady_flow';
}

export function useLivingProfile() {
  const [state, setState] = useState<LivingProfileState>(loadState);
  const [remoteCatalog, setRemoteCatalog] = useState<SemanticAffiliateOffer[] | undefined>(undefined);
  const [liveCoreOffers, setLiveCoreOffers] = useState<
    Partial<Record<AffiliateSlot, SemanticMatchResult>>
  >({});
  const stateRef = useRef(state);
  stateRef.current = state;

  // Listen for live Core OS `native_offer` events and slot them into Deals, Passport, or Daily Digest
  useEffect(() => {
    return subscribeCoreOsEvents((ev) => {
      if (ev.type !== 'native_offer') return;
      const match = toSemanticMatchFromCoreOffer(ev);
      setLiveCoreOffers((prev) => ({
        ...prev,
        [ev.slot]: match,
      }));
    });
  }, []);

  // Persist locally on every update
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Non-blocking hydration from Cloudflare Durable Object (`[[agent_memory]]`) + `affiliates:catalog`
  useEffect(() => {
    let cancelled = false;
    const hydrate = async () => {
      try {
        const res = await fetch(
          `/api/living-profile?profileId=${encodeURIComponent(stateRef.current.profileId)}`,
          { method: 'GET', headers: { Accept: 'application/json' } },
        );
        if (!res.ok || cancelled) return;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return;
        const remote = (await res.json()) as Partial<LivingProfileWorkerPayload> & {
          catalog?: SemanticAffiliateOffer[];
        };
        if (cancelled) return;
        if (Array.isArray(remote.catalog) && remote.catalog.length > 0) {
          setRemoteCatalog(remote.catalog);
        }
        if (Array.isArray(remote.lifeContext) && remote.lifeContext.length > 0) {
          setState((prev) => {
            const byId = new Map((prev.lifeContext ?? []).map((f) => [f.id, f]));
            for (const rf of remote.lifeContext ?? []) {
              if (!rf || !rf.id) continue;
              const normalizedRf: LivingMemoryFact = {
                ...rf,
                keywords: Array.isArray(rf.keywords) ? rf.keywords : [],
              };
              const existing = byId.get(normalizedRf.id);
              if (!existing || normalizedRf.mentionedAt > existing.mentionedAt) {
                byId.set(normalizedRf.id, normalizedRf);
              }
            }
            return {
              ...prev,
              lifeContext: Array.from(byId.values()).slice(-24),
              partnerOrCloseMentionHe: remote.partnerOrCloseMentionHe || prev.partnerOrCloseMentionHe,
              offerCooldowns: { ...(prev.offerCooldowns ?? {}), ...(remote.offerCooldowns ?? {}) },
            };
          });
        }
      } catch {
        // Local living memory remains resilient until Antigravity deploys the Durable Object binding
      }
    };
    void hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  const ingestText = useCallback((text: string, source: LivingMemorySignalDetail['source'] = 'chat') => {
    const clean = (text || '').trim();
    if (clean.length < 2) return;
    setState((prev) => extractMemoryUpdate(prev, clean));

    // Fire-and-forget sync to Cloudflare DO `[[agent_memory]]` when live
    try {
      void fetch('/api/living-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId: stateRef.current.profileId,
          text: clean.slice(0, 400),
          source,
          localHour: new Date().getHours(),
        }),
      }).catch(() => {
        // Silent fallback when Worker is not deployed yet
      });
    } catch {
      // ignore
    }
  }, []);

  // Listen to cross-component living memory signals (chat, post composer, search, feed)
  useEffect(() => {
    const handler = (ev: Event) => {
      const ce = ev as CustomEvent<LivingMemorySignalDetail>;
      if (ce.detail?.text) ingestText(ce.detail.text, ce.detail.source);
    };
    window.addEventListener(MEMORY_SIGNAL_EVENT, handler);
    return () => window.removeEventListener(MEMORY_SIGNAL_EVENT, handler);
  }, [ingestText]);

  const markOppositeNudgeDelivered = useCallback(() => {
    setState((prev) => ({
      ...prev,
      lastOppositeNudgeAt: Date.now(),
      updatedAt: Date.now(),
    }));
  }, []);

  const recordPersonaTurn = useCallback((personaId: string) => {
    setState((prev) => ({
      ...prev,
      lastPersonaIds: [...(prev.lastPersonaIds ?? []).slice(-5), personaId],
    }));
  }, []);

  const markOfferCooldown = useCallback((offerId: string, cooldownHours = 24) => {
    const until = Date.now() + cooldownHours * 60 * 60 * 1000;
    setState((prev) => ({
      ...prev,
      offerCooldowns: {
        ...(prev.offerCooldowns ?? {}),
        [offerId]: until,
      },
      updatedAt: Date.now(),
    }));
  }, []);

  const dismissDigestChip = useCallback((offerId?: string) => {
    const now = Date.now();
    setState((prev) => ({
      ...prev,
      digestChipDismissedUntil: now + DIGEST_DISMISS_MS,
      offerCooldowns: offerId
        ? { ...(prev.offerCooldowns ?? {}), [offerId]: now + DIGEST_DISMISS_MS }
        : prev.offerCooldowns ?? {},
      updatedAt: now,
    }));
  }, []);

  const recalledTerms = useMemo(() => {
    const terms: string[] = [];
    for (const fact of state.lifeContext ?? []) {
      if (fact?.summaryHe) terms.push(fact.summaryHe);
      if (Array.isArray(fact?.keywords)) terms.push(...fact.keywords);
    }
    if (state.partnerOrCloseMentionHe) terms.push(state.partnerOrCloseMentionHe);
    if (state.userEnergy === 'wired_late' || state.selfSentiment === 'spiraling') {
      terms.push('שינה', 'מנוחה', 'הרגעה');
    } else if (state.userEnergy === 'low') {
      terms.push('עייף', 'הליכה', 'מנוחה');
    }
    return terms;
  }, [state.lifeContext, state.partnerOrCloseMentionHe, state.userEnergy, state.selfSentiment]);

  const getMatchedOffers = useCallback(
    (slot: AffiliateSlot, explicitCountry?: GlobalTravelZoneId | null, limit = 4): SemanticMatchResult[] => {
      const now = Date.now();
      const localMatches = matchSemanticAffiliateOffers({
        slot,
        recalledTerms,
        offerCooldowns: state.offerCooldowns,
        explicitCountry,
        now,
        limit,
        remoteCatalog,
      });

      const liveOffer = liveCoreOffers[slot];
      if (liveOffer && (state.offerCooldowns[liveOffer.offer.id] || 0) <= now) {
        const deduped = localMatches.filter((m) => m.offer.id !== liveOffer.offer.id);
        return [liveOffer, ...deduped].slice(0, limit);
      }

      return localMatches;
    },
    [recalledTerms, state.offerCooldowns, remoteCatalog, liveCoreOffers],
  );

  const musicMoodCue = useMemo(() => deriveMusicMoodCue(state), [state]);
  const isDigestChipDismissed = state.digestChipDismissedUntil > Date.now();

  return {
    profile: state,
    recalledTerms,
    musicMoodCue,
    isDigestChipDismissed,
    ingestText,
    markOppositeNudgeDelivered,
    recordPersonaTurn,
    markOfferCooldown,
    dismissDigestChip,
    getMatchedOffers,
    evaluateNudgeNow: () => evaluateOppositeNudge(stateRef.current),
  };
}
