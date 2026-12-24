import type { AffiliateSlot, SemanticAffiliateOffer, SemanticMatchResult } from '../config/affiliates';
import { AFFILIATE_BADGE_HE } from '../config/affiliates';

export type CoreOsPersonaId = 'noa' | 'omer' | 'daniel' | 'maya';

export type CoreOsEventType =
  | 'post_seen'
  | 'profile_viewed'
  | 'group_joined'
  | 'poll_voted'
  | 'track_shared'
  | 'chat_message';

export interface CoreOsEventPayloadMap {
  post_seen: {
    postId: string;
    title: string;
    subsite?: string;
    authorName?: string;
    dwellMs: number;
  };
  profile_viewed: {
    targetUid: string;
    displayName: string;
    city?: string;
  };
  group_joined: {
    groupId: string;
    titleHe: string;
    kind?: 'group' | 'channel' | 'forum' | 'page';
  };
  poll_voted: {
    postId: string;
    title: string;
    optionText?: string;
  };
  track_shared: {
    titleHe: string;
    url: string;
    provider?: string;
  };
  chat_message: {
    text: string;
    roomId?: string;
    subsite?: string;
  };
}

export interface CoreOsOutboundEvent<T extends CoreOsEventType = CoreOsEventType> {
  eventId: string;
  sessionId: string;
  userId?: string;
  type: T;
  payload: CoreOsEventPayloadMap[T];
  timestamp: number;
  localHour: number;
}

export type CoreOsIncomingEvent =
  | {
      type: 'persona_typing';
      personaId: CoreOsPersonaId;
      displayNameHe?: string;
      gender?: 'f' | 'm';
      durationMs?: number;
    }
  | {
      type: 'persona_message';
      id?: string;
      personaId: CoreOsPersonaId;
      text: string;
      createdAtMs?: number;
    }
  | {
      type: 'voice_note';
      id?: string;
      personaId: CoreOsPersonaId;
      text?: string;
      spokenText: string;
      durationLabel?: string;
      createdAtMs?: number;
    }
  | {
      type: 'friend_request';
      personaId: CoreOsPersonaId;
      sharedPostTitle?: string;
      sharedGroupTitle?: string;
      reasonHe?: string;
    }
  | {
      type: 'native_offer';
      slot: AffiliateSlot;
      id: string;
      titleHe: string;
      subtitleHe?: string;
      ctaHe?: string;
      url: string;
      badgeHe?: string;
      cooldownHours?: number;
      matchedReasonHe?: string;
    };

type IncomingListener = (event: CoreOsIncomingEvent) => void;

const SESSION_KEY = 'chatfxp-coreos-session-v1';
const OFFLINE_QUEUE_KEY = 'chatfxp-coreos-queue-v1';
const INCOMING_WINDOW_EVENT = 'cfxp:coreos-incoming';
const MAX_QUEUED_EVENTS = 30;
const POST_DWELL_THRESHOLD_MS = 3000;

const VALID_PERSONA_IDS = new Set<CoreOsPersonaId>(['noa', 'omer', 'daniel', 'maya']);
const VALID_SLOTS = new Set<AffiliateSlot>(['deals', 'passport', 'digest']);

let cachedSessionId = '';
let activeUserId: string | undefined;
let seenPostIds = new Set<string>();
const listeners = new Set<IncomingListener>();

let streamRunning = false;
let streamSubscribers = 0;
let pollTimer: number | null = null;
let wsConn: WebSocket | null = null;
let lastCursorTs = 0;
let endpointUnavailableUntil = 0;
let consecutivePollErrors = 0;

