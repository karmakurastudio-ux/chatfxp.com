import { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Timestamp,
} from 'firebase/firestore';
import {
  AlertCircle,
  AtSign,
  Film,
  Hash,
  MessageCircle,
  Mic,
  Pencil,
  Plus,
  Reply,
  RotateCcw,
  Search,
  Send,
  Smile,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  VALIDATION_LIMITS,
  type CallMode,
  type ChatMessage,
  type ChatRoom,
  type NativeSlotCard,
  type PublicProfile,
  type RoomMember,
  type SubsiteId,
} from '../types/portal';
import type { useRoomCall } from '../hooks/useRoomCall';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { LiveCallStage } from './LiveCallStage';
import { UserAvatar } from './PortalLogo';
import {
  EmojiPickerPopover,
  GifPickerPopover,
  RichContentRenderer,
} from './RichContentTools';
import { VoiceMicButton } from './SpeechControls';
import {
  getHebrewVoiceStatus,
  speakChamberReply,
  stopTts,
  type SpeechLang,
} from '../utils/webSpeech';
import {
  buildQuickOpenersForMatch,
  findSimulatedProfile,
  getSimTargetUidFromRoomId,
  isSimulatedDmRoomId,
  localMessagesToChatMessages,
  type LocalSimMessage,
} from '../utils/simSocialEngine';
import {
  extractMentionedSimProfile,
  insertMentionIntoText,
  ProfileMentionPicker,
} from './ProfileMentionPicker';
import {
  emitSocialStorageUpdate,
  resolvePublicProfileForPeek,
} from '../utils/profileLookup';
import type { CircleChatMessage, CircleTypingIndicator } from '../hooks/useMaslowSocialCircle';
import { CircleVoiceNoteBubble } from './SocialCircleInviteToast';
import { isDuplicateConsecutiveMessage } from '../lib/coherentChatReply';
import {
  getRoomLiveUserCount,
  getSeedMessagesForTopicRoom,
} from '../lib/portalPulseAndDrops';

interface RealTimeChatPanelProps {
  currentUserProfile: PublicProfile | null;
  currentUid: string | null;
  authReady: boolean;
  rooms: ChatRoom[];
  communityMembers: PublicProfile[];
  activeRoomId: string;
  activeSubsite: SubsiteId;
  suggestedRoomId: string;
  callState: ReturnType<typeof useRoomCall>;
  renderInlineCall?: boolean;
  onSelectRoom: (roomId: string) => void;
  onCreateTopicRoom: (name: string, topic: string) => Promise<void>;
  onStartDirectChat: (targetUid: string, targetName: string, prompt?: string) => Promise<void>;
  onStartDirectCall: (targetUid: string, targetName: string, mode: CallMode) => Promise<void>;
  onRequireLogin: () => void;
  onCloseMobile?: () => void;
  onOpenMusicPlayer?: () => void;
  musicPlayerOpen?: boolean;
  liveTypingHint?: { memberName: string; textHe: string } | null;
  isDrawer?: boolean;
  onApplyChatModerator?: () => void;
  hasAppliedForChat?: boolean;
  nativeSlotCard?: NativeSlotCard | null;
  canTrackNativeMetrics?: boolean;
  simMessagesMap?: Record<string, LocalSimMessage[]>;
  simTypingByRoom?: Record<string, string>;
  onSendSimMessage?: (roomId: string, text: string) => void;
  onDeleteSimMessage?: (roomId: string, msgId: string) => void;
  onMentionProfile?: (profile: PublicProfile, messageText: string) => void;
  onOpenProfilePeek?: (profile: PublicProfile) => void;
  onIncomingChatMessage?: (msg: {
    id: string;
    roomId: string;
    roomName: string;
    senderName: string;
    text: string;
  }) => void;
  circleMessages?: CircleChatMessage[];
  circleMessagesByRoom?: Record<string, CircleChatMessage[]>;
  circleTyping?: CircleTypingIndicator | null;
  quotaFallbackActive?: boolean;
  onUserTypingSignal?: () => void;
  onUserChatInteraction?: (
    text: string,
    meta: {
      roomId: string;
      roomType: ChatRoom['type'];
      isPersonalDm: boolean;
      targetUid?: string;
      chamberId?: string;
      personaId?: string;
      chamberPersona?: {
        id: string;
        nameHe: string;
        roleHe: string;
        cityHe?: string;
        gender?: 'f' | 'm';
      };
      recentMessages: Array<{
        role: 'user' | 'assistant';
        senderId: string;
        senderName: string;
        text: string;
      }>;
    },
  ) => void;
}

type ChatChamberId = 'general' | 'mystics' | 'nightlife' | 'ideas' | 'warm';

interface ChatChamberSpec {
  id: ChatChamberId;
  labelHe: string;
  personaId: string;
  personaNameHe: string;
  personaRoleHe: string;
  personaCityHe: string;
  personaGender: 'f' | 'm';
}

const CHAT_CHAMBERS: readonly ChatChamberSpec[] = [
  {
    id: 'general',
    labelHe: 'לובי',
    personaId: 'circle-noa',
    personaNameHe: 'נועה',
    personaRoleHe: 'הקשבה, חום ושיחות פתוחות',
    personaCityHe: 'תל אביב',
    personaGender: 'f',
  },
  {
    id: 'mystics',
    labelHe: 'מיסטיקה',
    personaId: 'mystics-oracle',
    personaNameHe: 'אליאור · לשכת המיסטיקה',
    personaRoleHe: 'שיחות אסטרולוגיה, סמלים, חלומות ורוחניות רגועה',
    personaCityHe: 'צפת',
    personaGender: 'm',
  },
  {
    id: 'nightlife',
    labelHe: 'מוזיקה',
    personaId: 'circle-maya',
    personaNameHe: 'מאיה',
    personaRoleHe: 'מוזיקה, סטים ולילה',
    personaCityHe: 'חיפה',
    personaGender: 'f',
  },
  {
    id: 'ideas',
    labelHe: 'רעיונות',
    personaId: 'circle-omer',
    personaNameHe: 'עומר',
    personaRoleHe: 'סיעור מוחות, טק ורעיונות חדים',
    personaCityHe: 'ירושלים',
    personaGender: 'm',
  },
  {
    id: 'warm',
    labelHe: 'שיחה',
    personaId: 'circle-daniel',
    personaNameHe: 'דניאל',
    personaRoleHe: 'קלילות, הומור ושיחת ערב',
    personaCityHe: 'רמת גן',
    personaGender: 'm',
  },
] as const;

const FRIENDS_STORAGE_KEY = 'chatfxp-friends-v1';
const CHAT_REACTIONS_KEY = 'chatfxp-chat-reactions-v1';
const CHAT_EDITS_KEY = 'chatfxp-chat-edits-v1';
const CHAMBER_VOICE_STORAGE_KEY = 'chatfxp-chamber-voice-v1';
const QUICK_REACTIONS = ['🔥', '😂', '❤️', '👍'] as const;

