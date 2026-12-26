import { Check, Clock, MessageCircle, Pause, Play, UserPlus, X } from 'lucide-react';
import { speakText, useTtsPlayer } from '../utils/webSpeech';
import {
  CIRCLE_STAGE_LABELS_HE,
  type CircleChatMessage,
  type CirclePersonaProfile,
  type CircleVoiceNote,
  type MaslowStage,
  type PendingCircleInvite,
} from '../hooks/useMaslowSocialCircle';

/**
 * Clickable Hebrew voice-note bubble (e.g. `0:04 ▶`) powered by native Web Speech TTS.
 */
export function CircleVoiceNoteBubble({
  messageId,
  senderName,
  voiceNote,
}: {
  messageId: string;
  senderName: string;
  voiceNote: CircleVoiceNote;
}) {
  const tts = useTtsPlayer();
  const ttsId = `circle-vn-${messageId}`;
  const isPlaying = tts.activeId === ttsId && tts.status === 'speaking';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speakText({
          id: ttsId,
          title: `הודעה קולית מ${senderName}`,
          text: voiceNote.spokenText,
          lang: 'he-IL',
        });
      }}
      aria-label={isPlaying ? `השהה הודעה קולית מ${senderName}` : `הפעל הודעה קולית מ${senderName}`}
      className={`mt-1.5 inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
        isPlaying
          ? 'theme-accent-btn border-transparent'
          : 'bg-white/95 dark:bg-[var(--portal-surface)] text-slate-800 dark:text-slate-100 border-[var(--portal-border)] hover:border-[var(--theme-accent)]'
      }`}
    >
      <span
        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
          isPlaying
            ? 'bg-white/20 text-current'
            : 'theme-accent-btn'
        }`}
      >
        {isPlaying ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5 fill-current" />}
      </span>
      <span className="flex items-center gap-0.5" aria-hidden="true">
        <span className="w-0.5 h-2 rounded-full bg-current opacity-60" />
        <span className="w-0.5 h-3.5 rounded-full bg-current opacity-85" />
        <span className="w-0.5 h-2.5 rounded-full bg-current opacity-70" />
        <span className="w-0.5 h-4 rounded-full bg-current" />
        <span className="w-0.5 h-2 rounded-full bg-current opacity-65" />
        <span className="w-0.5 h-3 rounded-full bg-current opacity-80" />
      </span>
      <span className="font-mono tabular-nums text-[10.5px]">
        {voiceNote.durationLabel} {isPlaying ? '⏸' : '▶'}
      </span>
    </button>
  );
}

interface SocialCircleInviteToastProps {
  pendingInvite: {
    invite: PendingCircleInvite;
    persona: CirclePersonaProfile;
  } | null;
  latestMessage: CircleChatMessage | null;
  stage: MaslowStage;
  onAccept: () => void;
  onDefer: () => void;
  onDismissMessage: () => void;
  onOpenChat: () => void;
}

/**
 * Subtle, non-blocking Hebrew friend-request card & warm circle message bubble.
 * Anchored on the right side (RTL start) above the bottom dock so it never overlaps the left-side music dock.
 */
export function SocialCircleInviteToast({
  pendingInvite,
  latestMessage,
  stage,
  onAccept,
  onDefer,
  onDismissMessage,
  onOpenChat,
}: SocialCircleInviteToastProps) {
  if (!pendingInvite && !latestMessage) return null;

  return (
    <div
      dir="rtl"
      className="fixed bottom-[82px] md:bottom-[48px] right-3 sm:right-4 z-40 w-[calc(100vw-24px)] max-w-[330px] space-y-2 pointer-events-none"
    >
      {pendingInvite && (
        <div
          role="dialog"
          aria-label={`הזמנת חברות מ${pendingInvite.persona.nameHe}`}
          className="pointer-events-auto rounded-2xl bg-white/98 dark:bg-[var(--portal-surface)]/98 backdrop-blur-xl border border-[var(--portal-border)] shadow-2xl p-3 space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={pendingInvite.persona.avatarUrl}
                alt={pendingInvite.persona.nameHe}
                className="w-10 h-10 rounded-full shrink-0 border border-white/60 shadow-xs"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    {pendingInvite.persona.nameHe} · החבר׳ה
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[var(--theme-accent-soft)] text-[var(--theme-accent-text)] text-[9.5px] font-bold shrink-0">
                    {CIRCLE_STAGE_LABELS_HE[stage]}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug mt-0.5">
                  {pendingInvite.invite.reasonHe}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onDefer}
              aria-label="סגור הזמנת חברות"
              className="w-6 h-6 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onAccept}
              className="flex-1 h-8 px-3 rounded-xl theme-accent-btn text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 transition-opacity hover:opacity-90 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>אשר חברות</span>
            </button>
            <button
              type="button"
              onClick={onDefer}
              className="h-8 px-3 rounded-xl bg-slate-100 dark:bg-white/[0.08] hover:bg-slate-200/80 dark:hover:bg-white/[0.14] text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <Clock className="w-3 h-3" />
              <span>אולי אחר כך</span>
            </button>
          </div>
        </div>
      )}

      {!pendingInvite && latestMessage && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto rounded-2xl bg-white/98 dark:bg-[var(--portal-surface)]/98 backdrop-blur-xl border border-[var(--portal-border)] shadow-xl p-3 space-y-2"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <img
                src={latestMessage.senderAvatar}
                alt={latestMessage.senderName}
                className="w-8 h-8 rounded-full shrink-0 mt-0.5"
              />
              <div className="min-w-0">
                <div className="text-[11px] font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span>{latestMessage.senderName}</span>
                  <span className="text-[10px] font-semibold text-[var(--theme-accent-text)]">
                    · החבר׳ה
                  </span>
                </div>
                <p className="text-[11.5px] text-slate-700 dark:text-slate-200 leading-relaxed mt-0.5">
                  {latestMessage.text}
                </p>
                {latestMessage.voiceNote && (
                  <CircleVoiceNoteBubble
                    messageId={latestMessage.id}
                    senderName={latestMessage.senderName}
                    voiceNote={latestMessage.voiceNote}
                  />
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissMessage}
              aria-label="סגור הודעה"
              className="w-6 h-6 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => {
                onDismissMessage();
                onOpenChat();
              }}
              className="text-[11px] font-bold text-[var(--theme-accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <MessageCircle className="w-3 h-3" />
              <span>המשך שיחה בצ׳אט</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Compact inline friend-request / circle entry card for the existing FriendsRequestsPopover.
 */
export function CirclePendingPopoverCard({
  persona,
  reasonHe,
  onAccept,
  onDefer,
}: {
  persona: CirclePersonaProfile;
  reasonHe: string;
  onAccept: () => void;
  onDefer: () => void;
}) {
  return (
    <div className="p-2.5 rounded-xl bg-[var(--theme-accent-soft)] border border-[var(--theme-accent)]/25 space-y-2">
      <div className="flex items-center gap-2">
        <img src={persona.avatarUrl} alt={persona.nameHe} className="w-8 h-8 rounded-full shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1">
            <span>{persona.nameHe}</span>
            <span className="text-[10px] font-semibold text-[var(--theme-accent-text)] inline-flex items-center gap-0.5">
              <UserPlus className="w-2.5 h-2.5" />
              החבר׳ה
            </span>
          </div>
          <div className="text-[10.5px] text-slate-600 dark:text-slate-300 leading-snug">
            {reasonHe}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onAccept}
          className="flex-1 h-7 rounded-lg theme-accent-btn text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <Check className="w-3 h-3" />
          <span>אשר חברות</span>
        </button>
        <button
          type="button"
          onClick={onDefer}
          className="h-7 px-2.5 rounded-lg bg-white/90 dark:bg-white/[0.08] border border-[var(--portal-border)] text-slate-700 dark:text-slate-200 text-[10.5px] font-semibold cursor-pointer"
        >
          אולי אחר כך
        </button>
      </div>
    </div>
  );
}
