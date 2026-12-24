import { useCallback, useEffect, useRef, useState } from 'react';
import {
  evaluateOppositeNudge,
  extractMemoryUpdate,
  type LivingMemoryFact,
  type LivingProfileState,
} from './useLivingProfile';
import { subscribeCoreOsEvents } from '../lib/coreOsClient';
import type { SubsiteId } from '../types/portal';

export type MaslowStage = 1 | 2 | 3 | 4 | 5;
export type CirclePersonaId = 'noa' | 'omer' | 'daniel' | 'maya';

export type SocialInteractionKind =
  | 'poll'
  | 'music'
  | 'aura'
  | 'chat'
  | 'reaction';

export interface CirclePersonaProfile {
  id: CirclePersonaId;
  uid: string;
  nameHe: string;
  gender: 'f' | 'm';
  cityHe: string;
  roleHe: string;
  avatarUrl: string;
  unlockStage: MaslowStage;
  inviteReasonHe: string;
}

export interface PendingCircleInvite {
  personaId: CirclePersonaId;
  stage: MaslowStage;
  reasonHe: string;
  createdAt: number;
}

export interface CircleVoiceNote {
  durationLabel: string;
  spokenText: string;
}

export interface CircleChatMessage {
  id: string;
  personaId: CirclePersonaId;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  text: string;
  voiceNote?: CircleVoiceNote;
  stage: MaslowStage;
  createdAtMs: number;
}

export interface CircleTypingIndicator {
  personaId: CirclePersonaId;
  displayName: string;
  labelHe: string;
}

export interface MaslowSocialState {
  stage: MaslowStage;
  interactionCount: number;
  acceptedFriends: CirclePersonaId[];
  pendingFriendRequest: PendingCircleInvite | null;
  lastTopic: string;
  lastInviteAt: number;
  deferredPersonas: CirclePersonaId[];
  messages: CircleChatMessage[];
}

/**
 * Exact contract expected later from Antigravity's `/api/social-state` Worker endpoint.
 */
export interface SocialStateApiPayload {
  userId?: string;
  stage: MaslowStage;
  interactionCount: number;
  acceptedFriends: CirclePersonaId[];
  pendingFriendRequest: PendingCircleInvite | null;
  lastTopic: string;
  lastInviteAt: number;
  updatedAt: string;
}

export interface SocialInteractionEventDetail {
  kind: SocialInteractionKind;
  topic?: string;
  text?: string;
  subsite?: SubsiteId;
}

const STORAGE_KEY = 'chatfxp-maslow-social-circle-v1';
const INTERACTION_EVENT = 'cfxp:social-circle-interaction';
const INVITE_COOLDOWN_MS = 5 * 60 * 1000; // Strict 5-minute anti-spam cooldown
const REALISTIC_TYPING_DELAY_MS = 2000; // 2-second realistic typing delay

