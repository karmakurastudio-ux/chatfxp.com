import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Compass,
  Layers,
  MapPin,
  MessageCircle,
  Search,
  Sparkles,
  UserCheck,
  VenetianMask,
  X,
} from 'lucide-react';
import { ENRICHED_AVATARS, type PublicProfile } from '../types/portal';
import { useLocationContext } from '../contexts/LocationContext';
import { GlobalLocationPicker } from './GlobalLocationPicker';
import { WheelDatePicker } from '../shared/ui/WheelDatePicker';
import {
  calculateAgeFromDob,
  ONBOARDING_DISCOVERY_TOPICS,
  type PortalUserRecord,
} from '../services/userProfileService';

function suggestUsernameFromGoogle(
  googleName?: string | null,
  email?: string | null,
): string {
  const fromName = (googleName || '')
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^\p{L}\p{N}_.-]/gu, '')
    .replace(/^[_.-]+|[_.-]+$/g, '')
    .slice(0, 28);
  if (fromName.length >= 2) return fromName;

  const localPart = (email || '').split('@')[0] || '';
  const fromEmail = localPart
    .trim()
    .replace(/[^a-zA-Z0-9_.-]/g, '_')
    .replace(/^[_.-]+|[_.-]+$/g, '')
    .slice(0, 28);
  return fromEmail.length >= 2 ? fromEmail : '';
}

const ORIENTATION_CARDS = [
  {
    id: 'feed_groups',
    title: 'הפיד והקבוצות',
    subtitle: 'פיד רב-תחומי חי ורילס פעילים מהרגע הראשון — גם לפני הוספת חברים',
    detail:
      'מבזקי RSS, צהובונים, טכנולוגיה, סטים של DJ ומוזיקה, שיעורי תורה ורילס של מאמני היכרויות מסודרים אוטומטית לפי הנושאים שבחרת.',
    icon: Compass,
    accent: 'from-[#0f5e43] to-emerald-600',
  },
  {
    id: 'open_search_chat',
    title: 'חיפוש וצ׳אט פתוח',
    subtitle: 'חפש כל משתמש בקהילה, צפה בפרופיל המלא ושלח הודעה ישירה מיד',
    detail:
      'אין צורך לשלוח בקשת חברות או להמתין לאישור — אפשר לפתוח שיחת צ׳אט פרטית עם כל חבר קהילה בלחיצה אחת.',
    icon: Search,
    accent: 'from-sky-600 to-cyan-600',
  },
  {
    id: 'bottom_bar',
    title: 'הסרגל התחתון',
    subtitle: 'גישה מהירה לשווקים וטיסות, מוזיקה, אווירת ג׳ונגל ופרסום אנונימי',
    detail:
      'בסרגל התחתון תמצא קיצורי דרך לשערי מט״ח ורדאר טיסות, נגן רדיו/מוזיקה, שליטה בצלילי הג׳ונגל והחיות, ומעבר מהיר לכינוי האנונימי.',
    icon: Layers,
    accent: 'from-amber-600 to-orange-600',
  },
] as const;

interface FirstLoginOnboardingModalProps {
  open: boolean;
  initialStep?: 1 | 2 | 3;
  currentUid: string;
  userEmail?: string | null;
  googleDisplayName?: string | null;
  googlePhotoUrl?: string | null;
  userProfileRecord?: PortalUserRecord | null;
  profile: PublicProfile | null;
  realFriendsCount: number;
  acceptedInviteName?: string | null;
  onSaveProfile: (updates: {
    displayName: string;
    fullName: string;
    email: string;
    dob: string;
    username: string;
    altNickname: string;
    useAltNicknameDefault: boolean;
    city: string;
    topics: string[];
    preferredTopics: string[];
    avatarUrl?: string;
    onboardingCompleted?: boolean;
  }) => Promise<boolean>;
  onComplete: (preferredTopics: string[]) => void;
  onClose: () => void;
}

