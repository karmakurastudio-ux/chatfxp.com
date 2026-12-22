import { useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Monitor,
  MonitorOff,
  PhoneOff,
  Settings,
  Users,
  Video,
  VideoOff,
  Volume2,
  X,
} from 'lucide-react';
import type { CallPeer, ChatRoom } from '../types/portal';
import type { MediaDeviceOption, RemotePeerMedia } from '../hooks/useRoomCall';
import { UserAvatar } from './PortalLogo';

function formatCallDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function HiddenAudioStream({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return <audio ref={ref} autoPlay playsInline />;
}

export function RemoteAudioBridge({
  remoteMediaMap,
}: {
  remoteMediaMap: Record<string, RemotePeerMedia>;
}) {
  return (
    <div className="sr-only" aria-hidden="true">
      {Object.values(remoteMediaMap).map((remote) => (
        <HiddenAudioStream key={remote.uid} stream={remote.stream} />
      ))}
    </div>
  );
}

interface MediaTileProps {
  stream: MediaStream | null;
  displayName: string;
  avatarUrl: string;
  isLocal?: boolean;
  camEnabled: boolean;
  micEnabled: boolean;
  screenSharing?: boolean;
  micLevel?: number;
  connectionState?: RTCPeerConnectionState;
  compact?: boolean;
}

function MediaTile({
  stream,
  displayName,
  avatarUrl,
  isLocal = false,
  camEnabled,
  micEnabled,
  screenSharing = false,
  micLevel = 0,
  connectionState,
  compact = false,
}: MediaTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const hasLiveVideo =
    camEnabled &&
    Boolean(stream) &&
    (stream?.getVideoTracks().some((t) => t.readyState === 'live') ?? false);

  useEffect(() => {
    if (videoRef.current && stream && hasLiveVideo) {
      videoRef.current.srcObject = stream;
    }
  }, [stream, hasLiveVideo]);

  useEffect(() => {
    if (!isLocal && audioRef.current && stream) {
      audioRef.current.srcObject = stream;
    }
  }, [isLocal, stream]);

  const speaking = micEnabled && micLevel > 14;

  return (
    <div
      className={`relative rounded-xl overflow-hidden bg-slate-900 border transition-colors flex items-center justify-center ${
        speaking
          ? 'border-emerald-400 ring-2 ring-emerald-400/40'
          : 'border-slate-700/80'
      } ${compact ? 'aspect-video min-h-[108px]' : 'aspect-video min-h-[180px]'}`}
    >
      {/* Hidden audio element ensures remote voice always plays even when camera is off */}
      {!isLocal && stream && <audio ref={audioRef} autoPlay playsInline />}

      {hasLiveVideo && stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className={`w-full h-full object-cover ${isLocal && !screenSharing ? 'scale-x-[-1]' : ''}`}
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 p-3 text-center">
          <div className="relative">
            <UserAvatar
              src={avatarUrl}
              name={displayName}
              size={compact ? 'md' : 'lg'}
            />
            {speaking && (
              <span className="absolute -inset-1 rounded-full border-2 border-emerald-400 animate-ping opacity-60 pointer-events-none" />
            )}
          </div>
          {!compact && (
            <span className="text-xs text-slate-300 font-medium">
              {micEnabled ? 'מיקרופון פעיל' : 'מושתק'}
            </span>
          )}
        </div>
      )}

      {/* Bottom overlay: name + mic/cam status */}
      <div className="absolute inset-x-0 bottom-0 px-2.5 py-1.5 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent flex items-center justify-between gap-2 text-[11px] text-white">
        <span className="truncate font-medium">
          {displayName} {isLocal ? '(את/ה)' : ''}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {screenSharing && (
            <Monitor className="w-3 h-3 text-sky-400" />
          )}
          {!isLocal && connectionState && connectionState !== 'connected' && (
            <span className="text-[10px] text-amber-300">מתחבר...</span>
          )}
          {micEnabled ? (
            isLocal ? (
              <div className="flex items-end gap-[2px] h-3" aria-label="עוצמת מיקרופון">
                {[22, 48, 76].map((threshold, idx) => (
                  <span
                    key={idx}
                    className={`w-[2.5px] rounded-full transition-all ${
                      micLevel >= threshold ? 'bg-emerald-400' : 'bg-white/30'
                    }`}
                    style={{ height: `${(idx + 1) * 33}%` }}
                  />
                ))}
              </div>
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            )
          ) : (
            <MicOff className="w-3.5 h-3.5 text-rose-400" />
          )}
        </div>
      </div>
    </div>
  );
}