function makePersonaAvatar(initials: string, bgA: string, bgB: string): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='${bgA}'/><stop offset='100%' stop-color='${bgB}'/></linearGradient></defs><rect width='80' height='80' rx='40' fill='url(#g)'/><text x='50%' y='54%' dominant-baseline='middle' text-anchor='middle' fill='#ffffff' font-family='system-ui,sans-serif' font-size='28' font-weight='700'>${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const CIRCLE_PERSONAS: Record<CirclePersonaId, CirclePersonaProfile> = {
  noa: {
    id: 'noa',
    uid: 'circle-noa',
    nameHe: 'נועה',
    gender: 'f',
    cityHe: 'תל אביב',
    roleHe: 'הקשבה, חום ושיחות טובות',
    avatarUrl: makePersonaAvatar('נ', '#e11d48', '#f59e0b'),
    unlockStage: 2,
    inviteReasonHe: 'שמה לב שאנחנו על אותו וייב ורוצה להצטרף לחבר׳ה שלך',
  },
  maya: {
    id: 'maya',
    uid: 'circle-maya',
    nameHe: 'מאיה',
    gender: 'f',
    cityHe: 'חיפה',
    roleHe: 'מוזיקה, מגה-מיקס ולילה',
    avatarUrl: makePersonaAvatar('מ', '#7c3aed', '#ec4899'),
    unlockStage: 3,
    inviteReasonHe: 'אהבה את הטעם שלך במוזיקה ומציעה להחליף המלצות',
  },
  omer: {
    id: 'omer',
    uid: 'circle-omer',
    nameHe: 'עומר',
    gender: 'm',
    cityHe: 'ירושלים',
    roleHe: 'רעיונות, סיעור מוחות ודחיפה קדימה',
    avatarUrl: makePersonaAvatar('ע', '#0f5e43', '#0284c7'),
    unlockStage: 4,
    inviteReasonHe: 'מחפש פרטנר לשיחות חדות ולסגור רעיונות ביחד',
  },
  daniel: {
    id: 'daniel',
    uid: 'circle-daniel',
    nameHe: 'דניאל',
    gender: 'm',
    cityHe: 'רמת גן',
    roleHe: 'הומור, קלילות והודעות קוליות',
    avatarUrl: makePersonaAvatar('ד', '#d97706', '#059669'),
    unlockStage: 5,
    inviteReasonHe: 'הבטיח לשמור על המצב רוח גבוה עם יציאות מצחיקות',
  },
};

export const CIRCLE_STAGE_LABELS_HE: Record<MaslowStage, string> = {
  1: 'היכרות ונינוחות',
  2: 'תחושת שייכות',
  3: 'הקול שלך במעגל',
  4: 'צמיחה וסיעור מוחות',
  5: 'המעגל השלם שלך',
};

const PERSONA_ORDER: readonly CirclePersonaId[] = ['noa', 'maya', 'omer', 'daniel'];

const DEFAULT_STATE: MaslowSocialState = {
  stage: 1,
  interactionCount: 0,
  acceptedFriends: [],
  pendingFriendRequest: null,
  lastTopic: '',
  lastInviteAt: 0,
  deferredPersonas: [],
  messages: [],
};

export function computeMaslowStage(interactionCount: number, acceptedCount: number): MaslowStage {
  const score = interactionCount + acceptedCount;
  if (score >= 14) return 5;
  if (score >= 9) return 4;
  if (score >= 5) return 3;
  if (score >= 2) return 2;
  return 1;
}

export function emitSocialInteraction(detail: SocialInteractionEventDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<SocialInteractionEventDetail>(INTERACTION_EVENT, { detail }));
}

function loadState(): MaslowSocialState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<MaslowSocialState>;
    const validIds = new Set<CirclePersonaId>(PERSONA_ORDER);
    const accepted = Array.isArray(parsed.acceptedFriends)
      ? parsed.acceptedFriends.filter((id): id is CirclePersonaId =>
          validIds.has(id as CirclePersonaId),
        )
      : [];
    const deferred = Array.isArray(parsed.deferredPersonas)
      ? parsed.deferredPersonas.filter((id): id is CirclePersonaId =>
          validIds.has(id as CirclePersonaId),
        )
      : [];
    const stageNum = parsed.stage;
    const stage: MaslowStage =
      stageNum === 1 || stageNum === 2 || stageNum === 3 || stageNum === 4 || stageNum === 5
        ? stageNum
        : computeMaslowStage(Number(parsed.interactionCount) || 0, accepted.length);
    return {
      stage,
      interactionCount: Math.max(0, Number(parsed.interactionCount) || 0),
      acceptedFriends: accepted,
      pendingFriendRequest:
        parsed.pendingFriendRequest &&
        validIds.has(parsed.pendingFriendRequest.personaId)
          ? parsed.pendingFriendRequest
          : null,
      lastTopic: typeof parsed.lastTopic === 'string' ? parsed.lastTopic : '',
      lastInviteAt: Number(parsed.lastInviteAt) || 0,
      deferredPersonas: deferred,
      messages: Array.isArray(parsed.messages) ? parsed.messages.slice(-40) : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function saveState(state: MaslowSocialState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      ...state,
      messages: state.messages.slice(-40),
    }));
  } catch {
    // ignore storage quota errors
  }
}

