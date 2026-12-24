import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, MessageCircle, UserCheck, UserPlus, Users, X } from 'lucide-react';
import { useChatContext } from '../contexts/ChatContext';
import { useLocationContext } from '../contexts/LocationContext';
import { useSocialContext } from '../contexts/SocialContext';
import { SYSTEM_SIMULATED_PROFILES_50 } from '../data/systemProfiles50';
import type { PublicProfile } from '../types/portal';
import { UserAvatar } from './PortalLogo';
import type { CirclePersonaProfile, PendingCircleInvite } from '../hooks/useMaslowSocialCircle';
import { CirclePendingPopoverCard } from './SocialCircleInviteToast';

interface FriendsRequestsPopoverProps {
  onOpenProfile?: (profile: PublicProfile) => void;
  onOpenInviteModal?: () => void;
  circlePendingInvite?: { invite: PendingCircleInvite; persona: CirclePersonaProfile } | null;
  circleAcceptedFriends?: CirclePersonaProfile[];
  onAcceptCircleInvite?: () => void;
  onDeferCircleInvite?: () => void;
  onOpenCircleChat?: () => void;
}

export function FriendsRequestsPopover({
  onOpenProfile,
  onOpenInviteModal,
  circlePendingInvite = null,
  circleAcceptedFriends = [],
  onAcceptCircleInvite,
  onDeferCircleInvite,
  onOpenCircleChat,
}: FriendsRequestsPopoverProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'requests' | 'online' | 'suggestions'>('requests');
  const rootRef = useRef<HTMLDivElement | null>(null);

  const {
    friendUids,
    incomingRequests,
    getFriendState,
    sendFriendRequest,
    acceptFriendRequest,
    declineFriendRequest,
  } = useSocialContext();
  const { location } = useLocationContext();
  const { openDirectChat } = useChatContext();

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const profileByUid = useMemo(() => {
    const map = new Map<string, PublicProfile>();
    for (const p of SYSTEM_SIMULATED_PROFILES_50) map.set(p.uid, p);
    return map;
  }, []);

  const onlineFriends = useMemo(() => {
    const myFriends = SYSTEM_SIMULATED_PROFILES_50.filter(
      (p) => friendUids.includes(p.uid) && p.isOnline,
    );
    if (myFriends.length > 0) return myFriends;
    return SYSTEM_SIMULATED_PROFILES_50.filter((p) => p.isOnline).slice(0, 6);
  }, [friendUids]);

  const peopleYouMayKnow = useMemo(() => {
    const myCity = location.city;
    return [...SYSTEM_SIMULATED_PROFILES_50]
      .filter((p) => getFriendState(p.uid) === 'not_friends')
      .sort((a, b) => {
        const aNear = a.city === myCity ? 1 : 0;
        const bNear = b.city === myCity ? 1 : 0;
        return bNear - aNear;
      })
      .slice(0, 6);
  }, [location.city, getFriendState]);

  const badgeCount = incomingRequests.length + (circlePendingInvite ? 1 : 0);

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="חברים ובקשות חברות"
        title="חברים ובקשות חברות"
        className={`relative h-8 w-8 rounded-xl flex items-center justify-center transition-colors ${
          open
            ? 'bg-[#0f5e43]/15 text-[#0f5e43] dark:text-emerald-300'
            : 'text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10'
        }`}
      >
        <Users className="w-4 h-4" />
        {badgeCount > 0 && (
          <span className="absolute -top-0.5 -left-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
            {badgeCount}
          </span>
        )}
      </button>

      {open && (
        <div
          dir="rtl"
          className="milk-glass-drawer absolute left-0 top-10 z-50 w-80 sm:w-[340px] rounded-2xl border border-white/60 dark:border-emerald-200/15 shadow-2xl overflow-hidden text-xs"
        >
          <div className="px-3.5 py-2.5 border-b border-emerald-950/10 dark:border-emerald-200/15 flex items-center justify-between gap-2">
            <div className="font-bold text-slate-950 dark:text-white flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300" />
              <span>חברים ובקשות</span>
            </div>
            {onOpenInviteModal && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenInviteModal();
                }}
                className="text-[11px] font-bold text-[#0f5e43] dark:text-emerald-300 hover:underline"
              >
                + הזמן חבר
              </button>
            )}
          </div>

          {/* Sub-tabs */}
          <div className="px-2.5 py-2 flex items-center gap-1 border-b border-emerald-950/10 dark:border-emerald-200/15">
            {(
              [
                { id: 'requests', label: `בקשות${badgeCount ? ` (${badgeCount})` : ''}` },
                { id: 'online', label: `מחוברים (${onlineFriends.length})` },
                { id: 'suggestions', label: 'אולי תכיר' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex-1 h-7 rounded-lg text-[11px] font-bold transition-colors ${
                  tab === t.id
                    ? 'bg-[#0f5e43] text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="max-h-80 overflow-y-auto p-2.5 space-y-2">
            {tab === 'requests' && (
              <>
                {circlePendingInvite && onAcceptCircleInvite && onDeferCircleInvite && (
                  <CirclePendingPopoverCard
                    persona={circlePendingInvite.persona}
                    reasonHe={circlePendingInvite.invite.reasonHe}
                    onAccept={onAcceptCircleInvite}
                    onDefer={onDeferCircleInvite}
                  />
                )}
                {incomingRequests.length === 0 && !circlePendingInvite ? (
                  <div className="py-6 text-center text-slate-600 dark:text-slate-300 space-y-2">
                    <UserCheck className="w-6 h-6 mx-auto opacity-50" />
                    <p>אין בקשות חברות ממתינות כרגע</p>
                    <button
                      type="button"
                      onClick={() => setTab('suggestions')}
                      className="text-[11px] font-bold text-[#0f5e43] dark:text-emerald-300 hover:underline"
                    >
                      ראה אנשים שאולי תכיר ←
                    </button>
                  </div>
                ) : (
                  incomingRequests.map((req) => {
                  const prof = profileByUid.get(req.uid);
                  const displayName = prof?.displayName || 'חבר קהילה';
                  return (
                    <div
                      key={req.uid}
                      className="flex items-center gap-2.5 p-2 rounded-xl bg-white/70 dark:bg-[#0d221c]/80 border border-black/5 dark:border-white/10"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (prof && onOpenProfile) onOpenProfile(prof);
                          setOpen(false);
                        }}
                        className="shrink-0"
                      >
                        <UserAvatar src={prof?.avatarUrl || ''} name={displayName} size="xs" />
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">{displayName}</div>
                        <div className="text-[10px] text-slate-600 dark:text-slate-300 truncate">
                          {prof?.city || 'קהילה'} · {Math.max(1, (req.uid.length % 7) + 1)} חברים משותפים
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => void acceptFriendRequest(req.uid)}
                          className="h-7 px-2 rounded-lg bg-[#0f5e43] text-white font-bold inline-flex items-center gap-0.5"
                        >
                          <Check className="w-3 h-3" />
                          אשר
                        </button>
                        <button
                          type="button"
                          onClick={() => void declineFriendRequest(req.uid)}
                          aria-label="דחה בקשה"
                          className="h-7 w-7 rounded-lg bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
              </>
            )}

            {tab === 'online' && (
              <>
                {circleAcceptedFriends.map((person) => (
                  <div
                    key={person.uid}
                    className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/70 dark:border-emerald-800/50"
                  >
                    <div className="flex items-center gap-2 min-w-0 text-right flex-1">
                      <div className="relative shrink-0">
                        <img src={person.avatarUrl} alt={person.nameHe} className="w-7 h-7 rounded-full" />
                        <span className="absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#0d221c]" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">
                          {person.nameHe} · החבר׳ה
                        </div>
                        <div className="text-[10px] text-slate-600 dark:text-slate-300 truncate">
                          {person.roleHe}
                        </div>
                      </div>
                    </div>
                    {onOpenCircleChat && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          onOpenCircleChat();
                        }}
                        aria-label={`פתח שיחה עם ${person.nameHe}`}
                        className="h-7 px-2 rounded-lg bg-[#0f5e43]/12 text-[#0f5e43] dark:text-emerald-300 text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>צ׳אט</span>
                      </button>
                    )}
                  </div>
                ))}
                {onlineFriends.map((p) => (
                <div
                  key={p.uid}
                  className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-white/70 dark:bg-[#0d221c]/80 border border-black/5 dark:border-white/10"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onOpenProfile?.(p);
                      setOpen(false);
                    }}
                    className="flex items-center gap-2 min-w-0 text-right flex-1"
                  >
                    <div className="relative shrink-0">
                      <UserAvatar src={p.avatarUrl} name={p.displayName} size="xs" />
                      <span className="absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#0d221c]" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white truncate">{p.displayName}</div>
                      <div className="text-[10px] text-slate-600 dark:text-slate-300 truncate">{p.city}</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      openDirectChat({
                        uid: p.uid,
                        name: p.displayName,
                        avatarUrl: p.avatarUrl,
                        city: p.city,
                        isOnline: p.isOnline,
                      });
                      setOpen(false);
                    }}
                    className="h-7 px-2 rounded-lg bg-[#0f5e43]/15 text-[#0f5e43] dark:text-emerald-300 font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <MessageCircle className="w-3 h-3" />
                    הודעה
                  </button>
                </div>
              ))}
              </>
            )}

            {tab === 'suggestions' &&
              peopleYouMayKnow.map((p) => {
                const state = getFriendState(p.uid);
                const mutuals = (p.uid.charCodeAt(p.uid.length - 1) % 9) + 1;
                const sameCity = p.city === location.city;
                return (
                  <div
                    key={p.uid}
                    className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-white/70 dark:bg-[#0d221c]/80 border border-black/5 dark:border-white/10"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onOpenProfile?.(p);
                        setOpen(false);
                      }}
                      className="flex items-center gap-2 min-w-0 text-right flex-1"
                    >
                      <UserAvatar src={p.avatarUrl} name={p.displayName} size="xs" />
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">{p.displayName}</div>
                        <div className="text-[10px] text-slate-600 dark:text-slate-300 truncate">
                          {p.city}
                          {sameCity ? ' · מהאזור שלך' : ''} · {mutuals} משותפים
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      disabled={state === 'request_sent'}
                      onClick={() => void sendFriendRequest(p.uid, p.topics?.[0] || 'forum')}
                      className="h-7 px-2 rounded-lg bg-[#0f5e43] hover:bg-[#0a4632] disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-bold inline-flex items-center gap-1 shrink-0"
                    >
                      <UserPlus className="w-3 h-3" />
                      <span>{state === 'request_sent' ? 'נשלחה' : 'הוסף'}</span>
                    </button>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}