function getSessionId(): string {
  if (cachedSessionId) return cachedSessionId;
  if (typeof window === 'undefined') return 'ssr-session';
  try {
    const existing = window.localStorage.getItem(SESSION_KEY);
    if (existing) {
      cachedSessionId = existing;
      return existing;
    }
    const fresh = `cos-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(SESSION_KEY, fresh);
    cachedSessionId = fresh;
    return fresh;
  } catch {
    cachedSessionId = `cos-${Date.now().toString(36)}`;
    return cachedSessionId;
  }
}

export function setCoreOsUserId(uid?: string | null): void {
  activeUserId = uid || undefined;
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function normalizePersonaId(raw: unknown): CoreOsPersonaId {
  if (typeof raw === 'string' && VALID_PERSONA_IDS.has(raw as CoreOsPersonaId)) {
    return raw as CoreOsPersonaId;
  }
  return 'noa';
}

function sanitizeIncomingEvent(raw: unknown): CoreOsIncomingEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const type = obj.type;

  if (type === 'persona_typing') {
    return {
      type: 'persona_typing',
      personaId: normalizePersonaId(obj.personaId),
      displayNameHe: typeof obj.displayNameHe === 'string' ? obj.displayNameHe.slice(0, 40) : undefined,
      gender: obj.gender === 'f' || obj.gender === 'm' ? obj.gender : undefined,
      durationMs:
        typeof obj.durationMs === 'number' && Number.isFinite(obj.durationMs)
          ? Math.max(800, Math.min(8000, obj.durationMs))
          : undefined,
    };
  }

  if (type === 'persona_message') {
    const text = typeof obj.text === 'string' ? obj.text.trim() : '';
    if (!text) return null;
    return {
      type: 'persona_message',
      id: typeof obj.id === 'string' ? obj.id : undefined,
      personaId: normalizePersonaId(obj.personaId),
      text: text.slice(0, 600),
      createdAtMs: typeof obj.createdAtMs === 'number' ? obj.createdAtMs : Date.now(),
    };
  }

  if (type === 'voice_note') {
    const spokenText = typeof obj.spokenText === 'string' ? obj.spokenText.trim() : '';
    if (!spokenText) return null;
    return {
      type: 'voice_note',
      id: typeof obj.id === 'string' ? obj.id : undefined,
      personaId: normalizePersonaId(obj.personaId),
      text: typeof obj.text === 'string' ? obj.text.trim().slice(0, 300) : 'שלחתי לך הודעה קולית קצרה:',
      spokenText: spokenText.slice(0, 400),
      durationLabel: typeof obj.durationLabel === 'string' ? obj.durationLabel.slice(0, 8) : '0:04',
      createdAtMs: typeof obj.createdAtMs === 'number' ? obj.createdAtMs : Date.now(),
    };
  }

  if (type === 'friend_request') {
    const sharedPostTitle =
      typeof obj.sharedPostTitle === 'string' ? obj.sharedPostTitle.trim().slice(0, 60) : undefined;
    const sharedGroupTitle =
      typeof obj.sharedGroupTitle === 'string' ? obj.sharedGroupTitle.trim().slice(0, 60) : undefined;
    const rawReason = typeof obj.reasonHe === 'string' ? obj.reasonHe.trim().slice(0, 140) : '';
    const derivedReason =
      rawReason ||
      (sharedPostTitle
        ? `שמה לב ששניכם קראתם את "${sharedPostTitle}" ורוצה להצטרף לחבר׳ה`
        : sharedGroupTitle
          ? `נפגשתם בקבוצה "${sharedGroupTitle}" ורוצה להתחבר`
          : 'רוצה להצטרף למעגל החבר׳ה שלך');
    return {
      type: 'friend_request',
      personaId: normalizePersonaId(obj.personaId),
      sharedPostTitle,
      sharedGroupTitle,
      reasonHe: derivedReason,
    };
  }

  if (type === 'native_offer') {
    const slot = obj.slot as AffiliateSlot;
    const url = typeof obj.url === 'string' ? obj.url.trim() : '';
    const titleHe = typeof obj.titleHe === 'string' ? obj.titleHe.trim() : '';
    const id = typeof obj.id === 'string' ? obj.id.trim() : '';
    if (!VALID_SLOTS.has(slot) || !titleHe || !id || !isSafeHttpUrl(url)) return null;
    return {
      type: 'native_offer',
      slot,
      id: id.slice(0, 64),
      titleHe: titleHe.slice(0, 120),
      subtitleHe: typeof obj.subtitleHe === 'string' ? obj.subtitleHe.trim().slice(0, 180) : '',
      ctaHe: typeof obj.ctaHe === 'string' ? obj.ctaHe.trim().slice(0, 40) : 'לפרטים',
      url,
      badgeHe: typeof obj.badgeHe === 'string' && obj.badgeHe.trim() ? obj.badgeHe.trim().slice(0, 30) : AFFILIATE_BADGE_HE,
      cooldownHours:
        typeof obj.cooldownHours === 'number' && Number.isFinite(obj.cooldownHours)
          ? Math.max(1, Math.min(168, obj.cooldownHours))
          : 24,
      matchedReasonHe:
        typeof obj.matchedReasonHe === 'string' ? obj.matchedReasonHe.trim().slice(0, 100) : '',
    };
  }

  return null;
}

export function toSemanticMatchFromCoreOffer(
  ev: Extract<CoreOsIncomingEvent, { type: 'native_offer' }>,
): SemanticMatchResult {
  const offer: SemanticAffiliateOffer = {
    id: ev.id,
    titleHe: ev.titleHe,
    subtitleHe: ev.subtitleHe || '',
    ctaHe: ev.ctaHe || 'לפרטים',
    domain: ev.slot === 'passport' ? 'travel_destination' : 'self_care_affirmation',
    semanticTerms: [],
    slots: [ev.slot],
    cooldownHours: ev.cooldownHours ?? 24,
    url: ev.url,
    badgeHe: ev.badgeHe || AFFILIATE_BADGE_HE,
  };
  return {
    offer,
    similarity: 1,
    matchedReasonHe: ev.matchedReasonHe || '',
  };
}

export function dispatchCoreOsIncomingEvent(raw: unknown): void {
  const clean = sanitizeIncomingEvent(raw);
  if (!clean) return;
  for (const fn of listeners) {
    try {
      fn(clean);
    } catch {
      // isolate subscriber errors
    }
  }
}

function enqueueOfflineEvent(ev: CoreOsOutboundEvent): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
    const prev: CoreOsOutboundEvent[] = raw ? JSON.parse(raw) : [];
    const next = [...prev, ev].slice(-MAX_QUEUED_EVENTS);
    window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

async function flushOfflineQueue(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (Date.now() < endpointUnavailableUntil) return;
  try {
    const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return;
    const queued: CoreOsOutboundEvent[] = JSON.parse(raw);
    if (!Array.isArray(queued) || queued.length === 0) return;

    const batch = queued.slice(0, 5);
    const res = await fetch('/api/core/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ batch }),
    });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) {
      endpointUnavailableUntil = Date.now() + 5 * 60 * 1000;
      return;
    }
    const remaining = queued.slice(batch.length);
    if (remaining.length === 0) {
      window.localStorage.removeItem(OFFLINE_QUEUE_KEY);
    } else {
      window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
    }
  } catch {
    endpointUnavailableUntil = Date.now() + 5 * 60 * 1000;
  }
}

/**
 * Sends a silent event to `/api/core/event` with graceful offline/local fallback.
 * If the Core OS responds with immediate inline events, they are routed straight to UI listeners.
 */
export async function sendCoreOsEvent<T extends CoreOsEventType>(
  type: T,
  payload: CoreOsEventPayloadMap[T],
): Promise<void> {
  const now = Date.now();
  const envelope: CoreOsOutboundEvent<T> = {
    eventId: `ev-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    sessionId: getSessionId(),
    userId: activeUserId,
    type,
    payload,
    timestamp: now,
    localHour: new Date(now).getHours(),
  };

  if (typeof window === 'undefined' || now < endpointUnavailableUntil) {
    enqueueOfflineEvent(envelope);
    return;
  }

  try {
    const res = await fetch('/api/core/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(envelope),
    });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) {
      // Worker not deployed yet or returned SPA fallback HTML — fall back silently
      endpointUnavailableUntil = Date.now() + 5 * 60 * 1000;
      enqueueOfflineEvent(envelope);
      return;
    }
    const data = (await res.json()) as { events?: unknown[]; wsUrl?: string };
    if (Array.isArray(data.events)) {
      for (const item of data.events) {
        dispatchCoreOsIncomingEvent(item);
      }
    }
    if (typeof data.wsUrl === 'string' && data.wsUrl.startsWith('ws')) {
      connectCoreOsWebSocket(data.wsUrl);
    }
  } catch {
    endpointUnavailableUntil = Date.now() + 5 * 60 * 1000;
    enqueueOfflineEvent(envelope);
  }
}

