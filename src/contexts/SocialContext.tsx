import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuthContext } from './AuthContext';
import { syncApiReaction } from '../services/apiClient';
import { readTtlCache, writeTtlCache } from '../services/ttlCache';

export type FriendRelationState =
  | 'not_friends'
  | 'request_sent'
  | 'request_received'
  | 'friends'
  | 'blocked';

export type ReactionType = 'like' | 'love' | 'haha' | 'wow' | 'applause';

export interface FriendRequestEntry {
  uid: string;
  friendshipId: string;
  status: FriendRelationState;
  sharedTopic?: string;
  updatedAt: number;
}

interface SocialPersistedState {
  relations: Record<string, FriendRelationState>;
  savedPostIds: string[];
  postReactions: Record<string, ReactionType>;
  followingUids: string[];
}

interface SocialContextValue {
  relations: Record<string, FriendRelationState>;
  friendUids: string[];
  remoteFriendshipsCount: number;
  incomingRequests: FriendRequestEntry[];
  outgoingRequests: FriendRequestEntry[];
  blockedUids: string[];
  savedPostIds: string[];
  postReactions: Record<string, ReactionType>;
  followingUids: string[];
  getFriendState: (uid: string) => FriendRelationState;
  sendFriendRequest: (targetUid: string, sharedTopic?: string) => Promise<void>;
  acceptFriendRequest: (targetUid: string) => Promise<void>;
  declineFriendRequest: (targetUid: string) => Promise<void>;
  unfriend: (targetUid: string) => Promise<void>;
  blockUser: (targetUid: string) => void;
  unblockUser: (targetUid: string) => void;
  toggleSavePost: (postId: string) => void;
  isPostSaved: (postId: string) => boolean;
  setPostReaction: (postId: string, reaction: ReactionType | null) => void;
  toggleFollowUser: (uid: string) => void;
  isFollowingUser: (uid: string) => boolean;
}

const SOCIAL_CACHE_KEY = 'social-graph-state-v1';
const SOCIAL_TTL_MS = 30 * 24 * 60 * 60_000;

const SocialContext = createContext<SocialContextValue | null>(null);

function makeFriendshipId(a: string, b: string): string {
  return [a, b].sort().join('__');
}

