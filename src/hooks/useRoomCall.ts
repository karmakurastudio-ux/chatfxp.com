import { useCallback, useEffect, useRef, useState } from 'react';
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
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  VALIDATION_LIMITS,
  type CallInvite,
  type CallMode,
  type CallPeer,
  type CallSignal,
  type ChatRoom,
  type PublicProfile,
} from '../types/portal';

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
  iceCandidatePoolSize: 4,
};

const STALE_PEER_MS = 4 * 60 * 60 * 1000;

function isFreshPeer(peer: CallPeer): boolean {
  const ts = peer.updatedAt || peer.joinedAt;
  if (!ts) return true;
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) || Date.now() - parsed < STALE_PEER_MS;
  }
  const maybeTs = ts as Timestamp;
  if (typeof maybeTs.toMillis === 'function') {
    return Date.now() - maybeTs.toMillis() < STALE_PEER_MS;
  }
  return true;
}

export interface RemotePeerMedia {
  uid: string;
  stream: MediaStream;
  connectionState: RTCPeerConnectionState;
}

export interface MediaDeviceOption {
  deviceId: string;
  label: string;
}

interface UseRoomCallParams {
  authReady: boolean;
  currentUid: string | null;
  currentUserProfile: PublicProfile | null;
  viewedRoom: ChatRoom | null;
  onRequireLogin: () => void;
  onNotify?: (message: string) => void;
}

