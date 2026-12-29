import { useCallback, useEffect, useRef, useState } from 'react';
import {
  evaluateOppositeNudge,
  extractMemoryUpdate,
  type LivingProfileState,
} from './useLivingProfile';
import { subscribeCoreOsEvents } from '../lib/coreOsClient';
import {
  getRealisticTypingDelayMs,
  hasBeenSaidInThread,
  isDuplicateConsecutiveMessage,
  requestPersonaReply,
  type ThreadChatTurn,
} from '../lib/coherentChatReply';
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
  roomId: string;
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
  roomId?: string;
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
  messagesByRoom: Record<string, CircleChatMessage[]>;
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

export interface ChamberPersonaOverride {
  id: string;
  nameHe: string;
  roleHe: string;
  cityHe?: string;
  gender?: 'f' | 'm';
  avatarUrl?: string;
}

export interface ChatInteractionContext {
  threadId?: string;
  userId?: string | null;
  lockedPersonaId?: CirclePersonaId | null;
  chamberId?: string;
  overridePersona?: ChamberPersonaOverride | null;
  recentMessages?: ThreadChatTurn[];
  suppressReply?: boolean;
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

const DEFAULT_CIRCLE_ROOM_ID = 'topic-general';

const DEFAULT_STATE: MaslowSocialState = {
  stage: 1,
  interactionCount: 0,
  acceptedFriends: [],
  pendingFriendRequest: null,
  lastTopic: '',
  lastInviteAt: 0,
  deferredPersonas: [],
  messages: [],
  messagesByRoom: {},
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
    const rawFlat = Array.isArray(parsed.messages)
      ? parsed.messages.slice(-40).map((m) => ({
          ...m,
          roomId: typeof m.roomId === 'string' && m.roomId ? m.roomId : DEFAULT_CIRCLE_ROOM_ID,
        }))
      : [];
    const messagesByRoom: Record<string, CircleChatMessage[]> = {};
    if (parsed.messagesByRoom && typeof parsed.messagesByRoom === 'object') {
      for (const [rId, list] of Object.entries(parsed.messagesByRoom)) {
        if (Array.isArray(list)) {
          messagesByRoom[rId] = list.slice(-40).map((m) => ({
            ...m,
            roomId: rId,
          }));
        }
      }
    } else if (rawFlat.length > 0) {
      for (const m of rawFlat) {
        const rId = m.roomId || DEFAULT_CIRCLE_ROOM_ID;
        messagesByRoom[rId] = [...(messagesByRoom[rId] || []), m].slice(-40);
      }
    }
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
      messages: rawFlat,
      messagesByRoom,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function saveState(state: MaslowSocialState): void {
  if (typeof window === 'undefined') return;
  try {
    const trimmedByRoom: Record<string, CircleChatMessage[]> = {};
    for (const [rId, list] of Object.entries(state.messagesByRoom || {})) {
      if (Array.isArray(list) && list.length > 0) {
        trimmedByRoom[rId] = list.slice(-40);
      }
    }
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...state,
        messages: state.messages.slice(-40),
        messagesByRoom: trimmedByRoom,
      }),
    );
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

function personaIdToRole(id: CirclePersonaId): 'warm' | 'music' | 'sharp' | 'playful' {
  switch (id) {
    case 'maya':
      return 'music';
    case 'omer':
      return 'sharp';
    case 'daniel':
      return 'playful';
    default:
      return 'warm';
  }
}

/**
 * Short, natural Hebrew reactions ONLY for non-chat portal fidgets (music, poll, aura).
 * Never stuffs raw interest/tag lists and checks per-thread history to avoid repeating phrases.
 */
function buildFidgetReaction(params: {
  persona: CirclePersonaProfile;
  kind: Exclude<SocialInteractionKind, 'chat'>;
  topic?: string;
  livingProfile?: LivingProfileState;
  priorMessages: readonly CircleChatMessage[];
  seed: number;
}): { text: string; voiceNote?: CircleVoiceNote } {
  const { persona, kind, topic, livingProfile, priorMessages, seed } = params;
  const cleanTopic = (topic || '').trim().slice(0, 42);
  const sentiment = livingProfile?.selfSentiment || 'neutral';
  const energy = livingProfile?.userEnergy || 'steady';
  const recentTurns: ThreadChatTurn[] = priorMessages.slice(-12).map((m) => ({
    role: 'assistant',
    senderId: m.senderId,
    senderName: m.senderName,
    text: m.text,
  }));

  const pickUnseen = (candidates: readonly string[]): string => {
    const start = Math.abs(seed) % candidates.length;
    for (let i = 0; i < candidates.length; i += 1) {
      const candidate = candidates[(start + i) % candidates.length];
      if (!hasBeenSaidInThread(candidate, 'circle-fidgets', recentTurns)) {
        return candidate;
      }
    }
    return candidates[start];
  };

  if (persona.id === 'maya') {
    if (kind === 'music') {
      const trackLabel = cleanTopic || 'המיקס שבחרת';
      return {
        text: pickUnseen([
          `בחירה חזקה עם "${trackLabel}" 🎶 בדיוק הקצב של עכשיו.`,
          `"${trackLabel}" יושב בול על האווירה של השעה הזאת 🎧`,
          `אהבתי את "${trackLabel}"! אם בא לך להחליף סגנון אחר כך תגיד.`,
        ]),
      };
    }
    if (energy === 'wired_late' || sentiment === 'spiraling') {
      return {
        text: pickUnseen([
          'שמתי לך משהו רגוע יותר בתור הבא בנגן 🎧 לפעמים להוריד הילוך ברקע עושה פלאים.',
          'אפשר גם להשאיר רק צלילי מפל וציפורים ברקע ולנשום רגע.',
        ]),
      };
    }
    return {
      text: pickUnseen([
        'וייב מעולה היום 🎶 בא לך משהו רגוע ברקע או קצב שמרים?',
        'איזה סגנון הכי יושב לך טוב עכשיו?',
      ]),
    };
  }

  if (persona.id === 'daniel') {
    return {
      text: pickUnseen([
        'חחח אהבתי את הבחירה 😄 מה הדבר הכי מצחיק שקרה לך היום?',
        'אווירה טובה! יש לך תוכניות נחמדות להמשך היום?',
      ]),
    };
  }

  if (persona.id === 'omer') {
    return {
      text: pickUnseen([
        'אהבתי את הכיוון 💡 מה הדבר האחד שבא לך לסגור היום?',
        'בחירה חדה! מה התוכנית שלך לשעה הקרובה?',
      ]),
    };
  }

  if (kind === 'poll') {
    return {
      text: cleanTopic
        ? pickUnseen([
            `אהבתי את הבחירה שלך ב"${cleanTopic}" 🌿 מה משך אותך דווקא לזה?`,
            `מעניין שבחרת ב"${cleanTopic}" — יש לך סיפור מאחורי זה?`,
          ])
        : 'בחירה מעניינת! מה גרם לך ללכת על זה?',
    };
  }

  if (kind === 'aura') {
    return {
      text: pickUnseen([
        'העיצוב החדש שבחרת ממש נעים לעין ✨',
        'יפה ממש! מרגיש לגמרי שלך.',
      ]),
    };
  }

  return {
    text: pickUnseen([
      'איזה כיף שאתה כאן 🌿 איך עובר עליך היום עד עכשיו?',
      'מה קורה היום — רגוע או עמוס?',
    ]),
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
  const [quotaFallbackActive, setQuotaFallbackActive] = useState(false);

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
  const chatReplySeqRef = useRef<number>(0);
  const personalDmLockedRef = useRef<boolean>(false);
  const activeRoomIdRef = useRef<string>(DEFAULT_CIRCLE_ROOM_ID);
  const currentUserIdRef = useRef<string | null>(null);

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
              ...(prev.acceptedFriends ?? []),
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

  // Sync active room context + strict speaker lock when user enters a non-circle 1-on-1 DM
  const setPersonalDmLocked = useCallback(
    (locked: boolean, roomId?: string, userId?: string | null) => {
      personalDmLockedRef.current = locked;
      if (roomId && !locked) {
        activeRoomIdRef.current = roomId;
      }
      if (userId !== undefined) {
        currentUserIdRef.current = userId;
      }
      if (locked) {
        chatReplySeqRef.current += 1;
        clearScheduledTimers(true);
        setTypingIndicator(null);
        setLatestBubbleToast(null);
      }
    },
    [clearScheduledTimers],
  );

  const appendRoomCircleMessage = useCallback((roomId: string, msg: CircleChatMessage) => {
    setState((prev) => {
      const existingInRoom = (prev.messagesByRoom ?? {})[roomId] ?? [];
      const lastInRoom = existingInRoom[existingInRoom.length - 1];
      if (isDuplicateConsecutiveMessage(lastInRoom, msg.senderId, msg.text)) {
        return prev;
      }
      const nextRoomMsgs = [...existingInRoom, msg].slice(-40);
      return {
        ...prev,
        messages: [...(prev.messages ?? []), msg].slice(-40),
        messagesByRoom: {
          ...(prev.messagesByRoom ?? {}),
          [roomId]: nextRoomMsgs,
        },
      };
    });
  }, []);

  const deliverMessageWithTyping = useCallback(
    (
      persona: CirclePersonaProfile,
      payload: { text: string; voiceNote?: CircleVoiceNote },
      stage: MaslowStage,
      delayMs = getRealisticTypingDelayMs(),
      showToast = true,
      targetRoomId?: string,
    ) => {
      // PC-First: cancel any pending background chatter before replying to user
      clearScheduledTimers(true);

      const roomId = targetRoomId || activeRoomIdRef.current || DEFAULT_CIRCLE_ROOM_ID;
      const verb = persona.gender === 'f' ? 'מקלידה...' : 'מקליד...';
      setTypingIndicator({
        roomId,
        personaId: persona.id,
        displayName: persona.nameHe,
        labelHe: `${persona.nameHe} ${verb}`,
      });

      replyTimerRef.current = window.setTimeout(() => {
        const msg: CircleChatMessage = {
          id: `circle-${persona.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          roomId,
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
        appendRoomCircleMessage(roomId, msg);
        if (showToast && !personalDmLockedRef.current) {
          setLatestBubbleToast(msg);
          if (bubbleToastTimerRef.current) window.clearTimeout(bubbleToastTimerRef.current);
          bubbleToastTimerRef.current = window.setTimeout(() => {
            setLatestBubbleToast((curr) => (curr?.id === msg.id ? null : curr));
          }, 7500);
        }
      }, delayMs);
    },
    [appendRoomCircleMessage, clearScheduledTimers],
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
    (
      kind: SocialInteractionKind,
      topic?: string,
      userText?: string,
      chatContext?: ChatInteractionContext,
    ) => {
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

      // Strict Speaker Lock: never let circle personas reply into another person's private 1-on-1 DM
      if (
        chatContext?.suppressReply ||
        (personalDmLockedRef.current && !chatContext?.lockedPersonaId)
      ) {
        chatReplySeqRef.current += 1;
        clearScheduledTimers(true);
        setTypingIndicator(null);
        return;
      }

      // Compute fresh snapshot synchronously for Counter-Balance Opposite Nudge evaluation
      const freshLivingProfile =
        livingProfileRef.current && rawSignal
          ? extractMemoryUpdate(livingProfileRef.current, rawSignal, now)
          : livingProfileRef.current;

      // 1. Live context-aware reply path for actual chat messages (`#חדרים` or circle DM)
      if (kind === 'chat') {
        const threadId =
          chatContext?.threadId || activeRoomIdRef.current || DEFAULT_CIRCLE_ROOM_ID;
        const lockedId = chatContext?.lockedPersonaId || null;

        // If user is talking to a locked circle friend, ONLY that friend may reply.
        // In `#חדרים`, use accepted circle friends or default to נועה so live chat always responds.
        const availablePool: CirclePersonaId[] =
          prev.acceptedFriends.length > 0 ? prev.acceptedFriends : ['noa'];

        let responderId: CirclePersonaId;
        if (lockedId) {
          responderId = lockedId;
        } else {
          const recentTurns = freshLivingProfile?.lastPersonaIds || [];
          const lastResponder = recentTurns[recentTurns.length - 1];
          const nonRepeating =
            availablePool.length > 1 && lastResponder
              ? availablePool.filter((id) => id !== lastResponder)
              : availablePool;
          replySeedRef.current += 1;
          responderId = nonRepeating[replySeedRef.current % nonRepeating.length];
        }

        const persona = CIRCLE_PERSONAS[responderId];
        const chamberOverride = !lockedId ? chatContext?.overridePersona ?? null : null;
        const activePersonaId = chamberOverride?.id || persona.uid;
        const activePersonaName = chamberOverride?.nameHe || persona.nameHe;
        const activePersonaGender = chamberOverride?.gender || persona.gender;
        const activePersonaCity = chamberOverride?.cityHe || persona.cityHe;
        const activePersonaBio = chamberOverride
          ? `${chamberOverride.roleHe}${chamberOverride.cityHe ? ` · ${chamberOverride.cityHe}` : ''}`
          : `${persona.roleHe} · ${persona.cityHe}`;
        const activePersonaAvatar = chamberOverride?.avatarUrl || persona.avatarUrl;
        onRecordPersonaTurn?.(responderId);

        // Build exact last-8-message history isolated to this exact roomId
        const roomMsgs = prev.messagesByRoom[threadId] || [];
        const fallbackHistory: ThreadChatTurn[] = roomMsgs
          .filter((m) => (lockedId ? m.personaId === lockedId : true))
          .slice(-7)
          .map((m) => ({
            role: 'assistant' as const,
            senderId: m.senderId,
            senderName: m.senderName,
            text: m.text,
          }));
        const recentMessages: ThreadChatTurn[] =
          chatContext?.recentMessages && chatContext.recentMessages.length > 0
            ? chatContext.recentMessages.slice(-8)
            : [
                ...fallbackHistory,
                {
                  role: 'user' as const,
                  senderId: chatContext?.userId || currentUserIdRef.current || 'me',
                  senderName: 'אני',
                  text: (userText || '').trim(),
                },
              ].slice(-8);

        // Counter-Balance Opposite Nudge (only if accepted and not already said in this room)
        const oppositeNudge =
          prev.acceptedFriends.length > 0 && freshLivingProfile
            ? evaluateOppositeNudge(freshLivingProfile, now)
            : null;
        if (
          oppositeNudge &&
          !lockedId &&
          !chamberOverride &&
          !hasBeenSaidInThread(oppositeNudge.messageHe, threadId, recentMessages)
        ) {
          const nudgeResponderId: CirclePersonaId = prev.acceptedFriends.includes(
            oppositeNudge.suggestedPersona,
          )
            ? oppositeNudge.suggestedPersona
            : responderId;
          const nudgePersona = CIRCLE_PERSONAS[nudgeResponderId];
          onMarkOppositeNudgeDelivered?.();
          onRecordPersonaTurn?.(nudgeResponderId);
          deliverMessageWithTyping(
            nudgePersona,
            { text: oppositeNudge.messageHe },
            nextStage,
            getRealisticTypingDelayMs(),
            false,
            threadId,
          );
          return;
        }

        // Cancel any previous in-flight circle reply & show realistic 1.5–2.5s typing indicator scoped to roomId
        clearScheduledTimers(true);
        const seq = chatReplySeqRef.current + 1;
        chatReplySeqRef.current = seq;

        const verb = activePersonaGender === 'f' ? 'מקלידה...' : 'מקליד...';
        setTypingIndicator({
          roomId: threadId,
          personaId: persona.id,
          displayName: activePersonaName,
          labelHe: `${activePersonaName} ${verb}`,
        });

        const startedAt = Date.now();
        const targetDelayMs = getRealisticTypingDelayMs();

        void requestPersonaReply({
          threadId,
          userId: chatContext?.userId ?? currentUserIdRef.current,
          chamberId: chatContext?.chamberId,
          personaId: activePersonaId,
          personaName: activePersonaName,
          personaBio: activePersonaBio,
          personaGender: activePersonaGender,
          personaCity: activePersonaCity,
          personaRole: personaIdToRole(persona.id),
          recentMessages,
          userMessage: (userText || '').trim(),
        }).then((result) => {
          if (chatReplySeqRef.current !== seq) return;
          if (personalDmLockedRef.current && !lockedId) {
            setTypingIndicator(null);
            return;
          }
          setQuotaFallbackActive(Boolean(result.quotaFallback));
          const elapsed = Date.now() - startedAt;
          const remainingDelay = Math.max(0, targetDelayMs - elapsed);

          replyTimerRef.current = window.setTimeout(() => {
            if (chatReplySeqRef.current !== seq) return;
            if (personalDmLockedRef.current && !lockedId) {
              setTypingIndicator(null);
              return;
            }
            const msg: CircleChatMessage = {
              id: `circle-${activePersonaId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              roomId: threadId,
              personaId: persona.id,
              senderId: activePersonaId,
              senderName: activePersonaName,
              senderAvatar: activePersonaAvatar,
              text: result.text,
              stage: nextStage,
              createdAtMs: Date.now(),
            };
            setTypingIndicator(null);
            appendRoomCircleMessage(threadId, msg);
          }, remainingDelay);
        });
        return;
      }

      if (prev.acceptedFriends.length === 0) {
        return;
      }

      // 2. Non-chat portal fidget reactions (poll, music, aura)
      const recentTurns = freshLivingProfile?.lastPersonaIds || [];
      const lastResponder = recentTurns[recentTurns.length - 1];
      const nonRepeating =
        prev.acceptedFriends.length > 1 && lastResponder
          ? prev.acceptedFriends.filter((id) => id !== lastResponder)
          : prev.acceptedFriends;

      let responderId: CirclePersonaId | null = null;
      if (kind === 'music' && prev.acceptedFriends.includes('maya')) {
        responderId = 'maya';
      } else if (kind === 'poll' || kind === 'aura' || kind === 'music') {
        const idx = replySeedRef.current % nonRepeating.length;
        responderId = nonRepeating[idx];
      }

      if (responderId) {
        replySeedRef.current += 1;
        const persona = CIRCLE_PERSONAS[responderId];
        const targetRoomId = activeRoomIdRef.current || DEFAULT_CIRCLE_ROOM_ID;
        onRecordPersonaTurn?.(responderId);
        const reply = buildFidgetReaction({
          persona,
          kind,
          topic: nextTopic,
          livingProfile: freshLivingProfile,
          priorMessages: prev.messagesByRoom[targetRoomId] || prev.messages,
          seed: replySeedRef.current,
        });
        deliverMessageWithTyping(
          persona,
          reply,
          nextStage,
          getRealisticTypingDelayMs(),
          !personalDmLockedRef.current,
          targetRoomId,
        );
      }
    },
    [
      appendRoomCircleMessage,
      clearScheduledTimers,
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
        if (personalDmLockedRef.current) return;
        const persona = CIRCLE_PERSONAS[ev.personaId] || CIRCLE_PERSONAS.noa;
        const name = ev.displayNameHe || persona.nameHe;
        const gender = ev.gender || persona.gender;
        const verb = gender === 'f' ? 'מקלידה...' : 'מקליד...';
        const targetRoomId = activeRoomIdRef.current || DEFAULT_CIRCLE_ROOM_ID;
        setTypingIndicator({
          roomId: targetRoomId,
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
        const targetRoomId = activeRoomIdRef.current || DEFAULT_CIRCLE_ROOM_ID;
        setTypingIndicator(null);
        const msg: CircleChatMessage = {
          id: ev.id || `core-${persona.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          roomId: targetRoomId,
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
        appendRoomCircleMessage(targetRoomId, msg);
        if (!personalDmLockedRef.current) {
          setLatestBubbleToast(msg);
          if (bubbleToastTimerRef.current) window.clearTimeout(bubbleToastTimerRef.current);
          bubbleToastTimerRef.current = window.setTimeout(() => {
            setLatestBubbleToast((curr) => (curr?.id === msg.id ? null : curr));
          }, 7500);
        }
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
  }, [appendRoomCircleMessage]);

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
      const currentFriends = prev.acceptedFriends ?? [];
      const acceptedFriends = currentFriends.includes(pending.personaId)
        ? currentFriends
        : [...currentFriends, pending.personaId];
      const nextStage = computeMaslowStage(prev.interactionCount, acceptedFriends.length);
      return {
        ...prev,
        stage: nextStage,
        acceptedFriends,
        pendingFriendRequest: null,
        lastInviteAt: now,
        deferredPersonas: (prev.deferredPersonas ?? []).filter((id) => id !== pending.personaId),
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
    setState((prev) => {
      const currentDeferred = prev.deferredPersonas ?? [];
      return {
        ...prev,
        pendingFriendRequest: null,
        lastInviteAt: now,
        deferredPersonas: currentDeferred.includes(pending.personaId)
          ? currentDeferred
          : [...currentDeferred, pending.personaId],
      };
    });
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
    quotaFallbackActive,
    recordInteraction,
    signalUserTyping,
    setPersonalDmLocked,
    acceptFriendRequest,
    deferFriendRequest,
    dismissBubbleToast,
  };
}