export function FirstLoginOnboardingModal({
  open,
  initialStep = 1,
  userEmail,
  googleDisplayName,
  googlePhotoUrl,
  userProfileRecord,
  profile,
  acceptedInviteName,
  onSaveProfile,
  onComplete,
  onClose,
}: FirstLoginOnboardingModalProps) {
  const { gpsBusy, selectLocationPreset, upgradeToBrowserGps } = useLocationContext();
  const [step, setStep] = useState<1 | 2 | 3>(initialStep);

  const resolvedInitialFullName =
    userProfileRecord?.full_name ||
    profile?.fullName ||
    googleDisplayName ||
    profile?.displayName ||
    '';
  const resolvedInitialEmail = userProfileRecord?.email || userEmail || '';
  const resolvedInitialUsername =
    userProfileRecord?.username ||
    profile?.username ||
    profile?.handle?.replace(/^@/, '') ||
    suggestUsernameFromGoogle(googleDisplayName, resolvedInitialEmail) ||
    profile?.displayName ||
    '';
  const resolvedInitialAvatar =
    userProfileRecord?.avatar_url ||
    profile?.avatarUrl ||
    googlePhotoUrl ||
    ENRICHED_AVATARS[0]?.url ||
    '';

  const [fullName, setFullName] = useState(resolvedInitialFullName);
  const [email, setEmail] = useState(resolvedInitialEmail);
  const [dob, setDob] = useState(userProfileRecord?.dob || profile?.dob || '');
  const [displayName, setDisplayName] = useState(resolvedInitialUsername);
  const [altNickname, setAltNickname] = useState(
    userProfileRecord?.alt_nickname || profile?.altNickname || '',
  );
  const [useAltNicknameDefault, setUseAltNicknameDefault] = useState(
    Boolean(userProfileRecord?.use_alt_nickname_default ?? profile?.useAltNicknameDefault),
  );
  const [avatarUrl, setAvatarUrl] = useState(resolvedInitialAvatar);
  const [city, setCity] = useState(profile?.city || 'תל אביב-יפו');
  const [selectedTopics, setSelectedTopics] = useState<string[]>(() => {
    if (userProfileRecord?.preferred_topics?.length) {
      return userProfileRecord.preferred_topics;
    }
    return ['news_rss', 'tech', 'dj_music'];
  });
  const [activeTourCard, setActiveTourCard] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const avatarChoices = useMemo(() => {
    const base = ENRICHED_AVATARS.slice(0, 8);
    const cleanGooglePhoto = (googlePhotoUrl || '').trim();
    if (cleanGooglePhoto && !base.some((av) => av.url === cleanGooglePhoto)) {
      return [
        { id: 'google-account-photo', label: 'תמונת Google', url: cleanGooglePhoto },
        ...base,
      ];
    }
    return base;
  }, [googlePhotoUrl]);

  // Hydrate fields & initial step ONLY when transitioning closed -> open,
  // NEVER resetting `step` back to 1 when `onSaveProfile` updates `profile` / `userProfileRecord` mid-flow!
  const wasOpenRef = useRef(false);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      const nextEmail = userProfileRecord?.email || userEmail || '';
      const nextFullName =
        userProfileRecord?.full_name ||
        profile?.fullName ||
        googleDisplayName ||
        profile?.displayName ||
        '';
      const nextUsername =
        userProfileRecord?.username ||
        profile?.username ||
        profile?.handle?.replace(/^@/, '') ||
        suggestUsernameFromGoogle(googleDisplayName, nextEmail) ||
        profile?.displayName ||
        '';
      const nextAvatar =
        userProfileRecord?.avatar_url ||
        profile?.avatarUrl ||
        googlePhotoUrl ||
        ENRICHED_AVATARS[0]?.url ||
        '';

      setStep(initialStep);
      setFullName(nextFullName);
      setEmail(nextEmail);
      setDob(userProfileRecord?.dob || profile?.dob || '');
      setDisplayName(nextUsername);
      setAltNickname(userProfileRecord?.alt_nickname || profile?.altNickname || '');
      setUseAltNicknameDefault(
        Boolean(userProfileRecord?.use_alt_nickname_default ?? profile?.useAltNicknameDefault),
      );
      setAvatarUrl(nextAvatar);
      setCity(profile?.city || 'תל אביב-יפו');
      setSelectedTopics(
        userProfileRecord?.preferred_topics?.length
          ? userProfileRecord.preferred_topics
          : ['news_rss', 'tech', 'dj_music'],
      );
      setActiveTourCard(0);
      setErrorMsg(null);
    }
    wasOpenRef.current = open;
  }, [open, initialStep, profile, userEmail, googleDisplayName, googlePhotoUrl, userProfileRecord]);

  // Smoothly scroll modal body back to top when switching steps
  useEffect(() => {
    if (!open) return;
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [open, step]);

  // Escape key closes cleanly without locking the user in
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const toggleTopic = (topicId: string) => {
    setSelectedTopics((prev) => {
      if (prev.includes(topicId)) {
        return prev.length > 1 ? prev.filter((t) => t !== topicId) : prev;
      }
      return [...prev, topicId];
    });
  };

  const mapTopicIdsToLabels = (ids: string[]) =>
    ids
      .map((id) => ONBOARDING_DISCOVERY_TOPICS.find((t) => t.id === id)?.labelHe || id)
      .slice(0, 7);

  const buildProfilePayload = (markCompleted: boolean) => {
    const cleanFullName = (
      fullName.trim() ||
      googleDisplayName?.trim() ||
      displayName.trim() ||
      'חבר קהילה'
    ).slice(0, 80);
    const cleanUsername = (
      displayName.trim() ||
      suggestUsernameFromGoogle(googleDisplayName, email || userEmail) ||
      cleanFullName
    ).slice(0, 40);
    const cleanEmail = (email.trim().toLowerCase() || userEmail || '').slice(0, 160);
    const preferred = selectedTopics.length > 0 ? selectedTopics : ['news_rss', 'tech', 'dj_music'];

    return {
      preferred,
      payload: {
        displayName: cleanUsername,
        fullName: cleanFullName,
        email: cleanEmail,
        dob,
        username: cleanUsername,
        altNickname: altNickname.trim().slice(0, 40),
        useAltNicknameDefault,
        city: (city || 'תל אביב-יפו').slice(0, 60),
        topics: mapTopicIdsToLabels(preferred),
        preferredTopics: preferred,
        avatarUrl: avatarUrl || googlePhotoUrl || undefined,
        onboardingCompleted: markCompleted,
      },
    };
  };

  const persistInBackground = (markCompleted: boolean) => {
    const { preferred, payload } = buildProfilePayload(markCompleted);
    void onSaveProfile(payload).catch(() => {
      // Never block UI navigation or modal dismissal on remote persistence errors
    });
    return preferred;
  };

  const handleNextFromStep1 = () => {
    const cleanFullName = fullName.trim();
    const cleanUsername = displayName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanFullName.length < 2) {
      setErrorMsg('נא להזין שם מלא (לפחות 2 תווים).');
      return;
    }
    if (cleanUsername.length < 2) {
      setErrorMsg('נא לבחור שם משתמש לתצוגה (לפחות 2 תווים).');
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setErrorMsg('נא להזין כתובת אימייל תקינה.');
      return;
    }
    if (dob) {
      const age = calculateAgeFromDob(dob);
      if (age === null || age < 13) {
        setErrorMsg('השימוש ב-chatfxp.com מיועד לגילאי 13 ומעלה.');
        return;
      }
    }

    setErrorMsg(null);
    // Mark onboardingCompleted: true right away on "שמור והמשך" so refresh/re-login never re-opens it
    persistInBackground(true);
    setStep(2);
  };

  const handleNextFromStep2 = () => {
    setErrorMsg(null);
    persistInBackground(true);
    setStep(3);
  };

  const handleFinishTour = () => {
    const preferred = persistInBackground(true);
    onComplete(preferred);
  };

  const handleSkipNow = () => {
    const preferred = persistInBackground(true);
    onComplete(preferred);
  };

  return createPortal(
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-modal-title"
      className="fixed inset-0 z-[160] bg-slate-950/40 flex items-center justify-center p-3 sm:p-4 overflow-hidden"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[540px] max-h-[86dvh] rounded-3xl bg-white dark:bg-[#0b1d17] border border-[#d6e4db] dark:border-[#1e3c32] shadow-[0_24px_70px_rgba(2,12,9,0.42)] overflow-hidden flex flex-col"
      >
        {/* Fixed Header */}
        <div
          className="px-5 py-3.5 border-b border-[#e4ece6] dark:border-[#1a352c] flex items-center justify-between gap-3 shrink-0"
          style={{
            background:
              'linear-gradient(120deg, color-mix(in srgb, var(--theme-accent) 10%, transparent) 0%, transparent 100%)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 shadow-xs"
              style={{
                backgroundColor: 'var(--theme-accent)',
                color: 'var(--theme-accent-fg)',
              }}
            >
              {step === 1 ? (
                <UserCheck className="w-4.5 h-4.5" />
              ) : step === 2 ? (
                <Sparkles className="w-4.5 h-4.5" />
              ) : (
                <Compass className="w-4.5 h-4.5" />
              )}
            </span>
            <div className="min-w-0">
              <div
                className="text-[11px] font-bold leading-tight"
                style={{ color: 'var(--theme-accent-text)' }}
              >
                שלב {step} מתוך 3 · היכרות מהירה עם chatfxp.com
              </div>
              <h2
                id="onboarding-modal-title"
                className="font-display text-base sm:text-lg font-extrabold text-slate-950 dark:text-white leading-tight truncate"
              >
                {step === 1
                  ? 'פרופיל וכינוי אנונימי'
                  : step === 2
                    ? 'בחר את הנושאים שמעניינים אותך'
                    : 'סיור היכרות מהיר ב-30 שניות'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleSkipNow}
              className="h-9 px-3 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white hover:bg-black/[0.06] dark:hover:bg-white/10 active:scale-[0.97] transition-[transform,background-color,color] duration-150 whitespace-nowrap cursor-pointer"
            >
              דלג כרגע
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="סגור חלונית היכרות"
              className="w-9 h-9 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-black/[0.06] dark:hover:bg-white/10 active:scale-[0.96] flex items-center justify-center transition-[transform,background-color] duration-150 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Fixed 3-Step Progress Bar */}
        <div className="px-5 pt-3 pb-1 flex items-center gap-2 shrink-0">
          {([1, 2, 3] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setStep(s);
              }}
              aria-label={`עבור לשלב ${s}`}
              className="flex-1 h-2 rounded-full transition-colors duration-200 cursor-pointer"
              style={{
                backgroundColor:
                  step === s
                    ? 'var(--theme-accent)'
                    : step > s
                      ? 'color-mix(in srgb, var(--theme-accent) 45%, transparent)'
                      : 'rgba(148, 163, 184, 0.28)',
              }}
            />
          ))}
        </div>

        {/* Scrollable Step Body (Consistent Height Range, Zero Horizontal Scroll) */}
        <div
          ref={scrollBodyRef}
          className="flex-1 min-h-[280px] overflow-y-auto overflow-x-hidden overscroll-contain px-5 py-4 space-y-4"
        >
          {acceptedInviteName && (
            <div className="rounded-2xl bg-emerald-500/12 border border-emerald-600/25 px-3.5 py-2.5 text-xs font-semibold text-emerald-950 dark:text-emerald-100 flex items-center gap-2">
              <Check className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300 shrink-0" />
              <span>הצטרפת דרך ההזמנה של {acceptedInviteName} — תוכל לפתוח צ׳אט מיד!</span>
            </div>
          )}

          {/* ── STEP 1: Profile & Alias Check ── */}
          {step === 1 && (
            <div className="space-y-3.5">
              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                  בחר אווטאר לפרופיל
                </span>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {avatarChoices.map((av) => {
                    const selected = avatarUrl === av.url;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setAvatarUrl(av.url)}
                        title={av.label}
                        className={`w-11 h-11 rounded-full overflow-hidden shrink-0 border-2 transition-[transform,border-color,opacity] duration-150 active:scale-95 cursor-pointer ${
                          selected
                            ? 'scale-105 shadow-md'
                            : 'border-slate-200 dark:border-white/20 opacity-80 hover:opacity-100'
                        }`}
                        style={selected ? { borderColor: 'var(--theme-accent)' } : undefined}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="onboarding-full-name"
                    className="block text-xs font-bold text-slate-900 dark:text-slate-100"
                  >
                    שם מלא <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="onboarding-full-name"
                    type="text"
                    required
                    maxLength={80}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="לדוגמה: דניאל כהן"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#f8faf8] dark:bg-[#0d221c] border border-[#d6e2da] dark:border-[#1e3d32] text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="onboarding-display-name"
                    className="block text-xs font-bold text-slate-900 dark:text-slate-100"
                  >
                    שם משתמש לתצוגה <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="onboarding-display-name"
                    type="text"
                    required
                    maxLength={40}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="לדוגמה: דני_תל_אביב"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#f8faf8] dark:bg-[#0d221c] border border-[#d6e2da] dark:border-[#1e3d32] text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="onboarding-email"
                  className="block text-xs font-bold text-slate-900 dark:text-slate-100"
                >
                  כתובת אימייל
                </label>
                <input
                  id="onboarding-email"
                  type="email"
                  dir="ltr"
                  readOnly={Boolean(userEmail)}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#f8faf8] dark:bg-[#0d221c] border border-[#d6e2da] dark:border-[#1e3d32] text-sm text-left text-slate-950 dark:text-white focus:outline-none read-only:opacity-75"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="onboarding-dob"
                  className="block text-xs font-bold text-slate-900 dark:text-slate-100"
                >
                  תאריך לידה
                </label>
                <WheelDatePicker
                  id="onboarding-dob"
                  value={dob}
                  onChange={setDob}
                />
              </div>

              <div className="rounded-2xl bg-[#f4f8f5] dark:bg-[#0f261e] border border-[#d9e7de] dark:border-[#204236] p-3.5 space-y-2.5">
                <div className="space-y-1">
                  <label
                    htmlFor="onboarding-alt-nickname"
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100"
                  >
                    <VenetianMask
                      className="w-3.5 h-3.5"
                      style={{ color: 'var(--theme-accent-text)' }}
                    />
                    <span>כינוי אנונימי (אופציונלי)</span>
                  </label>
                  <input
                    id="onboarding-alt-nickname"
                    type="text"
                    maxLength={40}
                    value={altNickname}
                    onChange={(e) => setAltNickname(e.target.value)}
                    placeholder="כינוי אנונימי לפרסום בדיונים רגישים (למשל: צל_לילי_42)"
                    className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#091a15] border border-[#d2dfd6] dark:border-[#1f3d33] text-xs text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useAltNicknameDefault}
                    onChange={(e) => setUseAltNicknameDefault(e.target.checked)}
                    className="rounded border-slate-300 accent-[var(--theme-accent)]"
                  />
                  <span>השתמש בכינוי האנונימי כברירת מחדל</span>
                </label>
              </div>
            </div>
          )}

          {/* ── STEP 2: Pick Your Topics ── */}
          {step === 2 && (
            <div className="space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                סמן את העולמות שהכי מעניינים אותך — הפיד הראשי שלך יסתדר מיד לפי הבחירה שלך (גם עם 0 חברים!).
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ONBOARDING_DISCOVERY_TOPICS.map((topic) => {
                  const active = selectedTopics.includes(topic.id);
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => toggleTopic(topic.id)}
                      aria-pressed={active}
                      className={`min-h-[60px] p-3 rounded-2xl border text-right transition-[transform,background-color,border-color,color] duration-150 active:scale-[0.985] flex items-start justify-between gap-2 cursor-pointer ${
                        active
                          ? 'shadow-xs'
                          : 'bg-[#f8faf8] dark:bg-[#0e221b] text-slate-900 dark:text-slate-100 border-[#dce5de] dark:border-[#1d3b31] hover:border-[var(--theme-accent)]'
                      }`}
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--theme-accent)',
                              borderColor: 'var(--theme-accent)',
                              color: 'var(--theme-accent-fg)',
                            }
                          : undefined
                      }
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold leading-tight">{topic.labelHe}</div>
                        <div
                          className={`text-[11px] mt-1 leading-snug ${
                            active ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {topic.subtitleHe}
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          active
                            ? 'bg-white/20 text-current'
                            : 'border border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5 pt-1">
                <label
                  htmlFor="onboarding-city"
                  className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100"
                >
                  <MapPin
                    className="w-3.5 h-3.5"
                    style={{ color: 'var(--theme-accent-text)' }}
                  />
                  <span>עיר, יישוב או מדינה (בישראל ובכל העולם)</span>
                </label>
                <GlobalLocationPicker
                  id="onboarding-city"
                  value={city}
                  gpsBusy={gpsBusy}
                  onRequestGps={() => {
                    void upgradeToBrowserGps().then((resolved) => {
                      if (resolved) setCity(resolved.displayLabel || resolved.city);
                    });
                  }}
                  onChange={(nextCity, preset) => {
                    setCity(nextCity);
                    if (preset) selectLocationPreset(preset);
                  }}
                />
              </div>
            </div>
          )}

          {/* ── STEP 3: Quick Interactive Orientation (3-Card Spotlight Tour) ── */}
          {step === 3 && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                3 דברים מהירים שיעזרו לך להרגיש בבית מיד ב-chatfxp.com:
              </p>

              <div className="space-y-2.5">
                {ORIENTATION_CARDS.map((card, idx) => {
                  const Icon = card.icon;
                  const highlighted = activeTourCard === idx;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setActiveTourCard(idx)}
                      className={`w-full text-right rounded-2xl border p-3.5 transition-[transform,background-color,border-color] duration-150 active:scale-[0.99] flex items-start gap-3 cursor-pointer ${
                        highlighted
                          ? 'bg-[#f1f8f4] dark:bg-[#112c23] shadow-xs'
                          : 'bg-[#f8faf8] dark:bg-[#0d1f19] border-[#e0e8e2] dark:border-[#1c362d] hover:border-[var(--theme-accent)]/50'
                      }`}
                      style={highlighted ? { borderColor: 'var(--theme-accent)' } : undefined}
                    >
                      <span
                        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.accent} text-white flex items-center justify-center shrink-0 shadow-xs`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
                            {idx + 1}. {card.title}
                          </h3>
                          {highlighted && (
                            <span
                              className="text-[10.5px] font-bold"
                              style={{ color: 'var(--theme-accent-text)' }}
                            >
                              פעיל עכשיו
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                          {card.subtitle}
                        </p>
                        {highlighted && (
                          <p className="text-[11.5px] text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                            {card.detail}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/10 dark:border-white/10 px-3.5 py-2.5 text-[11.5px] text-slate-700 dark:text-slate-200 flex items-center gap-2">
                <MessageCircle
                  className="w-4 h-4 shrink-0"
                  style={{ color: 'var(--theme-accent-text)' }}
                />
                <span>תמיד אפשר להפעיל שוב את סיור ההיכרות מתוך הגדרות חשבון → הפעל סיור היכרות.</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-600/25 px-3 py-2 text-xs font-medium text-rose-800 dark:text-rose-200">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Fixed Footer Actions */}
        <div className="px-5 py-3.5 border-t border-[#e4ece6] dark:border-[#1a352c] flex items-center justify-between gap-2 shrink-0 bg-white dark:bg-[#0b1d17]">
          {step === 1 ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setStep(2);
                }}
                className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-black/[0.06] dark:hover:bg-white/10 active:scale-[0.98] transition-[transform,background-color] duration-150 whitespace-nowrap cursor-pointer"
              >
                המשך בלי שינויים
              </button>
              <button
                type="button"
                onClick={handleNextFromStep1}
                className="min-h-[42px] px-5 rounded-xl theme-accent-btn text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <span>שמור והמשך לבחירת נושאים</span>
              </button>
            </>
          ) : step === 2 ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setStep(1);
                }}
                className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-black/[0.06] dark:hover:bg-white/10 active:scale-[0.98] transition-[transform,background-color] duration-150 whitespace-nowrap cursor-pointer"
              >
                חזרה לפרופיל
              </button>
              <button
                type="button"
                onClick={handleNextFromStep2}
                className="min-h-[42px] px-5 rounded-xl theme-accent-btn text-xs font-extrabold whitespace-nowrap cursor-pointer"
              >
                המשך לסיור מהיר ({selectedTopics.length} נבחרו)
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setStep(2);
                }}
                className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-black/[0.06] dark:hover:bg-white/10 active:scale-[0.98] transition-[transform,background-color] duration-150 whitespace-nowrap cursor-pointer"
              >
                חזרה לנושאים
              </button>
              <button
                type="button"
                onClick={handleFinishTour}
                className="min-h-[42px] px-6 rounded-xl theme-accent-btn text-xs font-extrabold whitespace-nowrap cursor-pointer"
              >
                יאללה, כניסה לפורטל!
              </button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