export function useRoomCall({
  authReady,
  currentUid,
  currentUserProfile,
  viewedRoom,
  onRequireLogin,
  onNotify,
}: UseRoomCallParams) {
  // Active call state (persists even if the user navigates tabs/subsites)
  const [activeCallRoom, setActiveCallRoom] = useState<ChatRoom | null>(null);
  const [callMode, setCallMode] = useState<CallMode>('video');
  const [joining, setJoining] = useState(false);
  const [callError, setCallError] = useState('');
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [callDurationSec, setCallDurationSec] = useState(0);
  const [micLevel, setMicLevel] = useState(0);

  // Media streams
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteMediaMap, setRemoteMediaMap] = useState<Record<string, RemotePeerMedia>>({});

  // Presence lists
  const [viewedRoomPeers, setViewedRoomPeers] = useState<CallPeer[]>([]);
  const [callRoomPeers, setCallRoomPeers] = useState<CallPeer[]>([]);

  // P2P Call Invites (Approve / Reject handshake)
  const [incomingInvites, setIncomingInvites] = useState<CallInvite[]>([]);
  const [outgoingInvite, setOutgoingInvite] = useState<CallInvite | null>(null);

  // Available hardware devices
  const [audioDevices, setAudioDevices] = useState<MediaDeviceOption[]>([]);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceOption[]>([]);
  const [selectedAudioId, setSelectedAudioId] = useState('');
  const [selectedVideoId, setSelectedVideoId] = useState('');

  // Mutable refs for WebRTC internals (prevents stale closures & reconnect loops)
  const localStreamRef = useRef<MediaStream | null>(null);
  const cameraTrackBackupRef = useRef<MediaStreamTrack | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const activeCallRoomRef = useRef<ChatRoom | null>(null);
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const processedSignalsRef = useRef<Set<string>>(new Set());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafLevelRef = useRef<number>(0);
  const pendingOutgoingRoomRef = useRef<ChatRoom | null>(null);
  const outgoingInviteIdRef = useRef<string | null>(null);
  const handledInviteStatusesRef = useRef<Set<string>>(new Set());
  const onRequireLoginRef = useRef(onRequireLogin);
  const onNotifyRef = useRef(onNotify);

  activeCallRoomRef.current = activeCallRoom;
  onRequireLoginRef.current = onRequireLogin;
  onNotifyRef.current = onNotify;

  const isInCall = Boolean(activeCallRoom && localStream);

  // Live duration timer while in a call
  useEffect(() => {
    if (!isInCall) {
      setCallDurationSec(0);
      return;
    }
    const timer = window.setInterval(() => {
      setCallDurationSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isInCall]);

  // Real-time local microphone audio meter via Web Audio API
  useEffect(() => {
    if (!localStream || !micEnabled) {
      setMicLevel(0);
      return;
    }
    const audioTracks = localStream.getAudioTracks();
    if (audioTracks.length === 0) {
      setMicLevel(0);
      return;
    }

    let cancelled = false;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(new MediaStream([audioTracks[0]]));
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const sample = () => {
        if (cancelled) return;
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) sum += data[i];
        const avg = sum / data.length;
        setMicLevel(Math.min(100, Math.round((avg / 90) * 100)));
        rafLevelRef.current = window.requestAnimationFrame(sample);
      };
      rafLevelRef.current = window.requestAnimationFrame(sample);
    } catch {
      setMicLevel(0);
    }

    return () => {
      cancelled = true;
      if (rafLevelRef.current) window.cancelAnimationFrame(rafLevelRef.current);
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      setMicLevel(0);
    };
  }, [localStream, micEnabled]);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const mics = devices
        .filter((d) => d.kind === 'audioinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `מיקרופון ${idx + 1}`,
        }));
      const cams = devices
        .filter((d) => d.kind === 'videoinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `מצלמה ${idx + 1}`,
        }));
      setAudioDevices(mics);
      setVideoDevices(cams);
    } catch {
      // ignore enumeration errors
    }
  }, []);

  // Watch live call peers in whichever room the user is currently viewing
  useEffect(() => {
    if (!authReady || !viewedRoom?.id) {
      setViewedRoomPeers((prev) => (prev.length === 0 ? prev : []));
      return;
    }
    if (!viewedRoom.isPublic && !currentUid) {
      setViewedRoomPeers((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const peersPath = `chatRooms/${viewedRoom.id}/callPeers`;
    const q = query(collection(db, peersPath), limit(16));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as CallPeer)
          .filter(isFreshPeer);
        setViewedRoomPeers(list);
      },
      (err) => {
        if (err instanceof Error && err.message.includes('permission')) {
          setViewedRoomPeers([]);
          return;
        }
        handleFirestoreError(err, OperationType.LIST, peersPath);
      },
    );
    return unsub;
  }, [authReady, viewedRoom?.id, viewedRoom?.isPublic, currentUid]);

  const sendSignal = useCallback(
    async (
      roomId: string,
      toUid: string,
      type: CallSignal['type'],
      payload: { sdp?: string; candidate?: string; sdpMid?: string; sdpMLineIndex?: number } = {},
    ) => {
      if (!currentUid || toUid === currentUid) return;
      const sigRef = doc(collection(db, `chatRooms/${roomId}/callSignals`));
      try {
        await setDoc(sigRef, {
          roomId,
          fromUid: currentUid,
          toUid,
          type,
          sdp: (payload.sdp || '').slice(0, VALIDATION_LIMITS.sdpMax),
          candidate: (payload.candidate || '').slice(0, VALIDATION_LIMITS.candidateMax),
          sdpMid: (payload.sdpMid || '').slice(0, VALIDATION_LIMITS.sdpMidMax),
          sdpMLineIndex:
            typeof payload.sdpMLineIndex === 'number' &&
            payload.sdpMLineIndex >= 0 &&
            payload.sdpMLineIndex <= 64
              ? payload.sdpMLineIndex
              : -1,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        if (err instanceof Error && err.message.includes('permission')) return;
        handleFirestoreError(err, OperationType.CREATE, `chatRooms/${roomId}/callSignals`);
      }
    },
    [currentUid],
  );

  const closePeerConnection = useCallback((remoteUid: string) => {
    const pc = pcsRef.current.get(remoteUid);
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      pc.close();
      pcsRef.current.delete(remoteUid);
    }
    pendingIceRef.current.delete(remoteUid);
    setRemoteMediaMap((prev) => {
      if (!prev[remoteUid]) return prev;
      const next = { ...prev };
      delete next[remoteUid];
      return next;
    });
  }, []);

  const getOrCreatePeerConnection = useCallback(
    (roomId: string, remoteUid: string): RTCPeerConnection => {
      const existing = pcsRef.current.get(remoteUid);
      if (existing && existing.signalingState !== 'closed') {
        return existing;
      }

      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcsRef.current.set(remoteUid, pc);

      const stream = localStreamRef.current;
      if (stream) {
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          void sendSignal(roomId, remoteUid, 'ice', {
            candidate: event.candidate.candidate,
            sdpMid: event.candidate.sdpMid || '',
            sdpMLineIndex: event.candidate.sdpMLineIndex ?? -1,
          });
        }
      };

      pc.ontrack = (event) => {
        const remoteStream = event.streams[0] || new MediaStream([event.track]);
        setRemoteMediaMap((prev) => ({
          ...prev,
          [remoteUid]: {
            uid: remoteUid,
            stream: remoteStream,
            connectionState: pc.connectionState,
          },
        }));
      };

      pc.onconnectionstatechange = () => {
        const state = pc.connectionState;
        setRemoteMediaMap((prev) => {
          const entry = prev[remoteUid];
          if (!entry) return prev;
          return {
            ...prev,
            [remoteUid]: { ...entry, connectionState: state },
          };
        });
        if (state === 'failed' || state === 'closed') {
          closePeerConnection(remoteUid);
        }
      };

      return pc;
    },
    [closePeerConnection, sendSignal],
  );

  // Sync peers & initiate offers for active call room
  useEffect(() => {
    if (!authReady || !activeCallRoom?.id || !currentUid) {
      setCallRoomPeers((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const roomId = activeCallRoom.id;
    const peersPath = `chatRooms/${roomId}/callPeers`;
    const q = query(collection(db, peersPath), limit(16));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const peers = snap.docs
          .map((d) => d.data() as CallPeer)
          .filter(isFreshPeer);
        setCallRoomPeers(peers);

        const activeRemoteUids = new Set(
          peers.filter((p) => p.uid !== currentUid).map((p) => p.uid),
        );

        // Close connections to peers who left the call
        for (const knownUid of Array.from(pcsRef.current.keys())) {
          if (!activeRemoteUids.has(knownUid)) {
            closePeerConnection(knownUid);
          }
        }

        // Deterministic offerer rule (lexicographically smaller UID sends initial offer)
        for (const remoteUid of activeRemoteUids) {
          if (currentUid < remoteUid && !pcsRef.current.has(remoteUid)) {
            const pc = getOrCreatePeerConnection(roomId, remoteUid);
            pc.createOffer()
              .then(async (offer) => {
                await pc.setLocalDescription(offer);
                if (offer.sdp) {
                  await sendSignal(roomId, remoteUid, 'offer', { sdp: offer.sdp });
                }
              })
              .catch(() => {
                closePeerConnection(remoteUid);
              });
          }
        }
      },
      (err) => {
        if (err instanceof Error && err.message.includes('permission')) return;
        handleFirestoreError(err, OperationType.LIST, peersPath);
      },
    );

    return unsub;
  }, [authReady, activeCallRoom?.id, currentUid, closePeerConnection, getOrCreatePeerConnection, sendSignal]);

  // Listen for targeted incoming WebRTC signals (offer / answer / ice / bye)
  useEffect(() => {
    if (!authReady || !activeCallRoom?.id || !currentUid) return;

    const roomId = activeCallRoom.id;
    const signalsPath = `chatRooms/${roomId}/callSignals`;
    const q = query(
      collection(db, signalsPath),
      where('toUid', '==', currentUid),
      limit(50),
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        snap.docChanges().forEach((change) => {
          if (change.type !== 'added') return;
          const sigId = change.doc.id;
          if (processedSignalsRef.current.has(sigId)) return;
          processedSignalsRef.current.add(sigId);

          const signal = { id: sigId, ...(change.doc.data() as Omit<CallSignal, 'id'>) };

          void (async () => {
            try {
              if (signal.type === 'bye') {
                closePeerConnection(signal.fromUid);
              } else if (signal.type === 'offer' && signal.sdp) {
                const pc = getOrCreatePeerConnection(roomId, signal.fromUid);
                await pc.setRemoteDescription(
                  new RTCSessionDescription({ type: 'offer', sdp: signal.sdp }),
                );
                const queued = pendingIceRef.current.get(signal.fromUid) || [];
                pendingIceRef.current.delete(signal.fromUid);
                for (const ice of queued) {
                  await pc.addIceCandidate(new RTCIceCandidate(ice)).catch(() => {});
                }
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                if (answer.sdp) {
                  await sendSignal(roomId, signal.fromUid, 'answer', { sdp: answer.sdp });
                }
              } else if (signal.type === 'answer' && signal.sdp) {
                const pc = pcsRef.current.get(signal.fromUid);
                if (pc && pc.signalingState === 'have-local-offer') {
                  await pc.setRemoteDescription(
                    new RTCSessionDescription({ type: 'answer', sdp: signal.sdp }),
                  );
                  const queued = pendingIceRef.current.get(signal.fromUid) || [];
                  pendingIceRef.current.delete(signal.fromUid);
                  for (const ice of queued) {
                    await pc.addIceCandidate(new RTCIceCandidate(ice)).catch(() => {});
                  }
                }
              } else if (signal.type === 'ice' && signal.candidate) {
                const iceInit: RTCIceCandidateInit = {
                  candidate: signal.candidate,
                  sdpMid: signal.sdpMid || undefined,
                  sdpMLineIndex: signal.sdpMLineIndex >= 0 ? signal.sdpMLineIndex : undefined,
                };
                const pc = pcsRef.current.get(signal.fromUid);
                if (pc && pc.remoteDescription) {
                  await pc.addIceCandidate(new RTCIceCandidate(iceInit)).catch(() => {});
                } else {
                  const list = pendingIceRef.current.get(signal.fromUid) || [];
                  list.push(iceInit);
                  pendingIceRef.current.set(signal.fromUid, list);
                }
              }
            } catch {
              // ignore transient negotiation collisions
            } finally {
              // Delete consumed signaling document immediately to keep Firestore clean
              void deleteDoc(doc(db, signalsPath, sigId)).catch(() => {});
            }
          })();
        });
      },
      (err) => {
        if (err instanceof Error && err.message.includes('permission')) return;
        handleFirestoreError(err, OperationType.LIST, signalsPath);
      },
    );

    return unsub;
  }, [authReady, activeCallRoom?.id, currentUid, closePeerConnection, getOrCreatePeerConnection, sendSignal]);

  const leaveCall = useCallback(async () => {
    const room = activeCallRoomRef.current;

    // Notify connected peers & close all RTCPeerConnections
    for (const [remoteUid, pc] of pcsRef.current.entries()) {
      if (room && currentUid) {
        void sendSignal(room.id, remoteUid, 'bye');
      }
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      pc.close();
    }
    pcsRef.current.clear();
    pendingIceRef.current.clear();
    processedSignalsRef.current.clear();

    // Stop screen share stream if active
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    if (cameraTrackBackupRef.current) {
      cameraTrackBackupRef.current.stop();
      cameraTrackBackupRef.current = null;
    }

    // Stop local camera & mic tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }

    setLocalStream(null);
    setRemoteMediaMap({});
    setActiveCallRoom(null);
    setScreenSharing(false);
    setExpanded(false);
    setCallError('');

    if (room && currentUid) {
      try {
        await deleteDoc(doc(db, `chatRooms/${room.id}/callPeers`, currentUid));
      } catch {
        // ignore if already deleted
      }
    }
  }, [currentUid, sendSignal]);

  // Ensure clean hang-up on tab close or component unmount
  useEffect(() => {
    const handleBeforeUnload = () => {
      const room = activeCallRoomRef.current;
      if (room && currentUid) {
        void deleteDoc(doc(db, `chatRooms/${room.id}/callPeers`, currentUid)).catch(() => {});
      }
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      handleBeforeUnload();
    };
  }, [currentUid]);

  const joinCall = useCallback(
    async (room: ChatRoom, requestedMode: CallMode) => {
      if (!currentUid || !currentUserProfile) {
        onRequireLoginRef.current();
        return;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setCallError('הדפדפן אינו תומך בגישה למצלמה ומיקרופון (נדרש חיבור HTTPS מאובטח).');
        return;
      }

      // If already in another room's call, leave it first
      if (activeCallRoomRef.current && activeCallRoomRef.current.id !== room.id) {
        await leaveCall();
      } else if (activeCallRoomRef.current?.id === room.id && localStreamRef.current) {
        setExpanded(true);
        return;
      }

      setJoining(true);
      setCallError('');

      let stream: MediaStream | null = null;
      let resolvedMode: CallMode = requestedMode;

      try {
        if (requestedMode === 'video') {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: {
                width: { ideal: 640 },
                height: { ideal: 360 },
                facingMode: 'user',
              },
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              },
            });
          } catch {
            // Graceful fallback to microphone-only if no webcam is available
            stream = await navigator.mediaDevices.getUserMedia({
              video: false,
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              },
            });
            resolvedMode = 'audio';
            onNotifyRef.current?.('לא זוהתה מצלמה פעילה — התחברת עם מיקרופון בלבד');
          }
        } else {
          stream = await navigator.mediaDevices.getUserMedia({
            video: false,
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
        }
      } catch (err) {
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCallError('יש לאשר גישה למיקרופון ולמצלמה בדפדפן כדי להצטרף לשיחה.');
        } else if (name === 'NotFoundError') {
          setCallError('לא נמצאו מיקרופון או מצלמה מחוברים במכשיר.');
        } else {
          setCallError('לא הצלחנו להפעיל את המצלמה או המיקרופון. בדוק שהמכשיר לא בשימוש באפליקציה אחרת.');
        }
        setJoining(false);
        return;
      }

      localStreamRef.current = stream;
      setLocalStream(stream);
      setCallMode(resolvedMode);
      const hasVideo = stream.getVideoTracks().length > 0;
      setCamEnabled(hasVideo);
      setMicEnabled(stream.getAudioTracks().length > 0);
      setScreenSharing(false);

      const audioTrack = stream.getAudioTracks()[0];
      const videoTrack = stream.getVideoTracks()[0];
      if (audioTrack) setSelectedAudioId(audioTrack.getSettings().deviceId || '');
      if (videoTrack) setSelectedVideoId(videoTrack.getSettings().deviceId || '');
      void refreshDevices();

      // Register peer presence in Firestore (atomically creating system topic room if needed)
      const roomRef = doc(db, 'chatRooms', room.id);
      const peerRef = doc(db, `chatRooms/${room.id}/callPeers`, currentUid);
      try {
        const batch = writeBatch(db);
        if (room.createdBy === 'system') {
          batch.set(
            roomRef,
            {
              type: room.type,
              name: room.name.slice(0, VALIDATION_LIMITS.roomNameMax),
              topic: room.topic.slice(0, VALIDATION_LIMITS.categoryMax),
              isPublic: room.isPublic,
              participantIds: room.participantIds,
              lastMessageText:
                resolvedMode === 'video' ? '📹 התחילה שיחת וידאו בחדר' : '🎙️ התחילה שיחת קול בחדר',
              lastMessageAt: serverTimestamp(),
              createdBy: currentUid,
              createdAt: serverTimestamp(),
            },
            { merge: false },
          );
        }
        batch.set(peerRef, {
          roomId: room.id,
          uid: currentUid,
          displayName: currentUserProfile.displayName.slice(0, VALIDATION_LIMITS.displayNameMax),
          avatarUrl: currentUserProfile.avatarUrl.slice(0, VALIDATION_LIMITS.avatarUrlMax),
          mode: resolvedMode,
          camEnabled: hasVideo,
          micEnabled: stream.getAudioTracks().length > 0,
          screenSharing: false,
          joinedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        setActiveCallRoom(room);
        onNotifyRef.current?.(
          room.type === 'direct'
            ? resolvedMode === 'video'
              ? `הצטרפת לשיחת וידאו 1-על-1 (${room.name})`
              : `הצטרפת לשיחת קול 1-על-1 (${room.name})`
            : resolvedMode === 'video'
              ? `עלה לשידור מצלמה ומיקרופון בחדר "${room.name}"`
              : `עלה לשידור קולי בחדר "${room.name}"`,
        );
      } catch (err) {
        stream.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
        setLocalStream(null);
        handleFirestoreError(err, OperationType.WRITE, `chatRooms/${room.id}/callPeers/${currentUid}`);
      } finally {
        setJoining(false);
      }
    },
    [currentUid, currentUserProfile, leaveCall, refreshDevices],
  );

  const joinCallRef = useRef(joinCall);
  joinCallRef.current = joinCall;

  const syncPeerFlags = useCallback(
    async (updates: Partial<Pick<CallPeer, 'mode' | 'camEnabled' | 'micEnabled' | 'screenSharing'>>) => {
      const room = activeCallRoomRef.current;
      if (!room || !currentUid) return;
      try {
        await updateDoc(doc(db, `chatRooms/${room.id}/callPeers`, currentUid), {
          ...updates,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // ignore if peer doc already removed
      }
    },
    [currentUid],
  );

  const renegotiateAllPeers = useCallback(async () => {
    const room = activeCallRoomRef.current;
    if (!room) return;
    for (const [remoteUid, pc] of pcsRef.current.entries()) {
      if (pc.signalingState === 'stable') {
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          if (offer.sdp) {
            await sendSignal(room.id, remoteUid, 'offer', { sdp: offer.sdp });
          }
        } catch {
          // ignore race
        }
      }
    }
  }, [sendSignal]);

  const toggleMic = useCallback(async () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const tracks = stream.getAudioTracks();
    if (tracks.length === 0) return;
    const next = !micEnabled;
    tracks.forEach((t) => {
      t.enabled = next;
    });
    setMicEnabled(next);
    await syncPeerFlags({ micEnabled: next });
  }, [micEnabled, syncPeerFlags]);

  const toggleCamera = useCallback(async () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const existingVideo = stream.getVideoTracks()[0];

    if (existingVideo) {
      const next = !camEnabled;
      existingVideo.enabled = next;
      setCamEnabled(next);
      await syncPeerFlags({ camEnabled: next, mode: next ? 'video' : 'audio' });
      return;
    }

    // Joined audio-only -> request webcam dynamically and upgrade peers!
    try {
      const camStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 360 }, facingMode: 'user' },
      });
      const newVideoTrack = camStream.getVideoTracks()[0];
      if (!newVideoTrack) return;

      stream.addTrack(newVideoTrack);
      setLocalStream(new MediaStream(stream.getTracks()));
      setCamEnabled(true);
      setCallMode('video');
      setSelectedVideoId(newVideoTrack.getSettings().deviceId || '');
      void refreshDevices();

      for (const pc of pcsRef.current.values()) {
        const videoSender = pc.getSenders().find((s) => s.track?.kind === 'video');
        if (videoSender) {
          await videoSender.replaceTrack(newVideoTrack);
        } else {
          pc.addTrack(newVideoTrack, stream);
        }
      }
      await renegotiateAllPeers();
      await syncPeerFlags({ camEnabled: true, mode: 'video' });
    } catch {
      setCallError('לא ניתן להפעיל מצלמה — בדוק הרשאות מצלמה בדפדפן.');
    }
  }, [camEnabled, refreshDevices, renegotiateAllPeers, syncPeerFlags]);

  const toggleScreenShare = useCallback(async () => {
    const stream = localStreamRef.current;
    if (!stream) return;

    if (screenSharing) {
      // Restore camera track
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
        screenStreamRef.current = null;
      }
      const currentScreenTrack = stream.getVideoTracks()[0];
      if (currentScreenTrack) stream.removeTrack(currentScreenTrack);

      const backupCam = cameraTrackBackupRef.current;
      cameraTrackBackupRef.current = null;
      if (backupCam && backupCam.readyState === 'live') {
        stream.addTrack(backupCam);
        for (const pc of pcsRef.current.values()) {
          const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
          if (sender) await sender.replaceTrack(backupCam);
        }
        setCamEnabled(backupCam.enabled);
      } else {
        setCamEnabled(false);
      }

      setLocalStream(new MediaStream(stream.getTracks()));
      setScreenSharing(false);
      await syncPeerFlags({ screenSharing: false, camEnabled: Boolean(backupCam?.enabled) });
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setCallError('שיתוף מסך אינו נתמך בדפדפן זה.');
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = displayStream.getVideoTracks()[0];
      if (!screenTrack) return;

      screenStreamRef.current = displayStream;
      const prevCam = stream.getVideoTracks()[0] || null;
      if (prevCam) {
        cameraTrackBackupRef.current = prevCam;
        stream.removeTrack(prevCam);
      }
      stream.addTrack(screenTrack);

      for (const pc of pcsRef.current.values()) {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
        if (sender) {
          await sender.replaceTrack(screenTrack);
        } else {
          pc.addTrack(screenTrack, stream);
        }
      }
      if (!prevCam) {
        await renegotiateAllPeers();
      }

      screenTrack.onended = () => {
        void toggleScreenShare();
      };

      setLocalStream(new MediaStream(stream.getTracks()));
      setScreenSharing(true);
      setCamEnabled(true);
      await syncPeerFlags({ screenSharing: true, camEnabled: true, mode: 'video' });
    } catch {
      // User cancelled screen picker
    }
  }, [renegotiateAllPeers, screenSharing, syncPeerFlags]);

  const switchDevice = useCallback(
    async (kind: 'audioinput' | 'videoinput', deviceId: string) => {
      const stream = localStreamRef.current;
      if (!stream || !deviceId) return;
      try {
        const nextStream = await navigator.mediaDevices.getUserMedia(
          kind === 'audioinput'
            ? { audio: { deviceId: { exact: deviceId } }, video: false }
            : { video: { deviceId: { exact: deviceId }, width: { ideal: 640 }, height: { ideal: 360 } }, audio: false },
        );
        const newTrack =
          kind === 'audioinput' ? nextStream.getAudioTracks()[0] : nextStream.getVideoTracks()[0];
        if (!newTrack) return;

        const oldTracks =
          kind === 'audioinput' ? stream.getAudioTracks() : stream.getVideoTracks();
        oldTracks.forEach((t) => {
          stream.removeTrack(t);
          t.stop();
        });
        stream.addTrack(newTrack);

        const trackKind = kind === 'audioinput' ? 'audio' : 'video';
        for (const pc of pcsRef.current.values()) {
          const sender = pc.getSenders().find((s) => s.track?.kind === trackKind);
          if (sender) {
            await sender.replaceTrack(newTrack);
          } else {
            pc.addTrack(newTrack, stream);
          }
        }
        setLocalStream(new MediaStream(stream.getTracks()));
        if (kind === 'audioinput') {
          setSelectedAudioId(deviceId);
          newTrack.enabled = micEnabled;
        } else {
          setSelectedVideoId(deviceId);
          newTrack.enabled = camEnabled;
        }
      } catch {
        setCallError('לא הצלחנו להחליף את התקן המדיה.');
      }
    },
    [camEnabled, micEnabled],
  );

  // Real-time listener for incoming & outgoing P2P call invitations
  useEffect(() => {
    if (!authReady || !currentUid) {
      setIncomingInvites((prev) => (prev.length === 0 ? prev : []));
      setOutgoingInvite((prev) => (prev === null ? prev : null));
      return;
    }

    const q = query(
      collection(db, 'callInvites'),
      where('participantIds', 'array-contains', currentUid),
      limit(25),
    );

    const isFreshInvite = (inv: CallInvite): boolean => {
      const ts = inv.updatedAt || inv.createdAt;
      if (!ts) return true;
      if (typeof ts === 'string') {
        const ms = Date.parse(ts);
        return Number.isNaN(ms) || Date.now() - ms < 120_000;
      }
      const maybeTs = ts as Timestamp;
      if (typeof maybeTs.toMillis === 'function') {
        return Date.now() - maybeTs.toMillis() < 120_000;
      }
      return true;
    };

    const unsub = onSnapshot(
      q,
      (snap) => {
        const all: CallInvite[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CallInvite, 'id'>),
        }));

        const incoming = all.filter(
          (inv) => inv.calleeUid === currentUid && inv.status === 'ringing' && isFreshInvite(inv),
        );
        setIncomingInvites(incoming);

        const activeOutId = outgoingInviteIdRef.current;
        if (activeOutId) {
          const match = all.find((inv) => inv.id === activeOutId);
          if (!match) {
            setOutgoingInvite(null);
            outgoingInviteIdRef.current = null;
          } else if (match.status === 'ringing') {
            setOutgoingInvite(match);
          } else {
            const key = `${match.id}:${match.status}`;
            if (!handledInviteStatusesRef.current.has(key)) {
              handledInviteStatusesRef.current.add(key);
              if (match.status === 'accepted') {
                const targetRoom = pendingOutgoingRoomRef.current || {
                  id: match.roomId,
                  type: 'direct',
                  name: match.calleeName,
                  topic: 'שיחה ישירה',
                  isPublic: false,
                  participantIds: match.participantIds,
                  lastMessageText: 'שיחת P2P מאושרת',
                  createdBy: currentUid,
                };
                setOutgoingInvite(null);
                outgoingInviteIdRef.current = null;
                pendingOutgoingRoomRef.current = null;
                onNotifyRef.current?.(`${match.calleeName} אישר/ה את השיחה — מתחבר ל-P2P!`);
                void joinCallRef.current(targetRoom, match.mode).then(() => setExpanded(true));
              } else if (match.status === 'rejected') {
                setOutgoingInvite(null);
                outgoingInviteIdRef.current = null;
                pendingOutgoingRoomRef.current = null;
                onNotifyRef.current?.(`${match.calleeName} דחה/דחתה את בקשת השיחה.`);
              } else if (match.status === 'cancelled' || match.status === 'ended') {
                setOutgoingInvite(null);
                outgoingInviteIdRef.current = null;
                pendingOutgoingRoomRef.current = null;
              }
            }
          }
        }
      },
      (err) => {
        if (err instanceof Error && err.message.includes('permission')) return;
        handleFirestoreError(err, OperationType.LIST, 'callInvites');
      },
    );

    return unsub;
  }, [authReady, currentUid]);

  const sendCallInvite = useCallback(
    async (
      room: ChatRoom,
      calleeUid: string,
      calleeName: string,
      mode: CallMode,
      subsite: string,
    ) => {
      if (!currentUid || !currentUserProfile) {
        onRequireLoginRef.current();
        return;
      }
      if (calleeUid === currentUid) return;

      // Cancel any previous ringing outgoing invite first
      if (outgoingInviteIdRef.current) {
        const prevId = outgoingInviteIdRef.current;
        outgoingInviteIdRef.current = null;
        await updateDoc(doc(db, 'callInvites', prevId), {
          status: 'cancelled',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }

      const inviteRef = doc(collection(db, 'callInvites'));
      const payload = {
        roomId: room.id,
        callerUid: currentUid,
        callerName: currentUserProfile.displayName.slice(0, VALIDATION_LIMITS.displayNameMax),
        callerAvatar: currentUserProfile.avatarUrl.slice(0, VALIDATION_LIMITS.avatarUrlMax),
        calleeUid,
        calleeName: calleeName.slice(0, VALIDATION_LIMITS.displayNameMax),
        participantIds: [currentUid, calleeUid],
        mode,
        subsite: subsite.slice(0, 32),
        status: 'ringing' as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        pendingOutgoingRoomRef.current = room;
        outgoingInviteIdRef.current = inviteRef.id;
        await setDoc(inviteRef, payload);
        setOutgoingInvite({
          id: inviteRef.id,
          ...payload,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        onNotifyRef.current?.(`נשלחה בקשת שיחת ${mode === 'video' ? 'וידאו P2P' : 'קול P2P'} אל ${calleeName} — ממתין לאישור`);
      } catch (err) {
        outgoingInviteIdRef.current = null;
        pendingOutgoingRoomRef.current = null;
        handleFirestoreError(err, OperationType.CREATE, `callInvites/${inviteRef.id}`);
      }
    },
    [currentUid, currentUserProfile],
  );

  const approveIncomingInvite = useCallback(
    async (invite: CallInvite, room: ChatRoom) => {
      if (!currentUid || !currentUserProfile) {
        onRequireLoginRef.current();
        return;
      }
      try {
        await updateDoc(doc(db, 'callInvites', invite.id), {
          status: 'accepted',
          updatedAt: serverTimestamp(),
        });
        setIncomingInvites((prev) => prev.filter((i) => i.id !== invite.id));
        await joinCall(room, invite.mode);
        setExpanded(true);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `callInvites/${invite.id}`);
      }
    },
    [currentUid, currentUserProfile, joinCall],
  );

  const rejectIncomingInvite = useCallback(
    async (invite: CallInvite) => {
      if (!currentUid) return;
      try {
        await updateDoc(doc(db, 'callInvites', invite.id), {
          status: 'rejected',
          updatedAt: serverTimestamp(),
        });
        setIncomingInvites((prev) => prev.filter((i) => i.id !== invite.id));
        onNotifyRef.current?.(`דחית את בקשת השיחה מ-${invite.callerName}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `callInvites/${invite.id}`);
      }
    },
    [currentUid],
  );

  const cancelOutgoingInvite = useCallback(async () => {
    const activeId = outgoingInviteIdRef.current;
    outgoingInviteIdRef.current = null;
    pendingOutgoingRoomRef.current = null;
    setOutgoingInvite(null);
    if (!activeId) return;
    try {
      await updateDoc(doc(db, 'callInvites', activeId), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Ignore if already updated
    }
  }, []);

  return {
    activeCallRoom,
    callMode,
    isInCall,
    joining,
    callError,
    clearCallError: () => setCallError(''),
    micEnabled,
    camEnabled,
    screenSharing,
    expanded,
    setExpanded,
    callDurationSec,
    micLevel,
    localStream,
    remoteMediaMap,
    viewedRoomPeers,
    callRoomPeers,
    incomingInvites,
    outgoingInvite,
    audioDevices,
    videoDevices,
    selectedAudioId,
    selectedVideoId,
    joinCall,
    leaveCall,
    toggleMic,
    toggleCamera,
    toggleScreenShare,
    switchDevice,
    sendCallInvite,
    approveIncomingInvite,
    rejectIncomingInvite,
    cancelOutgoingInvite,
  };
}
