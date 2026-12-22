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
  writeBatch,
  type Firestore,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, FIRESTORE_DATABASE_ID, FIREBASE_PROJECT_ID } from '../firebase';
import {
  VALIDATION_LIMITS,
  type CallInvite,
  type CallInviteStatus,
  type CallMode,
  type CallPeer,
  type CallSignal,
  type ChatRoom,
  type PublicProfile,
} from '../types/portal';

/**
 * Target named Firestore database configured for chatfxp.com WebRTC signaling.
 * Matches `firebase-applet-config.json` -> `firestoreDatabaseId`.
 */
export const SIGNALING_FIRESTORE_DATABASE_ID = 'ai-studio-1f3c0ff1-e819-45d2-adf3-3c2611725bb1';

/**
 * Default ICE configuration for peer-to-peer WebRTC media connections.
 */
export const DEFAULT_RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
  iceCandidatePoolSize: 4,
};

export const STALE_PEER_MS = 4 * 60 * 60 * 1000;
export const FRESH_INVITE_MS = 120_000;

const ALLOWED_PEER_UPDATE_KEYS = ['mode', 'camEnabled', 'micEnabled', 'screenSharing'] as const;

export type PeerFlagUpdates = Partial<Pick<CallPeer, (typeof ALLOWED_PEER_UPDATE_KEYS)[number]>>;
export type CallInviteTransitionStatus = Exclude<CallInviteStatus, 'ringing'>;

/**
 * Verifies and returns the Firestore instance bound to the signaling database.
 */
export function getSignalingDatabase(): Firestore {
  if (FIRESTORE_DATABASE_ID !== SIGNALING_FIRESTORE_DATABASE_ID) {
    console.warn(
      `[webrtcSignaling] Firestore DB mismatch on project "${FIREBASE_PROJECT_ID}": expected "${SIGNALING_FIRESTORE_DATABASE_ID}", got "${FIRESTORE_DATABASE_ID}".`,
    );
  }
  return db;
}

function clampNonEmpty(value: string, fallback: string, maxLen: number): string {
  const trimmed = (value || '').trim();
  return (trimmed || fallback).slice(0, maxLen);
}

function clampOptional(value: string | undefined, maxLen: number): string {
  return (value || '').slice(0, maxLen);
}

function extractTimestampMs(ts?: Timestamp | string): number | null {
  if (!ts) return null;
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? null : parsed;
  }
  if (typeof (ts as Timestamp).toMillis === 'function') {
    return (ts as Timestamp).toMillis();
  }
  return null;
}

/**
 * Filters out stale call peer presence entries older than `STALE_PEER_MS`.
 */
export function isFreshCallPeer(peer: CallPeer, nowMs = Date.now()): boolean {
  const ms = extractTimestampMs(peer.updatedAt || peer.joinedAt);
  return ms === null || nowMs - ms < STALE_PEER_MS;
}

/**
 * Filters out expired call invitations older than `FRESH_INVITE_MS`.
 */
export function isFreshCallInvite(invite: CallInvite, nowMs = Date.now()): boolean {
  const ms = extractTimestampMs(invite.updatedAt || invite.createdAt);
  return ms === null || nowMs - ms < FRESH_INVITE_MS;
}

export function getRoomCallPeersPath(roomId: string): string {
  return `chatRooms/${roomId}/callPeers`;
}

export function getRoomCallSignalsPath(roomId: string): string {
  return `chatRooms/${roomId}/callSignals`;
}

export interface JoinRoomCallPeerParams {
  room: ChatRoom;
  currentUid: string;
  profile: PublicProfile;
  mode: CallMode;
  camEnabled: boolean;
  micEnabled: boolean;
}

/**
 * Registers the signed-in user in `/chatRooms/{roomId}/callPeers/{currentUid}`.
 * If `room.createdBy === 'system'`, atomically creates the parent `/chatRooms/{roomId}`
 * document in the same WriteBatch so `existsAfter()` passes under `firestore.rules`.
 */