function buildWelcomeMessage(
  persona: CirclePersonaProfile,
  stage: MaslowStage,
  lastTopic: string,
): { text: string; voiceNote?: CircleVoiceNote } {
  const topicNote = lastTopic ? ` ראיתי שהתעסקת ב"${lastTopic.slice(0, 34)}"` : '';
  switch (persona.id) {
    case 'noa':
      return {
        text: `איזה כיף שהתחברנו! 🌿${topicNote ? `${topicNote}, סקרנת אותי.` : ''} אם מתחשק לך לשתף איך עובר היום או סתם להתייעץ על משהו קטן — אני כאן.`,
      };
    case 'maya':
      return {
        text: `היי! שמחה שאני במעגל שלך 🎧${topicNote ? ` אהבתי את הכיוון של ${lastTopic.slice(0, 30)}.` : ''} אם בא לך המלצה למיקס או פלייליסט לערב — תגיד מה המוד.`,
      };
    case 'omer':
      return {
        text: `אהלן! טוב שנכנסתי לחבר׳ה 💡${topicNote ? ` נגעת בנושא מעניין (${lastTopic.slice(0, 30)}).` : ''} כשבא לך לחשוב ביחד על רעיון או לפרק התלבטות — זרוק מילה ונעשה סדר.`,
      };
    case 'daniel':
      return {
        text: `יאללה נכנסתי רשמית לחבר׳ה! 😄 הבטחתי לשמור פה על אווירה טובה, שלחתי לך גם הקלטה קצרה:`,
        voiceNote: {
          durationLabel: '0:04',
          spokenText:
            stage >= 5
              ? 'אהלן! דניאל פה, איזה כיף שהמעגל סוף סוף שלם, יאללה עושים שמח!'
              : 'אהלן! דניאל כאן, שמח להצטרף לחבר׳ה, תגיד אם צריך להרים את המצב רוח!',
        },
      };
  }
}

function pickLatestRelevantFact(facts: readonly LivingMemoryFact[]): LivingMemoryFact | null {
  if (!facts || facts.length === 0) return null;
  const sorted = [...facts].sort((a, b) => b.mentionedAt - a.mentionedAt);
  return sorted[0] || null;
}

