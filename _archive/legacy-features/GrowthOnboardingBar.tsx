import { useState } from 'react';
import { CheckCircle2, Circle, Gift, MessageCircle, Share2, Sparkles, UserPlus, X } from 'lucide-react';

export interface GrowthChecklistState {
  profileDone: boolean;
  inviteDone: boolean;
  interactDone: boolean;
  connectDone: boolean;
  dismissed: boolean;
}

const STORAGE_KEY = 'chatfxp-growth-checklist-v1';

export function loadGrowthChecklist(): GrowthChecklistState {
  if (typeof window === 'undefined') {
    return { profileDone: false, inviteDone: false, interactDone: false, connectDone: false, dismissed: false };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { profileDone: false, inviteDone: false, interactDone: false, connectDone: false, dismissed: false };
    }
    const parsed = JSON.parse(raw) as Partial<GrowthChecklistState>;
    return {
      profileDone: Boolean(parsed.profileDone),
      inviteDone: Boolean(parsed.inviteDone),
      interactDone: Boolean(parsed.interactDone),
      connectDone: Boolean(parsed.connectDone),
      dismissed: Boolean(parsed.dismissed),
    };
  } catch {
    return { profileDone: false, inviteDone: false, interactDone: false, connectDone: false, dismissed: false };
  }
}

export function saveGrowthChecklist(state: GrowthChecklistState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

interface GrowthOnboardingBarProps {
  isSignedIn: boolean;
  realFriendsCount: number;
  myOwnPostsCount: number;
  onCompleteProfile: () => void;
  onOpenInvite: () => void;
  onOpenComposer: () => void;
  onOpenGroupsOrChat: () => void;
  onAwardXp?: (amount: number, labelHe: string) => void;
}

export function GrowthOnboardingBar({
  isSignedIn,
  realFriendsCount,
  myOwnPostsCount,
  onCompleteProfile,
  onOpenInvite,
  onOpenComposer,
  onOpenGroupsOrChat,
  onAwardXp,
}: GrowthOnboardingBarProps) {
  const [state, setState] = useState<GrowthChecklistState>(loadGrowthChecklist);

  const effectiveProfileDone = state.profileDone;
  const effectiveInviteDone = state.inviteDone || realFriendsCount > 0;
  const effectiveInteractDone = state.interactDone || myOwnPostsCount > 0;
  const effectiveConnectDone = state.connectDone || realFriendsCount > 0;

  const doneCount = [
    effectiveProfileDone,
    effectiveInviteDone,
    effectiveInteractDone,
    effectiveConnectDone,
  ].filter(Boolean).length;

  // Show Invite Friends / quick-start banner only when friends count === 0 (and not dismissed in localStorage)
  if (!isSignedIn || state.dismissed || realFriendsCount > 0) return null;

  const markStep = (key: keyof Omit<GrowthChecklistState, 'dismissed'>, xpLabel: string, callback: () => void) => {
    setState((prev) => {
      if (!prev[key]) {
        onAwardXp?.(15, xpLabel);
      }
      const next = { ...prev, [key]: true };
      saveGrowthChecklist(next);
      return next;
    });
    callback();
  };

  const handleDismiss = () => {
    setState((prev) => {
      const next = { ...prev, dismissed: true };
      saveGrowthChecklist(next);
      return next;
    });
  };

  const pct = Math.round((doneCount / 4) * 100);

  return (
    <div
      dir="rtl"
      className="rounded-xl milk-glass-surface border border-[#0f5e43]/22 dark:border-emerald-300/20 px-3 py-2 flex flex-wrap items-center justify-between gap-2"
    >
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#0f5e43] to-[#c79236] text-white flex items-center justify-center shrink-0">
          {doneCount === 4 ? <Gift className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-slate-950 dark:text-white whitespace-nowrap">
            <span>{doneCount === 4 ? 'הושלמו כל השלבים! 🎉' : 'התחלה מהירה'}</span>
            <span className="font-mono tabular-nums text-[#0f5e43] dark:text-emerald-300">
              {doneCount}/4
            </span>
          </div>
          <div className="w-24 h-1 rounded-full bg-black/10 dark:bg-white/15 overflow-hidden mt-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-l from-[#0f5e43] to-[#c79236] transition-[width] duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 flex-wrap flex-1 min-w-0 justify-start sm:justify-center">
        <button
          type="button"
          onClick={() => markStep('profileDone', 'השלמת פרופיל ראשוני', onCompleteProfile)}
          className={`h-6.5 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors whitespace-nowrap ${
            effectiveProfileDone
              ? 'bg-emerald-500/12 border-emerald-600/25 text-[#0f5e43] dark:text-emerald-300'
              : 'bg-white/80 dark:bg-[#0d221c]/80 border-black/10 dark:border-white/12 text-slate-800 dark:text-slate-100 hover:border-[#0f5e43]'
          }`}
        >
          {effectiveProfileDone ? <CheckCircle2 className="w-3 h-3 shrink-0" /> : <Circle className="w-3 h-3 shrink-0 opacity-60" />}
          <span>פרופיל</span>
        </button>

        <button
          type="button"
          onClick={() => markStep('inviteDone', 'שיתוף קישור הזמנה', onOpenInvite)}
          className={`h-6.5 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors whitespace-nowrap ${
            effectiveInviteDone
              ? 'bg-emerald-500/12 border-emerald-600/25 text-[#0f5e43] dark:text-emerald-300'
              : 'bg-amber-500/12 border-amber-500/35 text-amber-900 dark:text-amber-200 hover:border-amber-500 font-bold'
          }`}
        >
          {effectiveInviteDone ? <CheckCircle2 className="w-3 h-3 shrink-0" /> : <Share2 className="w-3 h-3 shrink-0" />}
          <span>הזמן חברים</span>
        </button>

        <button
          type="button"
          onClick={() => markStep('interactDone', 'פוסט או תגובה ראשונה', onOpenComposer)}
          className={`h-6.5 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors whitespace-nowrap ${
            effectiveInteractDone
              ? 'bg-emerald-500/12 border-emerald-600/25 text-[#0f5e43] dark:text-emerald-300'
              : 'bg-white/80 dark:bg-[#0d221c]/80 border-black/10 dark:border-white/12 text-slate-800 dark:text-slate-100 hover:border-[#0f5e43]'
          }`}
        >
          {effectiveInteractDone ? <CheckCircle2 className="w-3 h-3 shrink-0" /> : <UserPlus className="w-3 h-3 shrink-0 opacity-70" />}
          <span>פוסט ראשון</span>
        </button>

        <button
          type="button"
          onClick={() => markStep('connectDone', 'חיבור לקבוצה או צ׳אט', onOpenGroupsOrChat)}
          className={`h-6.5 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors whitespace-nowrap ${
            effectiveConnectDone
              ? 'bg-emerald-500/12 border-emerald-600/25 text-[#0f5e43] dark:text-emerald-300'
              : 'bg-white/80 dark:bg-[#0d221c]/80 border-black/10 dark:border-white/12 text-slate-800 dark:text-slate-100 hover:border-[#0f5e43]'
          }`}
        >
          {effectiveConnectDone ? <CheckCircle2 className="w-3 h-3 shrink-0" /> : <MessageCircle className="w-3 h-3 shrink-0 opacity-70" />}
          <span>קבוצה / צ׳אט</span>
        </button>
      </div>

      <button
        type="button"
        onClick={handleDismiss}
        title="הסתר צ׳קליסט התחלה מהירה"
        aria-label="הסתר צ׳קליסט התחלה מהירה"
        className="w-6 h-6 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 inline-flex items-center justify-center shrink-0 transition-colors"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
