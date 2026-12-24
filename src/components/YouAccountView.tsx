import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Ban,
  Bookmark,
  Check,
  ChevronLeft,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Flame,
  Globe,
  Headphones,
  Heart,
  Image as ImageIcon,
  KeyRound,
  LogIn,
  LogOut,
  MapPin,
  MessageCircle,
  Moon,
  Palette,
  Plus,
  Quote,
  Radio,
  Share2,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Trees,
  User as UserIcon,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import type { PortalUserRecord } from '../services/userProfileService';
import { AMBIANCE_THEMES, type AmbianceThemeId } from '../config/ambianceThemes';
import {
  GLOBAL_TRAVEL_ZONES,
  PORTAL_INTERESTS,
  getGlobalTravelZone,
  type GlobalTravelZoneId,
} from '../config/interestsAndTravel';
import { PORTAL_HUBS } from '../config/portalHubs';
import { SUBSITES, type PortalPost, type PublicProfile, type UserRoleTier } from '../types/portal';
import type { UserProfileTraditionSettings } from '../types/portalSuite';
import { formatHebrewTimeAgo } from '../utils/formatters';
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
import { DailyPasukAndRabbiCard, TraditionLevelSelector } from './DailyPasukAndRabbiCard';
import { ExternalProfilePreview } from './ExternalProfilePreview';
import { UserAvatar } from './PortalLogo';
import { YouSocialCircleSection } from './YouSocialCircleSection';
import tropicalCoverImg from '../assets/images/tropical_profile_cover_1797340555725.webp';

export type ProfileMainTab =
  | 'overview'
  | 'setup'
  | 'external'
  | 'circle'
  | 'posts'
  | 'upvotes'
  | 'saved'
  | 'settings';
export type ProfileSettingsSection = 'account' | 'profile' | 'content' | 'privacy' | 'preferences';

interface ProfilePrefsState {
  onlineStatus: boolean;
  showFollowers: boolean;
  curateVisibility: 'all' | 'community' | 'private';
  hideFromSearch: boolean;
  hideSensitive: boolean;
  coverVariant: 'tropical' | 'emerald' | 'gold' | 'midnight';
}

const PREFS_STORAGE_KEY = 'chatfxp-profile-social-prefs-v1';
const STATUS_STORAGE_KEY = 'chatfxp-profile-live-status-v1';

const DEFAULT_PREFS: ProfilePrefsState = {
  onlineStatus: true,
  showFollowers: true,
  curateVisibility: 'all',
  hideFromSearch: false,
  hideSensitive: true,
  coverVariant: 'tropical',
};