export function SocialProvider({ children }: { children: ReactNode }) {
  const { authUser, authReady } = useAuthContext();

  const [persisted, setPersisted] = useState<SocialPersistedState>(() => {
    const cached = readTtlCache<SocialPersistedState>(SOCIAL_CACHE_KEY)?.value;
    return {
      relations: cached?.relations || {},
      savedPostIds: Array.isArray(cached?.savedPostIds) ? cached.savedPostIds : [],
      postReactions: cached?.postReactions || {},
      followingUids: Array.isArray(cached?.followingUids) ? cached.followingUids : [],
    };
  });

  const [remoteEntries, setRemoteEntries] = useState<Record<string, FriendRequestEntry>>({});

  useEffect(() => {
    writeTtlCache(SOCIAL_CACHE_KEY, persisted, SOCIAL_TTL_MS);
  }, [persisted]);

  // Live Firestore friendships sync when authenticated & verified (single shared listener for the app)
  useEffect(() => {
    if (!authReady || !authUser || !authUser.emailVerified) {
      setRemoteEntries({});
      return;
    }
    const q = query(
      collection(db, 'friendships'),
      where('participantIds', 'array-contains', authUser.uid),
      limit(50),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const next: Record<string, FriendRequestEntry> = {};
        snap.forEach((docSnap) => {
          const data = docSnap.data() as {
            requesterId?: string;
            recipientId?: string;
            participantIds?: string[];
            status?: string;
            sharedTopic?: string;
            updatedAt?: { toMillis?: () => number };
          };
          const otherUid = (data.participantIds || []).find((id) => id !== authUser.uid);
          if (!otherUid) return;
          let rel: FriendRelationState = 'not_friends';
          if (data.status === 'accepted') rel = 'friends';
          else if (data.status === 'pending') {
            rel = data.requesterId === authUser.uid ? 'request_sent' : 'request_received';
          }
          next[otherUid] = {
            uid: otherUid,
            friendshipId: docSnap.id,
            status: rel,
            sharedTopic: data.sharedTopic,
            updatedAt: data.updatedAt?.toMillis?.() || Date.now(),
          };
        });
        setRemoteEntries(next);
      },
      () => {
        // Keep cached/local social state gracefully
      },
    );
    return () => unsub();
  }, [authReady, authUser]);

  const relations = useMemo<Record<string, FriendRelationState>>(() => {
    const merged: Record<string, FriendRelationState> = { ...persisted.relations };
    for (const [uid, entry] of Object.entries(remoteEntries)) {
      if (merged[uid] === 'blocked') continue;
      merged[uid] = entry.status;
    }
    return merged;
  }, [persisted.relations, remoteEntries]);

  const getFriendState = useCallback(
    (uid: string): FriendRelationState => relations[uid] || 'not_friends',
    [relations],
  );

  const sendFriendRequest = useCallback(
    async (targetUid: string, sharedTopic = 'forum') => {
      if (!targetUid || targetUid === authUser?.uid) return;
      setPersisted((prev) => ({
        ...prev,
        relations: { ...prev.relations, [targetUid]: 'request_sent' },
      }));
      if (authUser && authUser.emailVerified && !targetUid.startsWith('sim-')) {
        try {
          const fid = makeFriendshipId(authUser.uid, targetUid);
          await setDoc(doc(db, 'friendships', fid), {
            requesterId: authUser.uid,
            recipientId: targetUid,
            participantIds: [authUser.uid, targetUid].sort(),
            status: 'pending',
            sharedTopic: sharedTopic.slice(0, 48),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch {
          // optimistic UI stays intact locally
        }
      }
    },
    [authUser],
  );

  const acceptFriendRequest = useCallback(
    async (targetUid: string) => {
      setPersisted((prev) => ({
        ...prev,
        relations: { ...prev.relations, [targetUid]: 'friends' },
      }));
      if (authUser && !targetUid.startsWith('sim-')) {
        try {
          const fid = remoteEntries[targetUid]?.friendshipId || makeFriendshipId(authUser.uid, targetUid);
          await updateDoc(doc(db, 'friendships', fid), {
            status: 'accepted',
            updatedAt: serverTimestamp(),
          });
        } catch {
          // keep local state
        }
      }
    },
    [authUser, remoteEntries],
  );

  const declineFriendRequest = useCallback(
    async (targetUid: string) => {
      setPersisted((prev) => ({
        ...prev,
        relations: { ...prev.relations, [targetUid]: 'not_friends' },
      }));
      if (authUser && !targetUid.startsWith('sim-')) {
        try {
          const fid = remoteEntries[targetUid]?.friendshipId || makeFriendshipId(authUser.uid, targetUid);
          await updateDoc(doc(db, 'friendships', fid), {
            status: 'declined',
            updatedAt: serverTimestamp(),
          });
        } catch {
          // keep local state
        }
      }
    },
    [authUser, remoteEntries],
  );

  const unfriend = useCallback(
    async (targetUid: string) => {
      setPersisted((prev) => ({
        ...prev,
        relations: { ...prev.relations, [targetUid]: 'not_friends' },
      }));
      if (authUser && authUser.emailVerified && !targetUid.startsWith('sim-')) {
        try {
          const fid = remoteEntries[targetUid]?.friendshipId || makeFriendshipId(authUser.uid, targetUid);
          await deleteDoc(doc(db, 'friendships', fid));
        } catch {
          // keep local state
        }
      }
    },
    [authUser, remoteEntries],
  );

  const blockUser = useCallback((targetUid: string) => {
    setPersisted((prev) => ({
      ...prev,
      relations: { ...prev.relations, [targetUid]: 'blocked' },
    }));
  }, []);

  const unblockUser = useCallback((targetUid: string) => {
    setPersisted((prev) => ({
      ...prev,
      relations: { ...prev.relations, [targetUid]: 'not_friends' },
    }));
  }, []);

  const toggleSavePost = useCallback((postId: string) => {
    setPersisted((prev) => {
      const exists = prev.savedPostIds.includes(postId);
      return {
        ...prev,
        savedPostIds: exists
          ? prev.savedPostIds.filter((id) => id !== postId)
          : [postId, ...prev.savedPostIds].slice(0, 200),
      };
    });
  }, []);

  const isPostSaved = useCallback(
    (postId: string) => persisted.savedPostIds.includes(postId),
    [persisted.savedPostIds],
  );

  const setPostReaction = useCallback((postId: string, reaction: ReactionType | null) => {
    setPersisted((prev) => {
      const next = { ...prev.postReactions };
      if (!reaction) delete next[postId];
      else next[postId] = reaction;
      return { ...prev, postReactions: next };
    });
    void syncApiReaction(postId, reaction);
  }, []);

  const toggleFollowUser = useCallback((uid: string) => {
    setPersisted((prev) => {
      const exists = prev.followingUids.includes(uid);
      return {
        ...prev,
        followingUids: exists
          ? prev.followingUids.filter((id) => id !== uid)
          : [uid, ...prev.followingUids].slice(0, 200),
      };
    });
  }, []);

  const isFollowingUser = useCallback(
    (uid: string) => persisted.followingUids.includes(uid),
    [persisted.followingUids],
  );

  const friendUids = useMemo(
    () => Object.entries(relations).filter(([, s]) => s === 'friends').map(([uid]) => uid),
    [relations],
  );
  const remoteFriendshipsCount = useMemo(
    () => Object.keys(remoteEntries).length,
    [remoteEntries],
  );
  const blockedUids = useMemo(
    () => Object.entries(relations).filter(([, s]) => s === 'blocked').map(([uid]) => uid),
    [relations],
  );
  const incomingRequests = useMemo<FriendRequestEntry[]>(
    () =>
      Object.entries(relations)
        .filter(([, s]) => s === 'request_received')
        .map(([uid]) => ({
          uid,
          friendshipId: remoteEntries[uid]?.friendshipId || uid,
          status: 'request_received',
          sharedTopic: remoteEntries[uid]?.sharedTopic,
          updatedAt: remoteEntries[uid]?.updatedAt || Date.now(),
        })),
    [relations, remoteEntries],
  );
  const outgoingRequests = useMemo<FriendRequestEntry[]>(
    () =>
      Object.entries(relations)
        .filter(([, s]) => s === 'request_sent')
        .map(([uid]) => ({
          uid,
          friendshipId: remoteEntries[uid]?.friendshipId || uid,
          status: 'request_sent',
          sharedTopic: remoteEntries[uid]?.sharedTopic,
          updatedAt: remoteEntries[uid]?.updatedAt || Date.now(),
        })),
    [relations, remoteEntries],
  );

  const value = useMemo<SocialContextValue>(
    () => ({
      relations,
      friendUids,
      remoteFriendshipsCount,
      incomingRequests,
      outgoingRequests,
      blockedUids,
      savedPostIds: persisted.savedPostIds,
      postReactions: persisted.postReactions,
      followingUids: persisted.followingUids,
      getFriendState,
      sendFriendRequest,
      acceptFriendRequest,
      declineFriendRequest,
      unfriend,
      blockUser,
      unblockUser,
      toggleSavePost,
      isPostSaved,
      setPostReaction,
      toggleFollowUser,
      isFollowingUser,
    }),
    [
      relations,
      friendUids,
      remoteFriendshipsCount,
      incomingRequests,
      outgoingRequests,
      blockedUids,
      persisted.savedPostIds,
      persisted.postReactions,
      persisted.followingUids,
      getFriendState,
      sendFriendRequest,
      acceptFriendRequest,
      declineFriendRequest,
      unfriend,
      blockUser,
      unblockUser,
      toggleSavePost,
      isPostSaved,
      setPostReaction,
      toggleFollowUser,
      isFollowingUser,
    ],
  );

  return <SocialContext.Provider value={value}>{children}</SocialContext.Provider>;
}

export function useSocialContext(): SocialContextValue {
  const ctx = useContext(SocialContext);
  if (!ctx) {
    throw new Error('useSocialContext must be used inside SocialProvider');
  }
  return ctx;
}