function connectCoreOsWebSocket(wsUrl: string): void {
  if (typeof window === 'undefined' || wsConn) return;
  try {
    const sock = new WebSocket(wsUrl);
    wsConn = sock;
    sock.onmessage = (msg) => {
      try {
        const parsed = JSON.parse(String(msg.data)) as { events?: unknown[] } | unknown;
        if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { events?: unknown[] }).events)) {
          for (const ev of (parsed as { events: unknown[] }).events) {
            dispatchCoreOsIncomingEvent(ev);
          }
        } else {
          dispatchCoreOsIncomingEvent(parsed);
        }
      } catch {
        // ignore malformed frames
      }
    };
    sock.onclose = () => {
      if (wsConn === sock) wsConn = null;
    };
    sock.onerror = () => {
      try {
        sock.close();
      } catch {
        // ignore
      }
    };
  } catch {
    wsConn = null;
  }
}

async function pollCoreOsOnce(): Promise<void> {
  if (typeof window === 'undefined' || !streamRunning) return;
  if (wsConn && wsConn.readyState === WebSocket.OPEN) {
    scheduleNextPoll(30_000);
    return;
  }
  if (Date.now() < endpointUnavailableUntil) {
    scheduleNextPoll(60_000);
    return;
  }

  try {
    const url = `/api/core/events?sessionId=${encodeURIComponent(getSessionId())}&since=${lastCursorTs}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) {
      consecutivePollErrors += 1;
      // Back off quietly when Core OS backend isn't deployed yet
      endpointUnavailableUntil = Date.now() + 5 * 60 * 1000;
      scheduleNextPoll(Math.min(300_000, 30_000 * consecutivePollErrors));
      return;
    }

    consecutivePollErrors = 0;
    const data = (await res.json()) as {
      events?: unknown[];
      cursorTs?: number;
      wsUrl?: string;
    };
    if (typeof data.cursorTs === 'number' && data.cursorTs > lastCursorTs) {
      lastCursorTs = data.cursorTs;
    } else {
      lastCursorTs = Date.now();
    }
    if (Array.isArray(data.events)) {
      for (const item of data.events) {
        dispatchCoreOsIncomingEvent(item);
      }
    }
    if (typeof data.wsUrl === 'string' && data.wsUrl.startsWith('ws')) {
      connectCoreOsWebSocket(data.wsUrl);
    }
    void flushOfflineQueue();
    scheduleNextPoll(20_000);
  } catch {
    consecutivePollErrors += 1;
    endpointUnavailableUntil = Date.now() + 5 * 60 * 1000;
    scheduleNextPoll(Math.min(300_000, 30_000 * consecutivePollErrors));
  }
}

function scheduleNextPoll(delayMs: number): void {
  if (typeof window === 'undefined' || !streamRunning) return;
  if (pollTimer !== null) window.clearTimeout(pollTimer);
  pollTimer = window.setTimeout(() => {
    void pollCoreOsOnce();
  }, delayMs);
}

function handleWindowIncoming(ev: Event): void {
  const ce = ev as CustomEvent<unknown>;
  if (ce.detail) dispatchCoreOsIncomingEvent(ce.detail);
}

function startCoreOsStreamInternal(): void {
  if (typeof window === 'undefined' || streamRunning) return;
  streamRunning = true;
  window.addEventListener(INCOMING_WINDOW_EVENT, handleWindowIncoming);
  scheduleNextPoll(2500);
}

function stopCoreOsStreamInternal(): void {
  if (typeof window === 'undefined' || !streamRunning) return;
  streamRunning = false;
  window.removeEventListener(INCOMING_WINDOW_EVENT, handleWindowIncoming);
  if (pollTimer !== null) {
    window.clearTimeout(pollTimer);
    pollTimer = null;
  }
  if (wsConn) {
    try {
      wsConn.close();
    } catch {
      // ignore
    }
    wsConn = null;
  }
}

/**
 * Subscribe to incoming Core OS events (`persona_typing`, `persona_message`,
 * `voice_note`, `friend_request`, `native_offer`). Automatically manages
 * the lightweight polling/WebSocket lifecycle while subscribers exist.
 */
export function subscribeCoreOsEvents(listener: IncomingListener): () => void {
  listeners.add(listener);
  streamSubscribers += 1;
  if (streamSubscribers === 1) {
    startCoreOsStreamInternal();
  }
  return () => {
    listeners.delete(listener);
    streamSubscribers = Math.max(0, streamSubscribers - 1);
    if (streamSubscribers === 0) {
      stopCoreOsStreamInternal();
    }
  };
}

// ── Reusable Post-in-View (> 3s) IntersectionObserver Manager ────────────────

interface TrackedPostMeta {
  postId: string;
  title: string;
  subsite?: string;
  authorName?: string;
}

const elementMetaMap = new WeakMap<Element, TrackedPostMeta>();
const elementTimerMap = new WeakMap<Element, number>();
let sharedObserver: IntersectionObserver | null = null;

function getSharedPostObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return null;
  if (sharedObserver) return sharedObserver;

  sharedObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const meta = elementMetaMap.get(entry.target);
        if (!meta) continue;
        if (seenPostIds.has(meta.postId)) {
          sharedObserver?.unobserve(entry.target);
          continue;
        }
        const existingTimer = elementTimerMap.get(entry.target);
        if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
          if (existingTimer === undefined) {
            const startedAt = Date.now();
            const timerId = window.setTimeout(() => {
              elementTimerMap.delete(entry.target);
              if (seenPostIds.has(meta.postId)) return;
              seenPostIds.add(meta.postId);
              if (seenPostIds.size > 200) {
                seenPostIds = new Set(Array.from(seenPostIds).slice(-100));
              }
              sharedObserver?.unobserve(entry.target);
              void sendCoreOsEvent('post_seen', {
                postId: meta.postId,
                title: meta.title,
                subsite: meta.subsite,
                authorName: meta.authorName,
                dwellMs: Date.now() - startedAt,
              });
            }, POST_DWELL_THRESHOLD_MS);
            elementTimerMap.set(entry.target, timerId);
          }
        } else if (existingTimer !== undefined) {
          window.clearTimeout(existingTimer);
          elementTimerMap.delete(entry.target);
        }
      }
    },
    { threshold: [0.45] },
  );

  return sharedObserver;
}

/**
 * Attach to any feed post `<article>` via ref callback (zero DOM wrapper / layout change).
 * Emits `post_seen` once the post remains at least 45% in viewport for > 3 seconds.
 */
export function observePostInView(el: Element | null, meta: TrackedPostMeta): void {
  if (!el || seenPostIds.has(meta.postId)) return;
  const observer = getSharedPostObserver();
  if (!observer) return;
  elementMetaMap.set(el, meta);
  observer.observe(el);
}
