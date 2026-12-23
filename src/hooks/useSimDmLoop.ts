import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChatRoom, PublicProfile } from '../types/portal';
import {
  findSimulatedProfile,
  generateContextualHebrewReply,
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
  buildDiscoverySystemReply,
  findDiscoverySystemProfile,
  isDiscoverySystemProfileUid,
} from '../data/discoveryShowcaseSeed';

/**
 * Extracted hook managing the in-house 50-profile simulated DM threads,
 * live typing indicators, contextual Hebrew auto-replies, unread counts, and matches.
 * Keeps App.tsx leaner and avoids unnecessary Firestore writes.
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
        const nextList = [...(prev[roomId] || []), msg].slice(-80);
        const nextMap = { ...prev, [roomId]: nextList };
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
    ) => {
      const prevTimer = replyTimersRef.current[roomId];
      if (prevTimer) window.clearTimeout(prevTimer);

      setSimTypingByRoom((prev) => ({
        ...prev,
        [roomId]: targetProfile.displayName.split(' ')[0],
      }));
      const delayMs = matchContext ? 950 : 1200 + Math.floor(Math.random() * 1100);
      replyTimersRef.current[roomId] = window.setTimeout(() => {
        const discProfile = isDiscoverySystemProfileUid(targetProfile.uid)
          ? findDiscoverySystemProfile(targetProfile.uid)
          : undefined;
        const replyText = discProfile
          ? buildDiscoverySystemReply(discProfile, triggerText)
          : generateContextualHebrewReply(targetProfile, triggerText, matchContext);
        appendSimMessage(
          roomId,
          targetProfile,
          {
            id: `sim_msg_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            roomId,
            senderId: targetProfile.uid,
            senderName: targetProfile.displayName,
            senderAvatar: targetProfile.avatarUrl,
            text: replyText,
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
      }, delayMs);
    },
    [appendSimMessage, notify],
  );

  const handleSendSimMessage = useCallback(
    (roomId: string, text: string) => {
      const targetUid = getSimTargetUidFromRoomId(roomId);
      const targetProfile = targetUid
        ? findSimulatedProfile(targetUid) || findDiscoverySystemProfile(targetUid)
        : undefined;
      if (!targetProfile) return;

      appendSimMessage(roomId, targetProfile, {
        id: `me_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        roomId,
        senderId: currentUid || 'guest-local-user',
        senderName: currentDisplayName || 'אני',
        senderAvatar: currentAvatarUrl || '',
        text,
        createdAtMs: Date.now(),
      });
      scheduleSimAutoReply(roomId, targetProfile, text);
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
