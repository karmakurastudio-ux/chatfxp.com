import { useCallback, useEffect, useRef, useState } from 'react';
import { handleFirestoreError, OperationType } from '../firebase';
import {
  createCallInvite,
  getRoomCallPeersPath,
  getRoomCallSignalsPath,
  isFreshCallInvite,
  joinRoomCallPeer,
  leaveRoomCallPeer,
  subscribeCallInvites,
  subscribeIncomingCallSignals,
  subscribeRoomCallPeers,
  transitionCallInviteStatus,
  updateRoomCallPeerFlags,
  WebRtcMeshSession,
  type PeerFlagUpdates,
} from '../services/webrtcSignaling';
import type {
  CallInvite,
  CallMode,
  CallPeer,
  ChatRoom,
  PublicProfile,
} from '../types/portal';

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
  const meshSessionRef = useRef<WebRtcMeshSession | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafLevelRef = useRef<number>(0);
  const pendingOutgoingRoomRef = useRef<ChatRoom | null>(null);
  const outgoingInviteIdRef = useRef<string | null>(null);
  const activeAcceptedInviteIdRef = useRef<string | null>(null);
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
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

    const peersPath = getRoomCallPeersPath(viewedRoom.id);
    return subscribeRoomCallPeers(
      viewedRoom.id,
      (list) => setViewedRoomPeers(list),
      (err) => {
        if (err instanceof Error && err.message.includes('permission')) {
          setViewedRoomPeers([]);
          return;
        }
        handleFirestoreError(err, OperationType.LIST, peersPath);
      },
    );
  }, [authReady, viewedRoom?.id, viewedRoom?.isPublic, currentUid]);

  // Manage WebRTC mesh session, peers sync, and targeted callSignals for the active call room
  useEffect(() => {
    if (!authReady || !activeCallRoom?.id || !currentUid) {
      setCallRoomPeers((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const roomId = activeCallRoom.id;
    const peersPath = getRoomCallPeersPath(roomId);
    const signalsPath = getRoomCallSignalsPath(roomId);

    const session = new WebRtcMeshSession({
      roomId,
      localUid: currentUid,
      getLocalStream: () => localStreamRef.current,
      callbacks: {
        onRemoteStream: (remoteUid, stream, connectionState) => {
          setRemoteMediaMap((prev) => ({
            ...prev,
            [remoteUid]: { uid: remoteUid, stream, connectionState },
          }));
        },
        onRemoteStateChange: (remoteUid, connectionState) => {
          setRemoteMediaMap((prev) => {
            const entry = prev[remoteUid];
            if (!entry) return prev;
            return {
              ...prev,
              [remoteUid]: { ...entry, connectionState },
            };
          });
        },
        onPeerClosed: (remoteUid) => {
          setRemoteMediaMap((prev) => {
            if (!prev[remoteUid]) return prev;
            const next = { ...prev };
            delete next[remoteUid];
            return next;
          });
        },
        onSignalError: (err) => {
          handleFirestoreError(err, OperationType.CREATE, signalsPath);
        },
      },
    });
    meshSessionRef.current = session;

    const unsubPeers = subscribeRoomCallPeers(
      roomId,
      (peers) => {
        setCallRoomPeers(peers);
        const activeRemoteUids = new Set(
          peers.filter((p) => p.uid !== currentUid).map((p) => p.uid),
        );
        session.syncPeers(activeRemoteUids);
      },
      (err) => {
        if (err instanceof Error && err.message.includes('permission')) return;
        handleFirestoreError(err, OperationType.LIST, peersPath);
      },
    );

    const unsubSignals = subscribeIncomingCallSignals(
      roomId,
      currentUid,
      (signal) => {
        void session.handleIncomingSignal(signal);
      },
      (err) => {
        if (err instanceof Error && err.message.includes('permission')) return;
        handleFirestoreError(err, OperationType.LIST, signalsPath);
      },
    );

    return () => {
      unsubPeers();
      unsubSignals();
      void session.dispose(false);
      if (meshSessionRef.current === session) {
        meshSessionRef.current = null;
      }
    };
  }, [authReady, activeCallRoom?.id, currentUid]);

  const leaveCall = useCallback(async () => {
    const room = activeCallRoomRef.current;
    const activeInviteId = activeAcceptedInviteIdRef.current;
    activeAcceptedInviteIdRef.current = null;

    if (meshSessionRef.current) {
      const session = meshSessionRef.current;
      meshSessionRef.current = null;
      await session.dispose(true);
    }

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
        await leaveRoomCallPeer(room.id, currentUid);
      } catch {
        // ignore if already deleted
      }
    }
    if (activeInviteId) {
      await transitionCallInviteStatus(activeInviteId, 'ended').catch(() => {});
    }
  }, [currentUid]);

  // Ensure clean hang-up on tab close or component unmount
  useEffect(() => {
    const handleBeforeUnload = () => {
      const room = activeCallRoomRef.current;
      if (room && currentUid) {
        void leaveRoomCallPeer(room.id, currentUid).catch(() => {});
      }
      const activeInviteId = activeAcceptedInviteIdRef.current;
      if (activeInviteId) {
        activeAcceptedInviteIdRef.current = null;
        void transitionCallInviteStatus(activeInviteId, 'ended').catch(() => {});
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
      const hasAudio = stream.getAudioTracks().length > 0;
      setCamEnabled(hasVideo);
      setMicEnabled(hasAudio);
      setScreenSharing(false);

      const audioTrack = stream.getAudioTracks()[0];
      const videoTrack = stream.getVideoTracks()[0];
      if (audioTrack) setSelectedAudioId(audioTrack.getSettings().deviceId || '');
      if (videoTrack) setSelectedVideoId(videoTrack.getSettings().deviceId || '');
      void refreshDevices();

      try {
        await joinRoomCallPeer({
          room,
          currentUid,
          profile: currentUserProfile,
          mode: resolvedMode,
          camEnabled: hasVideo,
          micEnabled: hasAudio,
        });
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
        handleFirestoreError(err, OperationType.WRITE, `${getRoomCallPeersPath(room.id)}/${currentUid}`);
      } finally {
        setJoining(false);
      }
    },
    [currentUid, currentUserProfile, leaveCall, refreshDevices],
  );

  const joinCallRef = useRef(joinCall);
  joinCallRef.current = joinCall;

  const syncPeerFlags = useCallback(
    async (updates: PeerFlagUpdates) => {
      const room = activeCallRoomRef.current;
      if (!room || !currentUid) return;
      try {
        await updateRoomCallPeerFlags(room.id, currentUid, updates);
      } catch {
        // ignore if peer doc already removed
      }
    },
    [currentUid],
  );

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

    // Joined audio-only -> request webcam dynamically and upgrade peers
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

      if (meshSessionRef.current) {
        await meshSessionRef.current.replaceOrAddTrack('video', newVideoTrack, stream);
        await meshSessionRef.current.renegotiateAll();
      }
      await syncPeerFlags({ camEnabled: true, mode: 'video' });
    } catch {
      setCallError('לא ניתן להפעיל מצלמה — בדוק הרשאות מצלמה בדפדפן.');
    }
  }, [camEnabled, refreshDevices, syncPeerFlags]);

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
        if (meshSessionRef.current) {
          await meshSessionRef.current.replaceOrAddTrack('video', backupCam, stream);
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

      if (meshSessionRef.current) {
        const addedNew = await meshSessionRef.current.replaceOrAddTrack('video', screenTrack, stream);
        if (!prevCam || addedNew) {
          await meshSessionRef.current.renegotiateAll();
        }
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
  }, [screenSharing, syncPeerFlags]);

  const switchDevice = useCallback(
    async (kind: 'audioinput' | 'videoinput', deviceId: string) => {
      const stream = localStreamRef.current;
      if (!stream || !deviceId) return;
      try {
        const nextStream = await navigator.mediaDevices.getUserMedia(
          kind === 'audioinput'
            ? { audio: { deviceId: { exact: deviceId } }, video: false }
            : {
                video: { deviceId: { exact: deviceId }, width: { ideal: 640 }, height: { ideal: 360 } },
                audio: false,
              },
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
        if (meshSessionRef.current) {
          await meshSessionRef.current.replaceOrAddTrack(trackKind, newTrack, stream);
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

    return subscribeCallInvites(
      currentUid,
      (all) => {
        const incoming = all.filter(
          (inv) => inv.calleeUid === currentUid && inv.status === 'ringing' && isFreshCallInvite(inv),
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
                activeAcceptedInviteIdRef.current = match.id;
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
        await transitionCallInviteStatus(prevId, 'cancelled').catch(() => {});
      }

      try {
        pendingOutgoingRoomRef.current = room;
        const created = await createCallInvite({
          roomId: room.id,
          callerUid: currentUid,
          callerName: currentUserProfile.displayName,
          callerAvatar: currentUserProfile.avatarUrl,
          calleeUid,
          calleeName,
          mode,
          subsite,
        });
        outgoingInviteIdRef.current = created.id;
        setOutgoingInvite(created);
        onNotifyRef.current?.(
          `נשלחה בקשת שיחת ${mode === 'video' ? 'וידאו P2P' : 'קול P2P'} אל ${calleeName} — ממתין לאישור`,
        );
      } catch (err) {
        outgoingInviteIdRef.current = null;
        pendingOutgoingRoomRef.current = null;
        handleFirestoreError(err, OperationType.CREATE, 'callInvites');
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
        await transitionCallInviteStatus(invite.id, 'accepted');
        activeAcceptedInviteIdRef.current = invite.id;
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
        await transitionCallInviteStatus(invite.id, 'rejected');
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
      await transitionCallInviteStatus(activeId, 'cancelled');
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