function loadProfilePrefs(): ProfilePrefsState {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<ProfilePrefsState>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

interface YouAccountViewProps {
  isSignedIn: boolean;
  signingIn: boolean;
  authMethodLabel?: string;
  userEmail: string | null;
  profile: PublicProfile | null;
  actualRole: UserRoleTier;
  canOpenGovernance: boolean;
  detectedCity: string;
  streakDays: number;
  karmaPoints: number;
  myPostsCount: number;
  savedCount: number;
  theme: 'light' | 'dark';
  ambianceId: AmbianceThemeId;
  cookieDomainLabel: string;
  jungleAudioOn?: boolean;
  crittersVisible?: boolean;
  ambientWindowEnabled?: boolean;
  travelZoneId?: GlobalTravelZoneId;
  initialSection?: ProfileMainTab;
  initialSettingsSection?: ProfileSettingsSection;
  myPosts?: PortalPost[];
  savedPosts?: PortalPost[];
  upvotedPosts?: PortalPost[];
  pinnedInterests?: string[];
  blockedTags?: string[];
  onTogglePinInterest?: (interestId: string) => void;
  onToggleBlockPolitical?: () => void;
  onRemoveBlockedTag?: (tag: string) => void;
  onSelectTravelZone?: (zoneId: GlobalTravelZoneId) => void;
  onOpenPost?: (post: PortalPost) => void;
  onOpenNewPost?: () => void;
  onShareProfile?: () => void;
  onToggleJungleAudio?: () => void;
  onToggleCritters?: () => void;
  onToggleAmbientWindow?: () => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onOpenEditProfile: () => void;
  onOpenPrivacyData: () => void;
  onOpenMyPosts: () => void;
  onOpenPersonalSpace: () => void;
  onOpenMediaDock: () => void;
  onOpenGovernance: () => void;
  onToggleTheme: () => void;
  onSelectAmbiance: (id: AmbianceThemeId) => void;
  communityMembers?: PublicProfile[];
  onOpenProfilePeek?: (profile: PublicProfile) => void;
  onStartDirectChat?: (uid: string, displayName: string, prompt?: string) => void;
  onSendFlowerXp?: (displayName: string) => void;
  onFeedAnimal?: () => void;
  traditionSettings?: UserProfileTraditionSettings;
  onChangeTraditionSettings?: (next: UserProfileTraditionSettings) => void;
  userProfileRecord?: PortalUserRecord | null;
  onUpdateUserProfileRecord?: (patch: Partial<PortalUserRecord>) => Promise<void> | void;
  onDeleteAccount?: () => Promise<void> | void;
  onReplayOnboardingTour?: () => void;
}

const ROLE_LABELS_HE: Record<UserRoleTier, string> = {
  founder: 'מייסד הפורטל',
  admin: 'מנהל ראשי',
  sub_admin: 'מנהל מתחם',
  system_user: 'עורך מערכת',
  user: 'חבר קהילה',
};

const LIVE_STATUS_OPTIONS = [
  'בישראל · זמין לדיונים והמלצות',
  'בבנגקוק · פנוי למפגש',
  'בקופנגן / קוסמוי',
  'באירופה · טיול סופ״ש',
  'ביפן ואסיה',
  'בחדר אוזניות · בואו לדבר',
] as const;

const COVER_STYLES: Record<ProfilePrefsState['coverVariant'], { labelHe: string; className: string }> = {
  tropical: { labelHe: 'ג׳ונגל טרופי', className: 'bg-[#071310]' },
  emerald: { labelHe: 'אזמרגד עמוק', className: 'bg-gradient-to-l from-[#06281c] via-[#0f5e43] to-[#1a7a59]' },
  gold: { labelHe: 'שקיעה מוזהבת', className: 'bg-gradient-to-l from-[#3c2708] via-[#8c621b] to-[#c79236]' },
  midnight: { labelHe: 'לילה גלובלי', className: 'bg-gradient-to-l from-[#091526] via-[#0f2942] to-[#0f5e43]' },
};

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
        checked ? 'bg-[#0f5e43] dark:bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-sm transition-transform ${
          checked ? '-translate-x-5.5' : '-translate-x-1'
        }`}
      />
    </button>
  );
}

/**
 * Social Profile & Settings Studio taking the best ergonomics from Facebook (Cover + Tabs + Intro),
 * Reddit (Curate Profile + Achievements + Clean Settings Tabs), and 9GAG (Upvotes/Saved + Privacy & Tags),
 * crafted natively in Tropical Emerald & Warm Gold Hebrew RTL.
 */
export function YouAccountView({
  isSignedIn,
  signingIn,
  authMethodLabel = 'Google SSO',
  userEmail,
  profile,
  actualRole,
  canOpenGovernance,
  detectedCity,
  streakDays,
  karmaPoints,
  myPostsCount,
  savedCount,
  theme,
  ambianceId,
  jungleAudioOn = false,
  crittersVisible = true,
  ambientWindowEnabled = true,
  travelZoneId = 'israel',
  initialSection = 'overview',
  initialSettingsSection = 'profile',
  myPosts = [],
  savedPosts = [],
  upvotedPosts = [],
  pinnedInterests = [],
  blockedTags = [],
  onTogglePinInterest,
  onToggleBlockPolitical,
  onRemoveBlockedTag,
  onSelectTravelZone,
  onOpenPost,
  onOpenNewPost,
  onShareProfile,
  onToggleJungleAudio,
  onToggleCritters,
  onToggleAmbientWindow,
  onSignInGoogle,
  onSignOut,
  onOpenEditProfile,
  onOpenPrivacyData,
  traditionSettings,
  onChangeTraditionSettings,
  onOpenMyPosts,
  onOpenPersonalSpace,
  onOpenMediaDock,
  onOpenGovernance,
  onToggleTheme,
  onSelectAmbiance,
  communityMembers = [],
  onOpenProfilePeek,
  onStartDirectChat,
  onSendFlowerXp,
  onFeedAnimal,
  userProfileRecord,
  onUpdateUserProfileRecord,
  onDeleteAccount,
  onReplayOnboardingTour,
}: YouAccountViewProps) {
  const [activeTab, setActiveTab] = useState<ProfileMainTab>(initialSection);
  const [settingsTab, setSettingsTab] = useState<ProfileSettingsSection>(initialSettingsSection);
  const [prefs, setPrefs] = useState<ProfilePrefsState>(loadProfilePrefs);
  const [branding, setBranding] = useState<UserProfileBranding>(() => loadProfileBranding(profile?.uid));
  const [setupSavedNotice, setSetupSavedNotice] = useState<string>('');
  const [altNicknameDraft, setAltNicknameDraft] = useState<string>(userProfileRecord?.alt_nickname || '');
  const [accountSavedMsg, setAccountSavedMsg] = useState<string>('');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STATUS_STORAGE_KEY) || LIVE_STATUS_OPTIONS[0];
    } catch {
      return LIVE_STATUS_OPTIONS[0];
    }
  });

  useEffect(() => {
    setAltNicknameDraft(userProfileRecord?.alt_nickname || '');
  }, [userProfileRecord?.alt_nickname]);

  useEffect(() => {
    setBranding(loadProfileBranding(profile?.uid));
    return subscribeProfileBranding(profile?.uid, setBranding);
  }, [profile?.uid]);

  useEffect(() => {
    setActiveTab(initialSection);
  }, [initialSection]);

  useEffect(() => {
    setSettingsTab(initialSettingsSection);
  }, [initialSettingsSection]);

  const PROFILE_TAB_ORDER: readonly ProfileMainTab[] = useMemo(
    () => ['overview', 'setup', 'external', 'circle', 'posts', 'upvotes', 'saved', 'settings'],
    [],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        !!target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.key === 'Escape') {
        if (mobileNavOpen) {
          setMobileNavOpen(false);
          return;
        }
        if (deleteModalOpen) {
          setDeleteModalOpen(false);
          return;
        }
        if (isTyping && target) target.blur();
        return;
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey || deleteModalOpen) return;

      if (e.key === '[' || e.key === ']') {
        e.preventDefault();
        const idx = PROFILE_TAB_ORDER.indexOf(activeTab);
        const nextIdx =
          e.key === ']'
            ? (idx + 1) % PROFILE_TAB_ORDER.length
            : (idx - 1 + PROFILE_TAB_ORDER.length) % PROFILE_TAB_ORDER.length;
        setActiveTab(PROFILE_TAB_ORDER[nextIdx]);
        return;
      }

      const digit = Number(e.key);
      if (digit >= 1 && digit <= PROFILE_TAB_ORDER.length) {
        setActiveTab(PROFILE_TAB_ORDER[digit - 1]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, deleteModalOpen, mobileNavOpen, PROFILE_TAB_ORDER]);

  const activeZone = getGlobalTravelZone(travelZoneId);
  const isPoliticalBlocked = blockedTags.includes('פוליטיקה');
  const activeLogoPreset = getLogoPresetById(branding.logoId);

  const updateBranding = (patch: Partial<UserProfileBranding>, feedback?: string) => {
    const next = saveProfileBranding(profile?.uid, patch);
    setBranding(next);
    if (feedback) {
      setSetupSavedNotice(feedback);
      window.setTimeout(() => setSetupSavedNotice(''), 2200);
    }
  };

  const updatePref = <K extends keyof ProfilePrefsState>(key: K, value: ProfilePrefsState[K]) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      try {
        window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleSelectStatus = (next: string) => {
    setLiveStatus(next);
    try {
      window.localStorage.setItem(STATUS_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const cycleCoverVariant = () => {
    const order: ProfilePrefsState['coverVariant'][] = ['tropical', 'emerald', 'gold', 'midnight'];
    const idx = order.indexOf(prefs.coverVariant);
    updatePref('coverVariant', order[(idx + 1) % order.length]);
  };

  const achievements = useMemo(() => {
    const list: Array<{ id: string; titleHe: string; descHe: string; unlocked: boolean }> = [
      {
        id: 'streak',
        titleHe: `רצף ${Math.max(1, streakDays)} ימים`,
        descHe: 'נוכחות קבועה בקהילה',
        unlocked: streakDays >= 1,
      },
      {
        id: 'creator',
        titleHe: 'יוצר בקהילה',
        descHe: 'פרסם דיון או פוסט',
        unlocked: myPostsCount > 0,
      },
      {
        id: 'traveler',
        titleHe: `דרכון · ${activeZone.shortHe}`,
        descHe: 'מחובר לקהילות בעולם',
        unlocked: true,
      },
      {
        id: 'curator',
        titleHe: 'אוצר תוכן',
        descHe: 'נעץ תחומי עניין אישיים',
        unlocked: pinnedInterests.length > 0,
      },
    ];
    return list;
  }, [streakDays, myPostsCount, activeZone.shortHe, pinnedInterests.length]);

  const renderPostStream = (items: PortalPost[], emptyTitle: string, emptyHint: string) => {
    if (items.length === 0) {
      return (
        <div className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-[#e2e5dc] dark:border-[#1c352c] p-8 text-center space-y-2.5">
          <div className="text-sm font-bold text-slate-900 dark:text-white">{emptyTitle}</div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">{emptyHint}</p>
          {onOpenNewPost && (
            <button
              type="button"
              onClick={onOpenNewPost}
              className="mt-1 min-h-[38px] px-4 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>פרסם פוסט חדש</span>
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-2.5">
        {items.slice(0, 15).map((post) => {
          const hubCfg = SUBSITES.find((s) => s.id === post.subsite);
          return (
            <button
              key={post.id}
              type="button"
              onClick={() => onOpenPost?.(post)}
              className="w-full rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-[#e2e5dc] dark:border-[#1c352c] hover:border-[#0f5e43] dark:hover:border-emerald-400 p-4 text-right space-y-1.5 transition-colors shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-bold text-[#0f5e43] dark:text-emerald-400">
                    {hubCfg?.shortLabelHe || post.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{post.authorName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatHebrewTimeAgo(post.createdAt)}</span>
                </div>
                <span className="font-mono tabular-nums inline-flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-0.5">
                    <Heart className="w-3 h-3 text-[#c79236]" />
                    {post.likesCount}
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    <MessageCircle className="w-3 h-3" />
                    {post.commentsCount}
                  </span>
                </span>
              </div>
              <div className="text-sm font-bold text-slate-950 dark:text-white line-clamp-1">
                {post.title}
              </div>
              {post.body && (
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                  {post.body}
                </p>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <section dir="rtl" aria-label="פרופיל אישי והגדרות" className="space-y-4 pb-24">
      {/* ── FACEBOOK-INSPIRED HERO COVER + OVERLAPPING AVATAR + TABS ── */}
      <div className="rounded-3xl bg-white/95 dark:bg-[#0d1e19]/95 border border-[#e2e5dc] dark:border-[#1c352c] overflow-hidden shadow-sm">
        {/* Cover Banner */}
        <div className={`relative h-36 sm:h-48 w-full overflow-hidden ${COVER_STYLES[prefs.coverVariant].className}`}>
          {branding.bannerUrl ? (
            <img
              src={branding.bannerUrl}
              alt="באנר הפרופיל האישי"
              className={`w-full h-full ${branding.bannerFitMode === 'fit' ? 'object-contain' : 'object-cover'} opacity-95`}
            />
          ) : (
            prefs.coverVariant === 'tropical' && (
              <img
                src={tropicalCoverImg}
                alt="תמונת נושא פרופיל"
                className="w-full h-full object-cover opacity-90"
              />
            )
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#06140f]/80 via-[#06140f]/20 to-transparent" />

          {/* Chosen Logo Emblem Badge */}
          <button
            type="button"
            onClick={() => setActiveTab('setup')}
            title="שנה לוגו או סמל אישי"
            className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-black/50 hover:bg-black/70 backdrop-blur-md text-white text-xs font-bold border border-white/15 transition-colors"
          >
            <span className="text-sm">{activeLogoPreset.emoji}</span>
            <span>{activeLogoPreset.labelHe}</span>
          </button>

          {/* Cover Action Buttons */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('setup')}
              className="h-8 px-3 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 backdrop-blur-md text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>העלה / חתוך באנר</span>
            </button>
            <button
              type="button"
              onClick={cycleCoverVariant}
              className="h-8 px-2.5 rounded-xl bg-black/45 hover:bg-black/65 backdrop-blur-md text-white text-xs font-semibold hidden sm:inline-flex items-center gap-1.5 transition-colors"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>{COVER_STYLES[prefs.coverVariant].labelHe}</span>
            </button>
          </div>

          <div className="absolute bottom-3 left-4 hidden sm:flex items-center gap-2 text-xs text-emerald-100/95">
            <Radio className="w-3.5 h-3.5 text-[#e2b35b]" />
            <span>{liveStatus}</span>
          </div>
        </div>

        {/* Overlapping Avatar + Identity + Facebook-style Primary CTA Cluster */}
        <div className="px-5 pt-0 pb-4">
          {isSignedIn && profile ? (
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 -mt-10 sm:-mt-12 relative z-10">
              <div className="flex items-end gap-4 min-w-0">
                <div className="relative shrink-0">
                  <div className="ring-4 ring-white dark:ring-[#0d1e19] rounded-full bg-white dark:bg-[#0d1e19]">
                    <UserAvatar src={profile.avatarUrl} name={profile.displayName} size="lg" />
                  </div>
                  {prefs.onlineStatus && (
                    <span
                      title="מחובר עכשיו"
                      className="absolute bottom-1 right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0d1e19]"
                    />
                  )}
                </div>

                <div className="min-w-0 pt-10 sm:pt-12 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white truncate">
                      {profile.displayName}
                    </h1>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg theme-gold-soft">
                      {ROLE_LABELS_HE[actualRole]}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-600 dark:text-slate-300">
                    <span dir="ltr" className="font-mono font-semibold text-[#0f5e43] dark:text-emerald-400">
                      @{profile.handle}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#c79236]" />
                      <span>{profile.city || detectedCity}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Globe className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
                      <span>דרכון: {activeZone.shortHe}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab(activeTab === 'external' ? 'overview' : 'external')}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    activeTab === 'external'
                      ? 'bg-[#0f5e43] text-white'
                      : 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-300/70 dark:border-amber-700/60 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{activeTab === 'external' ? 'חזור למצב עריכה' : 'איך אחרים רואים אותי'}</span>
                </button>
                {onOpenNewPost && (
                  <button
                    type="button"
                    onClick={onOpenNewPost}
                    className="min-h-[40px] px-4 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    <span>פרסום חדש</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenEditProfile}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#eff3ee] dark:bg-[#132922] hover:bg-[#e3ebe1] dark:hover:bg-[#19352c] text-slate-900 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>ערוך פרופיל</span>
                </button>
                {onShareProfile && (
                  <button
                    type="button"
                    onClick={onShareProfile}
                    className="min-h-[40px] px-3 rounded-xl border border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-200 hover:border-[#0f5e43] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>שתף</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="py-6 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl theme-accent-soft mx-auto flex items-center justify-center">
                <UserIcon className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h1 className="font-display text-lg sm:text-xl font-bold text-slate-950 dark:text-white">
                  חשבון אחד לכל פורטל chatfxp · ישראל והעולם
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                  התחבר עם Google או קוד חד-פעמי לאימייל כדי לנהל פרופיל אישי, לשמור פוסטים, לנעוץ תחומי עניין ולהצטרף לחדרי שיחה בכל {PORTAL_HUBS.length} המתחמים.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={onSignInGoogle}
                  className="min-h-[46px] px-6 rounded-xl theme-accent-btn text-sm font-bold inline-flex items-center gap-2 disabled:opacity-50"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{signingIn ? 'מתחבר...' : 'כניסה עם Google או קוד לאימייל (v3)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('external')}
                  className="min-h-[46px] px-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-300/70 dark:border-amber-700/60 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Eye className="w-4 h-4" />
                  <span>תצוגה חיצונית (איך אחרים רואים אותי)</span>
                </button>
              </div>
            </div>
          )}

          {profile?.bio && (
            <p className="mt-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed max-w-2xl">
              {profile.bio}
            </p>
          )}

          {branding.quote.trim() && (
            <div className="mt-2.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#f8f6ef] dark:bg-[#112620] border border-[#e5dec9] dark:border-[#1e3d33] text-xs font-medium text-slate-700 dark:text-slate-200">
              <Quote className="w-3.5 h-3.5 text-[#c79236] shrink-0" />
              <span>{branding.quote}</span>
            </div>
          )}
        </div>

        {/* Facebook / Reddit / 9GAG Horizontal Profile Tabs + Mobile Slide-Out Drawer Trigger */}
        <div className="px-4 border-t border-[#e2e5dc] dark:border-[#1c352c] flex items-center gap-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="פתח תפריט ניווט פרופיל"
            className="sm:hidden min-h-[34px] px-2.5 ml-1 rounded-xl bg-[#eff3ee] dark:bg-[#132922] text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
            <span>מדורים</span>
          </button>
          {(
            [
              { id: 'overview', label: 'סקירה', count: null },
              { id: 'setup', label: 'הגדרה מהירה ובאנר', count: null },
              { id: 'external', label: 'איך אחרים רואים אותי', count: null },
              { id: 'circle', label: 'חברים, פרחים ו-3D', count: null },
              { id: 'posts', label: 'פוסטים שלי', count: myPostsCount },
              { id: 'upvotes', label: 'הצבעות ואהבתי', count: upvotedPosts.length },
              { id: 'saved', label: 'שמורים', count: savedCount },
              { id: 'settings', label: 'הגדרות ופרטיות', count: null },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative min-h-[46px] px-3.5 text-xs sm:text-[13px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-[#0f5e43] dark:text-emerald-400'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span className="font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded-md bg-[#eff3ee] dark:bg-[#132922]">
                    {tab.count}
                  </span>
                )}
                {active && (
                  <span className="absolute bottom-0 inset-x-2 h-[3px] rounded-t-full bg-[#0f5e43] dark:bg-emerald-400" />
                )}
              </button>
            );
          })}
          <span
            title="קיצורים: מקשי 1–8 או [ / ] למעבר בין לשוניות"
            className="hidden lg:inline-flex mr-auto text-[10px] font-mono text-slate-400 px-2 shrink-0"
          >
            [ / ] · 1-8
          </span>
        </div>
      </div>

      {/* Mobile Slide-Out Account Sections Drawer */}
      {mobileNavOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ניווט בפרופיל ובהגדרות"
          className="fixed inset-0 z-50 sm:hidden bg-black/50 flex justify-end"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            className="w-[84vw] max-w-[330px] h-full bg-white dark:bg-[#0b1b16] border-r border-[#e2e5dc] dark:border-[#1c352c] flex flex-col shadow-2xl"
          >
            <div className="px-4 py-3.5 border-b border-[#e2e5dc] dark:border-[#1c352c] flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-950 dark:text-white">
                אזור אישי ומדורים
              </h2>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="סגור תפריט"
                className="p-1.5 rounded-lg bg-[#eff3ee] dark:bg-[#132922] text-slate-700 dark:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              <div className="space-y-1">
                <div className="px-2 text-[11px] font-bold text-slate-400">לשוניות פרופיל</div>
                {(
                  [
                    { id: 'overview', label: 'סקירה', count: null },
                    { id: 'setup', label: 'הגדרה מהירה ובאנר', count: null },
                    { id: 'external', label: 'איך אחרים רואים אותי', count: null },
                    { id: 'circle', label: 'חברים, פרחים ו-3D', count: null },
                    { id: 'posts', label: 'פוסטים שלי', count: myPostsCount },
                    { id: 'upvotes', label: 'הצבעות ואהבתי', count: upvotedPosts.length },
                    { id: 'saved', label: 'שמורים', count: savedCount },
                    { id: 'settings', label: 'הגדרות ופרטיות', count: null },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full min-h-[42px] px-3 rounded-xl text-xs font-bold flex items-center justify-between transition-colors ${
                      activeTab === tab.id
                        ? 'bg-[#0f5e43] text-white'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-[#f2f4ef] dark:hover:bg-[#132922]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {typeof tab.count === 'number' && tab.count > 0 && (
                      <span
                        className={`font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded-md ${
                          activeTab === tab.id
                            ? 'bg-white/20 text-white'
                            : 'bg-[#eff3ee] dark:bg-[#132922]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="space-y-1 pt-2 border-t border-[#e2e5dc] dark:border-[#1c352c]">
                <div className="px-2 text-[11px] font-bold text-slate-400">הגדרות מהירות</div>
                {(
                  [
                    { id: 'account', label: 'חשבון וחיבור' },
                    { id: 'profile', label: 'פרופיל ותצוגה' },
                    { id: 'content', label: 'תוכן ותגיות' },
                    { id: 'privacy', label: 'פרטיות ובטיחות' },
                    { id: 'preferences', label: 'אווירה וג׳ונגל' },
                  ] as const
                ).map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      setActiveTab('settings');
                      setSettingsTab(sec.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center justify-between ${
                      activeTab === 'settings' && settingsTab === sec.id
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-[#0f5e43] dark:text-emerald-300'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-[#f2f4ef] dark:hover:bg-[#132922]'
                    }`}
                  >
                    <span>{sec.label}</span>
                    <ChevronLeft className="w-3.5 h-3.5 opacity-50" />
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ── EXTERNAL VISITOR PREVIEW ("HOW OTHERS SEE ME") FULL-WIDTH MODE ── */}
      {activeTab === 'external' ? (
        <ExternalProfilePreview
          profile={profile}
          branding={branding}
          actualRole={actualRole}
          liveStatus={liveStatus}
          travelZoneLabel={activeZone.shortHe}
          streakDays={streakDays}
          karmaPoints={karmaPoints}
          publicPosts={myPosts}
          onExitExternalView={() => setActiveTab('overview')}
          onCopyShareLink={onShareProfile}
          onOpenPost={onOpenPost}
        />
      ) : (
        /* ── TWO-COLUMN SOCIAL PROFILE WORKSPACE (MAIN + REDDIT/FB SIDE CARD) ── */
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_316px] gap-4 items-start">
          {/* MAIN CONTENT COLUMN */}
          <div className="space-y-4 min-w-0">
            {activeTab === 'setup' && (
              <div className="space-y-4">
                {setupSavedNotice && (
                  <div className="px-4 py-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-800 dark:text-emerald-200 inline-flex items-center gap-2">
                    <Check className="w-4 h-4" />
                    <span>{setupSavedNotice}</span>
                  </div>
                )}

                {/* 1-Click Starter Bundles */}
                <div className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-[#e2e5dc] dark:border-[#1c352c] p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <h2 className="text-sm font-extrabold text-slate-950 dark:text-white inline-flex items-center gap-1.5">
                        <Wand2 className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
                        <span>הגדרה מהירה ב-5 שניות (ערכות מוכנות)</span>
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        לחיצה אחת ממלאת לך באנר, לוגו אישי וציטוט פרופיל מוכן — ואפשר לערוך הכל בכל רגע.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={onOpenEditProfile}
                        className="h-8 px-3 rounded-xl bg-[#eff3ee] dark:bg-[#132922] text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-[#e1ebe0] transition-colors"
                      >
                        אווטארים וביו
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('external')}
                        className="h-8 px-3 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>תצוגה חיצונית</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {QUICK_SETUP_PRESETS.map((bundle) => {
                      const logo = getLogoPresetById(bundle.logoId);
                      const isActive =
                        branding.logoId === bundle.logoId && branding.bannerUrl === bundle.bannerUrl;
                      return (
                        <button
                          key={bundle.id}
                          type="button"
                          onClick={() =>
                            updateBranding(
                              {
                                bannerUrl: bundle.bannerUrl,
                                bannerFitMode: 'cover',
                                logoId: bundle.logoId,
                                quote: bundle.quote,
                              },
                              `ערכת "${bundle.titleHe}" הוחלה בהצלחה!`,
                            )
                          }
                          className={`group rounded-2xl border overflow-hidden text-right transition-all ${
                            isActive
                              ? 'border-[#0f5e43] dark:border-emerald-400 ring-2 ring-[#0f5e43]/25'
                              : 'border-[#e2e5dc] dark:border-[#1c352c] hover:border-[#c79236]'
                          }`}
                        >
                          <div className="relative h-16 w-full overflow-hidden bg-slate-900">
                            <img
                              src={bundle.bannerUrl}
                              alt={bundle.titleHe}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                            <span className="absolute bottom-1.5 right-2 text-xs font-extrabold text-white inline-flex items-center gap-1">
                              <span>{logo.emoji}</span>
                              <span>{bundle.titleHe}</span>
                            </span>
                          </div>
                          <div className="p-2.5 bg-[#fafaf7] dark:bg-[#0a1915] space-y-1">
                            <div className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-1">
                              {bundle.subtitleHe}
                            </div>
                            <div className="text-[10px] text-[#0f5e43] dark:text-emerald-400 font-semibold line-clamp-1">
                              ״{bundle.quote}״
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Banner Upload + Auto-Resizer (Fit / Crop) + Preloaded Gallery */}
                <div className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-[#e2e5dc] dark:border-[#1c352c] p-4 sm:p-5">
                  <BannerUploadCropper
                    currentBannerUrl={branding.bannerUrl}
                    currentFitMode={branding.bannerFitMode}
                    onApplyBanner={(bannerUrl, bannerFitMode) =>
                      updateBranding({ bannerUrl, bannerFitMode }, 'באנר הפרופיל עודכן בהצלחה!')
                    }
                    onResetDefault={() =>
                      updateBranding({ bannerUrl: '', bannerFitMode: 'cover' }, 'הבאנר אופס לברירת המחדל.')
                    }
                  />
                </div>

                {/* Preloaded Logos / Emblems Picker */}
                <div className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-[#e2e5dc] dark:border-[#1c352c] p-4 sm:p-5 space-y-3">
                  <div className="text-xs sm:text-sm font-extrabold text-slate-950 dark:text-white inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#c79236]" />
                    <span>בחר לוגו / תג זהות לפרופיל ({PRELOADED_PROFILE_LOGOS.length} סמלים מוכנים)</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {PRELOADED_PROFILE_LOGOS.map((logo) => {
                      const active = branding.logoId === logo.id;
                      return (
                        <button
                          key={logo.id}
                          type="button"
                          onClick={() => updateBranding({ logoId: logo.id }, `סמל "${logo.labelHe}" נבחר!`)}
                          className={`p-2.5 rounded-xl border text-right transition-all ${
                            active
                              ? 'border-[#0f5e43] dark:border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/40 ring-1 ring-[#0f5e43]/30'
                              : 'border-[#e2e5dc] dark:border-[#1c352c] bg-[#fafaf7] dark:bg-[#0a1915] hover:border-[#c79236]'
                          }`}
                        >
                          <div className="text-lg">{logo.emoji}</div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {logo.labelHe}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {logo.taglineHe}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Preloaded Quotes + Custom Quote Box */}
                <div className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-[#e2e5dc] dark:border-[#1c352c] p-4 sm:p-5 space-y-3">
                  <div className="text-xs sm:text-sm font-extrabold text-slate-950 dark:text-white inline-flex items-center gap-1.5">
                    <Quote className="w-4 h-4 text-[#c79236]" />
                    <span>ציטוט פרופיל — בחר מוכן או כתוב משלך</span>
                  </div>
                  <input
                    type="text"
                    maxLength={140}
                    value={branding.quote}
                    onChange={(e) => updateBranding({ quote: e.target.value })}
                    placeholder="כתוב משפט השראה או משפט פתיחה שיוצג למבקרים בפרופיל שלך..."
                    className="w-full h-10 px-3.5 rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43]"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {PRELOADED_QUOTES.map((q) => {
                      const active = branding.quote === q;
                      return (
                        <button
                          key={q}
                          type="button"
                          onClick={() => updateBranding({ quote: q }, 'הציטוט עודכן בפרופיל!')}
                          className={`px-3 py-2 rounded-xl border text-right text-[11px] leading-snug transition-colors ${
                            active
                              ? 'border-[#0f5e43] dark:border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/40 text-slate-900 dark:text-white font-bold'
                              : 'border-[#e2e5dc] dark:border-[#1c352c] text-slate-600 dark:text-slate-300 hover:border-[#c79236]'
                          }`}
                        >
                          {q}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          {activeTab === 'overview' && (
            <>
              {/* Live Presence & Quick Status Picker */}
              <div className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-[#e2e5dc] dark:border-[#1c352c] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
                    <span>איפה אתה עכשיו? (עדכון סטטוס מיידי)</span>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {prefs.curateVisibility === 'all'
                      ? 'מציג את כל הפעילות'
                      : prefs.curateVisibility === 'community'
                        ? 'גלוי לחברי קהילה'
                        : 'פרופיל מוסתר'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {LIVE_STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelectStatus(opt)}
                      className={`min-h-[34px] px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        liveStatus === opt
                          ? 'theme-accent-btn font-semibold'
                          : 'bg-[#f4f2eb] dark:bg-[#132922] text-slate-700 dark:text-slate-300 hover:bg-[#eae6da] dark:hover:bg-[#19352c]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Compact Social Circle & 3D Pet Bonds Summary */}
              <YouSocialCircleSection
                communityMembers={communityMembers}
                crittersVisible={crittersVisible}
                onOpenProfilePeek={onOpenProfilePeek}
                onStartDirectChat={onStartDirectChat}
                onSendFlowerXp={onSendFlowerXp}
                onFeedAnimal={onFeedAnimal}
                onToggleCritters={onToggleCritters}
                compactSummaryOnly
                onOpenFullCircleTab={() => setActiveTab('circle')}
              />

              {/* Activity Feed Preview */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    פעילות אחרונה שלך בקהילה
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('settings')}
                    className="text-xs font-semibold text-[#0f5e43] dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>נהל הגדרות ותצוגה</span>
                  </button>
                </div>
                {renderPostStream(
                  myPosts.length > 0 ? myPosts : upvotedPosts,
                  'עדיין אין פעילות פומבית להצגה',
                  'פרסם פוסט ראשון, הצבע לדיונים או שמור פוסטים מעניינים כדי לבנות את ציר הזמן האישי שלך.',
                )}
              </div>
            </>
          )}

          {activeTab === 'circle' && (
            <YouSocialCircleSection
              communityMembers={communityMembers}
              crittersVisible={crittersVisible}
              onOpenProfilePeek={onOpenProfilePeek}
              onStartDirectChat={onStartDirectChat}
              onSendFlowerXp={onSendFlowerXp}
              onFeedAnimal={onFeedAnimal}
              onToggleCritters={onToggleCritters}
            />
          )}

          {activeTab === 'posts' &&
            renderPostStream(
              myPosts,
              'עדיין לא פרסמת פוסטים',
              'שתף שאלה, חוויה מהטיול, תמונה או דיון מכל אחד מ-19 מתחמי הפורטל.',
            )}

          {activeTab === 'upvotes' &&
            renderPostStream(
              upvotedPosts,
              'עדיין לא סימנת אהבתי על פוסטים',
              'פוסטים שתפרגן להם בהצבעה או לייק יופיעו כאן אוטומטית.',
            )}

          {activeTab === 'saved' &&
            renderPostStream(
              savedPosts,
              'אין לך פוסטים שמורים עדיין',
              'לחץ על כפתור השמירה בכל פוסט כדי לשמור אותו לקריאה מאוחרת באוסף שלך.',
            )}

          {/* ── REDDIT + 9GAG + FACEBOOK INSPIRED SETTINGS CONSOLE ── */}
          {activeTab === 'settings' && (
            <div className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-[#e2e5dc] dark:border-[#1c352c] overflow-hidden shadow-2xs">
              {/* Settings Category Strip */}
              <div className="px-4 py-3 border-b border-[#e2e5dc] dark:border-[#1c352c] bg-[#f8f7f2] dark:bg-[#0a1915] flex items-center gap-1.5 overflow-x-auto">
                {(
                  [
                    { id: 'account', label: 'חשבון וחיבור' },
                    { id: 'profile', label: 'פרופיל ותצוגה' },
                    { id: 'content', label: 'תוכן ותגיות' },
                    { id: 'privacy', label: 'פרטיות ובטיחות' },
                    { id: 'preferences', label: 'אווירה וג׳ונגל' },
                  ] as const
                ).map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setSettingsTab(sec.id)}
                    className={`h-9 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                      settingsTab === sec.id
                        ? 'theme-accent-btn'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-[#132922]'
                    }`}
                  >
                    {sec.label}
                  </button>
                ))}
              </div>

              <div className="p-5 space-y-5">
                {settingsTab === 'account' && (
                  <div className="space-y-5">
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      פרטי חשבון ואבטחה
                    </div>
                    <div className="divide-y divide-[#e2e5dc] dark:divide-[#1c352c]">
                      <div className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            אימייל מחובר
                          </div>
                          <div dir="ltr" className="text-xs text-slate-500 dark:text-slate-400 font-mono text-right">
                            {userProfileRecord?.email || userEmail || 'אורח (לא מחובר)'}
                          </div>
                        </div>
                        <span className="text-xs font-bold px-2.5 py-1 rounded-lg theme-accent-soft inline-flex items-center gap-1">
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>{isSignedIn ? authMethodLabel : 'לא מחובר'}</span>
                        </span>
                      </div>

                      {isSignedIn && (
                        <>
                          <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                            <div className="rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] p-3">
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">שם מלא</div>
                              <div className="font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                                {userProfileRecord?.full_name || profile?.displayName || 'לא הוגדר'}
                              </div>
                            </div>
                            <div className="rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] p-3">
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">שם משתמש</div>
                              <div className="font-bold text-slate-900 dark:text-white mt-0.5 truncate" dir="ltr">
                                @{userProfileRecord?.username || profile?.handle || 'member'}
                              </div>
                            </div>
                            <div className="rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] p-3">
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">תאריך לידה</div>
                              <div className="font-bold text-slate-900 dark:text-white mt-0.5" dir="ltr">
                                {userProfileRecord?.dob || 'לא הוגדר'}
                              </div>
                            </div>
                          </div>

                          <div className="py-3.5 space-y-2.5">
                            <div className="flex items-center justify-between gap-3">
                              <div>
                                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                                  כינוי אנונימי לפרסום בדיונים רגישים
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                  פרסם בדיונים רגישים מבלי לחשוף את הפרופיל הראשי שלך
                                </div>
                              </div>
                              <ToggleSwitch
                                checked={Boolean(userProfileRecord?.use_alt_nickname_default)}
                                onChange={(next) => {
                                  void onUpdateUserProfileRecord?.({ use_alt_nickname_default: next });
                                  setAccountSavedMsg(
                                    next
                                      ? 'מצב פרסום אנונימי הוגדר כברירת מחדל.'
                                      : 'מצב פרסום רגיל הוגדר כברירת מחדל.',
                                  );
                                  window.setTimeout(() => setAccountSavedMsg(''), 2500);
                                }}
                                label="השתמש בכינוי האנונימי כברירת מחדל"
                              />
                            </div>

                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                maxLength={40}
                                value={altNicknameDraft}
                                onChange={(e) => setAltNicknameDraft(e.target.value)}
                                placeholder="כינוי אנונימי לפרסום בדיונים רגישים (למשל: צל_לילי_42)"
                                className="flex-1 h-10 px-3 rounded-xl bg-[#f8f7f2] dark:bg-[#071310] border border-[#e2e5dc] dark:border-[#1c352c] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43]"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  void onUpdateUserProfileRecord?.({
                                    alt_nickname: altNicknameDraft.trim().slice(0, 40),
                                  });
                                  setAccountSavedMsg('הכינוי האנונימי נשמר בחשבון.');
                                  window.setTimeout(() => setAccountSavedMsg(''), 2500);
                                }}
                                className="h-10 px-4 rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-bold shrink-0"
                              >
                                שמור כינוי
                              </button>
                            </div>
                            {accountSavedMsg && (
                              <div className="text-[11px] font-semibold text-[#0f5e43] dark:text-emerald-400">
                                {accountSavedMsg}
                              </div>
                            )}
                          </div>
                        </>
                      )}

                      <div className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            סנכרון אחוד בין כל המתחמים
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            חשבון, דואר והתראות משותפים לכל {PORTAL_HUBS.length} המתחמים
                          </div>
                        </div>
                        <span className="text-xs font-bold text-[#0f5e43] dark:text-emerald-400">פעיל</span>
                      </div>
                    </div>

                    {isSignedIn ? (
                      <div className="space-y-4 pt-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-3">
                            {onReplayOnboardingTour && (
                              <button
                                type="button"
                                onClick={onReplayOnboardingTour}
                                className="min-h-[36px] px-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-[#0f5e43] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-emerald-100/80 transition-colors"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>הפעל סיור היכרות</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={onOpenPrivacyData}
                              className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline"
                            >
                              ייצוא נתונים ומרכז הפרטיות
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={onSignOut}
                            className="min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-[#132922] text-slate-800 dark:text-slate-100 border border-[#dce3db] dark:border-[#244439] text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>התנתק מהחשבון</span>
                          </button>
                        </div>

                        {/* Authenticated-Only Account & Profile Deletion Danger Zone */}
                        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="text-xs font-extrabold text-rose-800 dark:text-rose-300 inline-flex items-center gap-1.5">
                              <AlertTriangle className="w-4 h-4 shrink-0" />
                              <span>מחיקת פרופיל וחשבון</span>
                            </div>
                            <p className="text-[11px] text-rose-700/90 dark:text-rose-300/80 leading-relaxed">
                              פעולה זו תמחק לצמיתות את הפרופיל, ההעדפות והחיבור שלך מ-chatfxp.com ואינה ניתנת לביטול.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteConfirmText('');
                              setDeleteModalOpen(true);
                            }}
                            className="min-h-[38px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>מחיקת פרופיל</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={onSignInGoogle}
                        className="min-h-[42px] px-5 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-2"
                      >
                        <LogIn className="w-4 h-4" />
                        <span>התחבר עם Google או קוד לאימייל</span>
                      </button>
                    )}

                    {/* Account Deletion Confirmation Modal */}
                    {deleteModalOpen && isSignedIn && (
                      <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="אישור מחיקת פרופיל וחשבון"
                        onClick={() => !deletingAccount && setDeleteModalOpen(false)}
                        className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
                      >
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0d1e19] border border-rose-200 dark:border-rose-900 shadow-2xl overflow-hidden"
                        >
                          <div className="px-5 py-4 bg-rose-600 text-white flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 font-bold text-sm">
                              <AlertTriangle className="w-4 h-4" />
                              <span>אישור מחיקת פרופיל וחשבון</span>
                            </div>
                            <button
                              type="button"
                              disabled={deletingAccount}
                              onClick={() => setDeleteModalOpen(false)}
                              aria-label="סגור"
                              className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 inline-flex items-center justify-center"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="p-5 space-y-4 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                            <p className="leading-relaxed">
                              האם אתה בטוח שברצונך למחוק את החשבון{' '}
                              <strong dir="ltr" className="font-mono">
                                {userProfileRecord?.email || userEmail || ''}
                              </strong>
                              ? כל פרטי הפרופיל, הכינוי האנונימי והנתונים השמורים יוסרו לצמיתות.
                            </p>

                            <div className="space-y-1.5">
                              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                                לאישור סופי הקלד את המילה <span className="text-rose-600">מחק</span>:
                              </label>
                              <input
                                type="text"
                                value={deleteConfirmText}
                                onChange={(e) => setDeleteConfirmText(e.target.value)}
                                placeholder="מחק"
                                className="w-full h-10 px-3 rounded-xl bg-[#f8f7f2] dark:bg-[#071310] border border-rose-300 dark:border-rose-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-rose-600"
                              />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-1">
                              <button
                                type="button"
                                disabled={deletingAccount}
                                onClick={() => setDeleteModalOpen(false)}
                                className="h-9 px-4 rounded-xl bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200 text-xs font-bold"
                              >
                                ביטול
                              </button>
                              <button
                                type="button"
                                disabled={deletingAccount || deleteConfirmText.trim() !== 'מחק'}
                                onClick={async () => {
                                  setDeletingAccount(true);
                                  try {
                                    if (onDeleteAccount) {
                                      await onDeleteAccount();
                                    } else {
                                      onOpenPrivacyData();
                                    }
                                    setDeleteModalOpen(false);
                                  } finally {
                                    setDeletingAccount(false);
                                  }
                                }}
                                className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{deletingAccount ? 'מוחק חשבון...' : 'מחק חשבון לצמיתות'}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {settingsTab === 'profile' && (
                  <div className="space-y-4">
                    <div className="text-xs font-bold text-slate-400">
                      כללי (עריכת זהות ונראות)
                    </div>
                    <div className="divide-y divide-[#e2e5dc] dark:divide-[#1c352c]">
                      <button
                        type="button"
                        onClick={onOpenEditProfile}
                        className="w-full py-3 flex items-center justify-between gap-3 text-right hover:opacity-80"
                      >
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            שם תצוגה, ביו, עיר ואווטאר
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            שינוי שם תצוגה אינו משנה את שם המשתמש הייחודי שלך
                          </div>
                        </div>
                        <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={onOpenPersonalSpace}
                        className="w-full py-3 flex items-center justify-between gap-3 text-right hover:opacity-80"
                      >
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            המרחב האישי שלי (פלייליסטים ותחביבים)
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            נהל מוזיקה מועדפת, סרטונים וכרטיס אישי
                          </div>
                        </div>
                        <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>

                      <div className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            אוצרות תוכן בפרופיל (מי רואה את הפעילות שלך)
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            שלוט בפוסטים והקהילות שמוצגים למבקרים בפרופיל
                          </div>
                        </div>
                        <select
                          value={prefs.curateVisibility}
                          onChange={(e) =>
                            updatePref(
                              'curateVisibility',
                              e.target.value as ProfilePrefsState['curateVisibility'],
                            )
                          }
                          className="h-9 px-2.5 rounded-xl bg-[#f8f7f2] dark:bg-[#071310] border border-[#e2e5dc] dark:border-[#1c352c] text-xs font-semibold text-slate-800 dark:text-slate-100"
                        >
                          <option value="all">הצג הכל</option>
                          <option value="community">חברי קהילה בלבד</option>
                          <option value="private">מוסתר</option>
                        </select>
                      </div>

                      <div className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            סטטוס מחובר (Online Status)
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            הצג נקודה ירוקה ליד האווטאר כשאתה פעיל באתר
                          </div>
                        </div>
                        <ToggleSwitch
                          checked={prefs.onlineStatus}
                          onChange={(v) => updatePref('onlineStatus', v)}
                          label="סטטוס מחובר"
                        />
                      </div>

                      <div className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            הצג סטטיסטיקות ומונה עוקבים
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            הצג קארמה, רצף ימים וכמות פרסומים בכרטיס הציבורי
                          </div>
                        </div>
                        <ToggleSwitch
                          checked={prefs.showFollowers}
                          onChange={(v) => updatePref('showFollowers', v)}
                          label="הצג סטטיסטיקות"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {settingsTab === 'content' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3 py-2 border-b border-[#e2e5dc] dark:border-[#1c352c]">
                      <div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">
                          סינון תוכן פוליטי בפיד
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          הסתר אוטומטית פוסטים ותגיות פוליטיקה מהפיד הראשי
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={isPoliticalBlocked}
                        onChange={() => onToggleBlockPolitical?.()}
                        label="סינון תוכן פוליטי"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 py-2 border-b border-[#e2e5dc] dark:border-[#1c352c]">
                      <div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">
                          טשטש תוכן רגיש (Sensitive Content)
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          הצג אזהרה לפני חשיפת מדיה שעלולה להיות רגישה
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={prefs.hideSensitive}
                        onChange={(v) => updatePref('hideSensitive', v)}
                        label="סינון תוכן רגיש"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        תחומי העניין הנעוצים שלי (לחץ להוספה/הסרה מתוך 25 תחומים)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {PORTAL_INTERESTS.map((item) => {
                          const pinned = pinnedInterests.includes(item.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => onTogglePinInterest?.(item.id)}
                              className={`min-h-[32px] px-2.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border transition-colors ${
                                pinned
                                  ? 'theme-accent-btn border-transparent'
                                  : 'bg-[#f8f7f2] dark:bg-[#0a1915] border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-200 hover:border-[#0f5e43]'
                              }`}
                            >
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: pinned ? '#e2b35b' : item.accentHex }}
                              />
                              <span>{item.labelHe}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {blockedTags.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-[#e2e5dc] dark:border-[#1c352c]">
                        <div className="text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1">
                          <Ban className="w-3.5 h-3.5 text-rose-500" />
                          <span>תגיות חסומות כרגע</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {blockedTags.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => onRemoveBlockedTag?.(tag)}
                              className="h-7 px-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <span>{tag}</span>
                              <span>×</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {settingsTab === 'privacy' && (
                  <div className="space-y-4">
                    <div className="rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          הנתונים שלי ב-chatfxp (ייצוא ומחיקה)
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          בקש עותק מסודר של כל הנתונים האישיים שלך או נהל הסכמות פרטיות
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenPrivacyData}
                        className="min-h-[38px] px-4 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>בקש את הנתונים שלי</span>
                      </button>
                    </div>

                    <div className="py-2 flex items-center justify-between gap-3 border-b border-[#e2e5dc] dark:border-[#1c352c]">
                      <div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">
                          הסתר את הפרופיל שלי ממנועי חיפוש
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          מונע אינדוקס של עמוד הפרופיל הציבורי בגוגל ומנועי חיפוש חיצוניים
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={prefs.hideFromSearch}
                        onChange={(v) => updatePref('hideFromSearch', v)}
                        label="הסתר ממנועי חיפוש"
                      />
                    </div>
                  </div>
                )}

                {settingsTab === 'preferences' && (
                  <div className="space-y-4">
                    {/* Profile-Controlled 3-Tier Tradition & Community Experience Mode */}
                    {traditionSettings && onChangeTraditionSettings && (
                      <div className="space-y-2 pb-4 border-b border-[#e2e5dc] dark:border-[#1c352c]">
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                          <span>מצב חוויה ומסורת בפורטל (Tradition Mode)</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          בחר את אופי הפיד, התראות זמני התפילה, קבוצות הלימוד והיכרויות שמתאים לך — ניתן לשנות בכל רגע.
                        </p>
                        <TraditionLevelSelector
                          settings={traditionSettings}
                          onChange={onChangeTraditionSettings}
                        />
                        {traditionSettings.traditionLevel !== 'secular' && (
                          <div className="pt-2">
                            <DailyPasukAndRabbiCard compact />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Global Travel Passport Default Zone */}
                    {onSelectTravelZone && (
                      <div className="space-y-2 pb-3 border-b border-[#e2e5dc] dark:border-[#1c352c]">
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
                          <span>יעד הדרכון הגלובלי המועדף שלך</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {GLOBAL_TRAVEL_ZONES.map((z) => (
                            <button
                              key={z.id}
                              type="button"
                              onClick={() => onSelectTravelZone(z.id)}
                              className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold text-right border transition-colors ${
                                z.id === travelZoneId
                                  ? 'theme-gold-btn border-transparent'
                                  : 'bg-[#f8f7f2] dark:bg-[#0a1915] border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              {z.labelHe}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Theme, Jungle Sound & Critters Toggles */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={onToggleTheme}
                        className="min-h-[38px] px-3.5 rounded-xl bg-[#f4f2eb] dark:bg-[#132922] text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5"
                      >
                        {theme === 'dark' ? (
                          <Sun className="w-3.5 h-3.5 text-[#e2b35b]" />
                        ) : (
                          <Moon className="w-3.5 h-3.5 text-[#0f5e43]" />
                        )}
                        <span>{theme === 'dark' ? 'עבור למצב יום' : 'עבור למצב לילה'}</span>
                      </button>

                      {onToggleJungleAudio && (
                        <button
                          type="button"
                          onClick={onToggleJungleAudio}
                          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                            jungleAudioOn
                              ? 'theme-accent-btn'
                              : 'bg-[#f4f2eb] dark:bg-[#132922] text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {jungleAudioOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                          <span>{jungleAudioOn ? 'צלילי ג׳ונגל פעילים' : 'הפעל צלילי ג׳ונגל'}</span>
                        </button>
                      )}

                      {onToggleCritters && (
                        <button
                          type="button"
                          onClick={onToggleCritters}
                          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                            crittersVisible
                              ? 'theme-gold-soft border border-[#c79236]/40'
                              : 'bg-[#f4f2eb] dark:bg-[#132922] text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <Trees className="w-3.5 h-3.5" />
                          <span>{crittersVisible ? 'חיות בשול: פעיל' : 'חיות בשול: מוסתר'}</span>
                        </button>
                      )}

                      {onToggleAmbientWindow && (
                        <button
                          type="button"
                          onClick={onToggleAmbientWindow}
                          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                            ambientWindowEnabled
                              ? 'theme-accent-btn'
                              : 'bg-[#f4f2eb] dark:bg-[#132922] text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{ambientWindowEnabled ? 'חלון אווירה חכם: פעיל' : 'חלון אווירה חכם: כבוי'}</span>
                        </button>
                      )}
                    </div>

                    {/* Color Palette Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {AMBIANCE_THEMES.map((amb) => {
                        const active = amb.id === ambianceId;
                        return (
                          <button
                            key={amb.id}
                            type="button"
                            onClick={() => onSelectAmbiance(amb.id)}
                            className={`min-h-[52px] px-3 py-2 rounded-xl border text-right flex items-center justify-between gap-2 transition-all ${
                              active
                                ? 'border-[#0f5e43] dark:border-emerald-400 bg-[#0f5e43]/8 dark:bg-emerald-500/15 font-semibold text-slate-950 dark:text-white'
                                : 'border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-300 hover:bg-[#f8f7f2] dark:hover:bg-[#132922]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {amb.backdropImageUrl ? (
                                <img
                                  src={amb.backdropImageUrl}
                                  alt={amb.labelHe}
                                  referrerPolicy="no-referrer"
                                  className="w-8 h-8 rounded-lg object-cover border border-black/15 shrink-0"
                                />
                              ) : (
                                <span
                                  className="w-6 h-6 rounded-full border border-black/15 shrink-0"
                                  style={{
                                    background: `linear-gradient(135deg, ${amb.swatchPrimary} 50%, ${amb.swatchSecondary} 50%)`,
                                  }}
                                />
                              )}
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">{amb.labelHe}</div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  {amb.audienceHe}
                                </div>
                              </div>
                            </div>
                            {active && <Check className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── REDDIT & FACEBOOK INSPIRED SIDE IDENTITY / STATS / ACHIEVEMENTS CARD ── */}
        <aside className="space-y-4 lg:sticky lg:top-20">
          {/* 2x2 Stats + Achievements Card */}
          <div className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-[#e2e5dc] dark:border-[#1c352c] p-4 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                כרטיס קהילה והישגים
              </span>
              {prefs.onlineStatus ? (
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                  <Eye className="w-3 h-3" />
                  <span>גלוי</span>
                </span>
              ) : (
                <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                  <EyeOff className="w-3 h-3" />
                  <span>שקט</span>
                </span>
              )}
            </div>

            {prefs.showFollowers && (
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] p-3">
                  <div className="text-lg font-extrabold font-mono tabular-nums text-[#0f5e43] dark:text-emerald-400">
                    {karmaPoints}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">קארמה</div>
                </div>
                <div className="rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] p-3">
                  <div className="text-lg font-extrabold font-mono tabular-nums text-slate-950 dark:text-white">
                    {myPostsCount}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">פוסטים</div>
                </div>
                <div className="rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] p-3">
                  <div className="text-lg font-extrabold font-mono tabular-nums text-slate-950 dark:text-white inline-flex items-center gap-1">
                    <Flame className="w-4 h-4 text-[#c79236]" />
                    <span>{streakDays}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">ימי רצף</div>
                </div>
                <div className="rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] p-3">
                  <div className="text-lg font-extrabold font-mono tabular-nums text-slate-950 dark:text-white inline-flex items-center gap-1">
                    <Bookmark className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
                    <span>{savedCount}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">שמורים</div>
                </div>
              </div>
            )}

            {/* Achievements */}
            <div className="pt-3 border-t border-[#e2e5dc] dark:border-[#1c352c] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-[#c79236]" />
                  <span>הישגים בקהילה</span>
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {achievements.filter((a) => a.unlocked).length}/{achievements.length}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {achievements.map((ach) => (
                  <div
                    key={ach.id}
                    className={`rounded-xl p-2 border text-right ${
                      ach.unlocked
                        ? 'bg-[#fbf7ee] dark:bg-[#13261f] border-[#c79236]/40'
                        : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800 opacity-55'
                    }`}
                  >
                    <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                      {ach.titleHe}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {ach.descHe}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Reddit-style Quick Update Shortcuts */}
            <div className="pt-3 border-t border-[#e2e5dc] dark:border-[#1c352c] space-y-2">
              <div className="text-[11px] font-bold text-slate-400">עדכון מהיר</div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 py-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <Edit3 className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        פרופיל ואווטאר
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">שם, עיר וכרטיס היכרויות</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenEditProfile}
                    className="h-7 px-2.5 rounded-lg bg-[#eff3ee] dark:bg-[#132922] hover:bg-[#e1ebe0] text-[11px] font-bold text-slate-800 dark:text-slate-100 shrink-0"
                  >
                    עדכן
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 py-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <Sparkles className="w-4 h-4 text-[#c79236] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        המרחב האישי
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">פלייליסטים ותחביבים</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenPersonalSpace}
                    className="h-7 px-2.5 rounded-lg bg-[#eff3ee] dark:bg-[#132922] hover:bg-[#e1ebe0] text-[11px] font-bold text-slate-800 dark:text-slate-100 shrink-0"
                  >
                    פתח
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 py-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        מגירת הפוסטים שלי
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">עריכה וסטטיסטיקות צפייה</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenMyPosts}
                    className="h-7 px-2.5 rounded-lg bg-[#eff3ee] dark:bg-[#132922] hover:bg-[#e1ebe0] text-[11px] font-bold text-slate-800 dark:text-slate-100 shrink-0"
                  >
                    צפה
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 py-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <Headphones className="w-4 h-4 text-[#c79236] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        נגן מוזיקה ופודקאסטים
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">האזנה רציפה ברקע</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenMediaDock}
                    className="h-7 px-2.5 rounded-lg bg-[#eff3ee] dark:bg-[#132922] hover:bg-[#e1ebe0] text-[11px] font-bold text-slate-800 dark:text-slate-100 shrink-0"
                  >
                    נגן
                  </button>
                </div>

                {canOpenGovernance && (
                  <div className="flex items-center justify-between gap-2 py-1 pt-2 border-t border-[#e2e5dc] dark:border-[#1c352c]">
                    <div className="flex items-center gap-2 min-w-0">
                      <Crown className="w-4 h-4 text-[#c79236] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          פאנל ניהול ו-Founder
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">הרשאות, תור תקלות ואבטחה</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenGovernance}
                      className="h-7 px-2.5 rounded-lg theme-gold-btn text-[11px] font-bold shrink-0"
                    >
                      נהל
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>
      )}
    </section>
  );
}