export interface LiveCallStageProps {
  activeCallRoom: ChatRoom;
  currentUid: string;
  currentUserName: string;
  currentUserAvatar: string;
  localStream: MediaStream | null;
  callPeers: CallPeer[];
  remoteMediaMap: Record<string, RemotePeerMedia>;
  micEnabled: boolean;
  camEnabled: boolean;
  screenSharing: boolean;
  micLevel: number;
  callDurationSec: number;
  audioDevices: MediaDeviceOption[];
  videoDevices: MediaDeviceOption[];
  selectedAudioId: string;
  selectedVideoId: string;
  expanded: boolean;
  onToggleExpanded: () => void;
  onToggleMic: () => void;
  onToggleCamera: () => void;
  onToggleScreenShare: () => void;
  onSwitchDevice: (kind: 'audioinput' | 'videoinput', deviceId: string) => void;
  onLeaveCall: () => void;
  variant: 'inline' | 'modal';
}

export function LiveCallStage({
  activeCallRoom,
  currentUid,
  currentUserName,
  currentUserAvatar,
  localStream,
  callPeers,
  remoteMediaMap,
  micEnabled,
  camEnabled,
  screenSharing,
  micLevel,
  callDurationSec,
  audioDevices,
  videoDevices,
  selectedAudioId,
  selectedVideoId,
  expanded,
  onToggleExpanded,
  onToggleMic,
  onToggleCamera,
  onToggleScreenShare,
  onSwitchDevice,
  onLeaveCall,
  variant,
}: LiveCallStageProps) {
  const [showSettings, setShowSettings] = useState(false);

  const remotePeers = callPeers.filter((p) => p.uid !== currentUid);
  const totalCount = 1 + remotePeers.length;
  const isOneOnOne = activeCallRoom.type === 'direct';

  const gridColsClass =
    variant === 'inline'
      ? totalCount === 1
        ? 'grid-cols-1'
        : 'grid-cols-2'
      : totalCount === 1
        ? 'grid-cols-1 max-w-2xl mx-auto'
        : totalCount === 2
          ? 'grid-cols-1 md:grid-cols-2'
          : totalCount <= 4
            ? 'grid-cols-2'
            : 'grid-cols-2 lg:grid-cols-3';

  const controlsBar = (
    <div className="flex items-center justify-between gap-2 pt-2">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleMic}
          title={micEnabled ? 'השתק מיקרופון' : 'הפעל מיקרופון'}
          className={`h-9 px-2.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            micEnabled
              ? 'bg-slate-800 hover:bg-slate-700 text-white'
              : 'bg-rose-600 hover:bg-rose-700 text-white'
          }`}
        >
          {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          {variant === 'modal' && <span>{micEnabled ? 'מיקרופון' : 'מושתק'}</span>}
        </button>

        <button
          type="button"
          onClick={onToggleCamera}
          title={camEnabled ? 'כבה מצלמה' : 'הפעל מצלמה'}
          className={`h-9 px-2.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            camEnabled
              ? 'bg-slate-800 hover:bg-slate-700 text-white'
              : 'bg-slate-700/80 hover:bg-slate-600 text-slate-200'
          }`}
        >
          {camEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
          {variant === 'modal' && <span>{camEnabled ? 'מצלמה' : 'מצלמה כבויה'}</span>}
        </button>

        <button
          type="button"
          onClick={onToggleScreenShare}
          title={screenSharing ? 'הפסק שיתוף מסך' : 'שתף מסך'}
          className={`h-9 px-2.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            screenSharing
              ? 'bg-sky-600 hover:bg-sky-700 text-white'
              : 'bg-slate-800 hover:bg-slate-700 text-white'
          }`}
        >
          {screenSharing ? <MonitorOff className="w-4 h-4" /> : <Monitor className="w-4 h-4" />}
          {variant === 'modal' && <span>{screenSharing ? 'עצור שיתוף' : 'שתף מסך'}</span>}
        </button>

        {(audioDevices.length > 1 || videoDevices.length > 1) && (
          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            title="הגדרות מצלמה ומיקרופון"
            className={`h-9 w-9 rounded-xl flex items-center justify-center transition-colors ${
              showSettings
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleExpanded}
          title={expanded ? 'מזער לצ׳אט' : 'הגדל לבמת וידאו'}
          className="h-9 w-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors"
        >
          {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onLeaveCall}
          title="נתק שיחה"
          className="h-9 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <PhoneOff className="w-4 h-4" />
          <span>נתק</span>
        </button>
      </div>
    </div>
  );

  const deviceSettingsPanel = showSettings && (
    <div className="mt-2 p-2.5 rounded-xl bg-slate-900 border border-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
      {audioDevices.length > 0 && (
        <label className="space-y-1">
          <span className="text-[11px] text-slate-400 block">מיקרופון</span>
          <select
            value={selectedAudioId}
            onChange={(e) => onSwitchDevice('audioinput', e.target.value)}
            className="w-full h-8 px-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-100 text-xs"
          >
            {audioDevices.map((d) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
      )}
      {videoDevices.length > 0 && (
        <label className="space-y-1">
          <span className="text-[11px] text-slate-400 block">מצלמה</span>
          <select
            value={selectedVideoId}
            onChange={(e) => onSwitchDevice('videoinput', e.target.value)}
            className="w-full h-8 px-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-100 text-xs"
          >
            {videoDevices.map((d) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );

  const mediaTiles = (
    <div className={`grid gap-2 ${gridColsClass}`}>
      <MediaTile
        stream={localStream}
        displayName={currentUserName}
        avatarUrl={currentUserAvatar}
        isLocal
        camEnabled={camEnabled}
        micEnabled={micEnabled}
        screenSharing={screenSharing}
        micLevel={micLevel}
        compact={variant === 'inline'}
      />

      {remotePeers.map((peer) => {
        const remote = remoteMediaMap[peer.uid];
        return (
          <MediaTile
            key={peer.uid}
            stream={remote?.stream || null}
            displayName={peer.displayName}
            avatarUrl={peer.avatarUrl}
            camEnabled={peer.camEnabled}
            micEnabled={peer.micEnabled}
            screenSharing={peer.screenSharing}
            connectionState={remote?.connectionState}
            compact={variant === 'inline'}
          />
        );
      })}
    </div>
  );

  if (variant === 'modal') {
    return (
      <div
        className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label={`שיחת וידאו וקול — ${activeCallRoom.name}`}
      >
        <div className="w-full max-w-5xl max-h-[92dvh] bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
          {/* Modal Top Header */}
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-white truncate">
                  {activeCallRoom.name}
                </h3>
                <div className="text-[11px] text-slate-400 flex items-center gap-2">
                  <span>{isOneOnOne ? 'שיחה אישית 1-על-1' : 'חדר פתוח לכולם (מצלמה + מיקרופון)'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Users className="w-3 h-3" />
                    {totalCount}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatCallDuration(callDurationSec)}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleExpanded}
              aria-label="מזער לצ'אט"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Stage Grid */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {mediaTiles}
            {remotePeers.length === 0 && (
              <div className="text-center py-4 text-xs text-slate-400">
                {isOneOnOne
                  ? 'ממתין שהחבר/ה ילחץ "הצטרף לשיחה" בחדר הצ׳אט שלכם...'
                  : 'המצלמה והמיקרופון שלך בשידור חי בחדר — כל חבר שילחץ "הצטרף" יופיע כאן מיד.'}
              </div>
            )}
          </div>

          {/* Bottom Controls */}
          <div className="px-4 pb-4 pt-2 border-t border-slate-800 bg-slate-950/90">
            {controlsBar}
            {deviceSettingsPanel}
          </div>
        </div>
      </div>
    );
  }

  // Inline compact stage inside RealTimeChatPanel
  return (
    <div className="p-2.5 bg-slate-950 border-b border-slate-800 space-y-2">
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="font-semibold text-white truncate">
            {isOneOnOne ? 'שיחה אישית 1-על-1' : `שידור לכולם · ${activeCallRoom.name}`}
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400 tabular-nums shrink-0">
          <span>{totalCount} בשיחה</span>
          <span>{formatCallDuration(callDurationSec)}</span>
        </div>
      </div>

      {mediaTiles}
      {controlsBar}
      {deviceSettingsPanel}
    </div>
  );
}
