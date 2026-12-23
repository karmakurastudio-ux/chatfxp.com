import { useEffect, useState } from 'react';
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
import { ENRICHED_AVATARS, ISRAEL_CITIES, type PublicProfile } from '../types/portal';
import {
  calculateAgeFromDob,
  ONBOARDING_DISCOVERY_TOPICS,
  type PortalUserRecord,
} from '../services/userProfileService';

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
  userProfileRecord,
  profile,
  acceptedInviteName,
  onSaveProfile,
  onComplete,
  onClose,
}: FirstLoginOnboardingModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const [fullName, setFullName] = useState(
    userProfileRecord?.full_name || profile?.fullName || profile?.displayName || '',
  );
  const [email, setEmail] = useState(userProfileRecord?.email || userEmail || '');
  const [dob, setDob] = useState(userProfileRecord?.dob || profile?.dob || '');
  const [displayName, setDisplayName] = useState(
    userProfileRecord?.username || profile?.username || profile?.displayName || '',
  );
  const [altNickname, setAltNickname] = useState(
    userProfileRecord?.alt_nickname || profile?.altNickname || '',
  );
  const [useAltNicknameDefault, setUseAltNicknameDefault] = useState(
    Boolean(userProfileRecord?.use_alt_nickname_default ?? profile?.useAltNicknameDefault),
  );
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl || ENRICHED_AVATARS[0]?.url || '');
  const [city, setCity] = useState(profile?.city || 'תל אביב-יפו');
  const [selectedTopics, setSelectedTopics] = useState<string[]>(() => {
    if (userProfileRecord?.preferred_topics?.length) {
      return userProfileRecord.preferred_topics;
    }
    return ['news_rss', 'tech', 'dj_music'];
  });
  const [activeTourCard, setActiveTourCard] = useState(0);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep(initialStep);
    setFullName(userProfileRecord?.full_name || profile?.fullName || profile?.displayName || '');
    setEmail(userProfileRecord?.email || userEmail || '');
    setDob(userProfileRecord?.dob || profile?.dob || '');
    setDisplayName(userProfileRecord?.username || profile?.username || profile?.displayName || '');
    setAltNickname(userProfileRecord?.alt_nickname || profile?.altNickname || '');
    setUseAltNicknameDefault(
      Boolean(userProfileRecord?.use_alt_nickname_default ?? profile?.useAltNicknameDefault),
    );
    setAvatarUrl(profile?.avatarUrl || ENRICHED_AVATARS[0]?.url || '');
    setCity(profile?.city || 'תל אביב-יפו');
    setSelectedTopics(
      userProfileRecord?.preferred_topics?.length
        ? userProfileRecord.preferred_topics
        : ['news_rss', 'tech', 'dj_music'],
    );
    setActiveTourCard(0);
    setErrorMsg(null);
  }, [open, initialStep, profile, userEmail, userProfileRecord]);

  if (!open) return null;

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

  const persistCurrentState = async (markCompleted: boolean): Promise<boolean> => {
    const cleanFullName = (fullName.trim() || displayName.trim() || 'חבר קהילה').slice(0, 80);
    const cleanUsername = (displayName.trim() || cleanFullName).slice(0, 40);
    const cleanEmail = (email.trim().toLowerCase() || userEmail || '').slice(0, 160);
    const preferred = selectedTopics.length > 0 ? selectedTopics : ['news_rss', 'tech', 'dj_music'];

    setSaving(true);
    setErrorMsg(null);
    const ok = await onSaveProfile({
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
      avatarUrl: avatarUrl || undefined,
      onboardingCompleted: markCompleted,
    });
    setSaving(false);
    return ok;
  };

  const handleNextFromStep1 = async () => {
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
    await persistCurrentState(false);
    setStep(2);
  };

  const handleNextFromStep2 = async () => {
    await persistCurrentState(false);
    setStep(3);
  };

  const handleFinishTour = async () => {
    const preferred = selectedTopics.length > 0 ? selectedTopics : ['news_rss', 'tech', 'dj_music'];
    await persistCurrentState(true);
    onComplete(preferred);
  };

  const handleSkipNow = async () => {
    const preferred = selectedTopics.length > 0 ? selectedTopics : ['news_rss', 'tech', 'dj_music'];
    await persistCurrentState(true);
    onComplete(preferred);
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[4px] flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[92dvh] rounded-3xl bg-white/97 dark:bg-[#0b1d17]/97 border border-[#d6e4db] dark:border-[#1e3c32] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Top Header */}
        <div className="px-5 py-4 border-b border-[#e4ece6] dark:border-[#1a352c] flex items-start justify-between gap-3 shrink-0 bg-gradient-to-l from-[#eef7f2] to-white dark:from-[#0f2920] dark:to-[#0b1d17]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-[#0f5e43] text-white flex items-center justify-center shrink-0 shadow-sm">
              {step === 1 ? (
                <UserCheck className="w-5 h-5" />
              ) : step === 2 ? (
                <Sparkles className="w-5 h-5" />
              ) : (
                <Compass className="w-5 h-5" />
              )}
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#0f5e43] dark:text-emerald-400">
                שלב {step} מתוך 3 · היכרות מהירה עם chatfxp.com
              </div>
              <h2
                id="onboarding-modal-title"
                className="font-display text-base sm:text-lg font-extrabold text-slate-950 dark:text-white leading-tight"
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
              onClick={() => void handleSkipNow()}
              className="h-8 px-2.5 rounded-lg text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
            >
              דלג כרגע
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="סגור חלונית היכרות"
              className="w-8 h-8 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3-Step Interactive Progress Bar */}
        <div className="px-5 pt-3 flex items-center gap-2 shrink-0">
          {([1, 2, 3] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStep(s)}
              aria-label={`עבור לשלב ${s}`}
              className={`flex-1 h-1.5 rounded-full transition-all ${
                step === s
                  ? 'bg-[#0f5e43] dark:bg-emerald-400'
                  : step > s
                    ? 'bg-[#0f5e43]/45 dark:bg-emerald-400/45'
                    : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>

        {/* Step Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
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
                            : 'border-slate-200 dark:border-white/20 opacity-80 hover:opacity-100'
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
                    className="w-full h-10 px-3.5 rounded-xl bg-[#f8faf8] dark:bg-[#0d221c] border border-[#d6e2da] dark:border-[#1e3d32] text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/35"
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
                    className="w-full h-10 px-3.5 rounded-xl bg-[#f8faf8] dark:bg-[#0d221c] border border-[#d6e2da] dark:border-[#1e3d32] text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/35"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

                <div className="space-y-1">
                  <label
                    htmlFor="onboarding-dob"
                    className="block text-xs font-bold text-slate-900 dark:text-slate-100"
                  >
                    תאריך לידה
                  </label>
                  <input
                    id="onboarding-dob"
                    type="date"
                    dir="ltr"
                    min="1920-01-01"
                    max={new Date().toISOString().slice(0, 10)}
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#f8faf8] dark:bg-[#0d221c] border border-[#d6e2da] dark:border-[#1e3d32] text-sm text-left text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/35"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-[#f4f8f5] dark:bg-[#0f261e] border border-[#d9e7de] dark:border-[#204236] p-3.5 space-y-2.5">
                <div className="space-y-1">
                  <label
                    htmlFor="onboarding-alt-nickname"
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100"
                  >
                    <VenetianMask className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
                    <span>כינוי אנונימי (אופציונלי)</span>
                  </label>
                  <input
                    id="onboarding-alt-nickname"
                    type="text"
                    maxLength={40}
                    value={altNickname}
                    onChange={(e) => setAltNickname(e.target.value)}
                    placeholder="כינוי אנונימי לפרסום בדיונים רגישים (למשל: צל_לילי_42)"
                    className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#091a15] border border-[#d2dfd6] dark:border-[#1f3d33] text-xs text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/35"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useAltNicknameDefault}
                    onChange={(e) => setUseAltNicknameDefault(e.target.checked)}
                    className="rounded border-slate-300 text-[#0f5e43] focus:ring-[#0f5e43]"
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
                      className={`p-3 rounded-2xl border text-right transition-all flex items-start justify-between gap-2 ${
                        active
                          ? 'bg-[#0f5e43] text-white border-[#0f5e43] shadow-sm'
                          : 'bg-[#f8faf8] dark:bg-[#0e221b] text-slate-900 dark:text-slate-100 border-[#dce5de] dark:border-[#1d3b31] hover:border-[#0f5e43]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold leading-tight">{topic.labelHe}</div>
                        <div
                          className={`text-[11px] mt-1 leading-snug ${
                            active ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {topic.subtitleHe}
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          active
                            ? 'bg-white/20 text-white'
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
                  <MapPin className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
                  <span>עיר / אזור למבזקים והמלצות קרובות</span>
                </label>
                <select
                  id="onboarding-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#f8faf8] dark:bg-[#0d221c] border border-[#d6e2da] dark:border-[#1e3d32] text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/35"
                >
                  {ISRAEL_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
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
                      className={`w-full text-right rounded-2xl border p-3.5 transition-all flex items-start gap-3 ${
                        highlighted
                          ? 'bg-[#f1f8f4] dark:bg-[#112c23] border-[#0f5e43] dark:border-emerald-400 shadow-xs'
                          : 'bg-[#f8faf8] dark:bg-[#0d1f19] border-[#e0e8e2] dark:border-[#1c362d] hover:border-[#0f5e43]/50'
                      }`}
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
                            <span className="text-[10px] font-bold text-[#0f5e43] dark:text-emerald-300">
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

              <div className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/50 px-3.5 py-2.5 text-[11.5px] text-[#0b4b35] dark:text-emerald-200 flex items-center gap-2">
                <MessageCircle className="w-4 h-4 shrink-0" />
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

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-[#e4ece6] dark:border-[#1a352c] flex items-center justify-between gap-2 shrink-0 bg-white dark:bg-[#0b1d17]">
          {step === 1 ? (
            <>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="h-9 px-3 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                המשך בלי שינויים
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleNextFromStep1()}
                className="h-10 px-5 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-bold disabled:opacity-60 inline-flex items-center gap-1.5 transition-colors"
              >
                <span>{saving ? 'שומר...' : 'שמור והמשך לבחירת נושאים'}</span>
              </button>
            </>
          ) : step === 2 ? (
            <>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="h-9 px-3 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                חזרה לפרופיל
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleNextFromStep2()}
                className="h-10 px-5 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-bold disabled:opacity-60 transition-colors"
              >
                {saving ? 'מעדכן פיד...' : `המשך לסיור מהיר (${selectedTopics.length} נבחרו)`}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="h-9 px-3 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                חזרה לנושאים
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleFinishTour()}
                className="h-10 px-6 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-bold disabled:opacity-60 transition-colors"
              >
                {saving ? 'נכנס לפורטל...' : 'יאללה, כניסה לפורטל!'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
