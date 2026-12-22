import { Phone, PhoneCall, PhoneOff, Video, X } from 'lucide-react';
import { SUBSITES, type CallInvite } from '../types/portal';
import { UserAvatar } from './PortalLogo';

interface P2PCallInviteOverlayProps {
  incomingInvites: CallInvite[];
  outgoingInvite: CallInvite | null;
  joining: boolean;
  onApprove: (invite: CallInvite) => void;
  onReject: (invite: CallInvite) => void;
  onCancelOutgoing: () => void;
}

export function P2PCallInviteOverlay({
  incomingInvites,
  outgoingInvite,
  joining,
  onApprove,
  onReject,
  onCancelOutgoing,
}: P2PCallInviteOverlayProps) {
  const activeIncoming = incomingInvites[0] || null;
  if (!activeIncoming && !outgoingInvite) return null;

  const getSubsiteLabel = (subsiteId: string) =>
    SUBSITES.find((s) => s.id === subsiteId)?.shortLabelHe || subsiteId;

  return (
    <div className="fixed bottom-16 lg:bottom-20 left-4 z-50 w-[min(350px,calc(100vw-2rem))] space-y-2.5">
      {activeIncoming && (
        <div
          role="dialog"
          aria-live="assertive"
          aria-label={`בקשת שיחת ${activeIncoming.mode === 'video' ? 'וידאו' : 'קול'} מ-${activeIncoming.callerName}`}
          className="rounded-2xl bg-slate-950/95 text-white border border-blue-500/50 shadow-2xl p-4 space-y-3 backdrop-blur-md"
        >
          <div className="flex items-center gap-3">
            <div className="relative shrink-0">
              <UserAvatar
                src={activeIncoming.callerAvatar}
                name={activeIncoming.callerName}
                size="md"
              />
              <span className="absolute -bottom-0.5 -left-0.5 w-5 h-5 rounded-full bg-blue-600 border-2 border-slate-950 flex items-center justify-center">
                {activeIncoming.mode === 'video' ? (
                  <Video className="w-2.5 h-2.5 text-white" />
                ) : (
                  <PhoneCall className="w-2.5 h-2.5 text-white" />
                )}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-medium text-blue-300">
                בקשת שיחת {activeIncoming.mode === 'video' ? 'וידאו P2P' : 'קול P2P'} נכנסת
              </div>
              <div className="text-sm font-bold text-white truncate">
                {activeIncoming.callerName}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                מתוך {getSubsiteLabel(activeIncoming.subsite)} · לחץ לאישור או דחייה
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={joining}
              onClick={() => onApprove(activeIncoming)}
              className="h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {activeIncoming.mode === 'video' ? (
                <Video className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Phone className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>אשר שיחה</span>
            </button>
            <button
              type="button"
              onClick={() => onReject(activeIncoming)}
              className="h-9 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <PhoneOff className="w-3.5 h-3.5 shrink-0" />
              <span>דחה</span>
            </button>
          </div>

          {incomingInvites.length > 1 && (
            <div className="text-[11px] text-slate-400 text-center">
              +{incomingInvites.length - 1} בקשות שיחה נוספות ממתינות
            </div>
          )}
        </div>
      )}

      {outgoingInvite && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl bg-slate-900/95 text-white border border-slate-700 shadow-2xl px-4 py-3 flex items-center justify-between gap-3 backdrop-blur-md"
        >
          <div className="min-w-0 flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-blue-600/20 border border-blue-500/40 text-blue-300 flex items-center justify-center shrink-0">
              {outgoingInvite.mode === 'video' ? (
                <Video className="w-4 h-4" />
              ) : (
                <PhoneCall className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                ממתין לאישור מ-{outgoingInvite.calleeName}...
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                שיחת {outgoingInvite.mode === 'video' ? 'וידאו P2P' : 'קול P2P'} · תתחבר מיד לאחר אישור
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancelOutgoing}
            className="h-8 px-2.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-medium inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            <span>בטל</span>
          </button>
        </div>
      )}
    </div>
  );
}
