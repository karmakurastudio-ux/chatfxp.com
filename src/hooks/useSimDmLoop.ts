import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChatRoom, PublicProfile } from '../types/portal';
import {
  findSimulatedProfile,
  getSimTargetUidFromRoomId,
  isSimulatedDmRoomId,
  loadSimDmMessagesMap,
  loadSimDmRooms,
  loadSimMatchesSet,
  saveSimDmMessagesMap,
  saveSimDmRooms,
  saveSimMatchesSet,
  simRoomsToChatRooms,
  type LocalSimMessage,
  type LocalSimRoomMeta,
} from '../utils/simSocialEngine';
import {
  findDiscoverySystemProfile,
} from '../data/discoveryShowcaseSeed';
import {
  getRealisticTypingDelayMs,
  isDuplicateConsecutiveMessage,
  requestPersonaReply,
  type ThreadChatTurn,
} from '../lib/coherentChatReply';

/**
 * Extracted hook managing the in-house 50-profile simulated DM threads,
 * live typing indicators, coherent context-aware Hebrew replies, unread counts, and matches.
 * Strictly locks each 1-on-1 DM thread to its selected contact so no other persona can interject.
 */
export function useSimDmLoop(params: {
  activeRoomId: string;
  currentUid: string | null;
  currentDisplayName: string;
  currentAvatarUrl: string;
  notify: (msg: string) => void;
}) {
  const { activeRoomId, currentUid, currentDisplayName, currentAvatarUrl, notify } = params;

  const [simDmRooms, setSimDmRooms] = useState<Record<string, LocalSimRoomMeta>>(loadSimDmRooms);
  const [simDmMessagesMap, setSimDmMessagesMap] =
    useState<Record<string, LocalSimMessage[]>>(loadSimDmMessagesMap);
  const [simMatchedUids, setSimMatchedUids] = useState<Set<string>>(loadSimMatchesSet);
  const [simTypingByRoom, setSimTypingByRoom] = useState<Record<string, string>>({});
  const replyTimersRef = useRef<Record<string, number>>({});
  const replySeqRef = useRef<Record<string, number>>({});
  const simDmMessagesMapRef = useRef(simDmMessagesMap);
  simDmMessagesMapRef.current = simDmMessagesMap;

  useEffect(() => {
    const timers = replyTimersRef.current;
    return () => {
      Object.values(timers).forEach((t) => window.clearTimeout(t));
    };
  }, []);

  // Automatically clear unread counter whenever viewing that simulated thread
  useEffect(() => {
    if (!isSimulatedDmRoomId(activeRoomId)) return;
    setSimDmRooms((prev) => {
      const existing = prev[activeRoomId];
      if (!existing || !existing.unreadCount) return prev;
      const nextRooms: Record<string, LocalSimRoomMeta> = {
        ...prev,
        [activeRoomId]: { ...existing, unreadCount: 0 },
      };
      saveSimDmRooms(nextRooms);
      return nextRooms;
    });
  }, [activeRoomId]);

  const appendSimMessage = useCallback(
    (
      roomId: string,
      targetProfile: PublicProfile,
      msg: LocalSimMessage,
      matchKind?: LocalSimRoomMeta['matchKind'],
    ) => {
      setSimDmMessagesMap((prev) => {
        const currentRoomMsgs = prev[roomId] || [];
        const lastMsg = currentRoomMsgs[currentRoomMsgs.length - 1];
        if (isDuplicateConsecutiveMessage(lastMsg, msg.senderId, msg.text)) {
          return prev;
        }
        const nextList = [...currentRoomMsgs, msg].slice(-80);
        const nextMap = { ...prev, [roomId]: nextList };
        simDmMessagesMapRef.current = nextMap;
        saveSimDmMessagesMap(nextMap);
        return nextMap;
      });
      setSimDmRooms((prev) => {
        const existing = prev[roomId];
        const nextRooms: Record<string, LocalSimRoomMeta> = {
          ...prev,
          [roomId]: {
            id: roomId,
            targetUid: targetProfile.uid,
            targetName: targetProfile.displayName,
            targetAvatar: targetProfile.avatarUrl,
            lastMessageText: msg.text.slice(0, 140),
            lastMessageAtMs: msg.createdAtMs,
            unreadCount: msg.senderId === targetProfile.uid ? (existing?.unreadCount || 0) + 1 : 0,
            matchKind: matchKind || existing?.matchKind || 'dm',
          },
        };
        saveSimDmRooms(nextRooms);
        return nextRooms;
      });
    },
    [],
  );

  const scheduleSimAutoReply = useCallback(
    (
      roomId: string,
      targetProfile: PublicProfile,
      triggerText: string,
      matchContext?: 'romantic' | 'friendly' | 'super',
      explicitHistory?: LocalSimMessage[],
    ) => {
      // Strict speaker lock: verify roomId belongs to targetProfile
      const expectedTargetUid = getSimTargetUidFromRoomId(roomId);
      if (expectedTargetUid && expectedTargetUid !== targetProfile.uid) return;

      const prevTimer = replyTimersRef.current[roomId];
      if (prevTimer) window.clearTimeout(prevTimer);

      const seq = (replySeqRef.current[roomId] || 0) + 1;
      replySeqRef.current[roomId] = seq;

      setSimTypingByRoom((prev) => ({
        ...prev,
        [roomId]: targetProfile.displayName.split(' ')[0],
      }));

      const rawHistory = explicitHistory ?? simDmMessagesMapRef.current[roomId] ?? [];
      const last8Turns: ThreadChatTurn[] = rawHistory.slice(-8).map((m) => ({
        role: m.senderId === targetProfile.uid ? 'assistant' : 'user',
        senderId: m.senderId,
        senderName: m.senderName,
        text: m.text,
      }));

      const personaBio = [
        targetProfile.bio,
        targetProfile.occupation,
        targetProfile.city,
      ]
        .filter(Boolean)
        .join(' · ');
      const personaGender: 'f' | 'm' | undefined =
        targetProfile.gender === 'female'
          ? 'f'
          : targetProfile.gender === 'male'
            ? 'm'
            : undefined;

      const startedAt = Date.now();
      const targetDelayMs = getRealisticTypingDelayMs();

      void requestPersonaReply({
        threadId: roomId,
        userId: currentUid,
        personaId: targetProfile.uid,
        personaName: targetProfile.displayName,
        personaBio,
        personaGender,
        personaCity: targetProfile.city,
        personaOccupation: targetProfile.occupation,
        personaRole: 'dm',
        recentMessages: last8Turns,
        userMessage: triggerText,
        matchContext,
      }).then((result) => {
        if (replySeqRef.current[roomId] !== seq) return;
        const elapsed = Date.now() - startedAt;
        const remainingDelay = Math.max(0, targetDelayMs - elapsed);

        replyTimersRef.current[roomId] = window.setTimeout(() => {
          if (replySeqRef.current[roomId] !== seq) return;
          appendSimMessage(
            roomId,
            targetProfile,
            {
              id: `sim_msg_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
              roomId,
              senderId: targetProfile.uid,
              senderName: targetProfile.displayName,
              senderAvatar: targetProfile.avatarUrl,
              text: result.text,
              createdAtMs: Date.now(),
            },
            matchContext,
          );
          setSimTypingByRoom((prev) => {
            const next = { ...prev };
            delete next[roomId];
            return next;
          });
          notify(`הודעה חדשה מ-${targetProfile.displayName.split(' ')[0]} 💬`);
        }, remainingDelay);
      });
    },
    [appendSimMessage, currentUid, notify],
  );

  const handleSendSimMessage = useCallback(
    (roomId: string, text: string) => {
      const targetUid = getSimTargetUidFromRoomId(roomId);
      const targetProfile = targetUid
        ? findSimulatedProfile(targetUid) || findDiscoverySystemProfile(targetUid)
        : undefined;
      if (!targetProfile) return;

      const userMsg: LocalSimMessage = {
        id: `me_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        roomId,
        senderId: currentUid || 'guest-local-user',
        senderName: currentDisplayName || 'אני',
        senderAvatar: currentAvatarUrl || '',
        text,
        createdAtMs: Date.now(),
      };
      const updatedHistory = [...(simDmMessagesMapRef.current[roomId] || []), userMsg].slice(-80);
      appendSimMessage(roomId, targetProfile, userMsg);
      scheduleSimAutoReply(roomId, targetProfile, text, undefined, updatedHistory);
    },
    [currentUid, currentDisplayName, currentAvatarUrl, appendSimMessage, scheduleSimAutoReply],
  );

  const handleDeleteSimMessage = useCallback((roomId: string, msgId: string) => {
    setSimDmMessagesMap((prev) => {
      const nextMap = { ...prev, [roomId]: (prev[roomId] || []).filter((m) => m.id !== msgId) };
      saveSimDmMessagesMap(nextMap);
      return nextMap;
    });
  }, []);

  const clearAllSimDmUnread = useCallback(() => {
    setSimDmRooms((prev) => {
      let changed = false;
      const next: Record<string, LocalSimRoomMeta> = {};
      for (const [id, meta] of Object.entries(prev)) {
        if (meta.unreadCount > 0) changed = true;
        next[id] = { ...meta, unreadCount: 0 };
      }
      if (changed) saveSimDmRooms(next);
      return changed ? next : prev;
    });
  }, []);

  const markProfileMatched = useCallback((uid: string) => {
    setSimMatchedUids((prev) => {
      if (prev.has(uid)) return prev;
      const next = new Set(prev).add(uid);
      saveSimMatchesSet(next);
      return next;
    });
  }, []);

  const simDirectChatRooms = useMemo<ChatRoom[]>(
    () => simRoomsToChatRooms(simDmRooms, currentUid || 'guest-local-user'),
    [simDmRooms, currentUid],
  );

  const unreadCountByRoom = useMemo<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const [roomId, meta] of Object.entries(simDmRooms)) {
      if (meta.unreadCount > 0) map[roomId] = meta.unreadCount;
    }
    return map;
  }, [simDmRooms]);

  const simDmUnreadTotal = useMemo(
    () => Object.values(simDmRooms).reduce((acc, m) => acc + Math.max(0, m.unreadCount || 0), 0),
    [simDmRooms],
  );

  return {
    simDmRooms,
    setSimDmRooms,
    simDmMessagesMap,
    simMatchedUids,
    simTypingByRoom,
    simDirectChatRooms,
    unreadCountByRoom,
    simDmUnreadTotal,
    appendSimMessage,
    scheduleSimAutoReply,
    handleSendSimMessage,
    handleDeleteSimMessage,
    clearAllSimDmUnread,
    markProfileMatched,
  };
}
