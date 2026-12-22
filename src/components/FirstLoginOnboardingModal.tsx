import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Mail,
  MapPin,
  MessageCircle,
  Send,
  Share2,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ENRICHED_AVATARS, ISRAEL_CITIES, type PublicProfile } from '../types/portal';

const ONBOARDING_TOPIC_OPTIONS = [
  'טכנולוגיה',
  'מוזיקה',
  'חיי לילה',
  'ספורט',
  'אוכל ומסעדות',
  'טיולים וחו״ל',
  'סטנדאפ ומימים',
  'ספרים וכתיבה',
  'עבודה וקריירה',
  'גיימינג',
  'אופנה ולייף סטייל',
  'בריאות וכושר',
];

interface FirstLoginOnboardingModalProps {
  open: boolean;
  initialStep?: 1 | 2;
  currentUid: string;
  profile: PublicProfile | null;
  realFriendsCount: number;
  acceptedInviteName?: string | null;
  onSaveProfile: (updates: {
    displayName: string;
    city: string;
    topics: string[];
    avatarUrl?: string;
  }) => Promise<boolean>;
  onComplete: () => void;
  onClose: () => void;
}

export function FirstLoginOnboardingModal({
  open,
  initialStep = 1,
  currentUid,
  profile,
  realFriendsCount,
  acceptedInviteName,
  onSaveProfile,
  onComplete,
  onClose,
}: FirstLoginOnboardingModalProps) {
  const [step, setStep] = useState<1 | 2>(initialStep);
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl || ENRICHED_AVATARS[0]?.url || '');
  const [city, setCity] = useState(profile?.city || 'תל אביב-יפו');
  const [selectedTopics, setSelectedTopics] = useState<string[]>(
    profile?.topics?.length ? profile.topics.slice(0, 6) : ['טכנולוגיה', 'מוזיקה'],
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sharedOk, setSharedOk] = useState(false);
  const [invitesSent, setInvitesSent] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      return Number(window.localStorage.getItem('chatfxp-invites-sent-v1') || '0') || 0;
    } catch {
      return 0;
    }
  });

  const recordInviteShare = () => {
    setInvitesSent((prev) => {
      const next = prev + 1;
      try {
        window.localStorage.setItem('chatfxp-invites-sent-v1', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const inviteUrl = useMemo(() => {
    if (typeof window === 'undefined') return `https://chatfxp.com/?invite=${encodeURIComponent(currentUid)}`;
    return `${window.location.origin}/?invite=${encodeURIComponent(currentUid)}`;
  }, [currentUid]);

  const [inviteMessage, setInviteMessage] = useState(
    `היי! פתחתי פרופיל ב-chatfxp — בוא/י להצטרף אליי לפורומים, לצ׳אט החי ולסטוריז 👇`,
  );

  useEffect(() => {
    if (!open) return;
    setStep(initialStep);
    setDisplayName(profile?.displayName || '');
    setAvatarUrl(profile?.avatarUrl || ENRICHED_AVATARS[0]?.url || '');
    setCity(profile?.city || 'תל אביב-יפו');
    setSelectedTopics(
      profile?.topics?.length ? profile.topics.slice(0, 6) : ['טכנולוגיה', 'מוזיקה'],
    );
    setErrorMsg(null);
    setCopied(false);
    setSharedOk(false);
  }, [open, initialStep, profile]);

  if (!open) return null;

  const fullShareText = `${inviteMessage.trim()}\n${inviteUrl}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(fullShareText)}`;
  const telegramHref = `https://t.me/share/url?url=${encodeURIComponent(inviteUrl)}&text=${encodeURIComponent(inviteMessage.trim())}`;
  const emailHref = `mailto:?subject=${encodeURIComponent('הצטרפ/י אליי ב-chatfxp!')}&body=${encodeURIComponent(fullShareText)}`;

  const toggleTopic = (topic: string) => {
    setSelectedTopics((prev) => {
      if (prev.includes(topic)) return prev.filter((t) => t !== topic);
      if (prev.length >= 6) return prev;
      return [...prev, topic];
    });
  };

  const handleSaveStepOne = async () => {
    const cleanName = displayName.trim();
    if (cleanName.length < 2) {
      setErrorMsg('נא להזין שם תצוגה של לפחות 2 תווים.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    const ok = await onSaveProfile({
      displayName: cleanName.slice(0, 60),
      city: (city || 'תל אביב-יפו').slice(0, 60),
      topics: selectedTopics.length > 0 ? selectedTopics.slice(0, 6) : ['טכנולוגיה', 'מוזיקה'],
      avatarUrl: avatarUrl || undefined,
    });
    setSaving(false);
    if (!ok) {
      setErrorMsg('לא הצלחנו לשמור כרגע. נסה/י שוב בעוד רגע.');
      return;
    }
    setStep(2);
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(fullShareText);
      recordInviteShare();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setErrorMsg('לא ניתן להעתיק אוטומטית בדפדפן זה — אפשר לסמן את הקישור ידנית.');
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'הצטרפ/י אליי ב-chatfxp',
          text: inviteMessage.trim(),
          url: inviteUrl,
        });
        recordInviteShare();
        setSharedOk(true);
        window.setTimeout(() => setSharedOk(false), 2600);
      } catch {
        // User canceled share sheet
      }
      return;
    }
    await handleCopyInvite();
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="milk-glass-drawer w-full max-w-lg max-h-[90dvh] rounded-3xl border overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-emerald-950/10 dark:border-emerald-200/12 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0f5e43] to-[#c79236] text-white flex items-center justify-center shrink-0 shadow-sm">
              {step === 1 ? <Sparkles className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
            </span>
            <div className="min-w-0">
              <h2
                id="onboarding-modal-title"
                className="font-display text-base sm:text-lg font-extrabold text-slate-950 dark:text-white leading-tight"
              >
                {step === 1
                  ? 'ברוך הבא ל-chatfxp!'
                  : realFriendsCount === 0
                    ? 'עדיין לבד? הזמן/י חברים למעגל שלך'
                    : 'הזמן/י עוד חברים לקהילה'}
              </h2>
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">
                {step === 1
                  ? 'התאמה קצרה של 15 שניות כדי לפתוח את הפיד שמתאים לך'
                  : 'שלח/י קישור הזמנה אישי וברגע שיצטרפו — תקבלו חיבור ישיר'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="סגור חלונית היכרות"
            className="w-8 h-8 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-white/60 dark:hover:bg-white/10 flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="px-5 pt-3 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`flex-1 h-1.5 rounded-full transition-colors ${
              step === 1 ? 'bg-[#0f5e43] dark:bg-emerald-400' : 'bg-[#0f5e43]/30 dark:bg-emerald-400/30'
            }`}
            aria-label="שלב 1: פרטי פרופיל"
          />
          <button
            type="button"
            onClick={() => setStep(2)}
            className={`flex-1 h-1.5 rounded-full transition-colors ${
              step === 2 ? 'bg-[#0f5e43] dark:bg-emerald-400' : 'bg-[#0f5e43]/25 dark:bg-emerald-400/20'
            }`}
            aria-label="שלב 2: הזמנת חברים"
          />
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {acceptedInviteName && (
            <div className="rounded-2xl bg-emerald-500/12 border border-emerald-600/25 px-3.5 py-2.5 text-xs font-semibold text-emerald-950 dark:text-emerald-100 flex items-center gap-2">
              <Check className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300 shrink-0" />
              <span>נשלחה בקשת חברות אוטומטית דרך ההזמנה של {acceptedInviteName}!</span>
            </div>
          )}

          {step === 1 ? (
            <>
              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                  בחר/י אווטאר לפרופיל
                </span>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {ENRICHED_AVATARS.slice(0, 8).map((av) => {
                    const selected = avatarUrl === av.url;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setAvatarUrl(av.url)}
                        title={av.label}
                        className={`w-11 h-11 rounded-full overflow-hidden shrink-0 border-2 transition-all ${
                          selected
                            ? 'border-[#0f5e43] dark:border-emerald-400 scale-105 shadow-md'
                            : 'border-white/70 dark:border-white/20 opacity-80 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={av.url}
                          alt={av.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="onboarding-display-name"
                  className="block text-xs font-bold text-slate-900 dark:text-slate-100"
                >
                  איך לקרוא לך בקהילה?
                </label>
                <input
                  id="onboarding-display-name"
                  type="text"
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="לדוגמה: דניאל כהן"
                  className="w-full h-10 px-3.5 rounded-xl bg-white/85 dark:bg-[#0d221c]/85 border border-emerald-950/15 dark:border-emerald-200/20 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/40"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="onboarding-city"
                  className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-300" />
                  <span>עיר / אזור מגורים</span>
                </label>
                <select
                  id="onboarding-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white/85 dark:bg-[#0d221c]/85 border border-emerald-950/15 dark:border-emerald-200/20 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/40"
                >
                  {ISRAEL_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    תחומי עניין (עד 6)
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {selectedTopics.length}/6
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ONBOARDING_TOPIC_OPTIONS.map((topic) => {
                    const active = selectedTopics.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => toggleTopic(topic)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                          active
                            ? 'bg-[#0f5e43] text-white border-[#0f5e43] dark:bg-emerald-500 dark:text-slate-950 dark:border-emerald-400'
                            : 'bg-white/75 dark:bg-[#0d221c]/75 text-slate-800 dark:text-slate-100 border-emerald-950/12 dark:border-emerald-200/18 hover:border-[#0f5e43]/50'
                        }`}
                      >
                        {topic}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-2xl bg-white/75 dark:bg-[#0d221c]/75 border border-emerald-950/10 dark:border-emerald-200/15 p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Users className="w-5 h-5 text-[#0f5e43] dark:text-emerald-300 shrink-0" />
                  <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-100">
                    {realFriendsCount === 0
                      ? 'נראה שעדיין אין לך חברים מחוברים בחשבון החי. שיתוף קישור ההזמנה יחבר ביניכם אוטומטית בכניסה.'
                      : `יש לך כבר ${realFriendsCount} חיבורים פעילים! תמיד אפשר להזמין עוד חברים עם הקישור האישי.`}
                  </p>
                </div>
                {invitesSent > 0 && (
                  <div className="px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-500/30 text-[11px] font-bold text-amber-900 dark:text-amber-200 shrink-0 whitespace-nowrap font-mono tabular-nums">
                    {invitesSent} שותפו
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="onboarding-invite-msg"
                  className="block text-xs font-bold text-slate-900 dark:text-slate-100"
                >
                  הודעת הזמנה אישית
                </label>
                <textarea
                  id="onboarding-invite-msg"
                  rows={2}
                  maxLength={220}
                  value={inviteMessage}
                  onChange={(e) => setInviteMessage(e.target.value)}
                  className="w-full p-3 rounded-xl bg-white/85 dark:bg-[#0d221c]/85 border border-emerald-950/15 dark:border-emerald-200/20 text-xs sm:text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/40 resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                  הקישור האישי שלך
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    dir="ltr"
                    value={inviteUrl}
                    aria-label="קישור הזמנה אישי"
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-white/85 dark:bg-[#0d221c]/85 border border-emerald-950/15 dark:border-emerald-200/20 text-xs font-mono text-slate-800 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCopyInvite()}
                    className="h-10 px-3.5 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'הועתק!' : 'העתק'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={recordInviteShare}
                  className="h-10 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>וואטסאפ</span>
                </a>
                <a
                  href={telegramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={recordInviteShare}
                  className="h-10 px-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>טלגרם</span>
                </a>
                <a
                  href={emailHref}
                  onClick={recordInviteShare}
                  className="h-10 px-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>אימייל</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleNativeShare()}
                  className="h-10 px-2.5 rounded-xl bg-white/85 dark:bg-[#102922] hover:bg-white dark:hover:bg-[#15362c] border border-emerald-950/15 dark:border-emerald-200/20 text-slate-900 dark:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  {sharedOk ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{sharedOk ? 'שותף!' : 'שיתוף'}</span>
                </button>
              </div>
            </>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-600/25 px-3 py-2 text-xs font-medium text-rose-800 dark:text-rose-200">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-emerald-950/10 dark:border-emerald-200/12 flex items-center justify-between gap-2 shrink-0">
          {step === 1 ? (
            <>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="h-9 px-3 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/10 transition-colors"
              >
                דלג להזמנת חברים
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveStepOne()}
                className="h-9 px-5 rounded-xl theme-accent-btn text-xs font-bold disabled:opacity-60 inline-flex items-center gap-1.5"
              >
                <span>{saving ? 'שומר...' : 'שמור והמשך'}</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="h-9 px-3 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/10 transition-colors"
              >
                חזרה לפרופיל
              </button>
              <button
                type="button"
                onClick={onComplete}
                className="h-9 px-5 rounded-xl theme-accent-btn text-xs font-bold"
              >
                יאללה לפורטל!
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