function buildContextualReply(params: {
  persona: CirclePersonaProfile;
  stage: MaslowStage;
  kind: SocialInteractionKind;
  topic?: string;
  userText?: string;
  subsite?: SubsiteId;
  livingProfile?: LivingProfileState;
  seed: number;
}): { text: string; voiceNote?: CircleVoiceNote } {
  const { persona, stage, kind, topic, userText, livingProfile, seed } = params;
  const cleanTopic = (topic || '').trim().slice(0, 42);
  const cleanUserText = (userText || '').trim();
  const pick = <T,>(arr: readonly T[]): T => arr[Math.abs(seed) % arr.length];
  const latestFact = livingProfile ? pickLatestRelevantFact(livingProfile.lifeContext) : null;
  const partnerMention = livingProfile?.partnerOrCloseMentionHe || '';
  const sentiment = livingProfile?.selfSentiment || 'neutral';
  const energy = livingProfile?.userEnergy || 'steady';

  // 1. Maya: mood-matched music & ambient shifts
  if (persona.id === 'maya') {
    if (kind === 'music') {
      const trackLabel = cleanTopic || 'המיקס שבחרת';
      return {
        text: pick([
          `בחירה חזקה עם "${trackLabel}" 🎶 בדיוק הקצב שיושב עליך טוב עכשיו!`,
          `אוי "${trackLabel}" בול על המוד של השעה הזאת 🎧 אם מתחשק לך לשנות כיוון אחר כך — תגיד/י ונשים משהו חדש בתור.`,
          `אהבתי את "${trackLabel}"! הוספתי לך עוד כמה כיוונים שיתאימו לאנרגיה שלך בתור הבא.`,
        ]),
      };
    }
    if (energy === 'wired_late' || sentiment === 'spiraling') {
      return {
        text: `החלפתי לך את התור הבא בנגן לפסנתר וצלילים רגועים יותר 🎧 לפעמים להוריד קצב ברקע ולנשום רגע משנה את כל הערב.`,
      };
    }
    if (sentiment === 'proud' || energy === 'high') {
      return {
        text: pick([
          `מגיע לאנרגיה הזו פסקול חגיגי! 🔥 הכנתי לך מיקסים מרימים בתור הבא בנגן 🎶`,
          `איזה וייב טוב הבאת היום 🎧 מגיע לך לשים משהו שמרים את כל החדר!`,
        ]),
      };
    }
    return {
      text: latestFact
        ? `שמעתי ש${latestFact.summaryHe} מעסיק אותך עכשיו 🎧 רוצה פסקול רגוע ברקע או דווקא משהו שמכניס אנרגיה?`
        : `מה הפסקול שלך להיום? 🎶 אם בא לך לשנות אווירה — אפשר גם להדליק רק את צלילי המפל והציפורים ברקע.`,
    };
  }

  // 2. Daniel: playful gossip, partner check-ins & warm humor (with Hebrew TTS voice-note bubbles)
  if (persona.id === 'daniel') {
    if (partnerMention) {
      return {
        text: pick([
          `רגע רגע, תעדכן/י אותי! 😄 איך הולך עם ${partnerMention}? יש חדשות עסיסיות או שהכל דבש?`,
          `אגב ${partnerMention} — תן/י עדכון קטן לחבר׳ה 👀 אנחנו פה בעדך מאה אחוז!`,
        ]),
      };
    }
    if (latestFact?.kind === 'milestone' || sentiment === 'proud') {
      return {
        text: `יאללה מגיע לך חגיגה על זה! 🎉 שלחתי לך הקלטה קצרה של פרגון:`,
        voiceNote: {
          durationLabel: '0:04',
          spokenText: 'וואו כל הכבוד! ממש שמח בשבילך, מגיע לך לעצור שנייה ולהתגאות בעצמך!',
        },
      };
    }
    if (stage >= 4) {
      return pick([
        {
          text: `חחח תקשיב/י, יש לי הרגשה שהולך להיות שבוע מעניין 😄 שלחתי לך תגובה קצרה:`,
          voiceNote: {
            durationLabel: '0:04',
            spokenText: 'אהלן! דניאל פה, רק מזכיר שאנחנו עפים על האנרגיה שלך היום!',
          },
        },
        {
          text: `נו תזרוק/י קצת רכילות טובה מהיום 👀 מה הדבר הכי מפתיע שקרה לך השבוע?`,
        },
      ]);
    }
    return {
      text: pick([
        `נו תן/י עדכון קטן — מה הסיפור הכי מצחיק או הזוי שראית היום? 😄`,
        `תמיד טוב להכניס קצת קלילות! אגב, דייט טוב או ערב עם חברים — מה יותר בא לך השבוע?`,
      ]),
    };
  }

  // 3. Omer: motivating pushback, fitness/habit check-in & structured next steps
  if (persona.id === 'omer') {
    if (latestFact?.kind === 'fitness') {
      return {
        text: pick([
          `אוהב את ההתמדה סביב ${latestFact.summaryHe} 💪 מתי האימון או ההליכה הבאה שלך? בוא נקבע את זה כבר עכשיו כדי שלא יתמסמס.`,
          `שמע/י, כל אימון כזה משנה את הראש לכל היום! מה היעד הקטן שלך להשבוע?`,
        ]),
      };
    }
    if (latestFact?.kind === 'career') {
      return {
        text: pick([
          `לגבי ${latestFact.summaryHe} — אחלה תנועה קדימה! מה צעד אחד ברור של 15 דקות שאפשר לסגור כבר היום בלי לדחות?`,
          `אני איתך, אבל מאתגר אותך בעדינות 💡 מה הדבר האחד שבאמת יזיז את המחט השבוע ולא סתם רעש רקע?`,
        ]),
      };
    }
    return {
      text: cleanUserText
        ? pick([
            `אהבתי את הכיוון! בוא לא נשאיר את זה רק במחשבות — מה צעד אחד קטן ומעשי שאפשר לעשות כבר היום?`,
            `נקודה חדה 🙌 אני אאתגר אותך בקטנה: אם היית צריך/ה לבחור פעולה אחת מוחשית לשעה הקרובה (מחוץ למסך!), על מה היית הולך/ת?`,
          ])
        : `יאללה שאלה של תכל׳ס 💡 מה דבר אחד קטן שאם תעשה/י אותו היום תרגיש/י בערב שסגרת ניצחון?`,
    };
  }

  // 4. Noa: supportive listening, celebrating personal milestones & warm emotional grounding
  if (latestFact?.kind === 'milestone') {
    return {
      text: pick([
        `ממש מרגש לשמוע על ${latestFact.summaryHe} 💛 תן/י לעצמך רגע אמיתי לעכל ולהתגאות בדרך שלך — איך מרגיש לך בלב היום?`,
        `אני כל כך שמחה ששתפת בזה 🌿 צעדים כאלה הם לא מובנים מאליהם. אנחנו כאן להקשיב בלי לחץ ובקצב שלך.`,
      ]),
    };
  }

  if (latestFact?.kind === 'family' || latestFact?.kind === 'relationship') {
    return {
      text: pick([
        `שומעת אותך לגמרי 💛 הדברים שקרובים לבית וללב באמת תופסים הכי הרבה מקום. רוצה לספר איך את/ה מרגיש/ה עם זה עכשיו?`,
        `תודה ששתפת בכנות כזו 🌿 לפעמים רק להניח את זה במילים כבר מוריד חצי מהעומס.`,
      ]),
    };
  }

  if (kind === 'poll') {
    return {
      text: `אהבתי את הבחירה שלך${cleanTopic ? ` ב"${cleanTopic}"` : ''} 🌿 תמיד מעניין לראות את הזווית האישית שלך — מה גרם לך לבחור דווקא בזה?`,
    };
  }

  if (kind === 'aura') {
    return {
      text: `השינוי שעשית למראה האישי ממש יפה ונעים לעין ✨ מרגיש לגמרי שלך!`,
    };
  }

  return {
    text: cleanUserText
      ? pick([
          `תודה ששתפת בזה בכזו כנות 💛 אני כאן ומקשיבה — איך האנרגיה שלך מרגישה היום באמת?`,
          `שומעת אותך לגמרי 🌿 יש הרבה אמת במה שכתבת. מה היה עושה לך את השעה הקרובה קצת יותר קלה ונעימה?`,
        ])
      : `איזה כיף שאת/ה פה 🌿 איך עובר עליך היום עד עכשיו — רגוע או עמוס?`,
  };
}

