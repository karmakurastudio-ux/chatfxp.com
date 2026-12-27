import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  Cake,
  Cloud,
  Crown,
  Eye,
  Flame,
  Image as ImageIcon,
  LogOut,
  Quote,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
  Wand2,
  X,
  Youtube,
} from 'lucide-react';
import type { OccasionType } from '../utils/hebrewOccasions';
import {
  ENRICHED_AVATARS,
  ILLUSTRATED_AVATARS,
  VALIDATION_LIMITS,
  type AgeGroup,
  type MemberGender,
  type PublicProfile,
  type SubsiteId,
  type UserPrivacyConsent,
  type UserRoleTier,
} from '../types/portal';
import { sanitizeHandle } from '../utils/formatters';
import { useLocationContext } from '../contexts/LocationContext';
import { GlobalLocationPicker } from './GlobalLocationPicker';
import {
  PRELOADED_PROFILE_LOGOS,
  PRELOADED_QUOTES,
  QUICK_SETUP_PRESETS,
  getLogoPresetById,
  loadProfileBranding,
  saveProfileBranding,
  subscribeProfileBranding,
  type UserProfileBranding,
} from '../utils/profileBranding';
import { BannerUploadCropper } from './BannerUploadCropper';
import { CloudflareDomainsPanel } from './CloudflareDomainsPanel';
import { ExternalProfilePreview } from './ExternalProfilePreview';
import { MyDataPrivacyPanel } from './MyDataPrivacyPanel';
import { AvatarPicker } from './AvatarPicker';
import { UserAvatar } from './PortalLogo';
import { YouTubePodcastTab, type YouTubeEpisode } from './YouTubePodcastTab';

interface ProfileStudioModalProps {
  open: boolean;
  initialTab?: 'profile' | 'banner' | 'external' | 'privacy' | 'youtube' | 'cloudflare';
  currentUid?: string | null;
  currentRole?: UserRoleTier;
  canOpenGovernance?: boolean;
  privacyConsent?: UserPrivacyConsent;
  onUpdateConsent?: (next: {
    analyticsPersonalization: boolean;
    marketingAttribution: boolean;
  }) => Promise<void>;
  onOpenGovernance?: () => void;
  onAccountDeleted?: () => void;
  profile: PublicProfile | null;
  userEmail: string | null;
  googlePhotoUrl: string | null;
  detectedCity: string;
  onRequestGps: () => void;
  onSaveProfile: (updated: {
    displayName: string;
    handle: string;
    avatarUrl: string;
    bio: string;
    city: string;
    topics: string[];
    datingActive: boolean;
    datingAge: number;
    datingLookingFor: string;
    gender?: MemberGender;
    ageGroup?: AgeGroup;
  }) => Promise<{ ok: boolean; error?: string }>;
  onShareYoutubeToForum: (episode: YouTubeEpisode) => void;
  onShareYoutubeToChat: (episode: YouTubeEpisode) => void;
  onDomainsChanged?: (map: Partial<Record<SubsiteId, string>>) => void;
  birthday?: string;
  onBirthdayChange?: (birthday: string) => void;
  onPreviewOccasion?: (type: OccasionType) => void;
  onSignOut: () => Promise<void>;
  onClose: () => void;
  streakDays?: number;
  karmaPoints?: number;
}

const TOPIC_SUGGESTIONS = [
  'טכנולוגיה',
  'גיימינג',
  'תכנות ורשת',
  'השקעות',
  'נדל"ן',
  'זוגיות',
  'מימים',
  'ספורט',
  'מוזיקה',
  'טיולים',
];