function loadChamberVoicePrefs(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CHAMBER_VOICE_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

interface FailedChatMessage {
  id: string;
  roomId: string;
  text: string;
  errorHe: string;
  createdAt: number;
}

function loadChatEditOverrides(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CHAT_EDITS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function loadFriends(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(FRIENDS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function loadMessageReactions(): Record<string, Record<string, number>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CHAT_REACTIONS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, Record<string, number>>) : {};
  } catch {
    return {};
  }
}

export function RealTimeChatPanel({
  currentUserProfile,
  currentUid,
  authReady,
  rooms,
  communityMembers,
  activeRoomId,
  activeSubsite,
  suggestedRoomId,
  callState,
  renderInlineCall = true,
  onSelectRoom,
  onCreateTopicRoom,
  onStartDirectChat,
  onStartDirectCall,
  onRequireLogin,
  onCloseMobile,
  onOpenMusicPlayer,
  musicPlayerOpen = false,
  liveTypingHint = null,
  isDrawer = false,
  onApplyChatModerator,
  hasAppliedForChat = false,
  nativeSlotCard = null,
  canTrackNativeMetrics = true,
  simMessagesMap = {},
  simTypingByRoom = {},
  onSendSimMessage,
  onDeleteSimMessage,
  onMentionProfile,
  onOpenProfilePeek,
  onIncomingChatMessage,
  circleMessages = [],
  circleMessagesByRoom,
  circleTyping = null,
  quotaFallbackActive = false,
  onUserTypingSignal,
  onUserChatInteraction,
}: RealTimeChatPanelProps) {
  const handlePeekMember = (uid?: string, name?: string, avatar?: string) => {
    if (!onOpenProfilePeek) return;
    const resolved = resolvePublicProfileForPeek(
      { uid, displayName: name, avatarUrl: avatar },
      communityMembers,
    );
    if (resolved) onOpenProfilePeek(resolved);
  };
  const [tab, setTab] = useState<'topic' | 'direct' | 'friends'>('topic');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [olderMessages, setOlderMessages] = useState<ChatMessage[]>([]);
  const [hasMoreOlderMessages, setHasMoreOlderMessages] = useState(false);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const oldestMsgDocRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [guestTopicMessagesByRoom, setGuestTopicMessagesByRoom] = useState<
    Record<string, ChatMessage[]>
  >({});
  const CHAT_PAGE_SIZE = 25;
  const [roomMembers, setRoomMembers] = useState<RoomMember[]>([]);
  const [membersListOpen, setMembersListOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isSelfTyping, setIsSelfTyping] = useState(false);
  const [sending, setSending] = useState(false);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomTopic, setNewRoomTopic] = useState('טכנולוגיה');

  // Next-gen chat features: Emoji/GIF/@mention tools, reply quoting, reactions, friends directory
  const [chatTool, setChatTool] = useState<'none' | 'emoji' | 'gif' | 'mention'>('none');
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [speechLang, setSpeechLang] = useState<SpeechLang>('he-IL');
  const [interimDictation, setInterimDictation] = useState('');
  const [activeChamberId, setActiveChamberId] = useState<ChatChamberId>('general');
  const [chamberVoiceMap, setChamberVoiceMap] =
    useState<Record<string, boolean>>(loadChamberVoicePrefs);
  const [voiceFallbackNotice, setVoiceFallbackNotice] = useState<string | null>(null);
  const lastSpokenReplyIdRef = useRef<string>('');
  const [friendSearch, setFriendSearch] = useState('');
  const [friendUids, setFriendUids] = useState<Set<string>>(loadFriends);
  const [msgReactions, setMsgReactions] =
    useState<Record<string, Record<string, number>>>(loadMessageReactions);
  const [editOverrides, setEditOverrides] = useState<Record<string, string>>(loadChatEditOverrides);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [failedMessages, setFailedMessages] = useState<FailedChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [listenerRetryTick, setListenerRetryTick] = useState(0);

  const endRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0];
  const isSimRoom = isSimulatedDmRoomId(activeRoom?.id);
  const isPersonalDm = isSimRoom || activeRoom?.type === 'direct';
  const lockedCircleUid = useMemo(() => {
    if (!isPersonalDm || isSimRoom) return null;
    return activeRoom?.participantIds?.find((id) => id.startsWith('circle-')) || null;
  }, [isPersonalDm, isSimRoom, activeRoom?.participantIds]);
  const simTargetProfile = useMemo(() => {
    if (!isSimRoom || !activeRoom?.id) return null;
    const tUid = getSimTargetUidFromRoomId(activeRoom.id);
    return tUid ? findSimulatedProfile(tUid) || null : null;
  }, [isSimRoom, activeRoom?.id]);
  const simTypingName = (activeRoom?.id && simTypingByRoom[activeRoom.id]) || '';
  const effectiveCircleTyping = useMemo(() => {
    if (!circleTyping) return null;
    // Strict room isolation: typing indicator only renders inside its matching roomId
    if (circleTyping.roomId && activeRoom?.id && circleTyping.roomId !== activeRoom.id) {
      return null;
    }
    if (!isPersonalDm) return circleTyping;
    // Strict Speaker Lock: in personal DMs, never show another persona typing
    return lockedCircleUid && `circle-${circleTyping.personaId}` === lockedCircleUid
      ? circleTyping
      : null;
  }, [circleTyping, activeRoom?.id, isPersonalDm, lockedCircleUid]);
  const roomScopedCircleMessages = useMemo(() => {
    const roomId = activeRoom?.id || '';
    if (!roomId) return [];
    if (circleMessagesByRoom) {
      return circleMessagesByRoom[roomId] || [];
    }
    return circleMessages.filter((cm) => cm.roomId === roomId);
  }, [activeRoom?.id, circleMessagesByRoom, circleMessages]);
  const circleVoiceNoteById = useMemo(() => {
    const map = new Map<string, CircleChatMessage['voiceNote']>();
    for (const cm of roomScopedCircleMessages) {
      if (cm.voiceNote) map.set(cm.id, cm.voiceNote);
    }
    return map;
  }, [roomScopedCircleMessages]);
  const displayedMessages = useMemo(() => {
    let base: ChatMessage[];
    if (isSimRoom && activeRoom?.id) {
      base = localMessagesToChatMessages(simMessagesMap[activeRoom.id] || []);
    } else if (olderMessages.length > 0) {
      const seenIds = new Set<string>();
      base = [];
      for (const m of [...olderMessages, ...messages]) {
        if (seenIds.has(m.id)) continue;
        seenIds.add(m.id);
        base.push(m);
      }
    } else {
      base = messages;
    }
    const mappedBase = base.map((m) =>
      editOverrides[m.id] ? { ...m, text: editOverrides[m.id] } : m,
    );

    const dedupeConsecutive = (list: ChatMessage[]): ChatMessage[] => {
      const out: ChatMessage[] = [];
      for (const item of list) {
        const prev = out[out.length - 1];
        if (isDuplicateConsecutiveMessage(prev, item.senderId, item.text)) {
          continue;
        }
        out.push(item);
      }
      return out;
    };

    // Strict Speaker Lock: never inject circle personas or topic seeds into another contact's 1-on-1 DM
    if (isPersonalDm && !lockedCircleUid) return dedupeConsecutive(mappedBase);
    const eligibleCircle = lockedCircleUid
      ? roomScopedCircleMessages.filter((cm) => cm.senderId === lockedCircleUid)
      : roomScopedCircleMessages;
    const roomId = activeRoom?.id || 'topic-general';
    const guestRoomMsgs =
      !isPersonalDm && activeRoom?.type === 'topic' ? guestTopicMessagesByRoom[roomId] || [] : [];
    const topicSeedMsgs =
      !isPersonalDm &&
      activeRoom?.type === 'topic' &&
      mappedBase.length === 0 &&
      guestRoomMsgs.length === 0 &&
      eligibleCircle.length === 0
        ? getSeedMessagesForTopicRoom(activeRoom)
        : [];
    const circleAsChat: ChatMessage[] = eligibleCircle.slice(-20).map((cm) => ({
      id: cm.id,
      roomId,
      senderId: cm.senderId,
      senderName: cm.senderName,
      senderAvatar: cm.senderAvatar,
      text: cm.text,
      createdAt: new Date(cm.createdAtMs).toISOString(),
    }));
    const toMs = (ts: ChatMessage['createdAt']): number => {
      if (!ts) return 0;
      if (typeof ts === 'string') {
        const parsed = Date.parse(ts);
        return Number.isNaN(parsed) ? 0 : parsed;
      }
      if (typeof (ts as Timestamp).toMillis === 'function') {
        return (ts as Timestamp).toMillis();
      }
      return 0;
    };
    const merged = [...topicSeedMsgs, ...mappedBase, ...guestRoomMsgs, ...circleAsChat].sort(
      (a, b) => toMs(a.createdAt) - toMs(b.createdAt),
    );
    return dedupeConsecutive(merged);
  }, [
    isSimRoom,
    isPersonalDm,
    lockedCircleUid,
    activeRoom,
    simMessagesMap,
    messages,
    olderMessages,
    guestTopicMessagesByRoom,
    editOverrides,
    roomScopedCircleMessages,
  ]);

  const activeRoomFailedMessages = useMemo(
    () => (activeRoom ? failedMessages.filter((f) => f.roomId === activeRoom.id) : []),
    [failedMessages, activeRoom],
  );

  useEffect(() => {
    setOlderMessages([]);
    setHasMoreOlderMessages(false);
    oldestMsgDocRef.current = null;
    setEditingMsgId(null);
    setConfirmDeleteId(null);
    setMessagesError(null);
    if (activeRoom && tab !== 'friends' && activeRoom.type !== tab) {
      setTab(activeRoom.type);
    }
  }, [activeRoom?.id]);

  // Brief debounced "writing..." feedback while composing a message + PC-First signal
  useEffect(() => {
    if (!inputText.trim()) {
      setIsSelfTyping(false);
      return;
    }
    setIsSelfTyping(true);
    onUserTypingSignal?.();
    const timer = window.setTimeout(() => setIsSelfTyping(false), 2200);
    return () => window.clearTimeout(timer);
  }, [inputText, onUserTypingSignal]);

  // Real-time Firestore listener for active room messages (skipped for in-house sim_dm rooms)
  useEffect(() => {
    if (!activeRoom?.id || isSimulatedDmRoomId(activeRoom.id)) {
      setMessages([]);
      setLoadingMessages(false);
      setMessagesError(null);
      return;
    }
    if (!authReady) {
      setMessages([]);
      setLoadingMessages(true);
      return;
    }

    if (!currentUid) {
      setMessages([]);
      setOlderMessages([]);
      setHasMoreOlderMessages(false);
      oldestMsgDocRef.current = null;
      setLoadingMessages(false);
      return;
    }

    setLoadingMessages(true);
    setMessagesError(null);
    const msgPath = `chatRooms/${activeRoom.id}/messages`;
    const q = query(
      collection(db, msgPath),
      orderBy('createdAt', 'desc'),
      orderBy(documentId(), 'desc'),
      limit(CHAT_PAGE_SIZE),
    );
    let initialLoaded = false;
    const seenMsgIds = new Set<string>();
    const activeRoomIdCopy = activeRoom.id;
    const activeRoomNameCopy = activeRoom.name;

    const unsub = onSnapshot(
      q,
      (snap) => {
        const chronological = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ChatMessage, 'id'>),
          }))
          .reverse();
        if (!initialLoaded) {
          for (const m of chronological) seenMsgIds.add(m.id);
          initialLoaded = true;
          if (!oldestMsgDocRef.current && snap.docs.length > 0) {
            oldestMsgDocRef.current = snap.docs[snap.docs.length - 1];
            setHasMoreOlderMessages(snap.docs.length >= CHAT_PAGE_SIZE);
          }
        } else {
          for (const m of chronological) {
            if (seenMsgIds.has(m.id)) continue;
            seenMsgIds.add(m.id);
            if (currentUid && m.senderId === currentUid) continue;
            onIncomingChatMessage?.({
              id: m.id,
              roomId: activeRoomIdCopy,
              roomName: activeRoomNameCopy,
              senderName: m.senderName || 'חבר בצ׳אט',
              text: m.text || 'הודעה חדשה בצ׳אט',
            });
          }
        }
        setMessages(chronological);
        setLoadingMessages(false);
        setMessagesError(null);
      },
      (err) => {
        setLoadingMessages(false);
        if (err instanceof Error && err.message.includes('permission')) {
          setMessages([]);
          return;
        }
        setMessagesError('לא הצלחנו לטעון את הודעות החדר כרגע.');
        handleFirestoreError(err, OperationType.LIST, msgPath);
      },
    );

    return unsub;
  }, [
    authReady,
    activeRoom?.id,
    activeRoom?.name,
    activeRoom?.isPublic,
    currentUid,
    onIncomingChatMessage,
    listenerRetryTick,
  ]);

  const handleLoadOlderMessages = async () => {
    if (
      !activeRoom?.id ||
      isSimulatedDmRoomId(activeRoom.id) ||
      !currentUid ||
      loadingOlderMessages ||
      !oldestMsgDocRef.current
    ) {
      return;
    }
    setLoadingOlderMessages(true);
    const msgPath = `chatRooms/${activeRoom.id}/messages`;
    try {
      const olderQ = query(
        collection(db, msgPath),
        orderBy('createdAt', 'desc'),
        orderBy(documentId(), 'desc'),
        startAfter(oldestMsgDocRef.current),
        limit(CHAT_PAGE_SIZE),
      );
      const snap = await getDocs(olderQ);
      if (snap.empty) {
        setHasMoreOlderMessages(false);
        return;
      }
      oldestMsgDocRef.current = snap.docs[snap.docs.length - 1];
      setHasMoreOlderMessages(snap.docs.length >= CHAT_PAGE_SIZE);
      const olderBatch = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        }))
        .reverse();
      setOlderMessages((prev) => [...olderBatch, ...prev]);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, msgPath);
    } finally {
      setLoadingOlderMessages(false);
    }
  };

  // Real-time Firestore room presence: subscribe to live users inside the active room
  useEffect(() => {
    if (!authReady || !activeRoom?.id || isSimulatedDmRoomId(activeRoom.id)) {
      setRoomMembers([]);
      return;
    }
    if (!activeRoom.isPublic && !currentUid) {
      setRoomMembers([]);
      return;
    }

    const membersPath = `chatRooms/${activeRoom.id}/members`;
    const q = query(collection(db, membersPath), limit(40));

    const isFresh = (m: RoomMember): boolean => {
      const ts = m.updatedAt || m.joinedAt;
      if (!ts) return true;
      if (typeof ts === 'string') {
        const ms = Date.parse(ts);
        return Number.isNaN(ms) || Date.now() - ms < 10 * 60_000;
      }
      const maybeTs = ts as Timestamp;
      if (typeof maybeTs.toMillis === 'function') {
        return Date.now() - maybeTs.toMillis() < 10 * 60_000;
      }
      return true;
    };

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as RoomMember)
          .filter(isFresh);
        setRoomMembers(list);
      },
      () => {
        setRoomMembers([]);
      },
    );

    return unsub;
  }, [authReady, activeRoom?.id, activeRoom?.isPublic, currentUid]);

  // Register current signed-in user's live presence inside the active room
  useEffect(() => {
    if (!authReady || !currentUid || !currentUserProfile || !activeRoom?.id) return;
    if (isSimulatedDmRoomId(activeRoom.id)) return;
    if (!activeRoom.isPublic && !activeRoom.participantIds.includes(currentUid)) return;

    const roomId = activeRoom.id;
    const memberRef = doc(db, `chatRooms/${roomId}/members`, currentUid);
    let created = false;

    const announcePresence = async () => {
      try {
        const base = {
          roomId,
          uid: currentUid,
          displayName: currentUserProfile.displayName.slice(0, VALIDATION_LIMITS.displayNameMax),
          avatarUrl: currentUserProfile.avatarUrl.slice(0, VALIDATION_LIMITS.avatarUrlMax),
          city: (currentUserProfile.city || 'תל אביב-יפו').slice(0, VALIDATION_LIMITS.cityMax),
          subsite: activeSubsite.slice(0, 32),
        };
        if (!created) {
          await setDoc(memberRef, {
            ...base,
            joinedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          created = true;
        } else {
          await updateDoc(memberRef, {
            ...base,
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Ignore transient offline errors
      }
    };

    void announcePresence();
    const heartbeat = window.setInterval(() => {
      void announcePresence();
    }, 45_000);

    return () => {
      window.clearInterval(heartbeat);
      void deleteDoc(memberRef).catch(() => {});
    };
  }, [
    authReady,
    currentUid,
    currentUserProfile?.displayName,
    currentUserProfile?.avatarUrl,
    currentUserProfile?.city,
    activeRoom?.id,
    activeRoom?.isPublic,
    activeSubsite,
  ]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [displayedMessages.length, simTypingName, effectiveCircleTyping?.personaId]);

  const filteredRooms = useMemo(() => {
    const list = rooms.filter((r) => r.type === (tab === 'friends' ? 'direct' : tab));
    if (tab !== 'topic' || !suggestedRoomId) return list;
    return [...list].sort((a, b) => {
      if (a.id === suggestedRoomId) return -1;
      if (b.id === suggestedRoomId) return 1;
      return 0;
    });
  }, [rooms, tab, suggestedRoomId]);

  // Combined live participant list for the active room (real Firestore members + active cam/mic peers + online community peers)
  const roomParticipants = useMemo(() => {
    type RoomParticipantRow = {
      uid: string;
      displayName: string;
      avatarUrl: string;
      city: string;
      statusLabel: string;
      isInLiveCall: boolean;
      hasCam: boolean;
      isLiveInRoom: boolean;
      isSelf: boolean;
    };

    const map = new Map<string, RoomParticipantRow>();

    for (const peer of callState.viewedRoomPeers) {
      map.set(peer.uid, {
        uid: peer.uid,
        displayName: peer.displayName,
        avatarUrl: peer.avatarUrl,
        city: '',
        statusLabel: peer.camEnabled ? 'בשידור מצלמה חי' : 'בשיחת מיקרופון חיה',
        isInLiveCall: true,
        hasCam: peer.camEnabled,
        isLiveInRoom: true,
        isSelf: peer.uid === currentUid,
      });
    }

    for (const m of roomMembers) {
      const existing = map.get(m.uid);
      if (existing) {
        existing.city = m.city || existing.city;
        continue;
      }
      map.set(m.uid, {
        uid: m.uid,
        displayName: m.displayName,
        avatarUrl: m.avatarUrl,
        city: m.city,
        statusLabel: 'מחובר/ת בחדר עכשיו',
        isInLiveCall: false,
        hasCam: false,
        isLiveInRoom: true,
        isSelf: m.uid === currentUid,
      });
    }

    // Include online members who share this room/subsite interest so users can discover same-minded people
    const roomTopicLower = (activeRoom?.topic || '').toLowerCase();
    const onlinePeers = communityMembers
      .filter((m) => m.isOnline && !map.has(m.uid))
      .sort((a, b) => {
        const aMatch = (a.topics || []).some((t) => roomTopicLower.includes(t.toLowerCase())) ? 1 : 0;
        const bMatch = (b.topics || []).some((t) => roomTopicLower.includes(t.toLowerCase())) ? 1 : 0;
        return bMatch - aMatch;
      })
      .slice(0, 8);

    for (const m of onlinePeers) {
      map.set(m.uid, {
        uid: m.uid,
        displayName: m.displayName,
        avatarUrl: m.avatarUrl,
        city: m.city,
        statusLabel: m.activityStatusHe || `מחובר/ת · ${m.city}`,
        isInLiveCall: false,
        hasCam: false,
        isLiveInRoom: false,
        isSelf: m.uid === currentUid,
      });
    }

    return Array.from(map.values()).sort((a, b) => {
      if (a.isInLiveCall !== b.isInLiveCall) return a.isInLiveCall ? -1 : 1;
      if (a.isLiveInRoom !== b.isLiveInRoom) return a.isLiveInRoom ? -1 : 1;
      if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
      return 0;
    });
  }, [callState.viewedRoomPeers, roomMembers, communityMembers, activeRoom?.topic, currentUid]);

  const filteredFriends = useMemo(() => {
    const q = friendSearch.trim().toLowerCase();
    return communityMembers
      .filter((m) => m.uid !== currentUid)
      .filter((m) => {
        if (!q) return true;
        return `${m.displayName} ${m.city} ${(m.topics || []).join(' ')}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const aFriend = friendUids.has(a.uid) ? 1 : 0;
        const bFriend = friendUids.has(b.uid) ? 1 : 0;
        if (aFriend !== bFriend) return bFriend - aFriend;
        return (b.isOnline ? 1 : 0) - (a.isOnline ? 1 : 0);
      });
  }, [communityMembers, currentUid, friendSearch, friendUids]);

  const toggleFriend = (uid: string) => {
    setFriendUids((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      try {
        window.localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(Array.from(next)));
        emitSocialStorageUpdate();
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const toggleReaction = (msgId: string, emoji: string) => {
    setMsgReactions((prev) => {
      const currentForMsg = { ...(prev[msgId] || {}) };
      currentForMsg[emoji] = (currentForMsg[emoji] || 0) + 1;
      const next = { ...prev, [msgId]: currentForMsg };
      try {
        window.localStorage.setItem(CHAT_REACTIONS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleDeleteMessage = async (msg: ChatMessage) => {
    if (!activeRoom) return;
    setConfirmDeleteId(null);
    if (isSimulatedDmRoomId(activeRoom.id)) {
      onDeleteSimMessage?.(activeRoom.id, msg.id);
      return;
    }
    if (!currentUid || msg.senderId !== currentUid) return;
    try {
      await deleteDoc(doc(db, `chatRooms/${activeRoom.id}/messages`, msg.id));
    } catch (error) {
      setFailedMessages((prev) => [
        ...prev,
        {
          id: `del-err-${Date.now()}`,
          roomId: activeRoom.id,
          text: msg.text,
          errorHe: 'מחיקת ההודעה נכשלה — בדוק חיבור ונסה שוב',
          createdAt: Date.now(),
        },
      ]);
      handleFirestoreError(error, OperationType.DELETE, `chatRooms/${activeRoom.id}/messages/${msg.id}`);
    }
  };

  const handleSaveEditMessage = async (msg: ChatMessage) => {
    if (!activeRoom) return;
    const clean = editDraft.trim().slice(0, VALIDATION_LIMITS.messageMax);
    if (!clean) return;
    setEditingMsgId(null);

    const nextOverrides = { ...editOverrides, [msg.id]: clean };
    setEditOverrides(nextOverrides);
    try {
      window.localStorage.setItem(CHAT_EDITS_KEY, JSON.stringify(nextOverrides));
    } catch {
      // ignore quota
    }

    if (isSimulatedDmRoomId(activeRoom.id)) return;
    if (!currentUid || msg.senderId !== currentUid) return;
    try {
      await updateDoc(doc(db, `chatRooms/${activeRoom.id}/messages`, msg.id), {
        text: clean,
        editedAt: serverTimestamp(),
      });
    } catch {
      // Keep local edit override visible so the user doesn't lose changes
    }
  };

  const sendMessageText = async (rawText: string, retryId?: string) => {
    if (!activeRoom) return;
    const quotePrefix =
      !retryId && replyingTo
        ? `> ↩ ${replyingTo.senderName}: ${replyingTo.text.slice(0, 60)}\n`
        : '';
    const cleanText = `${quotePrefix}${rawText.trim()}`.slice(0, VALIDATION_LIMITS.messageMax);
    if (!cleanText) return;

    if (retryId) {
      setFailedMessages((prev) => prev.filter((f) => f.id !== retryId));
    }

    const activeChamber =
      CHAT_CHAMBERS.find((c) => c.id === activeChamberId) || CHAT_CHAMBERS[0];

    const buildInteractionMeta = () => {
      const dmTargetUid = isSimRoom
        ? getSimTargetUidFromRoomId(activeRoom.id) || undefined
        : activeRoom.type === 'direct'
          ? activeRoom.participantIds?.find((id) => id !== currentUid)
          : undefined;
      const myUid = currentUid || 'guest-local-user';
      const priorTurns = displayedMessages.slice(-7).map((m) => ({
        role: (m.senderId === myUid ? 'user' : 'assistant') as 'user' | 'assistant',
        senderId: m.senderId,
        senderName: m.senderName,
        text: m.text,
      }));
      priorTurns.push({
        role: 'user',
        senderId: myUid,
        senderName: currentUserProfile?.displayName || 'אני',
        text: cleanText,
      });
      return {
        roomId: activeRoom.id,
        roomType: activeRoom.type,
        isPersonalDm,
        targetUid: dmTargetUid,
        chamberId: isPersonalDm ? undefined : activeChamber.id,
        personaId: isPersonalDm ? undefined : activeChamber.personaId,
        chamberPersona:
          isPersonalDm || activeChamber.id === 'general'
            ? undefined
            : {
                id: activeChamber.personaId,
                nameHe: activeChamber.personaNameHe,
                roleHe: activeChamber.personaRoleHe,
                cityHe: activeChamber.personaCityHe,
                gender: activeChamber.personaGender,
              },
        recentMessages: priorTurns.slice(-8),
      };
    };

    // Route simulated 50-profile DM threads locally (instant send + typing indicator + locked speaker reply!)
    if (isSimulatedDmRoomId(activeRoom.id) && onSendSimMessage) {
      onSendSimMessage(activeRoom.id, cleanText);
      onUserChatInteraction?.(cleanText, buildInteractionMeta());
      if (!retryId) {
        setInputText('');
        setReplyingTo(null);
        setChatTool('none');
      }
      return;
    }

    if (!currentUid || !currentUserProfile) {
      if (activeRoom.type === 'topic') {
        const guestMsg: ChatMessage = {
          id: `guest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          roomId: activeRoom.id,
          senderId: 'guest-local-user',
          senderName: 'אורח/ת',
          senderAvatar: '',
          text: cleanText,
          createdAt: new Date().toISOString(),
        };
        setGuestTopicMessagesByRoom((prev) => {
          const existing = prev[activeRoom.id] || [];
          return {
            ...prev,
            [activeRoom.id]: [...existing, guestMsg].slice(-50),
          };
        });
        onUserChatInteraction?.(cleanText, buildInteractionMeta());
        if (!retryId) {
          setInputText('');
          setReplyingTo(null);
          setChatTool('none');
        }
        return;
      }
      onRequireLogin();
      return;
    }

    setSending(true);
    const roomRef = doc(db, 'chatRooms', activeRoom.id);
    const msgRef = doc(collection(db, `chatRooms/${activeRoom.id}/messages`));
    try {
      const batch = writeBatch(db);
      if (activeRoom.createdBy === 'system') {
        batch.set(
          roomRef,
          {
            type: activeRoom.type,
            name: activeRoom.name.slice(0, VALIDATION_LIMITS.roomNameMax),
            topic: activeRoom.topic.slice(0, VALIDATION_LIMITS.categoryMax),
            isPublic: activeRoom.isPublic,
            participantIds: activeRoom.participantIds,
            lastMessageText: cleanText.slice(0, 200),
            lastMessageAt: serverTimestamp(),
            createdBy: currentUid,
            createdAt: serverTimestamp(),
          },
          { merge: false },
        );
      } else {
        batch.update(roomRef, {
          lastMessageText: cleanText.slice(0, 200),
          lastMessageAt: serverTimestamp(),
        });
      }

      batch.set(msgRef, {
        roomId: activeRoom.id,
        senderId: currentUid,
        senderName: currentUserProfile.displayName.slice(0, VALIDATION_LIMITS.displayNameMax),
        senderAvatar: currentUserProfile.avatarUrl.slice(0, VALIDATION_LIMITS.avatarUrlMax),
        text: cleanText,
        createdAt: serverTimestamp(),
      });

      await batch.commit();
      onUserChatInteraction?.(cleanText, buildInteractionMeta());
      const mentioned = extractMentionedSimProfile(cleanText);
      if (mentioned && onMentionProfile) {
        onMentionProfile(mentioned, cleanText);
      }
      if (!retryId) {
        setInputText('');
        setReplyingTo(null);
        setChatTool('none');
      }
    } catch (error) {
      setFailedMessages((prev) => [
        ...prev,
        {
          id: `failed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          roomId: activeRoom.id,
          text: cleanText,
          errorHe: 'השליחה נכשלה — לחץ לנסות שוב',
          createdAt: Date.now(),
        },
      ]);
      if (!retryId) setInputText('');
      handleFirestoreError(error, OperationType.WRITE, `chatRooms/${activeRoom.id}/messages`);
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendMessageText(inputText);
  };

  const activeChamber =
    CHAT_CHAMBERS.find((c) => c.id === activeChamberId) || CHAT_CHAMBERS[0];
  const chamberVoiceEnabled = Boolean(chamberVoiceMap[activeChamber.id]);

  const toggleActiveChamberVoice = () => {
    const nextEnabled = !chamberVoiceEnabled;
    setChamberVoiceMap((prev) => {
      const next = { ...prev, [activeChamber.id]: nextEnabled };
      try {
        window.localStorage.setItem(CHAMBER_VOICE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });

    if (!nextEnabled) {
      stopTts();
      setVoiceFallbackNotice(null);
      return;
    }

    const heStatus = getHebrewVoiceStatus();
    if (heStatus === 'unsupported') {
      setVoiceFallbackNotice('הדפדפן לא תומך בהקראה קולית — ממשיכים בטקסט.');
    } else if (heStatus === 'missing') {
      setVoiceFallbackNotice('אין קול עברי טבעי במכשיר — מוצג מענה בטקסט בלבד.');
    } else {
      setVoiceFallbackNotice(null);
    }
  };

  // Auto-read latest incoming reply in the active chamber when per-chamber browser voice is ON (Zero-Neuron Default: OFF)
  useEffect(() => {
    if (!chamberVoiceEnabled || tab !== 'topic' || isPersonalDm) return;
    const roomId = activeRoom?.id;
    if (!roomId) return;
    const roomCircleMsgs = (circleMessagesByRoom && circleMessagesByRoom[roomId]) || [];
    const latest = roomCircleMsgs[roomCircleMsgs.length - 1];
    if (!latest || !latest.text || latest.id === lastSpokenReplyIdRef.current) return;
    lastSpokenReplyIdRef.current = latest.id;
    const res = speakChamberReply({ id: latest.id, text: latest.text, lang: speechLang });
    if (res.fallbackNoticeHe) {
      setVoiceFallbackNotice(res.fallbackNoticeHe);
    }
  }, [chamberVoiceEnabled, tab, isPersonalDm, activeRoom?.id, circleMessagesByRoom, speechLang]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireLogin();
      return;
    }
    const name = newRoomName.trim().slice(0, VALIDATION_LIMITS.roomNameMax);
    if (name.length < 2) return;
    await onCreateTopicRoom(name, newRoomTopic);
    setNewRoomName('');
    setCreatingRoom(false);
  };

  return (
    <div
      className={`bg-white dark:bg-[#071310] flex flex-col overflow-hidden ${
        isDrawer ? 'h-full' : 'h-full'
      }`}
    >
      {/* Single Clean Compact Chat Header (Zero Duplicate Call Bars or Music/Mod Clutter) */}
      <div className="px-3 h-11 border-b border-[#e2e5dc] dark:border-[#1c352c] bg-[#fbfaf6] dark:bg-[#0a1915] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <MessageCircle className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
            {tab === 'friends' ? 'חברים מחוברים' : activeRoom?.name || 'צ׳אט חי'}
          </h3>
          {activeRoom && tab !== 'friends' && (
            <button
              type="button"
              onClick={() => setMembersListOpen((v) => !v)}
              title="משתתפים בחדר"
              className={`h-6 px-1.5 rounded-lg text-[10px] font-mono tabular-nums inline-flex items-center gap-1 transition-colors shrink-0 ${
                membersListOpen
                  ? 'theme-accent-soft font-bold'
                  : 'text-slate-500 hover:bg-[#eff3ee] dark:hover:bg-[#132922]'
              }`}
            >
              {activeRoom.type === 'topic' ? (
                <span
                  className="inline-block w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <Users className="w-3 h-3" />
              )}
              <span>
                {activeRoom.type === 'topic'
                  ? getRoomLiveUserCount(activeRoom.id, roomParticipants.length)
                  : roomParticipants.length}
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {activeRoom && tab !== 'friends' && (
            <>
              <button
                type="button"
                disabled={callState.joining}
                onClick={() => void callState.joinCall(activeRoom, 'audio')}
                title="שיחת קול"
                aria-label="שיחת קול"
                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                  callState.isInCall && callState.activeCallRoom?.id === activeRoom.id
                    ? 'theme-accent-soft'
                    : 'text-slate-500 hover:text-[#0f5e43] hover:bg-[#eff3ee] dark:hover:bg-[#132922]'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={callState.joining}
                onClick={() => void callState.joinCall(activeRoom, 'video')}
                title="שיחת וידאו"
                aria-label="שיחת וידאו"
                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                  callState.isInCall && callState.activeCallRoom?.id === activeRoom.id
                    ? 'theme-accent-soft'
                    : 'text-slate-500 hover:text-[#0f5e43] hover:bg-[#eff3ee] dark:hover:bg-[#132922]'
                }`}
              >
                <Video className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              if (!currentUid) {
                onRequireLogin();
                return;
              }
              setCreatingRoom((v) => !v);
            }}
            title="חדר נושא חדש"
            aria-label="חדר נושא חדש"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:text-[#0f5e43] hover:bg-[#eff3ee] dark:hover:bg-[#132922] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="מזער או סגור צ׳אט"
              title="מזער לצד"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-[#eff3ee] dark:hover:bg-[#132922]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher: Topic Rooms | Direct Messages | Friends Directory */}
      <div className="px-2.5 py-1.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-1 bg-slate-50/70 dark:bg-slate-900/50">
        <button
          type="button"
          onClick={() => setTab('topic')}
          className={`flex-1 py-1 px-2 rounded-[3px] text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'topic'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200/90 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Hash className="w-3.5 h-3.5" />
          חדרים
        </button>
        <button
          type="button"
          onClick={() => setTab('direct')}
          className={`flex-1 py-1 px-2 rounded-[3px] text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'direct'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200/90 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          אישי
        </button>
        <button
          type="button"
          onClick={() => setTab('friends')}
          className={`flex-1 py-1 px-2 rounded-[3px] text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'friends'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200/90 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          חברים ({communityMembers.filter((m) => m.isOnline).length})
        </button>
      </div>

      {/* Slim RTL Chambers Strip (includes mystics) + Per-Chamber Browser Voice Toggle */}
      {tab === 'topic' && (
        <div
          dir="rtl"
          className="px-2.5 py-1.5 border-b border-slate-200/75 dark:border-slate-800/90 bg-white dark:bg-[#071310] flex items-center justify-between gap-2 shrink-0"
        >
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0">
            {CHAT_CHAMBERS.map((chamber) => {
              const selected = chamber.id === activeChamber.id;
              return (
                <button
                  key={chamber.id}
                  type="button"
                  data-chamber-id={chamber.id}
                  onClick={() => {
                    setActiveChamberId(chamber.id);
                    setVoiceFallbackNotice(null);
                  }}
                  aria-pressed={selected}
                  className={`px-2 py-0.5 rounded-[3px] text-[11px] whitespace-nowrap transition-colors cursor-pointer border ${
                    selected
                      ? 'border-emerald-700/45 dark:border-emerald-400/45 bg-emerald-50/80 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-semibold'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-white/[0.05]'
                  }`}
                >
                  {chamber.labelHe}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={toggleActiveChamberVoice}
            aria-pressed={chamberVoiceEnabled}
            title={
              chamberVoiceEnabled
                ? `קול דפדפן פעיל בלשכת ${activeChamber.labelHe} — לחץ לכיבוי`
                : `הפעל הקראה קולית מהדפדפן בלשכת ${activeChamber.labelHe}`
            }
            className={`shrink-0 h-6 px-1.5 rounded-[3px] border text-[10.5px] inline-flex items-center gap-1 transition-colors cursor-pointer ${
              chamberVoiceEnabled
                ? 'border-emerald-600/40 bg-emerald-50/80 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 font-medium'
                : 'border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {chamberVoiceEnabled ? (
              <Volume2 className="w-3 h-3 shrink-0" />
            ) : (
              <VolumeX className="w-3 h-3 shrink-0" />
            )}
            <span className="hidden sm:inline">{chamberVoiceEnabled ? 'קול פעיל' : 'קול'}</span>
          </button>
        </div>
      )}

      {/* Quiet Hebrew Voice Fallback Notice (only shown when toggled ON and device lacks a Hebrew voice) */}
      {voiceFallbackNotice && tab === 'topic' && (
        <div
          dir="rtl"
          className="px-3 py-1 border-b border-slate-200/70 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 flex items-center justify-between gap-2 text-[10.5px] text-slate-500 dark:text-slate-400 shrink-0"
        >
          <span className="truncate">{voiceFallbackNotice}</span>
          <button
            type="button"
            onClick={() => setVoiceFallbackNotice(null)}
            aria-label="סגור הודעת קול"
            className="p-0.5 hover:text-slate-800 dark:hover:text-slate-200 shrink-0 cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Create Room Inline Form */}
      {creatingRoom && (
        <form
          onSubmit={handleCreateRoom}
          className="p-3 border-b border-slate-100 dark:border-slate-800 bg-blue-50/40 dark:bg-blue-950/20 space-y-2"
        >
          <input
            type="text"
            maxLength={VALIDATION_LIMITS.roomNameMax}
            value={newRoomName}
            onChange={(e) => setNewRoomName(e.target.value)}
            placeholder="שם חדר חדש (למשל: גיימינג לילה)"
            className="w-full h-8 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          />
          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={VALIDATION_LIMITS.categoryMax}
              value={newRoomTopic}
              onChange={(e) => setNewRoomTopic(e.target.value)}
              placeholder="נושא"
              className="flex-1 h-8 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="h-8 px-3 rounded-lg bg-blue-600 text-white text-xs font-medium whitespace-nowrap"
            >
              צור חדר
            </button>
          </div>
        </form>
      )}

      {/* FRIENDS DIRECTORY TAB */}
      {tab === 'friends' ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="p-2.5 border-b border-slate-100 dark:border-slate-800">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={friendSearch}
                onChange={(e) => setFriendSearch(e.target.value)}
                placeholder="חפש חבר לפי שם, עיר או תחום עניין..."
                className="w-full h-8 pr-8 pl-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 px-3">
            {filteredFriends.map((member) => {
              const isFriend = friendUids.has(member.uid);
              return (
                <div key={member.uid} className="py-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handlePeekMember(member.uid, member.displayName, member.avatarUrl)}
                    className="flex items-center gap-2 min-w-0 text-right group"
                  >
                    <UserAvatar src={member.avatarUrl} name={member.displayName} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#0f5e43] dark:group-hover:text-emerald-400 truncate transition-colors">
                        {member.displayName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {member.city} · {member.isOnline ? 'מחובר/ת' : 'לא מקוון'}
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleFriend(member.uid)}
                      title={isFriend ? 'הסר מחברים' : 'הוסף לחברים'}
                      className={`h-7 px-2 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                        isFriend
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isFriend ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      disabled={callState.joining}
                      onClick={async () => {
                        setTab('direct');
                        await onStartDirectCall(member.uid, member.displayName, 'audio');
                      }}
                      title={`שיחת מיקרופון 1-על-1 עם ${member.displayName}`}
                      className="h-7 w-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center transition-colors"
                    >
                      <Mic className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={callState.joining}
                      onClick={async () => {
                        setTab('direct');
                        await onStartDirectCall(member.uid, member.displayName, 'video');
                      }}
                      title={`שיחת מצלמה 1-על-1 עם ${member.displayName}`}
                      className="h-7 w-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/55 text-[#0f5e43] dark:text-emerald-300 flex items-center justify-center transition-colors"
                    >
                      <Video className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onStartDirectChat(member.uid, member.displayName);
                        setTab('direct');
                      }}
                      className="h-7 px-2.5 rounded-lg bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-[11px] font-medium whitespace-nowrap transition-colors"
                    >
                      הודעה
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          {/* Compact Single-Row Room Picker (Zero Horizontal Scrollbars & Zero Duplicate Suggested Banner) */}
          <div className="px-3 py-1.5 border-b border-[#e2e5dc] dark:border-[#1c352c] flex items-center gap-2 bg-white dark:bg-[#071310] shrink-0">
            {filteredRooms.length === 0 ? (
              <button
                type="button"
                onClick={() => setTab('friends')}
                className="text-xs text-[#0f5e43] dark:text-emerald-400 hover:underline py-1"
              >
                בחר חבר בלשונית ״חברים״ לפתיחת שיחה אישית
              </button>
            ) : (
              <select
                aria-label="בחר חדר צ׳אט"
                value={activeRoom?.id || ''}
                onChange={(e) => onSelectRoom(e.target.value)}
                className="w-full h-8 px-2.5 rounded-xl bg-[#f8f7f2] dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0f5e43]"
              >
                {filteredRooms.map((room) => {
                  const onlineBadge =
                    tab === 'topic' ? `🟢 ${getRoomLiveUserCount(room.id)} · ` : '';
                  const prefix = room.id === suggestedRoomId && tab === 'topic' ? '★ ' : '';
                  return (
                    <option key={room.id} value={room.id}>
                      {`${onlineBadge}${prefix}${room.name}`}
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          {/* On-Demand Expandable Participants List (Opened ONLY when user clicks the participant count in header) */}
          {activeRoom && membersListOpen && (
            <div className="max-h-40 overflow-y-auto px-3 py-1.5 divide-y divide-[#e2e5dc]/70 dark:divide-[#1c352c] border-b border-[#e2e5dc] dark:border-[#1c352c] bg-[#f8f7f2]/80 dark:bg-[#0a1915]/80 shrink-0">
              {roomParticipants.length === 0 ? (
                <div className="py-2 text-[11px] text-slate-400">
                  אין משתתפים נוספים בחדר כרגע.
                </div>
              ) : (
                roomParticipants.map((member) => (
                  <div
                    key={member.uid}
                    className="py-1.5 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      disabled={member.isSelf}
                      onClick={() => {
                        if (!member.isSelf) {
                          handlePeekMember(member.uid, member.displayName, member.avatarUrl);
                        }
                      }}
                      className="flex items-center gap-2 min-w-0 text-right group disabled:cursor-default"
                    >
                      <UserAvatar src={member.avatarUrl} name={member.displayName} size="xs" />
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#0f5e43] dark:group-hover:text-emerald-400 truncate transition-colors">
                          {member.displayName}
                          {member.isSelf && (
                            <span className="mr-1 text-[10px] font-normal text-[#0f5e43] dark:text-emerald-400">
                              (את/ה)
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {member.statusLabel}
                        </div>
                      </div>
                    </button>

                    {!member.isSelf && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => void onStartDirectChat(member.uid, member.displayName)}
                          title={`הודעה אישית אל ${member.displayName}`}
                          className="h-6 w-6 rounded-md bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-slate-600 dark:text-slate-300 hover:text-[#0f5e43] flex items-center justify-center"
                        >
                          <MessageCircle className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={callState.joining}
                          onClick={() => void onStartDirectCall(member.uid, member.displayName, 'video')}
                          title={`שיחת וידאו עם ${member.displayName}`}
                          className="h-6 w-6 rounded-md theme-accent-btn flex items-center justify-center"
                        >
                          <Video className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* Call Error (Only when an error occurs) */}
          {callState.callError && (
            <div className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200/70 dark:border-rose-900/50 flex items-center justify-between gap-2 text-[11px] text-rose-700 dark:text-rose-300 shrink-0">
              <span>{callState.callError}</span>
              <button
                type="button"
                onClick={callState.clearCallError}
                aria-label="סגור שגיאה"
                className="p-0.5 hover:text-rose-900 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Active Call Stage OR Live Incoming Peers Banner ONLY (Zero Idle Call Strip Clutter) */}
          {renderInlineCall &&
          callState.isInCall &&
          callState.activeCallRoom &&
          !callState.expanded &&
          currentUid &&
          currentUserProfile ? (
            <LiveCallStage
              variant="inline"
              activeCallRoom={callState.activeCallRoom}
              currentUid={currentUid}
              currentUserName={currentUserProfile.displayName}
              currentUserAvatar={currentUserProfile.avatarUrl}
              localStream={callState.localStream}
              callPeers={callState.callRoomPeers}
              remoteMediaMap={callState.remoteMediaMap}
              micEnabled={callState.micEnabled}
              camEnabled={callState.camEnabled}
              screenSharing={callState.screenSharing}
              micLevel={callState.micLevel}
              callDurationSec={callState.callDurationSec}
              audioDevices={callState.audioDevices}
              videoDevices={callState.videoDevices}
              selectedAudioId={callState.selectedAudioId}
              selectedVideoId={callState.selectedVideoId}
              expanded={callState.expanded}
              onToggleExpanded={() => callState.setExpanded(!callState.expanded)}
              onToggleMic={() => void callState.toggleMic()}
              onToggleCamera={() => void callState.toggleCamera()}
              onToggleScreenShare={() => void callState.toggleScreenShare()}
              onSwitchDevice={(kind, id) => void callState.switchDevice(kind, id)}
              onLeaveCall={() => void callState.leaveCall()}
            />
          ) : activeRoom &&
            callState.viewedRoomPeers.length > 0 &&
            callState.activeCallRoom?.id !== activeRoom.id ? (
            <div className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/30 border-b border-emerald-200/80 dark:border-emerald-900/50 flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 truncate">
                {activeRoom.type === 'direct'
                  ? 'שיחה חיה מחכה לך'
                  : `${callState.viewedRoomPeers.length} חברים בשיחה פעילה`}
              </span>
              <button
                type="button"
                disabled={callState.joining}
                onClick={() => void callState.joinCall(activeRoom, 'video')}
                className="h-6 px-2.5 rounded-lg theme-accent-btn text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Video className="w-3 h-3" />
                <span>הצטרף</span>
              </button>
            </div>
          ) : null}

          {/* Live Messages Stream */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {!activeRoom ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 text-center">
                בחר חדר נושא או פתח שיחה עם חבר
              </div>
            ) : loadingMessages && displayedMessages.length === 0 ? (
              <div aria-busy="true" aria-label="טוען הודעות..." className="space-y-3 py-2">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-2 ${idx % 2 === 0 ? 'flex-row-reverse' : ''}`}
                  >
                    <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 animate-pulse shrink-0" />
                    <div
                      className={`h-12 rounded-2xl bg-slate-200/80 dark:bg-slate-800/80 animate-pulse ${
                        idx % 2 === 0 ? 'w-3/5' : 'w-2/3'
                      }`}
                    />
                  </div>
                ))}
              </div>
            ) : messagesError && displayedMessages.length === 0 ? (
              <div
                role="alert"
                className="my-6 rounded-2xl border border-amber-300/70 dark:border-amber-700/50 bg-amber-50/70 dark:bg-amber-950/30 p-4 text-center space-y-2.5"
              >
                <AlertCircle className="w-6 h-6 mx-auto text-amber-600 dark:text-amber-400" />
                <div className="text-xs font-bold text-slate-900 dark:text-white">{messagesError}</div>
                <button
                  type="button"
                  onClick={() => setListenerRetryTick((v) => v + 1)}
                  className="h-8 px-4 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>נסה שוב</span>
                </button>
              </div>
            ) : displayedMessages.length === 0 && activeRoomFailedMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-2.5 px-4">
                {simTargetProfile && (
                  <UserAvatar src={simTargetProfile.avatarUrl} name={simTargetProfile.displayName} size="md" />
                )}
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {activeRoom.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {simTargetProfile
                    ? `${simTargetProfile.city} · ${simTargetProfile.bio}`
                    : activeRoom.lastMessageText || 'שלח את ההודעה הראשונה בחדר בזמן אמת!'}
                </p>
                {(currentUid || isSimRoom || activeRoom.type === 'topic') && (
                  <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                    {(simTargetProfile
                      ? buildQuickOpenersForMatch(simTargetProfile)
                      : ['אהלן כולם! 👋', 'מה קורה היום? 🔥', '[gif:fire-hype]']
                    ).map((starter) => (
                      <button
                        key={starter}
                        type="button"
                        onClick={() => void sendMessageText(starter)}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-[11px] font-medium text-emerald-900 dark:text-emerald-100 transition-colors"
                      >
                        {starter === '[gif:fire-hype]' ? 'שלח GIF 🔥' : starter}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div key={activeRoom.id} className="space-y-3">
                {!isSimRoom && hasMoreOlderMessages && (
                  <div className="flex justify-center pb-1">
                    <button
                      type="button"
                      disabled={loadingOlderMessages}
                      onClick={() => void handleLoadOlderMessages()}
                      className="px-3 py-1 rounded-lg border border-[#d5e2d2] dark:border-emerald-900/50 bg-[#f4f7f2] dark:bg-[#0f261e] text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-emerald-500 hover:text-[#0f5e43] dark:hover:text-emerald-300 transition-colors disabled:opacity-50"
                    >
                      {loadingOlderMessages ? 'טוען הודעות...' : 'טען הודעות קודמות'}
                    </button>
                  </div>
                )}
                <AnimatePresence initial={false}>
                  {displayedMessages.map((msg) => {
                    const isMine = isSimRoom
                      ? msg.senderId === (currentUid || 'guest-local-user')
                      : msg.senderId === currentUid;
                    const reactionsForMsg = msgReactions[msg.id] || {};
                    const reactionEntries = Object.entries(reactionsForMsg);
                    const isEditing = editingMsgId === msg.id;
                    const isConfirmDelete = confirmDeleteId === msg.id;
                    const wasEdited = Boolean(editOverrides[msg.id] || (msg as { editedAt?: unknown }).editedAt);

                    return (
                      <motion.div
                        key={msg.id}
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className={`group flex items-start gap-2 ${isMine ? 'flex-row-reverse' : ''}`}
                      >
                        {!isMine && onOpenProfilePeek ? (
                          <button
                            type="button"
                            onClick={() =>
                              handlePeekMember(msg.senderId, msg.senderName, msg.senderAvatar)
                            }
                            aria-label={`פתח כרטיס פרופיל של ${msg.senderName}`}
                            className="shrink-0 hover:opacity-85 transition-opacity"
                          >
                            <UserAvatar src={msg.senderAvatar} name={msg.senderName} size="xs" />
                          </button>
                        ) : (
                          <UserAvatar src={msg.senderAvatar} name={msg.senderName} size="xs" />
                        )}
                        <div className={`max-w-[84%] space-y-1 ${isMine ? 'items-end' : 'items-start'}`}>
                          <div
                            className={`rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                              isMine
                                ? 'theme-accent-btn'
                                : 'bg-[#f4f5f0] dark:bg-[#10241e] text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            <div
                              className={`text-[10px] mb-1 flex items-center justify-between gap-2 ${
                                isMine ? 'opacity-80' : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                {!isMine && onOpenProfilePeek ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handlePeekMember(
                                        msg.senderId,
                                        msg.senderName,
                                        msg.senderAvatar,
                                      )
                                    }
                                    className="font-semibold hover:text-[#0f5e43] dark:hover:text-emerald-400 hover:underline transition-colors"
                                  >
                                    {msg.senderName}
                                  </button>
                                ) : (
                                  <span className="font-semibold">{msg.senderName}</span>
                                )}
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  {formatHebrewTimeAgo(msg.createdAt)}
                                </span>
                                {wasEdited && <span className="opacity-75">(נערך)</span>}
                              </div>
                            </div>
                            {isEditing ? (
                              <div className="space-y-1.5 min-w-[180px]">
                                <input
                                  type="text"
                                  maxLength={VALIDATION_LIMITS.messageMax}
                                  value={editDraft}
                                  onChange={(e) => setEditDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      void handleSaveEditMessage(msg);
                                    } else if (e.key === 'Escape') {
                                      setEditingMsgId(null);
                                    }
                                  }}
                                  autoFocus
                                  className="w-full h-7 px-2 rounded-lg bg-white text-slate-900 border border-slate-200 text-xs focus:outline-none"
                                />
                                <div className="flex items-center justify-end gap-1.5 text-[10px] font-bold">
                                  <button
                                    type="button"
                                    onClick={() => setEditingMsgId(null)}
                                    className="px-2 py-0.5 rounded bg-black/15 hover:bg-black/25"
                                  >
                                    ביטול
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleSaveEditMessage(msg)}
                                    className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 hover:bg-amber-300"
                                  >
                                    שמור
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <RichContentRenderer text={msg.text} compact inverted={isMine} />
                                {circleVoiceNoteById.get(msg.id) && (
                                  <CircleVoiceNoteBubble
                                    messageId={msg.id}
                                    senderName={msg.senderName}
                                    voiceNote={circleVoiceNoteById.get(msg.id)!}
                                  />
                                )}
                              </>
                            )}
                          </div>

                          {/* Quick Reply, Reaction Bar, Edit & 2-Tap Delete Own Message */}
                          <div
                            className={`flex items-center gap-1.5 text-[10px] text-slate-400 ${
                              isMine ? 'justify-end' : 'justify-start'
                            }`}
                          >
                            {reactionEntries.map(([emoji, count]) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => toggleReaction(msg.id, emoji)}
                                className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono tabular-nums"
                              >
                                {emoji} {count}
                              </button>
                            ))}

                            <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity inline-flex items-center gap-1">
                              {QUICK_REACTIONS.map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => toggleReaction(msg.id, emoji)}
                                  className="hover:scale-125 transition-transform"
                                  title={`הגב ${emoji}`}
                                >
                                  {emoji}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => setReplyingTo(msg)}
                                title="השב להודעה"
                                className="p-0.5 hover:text-[#0f5e43] dark:hover:text-emerald-400"
                              >
                                <Reply className="w-3 h-3" />
                              </button>
                              {isMine && !isEditing && (
                                <>
                                  {isConfirmDelete ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold">
                                      <button
                                        type="button"
                                        onClick={() => void handleDeleteMessage(msg)}
                                        className="text-rose-600 hover:underline"
                                      >
                                        מחק
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="text-slate-500 hover:underline"
                                      >
                                        ביטול
                                      </button>
                                    </span>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingMsgId(msg.id);
                                          setEditDraft(msg.text);
                                          setConfirmDeleteId(null);
                                        }}
                                        title="ערוך הודעה"
                                        className="p-0.5 hover:text-[#0f5e43] dark:hover:text-emerald-400"
                                      >
                                        <Pencil className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(msg.id)}
                                        title="מחק הודעה"
                                        className="p-0.5 hover:text-rose-500"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>

                {/* Failed / Retryable Outgoing Messages */}
                {activeRoomFailedMessages.map((fm) => (
                  <div key={fm.id} className="flex items-start gap-2 flex-row-reverse">
                    <div className="max-w-[84%] space-y-1">
                      <div className="rounded-2xl px-3 py-2 text-xs bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-100">
                        <p className="break-words whitespace-pre-wrap">{fm.text}</p>
                      </div>
                      <div className="flex items-center justify-end gap-2 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                        <AlertCircle className="w-3 h-3" />
                        <span>{fm.errorHe}</span>
                        <button
                          type="button"
                          onClick={() => void sendMessageText(fm.text, fm.id)}
                          className="inline-flex items-center gap-0.5 underline hover:text-rose-800 dark:hover:text-rose-200"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          <span>נסה שוב</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFailedMessages((prev) => prev.filter((x) => x.id !== fm.id))}
                          aria-label="הסר הודעה"
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Subtle Live "Writing..." Indicator (Locked DM Contact, Circle Friend, Live Peer, or Self) */}
          {(isSelfTyping || simTypingName || effectiveCircleTyping || (!isPersonalDm && liveTypingHint)) && (
            <div
              aria-live="polite"
              className="px-3 py-1.5 bg-emerald-50/90 dark:bg-emerald-950/40 border-t border-emerald-100 dark:border-emerald-900/50 flex items-center gap-2 text-[11px] text-emerald-900 dark:text-emerald-200"
            >
              <span className="writing-dots text-[#0f5e43] dark:text-emerald-400 shrink-0" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span className="truncate font-semibold">
                {simTypingName
                  ? `${simTypingName} מקליד/ה...`
                  : effectiveCircleTyping
                    ? effectiveCircleTyping.labelHe
                    : isSelfTyping
                      ? 'כותב/ת הודעה...'
                      : `${liveTypingHint?.memberName} כותב/ת...`}
              </span>
            </div>
          )}

          {/* Reply Banner */}
          {replyingTo && (
            <div className="px-3 py-1.5 bg-emerald-50/85 dark:bg-emerald-950/40 border-t border-emerald-200/70 dark:border-emerald-900/50 flex items-center justify-between gap-2 text-[11px] text-[#0f5e43] dark:text-emerald-200">
              <span className="truncate">
                ↩ משיב ל-<strong>{replyingTo.senderName}</strong>: {replyingTo.text.slice(0, 40)}
              </span>
              <button
                type="button"
                onClick={() => setReplyingTo(null)}
                aria-label="בטל תגובה"
                className="p-0.5 hover:text-rose-600 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Inline Emoji / GIF Popover for Chat */}
          {chatTool !== 'none' && (
            <div className="p-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60">
              {chatTool === 'emoji' ? (
                <EmojiPickerPopover
                  onSelect={(emoji) => setInputText((prev) => `${prev}${emoji}`)}
                  onClose={() => setChatTool('none')}
                />
              ) : (
                <GifPickerPopover
                  onSelectGif={(token) => void sendMessageText(token)}
                  onClose={() => setChatTool('none')}
                />
              )}
            </div>
          )}

          {/* Live Speech-to-Text Interim Preview */}
          {interimDictation && (
            <div className="px-3 py-1 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-[11px] text-slate-600 dark:text-slate-300 truncate">
              מאזין: {interimDictation}...
            </div>
          )}

          {/* Quiet, non-intrusive indicator when backend returns quota_fallback */}
          {quotaFallbackActive && tab === 'topic' && (
            <div
              dir="rtl"
              data-quota-fallback="true"
              className="px-3 py-1 border-t border-slate-200/70 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#091814] text-[10.5px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2"
            >
              <span>מצב מענה מקומי · לשכת {activeChamber.labelHe}</span>
            </div>
          )}

          {/* Message Composer with Zero-API Voice Write (STT) & @Mention Picker */}
          <form
            onSubmit={handleSend}
            className="relative p-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center gap-1 bg-slate-50/60 dark:bg-slate-900/40"
          >
            <ProfileMentionPicker
              value={inputText}
              forceOpen={chatTool === 'mention'}
              extraProfiles={communityMembers}
              onSelect={(profile) => {
                setInputText((prev) =>
                  insertMentionIntoText(prev, profile.displayName).slice(
                    0,
                    VALIDATION_LIMITS.messageMax,
                  ),
                );
                setChatTool('none');
              }}
              onClose={() => setChatTool('none')}
            />
            <button
              type="button"
              onClick={() => setChatTool(chatTool === 'mention' ? 'none' : 'mention')}
              aria-label="תייג חבר/ה עם @"
              title="תייג פרופיל מהקהילה (@)"
              className={`h-8 w-7 rounded-[3px] flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                chatTool === 'mention'
                  ? 'bg-[#0f5e43] text-white'
                  : 'text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              <AtSign className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setChatTool(chatTool === 'emoji' ? 'none' : 'emoji')}
              aria-label="בחר אימוג׳י"
              className={`h-8 w-7 rounded-[3px] flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                chatTool === 'emoji'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              <Smile className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setChatTool(chatTool === 'gif' ? 'none' : 'gif')}
              aria-label="שלח GIF"
              className={`h-8 w-7 rounded-[3px] flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                chatTool === 'gif'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
            </button>
            <input
              type="text"
              maxLength={VALIDATION_LIMITS.messageMax}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                isSimRoom
                  ? `כתוב/י הודעה אל ${activeRoom?.name || ''} — יענו לך בעברית תוך שנייה...`
                  : currentUid
                    ? `כתוב/י בלשכת ${activeChamber.labelHe} או תייג @שם...`
                    : activeRoom?.type === 'topic'
                      ? `כתוב/י הודעה בלשכת ${activeChamber.labelHe}...`
                      : 'התחבר עם Google כדי לשלוח הודעות'
              }
              className="flex-1 h-8 px-2.5 rounded-[3px] bg-white dark:bg-[#0f261e] border border-[#d5e2d2] dark:border-emerald-900/55 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-400"
            />
            <VoiceMicButton
              lang={speechLang}
              compact
              onToggleLang={() => setSpeechLang((l) => (l === 'he-IL' ? 'en-US' : 'he-IL'))}
              onFinalTranscript={(chunk) =>
                setInputText((prev) =>
                  `${prev ? `${prev} ` : ''}${chunk}`.slice(0, VALIDATION_LIMITS.messageMax),
                )
              }
              onInterimChange={setInterimDictation}
            />
            <button
              type="submit"
              disabled={
                sending ||
                ((Boolean(currentUid) || isSimRoom || activeRoom?.type === 'topic') &&
                  !inputText.trim())
              }
              aria-label="שלח הודעה"
              className="h-8 w-8 rounded-[3px] bg-slate-900 dark:bg-white hover:opacity-90 disabled:opacity-45 text-white dark:text-slate-900 flex items-center justify-center shrink-0 transition-opacity cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </>
      )}
    </div>
  );
}
