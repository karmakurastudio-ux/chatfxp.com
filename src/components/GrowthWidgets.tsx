import React, { useState } from 'react';
import {
  PUBLIC_INTEREST_TOPICS,
  buildWeeklyDigestItems,
  type PublicInterestId,
} from '../data/publicGrowthCatalog.ts';
import {
  buildWhatsAppShareUrl,
  createFriendInviteLink,
  loadReturningPreferences,
  saveReturningPreferences,
} from '../utils/growthClient.ts';

function copyTextSafe(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => false);
  }
  return Promise.resolve(false);
}

export interface InterestPickerBannerProps {
  selectedInterests: PublicInterestId[];
  onApplyInterests: (next: PublicInterestId[]) => void;
}

/**
 * Compact first-visit 3-interest selector.
 * Visitors pick up to 3 safe public interests and see relevant threads immediately.
 */
export const InterestPickerBanner: React.FC<InterestPickerBannerProps> = ({
  selectedInterests,
  onApplyInterests,
}) => {
  const [draft, setDraft] = useState<PublicInterestId[]>(selectedInterests);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const toggle = (id: PublicInterestId) => {
    setDraft((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  return (
    <section
      aria-label="בחירת 3 תחומי עניין"
      className="rounded-2xl bg-white border border-[#cfe0d5] p-4 sm:p-5 shadow-xs space-y-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-950">
            ביקור ראשון? בחרו 3 תחומי עניין ונציג מיד תוכן שמתאים לכם
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            נבחרו {draft.length}/3 נושאים — בלי הרשמה ובלי פרטי קשר.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="text-[11px] font-bold text-slate-500 hover:text-slate-800"
        >
          סגירה
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {PUBLIC_INTEREST_TOPICS.map((topic) => {
          const isActive = draft.includes(topic.id);
          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => toggle(topic.id)}
              aria-pressed={isActive}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                isActive
                  ? 'bg-[#0f5e43] text-white border-[#0f5e43]'
                  : 'bg-[#f4f8f5] text-slate-800 border-[#d5e3da] hover:border-[#0f5e43]/60'
              }`}
            >
              {topic.labelHe}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          disabled={draft.length === 0}
          onClick={() => onApplyInterests(draft)}
          className="h-9 px-4 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] disabled:opacity-45 text-white text-xs font-bold transition-colors"
        >
          הצג תוכן מותאם עכשיו
        </button>
        {selectedInterests.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setDraft([]);
              onApplyInterests([]);
            }}
            className="h-9 px-3 rounded-full border border-[#d5e3da] text-slate-700 hover:bg-[#f4f8f5] text-xs font-bold"
          >
            איפוס סינון
          </button>
        )}
      </div>
    </section>
  );
};

export interface ShareAndInviteBarProps {
  titleHe: string;
  targetPath: string;
  inviteLabelHe?: string;
  compact?: boolean;
  onStatus?: (msgHe: string) => void;
}

/**
 * WhatsApp share, copy-link, and deep-link "invite a friend to this exact page" controls.
 */
export const ShareAndInviteBar: React.FC<ShareAndInviteBarProps> = ({
  titleHe,
  targetPath,
  inviteLabelHe = 'הזמן חבר/ה לדיון הזה',
  compact = false,
  onStatus,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://chatfxp.com';
  const shareUrl = `${origin}${targetPath}`;
  const waHref = buildWhatsAppShareUrl(titleHe, shareUrl);

  const notify = (msg: string) => {
    setFeedback(msg);
    onStatus?.(msg);
    window.setTimeout(() => setFeedback(null), 2600);
  };

  const handleCopy = async () => {
    const ok = await copyTextSafe(shareUrl);
    notify(ok ? 'הקישור הועתק!' : shareUrl);
  };

  const handleInvite = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const invite = await createFriendInviteLink(targetPath);
      const ok = await copyTextSafe(invite.url);
      notify(ok ? 'קישור ההזמנה האישי הועתק — שלחו לחבר/ה!' : invite.url);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-2 ${compact ? 'text-[11px]' : 'text-xs'}`}>
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        className={`${compact ? 'h-8 px-2.5' : 'h-9 px-3.5'} rounded-full bg-[#15803d] hover:bg-[#166534] text-white font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap`}
      >
        שיתוף ב-WhatsApp
      </a>
      <button
        type="button"
        onClick={handleCopy}
        className={`${compact ? 'h-8 px-2.5' : 'h-9 px-3.5'} rounded-full border border-[#cddad2] bg-white hover:bg-[#f2f7f4] text-slate-800 font-bold inline-flex items-center transition-colors whitespace-nowrap`}
      >
        העתק קישור
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={handleInvite}
        className={`${compact ? 'h-8 px-2.5' : 'h-9 px-3.5'} rounded-full border border-[#c79236]/55 bg-[#fffaf0] hover:bg-[#fef3d6] text-[#8a6116] font-bold inline-flex items-center transition-colors whitespace-nowrap`}
      >
        {busy ? 'יוצר קישור...' : inviteLabelHe}
      </button>
      {feedback && (
        <span role="status" className="text-[11px] font-bold text-[#0f5e43]">
          {feedback}
        </span>
      )}
    </div>
  );
};

export interface ReturningLoopsBarProps {
  selectedInterests: PublicInterestId[];
  isSignedIn: boolean;
  onRequireSignIn: () => void;
}

/**
 * Opt-in Reply Alerts & ONE Weekly Digest controls with live preview of the safe public digest.
 */
export const ReturningLoopsBar: React.FC<ReturningLoopsBarProps> = ({
  selectedInterests,
  isSignedIn,
  onRequireSignIn,
}) => {
  const initial = loadReturningPreferences();
  const [replyAlerts, setReplyAlerts] = useState(initial.replyAlerts);
  const [weeklyDigest, setWeeklyDigest] = useState(initial.weeklyDigest);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [pushStatus, setPushStatus] = useState<'idle' | 'granted' | 'denied' | 'unsupported'>('idle');

  const requestOptInPush = async () => {
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPushStatus('unsupported');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setPushStatus(result === 'granted' ? 'granted' : 'denied');
    } catch {
      setPushStatus('denied');
    }
  };

  const toggleAlerts = () => {
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    const next = !replyAlerts;
    setReplyAlerts(next);
    saveReturningPreferences({ replyAlerts: next });
  };

  const toggleDigest = () => {
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    const next = !weeklyDigest;
    setWeeklyDigest(next);
    saveReturningPreferences({ weeklyDigest: next });
  };

  const digestPreview = buildWeeklyDigestItems(selectedInterests);

  return (
    <section
      aria-label="התראות תגובה וסיכום שבועי"
      className="rounded-2xl bg-white border border-[#dce6df] p-5 shadow-xs space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-extrabold text-slate-950">
            אל תפספסו תגובות ודיונים שמעניינים אתכם
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            אופציונלי בלבד: התראה כשמגיבים לכם, התראת דפדפן וסיכום שבועי אחד לפי תחומי העניין שבחרתם.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPreviewOpen((v) => !v)}
          className="text-xs font-bold text-[#0f5e43] hover:underline"
        >
          {previewOpen ? 'הסתר דוגמה לסיכום' : 'תצוגה מקדימה לסיכום השבועי'}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          aria-pressed={replyAlerts}
          onClick={toggleAlerts}
          className={`h-9 px-4 rounded-full text-xs font-bold border transition-colors ${
            replyAlerts
              ? 'bg-[#0f5e43] text-white border-[#0f5e43]'
              : 'bg-white text-slate-800 border-[#cddad2] hover:bg-[#f2f7f4]'
          }`}
        >
          {replyAlerts ? 'התראות על תגובות: פעיל' : 'הפעל התראות על תגובות'}
        </button>

        <button
          type="button"
          aria-pressed={weeklyDigest}
          onClick={toggleDigest}
          className={`h-9 px-4 rounded-full text-xs font-bold border transition-colors ${
            weeklyDigest
              ? 'bg-[#0f5e43] text-white border-[#0f5e43]'
              : 'bg-white text-slate-800 border-[#cddad2] hover:bg-[#f2f7f4]'
          }`}
        >
          {weeklyDigest ? 'סיכום שבועי אחד: פעיל' : 'הרשמה לסיכום שבועי אחד'}
        </button>

        <button
          type="button"
          onClick={requestOptInPush}
          className={`h-9 px-4 rounded-full text-xs font-bold border transition-colors ${
            pushStatus === 'granted'
              ? 'bg-[#0f5e43] text-white border-[#0f5e43]'
              : 'bg-white text-slate-800 border-[#cddad2] hover:bg-[#f2f7f4]'
          }`}
        >
          {pushStatus === 'granted'
            ? 'התראות דפדפן (Push): פעיל'
            : pushStatus === 'denied'
              ? 'התראות דפדפן חסומות'
              : pushStatus === 'unsupported'
                ? 'דפדפן לא תומך ב-Push'
                : 'הפעל התראות דפדפן (אופציונלי)'}
        </button>
      </div>

      {previewOpen && (
        <div className="rounded-xl bg-[#f5f9f6] border border-[#dce6df] p-4 space-y-2 text-xs">
          <p className="font-extrabold text-slate-900">{digestPreview.titleHe}</p>
          <p className="text-slate-600">{digestPreview.subtitleHe}</p>
          <ul className="space-y-1.5 pt-1">
            {digestPreview.threads.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="font-bold text-[#0f5e43] hover:underline">
                  {item.titleHe}
                </a>{' '}
                <span className="text-slate-500">({item.sectionTitleHe})</span>
              </li>
            ))}
          </ul>
          <div className="pt-2 flex flex-wrap gap-2">
            {digestPreview.highlights.map((h) => (
              <a
                key={h.href + h.tagHe}
                href={h.href}
                className="px-2.5 py-1 rounded-full bg-white border border-[#d5e3da] text-slate-800 font-semibold hover:border-[#0f5e43]"
              >
                {h.tagHe}: {h.titleHe}
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