export async function joinRoomCallPeer({
  room,
  currentUid,
  profile,
  mode,
  camEnabled,
  micEnabled,
}: JoinRoomCallPeerParams): Promise<void> {
  const signalingDb = getSignalingDatabase();
  const roomRef = doc(signalingDb, 'chatRooms', room.id);
  const peerRef = doc(signalingDb, getRoomCallPeersPath(room.id), currentUid);

  const batch = writeBatch(signalingDb);
  if (room.createdBy === 'system') {
    batch.set(
      roomRef,
      {
        type: room.type,
        name: clampNonEmpty(room.name, 'חדר צ׳אט', VALIDATION_LIMITS.roomNameMax),
        topic: clampOptional(room.topic, VALIDATION_LIMITS.categoryMax),
        isPublic: room.isPublic,
        participantIds: room.type === 'direct' ? room.participantIds.slice(0, 2) : [],
        lastMessageText: clampOptional(
          mode === 'video' ? '📹 התחילה שיחת וידאו בחדר' : '🎙️ התחילה שיחת קול בחדר',
          200,
        ),
        lastMessageAt: serverTimestamp(),
        createdBy: currentUid,
        createdAt: serverTimestamp(),
      },
      { merge: false },
    );
  }

  // Exact 10 keys required by isValidCallPeer() in firestore.rules
  batch.set(peerRef, {
    roomId: room.id,
    uid: currentUid,
    displayName: clampNonEmpty(profile.displayName, 'משתמש', VALIDATION_LIMITS.displayNameMax),
    avatarUrl: clampOptional(profile.avatarUrl, VALIDATION_LIMITS.avatarUrlMax),
    mode,
    camEnabled: Boolean(camEnabled),
    micEnabled: Boolean(micEnabled),
    screenSharing: false,
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await batch.commit();
}

/**
 * Updates only rule-allowed mutable presence flags on `/chatRooms/{roomId}/callPeers/{currentUid}`.
 */
export async function updateRoomCallPeerFlags(
  roomId: string,
  currentUid: string,
  updates: PeerFlagUpdates,
): Promise<void> {
  const signalingDb = getSignalingDatabase();
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  for (const key of ALLOWED_PEER_UPDATE_KEYS) {
    if (updates[key] !== undefined) {
      payload[key] = updates[key];
    }
  }

  await updateDoc(doc(signalingDb, getRoomCallPeersPath(roomId), currentUid), payload);
}

/**
 * Removes the caller's peer presence doc from `/chatRooms/{roomId}/callPeers/{currentUid}`.
 */
export async function leaveRoomCallPeer(roomId: string, currentUid: string): Promise<void> {
  const signalingDb = getSignalingDatabase();
  await deleteDoc(doc(signalingDb, getRoomCallPeersPath(roomId), currentUid));
}

/**
 * Subscribes to active call peers in `/chatRooms/{roomId}/callPeers`.
 */
export function subscribeRoomCallPeers(
  roomId: string,
  onPeers: (peers: CallPeer[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const signalingDb = getSignalingDatabase();
  const q = query(collection(signalingDb, getRoomCallPeersPath(roomId)), limit(16));
  return onSnapshot(
    q,
    (snap) => {
      const peers = snap.docs
        .map((d) => d.data() as CallPeer)
        .filter((peer) => isFreshCallPeer(peer));
      onPeers(peers);
    },
    (err) => {
      onError?.(err);
    },
  );
}

export interface SendCallSignalParams {
  roomId: string;
  fromUid: string;
  toUid: string;
  type: CallSignal['type'];
  sdp?: string;
  candidate?: string;
  sdpMid?: string;
  sdpMLineIndex?: number;
}

/**
 * Writes a targeted WebRTC signaling envelope (`offer`, `answer`, `ice`, or `bye`)
 * under `/chatRooms/{roomId}/callSignals/{signalId}` matching `isValidCallSignal()`.
 */
export async function sendCallSignal({
  roomId,
  fromUid,
  toUid,
  type,
  sdp,
  candidate,
  sdpMid,
  sdpMLineIndex,
}: SendCallSignalParams): Promise<string | null> {
  if (!roomId || !fromUid || !toUid || fromUid === toUid) return null;

  const signalingDb = getSignalingDatabase();
  const sigRef = doc(collection(signalingDb, getRoomCallSignalsPath(roomId)));
  const normalizedMLine =
    typeof sdpMLineIndex === 'number' &&
    Number.isFinite(sdpMLineIndex) &&
    sdpMLineIndex >= 0 &&
    sdpMLineIndex <= 64
      ? Math.trunc(sdpMLineIndex)
      : -1;

  // Exact 9 keys required by isValidCallSignal() in firestore.rules
  await setDoc(sigRef, {
    roomId,
    fromUid,
    toUid,
    type,
    sdp: clampOptional(sdp, VALIDATION_LIMITS.sdpMax),
    candidate: clampOptional(candidate, VALIDATION_LIMITS.candidateMax),
    sdpMid: clampOptional(sdpMid, VALIDATION_LIMITS.sdpMidMax),
    sdpMLineIndex: normalizedMLine,
    createdAt: serverTimestamp(),
  });

  return sigRef.id;
}

/**
 * Listens for newly added signaling envelopes addressed to `currentUid` in `/chatRooms/{roomId}/callSignals`.
 */
export function subscribeIncomingCallSignals(
  roomId: string,
  currentUid: string,
  onSignal: (signal: CallSignal) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const signalingDb = getSignalingDatabase();
  const q = query(
    collection(signalingDb, getRoomCallSignalsPath(roomId)),
    where('toUid', '==', currentUid),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      snap.docChanges().forEach((change) => {
        if (change.type !== 'added') return;
        const data = change.doc.data() as Omit<CallSignal, 'id'>;
        onSignal({ id: change.doc.id, ...data });
      });
    },
    (err) => {
      onError?.(err);
    },
  );
}

/**
 * Deletes a consumed WebRTC signaling document to keep Firestore storage lean.
 */
export async function deleteCallSignal(roomId: string, signalId: string): Promise<void> {
  const signalingDb = getSignalingDatabase();
  await deleteDoc(doc(signalingDb, getRoomCallSignalsPath(roomId), signalId));
}

export interface CreateCallInviteParams {
  roomId: string;
  callerUid: string;
  callerName: string;
  callerAvatar: string;
  calleeUid: string;
  calleeName: string;
  mode: CallMode;
  subsite: string;
}

/**
 * Creates a ringing 1-on-1 call invitation in top-level `/callInvites/{inviteId}`
 * matching `isValidCallInvite()` in `firestore.rules`.
 */
export async function createCallInvite({
  roomId,
  callerUid,
  callerName,
  callerAvatar,
  calleeUid,
  calleeName,
  mode,
  subsite,
}: CreateCallInviteParams): Promise<CallInvite> {
  if (!roomId || !callerUid || !calleeUid || callerUid === calleeUid) {
    throw new Error('Invalid call invite participants.');
  }

  const signalingDb = getSignalingDatabase();
  const inviteRef = doc(collection(signalingDb, 'callInvites'));

  // Exact 12 keys required by isValidCallInvite() in firestore.rules
  const safePayload = {
    roomId,
    callerUid,
    callerName: clampNonEmpty(callerName, 'משתמש', VALIDATION_LIMITS.displayNameMax),
    callerAvatar: clampOptional(callerAvatar, VALIDATION_LIMITS.avatarUrlMax),
    calleeUid,
    calleeName: clampNonEmpty(calleeName, 'משתמש', VALIDATION_LIMITS.displayNameMax),
    participantIds: [callerUid, calleeUid],
    mode,
    subsite: clampOptional(subsite, 32),
    status: 'ringing' as const,
  };

  await setDoc(inviteRef, {
    ...safePayload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const nowIso = new Date().toISOString();
  return {
    id: inviteRef.id,
    ...safePayload,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * Performs a rule-aligned status transition on `/callInvites/{inviteId}`
 * (`ringing -> accepted | rejected | cancelled`, `accepted -> ended`).
 */
export async function transitionCallInviteStatus(
  inviteId: string,
  status: CallInviteTransitionStatus,
): Promise<void> {
  const signalingDb = getSignalingDatabase();
  await updateDoc(doc(signalingDb, 'callInvites', inviteId), {
    status,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Subscribes to incoming and outgoing call invites where `currentUid` is in `participantIds`.
 */
export function subscribeCallInvites(
  currentUid: string,
  onInvites: (invites: CallInvite[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const signalingDb = getSignalingDatabase();
  const q = query(
    collection(signalingDb, 'callInvites'),
    where('participantIds', 'array-contains', currentUid),
    limit(25),
  );
  return onSnapshot(
    q,
    (snap) => {
      const invites: CallInvite[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CallInvite, 'id'>),
      }));
      onInvites(invites);
    },
    (err) => {
      onError?.(err);
    },
  );
}

export interface WebRtcMeshCallbacks {
  onRemoteStream: (remoteUid: string, stream: MediaStream, state: RTCPeerConnectionState) => void;
  onRemoteStateChange: (remoteUid: string, state: RTCPeerConnectionState) => void;
  onPeerClosed: (remoteUid: string) => void;
  onSignalError?: (err: unknown) => void;
}

export interface WebRtcMeshSessionOptions {
  roomId: string;
  localUid: string;
  getLocalStream: () => MediaStream | null;
  rtcConfig?: RTCConfiguration;
  callbacks: WebRtcMeshCallbacks;
}

/**
 * Manages RTCPeerConnection lifecycle, deterministic offerer negotiation,
 * glare rollback, ICE candidate buffering, and Firestore signal cleanup
 * for a single active chat room call.
 */
export class WebRtcMeshSession {
  readonly roomId: string;
  readonly localUid: string;
  private readonly getLocalStream: () => MediaStream | null;
  private readonly rtcConfig: RTCConfiguration;
  private readonly callbacks: WebRtcMeshCallbacks;
  private readonly pcs = new Map<string, RTCPeerConnection>();
  private readonly pendingIce = new Map<string, RTCIceCandidateInit[]>();
  private readonly processedSignals = new Set<string>();
  private disposed = false;

  constructor(options: WebRtcMeshSessionOptions) {
    this.roomId = options.roomId;
    this.localUid = options.localUid;
    this.getLocalStream = options.getLocalStream;
    this.rtcConfig = options.rtcConfig || DEFAULT_RTC_CONFIG;
    this.callbacks = options.callbacks;
  }

  private emitSignal(
    toUid: string,
    type: CallSignal['type'],
    payload: Omit<SendCallSignalParams, 'roomId' | 'fromUid' | 'toUid' | 'type'> = {},
  ): Promise<string | null> {
    return sendCallSignal({
      roomId: this.roomId,
      fromUid: this.localUid,
      toUid,
      type,
      ...payload,
    }).catch((err) => {
      if (err instanceof Error && err.message.includes('permission')) return null;
      this.callbacks.onSignalError?.(err);
      return null;
    });
  }

  private async flushPendingIce(remoteUid: string, pc: RTCPeerConnection): Promise<void> {
    const queued = this.pendingIce.get(remoteUid);
    if (!queued || queued.length === 0) return;
    this.pendingIce.delete(remoteUid);
    for (const candidate of queued) {
      await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
    }
  }

  getOrCreatePeerConnection(remoteUid: string): RTCPeerConnection {
    const existing = this.pcs.get(remoteUid);
    if (existing && existing.signalingState !== 'closed') {
      return existing;
    }

    const pc = new RTCPeerConnection(this.rtcConfig);
    this.pcs.set(remoteUid, pc);

    const localStream = this.getLocalStream();
    if (localStream) {
      localStream.getTracks().forEach((track) => {
        pc.addTrack(track, localStream);
      });
    }

    pc.onicecandidate = (event) => {
      if (!event.candidate || this.disposed) return;
      void this.emitSignal(remoteUid, 'ice', {
        candidate: event.candidate.candidate,
        sdpMid: event.candidate.sdpMid || '',
        sdpMLineIndex: event.candidate.sdpMLineIndex ?? -1,
      });
    };

    pc.ontrack = (event) => {
      if (this.disposed) return;
      const remoteStream = event.streams[0] || new MediaStream([event.track]);
      this.callbacks.onRemoteStream(remoteUid, remoteStream, pc.connectionState);
    };

    pc.onconnectionstatechange = () => {
      if (this.disposed) return;
      const state = pc.connectionState;
      this.callbacks.onRemoteStateChange(remoteUid, state);
      if (state === 'failed' || state === 'closed') {
        this.closePeer(remoteUid);
      }
    };

    return pc;
  }

  closePeer(remoteUid: string): void {
    const pc = this.pcs.get(remoteUid);
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      pc.close();
      this.pcs.delete(remoteUid);
    }
    this.pendingIce.delete(remoteUid);
    this.callbacks.onPeerClosed(remoteUid);
  }

  /**
   * Synchronizes peer connections against the current room peer UID set.
   * Deterministic tie-breaker: lexicographically smaller UID sends the initial SDP offer.
   */
  syncPeers(activeRemoteUids: Set<string>): void {
    if (this.disposed) return;

    for (const knownUid of Array.from(this.pcs.keys())) {
      if (!activeRemoteUids.has(knownUid)) {
        this.closePeer(knownUid);
      }
    }

    for (const remoteUid of activeRemoteUids) {
      if (remoteUid === this.localUid) continue;
      if (this.localUid < remoteUid && !this.pcs.has(remoteUid)) {
        const pc = this.getOrCreatePeerConnection(remoteUid);
        pc.createOffer()
          .then(async (offer) => {
            if (this.disposed) return;
            await pc.setLocalDescription(offer);
            if (offer.sdp) {
              await this.emitSignal(remoteUid, 'offer', { sdp: offer.sdp });
            }
          })
          .catch(() => {
            this.closePeer(remoteUid);
          });
      }
    }
  }

  /**
   * Processes one incoming WebRTC signal envelope with glare handling, ICE buffering,
   * and immediate deletion of the consumed Firestore document.
   */
  async handleIncomingSignal(signal: CallSignal): Promise<void> {
    if (this.disposed || this.processedSignals.has(signal.id)) return;
    this.processedSignals.add(signal.id);

    try {
      if (signal.type === 'bye') {
        this.closePeer(signal.fromUid);
        return;
      }

      if (signal.type === 'offer' && signal.sdp) {
        const pc = this.getOrCreatePeerConnection(signal.fromUid);
        const isPolitePeer = this.localUid > signal.fromUid;

        // Glare collision resolution: polite peer rolls back local offer; impolite peer ignores
        if (pc.signalingState !== 'stable') {
          if (!isPolitePeer) return;
          await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
        }

        await pc.setRemoteDescription(
          new RTCSessionDescription({ type: 'offer', sdp: signal.sdp }),
        );
        await this.flushPendingIce(signal.fromUid, pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        if (answer.sdp) {
          await this.emitSignal(signal.fromUid, 'answer', { sdp: answer.sdp });
        }
        return;
      }

      if (signal.type === 'answer' && signal.sdp) {
        const pc = this.pcs.get(signal.fromUid);
        if (pc && pc.signalingState === 'have-local-offer') {
          await pc.setRemoteDescription(
            new RTCSessionDescription({ type: 'answer', sdp: signal.sdp }),
          );
          await this.flushPendingIce(signal.fromUid, pc);
        }
        return;
      }

      if (signal.type === 'ice' && signal.candidate) {
        const candidateInit: RTCIceCandidateInit = {
          candidate: signal.candidate,
          sdpMid: signal.sdpMid || undefined,
          sdpMLineIndex: signal.sdpMLineIndex >= 0 ? signal.sdpMLineIndex : undefined,
        };
        const pc = this.pcs.get(signal.fromUid);
        if (pc && pc.remoteDescription) {
          await pc.addIceCandidate(new RTCIceCandidate(candidateInit)).catch(() => {});
        } else {
          const queueList = this.pendingIce.get(signal.fromUid) || [];
          queueList.push(candidateInit);
          this.pendingIce.set(signal.fromUid, queueList);
        }
      }
    } catch {
      // Ignore transient negotiation races
    } finally {
      void deleteCallSignal(this.roomId, signal.id).catch(() => {});
    }
  }

  /**
   * Replaces an existing sender track or attaches a new track on every active connection.
   * Returns `true` if any peer required `addTrack()` (caller should invoke `renegotiateAll()`).
   */
  async replaceOrAddTrack(
    kind: 'audio' | 'video',
    track: MediaStreamTrack,
    stream: MediaStream,
  ): Promise<boolean> {
    let addedNewTrack = false;
    for (const pc of this.pcs.values()) {
      const sender = pc.getSenders().find((s) => s.track?.kind === kind);
      if (sender) {
        await sender.replaceTrack(track);
      } else {
        pc.addTrack(track, stream);
        addedNewTrack = true;
      }
    }
    return addedNewTrack;
  }

  /**
   * Sends fresh SDP offers across all stable peer connections after track topology changes.
   */
  async renegotiateAll(): Promise<void> {
    for (const [remoteUid, pc] of this.pcs.entries()) {
      if (pc.signalingState === 'stable') {
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          if (offer.sdp) {
            await this.emitSignal(remoteUid, 'offer', { sdp: offer.sdp });
          }
        } catch {
          // Ignore negotiation race
        }
      }
    }
  }

  /**
   * Cleanly shuts down all peer connections and optionally signals `'bye'` to peers.
   */
  async dispose(sendBye = true): Promise<void> {
    if (this.disposed) return;
    this.disposed = true;

    const byePromises: Promise<unknown>[] = [];
    for (const [remoteUid, pc] of this.pcs.entries()) {
      if (sendBye) {
        byePromises.push(this.emitSignal(remoteUid, 'bye'));
      }
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      pc.close();
    }
    this.pcs.clear();
    this.pendingIce.clear();
    this.processedSignals.clear();

    if (byePromises.length > 0) {
      await Promise.allSettled(byePromises);
    }
  }
}