export function ProfileStudioModal({
  open,
  initialTab = 'profile',
  currentUid = null,
  currentRole = 'user',
  canOpenGovernance = false,
  privacyConsent = {
    essentialLocked: true,
    analyticsPersonalization: true,
    marketingAttribution: false,
  },
  onUpdateConsent,
  onOpenGovernance,
  onAccountDeleted,
  profile,
  userEmail,
  googlePhotoUrl,
  detectedCity,
  onRequestGps,
  onSaveProfile,
  onShareYoutubeToForum,
  onShareYoutubeToChat,
  onDomainsChanged,
  birthday = '',
  onBirthdayChange,
  onPreviewOccasion,
  onSignOut,
  onClose,
  streakDays,
  karmaPoints,
}: ProfileStudioModalProps) {
  const { gpsBusy, selectLocationPreset } = useLocationContext();
  const [tab, setTab] = useState<'profile' | 'banner' | 'external' | 'privacy' | 'youtube' | 'cloudflare'>(initialTab);
  const [avatarSetTab, setAvatarSetTab] = useState<'creative' | 'portrait' | 'illustrated'>('creative');
  const brandingUid = currentUid || profile?.uid || 'guest';
  const [branding, setBranding] = useState<UserProfileBranding>(() => loadProfileBranding(brandingUid));
  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bio, setBio] = useState('');
  const [city, setCity] = useState(detectedCity);
  const [topics, setTopics] = useState<string[]>([]);
  const [datingActive, setDatingActive] = useState(false);
  const [datingAge, setDatingAge] = useState('');
  const [datingLookingFor, setDatingLookingFor] = useState('');
  const [gender, setGender] = useState<MemberGender>('unspecified');
  const [ageGroup, setAgeGroup] = useState<AgeGroup>('18-21');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    setBranding(loadProfileBranding(brandingUid));
    return subscribeProfileBranding(brandingUid, setBranding);
  }, [brandingUid, open]);

  const updateBranding = (patch: Partial<UserProfileBranding>) => {
    const next = saveProfileBranding(brandingUid, patch);
    setBranding(next);
  };

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setHandle(profile.handle);
      setAvatarUrl(profile.avatarUrl);
      setBio(profile.bio);
      setCity(profile.city || detectedCity);
      setTopics(profile.topics || []);
      setDatingActive(Boolean(profile.datingActive));
      setDatingAge(
        typeof profile.datingAge === 'number' && profile.datingAge >= 18
          ? String(profile.datingAge)
          : '',
      );
      setDatingLookingFor(profile.datingLookingFor || '');
      setGender(profile.gender || 'unspecified');
      setAgeGroup(profile.ageGroup || '18-21');
    }
  }, [profile, detectedCity]);

  if (!open) return null;

  const toggleTopic = (topic: string) => {
    setTopics((prev) => {
      if (prev.includes(topic)) return prev.filter((t) => t !== topic);
      if (prev.length >= VALIDATION_LIMITS.maxTopics) return prev;
      return [...prev, topic];
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    setSaveError('');
    try {
      const parsedAge = datingAge.trim() ? Number(datingAge) : undefined;
      if (datingActive && (!Number.isInteger(parsedAge) || (parsedAge as number) < 18 || (parsedAge as number) > 99)) {
        setSaveError('נא להזין גיל מפורש (18–99) כדי להפעיל כרטיס היכרויות.');
        return;
      }
      const result = await onSaveProfile({
        displayName: displayName.trim().slice(0, VALIDATION_LIMITS.displayNameMax) || 'חבר chatfxp',
        handle: sanitizeHandle(handle, 'chatfxp_member'),
        avatarUrl: avatarUrl.trim().slice(0, VALIDATION_LIMITS.avatarUrlMax),
        bio: bio.trim().slice(0, VALIDATION_LIMITS.bioMax),
        city: city.slice(0, VALIDATION_LIMITS.cityMax),
        topics: topics.slice(0, VALIDATION_LIMITS.maxTopics),
        datingActive,
        ...(typeof parsedAge === 'number' && Number.isInteger(parsedAge) && parsedAge >= 18 && parsedAge <= 99
          ? { datingAge: parsedAge }
          : { datingAge: 0 }),
        datingLookingFor: datingLookingFor.trim().slice(0, 80),
        gender,
        ageGroup,
      });
      if (!result.ok) {
        setSaveError(result.error || 'לא ניתן היה לשמור את השינויים.');
        return;
      }
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      dir="rtl"
      onClick={onClose}
      className="fixed inset-0 z-[120] bg-black/50 flex items-end sm:items-center justify-center pt-16 sm:pt-8 pb-0 sm:pb-4 px-0 sm:px-4"
      role="dialog"
      aria-modal="true"
      aria-label="פרופיל אישי והגדרות chatfxp.com"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 rounded-t-[24px] sm:rounded-[20px] max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-[0_24px_64px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.6)]"
      >
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-neutral-200/70 dark:border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-white/[0.08] overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setTab('profile')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
                tab === 'profile'
                  ? 'bg-white dark:bg-[#2c2c2e] text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              פרופיל ואווטאר
            </button>
            <button
              type="button"
              onClick={() => setTab('banner')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
                tab === 'banner'
                  ? 'bg-white dark:bg-[#2c2c2e] text-[#0f5e43] dark:text-emerald-400 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              באנר וחיתוך
            </button>
            <button
              type="button"
              onClick={() => setTab('external')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
                tab === 'external'
                  ? 'bg-white dark:bg-[#2c2c2e] text-amber-700 dark:text-amber-300 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              איך אחרים רואים אותי
            </button>
            {currentUid && (
              <button
                type="button"
                onClick={() => setTab('privacy')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
                  tab === 'privacy'
                    ? 'bg-white dark:bg-[#2c2c2e] text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                הנתונים והפרטיות שלי
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab('youtube')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
                tab === 'youtube'
                  ? 'bg-white dark:bg-[#2c2c2e] text-rose-600 dark:text-rose-400 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Youtube className="w-3.5 h-3.5" />
              YouTube ופודקאסטים
            </button>
            <button
              type="button"
              onClick={() => setTab('cloudflare')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
                tab === 'cloudflare'
                  ? 'bg-white dark:bg-[#2c2c2e] text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              Cloudflare Workers
            </button>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {canOpenGovernance && onOpenGovernance && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGovernance();
                }}
                className="h-8 px-3 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-all duration-150 active:scale-[0.98]"
              >
                <Crown className="w-3.5 h-3.5" />
                לוח ממשל
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="סגור"
              className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/80 dark:hover:bg-white/15 flex items-center justify-center transition-all duration-150 active:scale-[0.98]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === 'profile' ? (
            <form onSubmit={handleSave} className="space-y-5">
              {/* 1-Click Quick Setup Starter Bundles */}
              <div className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-900/60 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200 inline-flex items-center gap-1.5">
                    <Wand2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>הגדרה מהירה בלחיצה — ממלא אווטאר, לוגו, באנר וציטוט</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('banner')}
                    className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline inline-flex items-center gap-1"
                  >
                    <ImageIcon className="w-3 h-3" />
                    <span>העלה באנר מותאם אישית</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {QUICK_SETUP_PRESETS.map((bundle) => {
                    const logo = getLogoPresetById(bundle.logoId);
                    return (
                      <button
                        key={bundle.id}
                        type="button"
                        onClick={() => {
                          if (bundle.avatarUrl) setAvatarUrl(bundle.avatarUrl);
                          setTopics(bundle.topics);
                          updateBranding({
                            logoId: bundle.logoId,
                            quote: bundle.quote,
                            bannerUrl: bundle.bannerUrl,
                            bannerFitMode: 'cover',
                          });
                        }}
                        className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-right transition-colors space-y-0.5"
                      >
                        <div className="text-xs font-bold text-slate-900 dark:text-white inline-flex items-center gap-1">
                          <span>{logo.emoji}</span>
                          <span className="truncate">{bundle.titleHe}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {bundle.subtitleHe}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Avatar Enrichment Studio + Streak/Karma Summary */}
              <div className="space-y-4 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <UserAvatar src={avatarUrl} name={displayName || 'חבר'} size="lg" />
                    <div className="space-y-0.5">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        סטודיו אווטארים — בחר דמות לפרופיל המרכזי
                      </div>
                      {userEmail && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                          כניסה מאוחדת בגוגל · {userEmail}
                        </div>
                      )}
                    </div>
                  </div>

                  {(streakDays !== undefined || karmaPoints !== undefined) && (
                    <div className="flex items-center gap-4 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs shrink-0">
                      {streakDays !== undefined && (
                        <div className="flex items-center gap-1.5">
                          <Flame className="w-4 h-4 text-amber-500 fill-amber-400/40" />
                          <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                            {streakDays}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">ימי רצף</span>
                        </div>
                      )}
                      {streakDays !== undefined && karmaPoints !== undefined && (
                        <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">|</span>
                      )}
                      {karmaPoints !== undefined && (
                        <div className="flex items-center gap-1.5">
                          <Award className="w-4 h-4 text-indigo-500" />
                          <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                            {karmaPoints}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">קארמה</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Built-in 16 Illustrated SVG Avatars + Custom Square Image Upload */}
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5">
                  <AvatarPicker
                    value={avatarUrl}
                    userName={displayName || 'חבר'}
                    googlePhotoUrl={googlePhotoUrl}
                    onChange={setAvatarUrl}
                    compact
                  />
                </div>

                {/* Avatar Category Switcher */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
                    {(
                      [
                        { id: 'creative', label: 'אמנות וגיימינג' },
                        { id: 'portrait', label: 'דיוקנאות קהילה' },
                        { id: 'illustrated', label: 'אייקונים מאוירים' },
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setAvatarSetTab(cat.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                          avatarSetTab === cat.id
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Avatar Grid */}
                {avatarSetTab === 'illustrated' ? (
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                    {ILLUSTRATED_AVATARS.map((av) => {
                      const selected = avatarUrl === av.url;
                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => setAvatarUrl(av.url)}
                          title={av.label}
                          className={`flex flex-col items-center gap-1 p-2 rounded-xl border transition-colors ${
                            selected
                              ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                              : 'border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <UserAvatar src={av.url} name={av.label} size="sm" />
                          <span className="text-[10px] text-slate-600 dark:text-slate-400 truncate max-w-full">
                            {av.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {ENRICHED_AVATARS.filter((av) => av.group === avatarSetTab).map((av) => {
                      const selected = avatarUrl === av.url;
                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => setAvatarUrl(av.url)}
                          title={av.label}
                          className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-colors ${
                            selected
                              ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                              : 'border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <UserAvatar src={av.url} name={av.label} size="md" />
                          <span className="text-[10px] text-slate-600 dark:text-slate-400 truncate max-w-full">
                            {av.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    שם תצוגה
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.displayNameMax}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    <span>כינוי ייחודי (@handle)</span>
                    <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="w-3 h-3" />
                      נעול ומוגן מגניבה
                    </span>
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    maxLength={VALIDATION_LIMITS.handleMax}
                    value={handle}
                    onChange={(e) => {
                      setHandle(e.target.value);
                      if (saveError) setSaveError('');
                    }}
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-slate-100"
                  />
                  {saveError && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                      {saveError}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  מין (נדרש לכניסה למתחם בנות בלבד)
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as MemberGender)}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="unspecified">לא צוין</option>
                  <option value="female">נקבה (מאפשר גישה לבנות בלבד)</option>
                  <option value="male">זכר</option>
                  <option value="other">אחר</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  על עצמי (מוצג בכל תת-הדומיינים)
                </label>
                <textarea
                  rows={2}
                  maxLength={VALIDATION_LIMITS.bioMax}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              {/* Preloaded Logos / Emblems & Preloaded Quotes */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-3">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>לוגו / סמל זהות בפרופיל</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PRELOADED_PROFILE_LOGOS.map((logo) => {
                      const selected = branding.logoId === logo.id;
                      return (
                        <button
                          key={logo.id}
                          type="button"
                          onClick={() => updateBranding({ logoId: logo.id })}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium border inline-flex items-center gap-1 transition-colors ${
                            selected
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-400'
                          }`}
                        >
                          <span>{logo.emoji}</span>
                          <span>{logo.labelHe}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
                    <Quote className="w-3.5 h-3.5 text-amber-500" />
                    <span>ציטוט פרופיל (בחר מוכן או הקלד)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={branding.quote}
                    onChange={(e) => updateBranding({ quote: e.target.value })}
                    placeholder="משפט פתיחה אישי שמופיע בפרופיל הציבורי שלך..."
                    className="w-full h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {PRELOADED_QUOTES.slice(0, 6).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => updateBranding({ quote: q })}
                        className={`px-2.5 py-1 rounded-lg text-[11px] whitespace-nowrap shrink-0 border transition-colors ${
                          branding.quote === q
                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-amber-900 dark:text-amber-200 font-semibold'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-300'
                        }`}
                      >
                        {q.slice(0, 38)}…
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  עיר, יישוב או מדינה (בישראל ובכל העולם)
                </label>
                <GlobalLocationPicker
                  value={city}
                  gpsBusy={gpsBusy}
                  onRequestGps={onRequestGps}
                  onChange={(nextCity, preset) => {
                    setCity(nextCity);
                    if (preset) selectLocationPreset(preset);
                  }}
                />
              </div>

              {/* Birthday & Personalized Occasion Notification Settings */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                    <Cake className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <span>תאריך לידה (לברכת יום הולדת אישית בפורטל)</span>
                  </label>
                  <input
                    type="date"
                    dir="ltr"
                    value={birthday}
                    onChange={(e) => onBirthdayChange?.(e.target.value)}
                    className="h-9 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>
                {onPreviewOccasion && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                    <span>תצוגה מקדימה לברכה המרכזית:</span>
                    {(
                      [
                        { id: 'birthday', label: 'יום הולדת' },
                        { id: 'shabbat', label: 'שבת שלום' },
                        { id: 'holiday', label: 'חג שמח' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onPreviewOccasion(item.id);
                          onClose();
                        }}
                        className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400 transition-colors"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Topics selector */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  תחומי עניין משותפים לחברים (עד 8)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {TOPIC_SUGGESTIONS.map((topic) => {
                    const selected = topics.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => toggleTopic(topic)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          selected
                            ? 'bg-[#0f5e43] border-[#0f5e43] text-white'
                            : 'bg-white dark:bg-[#0f261e] border-[#d5e2d2] dark:border-emerald-900/50 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {topic}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dating Subsite Opt-in */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      הצג אותי במתחם ההיכרויות
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      מאפשר לחברים באזור שלך למצוא אותך לפי קרבת מיקום ותחומי עניין
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={datingActive}
                    onChange={(e) => setDatingActive(e.target.checked)}
                    className="w-5 h-5 rounded border-emerald-300 dark:border-emerald-700 text-[#0f5e43] focus:ring-emerald-500 accent-[#0f5e43]"
                  />
                </label>

                {datingActive && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        גיל
                      </label>
                      <input
                        type="number"
                        min={18}
                        max={99}
                        value={datingAge}
                        onChange={(e) => setDatingAge(e.target.value)}
                        placeholder="18+"
                        className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        מה אני מחפש/ת?
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={datingLookingFor}
                        onChange={(e) => setDatingLookingFor(e.target.value)}
                        className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-neutral-200/70 dark:border-white/10 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-all duration-150 active:scale-[0.98]"
                >
                  <LogOut className="w-4 h-4" />
                  התנתק מהחשבון
                </button>

                <div className="flex items-center gap-2">
                  {savedNotice && (
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                      נשמר בהצלחה
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setTab('external')}
                    className="h-9 px-3.5 rounded-full bg-neutral-100 dark:bg-white/10 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/80 dark:hover:bg-white/15 text-xs font-medium inline-flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>תצוגה חיצונית</span>
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="h-9 px-5 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] disabled:opacity-60 text-white text-xs font-medium transition-all duration-150 active:scale-[0.98]"
                  >
                    {saving ? 'שומר...' : 'שמור שינויים'}
                  </button>
                </div>
              </div>
            </form>
          ) : tab === 'banner' ? (
            <div className="space-y-4">
              <BannerUploadCropper
                currentBannerUrl={branding.bannerUrl}
                currentFitMode={branding.bannerFitMode}
                onApplyBanner={(bannerUrl, bannerFitMode) =>
                  updateBranding({ bannerUrl, bannerFitMode })
                }
                onResetDefault={() => updateBranding({ bannerUrl: '', bannerFitMode: 'cover' })}
                compact
              />
              <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setTab('external')}
                  className="h-9 px-4 rounded-xl bg-[#0f5e43] hover:bg-[#0c4d36] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>צפה איך הבאנר נראה מבחוץ</span>
                </button>
              </div>
            </div>
          ) : tab === 'external' ? (
            <ExternalProfilePreview
              profile={profile}
              displayNameOverride={displayName || profile?.displayName}
              handleOverride={handle || profile?.handle}
              avatarUrlOverride={avatarUrl || profile?.avatarUrl}
              bioOverride={bio || profile?.bio}
              cityOverride={city || profile?.city || detectedCity}
              topicsOverride={topics.length > 0 ? topics : profile?.topics}
              branding={branding}
              actualRole={currentRole}
              streakDays={streakDays}
              karmaPoints={karmaPoints}
              onExitExternalView={() => setTab('profile')}
            />
          ) : tab === 'privacy' && currentUid ? (
            <MyDataPrivacyPanel
              currentUid={currentUid}
              userEmail={userEmail}
              profile={profile}
              currentRole={currentRole}
              consent={privacyConsent}
              onUpdateConsent={async (next) => {
                if (onUpdateConsent) await onUpdateConsent(next);
              }}
              onSwitchToProfileEdit={() => setTab('profile')}
              onAccountDeleted={() => {
                onClose();
                onAccountDeleted?.();
              }}
            />
          ) : tab === 'youtube' ? (
            <YouTubePodcastTab
              onShareToForum={(ep) => {
                onShareYoutubeToForum(ep);
                onClose();
              }}
              onShareToChat={(ep) => {
                onShareYoutubeToChat(ep);
                onClose();
              }}
            />
          ) : (
            <CloudflareDomainsPanel onDomainsChanged={onDomainsChanged} />
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