export function useMaslowSocialCircle(options: {
  activeSubsite: SubsiteId;
  currentTrackTitle?: string;
  livingProfile?: LivingProfileState;
  onIngestMemory?: (text: string, source?: 'chat' | 'post' | 'search' | 'feed' | 'poll') => void;
  onMarkOppositeNudgeDelivered?: () => void;
  onRecordPersonaTurn?: (personaId: CirclePersonaId) => void;
}) {
  const {
    activeSubsite,
    currentTrackTitle,
    livingProfile,
    onIngestMemory,
    onMarkOppositeNudgeDelivered,
    onRecordPersonaTurn,
  } = options;
  const [state, setState] = useState<MaslowSocialState>(loadState);
  const [typingIndicator, setTypingIndicator] = useState<CircleTypingIndicator | null>(null);
  const [latestBubbleToast, setLatestBubbleToast] = useState<CircleChatMessage | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;
  const livingProfileRef = useRef(livingProfile);
  livingProfileRef.current = livingProfile;

  const typingTimerRef = useRef<number | null>(null);
  const replyTimerRef = useRef<number | null>(null);
  const bgChatterTimerRef = useRef<number | null>(null);
  const bubbleToastTimerRef = useRef<number | null>(null);
  const lastTrackReactedRef = useRef<string>('');
  const replySeedRef = useRef<number>(1);

  // Persist to localStorage on every state update
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Optional non-blocking hydration from `/api/social-state` when Antigravity deploys the Worker
  useEffect(() => {
    let cancelled = false;
    const hydrate = async () => {
      try {
        const res = await fetch('/api/social-state', {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
        if (!res.ok || cancelled) return;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return;
        const remote = (await res.json()) as Partial<SocialStateApiPayload>;
        if (cancelled || typeof remote.interactionCount !== 'number') return;
        setState((prev) => {
          if ((remote.interactionCount || 0) <= prev.interactionCount) return prev;
          const validIds = new Set<CirclePersonaId>(PERSONA_ORDER);
          const mergedFriends = Array.from(
            new Set([
              ...prev.acceptedFriends,
              ...(Array.isArray(remote.acceptedFriends)
                ? remote.acceptedFriends.filter((id): id is CirclePersonaId =>
                    validIds.has(id as CirclePersonaId),
                  )
                : []),
            ]),
          );
          const nextCount = Math.max(prev.interactionCount, remote.interactionCount || 0);
          return {
            ...prev,
            interactionCount: nextCount,
            acceptedFriends: mergedFriends,
            stage: computeMaslowStage(nextCount, mergedFriends.length),
            lastTopic: remote.lastTopic || prev.lastTopic,
            lastInviteAt: Math.max(prev.lastInviteAt, Number(remote.lastInviteAt) || 0),
          };
        });
      } catch {
        // Local-first fallback stays silent and resilient until Worker is live
      }
    };
    void hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  const clearScheduledTimers = useCallback((includeReply = false) => {
    if (bgChatterTimerRef.current) {
      window.clearTimeout(bgChatterTimerRef.current);
      bgChatterTimerRef.current = null;
    }
    if (includeReply) {
      if (typingTimerRef.current) {
        window.clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }
      if (replyTimerRef.current) {
        window.clearTimeout(replyTimerRef.current);
        replyTimerRef.current = null;
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      clearScheduledTimers(true);
      if (bubbleToastTimerRef.current) window.clearTimeout(bubbleToastTimerRef.current);
    };
  }, [clearScheduledTimers]);

  // PC-First Priority: user typing immediately cancels background chatter
  const signalUserTyping = useCallback(() => {
    if (bgChatterTimerRef.current) {
      window.clearTimeout(bgChatterTimerRef.current);
      bgChatterTimerRef.current = null;
    }
  }, []);

  const deliverMessageWithTyping = useCallback(
    (
      persona: CirclePersonaProfile,
      payload: { text: string; voiceNote?: CircleVoiceNote },
      stage: MaslowStage,
      delayMs = REALISTIC_TYPING_DELAY_MS,
      showToast = true,
    ) => {
      // PC-First: cancel any pending background chatter before replying to user
      clearScheduledTimers(true);

      const verb = persona.gender === 'f' ? 'מקלידה...' : 'מקליד...';
      setTypingIndicator({
        personaId: persona.id,
        displayName: persona.nameHe,
        labelHe: `${persona.nameHe} ${verb}`,
      });

      replyTimerRef.current = window.setTimeout(() => {
        const msg: CircleChatMessage = {
          id: `circle-${persona.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          personaId: persona.id,
          senderId: persona.uid,
          senderName: persona.nameHe,
          senderAvatar: persona.avatarUrl,
          text: payload.text,
          voiceNote: payload.voiceNote,
          stage,
          createdAtMs: Date.now(),
        };
        setTypingIndicator(null);
        setState((prev) => ({
          ...prev,
          messages: [...prev.messages, msg].slice(-40),
        }));
        if (showToast) {
          setLatestBubbleToast(msg);
          if (bubbleToastTimerRef.current) window.clearTimeout(bubbleToastTimerRef.current);
          bubbleToastTimerRef.current = window.setTimeout(() => {
            setLatestBubbleToast((curr) => (curr?.id === msg.id ? null : curr));
          }, 7500);
        }
      }, delayMs);
    },
    [clearScheduledTimers],
  );

  // Pick next eligible persona to invite on stage transition respecting 5-min anti-spam cooldown
  const maybeCreatePendingInvite = (
    prev: MaslowSocialState,
    nextStage: MaslowStage,
    now: number,
  ): PendingCircleInvite | null => {
    if (prev.pendingFriendRequest) return prev.pendingFriendRequest;
    if (nextStage < 2) return null;
    if (prev.lastInviteAt > 0 && now - prev.lastInviteAt < INVITE_COOLDOWN_MS) {
      return null;
    }
    const candidateId = PERSONA_ORDER.find(
      (id) =>
        CIRCLE_PERSONAS[id].unlockStage <= nextStage &&
        !prev.acceptedFriends.includes(id),
    );
    if (!candidateId) return null;
    const persona = CIRCLE_PERSONAS[candidateId];
    return {
      personaId: candidateId,
      stage: nextStage,
      reasonHe: persona.inviteReasonHe,
      createdAt: now,
    };
  };

  const recordInteraction = useCallback(
    (kind: SocialInteractionKind, topic?: string, userText?: string) => {
      // PC-First: immediately yield any background chatter when user interacts with a fidget
      signalUserTyping();

      const now = Date.now();
      const prev = stateRef.current;
      const nextCount = prev.interactionCount + 1;
      const nextStage = computeMaslowStage(nextCount, prev.acceptedFriends.length);
      const nextTopic = (topic || userText || prev.lastTopic || '').trim().slice(0, 80);

      const newInvite = maybeCreatePendingInvite(prev, nextStage, now);
      const createdFreshInvite = Boolean(newInvite && !prev.pendingFriendRequest);

      const nextState: MaslowSocialState = {
        ...prev,
        stage: nextStage,
        interactionCount: nextCount,
        lastTopic: nextTopic,
        pendingFriendRequest: newInvite,
        lastInviteAt: createdFreshInvite ? now : prev.lastInviteAt,
      };
      setState(nextState);

      // Continuously ingest user message/topic into their Living Profile memory
      const rawSignal = (userText || topic || '').trim();
      if (rawSignal) {
        onIngestMemory?.(rawSignal, kind === 'chat' ? 'chat' : kind === 'poll' ? 'poll' : 'feed');
      }

      // Compute fresh snapshot synchronously for Counter-Balance Opposite Nudge evaluation
      const freshLivingProfile =
        livingProfileRef.current && rawSignal
          ? extractMemoryUpdate(livingProfileRef.current, rawSignal, now)
          : livingProfileRef.current;

      // Select an accepted circle friend to reply with Counter-Balance & Organic Social Variety
      if (prev.acceptedFriends.length > 0) {
        const oppositeNudge = freshLivingProfile
          ? evaluateOppositeNudge(freshLivingProfile, now)
          : null;

        if (oppositeNudge) {
          const nudgeResponderId: CirclePersonaId = prev.acceptedFriends.includes(
            oppositeNudge.suggestedPersona,
          )
            ? oppositeNudge.suggestedPersona
            : prev.acceptedFriends[0];
          const persona = CIRCLE_PERSONAS[nudgeResponderId];
          onMarkOppositeNudgeDelivered?.();
          onRecordPersonaTurn?.(nudgeResponderId);
          deliverMessageWithTyping(
            persona,
            { text: oppositeNudge.messageHe },
            nextStage,
            REALISTIC_TYPING_DELAY_MS,
            kind !== 'chat',
          );
          return;
        }

        // Organic Social Variety: avoid repeating the exact same friend back-to-back
        const recentTurns = freshLivingProfile?.lastPersonaIds || [];
        const lastResponder = recentTurns[recentTurns.length - 1];
        const nonRepeating =
          prev.acceptedFriends.length > 1 && lastResponder
            ? prev.acceptedFriends.filter((id) => id !== lastResponder)
            : prev.acceptedFriends;

        let responderId: CirclePersonaId | null = null;
        if (kind === 'music' && prev.acceptedFriends.includes('maya')) {
          responderId = 'maya';
        } else if (
          freshLivingProfile?.partnerOrCloseMentionHe &&
          kind === 'chat' &&
          nonRepeating.includes('daniel') &&
          replySeedRef.current % 3 === 0
        ) {
          responderId = 'daniel';
        } else if (
          freshLivingProfile?.lifeContext.some((f) => f.kind === 'fitness' || f.kind === 'career') &&
          kind === 'chat' &&
          nonRepeating.includes('omer') &&
          replySeedRef.current % 3 === 1
        ) {
          responderId = 'omer';
        } else if (kind === 'chat' || kind === 'poll' || kind === 'aura' || kind === 'music') {
          const idx = replySeedRef.current % nonRepeating.length;
          responderId = nonRepeating[idx];
        }

        if (responderId) {
          replySeedRef.current += 1;
          const persona = CIRCLE_PERSONAS[responderId];
          onRecordPersonaTurn?.(responderId);
          const reply = buildContextualReply({
            persona,
            stage: nextStage,
            kind,
            topic: nextTopic,
            userText,
            subsite: activeSubsite,
            livingProfile: freshLivingProfile,
            seed: replySeedRef.current,
          });
          deliverMessageWithTyping(persona, reply, nextStage, REALISTIC_TYPING_DELAY_MS, kind !== 'chat');
        }
      }
    },
    [
      activeSubsite,
      deliverMessageWithTyping,
      signalUserTyping,
      onIngestMemory,
      onMarkOppositeNudgeDelivered,
      onRecordPersonaTurn,
    ],
  );

  // Listen for cross-component fidget interaction events (e.g. music track switches in ContextMediaDock)
  useEffect(() => {
    const handler = (ev: Event) => {
      const ce = ev as CustomEvent<SocialInteractionEventDetail>;
      if (!ce.detail) return;
      recordInteraction(ce.detail.kind, ce.detail.topic, ce.detail.text);
    };
    window.addEventListener(INTERACTION_EVENT, handler);
    return () => window.removeEventListener(INTERACTION_EVENT, handler);
  }, [recordInteraction]);

  // Listen for incoming Core OS events (persona_typing, persona_message, voice_note, friend_request)
  useEffect(() => {
    return subscribeCoreOsEvents((ev) => {
      if (ev.type === 'persona_typing') {
        const persona = CIRCLE_PERSONAS[ev.personaId] || CIRCLE_PERSONAS.noa;
        const name = ev.displayNameHe || persona.nameHe;
        const gender = ev.gender || persona.gender;
        const verb = gender === 'f' ? 'מקלידה...' : 'מקליד...';
        setTypingIndicator({
          personaId: persona.id,
          displayName: name,
          labelHe: `${name} ${verb}`,
        });
        if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
        typingTimerRef.current = window.setTimeout(() => {
          setTypingIndicator((curr) => (curr?.personaId === persona.id ? null : curr));
        }, ev.durationMs ?? 3500);
        return;
      }

      if (ev.type === 'persona_message' || ev.type === 'voice_note') {
        const persona = CIRCLE_PERSONAS[ev.personaId] || CIRCLE_PERSONAS.noa;
        setTypingIndicator(null);
        const msg: CircleChatMessage = {
          id: ev.id || `core-${persona.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          personaId: persona.id,
          senderId: persona.uid,
          senderName: persona.nameHe,
          senderAvatar: persona.avatarUrl,
          text:
            ev.type === 'voice_note'
              ? ev.text || 'שלחתי לך הודעה קולית קצרה:'
              : ev.text,
          voiceNote:
            ev.type === 'voice_note'
              ? {
                  durationLabel: ev.durationLabel || '0:04',
                  spokenText: ev.spokenText,
                }
              : undefined,
          stage: stateRef.current.stage,
          createdAtMs: ev.createdAtMs || Date.now(),
        };
        setState((prev) => ({
          ...prev,
          messages: [...prev.messages, msg].slice(-40),
        }));
        setLatestBubbleToast(msg);
        if (bubbleToastTimerRef.current) window.clearTimeout(bubbleToastTimerRef.current);
        bubbleToastTimerRef.current = window.setTimeout(() => {
          setLatestBubbleToast((curr) => (curr?.id === msg.id ? null : curr));
        }, 7500);
        return;
      }

      if (ev.type === 'friend_request') {
        const persona = CIRCLE_PERSONAS[ev.personaId] || CIRCLE_PERSONAS.noa;
        const now = Date.now();
        setState((prev) => {
          if (prev.acceptedFriends.includes(persona.id)) return prev;
          return {
            ...prev,
            pendingFriendRequest: {
              personaId: persona.id,
              stage: Math.max(prev.stage, 2) as MaslowStage,
              reasonHe: ev.reasonHe || persona.inviteReasonHe,
              createdAt: now,
            },
            lastInviteAt: now,
          };
        });
      }
    });
  }, []);

  // React softly when user actively switches to a new playing music track (deduplicated)
  useEffect(() => {
    const clean = (currentTrackTitle || '').trim();
    if (!clean || clean === lastTrackReactedRef.current) return;
    if (!lastTrackReactedRef.current) {
      // Skip initial page-load title so we don't trigger before user action
      lastTrackReactedRef.current = clean;
      return;
    }
    lastTrackReactedRef.current = clean;
    recordInteraction('music', clean);
  }, [currentTrackTitle, recordInteraction]);

  const acceptFriendRequest = useCallback(() => {
    const pending = stateRef.current.pendingFriendRequest;
    if (!pending) return;
    const persona = CIRCLE_PERSONAS[pending.personaId];
    const now = Date.now();

    setState((prev) => {
      const acceptedFriends = prev.acceptedFriends.includes(pending.personaId)
        ? prev.acceptedFriends
        : [...prev.acceptedFriends, pending.personaId];
      const nextStage = computeMaslowStage(prev.interactionCount, acceptedFriends.length);
      return {
        ...prev,
        stage: nextStage,
        acceptedFriends,
        pendingFriendRequest: null,
        lastInviteAt: now,
        deferredPersonas: prev.deferredPersonas.filter((id) => id !== pending.personaId),
      };
    });

    // Realistic 2-second typing delay followed by warm Hebrew welcome message
    const welcome = buildWelcomeMessage(
      persona,
      stateRef.current.stage,
      stateRef.current.lastTopic,
    );
    deliverMessageWithTyping(persona, welcome, stateRef.current.stage, REALISTIC_TYPING_DELAY_MS, true);
  }, [deliverMessageWithTyping]);

  const deferFriendRequest = useCallback(() => {
    const pending = stateRef.current.pendingFriendRequest;
    if (!pending) return;
    const now = Date.now();
    setState((prev) => ({
      ...prev,
      pendingFriendRequest: null,
      lastInviteAt: now,
      deferredPersonas: prev.deferredPersonas.includes(pending.personaId)
        ? prev.deferredPersonas
        : [...prev.deferredPersonas, pending.personaId],
    }));
  }, []);

  const dismissBubbleToast = useCallback(() => {
    setLatestBubbleToast(null);
  }, []);

  return {
    state,
    stageLabelHe: CIRCLE_STAGE_LABELS_HE[state.stage],
    acceptedProfiles: state.acceptedFriends.map((id) => CIRCLE_PERSONAS[id]),
    pendingInvite: state.pendingFriendRequest
      ? {
          invite: state.pendingFriendRequest,
          persona: CIRCLE_PERSONAS[state.pendingFriendRequest.personaId],
        }
      : null,
    typingIndicator,
    latestBubbleToast,
    recordInteraction,
    signalUserTyping,
    acceptFriendRequest,
    deferFriendRequest,
    dismissBubbleToast,
  };
}
