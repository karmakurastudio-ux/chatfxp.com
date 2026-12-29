import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { lazyWithRetry } from './utils/lazyWithRetry';
import { createPortal } from 'react-dom';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Timestamp,
} from 'firebase/firestore';
import {
  ArrowRight,
  Bell,
  Bookmark,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  CloudSun,
  Crown,
  Download,
  Feather,
  Film,
  Flame,
  Gamepad2,
  Globe,
  Headphones,
  Heart,
  Home,
  Inbox,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  Moon,
  MoreHorizontal,
  Music2,
  Newspaper,
  Palette,
  Pause,
  Play,
  Plus,
  QrCode,
  Radar,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tag,
  Trees,
  TrendingUp,
  User as UserIcon,
  Users,
  Video,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  detectSafeLocaleAndCountry,
  googleProvider,
  handleFirestoreError,
  OperationType,
  PRIVACY_POLICY_VERSION,
} from './firebase';
import {
  DEFAULT_TOPIC_ROOMS,
  INITIAL_BABYLEE_PROFILES,
  INITIAL_COMMUNITY_POSTS,
  INITIAL_COMMUNITY_PROFILES,
  INITIAL_SHLISH_PROFILES,
  SEED_POST_COMMENTS,
} from './data/portalSeed';
import { STAGE_SEED_POSTS } from './data/stageSeed';
import { GIRLS_SEED_POSTS, NEW_SUBSITES_SEED_POSTS } from './data/newSubsitesSeed';
import { NEW_THREE_SUBSITES_POSTS } from './data/hevreMekusharimSectorSeed';
import {
  INSTANT_DISCOVERY_FEED_POSTS,
  SYSTEM_DISCOVERY_PROFILES,
  findDiscoverySystemProfile,
  isDiscoverySystemProfileUid,
  sortPostsByPreferredTopics,
} from './data/discoveryShowcaseSeed';
import {
  consumePendingRegistrationDraft,
  deleteUserProfileAccount,
  fetchUserProfileRecord,
  upsertUserProfileRecord,
  type PortalUserProfileDraft,
  type PortalUserRecord,
} from './services/userProfileService';
import { loadCustomDomainMap } from './config/domains';
import { getSubsiteTheme } from './config/subsiteThemes';
import { requestAmbientPresetPlayback } from './utils/ambientSoundSynth';
import {
  PORTAL_HUBS,
  getPortalHubById,
  resolveInitialSubsiteFromUrl,
  syncBrowserUrlForHub,
} from './config/portalHubs';
import {
  getAmbianceSpec,
  loadSavedMilkGlass,
  loadSkinPrefs,
  resolveEffectiveSkin,
  saveMilkGlass,
  saveSkinPrefs,
  type AmbianceThemeId,
  type SkinUserPrefs,
} from './config/ambianceThemes';
import { JungleBackdropLayer } from './components/JungleBackdropLayer';
import { TopBarStringLights } from './components/TopBarStringLights';
import { SkinStudioModal } from './components/SkinStudioModal';
import { AnchoredBottomPopover } from './components/AnchoredBottomPopover';
import { BottomBarInfoPopups, type BottomInfoPopupKind } from './components/BottomBarInfoPopups';
import { RadioTunerNavBar, type RadioTunerTab } from './components/RadioTunerNavBar';
import { HoneypotSandboxPage } from './components/HoneypotSandboxPage';
import { isHoneypotPath } from './utils/honeypotGuard';
import { useSmartAmbientWindow } from './hooks/useSmartAmbientWindow';
import { prefetchAllElaborationSnapshotsIdle } from './services/liveSnapshotCache';
import {
  PORTAL_INTERESTS,
  getGlobalTravelZone,
  loadBlockedTags,
  loadPinnedInterests,
  loadSavedTravelZone,
  saveBlockedTags,
  savePinnedInterests,
  saveTravelZone,
  type GlobalTravelZoneId,
  type PortalInterestSpec,
  type UnifiedFeedSortMode,
} from './config/interestsAndTravel';
import {
  loadPersonalSpace,
  savePersonalSpace,
  type PersonalSpaceData,
} from './data/ageAndPersonalSpace';
import { loadUserBelonging } from './data/siteManifest';
import {
  ENRICHED_AVATARS,
  VALIDATION_LIMITS,
  type AbExperiment,
  type AffiliateLink,
  type AuditLogEntry,
  type CallMode,
  type ChatRoom,
  type ContextMediaSetting,
  type EditorialArticle,
  type GirlsPost,
  type GlobalPortalConfig,
  type IsraelPulseData,
  type MemberGender,
  type ModeratorApplication,
  type NativeSlotCard,
  type PortalPost,
  type PostComment,
  type PostStat,
  type PostSubsiteId,
  type PublicProfile,
  type RssArticle,
  type SubsiteId,
  type SystemPersona,
  type TriageItem,
  type UserPrivacyConsent,
  type UserRoleAssignment,
  type UserRoleTier,
} from './types/portal';
import {
  formatHebrewTimeAgo,
  normalizeHandleKey,
  sanitizeHandle,
} from './utils/formatters';
import { reportPortalFriction } from './utils/triageReporter';
import { extractMentionedSimProfile } from './components/ProfileMentionPicker';
import { clearFirstPartyExperimentCookies } from './utils/firstPartyAnalytics';
import {
  clearCrossSubdomainSsoSession,
  getCrossSubdomainSsoInfo,
  subscribeCrossSubdomainSso,
  syncCrossSubdomainSsoSession,
} from './utils/crossSubdomainSso';
import { useRoomCall } from './hooks/useRoomCall';
import { useSubsiteSeo } from './hooks/useSubsiteSeo';
import { usePostAnalytics } from './hooks/usePostAnalytics';
import { useFollowNotifications, type PortalNotification } from './hooks/useFollowNotifications';
import { useBrowserPushNotifications, type PushNavigationTarget } from './hooks/useBrowserPushNotifications';
import { useUserStreakAndKarma } from './hooks/useUserStreak';
import {
  useCommunitySafety,
  type ReportTargetDraft,
} from './hooks/useCommunitySafety';
import {
  ReportAndBlockModal,
  SafetyAndModerationQueueModal,
} from './components/SafetyModerationModals';
import { BrowserPushSettingsCard } from './components/BrowserPushSettingsCard';
import { ChatFxpMark, UserAvatar } from './components/PortalLogo';
import type { PersonaAliasState } from './components/UniversalSectionEngine';
import { PortalHubsDrawer, type HubSubItemAction } from './components/PortalHubsDrawer';
import {
  YouAccountView,
  type ProfileMainTab,
  type ProfileSettingsSection,
} from './components/YouAccountView';
import type { LoginV3OtpSession } from './components/LoginV3Modal';
import {
  JungleLoginGatePage,
  type GoogleAuthAttemptResult,
} from './components/JungleLoginGatePage';
import { PublicHomePage } from './components/PublicHomePage';
import { PUBLIC_SECTION_IDS } from './data/publicHomeData';
import { isSafePublicGrowthPath } from './data/publicGrowthCatalog';
import {
  checkAndRecordDay7Return,
  consumePendingAuthReturn,
  recordFirstPostIfNeeded,
  recordSignupAndInviteConversion,
  savePendingAuthReturn,
} from './utils/growthClient';
import {
  QrLoginApproveModal,
  type PendingQrApproval,
} from './components/QrLoginApproveModal';
import {
  AdaptiveHubComposerModal,
  type AdaptiveComposerPayload,
  type AdaptiveComposerPrefill,
} from './components/AdaptiveHubComposerModal';
import {
  RoomHubSheetModal,
  type RoomHubInitialPrefill,
} from './components/RoomHubSheetModal';
import type { FeaturedHotRoom } from './data/trendingSeed';
import { subscribeTopicFromMedia } from './utils/zeroApiMedia';
import { PortalHomeHub } from './components/PortalHomeHub';
import { useUserLocation } from './hooks/useUserLocation';
import { useActivePanel } from './hooks/useActivePanel';
import { useLocale } from './features/locale';
import { isBottomInfoPopupId, popupStore, usePopupStore } from './features/popups';
import { cleanDisplayText } from './utils/cleanDisplayText';
import type { ElaborationTabId } from './components/LiveElaborationModal';
import {
  CompanionAndRetentionEngine,
  loadCompanionState,
  saveCompanionState,
  type CompanionProfileState,
} from './components/CompanionAndRetentionEngine';
import type { BrokerTrendsPayload } from './server/googleDataBroker';
import type { EditPostPayload, NewPostDraft } from './components/PostFeedSubsite';
import type { DatingConnectionIntent } from './components/DatingSubsite';
import { ContextMediaDock, type MediaPlaybackStatus } from './components/ContextMediaDock';
import {
  AmbientNatureInlineControls,
  SoundBarsIndicator,
  useAmbientNatureAudio,
} from './components/AmbientNaturePopover';
import { FloatingTtsPill } from './components/SpeechControls';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingDmDock } from './components/FloatingDmDock';
import { FriendsRequestsPopover } from './components/FriendsRequestsPopover';
import { useLivingProfile } from './hooks/useLivingProfile';
import { useMaslowSocialCircle } from './hooks/useMaslowSocialCircle';
import { SocialCircleInviteToast } from './components/SocialCircleInviteToast';
import { useSocialContext } from './contexts/SocialContext';
import { sendCoreOsEvent, setCoreOsUserId } from './lib/coreOsClient';
import { ContextRssAutoFlipBar, HeaderCompactPulseChip } from './components/LivePulseAndRssBar';
import { usePortalI18n } from './i18n/portalI18n';
import { readLocalAvatarOverride, saveLocalAvatarOverride } from './data/illustratedAvatars';
import { getDynamicOnlinePresence } from './utils/onlinePresence';
import { PetCompanionPopover } from './components/PetCompanionPopover';
import {
  emitPetCuddle,
  emitPetHappyHop,
  emitPetPlayToss,
  getCompanionPetSpec,
  loadSavedPetChoice,
  normalizeCompanionPetId,
  savePetChoice,
  type CompanionPetId,
} from './utils/petCompanion';
import {
  loadLiveRefreshPrefs,
  saveLiveRefreshPrefs,
  type LiveRefreshPrefs,
} from './services/liveSources';
import {
  loadTraditionSettings,
  saveTraditionSettings,
  TRADITION_LEVEL_META,
} from './services/traditionModeService';
import type {
  DailyUtilitySectionId,
  HoroscopeSignId,
  UserProfileTraditionSettings,
} from './types/portalSuite';
import type { SpiritualityModuleId } from './components/SpiritualityAndToolsHub';
import type { LivePrayerAlertKey } from './data/prayers';
import type { ExploreRoutePath } from './data/exploreData';
import { ExploreRouter } from './pages/explore/ExploreRouter';
const SpiritualityAndToolsHub = lazyWithRetry(
  () => import('./components/SpiritualityAndToolsHub').then((m) => ({ default: m.SpiritualityAndToolsHub })),
  'spirituality-hub',
);
const TopicEntityHub = lazyWithRetry(
  () => import('./components/TopicAndCreatorHubs').then((m) => ({ default: m.TopicEntityHub })),
  'topic-entity-hub',
);
const CreatorProfileHub = lazyWithRetry(
  () => import('./components/TopicAndCreatorHubs').then((m) => ({ default: m.CreatorProfileHub })),
  'creator-profile-hub',
);
import { InteractiveScrollEnhancer, JungleCrittersBar } from './components/JungleCrittersBar';
import {
  IsraelPrideFlagEasterEgg,
  LogoClickHapticOverlay,
  type LogoClickHapticBurst,
  type LogoHapticOrigin,
} from './components/IsraelPrideFlagEasterEgg';
import { jungleAudioEngine } from './utils/jungleAudioEngine';
import { PWAInstallButton } from './components/PWAInstallButton';
import { usePWAInstall } from './hooks/usePWAInstall';
import { OfflineIndicator } from './components/OfflineIndicator';
import { useSimDmLoop } from './hooks/useSimDmLoop';
import { useSimPostReactions } from './hooks/useSimPostReactions';
import { bumpDailyMission } from './utils/communityMissionsAndLeaderboard';
import {
  findSimulatedProfile,
  getSimDmRoomId,
  isSimulatedDmRoomId,
  isSimulatedProfileUid,
  saveSimDmRooms,
  type LocalSimRoomMeta,
} from './utils/simSocialEngine';
import {
  SYSTEM_SIMULATED_PROFILES_50,
  SIMULATED_COMMUNITY_POSTS_PACK,
  buildPlannedScheduleAhead,
  generateFull50x50MessageMatrix,
  loadSimulationOrchestratorState,
  saveSimulationOrchestratorState,
  runSiteSubsystemValidation,
  type ScheduledSimAction,
  type SimulationOrchestratorState,
} from './data/systemProfiles50';
import type { RolePreviewState } from './components/GovernanceConsoleModal';
import { LiveCallStage, RemoteAudioBridge } from './components/LiveCallStage';
import { P2PCallInviteOverlay } from './components/P2PCallInviteOverlay';

// Lazy-loaded heavy hubs, modals, drawers & Three.js 3D animals for much faster initial load
const PostFeedSubsite = lazyWithRetry(
  () => import('./components/PostFeedSubsite').then((m) => ({ default: m.PostFeedSubsite })),
  'post-feed-subsite',
);
const CrossHubInboxView = lazyWithRetry(
  () => import('./components/CrossHubInboxView').then((m) => ({ default: m.CrossHubInboxView })),
  'cross-hub-inbox',
);
const FirstLoginOnboardingModal = lazyWithRetry(
  () => import('./components/FirstLoginOnboardingModal').then((m) => ({ default: m.FirstLoginOnboardingModal })),
  'first-login-onboarding',
);
const LoginV3Modal = lazyWithRetry(
  () => import('./components/LoginV3Modal').then((m) => ({ default: m.LoginV3Modal })),
  'login-v3-modal',
);
const ProfileStudioModal = lazyWithRetry(
  () => import('./components/ProfileStudioModal').then((m) => ({ default: m.ProfileStudioModal })),
  'profile-studio-modal',
);
const MyPostsDrawer = lazyWithRetry(
  () => import('./components/MyPostsDrawer').then((m) => ({ default: m.MyPostsDrawer })),
  'my-posts-drawer',
);
const MyPersonalSpaceModal = lazyWithRetry(
  () => import('./components/MyPersonalSpaceModal').then((m) => ({ default: m.MyPersonalSpaceModal })),
  'my-personal-space-modal',
);
const ApplyModeratorModal = lazyWithRetry(
  () => import('./components/ApplyModeratorModal').then((m) => ({ default: m.ApplyModeratorModal })),
  'apply-moderator-modal',
);
const ProfilePeekDrawer = lazyWithRetry(
  () => import('./components/ProfilePeekDrawer').then((m) => ({ default: m.ProfilePeekDrawer })),
  'profile-peek-drawer',
);
const ContextMediaQuickModal = lazyWithRetry(
  () => import('./components/ContextMediaManagerPanel').then((m) => ({ default: m.ContextMediaQuickModal })),
  'context-media-quick-modal',
);
const ArticleReaderModal = lazyWithRetry(
  () => import('./components/ArticleReaderModal').then((m) => ({ default: m.ArticleReaderModal })),
  'article-reader-modal',
);
const RealTimeChatPanel = lazyWithRetry(
  () => import('./components/RealTimeChatPanel').then((m) => ({ default: m.RealTimeChatPanel })),
  'realtime-chat-panel',
);
const ReelsAndVideoHub = lazyWithRetry(
  () => import('./components/ReelsAndVideoHub').then((m) => ({ default: m.ReelsAndVideoHub })),
  'reels-video-hub',
);
const GamesHubSubsite = lazyWithRetry(
  () => import('./components/GamesHubSubsite').then((m) => ({ default: m.GamesHubSubsite })),
  'games-hub-subsite',
);
const LiveElaborationModal = lazyWithRetry(
  () => import('./components/LiveElaborationModal').then((m) => ({ default: m.LiveElaborationModal })),
  'live-elaboration-modal',
);
const JobsSubsite = lazyWithRetry(
  () => import('./components/JobsSubsite').then((m) => ({ default: m.JobsSubsite })),
  'jobs-subsite',
);
const PartnersSubsite = lazyWithRetry(
  () => import('./components/PartnersSubsite').then((m) => ({ default: m.PartnersSubsite })),
  'partners-subsite',
);
const NightlifeSubsite = lazyWithRetry(
  () => import('./components/NightlifeSubsite').then((m) => ({ default: m.NightlifeSubsite })),
  'nightlife-subsite',
);
const ProudSubsite = lazyWithRetry(
  () => import('./components/ProudSubsite').then((m) => ({ default: m.ProudSubsite })),
  'proud-subsite',
);
const GirlsSubsite = lazyWithRetry(
  () => import('./components/GirlsSubsite').then((m) => ({ default: m.GirlsSubsite })),
  'girls-subsite',
);
const DatingSubsite = lazyWithRetry(
  () => import('./components/DatingSubsite').then((m) => ({ default: m.DatingSubsite })),
  'dating-subsite',
);
const ShlishSubsite = lazyWithRetry(
  () => import('./components/ShlishSubsite').then((m) => ({ default: m.ShlishSubsite })),
  'shlish-subsite',
);
const BabyleeSubsite = lazyWithRetry(
  () => import('./components/BabyleeSubsite').then((m) => ({ default: m.BabyleeSubsite })),
  'babylee-subsite',
);
const NewsSecuritySubsite = lazyWithRetry(
  () => import('./components/NewsSecuritySubsite').then((m) => ({ default: m.NewsSecuritySubsite })),
  'news-security-subsite',
);
const StageSubsite = lazyWithRetry(
  () => import('./components/StageSubsite').then((m) => ({ default: m.StageSubsite })),
  'stage-subsite',
);
const SchoolSuxSubsite = lazyWithRetry(
  () => import('./components/SchoolSuxSubsite').then((m) => ({ default: m.SchoolSuxSubsite })),
  'school-sux-subsite',
);
const HevreSubsite = lazyWithRetry(
  () => import('./components/HevreSubsite').then((m) => ({ default: m.HevreSubsite })),
  'hevre-subsite',
);
const MekusharimSubsite = lazyWithRetry(
  () => import('./components/MekusharimSubsite').then((m) => ({ default: m.MekusharimSubsite })),
  'mekusharim-subsite',
);
const Sector51Subsite = lazyWithRetry(
  () => import('./components/Sector51Subsite').then((m) => ({ default: m.Sector51Subsite })),
  'sector51-subsite',
);
const GovernanceConsoleModal = lazyWithRetry(
  () => import('./components/GovernanceConsoleModal').then((m) => ({ default: m.GovernanceConsoleModal })),
  'governance-console-modal',
);
import type { YouTubeEpisode } from './components/YouTubePodcastTab';

const FOUNDER_EMAIL = 'karmakurastudio@gmail.com';
const THEME_STORAGE_KEY = 'chatfxp-theme';
const LIKES_STORAGE_KEY = 'chatfxp-liked-posts-v2';
const FAVORITES_STORAGE_KEY = 'chatfxp-fav-posts-v2';
const VOTED_POLLS_STORAGE_KEY = 'chatfxp-voted-polls-v1';
const ALIAS_STORAGE_KEY = 'chatfxp-persona-alias-v1';
const WORKSPACE_PLACE_STORAGE_KEY = 'chatfxp-workspace-place-v1';

type ShellTabId = 'home' | 'video' | 'games' | 'spirituality' | 'inbox' | 'you';

interface SavedWorkspacePlace {
  activeSubsite?: SubsiteId;
  activeTab?: ShellTabId;
  showHomeHubOverview?: boolean;
  stageCategory?: string;
  globalSortMode?: UnifiedFeedSortMode;
  activeInterestId?: string | null;
  desktopChatDocked?: boolean;
}

function hasExplicitUrlHubSelection(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('hub') || params.get('subsite')) return true;
  if (window.location.pathname && window.location.pathname !== '/') return true;
  return false;
}

function loadSavedWorkspacePlace(): SavedWorkspacePlace {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(WORKSPACE_PLACE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<SavedWorkspacePlace>;
    const validSubsite =
      typeof parsed.activeSubsite === 'string' &&
      PORTAL_HUBS.some((h) => h.id === parsed.activeSubsite)
        ? (parsed.activeSubsite as SubsiteId)
        : undefined;
    const validTab: ShellTabId | undefined =
      parsed.activeTab === 'home' ||
      parsed.activeTab === 'video' ||
      parsed.activeTab === 'games' ||
      parsed.activeTab === 'spirituality' ||
      parsed.activeTab === 'inbox' ||
      parsed.activeTab === 'you'
        ? parsed.activeTab
        : undefined;
    const validSort: UnifiedFeedSortMode | undefined =
      parsed.globalSortMode === 'best' ||
      parsed.globalSortMode === 'hot' ||
      parsed.globalSortMode === 'trending' ||
      parsed.globalSortMode === 'new' ||
      parsed.globalSortMode === 'top' ||
      parsed.globalSortMode === 'rising'
        ? parsed.globalSortMode
        : undefined;
    return {
      activeSubsite: validSubsite,
      activeTab: validTab,
      showHomeHubOverview:
        typeof parsed.showHomeHubOverview === 'boolean' ? parsed.showHomeHubOverview : undefined,
      stageCategory:
        typeof parsed.stageCategory === 'string' && parsed.stageCategory.trim()
          ? parsed.stageCategory.trim().slice(0, 32)
          : undefined,
      globalSortMode: validSort,
      activeInterestId:
        typeof parsed.activeInterestId === 'string' || parsed.activeInterestId === null
          ? parsed.activeInterestId
          : undefined,
      desktopChatDocked:
        typeof parsed.desktopChatDocked === 'boolean' ? parsed.desktopChatDocked : undefined,
    };
  } catch {
    return {};
  }
}

const DEFAULT_GLOBAL_CONFIG: GlobalPortalConfig = {
  monetizationEnabled: true,
  adsEnabled: true,
  affiliateCardsEnabled: true,
  slotForumFeedEnabled: true,
  slotChatLobbyEnabled: true,
  slotNewsEnabled: true,
  slotMediaEnabled: true,
  globalAnnouncementText: '',
  globalAnnouncementActive: false,
};

function loadStringSet(key: string): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(
      Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [],
    );
  } catch {
    return new Set();
  }
}

function loadNumberMap(key: string): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function loadInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function loadPersonaAlias(): PersonaAliasState {
  if (typeof window === 'undefined') {
    return { enabled: false, aliasName: 'אורח לילה' };
  }
  try {
    const raw = window.localStorage.getItem(ALIAS_STORAGE_KEY);
    if (!raw) return { enabled: false, aliasName: 'אורח לילה' };
    const parsed = JSON.parse(raw) as Partial<PersonaAliasState>;
    return {
      enabled: Boolean(parsed.enabled),
      aliasName:
        typeof parsed.aliasName === 'string' && parsed.aliasName.trim()
          ? parsed.aliasName.trim().slice(0, 32)
          : 'אורח לילה',
    };
  } catch {
    return { enabled: false, aliasName: 'אורח לילה' };
  }
}

function tsToMs(val: Timestamp | string | undefined): number | undefined {
  if (!val) return undefined;
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  if (typeof val.toMillis === 'function') {
    return val.toMillis();
  }
  return undefined;
}

export function App() {
  // ── Shared Multi-Subdomain Shell State (Restores Saved Place & Customization) ──
  const [initialPlace] = useState<SavedWorkspacePlace>(() => loadSavedWorkspacePlace());
  const [customDomains, setCustomDomains] = useState<Partial<Record<SubsiteId, string>>>(() =>
    loadCustomDomainMap(),
  );
  const [activeSubsite, setActiveSubsite] = useState<SubsiteId>(() => {
    if (hasExplicitUrlHubSelection()) {
      return resolveInitialSubsiteFromUrl(loadCustomDomainMap());
    }
    return initialPlace.activeSubsite ?? resolveInitialSubsiteFromUrl(loadCustomDomainMap());
  });
  const [activeTab, setActiveTab] = useState<ShellTabId>(() => initialPlace.activeTab ?? 'home');
  const [showHomeHubOverview, setShowHomeHubOverview] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    if (hasExplicitUrlHubSelection()) return false;
    return initialPlace.showHomeHubOverview ?? true;
  });
  const activeHub = useMemo(() => getPortalHubById(activeSubsite), [activeSubsite]);

  // ── Profile-Controlled 3-Tier Tradition Mode & Live Auto-Refresh Controller ──
  const [traditionSettings, setTraditionSettings] = useState<UserProfileTraditionSettings>(
    () => loadTraditionSettings(),
  );
  const [liveRefreshPrefs, setLiveRefreshPrefs] = useState<LiveRefreshPrefs>(() =>
    loadLiveRefreshPrefs(),
  );

  const handleUpdateTraditionSettings = useCallback(
    (next: UserProfileTraditionSettings) => {
      setTraditionSettings(next);
      saveTraditionSettings(next);
    },
    [],
  );

  const handleUpdateLiveRefreshPrefs = useCallback((next: LiveRefreshPrefs) => {
    setLiveRefreshPrefs(next);
    saveLiveRefreshPrefs(next);
  }, []);

  const [theme, setTheme] = useState<'light' | 'dark'>(loadInitialTheme);
  const [skinPrefs, setSkinPrefs] = useState<SkinUserPrefs>(loadSkinPrefs);
  const resolvedSkin = useMemo(() => resolveEffectiveSkin(skinPrefs), [skinPrefs]);
  const ambianceId = resolvedSkin.skinId;
  const activeAmbiance = resolvedSkin.spec;
  const [milkGlassEnabled, setMilkGlassEnabled] = useState<boolean>(loadSavedMilkGlass);
  const popupStoreApi = usePopupStore();
  const localeEngine = useLocale();
  const pwaInstall = usePWAInstall();
  const activeDockPopover =
    popupStoreApi.activePopup === 'music' ||
    popupStoreApi.activePopup === 'sounds' ||
    popupStoreApi.activePopup === 'pet' ||
    popupStoreApi.activePopup === 'themes' ||
    popupStoreApi.activePopup === 'install' ||
    isBottomInfoPopupId(popupStoreApi.activePopup)
      ? popupStoreApi.activePopup
      : null;
  const infoPopupAnchorEl = popupStoreApi.anchorEl;
  const ambiancePickerOpen = popupStoreApi.isOpen('themes');
  const setAmbiancePickerOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      popupStoreApi.setOpen('themes', next);
    },
    [popupStoreApi],
  );

  const updateSkinPrefs = useCallback((updater: (prev: SkinUserPrefs) => SkinUserPrefs) => {
    setSkinPrefs((prev) => {
      const next = updater(prev);
      saveSkinPrefs(next);
      return next;
    });
  }, []);

  const handleSelectSkin = useCallback(
    (id: AmbianceThemeId) => {
      updateSkinPrefs((prev) => ({
        ...prev,
        manualSkinId: id,
      }));
      const spec = getAmbianceSpec(id);
      notify(spec.toastHe || `ערכת העיצוב עודכנה: ${spec.labelHe}`);
    },
    [updateSkinPrefs],
  );

  const handleResetSkinToAutoOrDefault = useCallback(() => {
    updateSkinPrefs((prev) => ({
      ...prev,
      manualSkinId: null,
    }));
    notify(
      skinPrefs.autoHolidayEnabled && resolvedSkin.activeHoliday
        ? `חזרנו לעיצוב החג האוטומטי: ${resolvedSkin.activeHoliday.eventLabelHe}`
        : 'חזרנו אל חופת הג׳ונגל המקורית 🌿',
    );
  }, [updateSkinPrefs, skinPrefs.autoHolidayEnabled, resolvedSkin.activeHoliday]);

  const handleToggleAutoHoliday = useCallback(() => {
    updateSkinPrefs((prev) => {
      const nextAuto = !prev.autoHolidayEnabled;
      notify(nextAuto ? 'התלבשות אוטומטית בחגים הופעלה ✨' : 'התלבשות אוטומטית בחגים כובתה');
      return {
        ...prev,
        autoHolidayEnabled: nextAuto,
        ...(nextAuto ? { manualSkinId: null } : {}),
      };
    });
  }, [updateSkinPrefs]);

  const handleToggleDecorationsMode = useCallback(() => {
    updateSkinPrefs((prev) => {
      const nextMode = prev.decorationsMode === 'festive' ? 'calm' : 'festive';
      notify(
        nextMode === 'festive'
          ? 'תלבושת הלוגו ושרשרת נורות הבר הודלקו ✨'
          : 'עברת למצב רגוע — רקע וזכוכית בלי קישוטים',
      );
      return { ...prev, decorationsMode: nextMode };
    });
  }, [updateSkinPrefs]);

  const handleDismissHolidayNotice = useCallback(() => {
    if (!resolvedSkin.activeHoliday) return;
    const key = resolvedSkin.activeHoliday.key;
    updateSkinPrefs((prev) => ({ ...prev, dismissedHolidayKey: key }));
  }, [resolvedSkin.activeHoliday, updateSkinPrefs]);

  const [jungleAudioOn, setJungleAudioOn] = useState(false);
  const [crittersVisible, setCrittersVisible] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('chatfxp-jungle-critters-v1');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [petId, setPetId] = useState<CompanionPetId>(loadSavedPetChoice);
  const [petCombo, setPetCombo] = useState(0);
  const ambientNature = useAmbientNatureAudio();
  const [dockAmbientExpanded, setDockAmbientExpanded] = useState(false);
  const dockMusicBtnRef = useRef<HTMLButtonElement | null>(null);
  const mobileMusicBtnRef = useRef<HTMLButtonElement | null>(null);
  const dockMoreBtnRef = useRef<HTMLButtonElement | null>(null);
  const dockPetBtnRef = useRef<HTMLButtonElement | null>(null);
  const dockThemesBtnRef = useRef<HTMLButtonElement | null>(null);
  const dockStocksBtnRef = useRef<HTMLButtonElement | null>(null);
  const dockForexBtnRef = useRef<HTMLButtonElement | null>(null);
  const dockNewsBtnRef = useRef<HTMLButtonElement | null>(null);
  const dockWeatherBtnRef = useRef<HTMLButtonElement | null>(null);
  const dockCalendarBtnRef = useRef<HTMLButtonElement | null>(null);

  const petPlayOpen = activeDockPopover === 'pet';
  const dockMoreOpen = activeDockPopover === 'sounds';

  const setPetPlayOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      popupStoreApi.setOpen('pet', next);
    },
    [popupStoreApi],
  );

  const setDockMoreOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      popupStoreApi.setOpen('sounds', next);
    },
    [popupStoreApi],
  );

  useEffect(() => {
    return () => {
      jungleAudioEngine.stop();
    };
  }, []);

  const { activePanel, openPanel, togglePanel, closePanel } = useActivePanel(
    initialPlace.desktopChatDocked ? 'chat' : 'none',
  );

  const closeAllDockPopovers = useCallback(() => {
    popupStoreApi.closeAll();
    closePanel('music');
  }, [closePanel, popupStoreApi]);

  const openDockPopover = useCallback(
    (id: 'music' | 'sounds' | 'pet' | 'themes' | 'install' | BottomInfoPopupKind) => {
      if (id === 'music') {
        popupStoreApi.open('music', null);
        openPanel('music');
      } else {
        closePanel('music');
        popupStoreApi.open(id, null);
      }
    },
    [closePanel, openPanel, popupStoreApi],
  );

  const toggleDockPopover = useCallback(
    (
      id: 'music' | 'sounds' | 'pet' | 'themes' | 'install' | BottomInfoPopupKind,
      triggerEl?: HTMLElement | null,
    ) => {
      if (id === 'music') {
        if (activePanel === 'music' || popupStoreApi.isOpen('music')) {
          popupStoreApi.close('music');
          closePanel('music');
        } else {
          popupStoreApi.open('music', null);
          openPanel('music');
        }
        return;
      }
      closePanel('music');
      if (isBottomInfoPopupId(id)) {
        popupStoreApi.toggle(id, triggerEl ?? null);
        return;
      }
      popupStoreApi.toggle(id, null);
    },
    [activePanel, closePanel, openPanel, popupStoreApi],
  );

  const prevActivePanelRef = useRef(activePanel);
  useEffect(() => {
    const prevPanel = prevActivePanelRef.current;
    prevActivePanelRef.current = activePanel;

    if (activePanel === 'music' && prevPanel !== 'music') {
      popupStore.open('music', null);
    } else if (activePanel !== 'music' && prevPanel === 'music' && popupStore.isOpen('music')) {
      popupStore.close('music');
    } else if (
      activePanel === 'music' &&
      popupStoreApi.activePopup !== null &&
      popupStoreApi.activePopup !== 'music'
    ) {
      closePanel('music');
    }
  }, [activePanel, closePanel, popupStoreApi.activePopup]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerPinned, setDrawerPinned] = useState(false);
  const drawerHoverTimerRef = useRef<number | null>(null);
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [subsiteRetryNonce, setSubsiteRetryNonce] = useState(0);
  const mobileMoreOpen = popupStoreApi.isOpen('mobileMore');
  const setMobileMoreOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      popupStoreApi.setOpen('mobileMore', next);
    },
    [popupStoreApi],
  );

  // ── Portal Language Sync (persisted from Login Screen 6-language switcher) ──
  const portalI18n = usePortalI18n();

  // ── Dedicated "רוחניות וכלים" Hub & Entity Hubs State ──
  const [spiritualityModule, setSpiritualityModule] = useState<SpiritualityModuleId>('horoscope');
  const [spiritualitySign, setSpiritualitySign] = useState<HoroscopeSignId>('cancer');
  const [spiritualityUtilitySection, setSpiritualityUtilitySection] =
    useState<DailyUtilitySectionId>('calendar');
  const [spiritualityPrayerContext, setSpiritualityPrayerContext] =
    useState<LivePrayerAlertKey | null>(null);
  const [spiritualityPrayerNonce, setSpiritualityPrayerNonce] = useState(0);
  const [publicPathname, setPublicPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );
  const [publicSearch, setPublicSearch] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.search : '',
  );
  const [loggedOutAuthMode, setLoggedOutAuthMode] = useState<null | 'signin' | 'signup'>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const authParam = params.get('auth');
    if (authParam === 'signup') return 'signup';
    if (authParam === 'signin' || params.has('qr_pair')) return 'signin';
    return null;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      setPublicPathname(window.location.pathname);
      setPublicSearch(window.location.search);
      const params = new URLSearchParams(window.location.search);
      const authParam = params.get('auth');
      if (authParam === 'signup') setLoggedOutAuthMode('signup');
      else if (authParam === 'signin') setLoggedOutAuthMode('signin');
      else setLoggedOutAuthMode(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const isExploreRoute =
    publicPathname === '/explore' || publicPathname.startsWith('/explore/');

  const handleNavigateExplore = useCallback((path: ExploreRoutePath, hash?: string) => {
    if (typeof window !== 'undefined') {
      const targetUrl = hash ? `${path}#${hash}` : path;
      if (window.location.pathname + window.location.hash !== targetUrl) {
        window.history.pushState({}, '', targetUrl);
      }
    }
    setPublicPathname(path);
  }, []);

  const handleExitExploreToLogin = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/?auth=signin');
    }
    setPublicPathname('/');
    setPublicSearch('?auth=signin');
    setLoggedOutAuthMode('signin');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenPublicAuth = useCallback((mode: 'signin' | 'signup') => {
    if (typeof window !== 'undefined') {
      const currentPath = window.location.pathname;
      if (isSafePublicGrowthPath(currentPath)) {
        savePendingAuthReturn({ returnPath: currentPath });
      }
      const nextSearch = `?auth=${mode}`;
      window.history.pushState({}, '', `${currentPath}${nextSearch}`);
      setPublicSearch(nextSearch);
    } else {
      setPublicSearch(`?auth=${mode}`);
    }
    setLoggedOutAuthMode(mode);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleNavigatePublicUrl = useCallback((href: string) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', href);
      const parsed = new URL(href, window.location.origin);
      setPublicPathname(parsed.pathname);
      setPublicSearch(parsed.search);
      const authParam = parsed.searchParams.get('auth');
      setLoggedOutAuthMode(authParam === 'signup' ? 'signup' : authParam === 'signin' ? 'signin' : null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleBackToPublicHome = useCallback(() => {
    const fallbackPath =
      typeof window !== 'undefined' && isSafePublicGrowthPath(window.location.pathname)
        ? window.location.pathname
        : '/';
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', fallbackPath);
    }
    setPublicPathname(fallbackPath);
    setPublicSearch('');
    setLoggedOutAuthMode(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const [activeEntityView, setActiveEntityView] = useState<
    null | { kind: 'topic'; tag: string } | { kind: 'creator'; authorId: string; authorName?: string }
  >(null);
  const [desktopChatDocked, setDesktopChatDocked] = useState<boolean>(
    () => initialPlace.desktopChatDocked ?? false,
  );
  const [isPageScrolled, setIsPageScrolled] = useState(false);
  const [pulseHotEvents, setPulseHotEvents] = useState<IsraelPulseData['events']>([]);
  const composerOpen = popupStoreApi.isOpen('composer');
  const setComposerOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      popupStoreApi.setOpen('composer', next);
    },
    [popupStoreApi],
  );
  const [composerPrefill, setComposerPrefill] = useState<AdaptiveComposerPrefill | null>(null);
  const [activeRoomHub, setActiveRoomHub] = useState<FeaturedHotRoom | null>(null);
  const [roomHubPrefill, setRoomHubPrefill] = useState<RoomHubInitialPrefill | null>(null);
  const handleOpenRoomHub = useCallback(
    (room: FeaturedHotRoom, prefill?: RoomHubInitialPrefill) => {
      popupStoreApi.closeAll();
      setActiveRoomHub(room);
      setRoomHubPrefill(prefill ?? null);
    },
    [popupStoreApi],
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [headerSearchFocused, setHeaderSearchFocused] = useState(false);
  const [stageCategory, setStageCategory] = useState(() => initialPlace.stageCategory ?? 'הכל');
  const [requestedDatingIntent, setRequestedDatingIntent] = useState<
    'הכל' | DatingConnectionIntent | null
  >(null);
  const [highlightedArticleId, setHighlightedArticleId] = useState<string | null>(null);
  const [prefillForumDraft, setPrefillForumDraft] = useState<Partial<NewPostDraft> | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  // Track vertical mouse scroll to smoothly compact bars into numbers & visual cues
  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const scrolled = window.scrollY > 40;
        setIsPageScrolled((prev) => (prev === scrolled ? prev : scrolled));
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const [mediaPlayback, setMediaPlayback] = useState<MediaPlaybackStatus>({
    isPlaying: false,
    isHidden: false,
    mode: 'minimized',
    titleHe: '',
    provider: 'spotify',
  });

  const livingProfile = useLivingProfile();

  const socialCircle = useMaslowSocialCircle({
    activeSubsite,
    currentTrackTitle: mediaPlayback.isPlaying ? mediaPlayback.titleHe : undefined,
    livingProfile: livingProfile.profile,
    onIngestMemory: livingProfile.ingestText,
    onMarkOppositeNudgeDelivered: livingProfile.markOppositeNudgeDelivered,
    onRecordPersonaTurn: livingProfile.recordPersonaTurn,
  });

  // ── Persona Alias (18+ Dating & Nightlife) ────────────────────────
  const [personaAlias, setPersonaAlias] = useState<PersonaAliasState>(loadPersonaAlias);

  // ── Auth, Profile, Login v3 (Google SSO + In-Memory Email OTP) ────
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [otpSession, setOtpSession] = useState<LoginV3OtpSession | null>(null);
  const loginV3ModalOpen = popupStoreApi.isOpen('login');
  const setLoginV3ModalOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      popupStoreApi.setOpen('login', next);
    },
    [popupStoreApi],
  );
  const [pendingQrApproval, setPendingQrApproval] = useState<PendingQrApproval | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const params = new URLSearchParams(window.location.search);
      const sessionId = (params.get('qr_login') || '').trim().slice(0, 64);
      const code = (params.get('code') || '').trim().toUpperCase().slice(0, 16);
      if (sessionId && code) return { sessionId, code };
    } catch {
      // ignore malformed URL
    }
    return null;
  });
  const qrApproveModalOpen = popupStoreApi.isOpen('qrApprove');
  const setQrApproveModalOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      popupStoreApi.setOpen('qrApprove', next);
    },
    [popupStoreApi],
  );
  const accountMenuOpen = popupStoreApi.isOpen('account');
  const setAccountMenuOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      popupStoreApi.setOpen('account', next);
    },
    [popupStoreApi],
  );
  const messengerPopoverOpen = popupStoreApi.isOpen('messenger');
  const setMessengerPopoverOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      popupStoreApi.setOpen('messenger', next);
    },
    [popupStoreApi],
  );
  const notificationsPopoverOpen = popupStoreApi.isOpen('notifications');
  const setNotificationsPopoverOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      popupStoreApi.setOpen('notifications', next);
    },
    [popupStoreApi],
  );
  const moreNavOpen = popupStoreApi.isOpen('moreNav');
  const setMoreNavOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      popupStoreApi.setOpen('moreNav', next);
    },
    [popupStoreApi],
  );
  const [localAvatarOverride, setLocalAvatarOverride] = useState<string | null>(() =>
    readLocalAvatarOverride(null),
  );
  const [peekProfile, setPeekProfile] = useState<PublicProfile | null>(null);

  useEffect(() => {
    setCoreOsUserId(authUser?.uid || null);
  }, [authUser?.uid]);

  useEffect(() => {
    setLocalAvatarOverride(readLocalAvatarOverride(authUser?.uid || otpSession?.user.uid || null));
  }, [authUser?.uid, otpSession?.user.uid]);

  useEffect(() => {
    if (!peekProfile) return;
    void sendCoreOsEvent('profile_viewed', {
      targetUid: peekProfile.uid,
      displayName: peekProfile.displayName,
      city: peekProfile.city,
    });
  }, [peekProfile]);
  const { friendUids: socialFriendUidsList, remoteFriendshipsCount: liveFriendshipsCount } =
    useSocialContext();
  const friendUids = useMemo(() => new Set(socialFriendUidsList), [socialFriendUidsList]);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState<1 | 2 | 3>(1);
  const onboardingResolvedUidsRef = useRef<Set<string>>(new Set());
  const [userProfileRecord, setUserProfileRecord] = useState<PortalUserRecord | null>(null);
  const [acceptedInviteName, setAcceptedInviteName] = useState<string | null>(null);
  const [feedAnimalSignal, setFeedAnimalSignal] = useState(0);
  const [profileInitialTab, setProfileInitialTab] = useState<ProfileMainTab>('overview');
  const [profileInitialSettingsTab, setProfileInitialSettingsTab] =
    useState<ProfileSettingsSection>('profile');

  // ── 25 Interests, Unified Reddit/9GAG Sorting & Global Travel Passport ──
  const [travelZoneId, setTravelZoneId] = useState<GlobalTravelZoneId>(loadSavedTravelZone);
  const [explicitTravelZoneSelected, setExplicitTravelZoneSelected] = useState(false);
  const [globalSortMode, setGlobalSortMode] = useState<UnifiedFeedSortMode>(
    () => initialPlace.globalSortMode ?? 'best',
  );
  const [activeInterestId, setActiveInterestId] = useState<string | null>(
    () => initialPlace.activeInterestId ?? null,
  );
  const [pinnedInterests, setPinnedInterests] = useState<string[]>(loadPinnedInterests);

  // Persist user's current workspace location & personalization automatically
  useEffect(() => {
    try {
      const payload: SavedWorkspacePlace = {
        activeSubsite,
        activeTab,
        showHomeHubOverview,
        stageCategory,
        globalSortMode,
        activeInterestId,
        desktopChatDocked,
      };
      window.localStorage.setItem(WORKSPACE_PLACE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [
    activeSubsite,
    activeTab,
    showHomeHubOverview,
    stageCategory,
    globalSortMode,
    activeInterestId,
    desktopChatDocked,
  ]);
  const [blockedTags, setBlockedTags] = useState<string[]>(loadBlockedTags);

  const [signingIn, setSigningIn] = useState(false);
  const [currentUserProfile, setCurrentUserProfile] = useState<PublicProfile | null>(null);
  const {
    location: userLocation,
    setManualLocation: setManualUserLocation,
    requestBrowserLocation,
  } = useUserLocation();
  const [detectedCity, setDetectedCity] = useState<string>('ישראל');
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const smartAmbient = useSmartAmbientWindow(detectedCity);

  useEffect(() => {
    const nextLabel = userLocation.displayLabel || userLocation.city;
    if (nextLabel) {
      setDetectedCity(nextLabel);
    }
    if (userLocation.coords) {
      setGpsCoords(userLocation.coords);
    }
  }, [userLocation.displayLabel, userLocation.city, userLocation.coords]);

  // ── Autonomous Live Google Data Broker, Elaboration Drawers & Companion Engine ──
  const [brokerTrends, setBrokerTrends] = useState<BrokerTrendsPayload | null>(null);
  const [elaborationModal, setElaborationModal] = useState<{
    open: boolean;
    tab: ElaborationTabId;
  }>({ open: false, tab: 'broker' });
  const [companionState, setCompanionState] = useState<CompanionProfileState>(() =>
    loadCompanionState(),
  );
  const [companionToast, setCompanionToast] = useState<{
    id: number;
    textHe: string;
    xpGain?: number;
  } | null>(null);

  const openElaboration = useCallback(
    (tab: ElaborationTabId) => {
      if (activePanel === 'dataBar' && elaborationModal.open && elaborationModal.tab === tab) {
        setElaborationModal((prev) => ({ ...prev, open: false }));
        closePanel('dataBar');
        return;
      }
      setElaborationModal({ open: true, tab });
      openPanel('dataBar');
    },
    [activePanel, elaborationModal.open, elaborationModal.tab, openPanel, closePanel],
  );

  const updateCompanionState = useCallback((patch: Partial<CompanionProfileState>) => {
    setCompanionState((prev) => {
      const next = { ...prev, ...patch };
      saveCompanionState(next);
      return next;
    });
  }, []);

  const awardCompanionXp = useCallback((amount: number, reasonHe: string) => {
    setCompanionState((prev) => {
      const next = { ...prev, xp: prev.xp + Math.max(1, amount) };
      saveCompanionState(next);
      return next;
    });
    emitPetHappyHop();
    const toastId = Date.now();
    setCompanionToast({ id: toastId, textHe: reasonHe, xpGain: amount });
    window.setTimeout(() => {
      setCompanionToast((curr) => (curr && curr.id === toastId ? null : curr));
    }, 4200);
  }, []);

  // Auto-sync per-function themed scrollbar & active tab inner light silhouette
  useEffect(() => {
    let themeKey = 'home';
    if (activeEntityView) themeKey = 'topics';
    else if (activeTab === 'spirituality') {
      themeKey = spiritualityModule === 'horoscope' ? 'horoscope' : 'utilities';
    } else if (activeTab === 'video') themeKey = 'video';
    else if (activeTab === 'games') themeKey = 'games';
    else if (activeTab === 'inbox') themeKey = 'inbox';
    else if (activeTab === 'you') themeKey = 'you';
    else if (!showHomeHubOverview) {
      if (
        ['news', 'stage', 'dating', 'nightlife', 'forum', 'sector51'].includes(activeSubsite)
      ) {
        themeKey = activeSubsite;
      } else {
        themeKey = 'forum';
      }
    }
    document.documentElement.setAttribute('data-hub-theme', themeKey);
  }, [activeTab, showHomeHubOverview, activeSubsite, spiritualityModule, activeEntityView]);

  // Autonomous self-fetch of live Google-grounded trends, daily trivia & enriched animals DB
  useEffect(() => {
    let active = true;
    fetch(`/api/broker/trends?city=${encodeURIComponent(detectedCity)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: BrokerTrendsPayload | null) => {
        if (active && data && Array.isArray(data.trendingTopics)) {
          setBrokerTrends(data);
        }
      })
      .catch(() => {
        // Non-blocking enrichment; fallback works offline seamlessly
      });
    return () => {
      active = false;
    };
  }, [detectedCity]);

  const [privacyConsent, setPrivacyConsent] = useState<UserPrivacyConsent>({
    essentialLocked: true,
    analyticsPersonalization: true,
    marketingAttribution: false,
  });

  // ── Personal Space, Modals & Drawers ──────────────────────────────
  const [personalSpace, setPersonalSpace] = useState<PersonalSpaceData>(() =>
    loadPersonalSpace(null),
  );
  const [myPostsOpen, setMyPostsOpen] = useState(false);
  const [personalSpaceOpen, setPersonalSpaceOpen] = useState(false);
  const [personalSpaceTab, setPersonalSpaceTab] = useState<
    'avatar' | 'music' | 'videos' | 'hobbies'
  >('avatar');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState<
    'profile' | 'privacy' | 'youtube' | 'cloudflare'
  >('profile');

  // ── RBAC & Governance State ───────────────────────────────────────
  const [userRoleDoc, setUserRoleDoc] = useState<UserRoleAssignment | null>(null);
  const [rolePreview, setRolePreview] = useState<RolePreviewState | null>(null);
  const [governanceOpen, setGovernanceOpen] = useState(false);
  const [governanceInitialTab, setGovernanceInitialTab] = useState<
    | 'triage'
    | 'simulation'
    | 'roles'
    | 'applications'
    | 'editorial'
    | 'personas'
    | 'media'
    | 'platform'
    | 'security'
    | 'audit'
  >('triage');

  // ── 3-Click Logo Pride Israel Flag Easter Egg State ───────────────
  const [prideEggKey, setPrideEggKey] = useState(0);
  const [prideEggOrigin, setPrideEggOrigin] = useState<LogoHapticOrigin | null>(null);
  const [logoHapticBursts, setLogoHapticBursts] = useState<LogoClickHapticBurst[]>([]);
  const [logoPopKey, setLogoPopKey] = useState(0);
  const logoClickTimestampsRef = useRef<number[]>([]);
  const logoBurstSeqRef = useRef(0);
  const logoAwardedRef = useRef(false);

  // ── In-House 50-Profile Simulation & 50x50 Messaging Orchestrator ─
  const [simState, setSimState] = useState<SimulationOrchestratorState>(() =>
    loadSimulationOrchestratorState(),
  );
  const [scheduledSimActions, setScheduledSimActions] = useState<ScheduledSimAction[]>(() =>
    buildPlannedScheduleAhead(loadSimulationOrchestratorState().activeProfileIds),
  );
  const [executedSimActions, setExecutedSimActions] = useState<ScheduledSimAction[]>([]);
  const [simGeneratedPosts, setSimGeneratedPosts] = useState<PortalPost[]>([]);
  const [aiWorkerCronPosts, setAiWorkerCronPosts] = useState<PortalPost[]>([]);
  const [seenPostIds, setSeenPostIds] = useState<Set<string>>(() => {
    try {
      const raw = window.localStorage.getItem('chatfxp-seen-posts-v1');
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return new Set(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []);
    } catch {
      return new Set();
    }
  });

  const markPostSeen = useCallback((postId: string) => {
    if (!postId) return;
    setSeenPostIds((prev) => {
      if (prev.has(postId)) return prev;
      const next = new Set(prev);
      next.add(postId);
      try {
        window.localStorage.setItem('chatfxp-seen-posts-v1', JSON.stringify(Array.from(next).slice(-120)));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  }, []);

  // Fetch scheduled 50-user AI worker + RSS localized posts from Worker/Express cron feed table
  useEffect(() => {
    let active = true;
    fetch('/api/feed/ai-workers?limit=30')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; posts?: PortalPost[] } | null) => {
        if (!active || !data?.ok || !Array.isArray(data.posts)) return;
        const normalized: PortalPost[] = data.posts.map((p) => {
          const matchedSim = SYSTEM_SIMULATED_PROFILES_50.find(
            (prof) => prof.uid === p.authorId || prof.displayName === p.authorName,
          );
          return {
            ...p,
            authorAvatar: p.authorAvatar || matchedSim?.avatarUrl || '',
            author_type: 'ai_worker',
            source: p.source || 'ai_worker_cron',
            isDemo: true,
          };
        });
        setAiWorkerCronPosts(normalized);
      })
      .catch(() => {
        // Resilient fallback to in-house 50-user pack
      });
    return () => {
      active = false;
    };
  }, []);

  const simMatrixResult = useMemo(
    () => generateFull50x50MessageMatrix(simState.matrixSeedNonce),
    [simState.matrixSeedNonce],
  );

  const handleChangeSimState = useCallback((next: SimulationOrchestratorState) => {
    setSimState(next);
    saveSimulationOrchestratorState(next);
    setScheduledSimActions((prev) =>
      prev.length >= 6 ? prev : buildPlannedScheduleAhead(next.activeProfileIds),
    );
  }, []);

  const handleExecuteNextSimAction = useCallback(() => {
    setScheduledSimActions((prev) => {
      const queue =
        prev.length > 0 ? prev : buildPlannedScheduleAhead(simState.activeProfileIds);
      const [nextAction, ...rest] = queue;
      if (!nextAction) return queue;
      const doneAction: ScheduledSimAction = {
        ...nextAction,
        status: 'executed',
        executedAt: new Date().toISOString(),
      };
      setExecutedSimActions((execPrev) => [doneAction, ...execPrev].slice(0, 40));

      if (nextAction.kind === 'forum_post' || nextAction.kind === 'page_review') {
        const actor = SYSTEM_SIMULATED_PROFILES_50.find((p) => p.uid === nextAction.actorUid);
        if (actor) {
          const newPost: PortalPost = {
            id: `sim-live-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            subsite: nextAction.kind === 'page_review' ? 'stage' : 'forum',
            category: actor.topics[0] || 'קהילה',
            title: nextAction.summaryHe,
            body: nextAction.payloadTextHe,
            authorId: actor.uid,
            authorName: actor.displayName,
            authorAvatar: actor.avatarUrl,
            city: actor.city,
            price: 0,
            imageUrl: '',
            isAnonymous: false,
            pollOptions: [],
            likesCount: 3 + Math.floor(Math.random() * 18),
            commentsCount: 1 + Math.floor(Math.random() * 6),
            isPublic: true,
            author_type: 'ai_worker',
            source: 'sim_planner',
            tags: actor.topics.slice(0, 4),
            createdAt: new Date().toISOString(),
            isDemo: true,
          };
          setSimGeneratedPosts((postsPrev) => [newPost, ...postsPrev].slice(0, 18));
        }
      }

      setSimState((s) => {
        const updated: SimulationOrchestratorState = {
          ...s,
          executedActionCount: s.executedActionCount + 1,
          lastRunAt: new Date().toISOString(),
        };
        saveSimulationOrchestratorState(updated);
        return updated;
      });

      return rest.length >= 6 ? rest : [...rest, ...buildPlannedScheduleAhead(simState.activeProfileIds)];
    });
  }, [simState.activeProfileIds]);

  const handleRunFullSimMatrix = useCallback(() => {
    setSimState((prev) => {
      const next: SimulationOrchestratorState = {
        ...prev,
        matrixSeedNonce: prev.matrixSeedNonce + 1,
        lastRunAt: new Date().toISOString(),
      };
      saveSimulationOrchestratorState(next);
      return next;
    });
  }, []);

  // Periodic ahead-of-time scheduled activity runner (strictly in-house, zero Firestore writes)
  useEffect(() => {
    if (!simState.enabled || !simState.running) return;
    const intervalMs =
      simState.speed === 'fast' ? 10_000 : simState.speed === 'slow' ? 45_000 : 22_000;
    const timer = window.setInterval(() => {
      handleExecuteNextSimAction();
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [simState.enabled, simState.running, simState.speed, handleExecuteNextSimAction]);

  const [applyModSubsite, setApplyModSubsite] = useState<SubsiteId | 'chat' | null>(null);
  const [appliedSubsites, setAppliedSubsites] = useState<Set<string>>(() => new Set());
  const [contextMediaModalOpen, setContextMediaModalOpen] = useState(false);
  const [dockOpenSignal, setDockOpenSignal] = useState(0);
  const [dockStopSignal, setDockStopSignal] = useState(0);
  const [dockTogglePlaySignal, setDockTogglePlaySignal] = useState(0);
  const [dockExternalRequest, setDockExternalRequest] = useState<{
    url: string;
    title?: string;
    nonce: number;
  } | null>(null);

  // ── Firestore Live Collections (All Connected to Exact Rules Paths) ──
  const [livePosts, setLivePosts] = useState<PortalPost[]>([]);
  const [olderLivePosts, setOlderLivePosts] = useState<PortalPost[]>([]);
  const [hasMoreLivePosts, setHasMoreLivePosts] = useState(false);
  const [loadingMorePosts, setLoadingMorePosts] = useState(false);
  const lastLivePostDocRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [liveGirlsPosts, setLiveGirlsPosts] = useState<GirlsPost[]>([]);
  const [liveCommentsByPost, setLiveCommentsByPost] = useState<Record<string, PostComment[]>>({});
  const [liveProfiles, setLiveProfiles] = useState<PublicProfile[]>([]);
  const [liveDatingCards, setLiveDatingCards] = useState<PublicProfile[]>([]);
  const [serverAgeStatus, setServerAgeStatus] = useState<'13_17' | '18_plus' | 'unknown' | null>(null);
  const [livePublicRooms, setLivePublicRooms] = useState<ChatRoom[]>([]);
  const [liveDirectRooms, setLiveDirectRooms] = useState<ChatRoom[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string>(activeHub.defaultRoomId);
  const [datingLikedUids, setDatingLikedUids] = useState<Set<string>>(() => new Set());
  const [datingInboundLikes, setDatingInboundLikes] = useState<Set<string>>(() => new Set());
  const [contextMediaSettings, setContextMediaSettings] = useState<ContextMediaSetting[]>([]);
  const [nativeSlots, setNativeSlots] = useState<NativeSlotCard[]>([]);
  const [systemPersonas, setSystemPersonas] = useState<SystemPersona[]>([]);
  const [globalConfig, setGlobalConfig] = useState<GlobalPortalConfig>(DEFAULT_GLOBAL_CONFIG);

  // ── Admin / Founder Collections (Subscribed Strictly When Authorized) ──
  const [roleAssignments, setRoleAssignments] = useState<Record<string, UserRoleAssignment>>({});
  const [applications, setApplications] = useState<ModeratorApplication[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [triageItems, setTriageItems] = useState<TriageItem[]>([]);
  const [affiliateLinks, setAffiliateLinks] = useState<AffiliateLink[]>([]);
  const [editorialArticles, setEditorialArticles] = useState<EditorialArticle[]>([]);
  const [abExperiments, setAbExperiments] = useState<AbExperiment[]>([]);

  // ── Local Interaction Sets ────────────────────────────────────────
  const [likedPostIds, setLikedPostIds] = useState<Set<string>>(() =>
    loadStringSet(LIKES_STORAGE_KEY),
  );
  const [favoritePostIds, setFavoritePostIds] = useState<Set<string>>(() =>
    loadStringSet(FAVORITES_STORAGE_KEY),
  );
  const [votedPollMap, setVotedPollMap] = useState<Record<string, number>>(() =>
    loadNumberMap(VOTED_POLLS_STORAGE_KEY),
  );

  const toastTimerRef = useRef<number | null>(null);
  const notify = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 3400);
  }, []);

  // ── Sync Theme, Persona Alias & Browser Back/Forward Navigation ───
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-ambiance', ambianceId);
  }, [ambianceId]);

  useEffect(() => {
    document.documentElement.setAttribute('data-decorations', skinPrefs.decorationsMode);
  }, [skinPrefs.decorationsMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-milk-glass', milkGlassEnabled ? 'on' : 'off');
    saveMilkGlass(milkGlassEnabled);
  }, [milkGlassEnabled]);

  // Capture incoming ?invite=<uid> referral link before Google Sign-In popup
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const rawInvite = params.get('invite')?.trim() || '';
      if (rawInvite && /^[a-zA-Z0-9_-]{1,128}$/.test(rawInvite)) {
        window.sessionStorage.setItem('chatfxp-pending-invite-uid', rawInvite);
        params.delete('invite');
        const nextQuery = params.toString();
        const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // ignore storage/history restrictions
    }
  }, []);

  useEffect(() => {
    return subscribeTopicFromMedia((detail) => {
      const prefix = detail.provider === 'youtube' ? 'מה דעתכם על הסרטון?' : 'תשמעו את זה';
      const suggestedTitle = detail.titleHe ? `${prefix} · ${detail.titleHe}` : prefix;
      setActiveTab('home');
      setShowHomeHubOverview(false);
      if (
        activeSubsite === 'dating' ||
        activeSubsite === 'shlish' ||
        activeSubsite === 'babylee'
      ) {
        setActiveSubsite('forum');
      }
      setComposerPrefill({
        title: suggestedTitle.slice(0, VALIDATION_LIMITS.titleMax),
        mediaUrl: detail.url,
        focusMode: 'default',
      });
      setComposerOpen(true);
    });
  }, [activeSubsite]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ALIAS_STORAGE_KEY, JSON.stringify(personaAlias));
    } catch {
      // ignore
    }
  }, [personaAlias]);

  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      const profileId = params.get('profile');
      if (profileId) {
        const found = findSimulatedProfile(profileId);
        if (found) setPeekProfile(found);
      }
      const subParam = params.get('subsite');
      if (subParam === 'reels') {
        setActiveTab('video');
        return;
      }
      const resolved = resolveInitialSubsiteFromUrl(customDomains);
      setActiveSubsite(resolved);
      setActiveRoomId(getPortalHubById(resolved).defaultRoomId);
      setShowHomeHubOverview(false);
      setActiveTab('home');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [customDomains]);

  // ── Derived RBAC Permissions (Mirroring Server-Side firestore.rules) ──
  const isFounderEmail =
    Boolean(authUser?.emailVerified) &&
    (authUser?.email || '').toLowerCase() === FOUNDER_EMAIL;

  const actualRole: UserRoleTier = useMemo(() => {
    if (!authUser) return 'user';
    if (isFounderEmail) return 'founder';
    return userRoleDoc?.role || 'user';
  }, [authUser, isFounderEmail, userRoleDoc]);

  const isActualFounder = actualRole === 'founder';
  const isActualGlobalAdmin = actualRole === 'founder' || actualRole === 'admin';
  const actualAssignedSubsites = useMemo(
    () => (userRoleDoc?.assignedSubsites ? [...userRoleDoc.assignedSubsites] : []),
    [userRoleDoc],
  );

  const effectiveRole: UserRoleTier =
    isActualFounder && rolePreview ? rolePreview.role : actualRole;
  const effectiveAssignedSubsites: string[] =
    isActualFounder && rolePreview
      ? rolePreview.role === 'sub_admin'
        ? [rolePreview.subsite]
        : []
      : actualAssignedSubsites;

  const canOpenGovernance =
    isActualGlobalAdmin ||
    actualRole === 'system_user' ||
    (actualRole === 'sub_admin' && actualAssignedSubsites.length > 0);

  const canModerateActiveSubsite = useMemo(() => {
    if (!authUser) return false;
    if (effectiveRole === 'founder' || effectiveRole === 'admin') return true;
    if (effectiveRole === 'sub_admin') {
      return effectiveAssignedSubsites.includes(activeSubsite);
    }
    return false;
  }, [authUser, effectiveRole, effectiveAssignedSubsites, activeSubsite]);

  const canUseEditorialPersonas =
    Boolean(authUser) && (effectiveRole === 'founder' || effectiveRole === 'system_user');

  const canManageContextMedia =
    Boolean(authUser) &&
    (isActualGlobalAdmin ||
      (actualRole === 'sub_admin' &&
        (actualAssignedSubsites.includes(activeSubsite) ||
          actualAssignedSubsites.includes('chat'))));

  const canAccessGirls =
    Boolean(authUser) &&
    (isActualGlobalAdmin || currentUserProfile?.gender === 'female');

  const ssoInfo = useMemo(() => getCrossSubdomainSsoInfo(authUser), [authUser]);

  // ── Shared Google Auth + Cross-Subdomain SSO Sync ─────────────────
  useEffect(() => {
    void getRedirectResult(auth)
      .then((cred) => {
        if (cred?.user) {
          setOtpSession(null);
          void syncCrossSubdomainSsoSession(cred.user);
          notify('התחברת בהצלחה עם Google לכל מתחמי chatfxp.com');
        }
      })
      .catch(() => {
        // Redirect result is optional; errors are handled on interactive attempts
      });

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        setCurrentUserProfile(null);
        setUserRoleDoc(null);
        setRolePreview(null);
        setAcceptedInviteName(null);
        setPersonalSpace(loadPersonalSpace(null));
        return;
      }

      setPersonalSpace(loadPersonalSpace(user.uid));
      void syncCrossSubdomainSsoSession(user);

      try {
        const pubRef = doc(db, 'publicProfiles', user.uid);
        const pubSnap = await getDoc(pubRef);

        if (pubSnap.exists()) {
          const data = pubSnap.data() as PublicProfile;
          setCurrentUserProfile({
            ...data,
            uid: user.uid,
            createdAtMs: tsToMs(data.createdAt),
          });
        } else if (!user.emailVerified) {
          // Security invariant: unverified email accounts must verify their email before DB provisioning
          notify('נא לאמת את כתובת האימייל בקישור שנשלח אליך כדי להפעיל את הפרופיל.');
        } else {
          const rawName = (user.displayName || user.email?.split('@')[0] || 'חבר קהילה')
            .trim()
            .slice(0, VALIDATION_LIMITS.displayNameMax);
          const displayName = rawName.length >= 2 ? rawName : 'חבר קהילה';
          const baseHandle = sanitizeHandle(
            (user.email?.split('@')[0] || displayName).slice(0, 18),
            `member_${user.uid.slice(0, 6)}`,
          );
          const avatarUrl = (user.photoURL || ENRICHED_AVATARS[0].url).slice(
            0,
            VALIDATION_LIMITS.avatarUrlMax,
          );
          const { locale, countryCode } = detectSafeLocaleAndCountry();
          let pendingAge: '13_17' | '18_plus' | undefined;
          try {
            const storedAge = window.sessionStorage.getItem('chatfxp-pending-age-attestation');
            if (storedAge === '13_17' || storedAge === '18_plus') {
              pendingAge = storedAge;
              window.sessionStorage.removeItem('chatfxp-pending-age-attestation');
            }
          } catch {
            // ignore storage errors
          }

          const candidateHandles = [
            `${baseHandle}_${user.uid.slice(0, 4)}`,
            `${baseHandle}_${user.uid.slice(0, 6)}`,
            `m_${user.uid.slice(0, 8)}`,
            `u_${user.uid.slice(0, 14)}`,
          ].map((h) => h.slice(0, VALIDATION_LIMITS.handleMax));

          const didProvision = await runTransaction(db, async (tx) => {
            const existingPub = await tx.get(pubRef);
            if (existingPub.exists()) {
              return false;
            }

            let chosenHandle = candidateHandles[candidateHandles.length - 1];
            let chosenHandleKey = normalizeHandleKey(chosenHandle);
            for (const candidate of candidateHandles) {
              const key = normalizeHandleKey(candidate);
              const handleSnap = await tx.get(doc(db, 'handles', key));
              if (!handleSnap.exists() || handleSnap.data()?.uid === user.uid) {
                chosenHandle = candidate;
                chosenHandleKey = key;
                break;
              }
            }

            tx.set(doc(db, 'handles', chosenHandleKey), {
              uid: user.uid,
              handle: chosenHandle,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });

            // Fail-closed: client-created profiles start non-adult & non-discoverable until server-only ageStatus/{uid} verifies 18_plus.
            tx.set(pubRef, {
              uid: user.uid,
              displayName,
              handle: chosenHandle,
              handleKey: chosenHandleKey,
              avatarUrl,
              bio: '',
              city: 'תל אביב-יפו',
              topics: ['טכנולוגיה', 'מוזיקה'],
              flowers: 5,
              postsCount: 0,
              isDiscoverable: false,
              isAdult: false,
              isOnline: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });

            tx.set(
              doc(db, 'users', user.uid),
              {
                uid: user.uid,
                email: (user.email || '').slice(0, 120),
                autoGpsEnabled: false,
                theme,
                savedPostIds: [],
                savedPlaylistUrls: [],
                hobbies: [],
                pets: [],
                moodStatus: '',
                datingActive: false,
                consentEssential: true,
                consentAnalytics: true,
                consentMarketing: false,
                consentUpdatedAt: serverTimestamp(),
                privacyPolicyVersion: PRIVACY_POLICY_VERSION,
                termsAcceptedAt: serverTimestamp(),
                locale,
                countryCode,
                ...(pendingAge ? { ageAttestation: pendingAge } : {}),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              },
              { merge: true },
            );
            return true;
          });

          if (didProvision && !onboardingResolvedUidsRef.current.has(user.uid)) {
            let localSeenProvision = false;
            try {
              localSeenProvision =
                window.localStorage.getItem(`chatfxp-onboarding-v1-${user.uid}`) === '1';
            } catch {
              localSeenProvision = false;
            }
            if (!localSeenProvision) {
              onboardingResolvedUidsRef.current.add(user.uid);
              // Open first-login onboarding & invite-friends flow once for newly provisioned real users
              setOnboardingStep(1);
              setOnboardingOpen(true);
            }
          }
        }

        // Process any incoming ?invite=<uid> referral atomically without duplicate friendships
        if (user.emailVerified) {
          try {
            const pendingInviteUid = window.sessionStorage.getItem('chatfxp-pending-invite-uid');
            if (
              pendingInviteUid &&
              /^[a-zA-Z0-9_-]{1,128}$/.test(pendingInviteUid) &&
              pendingInviteUid !== user.uid
            ) {
              window.sessionStorage.removeItem('chatfxp-pending-invite-uid');
              const sortedPair = [user.uid, pendingInviteUid].sort();
              const friendshipId = sortedPair.join('__');
              const legacyFriendshipId = sortedPair.join('_');
              const [inviterSnap, canonicalSnap, legacySnap] = await Promise.all([
                getDoc(doc(db, 'publicProfiles', pendingInviteUid)),
                getDoc(doc(db, 'friendships', friendshipId)),
                getDoc(doc(db, 'friendships', legacyFriendshipId)),
              ]);
              const inviterName = inviterSnap.exists()
                ? ((inviterSnap.data() as PublicProfile).displayName || 'חבר מהקהילה')
                : 'חבר מהקהילה';
              if (!canonicalSnap.exists() && !legacySnap.exists()) {
                await setDoc(doc(db, 'friendships', friendshipId), {
                  requesterId: user.uid,
                  recipientId: pendingInviteUid,
                  participantIds: sortedPair,
                  status: 'pending',
                  sharedTopic: 'הזמנת חבר',
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
              }
              setAcceptedInviteName(inviterName);
              if (!onboardingResolvedUidsRef.current.has(user.uid)) {
                onboardingResolvedUidsRef.current.add(user.uid);
                setOnboardingStep(2);
                setOnboardingOpen(true);
              }
            }
          } catch (inviteErr) {
            console.warn('Referral invite processing skipped:', inviteErr);
          }
        }
      } catch (err) {
        console.error('Profile auto-provisioning error:', err);
        void reportPortalFriction({
          kind: 'auth_failure',
          title: 'שגיאה ביצירת פרופיל ראשוני',
          details: err instanceof Error ? err.message : String(err),
          subsite: activeSubsite,
          reporterUid: user.uid,
        });
      }
    });

    const unsubSso = subscribeCrossSubdomainSso((evt) => {
      if (evt.type === 'signed_out' && auth.currentUser) {
        void signOut(auth);
      }
    });

    return () => {
      unsubAuth();
      unsubSso();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Subscribe to Current User's Live Public Profile, Private Settings & Role ──
  useEffect(() => {
    if (!authUser || !authUser.emailVerified) return;

    const unsubPub = onSnapshot(
      doc(db, 'publicProfiles', authUser.uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as PublicProfile;
          setCurrentUserProfile((prev) => ({
            ...data,
            uid: authUser.uid,
            datingActive: prev?.datingActive ?? false,
            datingAge: prev?.datingAge,
            datingLookingFor: prev?.datingLookingFor,
            gender: prev?.gender,
            ageGroup: prev?.ageGroup,
            createdAtMs: tsToMs(data.createdAt),
          }));
          if (data.city) setDetectedCity(data.city);
        }
      },
      (err) => console.warn('publicProfile listener:', err.message),
    );

    const unsubPriv = onSnapshot(
      doc(db, 'users', authUser.uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as {
            consentAnalytics?: boolean;
            consentMarketing?: boolean;
            consentUpdatedAt?: Timestamp | string;
            privacyPolicyVersion?: string;
            locale?: string;
            countryCode?: string;
            ageAttestation?: '13_17' | '18_plus';
            savedPostIds?: string[];
            gender?: MemberGender;
            ageGroup?: PublicProfile['ageGroup'];
            datingActive?: boolean;
            datingAge?: number;
            datingLookingFor?: string;
          };
          const consentTs =
            typeof data.consentUpdatedAt === 'string'
              ? data.consentUpdatedAt
              : data.consentUpdatedAt && typeof data.consentUpdatedAt === 'object' && 'toDate' in data.consentUpdatedAt
                ? data.consentUpdatedAt.toDate().toISOString()
                : undefined;
          setPrivacyConsent({
            essentialLocked: true,
            analyticsPersonalization: data.consentAnalytics ?? true,
            marketingAttribution: data.consentMarketing ?? false,
            privacyPolicyVersion: data.privacyPolicyVersion,
            locale: data.locale,
            countryCode: data.countryCode,
            ageAttestation: data.ageAttestation,
            updatedAt: consentTs,
          });
          setCurrentUserProfile((prev) =>
            prev
              ? {
                  ...prev,
                  gender: data.gender ?? prev.gender,
                  ageGroup: data.ageGroup ?? prev.ageGroup,
                  datingActive: data.datingActive ?? prev.datingActive,
                  datingAge: typeof data.datingAge === 'number' ? data.datingAge : prev.datingAge,
                  datingLookingFor: data.datingLookingFor ?? prev.datingLookingFor,
                }
              : prev,
          );
          if (Array.isArray(data.savedPostIds) && data.savedPostIds.length > 0) {
            setFavoritePostIds(new Set(data.savedPostIds));
          }
        }
      },
      (err) => console.warn('private user listener:', err.message),
    );

    const unsubRole = onSnapshot(
      doc(db, 'userRoles', authUser.uid),
      (snap) => {
        setUserRoleDoc(snap.exists() ? (snap.data() as UserRoleAssignment) : null);
      },
      () => setUserRoleDoc(null),
    );

    const unsubAgeStatus = onSnapshot(
      doc(db, 'ageStatus', authUser.uid),
      (snap) => {
        if (!snap.exists()) {
          setServerAgeStatus(null);
          return;
        }
        const status = (snap.data() as { status?: unknown }).status;
        if (status === '18_plus' || status === '13_17' || status === 'unknown') {
          setServerAgeStatus(status);
        } else {
          setServerAgeStatus('unknown');
        }
      },
      () => setServerAgeStatus(null),
    );

    return () => {
      unsubPub();
      unsubPriv();
      unsubRole();
      unsubAgeStatus();
    };
  }, [authUser]);

  const isDatingSubsite =
    activeSubsite === 'dating' || activeSubsite === 'shlish' || activeSubsite === 'babylee';

  // ── Community Firestore Streams (Active Strictly After Firebase Authentication) ──
  useEffect(() => {
    if (!authReady || !authUser) {
      setLivePosts([]);
      setOlderLivePosts([]);
      setHasMoreLivePosts(false);
      lastLivePostDocRef.current = null;
      setLiveProfiles([]);
      setLivePublicRooms([]);
      return;
    }

    let cancelled = false;
    const POSTS_PAGE_SIZE = 25;
    const qPosts = query(
      collection(db, 'posts'),
      where('isPublic', '==', true),
      orderBy('createdAt', 'desc'),
      orderBy(documentId(), 'desc'),
      limit(POSTS_PAGE_SIZE),
    );
    const unsubPosts = onSnapshot(
      qPosts,
      (snap) => {
        setLivePosts(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<PortalPost, 'id'>),
          })),
        );
        if (!lastLivePostDocRef.current) {
          lastLivePostDocRef.current = snap.docs[snap.docs.length - 1] ?? null;
          setHasMoreLivePosts(snap.docs.length === POSTS_PAGE_SIZE);
        }
      },
      (err) => console.warn('posts listener:', err.message),
    );

    // One-time bounded fetch for discoverable profiles (changes infrequently)
    if (authUser.emailVerified) {
      const qProfiles = query(
        collection(db, 'publicProfiles'),
        where('isDiscoverable', '==', true),
        where('isAdult', '==', true),
        limit(35),
      );
      void getDocs(qProfiles)
        .then((snap) => {
          if (cancelled) return;
          setLiveProfiles(
            snap.docs.map((d) => {
              const data = d.data() as PublicProfile;
              return {
                ...data,
                uid: d.id,
                datingActive: false,
                datingAge: undefined,
                datingLookingFor: undefined,
                createdAtMs: tsToMs(data.createdAt),
              };
            }),
          );
        })
        .catch((err: unknown) => {
          console.warn('profiles fetch:', err instanceof Error ? err.message : String(err));
        });
    } else {
      setLiveProfiles([]);
    }

    // Live public chat rooms list (bounded to 30)
    const qRooms = query(
      collection(db, 'chatRooms'),
      where('isPublic', '==', true),
      limit(30),
    );
    const unsubRooms = onSnapshot(
      qRooms,
      (snap) => {
        setLivePublicRooms(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ChatRoom, 'id'>),
          })),
        );
      },
      (err) => console.warn('chatRooms listener:', err.message),
    );

    // One-time fetches for slow-changing portal config & native slots
    void getDoc(doc(db, 'globalConfig', 'portal'))
      .then((snap) => {
        if (cancelled || !snap.exists()) return;
        setGlobalConfig({
          ...DEFAULT_GLOBAL_CONFIG,
          ...(snap.data() as Partial<GlobalPortalConfig>),
        });
      })
      .catch(() => {});

    void getDocs(query(collection(db, 'nativeSlots'), where('isActive', '==', true), limit(15)))
      .then((snap) => {
        if (cancelled) return;
        setNativeSlots(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NativeSlotCard, 'id'>) })),
        );
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      unsubPosts();
      unsubRooms();
    };
  }, [authReady, authUser, governanceOpen]);

  const loadMorePosts = useCallback(async () => {
    if (!authUser || loadingMorePosts || !hasMoreLivePosts || !lastLivePostDocRef.current) return;
    setLoadingMorePosts(true);
    try {
      const PAGE_SIZE = 25;
      const snap = await getDocs(
        query(
          collection(db, 'posts'),
          where('isPublic', '==', true),
          orderBy('createdAt', 'desc'),
          orderBy(documentId(), 'desc'),
          startAfter(lastLivePostDocRef.current),
          limit(PAGE_SIZE),
        ),
      );
      if (snap.docs.length > 0) {
        lastLivePostDocRef.current = snap.docs[snap.docs.length - 1];
        const nextPage: PortalPost[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PortalPost, 'id'>),
        }));
        setOlderLivePosts((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          return [...prev, ...nextPage.filter((p) => !existingIds.has(p.id))];
        });
      }
      setHasMoreLivePosts(snap.docs.length === PAGE_SIZE);
    } catch (err) {
      console.warn('loadMorePosts:', err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingMorePosts(false);
    }
  }, [authUser, loadingMorePosts, hasMoreLivePosts]);

  // Opted-in 18+ dating cards (one-time bounded fetch, strictly gated on adult status & dating subsite)
  useEffect(() => {
    if (
      !authReady ||
      !authUser ||
      !authUser.emailVerified ||
      serverAgeStatus !== '18_plus' ||
      !isDatingSubsite
    ) {
      if (!authUser || serverAgeStatus !== '18_plus') {
        setLiveDatingCards([]);
      }
      return;
    }
    let cancelled = false;
    const qDating = query(
      collection(db, 'datingCards'),
      where('isActive', '==', true),
      limit(25),
    );
    void getDocs(qDating)
      .then((snap) => {
        if (cancelled) return;
        setLiveDatingCards(
          snap.docs
            .map((d) => {
              const data = d.data() as {
                uid?: string;
                displayName?: string;
                avatarUrl?: string;
                city?: string;
                bio?: string;
                topics?: string[];
                datingAge?: number;
                lookingFor?: string;
                isActive?: boolean;
                createdAt?: Timestamp | string;
              };
              if (!Number.isInteger(data.datingAge) || (data.datingAge as number) < 18) return null;
              return {
                uid: d.id,
                displayName: data.displayName || 'חבר קהילה',
                handle: d.id.slice(0, 16),
                avatarUrl: data.avatarUrl || '',
                bio: data.bio || '',
                city: data.city || '',
                topics: Array.isArray(data.topics) ? data.topics : [],
                flowers: 0,
                postsCount: 0,
                datingActive: Boolean(data.isActive),
                datingAge: data.datingAge,
                datingLookingFor: data.lookingFor || '',
                isDiscoverable: true,
                isAdult: true,
                isOnline: false,
                createdAt: data.createdAt,
                createdAtMs: tsToMs(data.createdAt),
              } as PublicProfile;
            })
            .filter((x): x is PublicProfile => x !== null),
        );
      })
      .catch(() => {
        if (!cancelled) setLiveDatingCards([]);
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, authUser, serverAgeStatus, isDatingSubsite]);

  // ── Protected Girls Subsite Stream (Strictly When Female/Admin & Viewing Girls Subsite) ──
  useEffect(() => {
    if (!canAccessGirls || activeSubsite !== 'girls') {
      if (!canAccessGirls) setLiveGirlsPosts([]);
      return;
    }
    const qGirls = query(
      collection(db, 'girlsPosts'),
      where('isPublic', '==', true),
      orderBy('createdAt', 'desc'),
      orderBy(documentId(), 'desc'),
      limit(25),
    );
    const unsub = onSnapshot(
      qGirls,
      (snap) => {
        setLiveGirlsPosts(
          snap.docs.map((d) => ({
            id: d.id,
            subsite: 'girls',
            ...(d.data() as Omit<GirlsPost, 'id' | 'subsite'>),
          })),
        );
      },
      () => {},
    );
    return () => unsub();
  }, [canAccessGirls, activeSubsite]);

  // ── Context Media One-Time Fetch (Authenticated Only, Re-fetched After Editor/Governance) ──
  useEffect(() => {
    if (!authReady || !authUser) {
      setContextMediaSettings([]);
      return;
    }
    let cancelled = false;
    const qContext = isActualGlobalAdmin
      ? query(collection(db, 'contextMedia'), limit(60))
      : query(collection(db, 'contextMedia'), where('isActive', '==', true), limit(40));

    void getDocs(qContext)
      .then((snap) => {
        if (cancelled) return;
        setContextMediaSettings(
          snap.docs.map((d) => {
            const raw = d.data() as Partial<ContextMediaSetting>;
            return {
              contextKey: raw.contextKey || d.id,
              scopeType: raw.scopeType || 'section',
              targetId: raw.targetId || d.id,
              subsite: raw.subsite || 'forum',
              provider: raw.provider || 'spotify',
              mediaKind: raw.mediaKind || 'playlist',
              sourceUrl: raw.sourceUrl || '',
              embedUrl: raw.embedUrl || '',
              titleHe: raw.titleHe || '',
              subtitleHe: raw.subtitleHe || '',
              isActive: raw.isActive ?? true,
              updatedBy: raw.updatedBy || '',
              updatedAt: raw.updatedAt,
            };
          }),
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [authReady, authUser, isActualGlobalAdmin, contextMediaModalOpen, governanceOpen]);

  // ── Direct Chat Rooms (Signed-In Only) ────────────────────────────
  useEffect(() => {
    if (!authUser) {
      setLiveDirectRooms([]);
      return;
    }

    const qDirect = query(
      collection(db, 'chatRooms'),
      where('participantIds', 'array-contains', authUser.uid),
      limit(30),
    );
    const unsubDirect = onSnapshot(
      qDirect,
      (snap) => {
        setLiveDirectRooms(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatRoom, 'id'>) })),
        );
      },
      () => {},
    );

    return () => {
      unsubDirect();
    };
  }, [authUser]);

  // ── Mutual Dating Likes (Strictly Adult Users Inside Dating Subsites) ──
  useEffect(() => {
    if (!authUser || !authUser.emailVerified || serverAgeStatus !== '18_plus' || !isDatingSubsite) {
      if (!authUser || serverAgeStatus !== '18_plus') {
        setDatingLikedUids(new Set());
        setDatingInboundLikes(new Set());
      }
      return;
    }

    const qLikesOut = query(
      collection(db, 'datingLikes'),
      where('fromUid', '==', authUser.uid),
      limit(40),
    );
    const unsubLikesOut = onSnapshot(
      qLikesOut,
      (snap) => {
        const next = new Set<string>();
        snap.forEach((d) => {
          const toUid = (d.data() as { toUid?: string }).toUid;
          if (toUid) next.add(toUid);
        });
        setDatingLikedUids(next);
      },
      () => {},
    );

    const qLikesIn = query(
      collection(db, 'datingLikes'),
      where('toUid', '==', authUser.uid),
      limit(40),
    );
    const unsubLikesIn = onSnapshot(
      qLikesIn,
      (snap) => {
        const next = new Set<string>();
        snap.forEach((d) => {
          const fromUid = (d.data() as { fromUid?: string }).fromUid;
          if (fromUid) next.add(fromUid);
        });
        setDatingInboundLikes(next);
      },
      () => {},
    );

    return () => {
      unsubLikesOut();
      unsubLikesIn();
    };
  }, [authUser, serverAgeStatus, isDatingSubsite]);

  // ── System Personas One-Time Fetch ────────────────────────────────
  useEffect(() => {
    if (!authUser) {
      setSystemPersonas([]);
      return;
    }
    let cancelled = false;
    const qPersonas = isActualGlobalAdmin
      ? query(collection(db, 'systemPersonas'), limit(30))
      : query(collection(db, 'systemPersonas'), where('isActive', '==', true), limit(20));
    void getDocs(qPersonas)
      .then((snap) => {
        if (cancelled) return;
        setSystemPersonas(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SystemPersona, 'id'>) })),
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [authUser, isActualGlobalAdmin, governanceOpen]);

  // ── Governance Admin Streams (Only When Modal Open & Authorized) ──
  useEffect(() => {
    if (!governanceOpen || !authUser || !isActualGlobalAdmin) return;

    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, 'userRoles'), limit(80)),
        (snap) => {
          const map: Record<string, UserRoleAssignment> = {};
          snap.docs.forEach((d) => {
            map[d.id] = { uid: d.id, ...(d.data() as Omit<UserRoleAssignment, 'uid'>) };
          });
          setRoleAssignments(map);
        },
        () => {},
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'moderatorApplications'), orderBy('createdAt', 'desc'), limit(60)),
        (snap) => {
          setApplications(
            snap.docs.map((d) => {
              const raw = d.data() as Omit<ModeratorApplication, 'id'>;
              return { id: d.id, ...raw, createdAtMs: tsToMs(raw.createdAt) };
            }),
          );
        },
        () => {},
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'triageItems'), orderBy('createdAt', 'desc'), limit(60)),
        (snap) => {
          setTriageItems(
            snap.docs.map((d) => {
              const raw = d.data() as Omit<TriageItem, 'id'>;
              return { id: d.id, ...raw, createdAtMs: tsToMs(raw.createdAt) };
            }),
          );
        },
        () => {},
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'editorialArticles'), orderBy('updatedAt', 'desc'), limit(40)),
        (snap) => {
          setEditorialArticles(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EditorialArticle, 'id'>) })),
          );
        },
        () => {},
      ),
    );

    if (isActualFounder) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(60)),
          (snap) => {
            setAuditLogs(
              snap.docs.map((d) => {
                const raw = d.data() as Omit<AuditLogEntry, 'id'>;
                return { id: d.id, ...raw, createdAtMs: tsToMs(raw.createdAt) };
              }),
            );
          },
          () => {},
        ),
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'affiliateLinks'), limit(50)),
          (snap) => {
            setAffiliateLinks(
              snap.docs.map((d) => ({ slug: d.id, ...(d.data() as Omit<AffiliateLink, 'slug'>) })),
            );
          },
          () => {},
        ),
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'abExperiments'), limit(30)),
          (snap) => {
            setAbExperiments(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AbExperiment, 'id'>) })),
            );
          },
          () => {},
        ),
      );
    }

    return () => unsubs.forEach((u) => u());
  }, [governanceOpen, authUser, isActualGlobalAdmin, isActualFounder]);

  // ── Merged Community Data (Live Firestore User Posts + Paginated Older Posts + 50-User AI Worker Cron & Planner + Localized RSS) ──
  const basePosts = useMemo(() => {
    const merged: PortalPost[] = [];
    const seen = new Set<string>();
    for (const p of [...(livePosts ?? []), ...(olderLivePosts ?? [])]) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      merged.push({
        ...p,
        author_type: p.author_type || (p.postedAsPersonaId ? 'ai_worker' : 'user'),
        source: p.source || 'firestore',
      });
    }
    const aiWorkerSeeds: PortalPost[] = [
      ...aiWorkerCronPosts.map((p) => ({
        ...p,
        author_type: 'ai_worker' as const,
        source: p.source || ('ai_worker_cron' as const),
      })),
      ...(simState.enabled
        ? simGeneratedPosts.map((p) => ({
            ...p,
            author_type: 'ai_worker' as const,
            source: p.source || ('sim_planner' as const),
          }))
        : []),
      ...(simState.enabled
        ? SIMULATED_COMMUNITY_POSTS_PACK.map((p) => ({
            ...p,
            author_type: 'ai_worker' as const,
            source: 'sim_planner' as const,
          }))
        : []),
      ...INSTANT_DISCOVERY_FEED_POSTS.map((p) => ({
        ...p,
        author_type: 'ai_worker' as const,
        source: p.source || ('rss_localized' as const),
      })),
      ...[
        ...INITIAL_COMMUNITY_POSTS,
        ...NEW_SUBSITES_SEED_POSTS,
        ...STAGE_SEED_POSTS,
        ...NEW_THREE_SUBSITES_POSTS,
      ].map((p) => ({
        ...p,
        author_type: 'ai_worker' as const,
        source: 'rss_localized' as const,
      })),
    ];
    for (const seed of aiWorkerSeeds) {
      if (!seen.has(seed.id)) {
        seen.add(seed.id);
        merged.push(seed);
      }
    }
    return merged;
  }, [livePosts, aiWorkerCronPosts, simState.enabled, simGeneratedPosts]);

  // ── Extracted In-House Social Loop Hooks (Zero Firestore Quota Burn) ──
  const currentActorName =
    currentUserProfile?.displayName || authUser?.displayName || 'אני';
  const currentActorAvatar =
    localAvatarOverride || currentUserProfile?.avatarUrl || authUser?.photoURL || '';

  const {
    setSimDmRooms,
    simDmMessagesMap,
    simMatchedUids,
    simTypingByRoom,
    simDirectChatRooms,
    unreadCountByRoom,
    simDmUnreadTotal,
    scheduleSimAutoReply,
    handleSendSimMessage,
    handleDeleteSimMessage,
    clearAllSimDmUnread,
    markProfileMatched,
  } = useSimDmLoop({
    activeRoomId,
    currentUid: authUser?.uid || null,
    currentDisplayName: currentActorName,
    currentAvatarUrl: currentActorAvatar,
    notify,
  });

  const {
    simLikesDelta,
    simCommentsByPost,
    simNotifications,
    scheduleAutoReactionsForNewPost,
    scheduleThreadFollowUpReply,
    addLocalReplyFromInbox,
    markSimNotifRead,
    markAllSimNotifsRead,
  } = useSimPostReactions({
    enabled: simState.enabled,
    basePosts,
    currentUid: authUser?.uid || null,
    currentDisplayName: currentActorName,
    currentAvatarUrl: currentActorAvatar,
    notify,
  });

  const allPosts = useMemo(
    () =>
      basePosts.map((post) => {
        const delta = simLikesDelta[post.id] || 0;
        const extraComments = simCommentsByPost[post.id]?.length || 0;
        if (!delta && !extraComments) return post;
        return {
          ...post,
          likesCount: post.likesCount + delta,
          commentsCount: post.commentsCount + extraComments,
        };
      }),
    [basePosts, simLikesDelta, simCommentsByPost],
  );

  // ── Community Safety, User Blocking & Admin Moderation Queue ──
  const [reportTarget, setReportTarget] = useState<ReportTargetDraft | null>(null);
  const [safetyQueueOpen, setSafetyQueueOpen] = useState(false);

  const communitySafety = useCommunitySafety({
    uid: authUser?.uid || otpSession?.user.uid || null,
    displayName:
      currentUserProfile?.displayName ||
      authUser?.displayName ||
      otpSession?.user.displayName ||
      'חבר קהילה',
    isAdmin: isActualGlobalAdmin,
    onToast: notify,
  });

  const openReportModalForPost = useCallback((post: PortalPost) => {
    setReportTarget({
      targetType: 'post',
      targetId: post.id,
      targetTitle: post.title,
      targetAuthorId: post.authorId || '',
      targetAuthorName: post.isAnonymous ? 'חבר אנונימי' : post.authorName || 'חבר קהילה',
      subsite: post.subsite,
    });
  }, []);

  const openReportModalForProfile = useCallback((profile: PublicProfile) => {
    setReportTarget({
      targetType: 'user',
      targetId: profile.uid,
      targetTitle: `פרופיל: ${profile.displayName}`,
      targetAuthorId: profile.uid,
      targetAuthorName: profile.displayName,
      subsite: 'dating',
    });
  }, []);

  // Curated posts merging real friends (author_type='user') + 50-user AI workers (author_type='ai_worker'),
  // prioritizing unseen friend posts, interleaving AI persona/RSS posts, and enforcing blockedTags + globalSortMode + safety moderation in real time.
  const curatedPosts = useMemo(() => {
    const lowerBlocked = blockedTags.map((t) => t.trim().toLowerCase()).filter(Boolean);
    const politicalKeywords = ['פוליטיקה', 'ממשלה', 'בחירות', 'כנסת', 'מדיני', 'פוליטי'];
    const hidePolitics = lowerBlocked.includes('פוליטיקה');

    const activeInterest = activeInterestId
      ? PORTAL_INTERESTS.find((item) => item.id === activeInterestId) || null
      : null;

    const myUid = authUser?.uid || null;

    const filtered = allPosts.filter((post) => {
      if (communitySafety.removedPostIds.has(post.id)) return false;
      if (
        post.authorId &&
        (communitySafety.blockedAuthorIds.has(post.authorId) ||
          communitySafety.suspendedAuthorIds.has(post.authorId))
      ) {
        return false;
      }
      const tagsStr = Array.isArray(post.tags) ? post.tags.join(' ') : '';
      const hay = `${post.title} ${post.body} ${post.category} ${post.city} ${tagsStr}`.toLowerCase();
      if (hidePolitics && politicalKeywords.some((kw) => hay.includes(kw))) {
        return false;
      }
      if (lowerBlocked.length > 0 && lowerBlocked.some((tag) => hay.includes(tag))) {
        return false;
      }
      if (activeInterest) {
        const matchesKeyword = activeInterest.keywords.some((kw) => hay.includes(kw.toLowerCase()));
        if (!matchesKeyword && post.subsite !== activeInterest.targetSubsite) {
          return false;
        }
      }
      if (globalSortMode === 'friends') {
        const isRealUserPost = post.author_type === 'user';
        const isFriendOrSelf =
          isRealUserPost && (friendUids.has(post.authorId) || (myUid !== null && post.authorId === myUid));
        return isFriendOrSelf;
      }
      return true;
    });

    const nowMs = Date.now();
    const comparePosts = (a: PortalPost, b: PortalPost) => {
      const aTime = tsToMs(a.createdAt) || 0;
      const bTime = tsToMs(b.createdAt) || 0;
      if (globalSortMode === 'new' || globalSortMode === 'friends') return bTime - aTime;
      if (globalSortMode === 'top') return b.likesCount - a.likesCount || b.commentsCount - a.commentsCount;
      if (globalSortMode === 'rising' || globalSortMode === 'trending') {
        const ageA = Math.max(0.5, (nowMs - aTime) / 3_600_000);
        const ageB = Math.max(0.5, (nowMs - bTime) / 3_600_000);
        const velA = (a.likesCount + a.commentsCount * 3 + 2) / Math.pow(ageA + 1.5, 1.25);
        const velB = (b.likesCount + b.commentsCount * 3 + 2) / Math.pow(ageB + 1.5, 1.25);
        return velB - velA;
      }
      if (globalSortMode === 'hot') {
        return b.likesCount * 1.4 + b.commentsCount * 2.2 - (a.likesCount * 1.4 + a.commentsCount * 2.2);
      }
      // 'best': smart blend of karma, discussion & freshness
      const bestA = a.likesCount * 1.2 + a.commentsCount * 2.5 + (a.isPinned ? 100 : 0);
      const bestB = b.likesCount * 1.2 + b.commentsCount * 2.5 + (b.isPinned ? 100 : 0);
      return bestB - bestA;
    };

    if (globalSortMode === 'friends') {
      return [...filtered].sort(comparePosts);
    }

    // Partition into unseen friend posts, other real user posts, and 50-user AI worker / localized RSS posts
    const unseenFriendPosts: PortalPost[] = [];
    const otherUserPosts: PortalPost[] = [];
    const aiWorkerPosts: PortalPost[] = [];

    for (const post of filtered) {
      const isUserAuthor = post.author_type === 'user';
      if (isUserAuthor && friendUids.has(post.authorId) && !seenPostIds.has(post.id)) {
        unseenFriendPosts.push(post);
      } else if (isUserAuthor) {
        otherUserPosts.push(post);
      } else {
        aiWorkerPosts.push(post);
      }
    }

    unseenFriendPosts.sort(comparePosts);
    otherUserPosts.sort(comparePosts);
    aiWorkerPosts.sort(comparePosts);

    // New user with 0 friends (or no user posts): seamlessly surface rich discovery + AI persona + RSS localized feed personalized by preferred topics
    const preferredTopics = userProfileRecord?.preferred_topics || [];
    const userQueue = [...unseenFriendPosts, ...otherUserPosts];
    if (userQueue.length === 0) {
      return preferredTopics.length > 0
        ? sortPostsByPreferredTopics(aiWorkerPosts, preferredTopics)
        : aiWorkerPosts;
    }

    // Prioritize unseen friend posts at top (up to 2), then interleave 2 user posts : 1 AI worker post
    const orderedAiPosts =
      preferredTopics.length > 0
        ? sortPostsByPreferredTopics(aiWorkerPosts, preferredTopics)
        : aiWorkerPosts;
    const interleaved: PortalPost[] = [];
    let uIdx = 0;
    let aiIdx = 0;

    while (uIdx < unseenFriendPosts.length && uIdx < 2) {
      interleaved.push(userQueue[uIdx++]);
    }

    while (uIdx < userQueue.length || aiIdx < orderedAiPosts.length) {
      for (let k = 0; k < 2 && uIdx < userQueue.length; k++) {
        interleaved.push(userQueue[uIdx++]);
      }
      if (aiIdx < orderedAiPosts.length) {
        interleaved.push(orderedAiPosts[aiIdx++]);
      }
    }

    return interleaved;
  }, [
    allPosts,
    blockedTags,
    activeInterestId,
    globalSortMode,
    friendUids,
    seenPostIds,
    authUser?.uid,
    userProfileRecord?.preferred_topics,
    communitySafety.removedPostIds,
    communitySafety.blockedAuthorIds,
    communitySafety.suspendedAuthorIds,
  ]);

  const allGirlsPosts = useMemo(() => {
    const merged: GirlsPost[] = [...(liveGirlsPosts ?? [])];
    const seen = new Set(liveGirlsPosts.map((p) => p.id));
    for (const seed of GIRLS_SEED_POSTS) {
      if (!seen.has(seed.id)) {
        seen.add(seed.id);
        merged.push(seed);
      }
    }
    return merged;
  }, [liveGirlsPosts]);

  const combinedCommentsMap = useMemo<Record<string, PostComment[]>>(() => {
    const merged: Record<string, PostComment[]> = { ...SEED_POST_COMMENTS };
    for (const [postId, list] of Object.entries(liveCommentsByPost)) {
      merged[postId] = list;
    }
    for (const [postId, list] of Object.entries(simCommentsByPost)) {
      const base = merged[postId] ?? [];
      const seen = new Set(base.map((c) => c.id));
      const extras = (list ?? []).filter((c) => !seen.has(c.id));
      merged[postId] = [...base, ...extras];
    }
    return merged;
  }, [liveCommentsByPost, simCommentsByPost]);

  const allRooms = useMemo(() => {
    const byId = new Map<string, ChatRoom>();
    for (const r of DEFAULT_TOPIC_ROOMS) byId.set(r.id, r);
    for (const r of livePublicRooms) byId.set(r.id, r);
    for (const r of simDirectChatRooms) byId.set(r.id, r);
    for (const r of liveDirectRooms) byId.set(r.id, r);
    return Array.from(byId.values());
  }, [livePublicRooms, simDirectChatRooms, liveDirectRooms]);

  const communityMembers = useMemo(() => {
    const byId = new Map<string, PublicProfile>();
    for (const m of liveProfiles) byId.set(m.uid, m);
    for (const m of SYSTEM_DISCOVERY_PROFILES) {
      if (!byId.has(m.uid)) byId.set(m.uid, m);
    }
    if (simState.enabled) {
      const activeSimSet = new Set(simState.activeProfileIds);
      for (const m of SYSTEM_SIMULATED_PROFILES_50) {
        if (activeSimSet.has(m.uid) && !byId.has(m.uid)) {
          byId.set(m.uid, m);
        }
      }
    }
    for (const m of INITIAL_COMMUNITY_PROFILES) {
      if (!byId.has(m.uid)) byId.set(m.uid, m);
    }
    return Array.from(byId.values()).filter(
      (m) =>
        !communitySafety.blockedAuthorIds.has(m.uid) &&
        !communitySafety.suspendedAuthorIds.has(m.uid),
    );
  }, [
    liveProfiles,
    simState.enabled,
    simState.activeProfileIds,
    communitySafety.blockedAuthorIds,
    communitySafety.suspendedAuthorIds,
  ]);

  const simHealthChecks = useMemo(
    () =>
      runSiteSubsystemValidation({
        totalPosts: allPosts.length,
        totalMembers: communityMembers.length,
        datingActiveCount: communityMembers.filter((m) => m.datingActive !== false).length,
        activeSimCount: simState.enabled ? simState.activeProfileIds.length : 0,
        matrixTotalMessages: simMatrixResult.totalMessages,
        allUsersValidated50x50: simMatrixResult.allUsersValidated,
      }),
    [
      allPosts.length,
      communityMembers,
      simState.enabled,
      simState.activeProfileIds.length,
      simMatrixResult.totalMessages,
      simMatrixResult.allUsersValidated,
    ],
  );

  const matchedUids = useMemo(() => {
    const matches = new Set<string>(simMatchedUids);
    datingLikedUids.forEach((uid) => {
      if (datingInboundLikes.has(uid)) matches.add(uid);
    });
    return matches;
  }, [simMatchedUids, datingLikedUids, datingInboundLikes]);

  const matchedProfiles = useMemo(
    () => communityMembers.filter((m) => matchedUids.has(m.uid)),
    [communityMembers, matchedUids],
  );

  const viewedRoom = useMemo(
    () => allRooms.find((r) => r.id === activeRoomId) || allRooms[0] || null,
    [allRooms, activeRoomId],
  );

  // Strict Speaker Lock: true whenever the user is in a 1-on-1 personal DM with a non-circle contact
  const isViewingNonCirclePersonalDm = useMemo(
    () =>
      Boolean(
        isSimulatedDmRoomId(activeRoomId) ||
          (viewedRoom?.type === 'direct' &&
            !viewedRoom.participantIds?.some((id) => id.startsWith('circle-'))),
      ),
    [activeRoomId, viewedRoom],
  );

  useEffect(() => {
    socialCircle.setPersonalDmLocked(
      isViewingNonCirclePersonalDm,
      activeRoomId,
      authUser?.uid || otpSession?.user.uid || null,
    );
  }, [
    isViewingNonCirclePersonalDm,
    activeRoomId,
    authUser?.uid,
    otpSession?.user.uid,
    socialCircle.setPersonalDmLocked,
  ]);

  // ── Analytics, Follow Notifications (Cross-Hub Inbox) & Streak ────
  const { getPostStat, recordPostView, getAuthorSummary } = usePostAnalytics({
    uid: authUser?.uid || null,
    authReady,
    detectedCity,
    viewerAgeGroup: currentUserProfile?.ageGroup,
    viewerDatingAge: currentUserProfile?.datingAge,
  });

  const authorStatsSummary = useMemo(
    () => getAuthorSummary(authUser?.uid || null, allPosts),
    [getAuthorSummary, authUser?.uid, allPosts],
  );

  const postStatsById = useMemo(() => {
    const map: Record<string, PostStat> = {};
    for (const p of allPosts) {
      map[p.id] = getPostStat(p);
    }
    return map;
  }, [allPosts, getPostStat]);

  const {
    followedPostIds,
    notifications: followNotifications,
    unreadBySubsite: followUnreadBySubsite,
    toggleFollowPost,
    followPostSilently,
    markRead: markFollowRead,
    markAllRead: markAllFollowRead,
  } = useFollowNotifications({
    uid: authUser?.uid || null,
    posts: basePosts,
    orchestratedComments: SEED_POST_COMMENTS,
    subsiteCommentsMap: liveCommentsByPost,
    onNotifyToast: notify,
  });

  const notifications = useMemo(() => {
    const merged = [...(simNotifications ?? []), ...(followNotifications ?? [])];
    const seen = new Set<string>();
    return merged
      .filter((n) => {
        if (seen.has(n.id)) return false;
        seen.add(n.id);
        return true;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, 60);
  }, [simNotifications, followNotifications]);

  const unreadCount = useMemo(
    () => notifications.reduce((acc, n) => acc + (n.read ? 0 : 1), 0) + simDmUnreadTotal,
    [notifications, simDmUnreadTotal],
  );

  const unreadBySubsite = useMemo(() => {
    const map: Partial<Record<SubsiteId, number>> = { ...followUnreadBySubsite };
    for (const n of simNotifications) {
      if (!n.read) {
        map[n.subsite] = (map[n.subsite] || 0) + 1;
      }
    }
    return map;
  }, [followUnreadBySubsite, simNotifications]);

  const markRead = useCallback(
    (notifId: string) => {
      markFollowRead(notifId);
      markSimNotifRead(notifId);
    },
    [markFollowRead, markSimNotifRead],
  );

  const markAllRead = useCallback(() => {
    markAllFollowRead();
    markAllSimNotifsRead();
    clearAllSimDmUnread();
  }, [markAllFollowRead, markAllSimNotifsRead, clearAllSimDmUnread]);

  // ── Browser Push Notifications for Forum & Chat Updates ─────────
  const handleOpenPushTarget = useCallback((target: PushNavigationTarget) => {
    if (target.kind === 'chat') {
      if (target.chatRoomId) {
        setActiveRoomId(target.chatRoomId);
      }
      if (typeof window !== 'undefined' && window.innerWidth >= 1280) {
        setDesktopChatDocked(true);
      } else {
        setChatDrawerOpen(true);
      }
      return;
    }
    if (target.subsite) {
      const validHub = PORTAL_HUBS.find((h) => h.id === target.subsite);
      if (validHub) {
        setActiveSubsite(validHub.id);
        setShowHomeHubOverview(false);
        setActiveTab('home');
      }
    }
    if (target.postId) {
      setHighlightedArticleId(target.postId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const browserPush = useBrowserPushNotifications({
    onOpenTarget: handleOpenPushTarget,
    onToast: notify,
  });

  // Trigger browser Push Notification on newly arriving forum replies / follow alerts
  const seenPushNotifIdsRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (seenPushNotifIdsRef.current === null) {
      seenPushNotifIdsRef.current = new Set(notifications.map((n) => n.id));
      return;
    }
    for (const item of notifications) {
      if (seenPushNotifIdsRef.current.has(item.id)) continue;
      seenPushNotifIdsRef.current.add(item.id);
      if (item.read) continue;
      const subLabel = PORTAL_HUBS.find((h) => h.id === item.subsite)?.shortLabelHe || 'הפורום';
      void browserPush.deliverNotification({
        kind: 'forum',
        title: `תגובה חדשה ב${subLabel} · ${item.authorName}`,
        body: item.previewText || item.postTitle,
        tag: `forum-notif-${item.id}`,
        subsite: item.subsite,
        postId: item.postId,
        url: `/?subsite=${encodeURIComponent(item.subsite)}`,
      });
    }
  }, [notifications, browserPush.deliverNotification]);

  // Trigger browser Push Notification on newly published live forum posts from other users
  const seenLivePostIdsRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (livePosts.length === 0) return;
    if (seenLivePostIdsRef.current === null) {
      seenLivePostIdsRef.current = new Set(livePosts.map((p) => p.id));
      return;
    }
    for (const post of livePosts) {
      if (seenLivePostIdsRef.current.has(post.id)) continue;
      seenLivePostIdsRef.current.add(post.id);
      if (authUser?.uid && post.authorId === authUser.uid) continue;
      const subLabel = PORTAL_HUBS.find((h) => h.id === post.subsite)?.shortLabelHe || 'הפורום';
      void browserPush.deliverNotification({
        kind: 'forum',
        title: `פוסט חדש ב${subLabel} מאת ${post.authorName}`,
        body: post.title,
        tag: `forum-post-${post.id}`,
        subsite: post.subsite,
        postId: post.id,
        url: `/?subsite=${encodeURIComponent(post.subsite)}`,
      });
    }
  }, [livePosts, authUser?.uid, browserPush.deliverNotification]);

  // Trigger browser Push Notification on newly arriving live/DM chat messages
  const seenSimDmMsgIdsRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    const entries = Object.entries(simDmMessagesMap);
    if (seenSimDmMsgIdsRef.current === null) {
      const initial = new Set<string>();
      for (const [, list] of entries) {
        for (const msg of list) initial.add(msg.id);
      }
      seenSimDmMsgIdsRef.current = initial;
      return;
    }
    for (const [roomId, list] of entries) {
      for (const msg of list) {
        if (seenSimDmMsgIdsRef.current.has(msg.id)) continue;
        seenSimDmMsgIdsRef.current.add(msg.id);
        if (msg.senderId === 'me' || msg.senderId === 'guest' || (authUser?.uid && msg.senderId === authUser.uid)) {
          continue;
        }
        void browserPush.deliverNotification({
          kind: 'chat',
          title: `הודעת צ׳אט חדשה מ-${msg.senderName}`,
          body: msg.text,
          tag: `chat-dm-${msg.id}`,
          chatRoomId: roomId,
          url: '/?openChat=1',
        });
      }
    }
  }, [simDmMessagesMap, authUser?.uid, browserPush.deliverNotification]);

  const handleIncomingLiveChatMessage = useCallback(
    (msg: { id: string; roomId: string; roomName: string; senderName: string; text: string }) => {
      void browserPush.deliverNotification({
        kind: 'chat',
        title: `צ׳אט (${msg.roomName}) · ${msg.senderName}`,
        body: msg.text,
        tag: `chat-room-${msg.id}`,
        chatRoomId: msg.roomId,
        url: '/?openChat=1',
      });
    },
    [browserPush.deliverNotification],
  );

  const {
    streakDays,
    karmaPoints,
    claimedToday,
    justCelebrated: justCelebratedStreak,
    claimDailyStreak,
    votesMap,
    voteOnTarget,
  } = useUserStreakAndKarma();

  const myOwnPostsCount = useMemo(
    () => (authUser ? allPosts.filter((p) => p.authorId === authUser.uid).length : 0),
    [allPosts, authUser],
  );

  // Sync SEO meta + JSON-LD + canonical URL for the active subdomain
  useSubsiteSeo(activeSubsite, allPosts);

  const effectiveProfile = useMemo<PublicProfile | null>(() => {
    if (currentUserProfile) {
      return localAvatarOverride
        ? { ...currentUserProfile, avatarUrl: localAvatarOverride }
        : currentUserProfile;
    }
    if (!otpSession) return null;
    const handleBase = sanitizeHandle(otpSession.user.email.split('@')[0] || 'member', 'member');
    return {
      uid: otpSession.user.uid,
      displayName: otpSession.user.displayName,
      handle: handleBase,
      handleKey: normalizeHandleKey(handleBase),
      avatarUrl: localAvatarOverride || ENRICHED_AVATARS[0]?.url || '',
      bio: 'חבר קהילה מאומת באמצעות אימייל OTP (Login v3)',
      city: detectedCity,
      topics: [],
      flowers: 0,
      isDiscoverable: false,
      isAdult: false,
      gender: 'unspecified',
      datingActive: false,
      postsCount: 0,
      isOnline: true,
    };
  }, [currentUserProfile, otpSession, detectedCity, localAvatarOverride]);

  const isEffectivelySignedIn = Boolean(authUser || otpSession);
  const effectiveUid = authUser?.uid || otpSession?.user.uid || null;
  const effectiveEmail = authUser?.email || otpSession?.user.email || null;

  const dynamicOnlineEntries = useMemo(
    () => getDynamicOnlinePresence({ realMembers: communityMembers, excludeUid: effectiveUid }),
    [communityMembers, effectiveUid],
  );

  // Attribute sign-up / invite conversion, check day-7 return, and restore safe deep-link target post-login.
  useEffect(() => {
    if (!isEffectivelySignedIn) return;
    const pendingReturn = consumePendingAuthReturn();
    recordSignupAndInviteConversion(pendingReturn?.returnPath);
    checkAndRecordDay7Return();
    if (pendingReturn?.returnPath && isSafePublicGrowthPath(pendingReturn.returnPath)) {
      const target = pendingReturn.returnPath;
      if (target === '/travel' || target.includes('thailand') || target.includes('south-america')) {
        setActiveSubsite('partners');
        setActiveTab('home');
        setShowHomeHubOverview(false);
      } else if (target === '/nightlife' || target.includes('nightlife')) {
        setActiveSubsite('nightlife');
        setActiveTab('home');
        setShowHomeHubOverview(false);
      } else if (target === '/news') {
        setActiveSubsite('news');
        setActiveTab('home');
        setShowHomeHubOverview(false);
      } else if (target === '/forum' || target.startsWith('/threads/')) {
        setActiveSubsite('forum');
        setActiveTab('home');
        setShowHomeHubOverview(false);
      }
      if (typeof window !== 'undefined' && window.location.pathname !== target) {
        window.history.replaceState({}, '', target);
        setPublicPathname(target);
      }
    }
  }, [isEffectivelySignedIn]);

  // Hydrate extended user profile record (Cloudflare /api/users/me + local preview fallback)
  // and open fluid 3-step onboarding overlay automatically once for brand-new accounts.
  useEffect(() => {
    if (!isEffectivelySignedIn || !effectiveUid) {
      setUserProfileRecord(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      const bearerToken = otpSession?.token || (await authUser?.getIdToken?.().catch(() => null)) || null;
      const baseRecord = await fetchUserProfileRecord(effectiveUid, bearerToken);
      const pendingDraft = consumePendingRegistrationDraft();
      let finalRecord = baseRecord;
      if (pendingDraft || !baseRecord) {
        finalRecord = await upsertUserProfileRecord(
          {
            id: effectiveUid,
            full_name:
              pendingDraft?.full_name ||
              baseRecord?.full_name ||
              currentUserProfile?.displayName ||
              authUser?.displayName ||
              otpSession?.user.displayName ||
              '',
            email: pendingDraft?.email || baseRecord?.email || effectiveEmail || '',
            dob: pendingDraft?.dob || baseRecord?.dob || '',
            username:
              pendingDraft?.username ||
              baseRecord?.username ||
              currentUserProfile?.handle?.replace(/^@/, '') ||
              '',
            alt_nickname: pendingDraft?.alt_nickname ?? baseRecord?.alt_nickname ?? '',
            use_alt_nickname_default:
              pendingDraft?.use_alt_nickname_default ?? baseRecord?.use_alt_nickname_default ?? false,
            auth_provider: authUser ? 'google' : 'email_otp',
          },
          bearerToken,
        );
      }
      if (cancelled || !finalRecord) return;
      setUserProfileRecord(finalRecord);
      if (finalRecord.alt_nickname) {
        setPersonaAlias({
          enabled: Boolean(finalRecord.use_alt_nickname_default),
          aliasName: finalRecord.alt_nickname.slice(0, 32),
        });
      }
      let localSeen = false;
      try {
        localSeen = window.localStorage.getItem(`chatfxp-onboarding-v1-${effectiveUid}`) === '1';
      } catch {
        localSeen = false;
      }
      if (
        !finalRecord.onboarding_completed &&
        !localSeen &&
        !onboardingResolvedUidsRef.current.has(effectiveUid)
      ) {
        onboardingResolvedUidsRef.current.add(effectiveUid);
        setOnboardingStep(1);
        setOnboardingOpen(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEffectivelySignedIn, effectiveUid]);

  // Notify backend immediately when a phone scans a desktop QR link so desktop updates live
  useEffect(() => {
    if (!pendingQrApproval) return;
    void fetch('/api/auth/qr/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: pendingQrApproval.sessionId,
        code: pendingQrApproval.code,
      }),
    }).catch(() => {});
  }, [pendingQrApproval]);

  // Once the phone user is signed in, automatically pop open the 1-tap desktop approval sheet
  useEffect(() => {
    if (isEffectivelySignedIn && pendingQrApproval) {
      setQrApproveModalOpen(true);
    }
  }, [isEffectivelySignedIn, pendingQrApproval]);

  const handleCloseQrApproveModal = useCallback(() => {
    setQrApproveModalOpen(false);
    setPendingQrApproval(null);
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        if (url.searchParams.has('qr_login') || url.searchParams.has('code')) {
          url.searchParams.delete('qr_login');
          url.searchParams.delete('code');
          window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
        }
      } catch {
        // ignore URL mutation errors
      }
    }
  }, []);

  const myOwnPostsList = useMemo(
    () => (effectiveUid ? allPosts.filter((p) => p.authorId === effectiveUid) : []),
    [allPosts, effectiveUid],
  );
  const savedPostsList = useMemo(
    () => allPosts.filter((p) => favoritePostIds.has(p.id)),
    [allPosts, favoritePostIds],
  );
  const upvotedPostsList = useMemo(
    () => allPosts.filter((p) => likedPostIds.has(p.id)),
    [allPosts, likedPostIds],
  );

  // ── Login v3 (Google 1-Tap SSO + Redirect Fallback + Hardened Email OTP) ──
  const handleGoogleSignIn = useCallback(async (): Promise<GoogleAuthAttemptResult> => {
    if (signingIn) return { ok: false };
    setSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user) {
        setOtpSession(null);
        void syncCrossSubdomainSsoSession(cred.user);
      }
      notify('התחברת בהצלחה עם Google לכל מתחמי chatfxp.com');
      return { ok: true };
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return { ok: false, errorCode: code };
      }
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'chatfxp.com';
        const msg = `הדומיין ${host} עדיין לא אושר ב-Firebase Authentication. הוסף אותו תחת Authorized Domains במסוף Firebase.`;
        notify(msg);
        return { ok: false, errorCode: code, unauthorizedHost: host, errorMessage: msg };
      }
      if (code === 'auth/popup-blocked') {
        const msg = 'הדפדפן חסם את חלון הכניסה של Google. לחץ על כפתור ההמשך בחלון מלא.';
        notify(msg);
        return { ok: false, errorCode: code, popupBlocked: true, errorMessage: msg };
      }
      if (code === 'auth/operation-not-allowed') {
        const msg = 'ספק הכניסה Google אינו מופעל בפרויקט Firebase.';
        notify(msg);
        return { ok: false, errorCode: code, errorMessage: msg };
      }
      const msg = 'ההתחברות עם Google לא הושלמה. נסה שוב.';
      notify(msg);
      return { ok: false, errorCode: code, errorMessage: msg };
    } finally {
      setSigningIn(false);
    }
  }, [signingIn, notify]);

  const handleGoogleSignInRedirect = useCallback(async () => {
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch {
      notify('לא ניתן היה להפנות לחלון Google כרגע.');
    }
  }, [notify]);

  const handlePasswordReset = useCallback(
    async (rawEmail: string): Promise<{ ok: boolean; message: string }> => {
      try {
        await sendPasswordResetEmail(auth, rawEmail.trim().toLowerCase());
        return {
          ok: true,
          message: 'שלחנו קישור לאיפוס סיסמה לכתובת האימייל שלך. בדוק גם בתיקיית הספאם.',
        };
      } catch (err) {
        const code = (err as { code?: string })?.code || '';
        if (code === 'auth/user-not-found') {
          return { ok: false, message: 'לא נמצא חשבון רשום עם כתובת האימייל הזו.' };
        }
        return {
          ok: false,
          message: 'לא ניתן לשלוח איפוס סיסמה כרגע. נסה להתחבר עם Google או קוד חד-פעמי.',
        };
      }
    },
    [],
  );

  const handleEmailPasswordAuth = useCallback(
    async (payload: {
      mode: 'signin' | 'signup';
      email: string;
      password: string;
      displayName?: string;
      ageAttestation?: '13_17' | '18_plus';
      profileDraft?: PortalUserProfileDraft;
      website?: string;
    }): Promise<{ ok: boolean; error?: string; verificationPending?: boolean }> => {
      const websiteVal = typeof payload.website === 'string' ? payload.website : '';
      const honeypotTripped = websiteVal.trim().length > 0;
      const endpoint = payload.mode === 'signup' ? '/api/auth/register' : '/api/auth/login';
      const apiPayload =
        payload.mode === 'signup'
          ? {
              email: payload.email,
              password: payload.password,
              displayName: payload.displayName || '',
              website: websiteVal,
            }
          : {
              email: payload.email,
              password: payload.password,
              website: websiteVal,
            };

      try {
        const apiRes = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(apiPayload),
        });
        if (honeypotTripped) {
          return { ok: false, error: 'לא ניתן להשלים את הבקשה כרגע.' };
        }
        const contentType = apiRes.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = (await apiRes.json()) as {
            ok?: boolean;
            error?: string;
            token?: string;
            expiresAt?: string;
            user?: {
              id?: string;
              uid?: string;
              email?: string;
              displayName?: string;
            };
          };
          if (apiRes.ok && data.ok && data.token && data.user) {
            const uid = data.user.uid || data.user.id || `usr_${payload.email.replace(/[^a-z0-9]/gi, '_')}`;
            const displayName =
              data.user.displayName || payload.displayName || payload.email.split('@')[0] || 'חבר קהילה';
            if (payload.mode === 'signup' && payload.profileDraft) {
              await upsertUserProfileRecord(
                {
                  id: uid,
                  full_name: payload.profileDraft.full_name,
                  email: payload.profileDraft.email || payload.email,
                  dob: payload.profileDraft.dob,
                  username: payload.profileDraft.username,
                  alt_nickname: payload.profileDraft.alt_nickname,
                  use_alt_nickname_default: payload.profileDraft.use_alt_nickname_default,
                  auth_provider: 'email_otp',
                },
                data.token,
              ).catch(() => {});
            }
            setOtpSession({
              token: data.token,
              expiresAt: data.expiresAt || new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
              user: {
                uid,
                email: data.user.email || payload.email,
                displayName,
                authMethod: 'email_otp',
              },
            });
            notify(
              payload.mode === 'signup'
                ? 'החשבון נוצר בהצלחה! ברוך הבא ל-chatfxp'
                : 'התחברת בהצלחה ל-chatfxp',
            );
            return { ok: true };
          }
          if (apiRes.status >= 400 && apiRes.status < 500 && apiRes.status !== 404 && apiRes.status !== 405) {
            return { ok: false, error: data.error || 'ההתחברות לא הצליחה. בדוק את הפרטים ונסה שוב.' };
          }
        }
      } catch {
        if (honeypotTripped) {
          return { ok: false, error: 'לא ניתן להשלים את הבקשה כרגע.' };
        }
      }

      if (honeypotTripped) {
        return { ok: false, error: 'לא ניתן להשלים את הבקשה כרגע.' };
      }

      try {
        if (payload.mode === 'signup') {
          if (payload.ageAttestation) {
            try {
              window.sessionStorage.setItem('chatfxp-pending-age-attestation', payload.ageAttestation);
            } catch {
              // ignore storage restrictions
            }
          }
          const cred = await createUserWithEmailAndPassword(auth, payload.email, payload.password);
          if (payload.displayName) {
            await updateProfile(cred.user, { displayName: payload.displayName });
          }
          if (payload.profileDraft) {
            const idToken = await cred.user.getIdToken().catch(() => null);
            await upsertUserProfileRecord(
              {
                id: cred.user.uid,
                full_name: payload.profileDraft.full_name,
                email: payload.profileDraft.email || payload.email,
                dob: payload.profileDraft.dob,
                username: payload.profileDraft.username,
                alt_nickname: payload.profileDraft.alt_nickname,
                use_alt_nickname_default: payload.profileDraft.use_alt_nickname_default,
                auth_provider: 'email_otp',
              },
              idToken,
            ).catch(() => {});
          }
          if (!cred.user.emailVerified) {
            await sendEmailVerification(cred.user).catch(() => {});
            await signOut(auth).catch(() => {});
            setOtpSession(null);
            notify('שלחנו קישור אימות לאימייל שלך — לחץ עליו והתחבר כדי להפעיל את החשבון.');
            return { ok: true, verificationPending: true };
          }
          setOtpSession(null);
          notify('החשבון נוצר בהצלחה! ברוך הבא ל-chatfxp');
          return { ok: true };
        }
        const cred = await signInWithEmailAndPassword(auth, payload.email, payload.password);
        if (!cred.user.emailVerified) {
          await sendEmailVerification(cred.user).catch(() => {});
          await signOut(auth).catch(() => {});
          return {
            ok: false,
            error: 'כתובת האימייל עדיין לא אומתה. שלחנו אליך כעת מייל אימות חדש — אשר אותו ונסה להתחבר.',
          };
        }
        setOtpSession(null);
        notify('התחברת בהצלחה ל-chatfxp');
        return { ok: true };
      } catch (err) {
        const code = (err as { code?: string })?.code || '';
        if (code === 'auth/operation-not-allowed') {
          return {
            ok: false,
            error: 'כניסה במייל וסיסמה עדיין לא הופעלה במסוף Firebase. ניתן להתחבר בינתיים עם Google או קוד חד-פעמי למייל.',
          };
        }
        if (code === 'auth/email-already-in-use') {
          return { ok: false, error: 'כתובת האימייל כבר רשומה. נסה להתחבר לחשבון הקיים.' };
        }
        if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
          return { ok: false, error: 'אימייל או סיסמה שגויים.' };
        }
        if (code === 'auth/weak-password') {
          return { ok: false, error: 'יש לבחור סיסמה חזקה יותר (לפחות 6 תווים).' };
        }
        return { ok: false, error: 'ההתחברות לא הצליחה. נסה שוב בעוד רגע.' };
      }
    },
    [notify],
  );

  const handleOtpAuthenticated = useCallback(
    (session: LoginV3OtpSession) => {
      // Security: Keep OTP Bearer token strictly in React memory (never localStorage/sessionStorage)
      setOtpSession(session);
      notify(`שלום ${session.user.displayName}! התחברת בהצלחה עם קוד חד-פעמי (Login v3)`);
    },
    [notify],
  );

  const handleSignOut = useCallback(async () => {
    if (otpSession?.token) {
      await fetch('/api/auth/v3/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${otpSession.token}` },
      }).catch(() => {});
      setOtpSession(null);
    }
    await clearCrossSubdomainSsoSession();
    await signOut(auth).catch(() => {});
    setProfileModalOpen(false);
    setGovernanceOpen(false);
    setAccountMenuOpen(false);
    notify('התנתקת מכל מתחמי chatfxp.com');
  }, [otpSession, notify]);

  const openProfileSection = useCallback(
    (tab: ProfileMainTab, settingsSec: ProfileSettingsSection = 'profile') => {
      setProfileInitialTab(tab);
      setProfileInitialSettingsTab(settingsSec);
      setActiveTab('you');
      setAccountMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  // ── 25 Interests, Block Tags & Global Travel Passport Handlers ────
  const handleSelectTravelZone = useCallback(
    (nextZoneId: GlobalTravelZoneId) => {
      setTravelZoneId(nextZoneId);
      setExplicitTravelZoneSelected(true);
      saveTravelZone(nextZoneId);
      const zone = getGlobalTravelZone(nextZoneId);
      notify(`דרכון גלובלי עודכן: ${zone.labelHe}`);
    },
    [notify],
  );

  const clearDrawerHoverTimer = useCallback(() => {
    if (drawerHoverTimerRef.current !== null) {
      window.clearTimeout(drawerHoverTimerRef.current);
      drawerHoverTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearDrawerHoverTimer, [clearDrawerHoverTimer]);

  const handleAutoOpenDrawer = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) return;
    clearDrawerHoverTimer();
    if (drawerOpen) return;
    drawerHoverTimerRef.current = window.setTimeout(() => {
      setDrawerOpen(true);
      openPanel('drawer');
      drawerHoverTimerRef.current = null;
    }, 130);
  }, [clearDrawerHoverTimer, drawerOpen, openPanel]);

  const handleScheduleAutoCloseDrawer = useCallback(() => {
    if (drawerPinned) return;
    clearDrawerHoverTimer();
    drawerHoverTimerRef.current = window.setTimeout(() => {
      setDrawerOpen(false);
      closePanel('drawer');
      drawerHoverTimerRef.current = null;
    }, 240);
  }, [clearDrawerHoverTimer, drawerPinned, closePanel]);

  const handleOpenDrawerPinned = useCallback(() => {
    clearDrawerHoverTimer();
    setDrawerPinned(true);
    setDrawerOpen(true);
    openPanel('drawer');
  }, [clearDrawerHoverTimer, openPanel]);

  const handleCloseDrawer = useCallback(() => {
    clearDrawerHoverTimer();
    setDrawerPinned(false);
    setDrawerOpen(false);
    closePanel('drawer');
  }, [clearDrawerHoverTimer, closePanel]);

  // Enforce Single Active Floating Window rule: opening any window closes all other open panels
  useEffect(() => {
    if (activePanel !== 'drawer') {
      clearDrawerHoverTimer();
      setDrawerOpen(false);
      setDrawerPinned(false);
    }
    if (activePanel !== 'dataBar') {
      setElaborationModal((prev) => (prev.open ? { ...prev, open: false } : prev));
    }
    if (activePanel !== 'chat') {
      setDesktopChatDocked(false);
      setChatDrawerOpen(false);
    }
  }, [activePanel, clearDrawerHoverTimer]);

  // When any in-app shortcut opens desktop/mobile chat directly, claim the 'chat' panel slot
  const prevChatVisibleRef = useRef(desktopChatDocked || chatDrawerOpen);
  useEffect(() => {
    const chatNowOpen = desktopChatDocked || chatDrawerOpen;
    if (chatNowOpen && !prevChatVisibleRef.current && activePanel !== 'chat') {
      openPanel('chat');
    } else if (!chatNowOpen && prevChatVisibleRef.current && activePanel === 'chat') {
      closePanel('chat');
    }
    prevChatVisibleRef.current = chatNowOpen;
  }, [desktopChatDocked, chatDrawerOpen, activePanel, openPanel, closePanel]);

  const handleSelectInterest = useCallback(
    (interest: PortalInterestSpec) => {
      setActiveInterestId(interest.id);
      const hub = getPortalHubById(interest.targetSubsite);
      setActiveSubsite(interest.targetSubsite);
      setActiveRoomId(hub.defaultRoomId);
      setShowHomeHubOverview(false);
      setActiveTab('home');
      handleCloseDrawer();
      syncBrowserUrlForHub(interest.targetSubsite, customDomains);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      notify(`מסונן לפי תחום עניין: ${interest.labelHe}`);
    },
    [customDomains, handleCloseDrawer, notify],
  );

  const handleTogglePinInterest = useCallback((interestId: string) => {
    setPinnedInterests((prev) => {
      const next = prev.includes(interestId)
        ? prev.filter((id) => id !== interestId)
        : [interestId, ...prev].slice(0, 12);
      savePinnedInterests(next);
      return next;
    });
  }, []);

  const handleToggleBlockPolitical = useCallback(() => {
    setBlockedTags((prev) => {
      const exists = prev.includes('פוליטיקה');
      const next = exists ? prev.filter((t) => t !== 'פוליטיקה') : ['פוליטיקה', ...prev];
      saveBlockedTags(next);
      notify(exists ? 'תוכן פוליטי הוחזר לפיד' : 'תגיות פוליטיקה נחסמו מהפיד שלך');
      return next;
    });
  }, [notify]);

  const handleAddBlockedTag = useCallback(
    (tag: string) => {
      const clean = tag.trim().slice(0, 32);
      if (!clean) return;
      setBlockedTags((prev) => {
        if (prev.some((t) => t.toLowerCase() === clean.toLowerCase())) return prev;
        const next = [clean, ...prev].slice(0, 20);
        saveBlockedTags(next);
        return next;
      });
      notify(`התגית "${clean}" נחסמה מהפיד`);
    },
    [notify],
  );

  const handleRemoveBlockedTag = useCallback((tag: string) => {
    setBlockedTags((prev) => {
      const next = prev.filter((t) => t !== tag);
      saveBlockedTags(next);
      return next;
    });
  }, []);

  // ── Live WebRTC Room Calls Hook ───────────────────────────────────
  const callState = useRoomCall({
    authReady,
    currentUid: authUser?.uid || null,
    currentUserProfile,
    viewedRoom,
    onRequireLogin: handleGoogleSignIn,
    onNotify: notify,
  });

  // ── Subdomain / Hub Switching (Keeps Shared Mobile Shell Intact) ──
  const handleSelectHub = useCallback(
    (nextSubsite: SubsiteId) => {
      const hub = getPortalHubById(nextSubsite);
      setActiveEntityView(null);
      setActiveSubsite(nextSubsite);
      setActiveRoomId(hub.defaultRoomId);
      setActiveInterestId(null);
      setShowHomeHubOverview(false);
      setActiveTab('home');
      handleCloseDrawer();
      setHighlightedArticleId(null);
      syncBrowserUrlForHub(nextSubsite, customDomains);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [customDomains, handleCloseDrawer],
  );

  const handleOpenSpirituality = useCallback(
    (
      mod: SpiritualityModuleId,
      opts?: {
        sign?: HoroscopeSignId;
        utilitySection?: DailyUtilitySectionId;
        prayerContext?: LivePrayerAlertKey;
      },
    ) => {
      setActiveEntityView(null);
      setSpiritualityModule(mod);
      if (opts?.sign) setSpiritualitySign(opts.sign);
      if (opts?.utilitySection) setSpiritualityUtilitySection(opts.utilitySection);
      if (opts?.prayerContext) {
        setSpiritualityPrayerContext(opts.prayerContext);
        setSpiritualityPrayerNonce((n) => n + 1);
      }
      setActiveTab('spirituality');
      handleCloseDrawer();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handleCloseDrawer],
  );

  const handleOpenTopicHub = useCallback(
    (tag: string) => {
      setActiveEntityView({ kind: 'topic', tag });
      handleCloseDrawer();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handleCloseDrawer],
  );

  const handleOpenCreatorHub = useCallback(
    (authorId: string, authorName?: string) => {
      setActiveEntityView({ kind: 'creator', authorId, authorName });
      handleCloseDrawer();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handleCloseDrawer],
  );

  const handleSelectDrawerSubItem = useCallback(
    (action: HubSubItemAction) => {
      const hub = getPortalHubById(action.targetSubsite);
      setActiveEntityView(null);
      setActiveSubsite(action.targetSubsite);
      setActiveRoomId(hub.defaultRoomId);
      setActiveInterestId(null);
      setShowHomeHubOverview(false);
      setActiveTab('home');
      setHighlightedArticleId(null);
      if (action.stageCategory) {
        setStageCategory(action.stageCategory);
      }
      if (action.datingIntent) {
        setRequestedDatingIntent(action.datingIntent);
      }
      if (action.searchQuery !== undefined) {
        setSearchQuery(action.searchQuery);
      }
      handleCloseDrawer();
      syncBrowserUrlForHub(action.targetSubsite, customDomains);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      notify(`${hub.shortLabelHe} · ${action.labelHe}`);
    },
    [customDomains, handleCloseDrawer, notify],
  );

  const handleSelectHomeOverview = useCallback(() => {
    setShowHomeHubOverview(true);
    setActiveTab('home');
    handleCloseDrawer();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [handleCloseDrawer]);

  // ── Core Post Creation (Shared by Adaptive Composer + All Subsites) ─
  const createPortalPost = useCallback(
    async (draft: NewPostDraft) => {
      if (!authUser || !currentUserProfile) {
        await handleGoogleSignIn();
        return;
      }

      const officialPersona =
        draft.postedAsPersonaId && VALIDATION_LIMITS.idPattern.test(draft.postedAsPersonaId)
          ? systemPersonas.find((p) => p.id === draft.postedAsPersonaId)
          : undefined;

      const cleanTitle = draft.title.trim().slice(0, VALIDATION_LIMITS.titleMax);
      if (cleanTitle.length < 2) {
        notify('נא להזין כותרת באורך 2 תווים לפחות.');
        return;
      }
      const cleanCategory =
        (draft.category || 'כללי').trim().slice(0, VALIDATION_LIMITS.categoryMax) || 'כללי';
      const cleanAuthorName = officialPersona
        ? officialPersona.displayName.trim().slice(0, VALIDATION_LIMITS.displayNameMax) || 'מערכת chatfxp'
        : draft.isAnonymous
          ? 'אנונימי'
          : (currentUserProfile.displayName || 'חבר קהילה')
              .trim()
              .slice(0, VALIDATION_LIMITS.displayNameMax) || 'חבר קהילה';
      const cleanPollOptions = (draft.pollOptions || [])
        .map((opt) => String(opt).trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, VALIDATION_LIMITS.maxPollOptions);
      const numericPrice = Number(draft.price);
      const safePrice = Number.isFinite(numericPrice)
        ? Math.min(50000000, Math.max(0, numericPrice))
        : 0;

      const postData: Record<string, unknown> = {
        subsite: draft.subsite,
        category: cleanCategory,
        title: cleanTitle,
        body: draft.body.trim().slice(0, VALIDATION_LIMITS.bodyMax),
        authorId: officialPersona ? `persona_${officialPersona.id}` : authUser.uid,
        authorName: cleanAuthorName,
        authorAvatar: officialPersona
          ? (officialPersona.avatarUrl || '').slice(0, VALIDATION_LIMITS.avatarUrlMax)
          : draft.isAnonymous
            ? ''
            : (currentUserProfile.avatarUrl || '').slice(0, VALIDATION_LIMITS.avatarUrlMax),
        city: (draft.city || currentUserProfile.city || detectedCity).slice(
          0,
          VALIDATION_LIMITS.cityMax,
        ),
        price: safePrice,
        imageUrl: (draft.imageUrl || '').slice(0, VALIDATION_LIMITS.avatarUrlMax),
        isAnonymous: Boolean(draft.isAnonymous),
        isPinned: false,
        isOfficialEditorial: Boolean(officialPersona),
        pollOptions: cleanPollOptions,
        likesCount: 0,
        commentsCount: 0,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (officialPersona) {
        postData.postedAsPersonaId = officialPersona.id;
      }

      try {
        const postRef = doc(collection(db, 'posts'));
        await setDoc(postRef, postData);
        if (!officialPersona) {
          void updateDoc(doc(db, 'publicProfiles', authUser.uid), {
            postsCount: increment(1),
            updatedAt: serverTimestamp(),
          }).catch((countErr) => {
            console.warn('postsCount increment skipped:', countErr);
          });
        }
        followPostSilently(postRef.id, 0);
        scheduleAutoReactionsForNewPost({
          id: postRef.id,
          subsite: draft.subsite,
          category: (draft.category || 'כללי').slice(0, VALIDATION_LIMITS.categoryMax),
          title: draft.title.trim().slice(0, VALIDATION_LIMITS.titleMax),
          body: draft.body.trim().slice(0, VALIDATION_LIMITS.bodyMax),
          authorId: String(postData.authorId || authUser.uid),
          authorName: String(postData.authorName || currentUserProfile.displayName),
          authorAvatar: String(postData.authorAvatar || ''),
          city: String(postData.city || detectedCity),
          price: Math.max(0, Number(draft.price) || 0),
          imageUrl: String(postData.imageUrl || ''),
          isAnonymous: Boolean(draft.isAnonymous),
          isPinned: false,
          pollOptions: (draft.pollOptions || []).slice(0, VALIDATION_LIMITS.maxPollOptions),
          likesCount: 0,
          commentsCount: 0,
          isPublic: true,
          createdAt: new Date().toISOString(),
        });
        if (!officialPersona) {
          recordFirstPostIfNeeded();
        }
        notify('פורסם בהצלחה! חברי הקהילה כבר מגיבים ✨');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'posts');
      }
    },
    [
      authUser,
      currentUserProfile,
      systemPersonas,
      detectedCity,
      handleGoogleSignIn,
      followPostSilently,
      scheduleAutoReactionsForNewPost,
      notify,
    ],
  );

  const createGirlsPost = useCallback(
    async (payload: {
      category: string;
      title: string;
      body: string;
      city: string;
      isAnonymous: boolean;
    }) => {
      if (!authUser || !currentUserProfile) {
        await handleGoogleSignIn();
        return;
      }
      if (!canAccessGirls) {
        notify('פרסום במתחם בנות בלבד זמין לחברות מאומתות');
        return;
      }
      try {
        await addDoc(collection(db, 'girlsPosts'), {
          category: (payload.category || 'כללי').slice(0, VALIDATION_LIMITS.categoryMax),
          title: payload.title.trim().slice(0, VALIDATION_LIMITS.titleMax),
          body: payload.body.trim().slice(0, VALIDATION_LIMITS.bodyMax),
          authorId: authUser.uid,
          authorName: payload.isAnonymous
            ? 'חברה אנונימית'
            : currentUserProfile.displayName.slice(0, VALIDATION_LIMITS.displayNameMax),
          authorAvatar: payload.isAnonymous
            ? ''
            : (currentUserProfile.avatarUrl || '').slice(0, VALIDATION_LIMITS.avatarUrlMax),
          city: (payload.city || detectedCity).slice(0, VALIDATION_LIMITS.cityMax),
          imageUrl: '',
          isAnonymous: Boolean(payload.isAnonymous),
          likesCount: 0,
          commentsCount: 0,
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        notify('הפוסט פורסם במתחם בנות בלבד');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'girlsPosts');
      }
    },
    [authUser, currentUserProfile, canAccessGirls, detectedCity, handleGoogleSignIn, notify],
  );

  const handleAdaptiveComposerSubmit = useCallback(
    async (payload: AdaptiveComposerPayload) => {
      if (payload.kind === 'dating_profile' && payload.datingUpdate) {
        if (!authUser) {
          await handleGoogleSignIn();
          return;
        }
        const explicitAge = Number(payload.datingUpdate.datingAge);
        const hasValidAdultAge = Number.isInteger(explicitAge) && explicitAge >= 18 && explicitAge <= 99;
        if (payload.datingUpdate.datingActive && (serverAgeStatus !== '18_plus' || !hasValidAdultAge)) {
          notify('כרטיס היכרויות פתוח רק לבגירים מאומתים (18+) עם גיל מפורש.');
          return;
        }
        const datingRef = doc(db, 'datingCards', authUser.uid);
        const activateDating =
          Boolean(payload.datingUpdate.datingActive) &&
          serverAgeStatus === '18_plus' &&
          hasValidAdultAge;
        const existingDatingSnap = activateDating
          ? await getDoc(datingRef).catch(() => null)
          : null;

        const batch = writeBatch(db);
        batch.update(doc(db, 'publicProfiles', authUser.uid), {
          city: payload.datingUpdate.city,
          bio: payload.datingUpdate.bio,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', authUser.uid), {
          datingActive: Boolean(payload.datingUpdate.datingActive && serverAgeStatus === '18_plus'),
          ...(hasValidAdultAge ? { datingAge: explicitAge } : {}),
          datingLookingFor: payload.datingUpdate.datingLookingFor.slice(0, 80),
          updatedAt: serverTimestamp(),
        });
        if (activateDating) {
          const datingMutable = {
            displayName: (currentUserProfile?.displayName || 'חבר קהילה').slice(
              0,
              VALIDATION_LIMITS.displayNameMax,
            ),
            avatarUrl: (currentUserProfile?.avatarUrl || '').slice(
              0,
              VALIDATION_LIMITS.avatarUrlMax,
            ),
            city: payload.datingUpdate.city.slice(0, VALIDATION_LIMITS.cityMax),
            bio: payload.datingUpdate.bio.slice(0, VALIDATION_LIMITS.bioMax),
            topics: (currentUserProfile?.topics || []).slice(0, VALIDATION_LIMITS.maxTopics),
            datingAge: explicitAge,
            lookingFor: payload.datingUpdate.datingLookingFor.slice(0, 80),
            isActive: true,
            updatedAt: serverTimestamp(),
          };
          if (existingDatingSnap?.exists()) {
            batch.update(datingRef, datingMutable);
          } else {
            batch.set(datingRef, {
              uid: authUser.uid,
              ...datingMutable,
              createdAt: serverTimestamp(),
            });
          }
        } else {
          batch.delete(datingRef);
        }
        await batch.commit();
        notify('כרטיס ההיכרויות שלך עודכן בהצלחה');
        return;
      }

      if (payload.kind === 'girls') {
        await createGirlsPost({
          category: payload.category,
          title: payload.title,
          body: payload.body,
          city: payload.city,
          isAnonymous: payload.isAnonymous,
        });
        return;
      }

      await createPortalPost({
        subsite: payload.subsite,
        category: payload.category,
        title: payload.title,
        body: payload.body,
        city: payload.city,
        price: payload.priceIls,
        imageUrl: payload.imageUrl || '',
        isAnonymous: payload.isAnonymous,
        pollOptions: payload.pollOptions,
        postedAsPersonaId: payload.postedAsPersonaId,
      });
    },
    [authUser, handleGoogleSignIn, createGirlsPost, createPortalPost, notify],
  );

  // ── Post Mutations (Edit, Delete, Pin, React/Like, Comment, Share) ──
  const handleUpdatePost = useCallback(
    async (postId: string, updated: EditPostPayload) => {
      if (!authUser) return;
      try {
        await updateDoc(doc(db, 'posts', postId), {
          title: updated.title.trim().slice(0, VALIDATION_LIMITS.titleMax),
          body: updated.body.trim().slice(0, VALIDATION_LIMITS.bodyMax),
          category: updated.category.slice(0, VALIDATION_LIMITS.categoryMax),
          city: updated.city.slice(0, VALIDATION_LIMITS.cityMax),
          price: Math.max(0, Number(updated.price) || 0),
          imageUrl: (updated.imageUrl || '').slice(0, VALIDATION_LIMITS.avatarUrlMax),
          updatedAt: serverTimestamp(),
        });
        notify('הפוסט עודכן');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `posts/${postId}`);
      }
    },
    [authUser, notify],
  );

  const handleDeletePost = useCallback(
    async (postId: string) => {
      if (!authUser) return;
      try {
        await deleteDoc(doc(db, 'posts', postId));
        notify('הפוסט נמחק');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `posts/${postId}`);
      }
    },
    [authUser, notify],
  );

  const handlePinPost = useCallback(
    async (post: PortalPost) => {
      if (!authUser || post.isDemo) return;
      try {
        await updateDoc(doc(db, 'posts', post.id), {
          isPinned: !post.isPinned,
          updatedAt: serverTimestamp(),
        });
        notify(post.isPinned ? 'הנעיצה הוסרה' : 'הפוסט ננעץ לראש הקהילה');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `posts/${post.id}`);
      }
    },
    [authUser, notify],
  );

  const handleReactPost = useCallback(
    async (post: PortalPost, voteIndex?: number) => {
      const postId = post.id;
      if (typeof voteIndex === 'number') {
        const nextVotes = { ...votedPollMap, [postId]: voteIndex };
        setVotedPollMap(nextVotes);
        try {
          window.localStorage.setItem(VOTED_POLLS_STORAGE_KEY, JSON.stringify(nextVotes));
        } catch {
          // ignore
        }
        notify('הצבעתך נקלטה בסקר');
        socialCircle.recordInteraction('poll', post.title);
        void sendCoreOsEvent('poll_voted', {
          postId: post.id,
          title: post.title,
          optionText: post.pollOptions?.[voteIndex],
        });
        return;
      }

      const alreadyLiked = likedPostIds.has(postId);
      const next = new Set(likedPostIds);
      if (alreadyLiked) next.delete(postId);
      else {
        next.add(postId);
        socialCircle.recordInteraction('reaction', post.title);
      }
      setLikedPostIds(next);
      try {
        window.localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }

      if (authUser && !post.isDemo && !alreadyLiked) {
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'posts', postId, 'reactions', authUser.uid), {
            postId,
            userId: authUser.uid,
            type: post.subsite === 'tips' ? 'flower' : 'like',
            voteIndex: -1,
            createdAt: serverTimestamp(),
          });
          batch.update(doc(db, 'posts', postId), {
            likesCount: increment(1),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          const code = (err as { code?: string })?.code;
          if (code && code !== 'already-exists' && code !== 'permission-denied') {
            handleFirestoreError(err, OperationType.WRITE, `posts/${postId}/reactions/${authUser.uid}`);
          }
        }
      }
    },
    [authUser, likedPostIds, votedPollMap, notify, socialCircle.recordInteraction],
  );

  const handleLikePostById = useCallback(
    async (postId: string) => {
      const target = allPosts.find((p) => p.id === postId);
      if (target) {
        await handleReactPost(target);
      }
    },
    [allPosts, handleReactPost],
  );

  const handleToggleFavorite = useCallback(
    (postId: string) => {
      const next = new Set(favoritePostIds);
      if (next.has(postId)) next.delete(postId);
      else next.add(postId);
      setFavoritePostIds(next);
      const arr = Array.from(next).slice(0, 50);
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(arr));
      } catch {
        // ignore
      }
      if (authUser) {
        void updateDoc(doc(db, 'users', authUser.uid), {
          savedPostIds: arr,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    [favoritePostIds, authUser],
  );

  const handleAddComment = useCallback(
    async (postId: string, body: string, isAnonymous = false) => {
      const clean = body.trim().slice(0, VALIDATION_LIMITS.commentMax);
      if (!clean) return;
      const target = allPosts.find((p) => p.id === postId);
      const commenterUid = effectiveUid || 'guest-local-user';
      const authorName = isAnonymous
        ? 'אנונימי'
        : effectiveProfile?.displayName ||
          authUser?.displayName ||
          otpSession?.user.email?.split('@')[0] ||
          'חבר בקהילה';
      const authorAvatar = isAnonymous
        ? ''
        : effectiveProfile?.avatarUrl || authUser?.photoURL || '';

      const appendLocalComment = () => {
        const localComment: PostComment = {
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          postId,
          authorId: commenterUid,
          authorName,
          authorAvatar,
          body: clean,
          isAnonymous,
          createdAt: new Date().toISOString(),
        };
        setLiveCommentsByPost((prev) => ({
          ...prev,
          [postId]: [...(prev[postId] || SEED_POST_COMMENTS[postId] || []), localComment],
        }));
      };

      if (!target || target.isDemo || !authUser) {
        appendLocalComment();
        bumpDailyMission('social_reply', 1, 'max');
        // Prioritize @mentioned simulated profile; otherwise reply from last simulated commenter in thread
        const mentionedSim = extractMentionedSimProfile(clean);
        const threadComments = combinedCommentsMap[postId] || [];
        const lastSimComment = [...threadComments]
          .reverse()
          .find((c) => isSimulatedProfileUid(c.authorId));
        if (target && (mentionedSim || lastSimComment || isSimulatedProfileUid(target.authorId))) {
          scheduleThreadFollowUpReply({
            postId,
            postTitle: target.title,
            subsite: target.subsite,
            targetAuthorUid: mentionedSim?.uid || lastSimComment?.authorId || target.authorId,
            targetAuthorName:
              mentionedSim?.displayName || lastSimComment?.authorName || target.authorName,
            userReplyText: clean,
          });
        }
        return;
      }

      try {
        const batch = writeBatch(db);
        const commentRef = doc(collection(db, 'posts', postId, 'comments'));
        batch.set(commentRef, {
          postId,
          authorId: authUser.uid,
          authorName: authorName.slice(0, VALIDATION_LIMITS.displayNameMax),
          authorAvatar: authorAvatar.slice(0, VALIDATION_LIMITS.avatarUrlMax),
          body: clean,
          isAnonymous,
          createdAt: serverTimestamp(),
        });
        batch.update(doc(db, 'posts', postId), {
          commentsCount: increment(1),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        bumpDailyMission('social_reply', 1, 'max');
        const mentionedSim = extractMentionedSimProfile(clean);
        const threadComments = combinedCommentsMap[postId] || [];
        const lastSimComment = [...threadComments]
          .reverse()
          .find((c) => isSimulatedProfileUid(c.authorId));
        if (target && (mentionedSim || lastSimComment)) {
          scheduleThreadFollowUpReply({
            postId,
            postTitle: target.title,
            subsite: target.subsite,
            targetAuthorUid: mentionedSim?.uid || lastSimComment!.authorId,
            targetAuthorName: mentionedSim?.displayName || lastSimComment!.authorName,
            userReplyText: clean,
          });
        }
      } catch (err) {
        // Fallback cleanly to optimistic local state so replies never appear broken
        appendLocalComment();
        handleFirestoreError(err, OperationType.CREATE, `posts/${postId}/comments`);
      }
    },
    [
      authUser,
      effectiveUid,
      effectiveProfile,
      otpSession,
      allPosts,
      combinedCommentsMap,
      scheduleThreadFollowUpReply,
    ],
  );

  const handleDeleteComment = useCallback(
    async (postId: string, commentId: string) => {
      if (!authUser) return;
      if (commentId.startsWith('local-')) {
        setLiveCommentsByPost((prev) => ({
          ...prev,
          [postId]: (prev[postId] || []).filter((c) => c.id !== commentId),
        }));
        return;
      }
      try {
        await deleteDoc(doc(db, 'posts', postId, 'comments', commentId));
        notify('התגובה נמחקה');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `posts/${postId}/comments/${commentId}`);
      }
    },
    [authUser, notify],
  );

  const handleSharePost = useCallback(
    (post: PortalPost) => {
      const shareUrl = `${window.location.origin}/?subsite=${post.subsite}&article=${encodeURIComponent(post.id)}`;
      if (navigator.clipboard) {
        void navigator.clipboard.writeText(shareUrl).catch(() => {});
      }
      notify('הקישור הועתק לשיתוף!');
    },
    [notify],
  );

  // ── Dating / Shlish / Babylee Like Handler ────────────────────────
  const handleLikeDatingProfile = useCallback(
    async (target: { uid: string; displayName: string }, isSuperLike?: boolean) => {
      // Simulated 50 active profiles: instant mutual match + live Hebrew opener in DM!
      if (isSimulatedProfileUid(target.uid)) {
        const simProfile = findSimulatedProfile(target.uid);
        setDatingLikedUids((prev) => new Set(prev).add(target.uid));
        markProfileMatched(target.uid);
        if (simProfile) {
          const roomId = getSimDmRoomId(simProfile.uid);
          const matchKind = isSuperLike
            ? 'super'
            : simProfile.datingIntent === 'חברות ושיחה (לא רומנטי)' ||
                simProfile.datingIntent === 'שותפים לתחביבים'
              ? 'friendly'
              : 'romantic';
          setSimDmRooms((prev) => {
            if (prev[roomId]) return prev;
            const nextRooms: Record<string, LocalSimRoomMeta> = {
              ...prev,
              [roomId]: {
                id: roomId,
                targetUid: simProfile.uid,
                targetName: simProfile.displayName,
                targetAvatar: simProfile.avatarUrl,
                lastMessageText: `יש התאמה עם ${simProfile.displayName}!`,
                lastMessageAtMs: Date.now(),
                unreadCount: 1,
                matchKind,
              },
            };
            saveSimDmRooms(nextRooms);
            return nextRooms;
          });
          if (!simDmMessagesMap[roomId]?.length) {
            scheduleSimAutoReply(roomId, simProfile, '', matchKind);
          }
          notify(
            isSuperLike
              ? `סופר-לייק! יש התאמה הדדית עם ${simProfile.displayName} ⭐`
              : `יש התאמה הדדית עם ${simProfile.displayName}! 💖`,
          );
          awardCompanionXp(10, `התאמה חדשה עם ${simProfile.displayName}!`);
        }
        return;
      }

      if (!authUser) {
        await handleGoogleSignIn();
        return;
      }
      if (target.uid === authUser.uid) return;
      const likeDocId = `${authUser.uid}_${target.uid}`.slice(0, 120);
      setDatingLikedUids((prev) => new Set(prev).add(target.uid));
      try {
        await setDoc(doc(db, 'datingLikes', likeDocId), {
          fromUid: authUser.uid,
          toUid: target.uid,
          createdAt: serverTimestamp(),
        });
        notify(`שלחת לייק ל-${target.displayName}`);
      } catch {
        notify(`נשמר עניין ב-${target.displayName}`);
      }
    },
    [authUser, handleGoogleSignIn, notify, scheduleSimAutoReply, simDmMessagesMap, awardCompanionXp],
  );

  // ── Chat Room Actions (Fixed to Exact 'chatRooms' Collection!) ────
  const handleCreateTopicRoom = useCallback(
    async (name: string, topic: string) => {
      if (!authUser) {
        await handleGoogleSignIn();
        return;
      }
      const cleanName = name.trim().slice(0, VALIDATION_LIMITS.roomNameMax);
      if (!cleanName) return;
      try {
        const ref = await addDoc(collection(db, 'chatRooms'), {
          type: 'topic',
          name: cleanName,
          topic: (topic || activeSubsite).slice(0, 48),
          isPublic: true,
          participantIds: [],
          lastMessageText: 'חדר חדש נפתח',
          lastMessageAt: serverTimestamp(),
          createdBy: authUser.uid,
          createdAt: serverTimestamp(),
        });
        setActiveRoomId(ref.id);
        notify(`חדר "${cleanName}" נפתח`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'chatRooms');
      }
    },
    [authUser, activeSubsite, handleGoogleSignIn, notify],
  );

  const handleStartDirectChat = useCallback(
    async (targetUid: string, targetName: string, prompt?: string) => {
      // Instant open DM thread for any simulated OR discovery system community profile (zero friend-request barrier!)
      if (isSimulatedProfileUid(targetUid) || isDiscoverySystemProfileUid(targetUid)) {
        const simProfile = findSimulatedProfile(targetUid) || findDiscoverySystemProfile(targetUid);
        const roomId = getSimDmRoomId(targetUid);
        if (simProfile) {
          setSimDmRooms((prev) => {
            const nextRooms: Record<string, LocalSimRoomMeta> = {
              ...prev,
              [roomId]: {
                id: roomId,
                targetUid: simProfile.uid,
                targetName: simProfile.displayName,
                targetAvatar: simProfile.avatarUrl,
                lastMessageText: prompt?.slice(0, 140) || prev[roomId]?.lastMessageText || 'שיחה פתוחה',
                lastMessageAtMs: Date.now(),
                unreadCount: 0,
                matchKind: prev[roomId]?.matchKind || 'dm',
              },
            };
            saveSimDmRooms(nextRooms);
            return nextRooms;
          });
          if (prompt && prompt.trim()) {
            handleSendSimMessage(roomId, prompt.trim());
          } else if (!simDmMessagesMap[roomId]?.length) {
            scheduleSimAutoReply(roomId, simProfile, 'היי!');
          }
        }
        setActiveRoomId(roomId);
        if (window.innerWidth < 768) setChatDrawerOpen(true);
        else setDesktopChatDocked(true);
        return;
      }

      if (!authUser) {
        await handleGoogleSignIn();
        return;
      }
      if (targetUid === authUser.uid) return;
      const participants = [authUser.uid, targetUid].sort();
      const dmId = `dm_${participants[0].slice(0, 12)}_${participants[1].slice(0, 12)}`;
      try {
        const dmRef = doc(db, 'chatRooms', dmId);
        const existing = await getDoc(dmRef);
        if (!existing.exists()) {
          await setDoc(dmRef, {
            type: 'direct',
            name: targetName.slice(0, VALIDATION_LIMITS.roomNameMax),
            topic: 'direct',
            isPublic: false,
            participantIds: participants,
            lastMessageText: prompt?.slice(0, 180) || 'שיחה פרטית נפתחה',
            lastMessageAt: serverTimestamp(),
            createdBy: authUser.uid,
            createdAt: serverTimestamp(),
          });
        }
        setActiveRoomId(dmId);
        if (window.innerWidth < 768) setChatDrawerOpen(true);
        else setDesktopChatDocked(true);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `chatRooms/${dmId}`);
      }
    },
    [authUser, handleGoogleSignIn, handleSendSimMessage, scheduleSimAutoReply, simDmMessagesMap],
  );

  const handleStartDirectCall = useCallback(
    async (targetUid: string, targetName: string, mode: CallMode) => {
      if (!authUser) {
        await handleGoogleSignIn();
        return;
      }
      await handleStartDirectChat(targetUid, targetName);
      const participants = [authUser.uid, targetUid].sort();
      const dmId = `dm_${participants[0].slice(0, 12)}_${participants[1].slice(0, 12)}`;
      const dmRoom: ChatRoom = {
        id: dmId,
        type: 'direct',
        name: targetName,
        topic: 'direct',
        isPublic: false,
        participantIds: participants,
        lastMessageText: '',
        createdBy: authUser.uid,
      };
      await callState.sendCallInvite(dmRoom, targetUid, targetName, mode, activeSubsite);
    },
    [authUser, handleGoogleSignIn, handleStartDirectChat, callState, activeSubsite],
  );

  // ── Profile, Gender & Privacy Consent Handlers ────────────────────
  const handleRequestGps = useCallback(() => {
    void requestBrowserLocation().then((resolved) => {
      if (resolved) {
        const label = resolved.displayLabel || resolved.city;
        setGpsCoords(resolved.coords);
        setDetectedCity(label);
        notify(
          resolved.country && resolved.country !== label
            ? `המיקום עודכן: ${label} (${resolved.country})`
            : `המיקום עודכן: ${label}`,
        );
      } else {
        notify('לא התקבלה הרשאת מיקום — ניתן לבחור או לחפש כל עיר בעולם ידנית');
      }
    });
  }, [requestBrowserLocation, notify]);

  const handleSaveProfile = useCallback(
    async (updated: {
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
      ageGroup?: PublicProfile['ageGroup'];
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!authUser) return { ok: false, error: 'יש להתחבר תחילה' };
      try {
        const nextHandle = sanitizeHandle(
          updated.handle,
          currentUserProfile?.handle || `member_${authUser.uid.slice(0, 6)}`,
        ).slice(0, VALIDATION_LIMITS.handleMax);
        const nextHandleKey = normalizeHandleKey(nextHandle);
        const prevHandle = currentUserProfile?.handle || '';
        const prevHandleKey =
          currentUserProfile?.handleKey || (prevHandle ? normalizeHandleKey(prevHandle) : '');
        const handleChanged =
          nextHandle !== prevHandle || !currentUserProfile?.handleKey || nextHandleKey !== prevHandleKey;

        const explicitAge = Number(updated.datingAge);
        const hasValidAdultAge = Number.isInteger(explicitAge) && explicitAge >= 18 && explicitAge <= 99;
        if (updated.datingActive && (serverAgeStatus !== '18_plus' || !hasValidAdultAge)) {
          return { ok: false, error: 'פרסום כרטיס היכרויות דורש אימות גיל בגיר (18+) והזנת גיל מפורש.' };
        }
        const privatePatch: Record<string, unknown> = {
          datingActive: Boolean(updated.datingActive && serverAgeStatus === '18_plus'),
          ...(hasValidAdultAge ? { datingAge: explicitAge } : {}),
          datingLookingFor: updated.datingLookingFor.slice(0, 80),
          ...(updated.gender ? { gender: updated.gender } : {}),
          ...(updated.ageGroup ? { ageGroup: updated.ageGroup } : {}),
          updatedAt: serverTimestamp(),
        };

        const publicProfilePatch = {
          displayName: updated.displayName.slice(0, VALIDATION_LIMITS.displayNameMax),
          handle: nextHandle,
          handleKey: nextHandleKey,
          avatarUrl: updated.avatarUrl.slice(0, VALIDATION_LIMITS.avatarUrlMax),
          bio: updated.bio.slice(0, VALIDATION_LIMITS.bioMax),
          city: updated.city.slice(0, VALIDATION_LIMITS.cityMax),
          topics: updated.topics.slice(0, VALIDATION_LIMITS.maxTopics),
          updatedAt: serverTimestamp(),
        };
        const activateDating =
          Boolean(updated.datingActive) && serverAgeStatus === '18_plus' && hasValidAdultAge;
        const datingRef = doc(db, 'datingCards', authUser.uid);
        const datingMutable = {
          displayName: updated.displayName.slice(0, VALIDATION_LIMITS.displayNameMax),
          avatarUrl: updated.avatarUrl.slice(0, VALIDATION_LIMITS.avatarUrlMax),
          city: updated.city.slice(0, VALIDATION_LIMITS.cityMax),
          bio: updated.bio.slice(0, VALIDATION_LIMITS.bioMax),
          topics: updated.topics.slice(0, VALIDATION_LIMITS.maxTopics),
          datingAge: explicitAge,
          lookingFor: updated.datingLookingFor.slice(0, 80),
          isActive: true,
          updatedAt: serverTimestamp(),
        };

        if (handleChanged) {
          await runTransaction(db, async (tx) => {
            const newHandleRef = doc(db, 'handles', nextHandleKey);
            const newHandleSnap = await tx.get(newHandleRef);
            if (newHandleSnap.exists() && newHandleSnap.data()?.uid !== authUser.uid) {
              throw new Error('HANDLE_TAKEN');
            }

            let oldHandleRef: ReturnType<typeof doc> | null = null;
            let deleteOldHandle = false;
            if (prevHandleKey && prevHandleKey !== nextHandleKey) {
              oldHandleRef = doc(db, 'handles', prevHandleKey);
              const oldHandleSnap = await tx.get(oldHandleRef);
              deleteOldHandle =
                oldHandleSnap.exists() && oldHandleSnap.data()?.uid === authUser.uid;
            }

            const existingDatingSnap = activateDating ? await tx.get(datingRef) : null;

            if (deleteOldHandle && oldHandleRef) {
              tx.delete(oldHandleRef);
            }

            if (newHandleSnap.exists()) {
              tx.update(newHandleRef, {
                handle: nextHandle,
                updatedAt: serverTimestamp(),
              });
            } else {
              tx.set(newHandleRef, {
                uid: authUser.uid,
                handle: nextHandle,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }

            tx.update(doc(db, 'publicProfiles', authUser.uid), publicProfilePatch);
            tx.update(doc(db, 'users', authUser.uid), privatePatch);
            if (activateDating) {
              if (existingDatingSnap?.exists()) {
                tx.update(datingRef, datingMutable);
              } else {
                tx.set(datingRef, {
                  uid: authUser.uid,
                  ...datingMutable,
                  createdAt: serverTimestamp(),
                });
              }
            } else {
              tx.delete(datingRef);
            }
          });
        } else {
          const existingDatingSnap = activateDating
            ? await getDoc(datingRef).catch(() => null)
            : null;
          const batch = writeBatch(db);
          batch.update(doc(db, 'publicProfiles', authUser.uid), publicProfilePatch);
          batch.update(doc(db, 'users', authUser.uid), privatePatch);
          if (activateDating) {
            if (existingDatingSnap?.exists()) {
              batch.update(datingRef, datingMutable);
            } else {
              batch.set(datingRef, {
                uid: authUser.uid,
                ...datingMutable,
                createdAt: serverTimestamp(),
              });
            }
          } else {
            batch.delete(datingRef);
          }
          await batch.commit();
        }
        if (updated.avatarUrl) {
          saveLocalAvatarOverride(authUser.uid, updated.avatarUrl);
          setLocalAvatarOverride(updated.avatarUrl);
        }
        setCurrentUserProfile((prev) =>
          prev
            ? {
                ...prev,
                displayName: updated.displayName.slice(0, VALIDATION_LIMITS.displayNameMax),
                handle: nextHandle,
                handleKey: nextHandleKey,
                avatarUrl: updated.avatarUrl
                  ? updated.avatarUrl.slice(0, VALIDATION_LIMITS.avatarUrlMax)
                  : prev.avatarUrl,
                bio: updated.bio.slice(0, VALIDATION_LIMITS.bioMax),
                city: updated.city.slice(0, VALIDATION_LIMITS.cityMax),
                topics: updated.topics.slice(0, VALIDATION_LIMITS.maxTopics),
              }
            : prev,
        );
        notify('הפרופיל עודכן ושותף לכל המתחמים');
        return { ok: true };
      } catch (err) {
        if (err instanceof Error && err.message === 'HANDLE_TAKEN') {
          return {
            ok: false,
            error: 'שם המשתמש (@handle) כבר תפוס על ידי חבר אחר בקהילה. בחר כינוי שונה.',
          };
        }
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'שגיאה בשמירת הפרופיל',
        };
      }
    },
    [authUser, currentUserProfile?.handle, currentUserProfile?.handleKey, notify],
  );

  const handleUpdateGender = useCallback(
    async (gender: MemberGender) => {
      if (!authUser) {
        await handleGoogleSignIn();
        return;
      }
      await updateDoc(doc(db, 'users', authUser.uid), {
        gender,
        updatedAt: serverTimestamp(),
      });
      notify('העדפת המגדר נשמרה');
    },
    [authUser, handleGoogleSignIn, notify],
  );

  const handleUpdateConsent = useCallback(
    async (next: { analyticsPersonalization: boolean; marketingAttribution: boolean }) => {
      const { locale, countryCode } = detectSafeLocaleAndCountry();
      const merged: UserPrivacyConsent = {
        essentialLocked: true,
        analyticsPersonalization: next.analyticsPersonalization,
        marketingAttribution: next.marketingAttribution,
        privacyPolicyVersion: PRIVACY_POLICY_VERSION,
        locale,
        countryCode,
        updatedAt: new Date().toISOString(),
      };
      setPrivacyConsent(merged);
      if (!next.analyticsPersonalization) {
        clearFirstPartyExperimentCookies();
      }
      if (authUser && authUser.emailVerified) {
        await updateDoc(doc(db, 'users', authUser.uid), {
          consentEssential: true,
          consentAnalytics: next.analyticsPersonalization,
          consentMarketing: next.marketingAttribution,
          consentUpdatedAt: serverTimestamp(),
          privacyPolicyVersion: PRIVACY_POLICY_VERSION,
          locale,
          countryCode,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      notify('העדפות הפרטיות עודכנו');
    },
    [authUser, notify],
  );

  const handlePlayMediaUrl = useCallback(
    (url: string, title?: string) => {
      setDockExternalRequest({ url, title, nonce: Date.now() });
      setDockOpenSignal((n) => n + 1);
    },
    [],
  );

  const handleShareYoutubeToForum = useCallback(
    (episode: YouTubeEpisode) => {
      setProfileModalOpen(false);
      handlePlayMediaUrl(episode.watchUrl, episode.title);
      notify(`נטען בנגן: ${episode.title}`);
    },
    [handlePlayMediaUrl, notify],
  );

  const handleShareYoutubeToChat = useCallback(
    (episode: YouTubeEpisode) => {
      setProfileModalOpen(false);
      handlePlayMediaUrl(episode.watchUrl, episode.title);
      if (window.innerWidth < 768) setChatDrawerOpen(true);
      else setDesktopChatDocked(true);
    },
    [handlePlayMediaUrl],
  );

  const handleOpenNotification = useCallback(
    (notif: PortalNotification) => {
      markRead(notif.id);
      handleSelectHub(notif.subsite);
      setHighlightedArticleId(notif.postId);
    },
    [markRead, handleSelectHub],
  );

  const handleQuickReplyToPostFromInbox = useCallback(
    (notif: PortalNotification, text: string) => {
      addLocalReplyFromInbox(notif, text);
      bumpDailyMission('social_reply', 1, 'max');
      markRead(notif.id);
    },
    [addLocalReplyFromInbox, markRead],
  );

  // ── Native Slot Cards (Adblock-Resilient Organic Monetization) ────
  const feedNativeCards = useMemo(() => {
    if (!globalConfig.monetizationEnabled || !globalConfig.affiliateCardsEnabled) return [];
    if (globalConfig.slotForumFeedEnabled === false) return [];
    return nativeSlots.filter((s) => s.isActive && s.placementSurfaces.includes('forum_feed'));
  }, [globalConfig, nativeSlots]);

  const chatNativeCard = useMemo(() => {
    if (!globalConfig.monetizationEnabled || !globalConfig.affiliateCardsEnabled) return null;
    if (globalConfig.slotChatLobbyEnabled === false) return null;
    return (
      nativeSlots.find((s) => s.isActive && s.placementSurfaces.includes('chat_lobby')) || null
    );
  }, [globalConfig, nativeSlots]);

  // ── Reusable Live Chat Panel ──────────────────────────────────────
  const chatPanelElement = (isDrawer: boolean) => (
    <Suspense
      fallback={
        <div className="h-full w-full flex items-center justify-center text-xs font-semibold text-slate-600 dark:text-slate-300">
          טוען צ׳אט חי...
        </div>
      }
    >
      <RealTimeChatPanel
        currentUserProfile={currentUserProfile}
        currentUid={authUser?.uid || null}
        authReady={authReady}
        rooms={allRooms}
        communityMembers={communityMembers}
        activeRoomId={activeRoomId}
        activeSubsite={activeSubsite}
        suggestedRoomId={activeHub.defaultRoomId}
        callState={callState}
        renderInlineCall={!callState.expanded}
        onSelectRoom={(id) => setActiveRoomId(id)}
        onCreateTopicRoom={handleCreateTopicRoom}
        onStartDirectChat={handleStartDirectChat}
        onStartDirectCall={handleStartDirectCall}
        onRequireLogin={handleGoogleSignIn}
        onCloseMobile={isDrawer ? () => setChatDrawerOpen(false) : () => setDesktopChatDocked(false)}
        onOpenMusicPlayer={() => setDockOpenSignal((n) => n + 1)}
        isDrawer={isDrawer}
        onApplyChatModerator={() => {
          if (!authUser) {
            void handleGoogleSignIn();
            return;
          }
          setApplyModSubsite('chat');
        }}
        hasAppliedForChat={appliedSubsites.has('chat')}
        nativeSlotCard={chatNativeCard}
        canTrackNativeMetrics={privacyConsent.analyticsPersonalization}
        simMessagesMap={simDmMessagesMap}
        simTypingByRoom={simTypingByRoom}
        onSendSimMessage={handleSendSimMessage}
        onDeleteSimMessage={handleDeleteSimMessage}
        onIncomingChatMessage={handleIncomingLiveChatMessage}
        onMentionProfile={(profile, msgText) => {
          void handleStartDirectChat(profile.uid, profile.displayName, msgText);
        }}
        onOpenProfilePeek={setPeekProfile}
        circleMessages={socialCircle.state.messages}
        circleMessagesByRoom={socialCircle.state.messagesByRoom}
        circleTyping={socialCircle.typingIndicator}
        quotaFallbackActive={socialCircle.quotaFallbackActive}
        onUserTypingSignal={socialCircle.signalUserTyping}
        onUserChatInteraction={(msgText, meta) => {
          void sendCoreOsEvent('chat_message', {
            text: msgText,
            roomId: meta.roomId || activeRoomId || undefined,
            subsite: activeSubsite,
          });
          const circleTargetId =
            meta.targetUid && meta.targetUid.startsWith('circle-')
              ? (meta.targetUid.replace('circle-', '') as 'noa' | 'omer' | 'daniel' | 'maya')
              : null;
          // Strict Speaker Lock: in personal 1-on-1 DMs with another contact (e.g. ליאת הרשקוביץ),
          // completely block circle personas from replying or interjecting.
          if (meta.isPersonalDm && !circleTargetId) {
            livingProfile.ingestText(msgText, 'chat');
            socialCircle.signalUserTyping();
            return;
          }
          socialCircle.recordInteraction('chat', activeHub.shortLabelHe, msgText, {
            threadId: meta.roomId,
            userId: authUser?.uid || otpSession?.user.uid || null,
            lockedPersonaId: circleTargetId,
            chamberId: meta.chamberId,
            overridePersona: meta.chamberPersona || null,
            recentMessages: meta.recentMessages,
          });
        }}
      />
    </Suspense>
  );

  // ── Adaptive Center Feed Renderer (Swaps ONLY Center Feed Per Subdomain) ──
  const renderAdaptiveSubsiteFeed = () => {
    if (showHomeHubOverview) {
      const passportMatches = livingProfile.getMatchedOffers(
        'passport',
        explicitTravelZoneSelected ? travelZoneId : null,
        1,
      );
      const dealsMatches = livingProfile.getMatchedOffers('deals', null, 4);
      const digestMatches = livingProfile.getMatchedOffers('digest', null, 1);

      return (
        <PortalHomeHub
          profile={effectiveProfile}
          isSignedIn={isEffectivelySignedIn}
          detectedCity={detectedCity}
          travelZoneId={travelZoneId}
          passportOffer={passportMatches[0] || null}
          dealsOffers={dealsMatches}
          digestOffer={digestMatches[0] || null}
          isDigestChipDismissed={livingProfile.isDigestChipDismissed}
          onDismissDigestChip={livingProfile.dismissDigestChip}
          onClickAffiliateOffer={livingProfile.markOfferCooldown}
          sortMode={globalSortMode}
          onChangeSortMode={setGlobalSortMode}
          onSelectTravelZone={handleSelectTravelZone}
          onLaunchTravelGroup={(zoneId, groupName) => {
            const zone = getGlobalTravelZone(zoneId);
            handleSelectTravelZone(zoneId);
            setActiveRoomId(zone.chatRoomId);
            handleSelectHub(zone.recommendedSubsite);
            setSearchQuery('');
            notify(`נכנסת לקהילת "${groupName}" (${zone.shortHe})`);
          }}
          personalSpace={personalSpace}
          userBelonging={loadUserBelonging()}
          streakDays={streakDays}
          karmaPoints={karmaPoints}
          myOwnPostsCount={myOwnPostsCount}
          unreadNotifications={notifications.filter((n) => !n.read)}
          unreadBySubsite={unreadBySubsite}
          recentPosts={curatedPosts.slice(0, 24)}
          communityMembers={communityMembers}
          friendUids={friendUids}
          activeSubsite={activeSubsite}
          isHomeHubOpen={showHomeHubOverview}
          likedPostIds={likedPostIds}
          isMediaPlaying={mediaPlayback.isPlaying}
          mediaPlaybackTitle={mediaPlayback.titleHe}
          onSelectSubsite={handleSelectHub}
          onSelectSubItem={handleSelectDrawerSubItem}
          onToggleHobby={(hobbyId) => {
            const currentHobbies = personalSpace?.hobbies ?? [];
            const exists = currentHobbies.includes(hobbyId);
            const nextSpace: PersonalSpaceData = {
              ...personalSpace,
              hobbies: exists
                ? currentHobbies.filter((h) => h !== hobbyId)
                : [...currentHobbies, hobbyId].slice(0, 8),
            };
            setPersonalSpace(nextSpace);
            savePersonalSpace(authUser?.uid || null, nextSpace);
          }}
          onOpenPersonalSpace={(tab = 'avatar') => {
            setPersonalSpaceTab(tab);
            setPersonalSpaceOpen(true);
          }}
          onOpenNewPost={() => {
            if (traditionSettings.shabbatQuietMode) {
              notify('מצב שבת שקט (קריאה בלבד) פעיל — ניתן לכבות אותו בראש הפיד כדי לפרסם');
              return;
            }
            setComposerPrefill(null);
            setComposerOpen(true);
          }}
          onOpenQuickPost={(mode, prefill) => {
            if (prefill?.subsite) {
              setActiveSubsite(prefill.subsite);
            } else if (mode === 'meme') {
              setActiveSubsite('meme');
            } else if (mode === 'question') {
              setActiveSubsite('ask');
            } else if (mode === 'music' || mode === 'video' || mode === 'photo') {
              setActiveSubsite('forum');
            }
            setComposerPrefill({
              focusMode: mode,
              title: prefill?.title,
              body: prefill?.body,
            });
            setComposerOpen(true);
          }}
          onOpenRoomHub={handleOpenRoomHub}
          onOpenMyPosts={() => setMyPostsOpen(true)}
          onOpenQuickSetup={() => {
            setProfileModalTab('profile');
            setProfileModalOpen(true);
          }}
          onOpenNotification={handleOpenNotification}
          onOpenPost={(post) => {
            markPostSeen(post.id);
            handleSelectHub(post.subsite);
            setHighlightedArticleId(post.id);
          }}
          onLikePost={(postId) => {
            markPostSeen(postId);
            return handleLikePostById(postId);
          }}
          onSharePost={handleSharePost}
          onStartDirectChat={(uid, name, prompt) => void handleStartDirectChat(uid, name, prompt)}
          onOpenProfilePeek={setPeekProfile}
          onStoryReactionXp={(labelHe) => awardCompanionXp(5, labelHe)}
          onOpenMusicDock={() => setDockOpenSignal((n) => n + 1)}
          onOpenProfile={() => openProfileSection('overview')}
          onPlayMusic={(url, title) => handlePlayMediaUrl(url, title)}
          onRequireLogin={() => setLoginV3ModalOpen(true)}
          onDismissToFeed={() => setShowHomeHubOverview(false)}
          onOpenChat={() => {
            if (window.innerWidth < 768) setChatDrawerOpen(true);
            else setDesktopChatDocked(true);
          }}
          onJoinHeadsetLounge={handleJoinHeadsetAudio}
          onJoinVideoCall={handleJoinRoomVideoCall}
          onOpenReelsVideo={() => {
            setActiveTab('video');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenGames={() => {
            setActiveTab('games');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenElaboration={openElaboration}
          liveTrends={brokerTrends?.trendingTopics || []}
          realFriendsCount={liveFriendshipsCount}
          userLocale={userLocation.locale}
          userTimeZone={userLocation.timeZone}
          claimedToday={claimedToday}
          justCelebratedStreak={justCelebratedStreak}
          onClaimDailyStreak={() => {
            const ok = claimDailyStreak();
            if (ok) {
              emitPetHappyHop();
              notify('כל הכבוד! +15 נקודות קארמה נוספו לרצף היומי שלך 🔥');
            }
            return ok;
          }}
          onReportPost={openReportModalForPost}
          onQuickPublishAnonymous={async ({ mood, title, body, city }) => {
            livingProfile.ingestText(`${title} ${body}`, 'post');
            if (!authUser) {
              setLoginV3ModalOpen(true);
              return;
            }
            const catMap = {
              confession: 'וידויים וסודות',
              dilemma: 'דילמות אישיות',
              advice: 'התייעצות כללית',
              secret_praise: 'פרגון ואהבה',
            } as const;
            await createPortalPost({
              subsite: 'ask',
              category: catMap[mood] || 'דילמות אישיות',
              title,
              body,
              city,
              price: 0,
              imageUrl: '',
              isAnonymous: true,
              pollOptions: [],
            });
          }}
          traditionLevel={traditionSettings.traditionLevel}
          shabbatQuietMode={traditionSettings.shabbatQuietMode}
          onToggleShabbatQuietMode={() => {
            const next = {
              ...traditionSettings,
              shabbatQuietMode: !traditionSettings.shabbatQuietMode,
            };
            handleUpdateTraditionSettings(next);
            notify(
              next.shabbatQuietMode
                ? 'מצב שבת שקט הופעל — פרסום והתראות הושהו זמנית'
                : 'מצב שבת שקט כובה — חזרה לפעילות רגילה',
            );
          }}
          onOpenSpirituality={() => handleOpenSpirituality('tradition')}
          onOpenSpiritualityModule={(mod, sec) =>
            handleOpenSpirituality(mod, sec ? { utilitySection: sec } : undefined)
          }
          liveRefreshIntervalSec={liveRefreshPrefs.refreshIntervalSec}
          liveRefreshPaused={liveRefreshPrefs.paused}
          onChangeLiveRefreshInterval={(sec) =>
            handleUpdateLiveRefreshPrefs({ ...liveRefreshPrefs, refreshIntervalSec: sec })
          }
          onToggleLiveRefreshPaused={() => {
            const next = { ...liveRefreshPrefs, paused: !liveRefreshPrefs.paused };
            handleUpdateLiveRefreshPrefs(next);
            notify(next.paused ? 'רענון אוטומטי הושהה' : 'רענון אוטומטי חי הופעל');
          }}
          onNotify={notify}
          onOpenInviteFriends={
            authUser
              ? () => {
                  setOnboardingStep(2);
                  setOnboardingOpen(true);
                }
              : undefined
          }
        />
      );
    }

    switch (activeSubsite) {
      case 'forum':
      case 'marketplace':
      case 'tips':
      case 'ask':
      case 'meme':
        return (
          <PostFeedSubsite
            subsite={activeSubsite}
            posts={curatedPosts}
            externalSortMode={globalSortMode}
            orchestratedComments={combinedCommentsMap}
            searchQuery={searchQuery}
            detectedCity={detectedCity}
            currentUid={authUser?.uid || null}
            isAdmin={isActualGlobalAdmin}
            canModerateSubsite={canModerateActiveSubsite}
            canUseEditorialPersonas={canUseEditorialPersonas}
            systemPersonas={systemPersonas}
            hasAppliedForSubsite={appliedSubsites.has(activeSubsite)}
            onApplyModerator={() => {
              if (!authUser) {
                void handleGoogleSignIn();
                return;
              }
              setApplyModSubsite(activeSubsite);
            }}
            onPinPost={handlePinPost}
            likedPostIds={likedPostIds}
            favoritePostIds={favoritePostIds}
            followedPostIds={followedPostIds}
            votedPollMap={votedPollMap}
            votesMap={votesMap}
            highlightedArticleId={highlightedArticleId}
            prefillDraft={activeSubsite === 'forum' ? prefillForumDraft : null}
            onClearPrefillDraft={() => setPrefillForumDraft(null)}
            onCreatePost={createPortalPost}
            onUpdatePost={handleUpdatePost}
            onDeletePost={(postId) => handleDeletePost(postId)}
            onSharePost={handleSharePost}
            onReactPost={handleReactPost}
            onVoteKarma={(targetKey, dir) => {
              voteOnTarget(targetKey, dir);
            }}
            onToggleFavorite={handleToggleFavorite}
            onToggleFollowPost={toggleFollowPost}
            onAddComment={(post, body, isAnon) => handleAddComment(post.id, body, isAnon)}
            onDeleteComment={handleDeleteComment}
            onMessageAuthor={(post, prompt) =>
              handleStartDirectChat(post.authorId, post.authorName, prompt)
            }
            onRequireLogin={() => void handleGoogleSignIn()}
            getPostStat={getPostStat}
            onRecordView={recordPostView}
            authorStatsSummary={authorStatsSummary}
            onNavigateSubsite={handleSelectHub}
            onOpenRoomHub={handleOpenRoomHub}
            nativeSlotCards={feedNativeCards}
            showNativeSlots={feedNativeCards.length > 0}
            canTrackNativeMetrics={privacyConsent.analyticsPersonalization}
            onReportPost={openReportModalForPost}
            communityMembers={communityMembers}
            onOpenProfilePeek={setPeekProfile}
            hasMoreRemotePosts={hasMoreLivePosts}
            loadingMoreRemotePosts={loadingMorePosts}
            onLoadMoreRemotePosts={loadMorePosts}
          />
        );

      case 'jobs':
        return (
          <JobsSubsite
            posts={curatedPosts}
            commentsByPost={combinedCommentsMap}
            currentUserUid={authUser?.uid || null}
            myProfile={currentUserProfile}
            searchQuery={searchQuery}
            selectedCity={detectedCity}
            onRequestAuth={() => void handleGoogleSignIn()}
            onCreatePost={createPortalPost}
            onDeletePost={handleDeletePost}
            onLikePost={handleLikePostById}
            onAddComment={handleAddComment}
            onStartDirectChat={(uid, name) => void handleStartDirectChat(uid, name)}
            onReportPost={openReportModalForPost}
          />
        );

      case 'partners':
        return (
          <PartnersSubsite
            posts={curatedPosts}
            commentsByPost={combinedCommentsMap}
            currentUserUid={authUser?.uid || null}
            myProfile={currentUserProfile}
            searchQuery={searchQuery}
            selectedCity={detectedCity}
            onRequestAuth={() => void handleGoogleSignIn()}
            onCreatePost={createPortalPost}
            onDeletePost={handleDeletePost}
            onLikePost={handleLikePostById}
            onAddComment={handleAddComment}
            onStartDirectChat={(uid, name) => void handleStartDirectChat(uid, name)}
          />
        );

      case 'nightlife':
        return (
          <NightlifeSubsite
            posts={curatedPosts}
            commentsByPost={combinedCommentsMap}
            currentUserUid={authUser?.uid || null}
            currentUserProfile={effectiveProfile}
            searchQuery={searchQuery}
            onRequestAuth={() => void handleGoogleSignIn()}
            onStartDirectChat={(uid, name, prompt) => void handleStartDirectChat(uid, name, prompt)}
            onOpenProfilePeek={setPeekProfile}
            onOpenDating={() => handleSelectHub('dating')}
            onOpenLiveChat={() => {
              if (window.innerWidth < 768) setChatDrawerOpen(true);
              else setDesktopChatDocked(true);
            }}
            onCreatePost={createPortalPost}
            onDeletePost={handleDeletePost}
            onLikePost={handleLikePostById}
            onAddComment={handleAddComment}
          />
        );

      case 'proud':
        return (
          <ProudSubsite
            posts={curatedPosts}
            commentsByPost={combinedCommentsMap}
            currentUserUid={authUser?.uid || null}
            myProfile={currentUserProfile}
            searchQuery={searchQuery}
            selectedCity={detectedCity}
            onRequestAuth={() => void handleGoogleSignIn()}
            onCreatePost={createPortalPost}
            onDeletePost={handleDeletePost}
            onLikePost={handleLikePostById}
            onAddComment={handleAddComment}
            onStartDirectChat={(uid, name) => void handleStartDirectChat(uid, name)}
          />
        );

      case 'girls':
        return (
          <GirlsSubsite
            posts={allGirlsPosts}
            commentsByPost={combinedCommentsMap}
            currentUserUid={authUser?.uid || null}
            myProfile={currentUserProfile}
            isAdmin={isActualGlobalAdmin}
            canAccess={canAccessGirls}
            searchQuery={searchQuery}
            selectedCity={detectedCity}
            onRequestAuth={() => void handleGoogleSignIn()}
            onUpdateGender={handleUpdateGender}
            onReturnToForum={() => handleSelectHub('forum')}
            onCreateGirlsPost={createGirlsPost}
            onDeleteGirlsPost={async (postId) => {
              if (!authUser) return;
              await deleteDoc(doc(db, 'girlsPosts', postId));
              notify('הפוסט נמחק');
            }}
            onLikeGirlsPost={async (postId) => {
              const next = new Set(likedPostIds);
              if (next.has(postId)) next.delete(postId);
              else next.add(postId);
              setLikedPostIds(next);
            }}
            onAddGirlsComment={async (postId, body, isAnon) => {
              if (!authUser || !currentUserProfile) {
                await handleGoogleSignIn();
                return;
              }
              const clean = body.trim().slice(0, VALIDATION_LIMITS.commentMax);
              if (!clean) return;
              const isSeed = GIRLS_SEED_POSTS.some((p) => p.id === postId);
              if (isSeed) {
                setLiveCommentsByPost((prev) => ({
                  ...prev,
                  [postId]: [
                    ...(prev[postId] || []),
                    {
                      id: `local-${Date.now()}`,
                      postId,
                      authorId: authUser.uid,
                      authorName: isAnon ? 'אנונימית' : currentUserProfile.displayName,
                      authorAvatar: isAnon ? '' : currentUserProfile.avatarUrl,
                      body: clean,
                      isAnonymous: isAnon,
                      createdAt: new Date().toISOString(),
                    },
                  ],
                }));
                return;
              }
              const girlsCommentBatch = writeBatch(db);
              const girlsCommentRef = doc(collection(db, 'girlsPosts', postId, 'comments'));
              girlsCommentBatch.set(girlsCommentRef, {
                postId,
                authorId: authUser.uid,
                authorName: isAnon ? 'אנונימית' : currentUserProfile.displayName,
                authorAvatar: isAnon ? '' : currentUserProfile.avatarUrl,
                body: clean,
                isAnonymous: isAnon,
                createdAt: serverTimestamp(),
              });
              girlsCommentBatch.update(doc(db, 'girlsPosts', postId), {
                commentsCount: increment(1),
                updatedAt: serverTimestamp(),
              });
              await girlsCommentBatch.commit();
            }}
          />
        );

      case 'dating':
        return (
          <DatingSubsite
            profiles={liveDatingCards}
            myProfile={currentUserProfile}
            currentUid={authUser?.uid || null}
            myTopics={currentUserProfile?.topics}
            detectedCity={detectedCity}
            likedUids={datingLikedUids}
            matchedUids={matchedUids}
            onLikeProfile={handleLikeDatingProfile}
            onStartDirectChat={(target, prompt) =>
              handleStartDirectChat(target.uid, target.displayName, prompt)
            }
            onSaveInlineDatingProfile={async (core) => {
              await handleSaveProfile(core);
            }}
            onOpenChatDrawer={() => {
              if (window.innerWidth < 768) setChatDrawerOpen(true);
              else setDesktopChatDocked(true);
            }}
            onNavigateSubsite={handleSelectHub}
            onRequireLogin={() => void handleGoogleSignIn()}
            requestedIntentFilter={requestedDatingIntent}
            onReportProfile={openReportModalForProfile}
          />
        );

      case 'shlish':
        return (
          <ShlishSubsite
            profiles={INITIAL_SHLISH_PROFILES}
            currentUid={authUser?.uid || null}
            detectedCity={detectedCity}
            likedUids={datingLikedUids}
            matchedUids={matchedUids}
            onLikeProfile={handleLikeDatingProfile}
            onStartDirectChat={(target) =>
              handleStartDirectChat(target.uid, target.displayName)
            }
            onOpenProfileStudio={() => {
              setProfileModalTab('profile');
              setProfileModalOpen(true);
            }}
            onRequireLogin={() => void handleGoogleSignIn()}
          />
        );

      case 'babylee':
        return (
          <BabyleeSubsite
            profiles={INITIAL_BABYLEE_PROFILES}
            currentUid={authUser?.uid || null}
            detectedCity={detectedCity}
            likedUids={datingLikedUids}
            matchedUids={matchedUids}
            onLikeProfile={handleLikeDatingProfile}
            onStartDirectChat={(target) =>
              handleStartDirectChat(target.uid, target.displayName)
            }
            onOpenProfileStudio={() => {
              setProfileModalTab('profile');
              setProfileModalOpen(true);
            }}
            onRequireLogin={() => void handleGoogleSignIn()}
          />
        );

      case 'news':
        return (
          <NewsSecuritySubsite
            detectedCity={detectedCity}
            gpsCoords={gpsCoords}
            onRequestGps={handleRequestGps}
            onShareArticleToForum={(article: RssArticle) => {
              setPrefillForumDraft({
                subsite: 'forum',
                category: 'סקופים וחדשות',
                title: article.title,
                body: `${article.summary}\n\nמקור: ${article.sourceName} — ${article.link}`,
              });
              handleSelectHub('forum');
              notify('הכתבה הועברה לפורום לפתיחת דיון');
            }}
          />
        );

      case 'stage':
        return (
          <StageSubsite
            posts={curatedPosts}
            commentsByPost={combinedCommentsMap}
            likedIds={likedPostIds}
            favoriteIds={favoritePostIds}
            currentUid={authUser?.uid || null}
            currentUserProfile={currentUserProfile}
            isAdmin={isActualGlobalAdmin}
            activeCategory={stageCategory}
            onSelectCategory={setStageCategory}
            searchQuery={searchQuery}
            deepLinkedPostId={highlightedArticleId}
            onClearDeepLink={() => setHighlightedArticleId(null)}
            onCreatePost={(payload) =>
              createPortalPost({
                subsite: 'stage',
                category: payload.category,
                title: payload.title,
                body: payload.body,
                city: payload.city || detectedCity,
                price: 0,
                imageUrl: payload.imageUrl || '',
                isAnonymous: payload.isAnonymous,
                pollOptions: [],
              })
            }
            onDeletePost={(post) => handleDeletePost(post.id)}
            onLikePost={(post) => handleReactPost(post)}
            onToggleFavorite={handleToggleFavorite}
            onAddComment={(postId, body, isAnon) => handleAddComment(postId, body, Boolean(isAnon))}
            onDeleteComment={handleDeleteComment}
            onSharePost={handleSharePost}
            onShareToChat={(text) => {
              if (window.innerWidth < 768) setChatDrawerOpen(true);
              else setDesktopChatDocked(true);
              notify(text.slice(0, 60));
            }}
            onMessageAuthor={(uid, displayName) => void handleStartDirectChat(uid, displayName)}
            onPlaySpotifySoundtrack={(url, title) => handlePlayMediaUrl(url, title)}
            onSelectContextTag={(tag) => {
              setSearchQuery(tag);
              handleSelectHub('forum');
            }}
            onBlockTag={handleAddBlockedTag}
            onRequireLogin={() => void handleGoogleSignIn()}
            onNotify={notify}
          />
        );

      case 'schoolsux':
        return (
          <SchoolSuxSubsite
            posts={curatedPosts}
            commentsByPost={combinedCommentsMap}
            likedIds={likedPostIds}
            favoriteIds={favoritePostIds}
            currentUid={authUser?.uid || null}
            isAdmin={isActualGlobalAdmin}
            searchQuery={searchQuery}
            onCreatePost={createPortalPost}
            onDeletePost={handleDeletePost}
            onLikePost={handleLikePostById}
            onToggleFavorite={handleToggleFavorite}
            onAddComment={handleAddComment}
            onSharePost={handleSharePost}
            onRequireLogin={() => void handleGoogleSignIn()}
            onNotify={notify}
          />
        );

      case 'hevre':
        return (
          <HevreSubsite
            posts={curatedPosts}
            commentsByPost={combinedCommentsMap}
            likedIds={likedPostIds}
            currentUid={authUser?.uid || null}
            isAdmin={isActualGlobalAdmin}
            detectedCity={detectedCity}
            searchQuery={searchQuery}
            getPostStat={getPostStat}
            onRecordView={recordPostView}
            authorStatsSummary={authorStatsSummary}
            onCreatePost={createPortalPost}
            onDeletePost={handleDeletePost}
            onLikePost={handleLikePostById}
            onAddComment={handleAddComment}
            onSharePost={handleSharePost}
            onMessageMember={(uid, name, prompt) => void handleStartDirectChat(uid, name, prompt)}
            onRequireLogin={() => void handleGoogleSignIn()}
            onNotify={notify}
          />
        );

      case 'mekusharim':
        return (
          <MekusharimSubsite
            posts={curatedPosts}
            commentsByPost={combinedCommentsMap}
            likedIds={likedPostIds}
            currentUid={authUser?.uid || null}
            isAdmin={isActualGlobalAdmin}
            detectedCity={detectedCity}
            searchQuery={searchQuery}
            getPostStat={getPostStat}
            onRecordView={recordPostView}
            authorStatsSummary={authorStatsSummary}
            onCreatePost={createPortalPost}
            onDeletePost={handleDeletePost}
            onLikePost={handleLikePostById}
            onAddComment={handleAddComment}
            onSharePost={handleSharePost}
            onMessagePromoter={(uid, name, prompt) => void handleStartDirectChat(uid, name, prompt)}
            onRequireLogin={() => void handleGoogleSignIn()}
            onNotify={notify}
          />
        );

      case 'sector51':
        return (
          <Sector51Subsite
            posts={curatedPosts}
            commentsByPost={combinedCommentsMap}
            likedIds={likedPostIds}
            currentUid={authUser?.uid || null}
            isAdmin={isActualGlobalAdmin}
            detectedCity={detectedCity}
            searchQuery={searchQuery}
            getPostStat={getPostStat}
            onRecordView={recordPostView}
            authorStatsSummary={authorStatsSummary}
            onCreatePost={createPortalPost}
            onDeletePost={handleDeletePost}
            onLikePost={handleLikePostById}
            onAddComment={handleAddComment}
            onSharePost={handleSharePost}
            onRequireLogin={() => void handleGoogleSignIn()}
            onNotify={notify}
            onStartRadarTopic={(title, body) => {
              setComposerPrefill({ title, body, focusMode: 'default' });
              setComposerOpen(true);
            }}
            onOpenChatRoom={() => {
              if (window.innerWidth < 768) setChatDrawerOpen(true);
              else setDesktopChatDocked(true);
            }}
            onJoinVoiceHeadset={handleJoinHeadsetAudio}
            onJoinVideoCall={handleJoinRoomVideoCall}
          />
        );
    }
  };

  const handleToggleJungleAudio = useCallback(() => {
    const next = jungleAudioEngine.toggle();
    setJungleAudioOn(next);
    notify(next ? 'צלילי הג׳ונגל הטרופי הופעלו ברקע' : 'צלילי הג׳ונגל הושתקו');
  }, [notify]);

  const handleToggleCritters = useCallback(() => {
    setCrittersVisible((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('chatfxp-jungle-critters-v1', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleEnsureCrittersVisible = useCallback(() => {
    setCrittersVisible(true);
    try {
      window.localStorage.setItem('chatfxp-jungle-critters-v1', '1');
    } catch {
      // ignore
    }
  }, []);

  const handleJoinHeadsetAudio = useCallback(() => {
    if (window.innerWidth < 768) setChatDrawerOpen(true);
    else setDesktopChatDocked(true);
    if (!authUser) {
      void handleGoogleSignIn();
      return;
    }
    if (viewedRoom) {
      void callState.joinCall(viewedRoom, 'audio');
      notify(`התחברת לחדר האוזניות של ${activeHub.shortLabelHe}`);
    }
  }, [authUser, viewedRoom, callState, activeHub.shortLabelHe, notify]);

  const handleJoinRoomVideoCall = useCallback(() => {
    if (window.innerWidth < 768) setChatDrawerOpen(true);
    else setDesktopChatDocked(true);
    if (!authUser) {
      void handleGoogleSignIn();
      return;
    }
    if (viewedRoom) {
      void callState.joinCall(viewedRoom, 'video');
    }
  }, [authUser, viewedRoom, callState]);

  const ActiveHubIcon = activeHub.icon;
  const activeTravelZone = useMemo(() => getGlobalTravelZone(travelZoneId), [travelZoneId]);
  const pulseCompanionZone = useMemo(
    () => (travelZoneId === 'israel' ? getGlobalTravelZone('thailand') : activeTravelZone),
    [travelZoneId, activeTravelZone],
  );

  // Silently prefetch secondary live info drawer snapshots on idle (low priority, non-blocking)
  useEffect(() => {
    const cancel = prefetchAllElaborationSnapshotsIdle({
      cityHe: detectedCity,
      coords: gpsCoords,
      destLabelHe: pulseCompanionZone.shortHe,
      destCoords: { lat: pulseCompanionZone.lat, lng: pulseCompanionZone.lng },
    });
    return cancel;
  }, [detectedCity, gpsCoords, pulseCompanionZone.shortHe, pulseCompanionZone.lat, pulseCompanionZone.lng]);

  /**
   * VIEWPORT BUDGET CONTRACT (Single-Source-of-Truth Invariants):
   * - At most 1 date/weather/time widget mounted on screen (`[data-viewport-widget="single-date-weather-pill"]`)
   * - At most 1 primary navigation header bar (`[data-viewport-widget="single-primary-header"]`, 48px height)
   * - At most 1 news ticker bar mounted on screen (`[data-viewport-widget="single-news-ticker"]`)
   */
  useEffect(() => {
    if (!isEffectivelySignedIn || typeof document === 'undefined') return;
    const dateWeatherCount = document.querySelectorAll('[data-viewport-widget="single-date-weather-pill"]').length;
    const primaryHeaderCount = document.querySelectorAll('[data-viewport-widget="single-primary-header"]').length;
    const newsTickerCount = document.querySelectorAll('[data-viewport-widget="single-news-ticker"]').length;
    if (import.meta.env.DEV) {
      if (dateWeatherCount > 1 || primaryHeaderCount > 1 || newsTickerCount > 1) {
        console.warn('[chatfxp viewport budget violation]', {
          dateWeatherCount,
          primaryHeaderCount,
          newsTickerCount,
        });
      }
    }
  }, [isEffectivelySignedIn, activeTab, activeSubsite, showHomeHubOverview]);

  const activeSubsiteTheme = useMemo(
    () => (activeTab === 'home' && !showHomeHubOverview ? getSubsiteTheme(activeSubsite) : null),
    [activeTab, showHomeHubOverview, activeSubsite],
  );

  const [ambientPromptVisible, setAmbientPromptVisible] = useState(false);

  const dismissAmbientPrompt = useCallback(
    (persistSession = true) => {
      setAmbientPromptVisible(false);
      const storageKey = activeSubsiteTheme?.ambientSuggestion?.sessionStorageKey;
      if (persistSession && storageKey && typeof window !== 'undefined') {
        try {
          window.sessionStorage.setItem(storageKey, '1');
        } catch {
          // ignore
        }
      }
    },
    [activeSubsiteTheme],
  );

  // Show non-intrusive 1-tap ambient suggestion pill when entering a themed subsite with idle player
  useEffect(() => {
    const suggestion = activeSubsiteTheme?.ambientSuggestion;
    if (!suggestion || mediaPlayback.isPlaying || jungleAudioOn) {
      setAmbientPromptVisible(false);
      return;
    }
    try {
      if (window.sessionStorage.getItem(suggestion.sessionStorageKey) === '1') {
        setAmbientPromptVisible(false);
        return;
      }
    } catch {
      // ignore
    }
    setAmbientPromptVisible(true);
    const autoDismissId = window.setTimeout(() => {
      setAmbientPromptVisible(false);
    }, 10_000);
    return () => window.clearTimeout(autoDismissId);
  }, [activeSubsiteTheme, mediaPlayback.isPlaying, jungleAudioOn]);

  const handleStartTopicFromHeadline = useCallback(
    (headline: string, url: string) => {
      setActiveTab('home');
      setShowHomeHubOverview(false);
      if (
        activeSubsite === 'dating' ||
        activeSubsite === 'shlish' ||
        activeSubsite === 'babylee'
      ) {
        setActiveSubsite('forum');
      }
      setComposerPrefill({
        title: headline.slice(0, VALIDATION_LIMITS.titleMax),
        body: url ? `מה דעתכם על הידיעה הזו?\n${url}` : 'מה דעתכם על הנושא הזה?',
        focusMode: 'default',
      });
      setComposerOpen(true);
    },
    [activeSubsite],
  );

  // ── LIGHTWEIGHT ANTI-SCRAPER HONEYPOT SANDBOX (Disallowed in robots.txt) ──
  if (isHoneypotPath(publicPathname)) {
    return <HoneypotSandboxPage pathname={publicPathname} />;
  }

  // ── PUBLIC SEO & TECH SHOWCASE DIRECTORY (/explore, /explore/features, /explore/technology) ──
  // Renders identical static HTML to search crawlers and signed-out visitors with zero login wall.
  if (isExploreRoute) {
    return (
      <ExploreRouter
        pathname={publicPathname}
        onNavigateExplore={handleNavigateExplore}
        onOpenLogin={handleExitExploreToLogin}
      />
    );
  }

  // ── PUBLIC PAGE AT `/` FOR LOGGED-OUT VISITORS (Matches SSR HTML 1:1) ──
  const publicSearchParams = new URLSearchParams(publicSearch);
  const rawPublicSubsite = (publicSearchParams.get('subsite') || '').trim().toLowerCase();
  const publicSelectedSectionId = PUBLIC_SECTION_IDS.has(rawPublicSubsite) ? rawPublicSubsite : null;
  const publicSelectedPostId = (publicSearchParams.get('article') || '').trim() || null;

  if (!isEffectivelySignedIn) {
    if (loggedOutAuthMode || pendingQrApproval) {
      return (
        <JungleLoginGatePage
          signingInGoogle={signingIn}
          initialMode={loggedOutAuthMode || 'signin'}
          onBackToPublicHome={handleBackToPublicHome}
          incomingQrPair={pendingQrApproval}
          onSignInGoogle={handleGoogleSignIn}
          onSignInGoogleRedirect={handleGoogleSignInRedirect}
          onEmailPasswordAuth={handleEmailPasswordAuth}
          onResetPassword={handlePasswordReset}
          onOtpAuthenticated={handleOtpAuthenticated}
        />
      );
    }

    const isCleanPublicRoute = isSafePublicGrowthPath(publicPathname);
    if (!authReady && !isCleanPublicRoute) {
      return (
        <div
          dir={portalI18n.dir}
          className="min-h-dvh bg-[#062117] text-white flex flex-col items-center justify-center gap-3 p-6"
        >
          <ChatFxpMark className="w-14 h-14 animate-pulse" />
          <p className="font-display text-sm font-semibold text-emerald-100/90">
            טוען את החשבון שלך ב-chatfxp...
          </p>
        </div>
      );
    }

    return (
      <PublicHomePage
        activePath={publicPathname}
        selectedSectionId={publicSelectedSectionId}
        selectedPostId={publicSelectedPostId}
        isSignedIn={false}
        onOpenAuth={handleOpenPublicAuth}
        onNavigatePublicUrl={handleNavigatePublicUrl}
      />
    );
  }

  const topNavTabs: RadioTunerTab[] = [
    {
      id: 'home_overview',
      labelHe: 'ראשי · פיד פתוח',
      shortHe: 'ראשי',
      icon: Home,
      active: activeTab === 'home' && showHomeHubOverview,
      onClick: () => {
        setActiveTab('home');
        setShowHomeHubOverview(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    },
    {
      id: 'news',
      labelHe: 'חדשות ומבזקים',
      shortHe: 'חדשות',
      icon: Newspaper,
      active: activeTab === 'home' && !showHomeHubOverview && activeSubsite === 'news',
      onClick: () => handleSelectHub('news'),
    },
    {
      id: 'video_reels',
      labelHe: 'וידאו, מוזיקה, פודקאסט ורילס',
      shortHe: 'וידאו ומוזיקה',
      icon: Film,
      active: activeTab === 'video',
      onClick: () => {
        setActiveTab('video');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    },
    {
      id: 'games_hub',
      labelHe: 'משחקים, טריוויה ואתגרים',
      shortHe: 'משחקים',
      icon: Gamepad2,
      active: activeTab === 'games',
      onClick: () => {
        setActiveTab('games');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    },
    {
      id: 'dating',
      labelHe: 'היכרויות וחברים',
      shortHe: 'היכרויות',
      icon: Heart,
      active: activeTab === 'home' && !showHomeHubOverview && activeSubsite === 'dating',
      onClick: () => handleSelectHub('dating'),
    },
    {
      id: 'forum',
      labelHe: 'פורומים ודיונים',
      shortHe: 'פורומים',
      icon: MessageSquare,
      active: activeTab === 'home' && !showHomeHubOverview && activeSubsite === 'forum',
      onClick: () => handleSelectHub('forum'),
    },
    {
      id: 'stage',
      labelHe: 'במה, שירה וספרות',
      shortHe: 'במה וספרות',
      icon: Feather,
      active: activeTab === 'home' && !showHomeHubOverview && activeSubsite === 'stage',
      onClick: () => handleSelectHub('stage'),
    },
    {
      id: 'nightlife',
      labelHe: 'חיי לילה ומוזיקה',
      shortHe: 'חיי לילה',
      icon: Music2,
      active: activeTab === 'home' && !showHomeHubOverview && activeSubsite === 'nightlife',
      onClick: () => handleSelectHub('nightlife'),
    },
    {
      id: 'sector51',
      labelHe: 'רדאר טיסות, חלל ו-EV',
      shortHe: 'רדאר וחלל',
      icon: Radar,
      active: activeTab === 'home' && !showHomeHubOverview && activeSubsite === 'sector51' && !activeEntityView,
      onClick: () => handleSelectHub('sector51'),
    },
    {
      id: 'spirituality_tools',
      labelHe: 'רוחניות וכלים · הורוסקופ, סידור, תהילים, גימטריה ונתב״ג',
      shortHe: 'רוחניות וכלים',
      icon: Sparkles,
      active: activeTab === 'spirituality' && !activeEntityView,
      onClick: () => handleOpenSpirituality(spiritualityModule),
    },
  ];

  return (
    <div
      dir={portalI18n.dir}
      className={`relative min-h-dvh w-full max-w-full overflow-x-clip ${activeAmbiance.backdropClass} ${
        activeAmbiance.backdropImageUrl ? 'jungle-photo-active' : ''
      } text-slate-900 dark:text-slate-100 selection:bg-slate-900 selection:text-white dark:selection:bg-white dark:selection:text-slate-950 transition-colors duration-200`}
    >
      {/* ── LAYER -1 LUSH JUNGLE PHOTOGRAPHIC BACKDROP + SUBSITE THEME CROSS-FADE ── */}
      <JungleBackdropLayer
        ambiance={activeAmbiance}
        isDark={theme === 'dark'}
        ambientWindow={smartAmbient}
        subsiteTheme={activeSubsiteTheme}
      />

      {/* ── SINGLE PRIMARY TOP HEADER (Radio-Tuner Center Nav + Spacious 3-zone layout) ── */}
      <header
        data-viewport-widget="single-primary-header"
        className="portal-top-header sticky top-0 z-[60] md:h-[60px] lg:h-[66px] bg-white/96 dark:bg-[#091814]/96 border-b border-[#e2e5dc] dark:border-[#1c352c] shadow-[0_2px_12px_rgba(7,19,16,0.08)]"
      >
        <div className="relative h-[56px] md:h-full max-w-[1920px] mx-auto px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          {/* Zone 1 (RTL Start / Right): Drawer Button + Monogram Brand Mark (Compact so Nav gets full breathing room) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onMouseEnter={handleAutoOpenDrawer}
              onMouseLeave={handleScheduleAutoCloseDrawer}
              onClick={handleOpenDrawerPinned}
              aria-label="פתח מגירת מתחמים ותתי-קטגוריות"
              aria-expanded={drawerOpen}
              className={`min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-9 sm:h-9 rounded-full inline-flex items-center justify-center shrink-0 transition-colors ${
                showHomeHubOverview && activeTab === 'home' ? 'lg:hidden' : 'inline-flex'
              } ${
                drawerOpen
                  ? 'theme-accent-btn'
                  : 'bg-white/75 dark:bg-[#122820]/75 border border-white/70 dark:border-emerald-200/20 shadow-xs text-slate-800 dark:text-slate-100 hover:bg-[#e5ebe3] dark:hover:bg-[#19352b]'
              }`}
            >
              <Menu className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                const now = Date.now();
                const rect = e.currentTarget.getBoundingClientRect();
                const markCenterX = rect.right - 22;
                const markCenterY = rect.top + rect.height * 0.5;
                const recent = [...logoClickTimestampsRef.current.filter((t) => now - t < 1700), now];
                const step = Math.min(recent.length, 3);
                const burstId = ++logoBurstSeqRef.current;
                const hapticPalette = [
                  { label: '+1', accent: '#38bdf8', glow: 'rgba(56, 189, 248, 0.85)' },
                  { label: '+2', accent: '#e879f9', glow: 'rgba(232, 121, 249, 0.90)' },
                  { label: '+3! ✨', accent: '#fde047', glow: 'rgba(250, 204, 21, 0.95)' },
                ];
                const styleMeta = hapticPalette[step - 1];

                setLogoPopKey((k) => k + 1);
                setLogoHapticBursts((prev) => [
                  ...prev.slice(-4),
                  {
                    id: burstId,
                    label: styleMeta.label,
                    x: markCenterX,
                    y: markCenterY,
                    step,
                    accent: styleMeta.accent,
                    glow: styleMeta.glow,
                  },
                ]);
                window.setTimeout(() => {
                  setLogoHapticBursts((prev) => prev.filter((b) => b.id !== burstId));
                }, 1150);

                try {
                  if (step === 1) navigator.vibrate?.(12);
                  else if (step === 2) navigator.vibrate?.([12, 20, 16]);
                  else navigator.vibrate?.([20, 26, 36, 18, 42]);
                } catch {
                  // Ignore unsupported vibration APIs
                }

                logoClickTimestampsRef.current = recent;
                if (recent.length >= 3) {
                  logoClickTimestampsRef.current = [];
                  setPrideEggOrigin({ x: markCenterX, y: markCenterY });
                  setPrideEggKey((k) => k + 1);
                  jungleAudioEngine.playPrideRainbowChime();
                  if (!logoAwardedRef.current) {
                    logoAwardedRef.current = true;
                    awardCompanionXp(15, 'גילית את דגל ישראל בצבעי הגאווה! 🇮🇱🏳️‍🌈');
                  }
                  return;
                }
                setActiveTab('home');
                setShowHomeHubOverview(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-2 min-w-0 text-right shrink-0 group"
              aria-label={`chatfxp · ${activeAmbiance.labelHe}`}
              title={`chatfxp · ${activeAmbiance.labelHe}`}
            >
              <span
                key={logoPopKey}
                className={logoPopKey > 0 ? 'pride-logo-pop inline-flex shrink-0' : 'inline-flex shrink-0'}
              >
                <ChatFxpMark
                  skin={activeAmbiance}
                  showCostume={skinPrefs.decorationsMode === 'festive' && !activeSubsiteTheme}
                  className="w-9 h-9 lg:w-10 lg:h-10 shrink-0 transition-transform duration-200 group-hover:scale-105"
                />
              </span>
              <span
                className="font-display text-[17px] lg:text-[19px] font-extrabold tracking-tight whitespace-nowrap hidden sm:inline transition-colors"
                style={{
                  color:
                    theme === 'dark'
                      ? activeAmbiance.logo.wordmarkTintDark
                      : activeAmbiance.logo.wordmarkTintLight,
                }}
              >
                chatfxp
              </span>
            </button>

            {/* Search bar removed to keep the top bar spacious and all nav items comfortable */}

            {activeTab === 'home' && !showHomeHubOverview && (
              <div className="hidden 2xl:flex items-center gap-1.5 min-w-0 shrink-0">
                <span className="text-xs font-bold text-[#0f5e43] dark:text-emerald-400 inline-flex items-center gap-1">
                  <ActiveHubIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate max-w-[110px]">{activeHub.shortLabelHe}</span>
                </span>
                <button
                  type="button"
                  onClick={handleSelectHomeOverview}
                  className="h-6 px-2 rounded-lg bg-[#eff3ee] dark:bg-[#132922] text-[11px] font-semibold text-[#0f5e43] dark:text-emerald-300 hover:opacity-85 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <ArrowRight className="w-3 h-3" />
                  <span>ראשי</span>
                </button>
              </div>
            )}

            {isActualFounder && rolePreview && (
              <button
                type="button"
                onClick={() => setRolePreview(null)}
                className="h-6 px-2 rounded-lg theme-gold-btn text-[11px] font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                <span>תצוגה: {rolePreview.role}</span>
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Zone 2 (Center): Radio-Tuner Horizontal Navigation (Centered Active Tab + Mouse Drag & Touch Swipe) */}
          <RadioTunerNavBar
            tabs={topNavTabs}
            onAnyTabClicked={() => setMoreNavOpen(false)}
            className="hidden md:flex"
          />

          {/* Mobile Full-Width Expandable Search Overlay (< sm) with 50-Profile Instant Lookup */}
          {searchOpen && (
            <div className="sm:hidden fixed top-0 inset-x-0 z-50 h-[52px] px-2.5 bg-white dark:bg-[#091814] border-b border-[#e2e5dc] dark:border-[#1c352c] flex items-center gap-2 shadow-lg">
              <Search className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`חפש חברים או פוסטים ב${activeHub.labelHe}...`}
                autoFocus
                className="flex-1 min-w-0 h-10 px-3 rounded-full bg-[#f2f4ef] dark:bg-[#122820] border border-[#dce3d7] dark:border-[#1c352c] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43]"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchOpen(false);
                }}
                aria-label="סגור חיפוש"
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-[#f2f4ef] dark:hover:bg-[#122820] shrink-0"
              >
                <X className="w-5 h-5" />
              </button>

              {(() => {
                const q = searchQuery.trim().toLowerCase().replace(/^@/, '');
                if (!q) return null;
                const matchedProfiles = communityMembers
                  .filter(
                    (m) =>
                      m.displayName.toLowerCase().includes(q) ||
                      m.handle.toLowerCase().includes(q) ||
                      m.city.toLowerCase().includes(q),
                  )
                  .slice(0, 6);
                if (matchedProfiles.length === 0) return null;
                return (
                  <div className="fixed top-[52px] inset-x-0 z-50 max-h-[85dvh] overflow-y-auto bg-white dark:bg-[#0b1b16] border-b border-[#e2e5dc] dark:border-[#1c352c] shadow-2xl">
                    <div className="px-4 py-2 border-b border-[#ecefe8] dark:border-[#173028] text-xs font-bold text-slate-600 dark:text-slate-300">
                      פרופילים תואמים
                    </div>
                    <div className="divide-y divide-[#f1f3ed] dark:divide-[#152d25]">
                      {matchedProfiles.map((member) => (
                        <button
                          key={member.uid}
                          type="button"
                          onClick={() => {
                            setPeekProfile(member);
                            setSearchOpen(false);
                          }}
                          className="w-full min-h-[52px] px-4 py-2.5 flex items-center gap-3 text-right hover:bg-[#f5f7f3] dark:hover:bg-[#122820]"
                        >
                          <UserAvatar
                            src={member.avatarUrl}
                            name={member.displayName}
                            size="xs"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-bold text-slate-950 dark:text-white truncate">
                              {member.displayName}
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                              @{member.handle} · {member.city}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Zone 3 (RTL End / Left): Compact Clock/Weather Chip + Quick Circular Actions + Profile Pill */}
          <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
            <div className="hidden xl:flex items-center shrink-0">
              <HeaderCompactPulseChip
                city={detectedCity}
                countryLabel={userLocation.country}
                userTimeZone={userLocation.timeZone}
                userLocale={userLocation.locale}
                coords={gpsCoords}
                travelZoneLabelHe={pulseCompanionZone.shortHe}
                travelZoneTimeZone={pulseCompanionZone.timeZone}
                travelZoneCoords={{ lat: pulseCompanionZone.lat, lng: pulseCompanionZone.lng }}
                compactOnScroll={isPageScrolled}
                gpsBusy={userLocation.gpsBusy}
                traditionLevel={traditionSettings.traditionLevel}
                prayerAlertsEnabled={traditionSettings.prayerAlertsEnabled}
                onTogglePrayerAlerts={() => {
                  const next = {
                    ...traditionSettings,
                    prayerAlertsEnabled: !traditionSettings.prayerAlertsEnabled,
                  };
                  handleUpdateTraditionSettings(next);
                  notify(
                    next.prayerAlertsEnabled
                      ? 'התראות זמני תפילה הופעלו'
                      : 'התראות זמני תפילה הושתקו',
                  );
                }}
                onOpenSiddur={(prayerContext) =>
                  handleOpenSpirituality('tradition', prayerContext ? { prayerContext } : undefined)
                }
                onOpenZmanim={() => handleOpenSpirituality('tradition', { utilitySection: 'shabbat' })}
                onSelectLocationPreset={(preset) => {
                  setManualUserLocation(preset);
                  setDetectedCity(preset.city);
                  setGpsCoords({ lat: preset.lat, lng: preset.lng });
                  notify(`המיקום עודכן ל-${preset.city} (${preset.country})`);
                }}
                onRequestBrowserGps={requestBrowserLocation}
                onPulseEventsLoaded={setPulseHotEvents}
                onOpenElaboration={openElaboration}
              />
            </div>

            <div className="hidden md:block shrink-0">
              <FriendsRequestsPopover
                realMembers={communityMembers}
                currentUserUid={effectiveUid}
                onOpenProfile={(prof) => setPeekProfile(prof)}
                onSendTreat={(prof, treat, message) => {
                  const treatLabel = treat === 'coffee' ? 'קפה חם' : 'מנגו טרי';
                  awardCompanionXp(5, `שלחת ${treatLabel} ל-${prof.displayName}! (+5 XP)`);
                  void handleStartDirectChat(prof.uid, prof.displayName, message);
                }}
                onOpenInviteModal={() => {
                  setOnboardingOpen(true);
                }}
                circlePendingInvite={socialCircle.pendingInvite}
                circleAcceptedFriends={socialCircle.acceptedProfiles}
                onAcceptCircleInvite={socialCircle.acceptFriendRequest}
                onDeferCircleInvite={socialCircle.deferFriendRequest}
                onOpenCircleChat={() => {
                  setDesktopChatDocked(true);
                  openPanel('chat');
                }}
              />
            </div>

            {!searchOpen && (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="חיפוש"
                className="sm:hidden min-w-[44px] min-h-[44px] rounded-full bg-white/80 dark:bg-[#122820]/80 border border-white/70 dark:border-emerald-200/20 flex items-center justify-center text-slate-700 dark:text-slate-200"
              >
                <Search className="w-5 h-5" />
              </button>
            )}

            {/* Quick Create (+) Circular Button (Desktop only — mobile uses context-aware bottom nav '+') */}
            <button
              type="button"
              onClick={() => {
                setComposerPrefill(null);
                setComposerOpen(true);
              }}
              title={!showHomeHubOverview && activeSubsite === 'stage' ? 'פרסם יצירה חדשה' : 'פרסום חדש'}
              aria-label="פרסום חדש"
              className="hidden md:inline-flex w-9 h-9 rounded-full bg-[#f2f4ef] dark:bg-[#122820] hover:bg-[#e5ebe3] dark:hover:bg-[#19352b] text-slate-800 dark:text-slate-100 items-center justify-center transition-colors shrink-0"
            >
              <Plus className="w-4 h-4" />
            </button>

            {/* Unified Chat & Video Popover Button (Merged from bottom dock to free ticker space) */}
            <div className="hidden md:block relative">
              <button
                type="button"
                onClick={() => {
                  closeAllDockPopovers();
                  setNotificationsPopoverOpen(false);
                  setAccountMenuOpen(false);
                  setMessengerPopoverOpen((v) => !v);
                }}
                title={callState.isInCall ? 'צ׳אט ושיחת וידאו פעילה' : 'צ׳אט חי ושיחות וידאו'}
                aria-label="צ׳אט חי ושיחות וידאו"
                aria-expanded={messengerPopoverOpen}
                className={`relative h-9 px-2.5 rounded-full inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
                  messengerPopoverOpen || desktopChatDocked || chatDrawerOpen || callState.isInCall
                    ? 'theme-accent-btn shadow-xs'
                    : 'bg-[#f2f4ef] dark:bg-[#122820] hover:bg-[#e5ebe3] dark:hover:bg-[#19352b] text-slate-800 dark:text-slate-100'
                }`}
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <Video className="w-3.5 h-3.5 shrink-0 opacity-90" />
                {callState.isInCall && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-0.5 -left-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-[#091814] animate-pulse"
                  />
                )}
              </button>

              {messengerPopoverOpen && (
                <div
                  onMouseLeave={() => setMessengerPopoverOpen(false)}
                  className="absolute left-0 top-12 z-50 w-80 max-w-[calc(100vw-24px)] max-h-[80dvh] flex flex-col rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] shadow-2xl overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-[#ecefe8] dark:border-[#1c352c] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <h3 className="font-display text-sm font-extrabold text-slate-950 dark:text-white">
                        צ׳אט ווידאו
                      </h3>
                      <span className="text-[11px] font-semibold text-[#0f5e43] dark:text-emerald-400">
                        {dynamicOnlineEntries.length} מחוברים עכשיו
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMessengerPopoverOpen(false)}
                      aria-label="סגור חלון צ׳אט ווידאו"
                      className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-[#f2f4ef] dark:hover:bg-[#132922] transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Quick Chat & Video Dual Action Row */}
                  <div className="grid grid-cols-2 gap-2 p-2.5 border-b border-[#ecefe8] dark:border-[#162d25] bg-[#f4f8f3]/80 dark:bg-[#081a14]/75">
                    <button
                      type="button"
                      onClick={() => {
                        setMessengerPopoverOpen(false);
                        if (window.innerWidth < 768) setChatDrawerOpen(true);
                        else setDesktopChatDocked(true);
                      }}
                      className="h-9 px-2.5 rounded-xl bg-white dark:bg-[#112820] hover:bg-emerald-50 dark:hover:bg-[#16362b] border border-[#d6e3d3] dark:border-emerald-700/40 text-xs font-bold text-slate-900 dark:text-emerald-50 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-300 shrink-0" />
                      <span>פתח צ׳אט חי</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMessengerPopoverOpen(false);
                        closeAllDockPopovers();
                        setDesktopChatDocked(true);
                        if (!authUser) {
                          setLoginV3ModalOpen(true);
                          return;
                        }
                        if (viewedRoom) void callState.joinCall(viewedRoom, 'video');
                      }}
                      aria-pressed={callState.isInCall}
                      className={`h-9 px-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        callState.isInCall
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                          : 'bg-[#0f5e43] hover:bg-[#0b4b35] text-white shadow-xs'
                      }`}
                    >
                      <Video className="w-3.5 h-3.5 shrink-0" />
                      <span>{callState.isInCall ? 'בווידאו חי' : 'וידאו בחדר'}</span>
                    </button>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-[#f2f4ef] dark:divide-[#162d25] p-1.5 pt-2">
                    {dynamicOnlineEntries.map((entry) => {
                      const member = entry.profile;
                      return (
                      <div
                        key={member.uid}
                        className="px-2 py-1.5 rounded-xl hover:bg-[#eff3ee] dark:hover:bg-[#132922] flex items-center gap-2 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setMessengerPopoverOpen(false);
                            setPeekProfile(member);
                          }}
                          className="flex items-center gap-2.5 min-w-0 flex-1 text-right"
                          title={`הצג כרטיס פרופיל של ${member.displayName}`}
                        >
                          <div className="relative shrink-0">
                            <UserAvatar src={member.avatarUrl} name={member.displayName} size="sm" />
                            <span
                              aria-hidden="true"
                              className="absolute -bottom-0.5 -left-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-[#0d1e19]"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {member.displayName}
                              </span>
                              {entry.isCompanion && entry.badgeHe && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-[9px] font-semibold text-[#0f5e43] dark:text-emerald-300 shrink-0">
                                  {entry.badgeHe}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {entry.statusHe} · {member.city}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMessengerPopoverOpen(false);
                            void handleStartDirectChat(member.uid, member.displayName);
                          }}
                          aria-label={`צ׳אט מהיר עם ${member.displayName}`}
                          title="צ׳אט מהיר"
                          className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-[#0f5e43] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 flex items-center justify-center shrink-0 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      );
                    })}
                  </div>

                  <div className="p-2 border-t border-[#d8e3d5] dark:border-emerald-900/50 bg-[#eef3eb]/90 dark:bg-[#081a14]/90">
                    <button
                      type="button"
                      onClick={() => {
                        setMessengerPopoverOpen(false);
                        if (window.innerWidth < 768) setChatDrawerOpen(true);
                        else setDesktopChatDocked(true);
                      }}
                      className="w-full h-9 rounded-xl theme-accent-btn text-xs font-bold hover:opacity-90 transition-opacity"
                    >
                      פתח חלון צ׳אט מלא ({activeHub.shortLabelHe})
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Notifications Bell Circular Button + Quick Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setMessengerPopoverOpen(false);
                  setAccountMenuOpen(false);
                  setNotificationsPopoverOpen((v) => !v);
                }}
                title="התראות ועדכונים"
                aria-label="התראות ועדכונים"
                aria-expanded={notificationsPopoverOpen}
                className={`relative min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-9 sm:h-9 rounded-full inline-flex items-center justify-center transition-colors shrink-0 ${
                  notificationsPopoverOpen || activeTab === 'inbox'
                    ? 'theme-accent-btn'
                    : 'bg-[#f2f4ef] dark:bg-[#122820] hover:bg-[#e5ebe3] dark:hover:bg-[#19352b] text-slate-800 dark:text-slate-100'
                }`}
              >
                <Bell className="w-5 h-5 sm:w-4 sm:h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-mono tabular-nums font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notificationsPopoverOpen && (
                <div
                  onMouseLeave={() => setNotificationsPopoverOpen(false)}
                  className="fixed sm:absolute inset-x-2 sm:inset-x-auto sm:left-0 top-[56px] sm:top-12 z-50 sm:w-80 max-h-[85dvh] sm:max-h-[80dvh] flex flex-col rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] shadow-2xl overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-[#ecefe8] dark:border-[#1c352c] flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-extrabold text-slate-950 dark:text-white">
                      התראות
                    </h3>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllRead()}
                        className="text-[11px] font-bold text-[#0f5e43] dark:text-emerald-400 hover:underline"
                      >
                        סמן הכל כנקרא
                      </button>
                    )}
                  </div>

                  <BrowserPushSettingsCard
                    compact
                    isSupported={browserPush.isSupported}
                    permission={browserPush.permission}
                    prefs={browserPush.prefs}
                    isEffectivelyEnabled={browserPush.isEffectivelyEnabled}
                    isBusy={browserPush.isBusy}
                    onEnable={browserPush.enablePush}
                    onDisable={browserPush.disablePush}
                    onUpdatePrefs={browserPush.updatePrefs}
                    onSendTest={(channel) => browserPush.sendTestPush(channel, activeSubsite)}
                  />

                  <div className="max-h-72 overflow-y-auto divide-y divide-[#f2f4ef] dark:divide-[#162d25] p-1.5">
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                        הכל מעודכן — אין התראות חדשות כרגע.
                      </div>
                    ) : (
                      notifications.slice(0, 6).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setNotificationsPopoverOpen(false);
                            handleOpenNotification(item);
                          }}
                          className={`w-full px-3 py-2.5 rounded-xl text-right flex items-start gap-2.5 transition-colors ${
                            !item.read
                              ? 'bg-emerald-50/60 dark:bg-emerald-950/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/45'
                              : 'hover:bg-[#eff3ee] dark:hover:bg-[#132922]'
                          }`}
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                              {cleanDisplayText(item.authorName)} · {cleanDisplayText(item.postTitle)}
                            </p>
                            {item.previewText && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                                {cleanDisplayText(item.previewText)}
                              </p>
                            )}
                            <p className="text-[10px] font-semibold text-[#0f5e43] dark:text-emerald-400">
                              {formatHebrewTimeAgo(new Date(item.createdAtMs).toISOString())}
                            </p>
                          </div>
                          {!item.read && (
                            <span
                              aria-hidden="true"
                              className="w-2.5 h-2.5 rounded-full bg-[#0f5e43] dark:bg-emerald-400 shrink-0 mt-1.5"
                            />
                          )}
                        </button>
                      ))
                    )}
                  </div>

                  <div className="p-2 border-t border-[#ecefe8] dark:border-[#1c352c] bg-[#f8f7f2] dark:bg-[#0a1915]">
                    <button
                      type="button"
                      onClick={() => {
                        setNotificationsPopoverOpen(false);
                        setActiveTab('inbox');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="w-full h-9 rounded-xl bg-white dark:bg-[#132922] border border-[#e2e5dc] dark:border-[#1c352c] text-xs font-bold text-[#0f5e43] dark:text-emerald-300 hover:bg-emerald-50/70 dark:hover:bg-[#19352b] transition-colors"
                    >
                      לכל ההתראות והדואר ←
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Account Avatar + Name Pill Dropdown (Desktop only: mobile profile avatar lives exclusively in bottom nav 'אתה') */}
            {isEffectivelySignedIn && effectiveProfile ? (
              <div className="hidden md:flex relative">
                <button
                  type="button"
                  onClick={() => {
                    setMessengerPopoverOpen(false);
                    setNotificationsPopoverOpen(false);
                    setAccountMenuOpen((v) => !v);
                  }}
                  aria-expanded={accountMenuOpen}
                  aria-label="תפריט חשבון, פרופיל ועיצוב"
                  title={effectiveProfile.displayName}
                  className="h-9 pl-2 pr-1 rounded-full bg-[#f2f4ef] dark:bg-[#122820] hover:bg-[#e5ebe3] dark:hover:bg-[#19352b] inline-flex items-center gap-1.5 transition-colors shrink-0"
                >
                  <UserAvatar
                    src={effectiveProfile.avatarUrl}
                    name={effectiveProfile.displayName}
                    size="xs"
                  />
                  <span
                    title={effectiveProfile.displayName}
                    className="hidden min-[480px]:inline text-xs font-semibold text-slate-900 dark:text-white truncate max-w-[110px] sm:max-w-[160px]"
                  >
                    {effectiveProfile.displayName}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300 hidden min-[480px]:inline shrink-0" />
                </button>

                {accountMenuOpen && (
                  <div
                    onMouseLeave={() => setAccountMenuOpen(false)}
                    style={{ fontFamily: "'Heebo', 'Rubik', system-ui, sans-serif" }}
                    className="absolute left-0 top-12 z-[90] w-[288px] max-w-[calc(100vw-24px)] max-h-[calc(100dvh-112px)] overflow-y-auto overscroll-contain rounded-2xl bg-[#f4f8f2]/[0.98] dark:bg-[#081c15]/[0.98] border border-[#c3dac0] dark:border-emerald-700/45 shadow-[0_22px_54px_rgba(2,12,9,0.58)] p-2.5 space-y-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => openProfileSection('overview')}
                      className="w-full p-2.5 rounded-xl bg-[#e7f0e4] dark:bg-[#0f2c22] hover:bg-[#dce8d8] dark:hover:bg-[#14392c] border border-[#cce0c8] dark:border-emerald-700/35 flex items-center gap-3 text-right transition-colors"
                    >
                      <UserAvatar
                        src={effectiveProfile.avatarUrl}
                        name={effectiveProfile.displayName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-[15px] font-bold text-slate-950 dark:text-white truncate leading-tight">
                          {effectiveProfile.displayName}
                        </div>
                        <div dir="ltr" className="text-[12px] font-medium text-[#0f5e43] dark:text-[#6ee7b7] truncate text-right mt-0.5">
                          @{effectiveProfile.handle}
                        </div>
                      </div>
                    </button>

                    <div className="pt-1 space-y-0.5 text-[13.5px]">
                      <button
                        type="button"
                        onClick={() => openProfileSection('overview')}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 font-semibold text-slate-800 dark:text-[#f1f6f2] hover:bg-[#e5efe2] dark:hover:bg-[#133328] transition-colors"
                      >
                        <UserIcon className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300/90 shrink-0" />
                        <span>הפרופיל שלי</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openProfileSection('saved')}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-slate-800 dark:text-[#f1f6f2] hover:bg-[#e5efe2] dark:hover:bg-[#133328] transition-colors"
                      >
                        <span className="inline-flex items-center gap-3">
                          <Bookmark className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300/90 shrink-0" />
                          <span>פוסטים שמורים</span>
                        </span>
                        {favoritePostIds.size > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-600/15 dark:bg-emerald-500/20 font-mono text-[11px] font-bold text-[#0f5e43] dark:text-[#6ee7b7]">
                            {favoritePostIds.size}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openProfileSection('settings', 'content')}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 font-semibold text-slate-800 dark:text-[#f1f6f2] hover:bg-[#e5efe2] dark:hover:bg-[#133328] transition-colors"
                      >
                        <Tag className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300/90 shrink-0" />
                        <span>התאם תחומי עניין ותגיות</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openProfileSection('settings', 'profile')}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 font-semibold text-slate-800 dark:text-[#f1f6f2] hover:bg-[#e5efe2] dark:hover:bg-[#133328] transition-colors"
                      >
                        <SlidersHorizontal className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300/90 shrink-0" />
                        <span>הגדרות ופרטיות</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          setSafetyQueueOpen(true);
                          if (isActualGlobalAdmin) void communitySafety.loadAdminReports();
                        }}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-slate-800 dark:text-[#f1f6f2] hover:bg-[#e5efe2] dark:hover:bg-[#133328] transition-colors"
                      >
                        <span className="inline-flex items-center gap-3">
                          <Shield className="w-4 h-4 text-[#0f5e43] dark:text-[#6ee7b7] shrink-0" />
                          <span>
                            {isActualGlobalAdmin ? 'תור בדיקת דיווחים ובטיחות' : 'בטיחות ומשתמשים חסומים'}
                          </span>
                        </span>
                        {isActualGlobalAdmin && communitySafety.pendingReportsCount > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-mono font-bold">
                            {communitySafety.pendingReportsCount}
                          </span>
                        ) : communitySafety.blockedUsers.length > 0 ? (
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-300">
                            {communitySafety.blockedUsers.length}
                          </span>
                        ) : null}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          setQrApproveModalOpen(true);
                        }}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 font-semibold text-[#0f5e43] dark:text-[#6ee7b7] hover:bg-[#e5efe2] dark:hover:bg-[#133328] transition-colors"
                      >
                        <QrCode className="w-4 h-4 shrink-0" />
                        <span>אשר כניסה למחשב (QR)</span>
                      </button>

                      <div className="my-1.5 border-t border-[#d1e2ce] dark:border-emerald-800/60" />

                      {/* Atmosphere & Visual Settings */}
                      <button
                        type="button"
                        onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                        role="switch"
                        aria-checked={theme === 'dark'}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-slate-800 dark:text-[#f1f6f2] hover:bg-[#e5efe2] dark:hover:bg-[#133328] transition-colors"
                      >
                        <span className="inline-flex items-center gap-3">
                          {theme === 'dark' ? <Moon className="w-4 h-4 text-[#f5c451] shrink-0" /> : <Sun className="w-4 h-4 text-amber-500 shrink-0" />}
                          <span>מצב כהה</span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                            theme === 'dark'
                              ? 'bg-emerald-500 justify-start'
                              : 'bg-slate-400/70 justify-end'
                          }`}
                        >
                          <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          openDockPopover('themes');
                        }}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-slate-800 dark:text-[#f1f6f2] hover:bg-[#e5efe2] dark:hover:bg-[#133328] transition-colors"
                      >
                        <span className="inline-flex items-center gap-3 min-w-0">
                          <Palette className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300/90 shrink-0" />
                          <span className="truncate">ערכות עיצוב ותלבושות</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-200 shrink-0 max-w-[110px]">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: activeAmbiance.swatchPrimary }}
                          />
                          <span className="truncate">{activeAmbiance.labelHe}</span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const nextRegion = localeEngine.region === 'IL' ? 'US' : 'IL';
                          localeEngine.setRegion(nextRegion);
                          notify(
                            nextRegion === 'US'
                              ? 'אזור ותבנית עודכנו: US ($ · °F · 12h)'
                              : 'אזור ותבנית עודכנו: IL (₪ · °C · 24h)',
                          );
                        }}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-slate-800 dark:text-[#f1f6f2] hover:bg-[#e5efe2] dark:hover:bg-[#133328] transition-colors"
                      >
                        <span className="inline-flex items-center gap-3 min-w-0">
                          <Globe className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300/90 shrink-0" />
                          <span className="truncate">אזור ומטבע (IL / US)</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-200 shrink-0">
                          {localeEngine.profile.flag} {localeEngine.profile.shortLabel} · {localeEngine.profile.currencySymbol}
                        </span>
                      </button>

                      {pwaInstall.isInstallable && !pwaInstall.isInstalled && (
                        <button
                          type="button"
                          onClick={async () => {
                            const result = await pwaInstall.promptInstall();
                            if (result === 'accepted') {
                              setAccountMenuOpen(false);
                            }
                          }}
                          className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-slate-800 dark:text-[#f1f6f2] hover:bg-[#e5efe2] dark:hover:bg-[#133328] transition-colors"
                        >
                          <span className="inline-flex items-center gap-3 min-w-0">
                            <Download className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300/90 shrink-0" />
                            <span className="truncate">התקנת אפליקציה</span>
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleToggleJungleAudio}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-slate-800 dark:text-[#f1f6f2] hover:bg-[#e5efe2] dark:hover:bg-[#133328] transition-colors"
                      >
                        <span className="inline-flex items-center gap-3">
                          {jungleAudioOn ? (
                            <Volume2 className="w-4 h-4 text-emerald-600 dark:text-[#6ee7b7] shrink-0" />
                          ) : (
                            <VolumeX className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                          )}
                          <span>צלילי ג׳ונגל ברקע</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                            jungleAudioOn
                              ? 'bg-emerald-500/18 border-emerald-500/35 text-[#0f5e43] dark:text-[#6ee7b7]'
                              : 'bg-slate-200/80 border-slate-300/70 text-slate-600 dark:bg-slate-700/55 dark:border-slate-600/50 dark:text-slate-400'
                          }`}
                        >
                          {jungleAudioOn ? 'פועל' : 'כבוי'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleCritters}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-slate-800 dark:text-[#f1f6f2] hover:bg-[#e5efe2] dark:hover:bg-[#133328] transition-colors"
                      >
                        <span className="inline-flex items-center gap-3">
                          <Trees
                            className={`w-4 h-4 shrink-0 ${
                              crittersVisible
                                ? 'text-emerald-600 dark:text-[#6ee7b7]'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          />
                          <span>החבר הקטן שלי</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                            crittersVisible
                              ? 'bg-emerald-500/18 border-emerald-500/35 text-[#0f5e43] dark:text-[#6ee7b7]'
                              : 'bg-slate-200/80 border-slate-300/70 text-slate-600 dark:bg-slate-700/55 dark:border-slate-600/50 dark:text-slate-400'
                          }`}
                        >
                          {crittersVisible ? 'מוצג' : 'מוסתר'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          smartAmbient.toggleEnabled();
                          notify(
                            !smartAmbient.enabled
                              ? 'חלון האווירה החכם הופעל'
                              : 'חלון האווירה החכם כובה',
                          );
                        }}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-slate-800 dark:text-[#f1f6f2] hover:bg-[#e5efe2] dark:hover:bg-[#133328] transition-colors"
                      >
                        <span className="inline-flex items-center gap-3">
                          <Sparkles
                            className={`w-4 h-4 shrink-0 ${
                              smartAmbient.enabled
                                ? 'text-emerald-600 dark:text-[#6ee7b7]'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          />
                          <span>חלון אווירה חכם</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                            smartAmbient.enabled
                              ? 'bg-emerald-500/18 border-emerald-500/35 text-[#0f5e43] dark:text-[#6ee7b7]'
                              : 'bg-slate-200/80 border-slate-300/70 text-slate-600 dark:bg-slate-700/55 dark:border-slate-600/50 dark:text-slate-400'
                          }`}
                        >
                          {smartAmbient.enabled ? 'פועל' : 'כבוי'}
                        </span>
                      </button>

                      {authUser && canOpenGovernance && (
                        <>
                          <div className="my-1.5 border-t border-[#d1e2ce] dark:border-emerald-800/60" />
                          <button
                            type="button"
                            onClick={() => {
                              setAccountMenuOpen(false);
                              setGovernanceInitialTab('triage');
                              setGovernanceOpen(true);
                            }}
                            className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 font-semibold text-slate-900 dark:text-white bg-amber-500/12 dark:bg-amber-500/15 hover:bg-amber-500/20 border border-amber-500/25 transition-colors"
                          >
                            <Crown className="w-4 h-4 text-[#d9a441] shrink-0" />
                            <span>מרכז ניהול הקהילה</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAccountMenuOpen(false);
                              setGovernanceInitialTab('simulation');
                              setGovernanceOpen(true);
                            }}
                            className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-[#0f5e43] dark:text-[#6ee7b7] bg-emerald-500/12 dark:bg-emerald-500/15 hover:bg-emerald-500/22 border border-emerald-500/25 transition-colors"
                          >
                            <span className="inline-flex items-center gap-2.5">
                              <Users className="w-4 h-4 shrink-0" />
                              <span>ניהול קהילות ומדורים</span>
                            </span>
                            <span className="text-[11px] font-mono">
                              {simState.activeProfileIds.length}/50
                            </span>
                          </button>
                        </>
                      )}

                      <div className="pt-1.5 mt-1.5 border-t border-[#d1e2ce] dark:border-emerald-800/60">
                        <button
                          type="button"
                          onClick={() => void handleSignOut()}
                          className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 font-bold text-rose-600 dark:text-[#ff7e7e] hover:bg-rose-500/15 transition-colors"
                        >
                          <LogOut className="w-4 h-4 shrink-0" />
                          <span>התנתק</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                  aria-label={theme === 'dark' ? 'מצב יום (שמש)' : 'מצב לילה (ירח)'}
                  className="md:hidden w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-[#eff3ee] dark:hover:bg-[#132922]"
                >
                  <span key={theme} className="sun-moon-morph inline-flex">
                    {theme === 'dark' ? <Moon className="w-4 h-4 text-[#e2b35b]" /> : <Sun className="w-4 h-4 text-amber-500" />}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setLoginV3ModalOpen(true)}
                  className="h-8 px-3.5 rounded-xl theme-gold-btn text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>כניסה</span>
                </button>
              </div>
            )}
          </div>
        </div>
        {/* Mobile & Tablet Swipeable Radio-Tuner Top Navigation Strip */}
        <div className="md:hidden h-[42px] border-t border-[#e2e5dc]/80 dark:border-[#1c352c]/80 px-1 flex items-center">
          <RadioTunerNavBar
            tabs={topNavTabs}
            compact
            onAnyTabClicked={() => setMoreNavOpen(false)}
          />
        </div>
        {skinPrefs.decorationsMode === 'festive' && (
          <TopBarStringLights
            skin={activeAmbiance}
            isDark={theme === 'dark'}
            softened={Boolean(activeSubsiteTheme)}
          />
        )}
      </header>

      {/* Compact Auto-Holiday Arrival Greeting Bar (1-click Skin Studio or Dismiss) */}
      {resolvedSkin.isAutoHolidayApplied &&
        resolvedSkin.activeHoliday &&
        skinPrefs.dismissedHolidayKey !== resolvedSkin.activeHoliday.key &&
        !activeSubsiteTheme && (
          <div className="relative z-[30] max-w-[1440px] mx-auto px-3 sm:px-5 pt-2.5">
            <div className="milk-glass-surface rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2.5 text-xs border border-[var(--milk-glass-border)] shadow-sm">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles
                  className="w-4 h-4 shrink-0"
                  style={{ color: activeAmbiance.swatchPrimary }}
                />
                <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {resolvedSkin.activeHoliday.greetingHe}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setAmbiancePickerOpen(true)}
                  className="h-7 px-2.5 rounded-xl theme-accent-btn text-[11px] font-bold whitespace-nowrap transition-opacity hover:opacity-90"
                >
                  החלף עיצוב
                </button>
                <button
                  type="button"
                  onClick={handleDismissHolidayNotice}
                  aria-label="סגור הודעת חג"
                  className="w-7 h-7 rounded-xl inline-flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-black/8 dark:hover:bg-white/10 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Persistent floating right-edge tab removed — Hubs drawer opens cleanly from Top Bar */}

      {/* ── CONSISTENT STATIC CROSS-WIDE MAIN WORKSPACE (Zero Accidental Horizontal Page Shift) ── */}
      <div
        className={`w-full max-w-[1880px] mx-auto min-h-[calc(100dvh-52px)] md:min-h-[calc(100dvh-56px)] overflow-x-clip ${
          desktopChatDocked ? 'md:pl-[352px]' : ''
        }`}
      >
        <main className="relative z-10 w-full max-w-full overflow-x-clip px-2.5 sm:px-5 lg:px-6 pt-2 pb-24 md:pb-16">
          {globalConfig.globalAnnouncementActive &&
            globalConfig.globalAnnouncementText.trim() && (
              <div className="mb-4 px-4 py-2.5 rounded-2xl theme-accent-btn text-xs font-medium">
                {globalConfig.globalAnnouncementText}
              </div>
            )}

          {activeEntityView?.kind === 'topic' ? (
            <ErrorBoundary compact fallbackTitle="שגיאה בטעינת מרכז הנושא">
              <Suspense fallback={<div className="p-10 text-center text-xs text-slate-500">טוען מרכז נושא...</div>}>
                <TopicEntityHub
                  activeTag={activeEntityView.tag}
                  allPosts={allPosts}
                  selectedCity={detectedCity}
                  currentUserName={effectiveProfile?.displayName || 'את/ה'}
                  onSelectTag={(tag) => setActiveEntityView({ kind: 'topic', tag })}
                  onOpenPostSubsite={(sub) => handleSelectHub(sub)}
                  onOpenCreator={(authorId, authorName) => handleOpenCreatorHub(authorId, authorName)}
                  onBackHome={() => {
                    setActiveEntityView(null);
                    setActiveTab('home');
                  }}
                  onNotify={notify}
                />
              </Suspense>
            </ErrorBoundary>
          ) : activeEntityView?.kind === 'creator' ? (
            <ErrorBoundary compact fallbackTitle="שגיאה בטעינת עמוד הכותב">
              <Suspense fallback={<div className="p-10 text-center text-xs text-slate-500">טוען פרופיל כותב...</div>}>
                <CreatorProfileHub
                  authorId={activeEntityView.authorId}
                  authorNameFallback={activeEntityView.authorName}
                  allPosts={allPosts}
                  communityMembers={communityMembers}
                  currentUserName={effectiveProfile?.displayName || 'את/ה'}
                  selectedCity={detectedCity}
                  onOpenPostSubsite={(sub) => handleSelectHub(sub)}
                  onStartDirectChat={(uid, name) => void handleStartDirectChat(uid, name)}
                  onOpenTopic={handleOpenTopicHub}
                  onBackHome={() => {
                    setActiveEntityView(null);
                    setActiveTab('home');
                  }}
                  onNotify={notify}
                />
              </Suspense>
            </ErrorBoundary>
          ) : activeTab === 'spirituality' ? (
            <ErrorBoundary compact fallbackTitle="שגיאה בטעינת מתחם רוחניות וכלים">
              <Suspense fallback={<div className="p-10 text-center text-xs text-slate-500">טוען מתחם רוחניות וכלים...</div>}>
                <SpiritualityAndToolsHub
                  initialModule={spiritualityModule}
                  initialSign={spiritualitySign}
                  initialUtilitySection={spiritualityUtilitySection}
                  initialPrayerContext={spiritualityPrayerContext}
                  prayerContextNonce={spiritualityPrayerNonce}
                  selectedCity={detectedCity}
                  onChangeCity={(city) => {
                    setDetectedCity(city);
                    setManualUserLocation(city);
                    notify(`המיקום עודכן ל-${city}`);
                  }}
                  currentUserName={effectiveProfile?.displayName || 'את/ה'}
                  onOpenParashaDiscussion={(parashaHe) => {
                    handleSelectHub('news');
                    notify(`נפתח מדור פרשת השבוע (${parashaHe})`);
                  }}
                  onOpenNews={() => handleSelectHub('news')}
                  onBackHome={() => {
                    setActiveTab('home');
                    setShowHomeHubOverview(true);
                  }}
                  onNotify={notify}
                  onSelectAuthor={(name) => handleOpenCreatorHub(`author-${name}`, name)}
                  onActiveModuleChange={setSpiritualityModule}
                />
              </Suspense>
            </ErrorBoundary>
          ) : activeTab === 'video' ? (
            <ErrorBoundary compact fallbackTitle="שגיאה בטעינת מתחם הווידאו והרילס">
              <Suspense fallback={<div className="p-10 text-center text-xs text-slate-500">טוען מתחם וידאו...</div>}>
                <ReelsAndVideoHub
                  onShareVideoToFeed={(title, url, description) => {
                    setActiveTab('home');
                    setShowHomeHubOverview(false);
                    setActiveSubsite('forum');
                    setComposerPrefill({
                      title: title.slice(0, VALIDATION_LIMITS.titleMax),
                      body: description,
                      mediaUrl: url,
                      focusMode: 'default',
                    });
                    setComposerOpen(true);
                  }}
                  onNotify={notify}
                  onOpenProfilePeek={setPeekProfile}
                  onReelCommentXp={(labelHe) => awardCompanionXp(5, labelHe)}
                  currentUserName={effectiveProfile?.displayName || 'את/ה'}
                  currentUserAvatar={effectiveProfile?.avatarUrl || ''}
                />
              </Suspense>
            </ErrorBoundary>
          ) : activeTab === 'games' ? (
            <ErrorBoundary compact fallbackTitle="שגיאה בטעינת מתחם המשחקים">
              <Suspense fallback={<div className="p-10 text-center text-xs text-slate-500">טוען מתחם משחקים...</div>}>
                <GamesHubSubsite
                  onAwardXp={awardCompanionXp}
                  liveTriviaQuestion={brokerTrends?.triviaQuestion || null}
                  animalsDb={brokerTrends?.animalsDb || []}
                  currentUserName={currentUserProfile?.displayName || authUser?.displayName || undefined}
                  currentUserAvatar={currentUserProfile?.avatarUrl || authUser?.photoURL || undefined}
                  currentUserCity={currentUserProfile?.city || detectedCity}
                  currentUserStreak={streakDays}
                  currentUserKarma={karmaPoints}
                />
              </Suspense>
            </ErrorBoundary>
          ) : activeTab === 'inbox' ? (
            <div className="max-w-[1180px] mx-auto">
              <ErrorBoundary key="view-inbox" compact fallbackTitle="שגיאה בטעינת תיבת הדואר וההתראות">
                <Suspense
                  fallback={
                    <div className="min-h-[300px] flex items-center justify-center rounded-2xl milk-glass-surface text-xs font-semibold text-slate-600 dark:text-slate-300">
                      טוען תיבת דואר והתראות...
                    </div>
                  }
                >
              <CrossHubInboxView
                activeSubsite={activeSubsite}
                currentUid={effectiveUid}
                notifications={notifications}
                directRooms={[...(simDirectChatRooms ?? []), ...(liveDirectRooms ?? [])]}
                matchedProfiles={matchedProfiles}
                unreadCountByRoom={unreadCountByRoom}
                onMarkAllRead={markAllRead}
                onMarkNotificationRead={markRead}
                onOpenNotification={handleOpenNotification}
                onOpenDirectRoom={(roomId) => {
                  setActiveRoomId(roomId);
                  if (window.innerWidth < 768) setChatDrawerOpen(true);
                  else setDesktopChatDocked(true);
                }}
                onStartDirectChat={(uid, name, prompt) =>
                  void handleStartDirectChat(uid, name, prompt)
                }
                onQuickReplyDirectRoom={(roomId, text) => {
                  if (isSimulatedDmRoomId(roomId)) {
                    handleSendSimMessage(roomId, text);
                    bumpDailyMission('social_reply', 1, 'max');
                    notify('התגובה נשלחה מהתיבה! 💬');
                  } else {
                    setActiveRoomId(roomId);
                    setDesktopChatDocked(true);
                  }
                }}
                onQuickReplyToPost={handleQuickReplyToPostFromInbox}
                onRequireLogin={() => setLoginV3ModalOpen(true)}
              />
                </Suspense>
              </ErrorBoundary>
            </div>
          ) : activeTab === 'you' ? (
            <div className="max-w-[1180px] mx-auto">
              <ErrorBoundary key="view-you" compact fallbackTitle="שגיאה בטעינת הפרופיל והגדרות החשבון">
                <YouAccountView
              isSignedIn={isEffectivelySignedIn}
              signingIn={signingIn}
              authMethodLabel={authUser ? 'חשבון Google' : otpSession ? 'קוד חד-פעמי למייל' : 'אורח'}
              userEmail={effectiveEmail}
              profile={effectiveProfile}
              actualRole={actualRole}
              canOpenGovernance={canOpenGovernance}
              detectedCity={detectedCity}
              streakDays={streakDays}
              karmaPoints={karmaPoints}
              myPostsCount={myOwnPostsList.length}
              savedCount={favoritePostIds.size}
              theme={theme}
              ambianceId={ambianceId}
              cookieDomainLabel={ssoInfo.cookieDomain}
              jungleAudioOn={jungleAudioOn}
              crittersVisible={crittersVisible}
              ambientWindowEnabled={smartAmbient.enabled}
              travelZoneId={travelZoneId}
              initialSection={profileInitialTab}
              initialSettingsSection={profileInitialSettingsTab}
              myPosts={myOwnPostsList}
              savedPosts={savedPostsList}
              upvotedPosts={upvotedPostsList}
              pinnedInterests={pinnedInterests}
              blockedTags={blockedTags}
              onTogglePinInterest={handleTogglePinInterest}
              onToggleBlockPolitical={handleToggleBlockPolitical}
              onRemoveBlockedTag={handleRemoveBlockedTag}
              onSelectTravelZone={handleSelectTravelZone}
              onOpenPost={(post) => {
                handleSelectHub(post.subsite);
                setHighlightedArticleId(post.id);
              }}
              onOpenNewPost={() => {
                setComposerPrefill(null);
                setComposerOpen(true);
              }}
              onShareProfile={() => {
                const url = `${window.location.origin}/?profile=${encodeURIComponent(effectiveProfile?.handle || 'me')}`;
                if (navigator.clipboard) void navigator.clipboard.writeText(url).catch(() => {});
                notify('קישור הפרופיל הועתק לשיתוף!');
              }}
              onToggleJungleAudio={handleToggleJungleAudio}
              onToggleCritters={handleToggleCritters}
              onToggleAmbientWindow={() => {
                smartAmbient.toggleEnabled();
                notify(
                  !smartAmbient.enabled
                    ? 'חלון האווירה החכם הופעל'
                    : 'חלון האווירה החכם כובה',
                );
              }}
              onSignInGoogle={() => setLoginV3ModalOpen(true)}
              onSignOut={() => void handleSignOut()}
              onOpenEditProfile={() => {
                setProfileModalTab('profile');
                setProfileModalOpen(true);
              }}
              onOpenPrivacyData={() => {
                setProfileModalTab('privacy');
                setProfileModalOpen(true);
              }}
              onOpenMyPosts={() => setMyPostsOpen(true)}
              onOpenPersonalSpace={() => {
                setPersonalSpaceTab('avatar');
                setPersonalSpaceOpen(true);
              }}
              onOpenMediaDock={() => setDockOpenSignal((n) => n + 1)}
              onOpenGovernance={() => setGovernanceOpen(true)}
              onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              onSelectAmbiance={handleSelectSkin}
              communityMembers={communityMembers}
              onOpenProfilePeek={setPeekProfile}
              onStartDirectChat={(uid, name, prompt) =>
                void handleStartDirectChat(uid, name, prompt)
              }
              onSendFlowerXp={(name) => {
                awardCompanionXp(5, `פרח ל-${name}`);
                notify(`שלחת פרח ל-${name}! 🌸 (+5 XP)`);
              }}
              onFeedAnimal={() => {
                setFeedAnimalSignal((n) => n + 1);
                notify('זרקת פינוק טרופי לחיות ה-3D! 🥭');
              }}
              traditionSettings={traditionSettings}
              onChangeTraditionSettings={(next) => {
                handleUpdateTraditionSettings(next);
                notify(`מצב חוויה ומסורת עודכן: ${TRADITION_LEVEL_META[next.traditionLevel].labelHe}`);
              }}
              userProfileRecord={userProfileRecord}
              onUpdateUserProfileRecord={async (patch) => {
                if (!effectiveUid) return;
                const bearerToken =
                  otpSession?.token || (await authUser?.getIdToken?.().catch(() => null)) || null;
                const updated = await upsertUserProfileRecord(
                  { id: effectiveUid, ...patch },
                  bearerToken,
                );
                setUserProfileRecord(updated);
                if (typeof patch.alt_nickname === 'string' || typeof patch.use_alt_nickname_default === 'boolean') {
                  setPersonaAlias((prev) => ({
                    enabled:
                      typeof patch.use_alt_nickname_default === 'boolean'
                        ? patch.use_alt_nickname_default
                        : prev.enabled,
                    aliasName:
                      typeof patch.alt_nickname === 'string' && patch.alt_nickname.trim()
                        ? patch.alt_nickname.trim().slice(0, 32)
                        : prev.aliasName,
                  }));
                }
                notify('הגדרות החשבון והכינוי נשמרו בהצלחה');
              }}
              onReplayOnboardingTour={() => {
                setOnboardingStep(1);
                setOnboardingOpen(true);
              }}
              onDeleteAccount={async () => {
                if (!effectiveUid) return;
                const bearerToken =
                  otpSession?.token || (await authUser?.getIdToken?.().catch(() => null)) || null;
                await deleteUserProfileAccount(effectiveUid, bearerToken);
                if (authUser) {
                  const delBatch = writeBatch(db);
                  delBatch.delete(doc(db, 'datingCards', authUser.uid));
                  delBatch.delete(doc(db, 'publicProfiles', authUser.uid));
                  await delBatch.commit().catch(() => {});
                }
                setUserProfileRecord(null);
                notify('הפרופיל והחשבון שלך נמחקו בהצלחה. מתנתק...');
                await handleSignOut();
              }}
            />
              </ErrorBoundary>
            </div>
          ) : (
            <div className={showHomeHubOverview ? 'w-full' : 'max-w-[1260px] mx-auto'}>
              <ErrorBoundary
                key={`subsite-${showHomeHubOverview ? 'home' : activeSubsite}-${subsiteRetryNonce}`}
                compact
                fallbackTitle={`שגיאה זמנית בטעינת ${showHomeHubOverview ? 'הפיד הראשי' : activeHub.shortLabelHe}`}
                onRetry={() => setSubsiteRetryNonce((n) => n + 1)}
              >
                <Suspense
                  fallback={
                    <div className="p-12 text-center text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      טוען את המתחם...
                    </div>
                  }
                >
                  {renderAdaptiveSubsiteFeed()}
                </Suspense>
              </ErrorBoundary>
            </div>
          )}

          {/* Legal, disclaimers, accessibility & copyright live strictly on the Login Screen footer (AuthFooterLegal) — logged-in portal shows ONLY the original fixed bottom bar */}
        </main>
      </div>

      {/* Persistent floating left-edge chat tab removed — Chat opens cleanly from Bottom Bar */}

      {desktopChatDocked && (
        <aside
          aria-label="צ׳אט חי"
          className="hidden md:flex flex-col fixed left-0 top-[60px] lg:top-[66px] bottom-[60px] lg:bottom-[64px] z-35 w-[352px] bg-white dark:bg-[#071310] border-r border-[#e2e5dc] dark:border-[#1c352c] shadow-2xl overflow-hidden"
        >
          <div className="flex-1 min-h-0 overflow-hidden">{chatPanelElement(false)}</div>
        </aside>
      )}

      {/* ── SLIM MOBILE DOCKED BOTTOM TAB BAR (5 core 44x44+ tap targets, h-14 + safe-area) ── */}
      <nav
        data-bottom-dock="mobile"
        aria-label="ניווט תחתון"
        className="mobile-thumb-nav md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/96 dark:bg-[var(--portal-surface)]/96 border-t border-[var(--portal-border)] shadow-[0_-6px_22px_rgba(7,19,16,0.12)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 items-center h-14 px-1.5 gap-1">
          {/* Home */}
          <button
            type="button"
            onClick={() => {
              setMobileMoreOpen(false);
              if (activeTab === 'home') {
                setShowHomeHubOverview((v) => !v);
              } else {
                setActiveTab('home');
                setShowHomeHubOverview(false);
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-current={activeTab === 'home' ? 'page' : undefined}
            className={`min-h-[44px] min-w-[44px] py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'home'
                ? 'theme-accent-soft font-bold'
                : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <Home className="w-[19px] h-[19px]" />
            <span className="text-[11px] leading-none whitespace-nowrap">בית</span>
          </button>

          {/* Cross-Hub Inbox */}
          <button
            type="button"
            data-mail-mobile-btn="1"
            onClick={() => {
              setMobileMoreOpen(false);
              setActiveTab('inbox');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-current={activeTab === 'inbox' ? 'page' : undefined}
            className={`min-h-[44px] min-w-[44px] py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 relative transition-colors ${
              activeTab === 'inbox'
                ? 'theme-accent-soft font-bold'
                : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <Inbox className="w-[19px] h-[19px]" />
            <span className="text-[11px] leading-none whitespace-nowrap">דואר</span>
          </button>

          {/* Context-Aware Create Post (+) */}
          <button
            type="button"
            onClick={() => {
              setMobileMoreOpen(false);
              setComposerPrefill(null);
              setComposerOpen(true);
            }}
            aria-label={`פרסום חדש ב${showHomeHubOverview ? 'פורומים' : activeHub.labelHe}`}
            className="min-h-[44px] min-w-[44px] flex flex-col items-center justify-center"
          >
            <span className="w-11 h-10 rounded-2xl theme-accent-btn flex items-center justify-center shadow-md active:scale-95 transition-transform">
              <Plus className="w-5 h-5" />
            </span>
          </button>

          {/* Compact Audio Player Button ('נגן') */}
          <button
            ref={mobileMusicBtnRef}
            type="button"
            data-bird-perch="music"
            data-dock-popover-trigger="music"
            onClick={() => {
              setMobileMoreOpen(false);
              toggleDockPopover('music');
            }}
            aria-label={
              mediaPlayback.isPlaying && mediaPlayback.titleHe
                ? `נגן פועל: ${mediaPlayback.titleHe}`
                : 'פתח נגן מוזיקה'
            }
            aria-pressed={activePanel === 'music'}
            className={`min-h-[44px] min-w-[44px] py-1 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors overflow-hidden ${
              mediaPlayback.isPlaying || activePanel === 'music'
                ? 'theme-accent-soft font-bold'
                : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <span className="relative inline-flex items-center justify-center h-[19px]">
              {mediaPlayback.isPlaying ? (
                <span className="audio-eq-bars" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              ) : (
                <Headphones className="w-[19px] h-[19px]" />
              )}
            </span>
            <span className="text-[11px] leading-none whitespace-nowrap">נגן</span>
          </button>

          {/* Compact "עוד" (More) Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileMoreOpen((v) => !v)}
            aria-expanded={mobileMoreOpen}
            aria-label="עוד כלים והגדרות"
            className={`min-h-[44px] min-w-[44px] py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors ${
              mobileMoreOpen || activeTab === 'you'
                ? 'theme-accent-soft font-bold'
                : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <MoreHorizontal className="w-[19px] h-[19px]" />
            <span className="text-[11px] leading-none whitespace-nowrap">עוד</span>
          </button>
        </div>
      </nav>

      {/* Mobile "עוד" (More) Bottom Sheet Drawer — Secondary Utilities (Ambient Sound, Pet, Install, Profile, Theme, Chat) */}
      {mobileMoreOpen && (
        <div
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-label="כלים נוספים והגדרות"
          onClick={() => setMobileMoreOpen(false)}
          className="md:hidden fixed inset-0 z-[115] bg-neutral-950/50 flex items-end pt-16"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[85dvh] rounded-t-[24px] bg-white dark:bg-[#1c1c1e] border-t border-neutral-200/70 dark:border-white/10 shadow-[0_-16px_48px_rgba(15,23,42,0.22)] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]"
          >
            <div className="pt-2.5 pb-0.5 flex justify-center shrink-0">
              <div className="w-9 h-1 rounded-full bg-neutral-300 dark:bg-neutral-700" />
            </div>
            <div className="px-4 py-3 border-b border-neutral-200/70 dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
              <span className="font-display text-[15px] leading-[1.15] font-bold text-neutral-950 dark:text-white">
                כלים חיים, עיצוב וחשבון
              </span>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                aria-label="סגור תפריט עוד"
                className="min-w-[44px] min-h-[44px] -me-1.5 rounded-full text-neutral-500 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/10 flex items-center justify-center transition-all duration-150 active:scale-[0.98]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 overflow-y-auto space-y-2.5">
              {/* Compact live info & sound popup shortcuts matching desktop bottom bar */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    openDockPopover('stocks');
                  }}
                  className="min-h-[48px] px-3 py-2 rounded-[5px] border border-[var(--portal-border)] bg-white dark:bg-white/5 text-slate-900 dark:text-white text-xs font-bold flex items-center gap-2.5 text-right hover:border-[var(--theme-accent)] transition-colors"
                >
                  <TrendingUp className="w-4 h-4 text-[var(--theme-accent-text)] shrink-0" />
                  <span>מניות וקריפטו</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    openDockPopover('forex');
                  }}
                  className="min-h-[48px] px-3 py-2 rounded-[5px] border border-[var(--portal-border)] bg-white dark:bg-white/5 text-slate-900 dark:text-white text-xs font-bold flex items-center gap-2.5 text-right hover:border-[var(--theme-accent)] transition-colors"
                >
                  <span className="font-mono font-black text-sm text-[var(--theme-accent-text)] shrink-0">₪</span>
                  <span>מט״ח (שקל)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    openDockPopover('news');
                  }}
                  className="min-h-[48px] px-3 py-2 rounded-[5px] border border-[var(--portal-border)] bg-white dark:bg-white/5 text-slate-900 dark:text-white text-xs font-bold flex items-center gap-2.5 text-right hover:border-[var(--theme-accent)] transition-colors"
                >
                  <Newspaper className="w-4 h-4 text-[var(--theme-accent-text)] shrink-0" />
                  <span>חדשות ומבזקים</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    openDockPopover('weather');
                  }}
                  className="min-h-[48px] px-3 py-2 rounded-2xl border border-[var(--portal-border)] bg-white dark:bg-white/5 text-slate-900 dark:text-white text-xs font-bold flex items-center gap-2.5 text-right hover:border-[var(--theme-accent)] transition-colors"
                >
                  <CloudSun className="w-4 h-4 text-[var(--theme-accent-text)] shrink-0" />
                  <span>תחזית מזג אוויר</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    openDockPopover('calendar');
                  }}
                  className="min-h-[48px] px-3 py-2 rounded-2xl border border-[var(--portal-border)] bg-white dark:bg-white/5 text-slate-900 dark:text-white text-xs font-bold flex items-center gap-2.5 text-right hover:border-[var(--theme-accent)] transition-colors"
                >
                  <Calendar className="w-4 h-4 text-[var(--theme-accent-text)] shrink-0" />
                  <span>לוח שנה וחגים</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    openDockPopover('sounds');
                  }}
                  className={`min-h-[48px] px-3 py-2 rounded-2xl border text-xs font-bold flex items-center gap-2.5 text-right transition-colors ${
                    ambientNature.prefs.masterEnabled
                      ? 'theme-accent-btn border-transparent'
                      : 'border-[var(--portal-border)] bg-white dark:bg-white/5 text-slate-900 dark:text-white hover:border-[var(--theme-accent)]'
                  }`}
                >
                  <Waves
                    className={`w-4 h-4 shrink-0 ${
                      ambientNature.prefs.masterEnabled ? '' : 'text-[var(--theme-accent-text)]'
                    }`}
                  />
                  <span>{ambientNature.prefs.masterEnabled ? 'קולות וציפורים · פעיל' : 'קולות וציפורים'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    openDockPopover('themes');
                  }}
                  className="min-h-[48px] px-3 py-2 rounded-2xl border border-[var(--portal-border)] bg-white dark:bg-white/5 text-slate-900 dark:text-white text-xs font-bold flex items-center gap-2.5 text-right hover:border-[var(--theme-accent)] transition-colors"
                >
                  <Palette className="w-4 h-4 text-[var(--theme-accent-text)] shrink-0" />
                  <span>ערכות עיצוב</span>
                </button>
              </div>

              <div className="border-t border-[var(--portal-border)] pt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    setActiveTab('you');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="min-h-[48px] px-3 py-2 rounded-2xl bg-[var(--theme-accent-soft)] text-slate-900 dark:text-white text-xs font-bold flex items-center gap-2.5 text-right"
                >
                  {isEffectivelySignedIn && effectiveProfile ? (
                    <UserAvatar src={effectiveProfile.avatarUrl} name={effectiveProfile.displayName} size="xs" />
                  ) : (
                    <UserIcon className="w-4 h-4 text-[var(--theme-accent-text)] shrink-0" />
                  )}
                  <span className="truncate">{isEffectivelySignedIn && effectiveProfile ? effectiveProfile.displayName : 'הפרופיל שלי'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    setChatDrawerOpen(true);
                  }}
                  className="min-h-[48px] px-3 py-2 rounded-2xl bg-[var(--theme-accent-soft)] text-slate-900 dark:text-white text-xs font-bold flex items-center gap-2.5 text-right"
                >
                  <MessageCircle className="w-4 h-4 text-[var(--theme-accent-text)] shrink-0" />
                  <span>צ׳אט חי</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    openDockPopover('pet');
                  }}
                  className="min-h-[48px] px-3 py-2 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs font-bold flex items-center gap-2.5 text-right"
                >
                  <span aria-hidden="true" className="text-sm leading-none">
                    {getCompanionPetSpec(petId).emoji}
                  </span>
                  <span>פנק חיה · בחר ושחק</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                  className="min-h-[48px] px-3 py-2 rounded-2xl bg-[var(--theme-accent-soft)] text-slate-900 dark:text-white text-xs font-bold flex items-center gap-2.5 text-right"
                >
                  {theme === 'dark' ? <Moon className="w-4 h-4 text-[var(--theme-gold)] shrink-0" /> : <Sun className="w-4 h-4 text-amber-600 shrink-0" />}
                  <span>{theme === 'dark' ? 'מצב יום (בהיר)' : 'מצב לילה (כהה)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    handleOpenDrawerPinned();
                  }}
                  className="min-h-[48px] col-span-2 px-3 py-2 rounded-2xl bg-[var(--theme-accent-soft)] text-slate-900 dark:text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Menu className="w-4 h-4 text-[var(--theme-accent-text)] shrink-0" />
                  <span>כל המתחמים והקהילות</span>
                </button>
              </div>

              {pwaInstall.isInstallable && !pwaInstall.isInstalled && (
                <div className="pt-0.5 flex items-center justify-center">
                  <PWAInstallButton className="w-full min-h-[44px] rounded-xl text-xs font-bold justify-center" />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── ROOMY FULL-CONTROL BOTTOM BAR (h-[60px] lg:h-[64px] · Zero Hidden Features · Always-On Soundboard + Music + Fun) ── */}
      <nav
        data-bottom-dock="desktop"
        data-viewport-widget="single-news-ticker"
        aria-label="סרגל מבזקים וכלים מהירים"
        className={`hidden md:block fixed bottom-0 left-0 right-0 z-30 h-[60px] lg:h-[64px] ${
          milkGlassEnabled
            ? 'milk-glass-bar border-t'
            : 'bg-[#fbfaf6]/96 dark:bg-[#071310]/96 border-t border-[#e2e5dc] dark:border-[#1c352c]'
        } shadow-[0_-8px_28px_rgba(7,19,16,0.12)] overflow-visible`}
      >
        <div className="h-full max-w-[1920px] mx-auto px-4 lg:px-6 flex items-center justify-between gap-3.5 overflow-visible">
          {/* Right/Start: Generous Live News & Markets Ticker */}
          <div className="flex-1 min-w-0 flex items-center overflow-hidden">
            <ContextRssAutoFlipBar
              activeSubsite={activeSubsite}
              hotEvents={pulseHotEvents}
              compactOnScroll={isPageScrolled}
              inlineBottom
              onStartTopicFromHeadline={handleStartTopicFromHeadline}
              onOpenNewsHub={() => toggleDockPopover('news', dockNewsBtnRef.current)}
              onOpenInfoPopup={(kind, triggerEl) => toggleDockPopover(kind, triggerEl)}
            />
          </div>

          <span
            aria-hidden="true"
            className="h-7 w-px bg-[#d8dfd5] dark:bg-[#1c352c] shrink-0"
          />

          {/* Left/End: Full Direct Visible Controls — Zero Hidden Menus */}
          <div className="flex items-center gap-1 lg:gap-1.5 shrink-0">
            {/* Compact Focused Live Info Pills (each opens its own small popup above its button) */}
            <button
              ref={dockStocksBtnRef}
              type="button"
              data-dock-popover-trigger="stocks"
              onClick={(e) => toggleDockPopover('stocks', e.currentTarget)}
              aria-expanded={activeDockPopover === 'stocks'}
              title="מניות וקריפטו"
              style={
                activeDockPopover === 'stocks'
                  ? {
                      backgroundColor: 'var(--theme-accent-soft)',
                      color: 'var(--theme-accent-text)',
                      borderColor: 'color-mix(in srgb, var(--theme-accent) 40%, transparent)',
                    }
                  : undefined
              }
              aria-label="מניות וקריפטו"
              className={`h-9 w-9 rounded-[4px] text-xs font-bold inline-flex items-center justify-center whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                activeDockPopover === 'stocks'
                  ? ''
                  : 'border-transparent bg-black/[0.04] dark:bg-white/[0.07] text-slate-800 dark:text-slate-100 hover:bg-black/[0.08] dark:hover:bg-white/[0.14]'
              }`}
            >
              <TrendingUp className="w-4 h-4 shrink-0 text-[var(--theme-accent)]" />
            </button>

            <button
              ref={dockForexBtnRef}
              type="button"
              data-dock-popover-trigger="forex"
              onClick={(e) => toggleDockPopover('forex', e.currentTarget)}
              aria-expanded={activeDockPopover === 'forex'}
              title="מט״ח · שערי חליפין מול השקל (₪)"
              style={
                activeDockPopover === 'forex'
                  ? {
                      backgroundColor: 'var(--theme-accent-soft)',
                      color: 'var(--theme-accent-text)',
                      borderColor: 'color-mix(in srgb, var(--theme-accent) 40%, transparent)',
                    }
                  : undefined
              }
              aria-label="מט״ח · שערי חליפין מול השקל"
              className={`h-9 px-2 rounded-[4px] text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                activeDockPopover === 'forex'
                  ? ''
                  : 'border-transparent bg-black/[0.04] dark:bg-white/[0.07] text-slate-800 dark:text-slate-100 hover:bg-black/[0.08] dark:hover:bg-white/[0.14]'
              }`}
            >
              <span className="font-mono font-black text-[13px] leading-none text-[var(--theme-accent)]">
                ₪
              </span>
              <span className="hidden xl:inline">מט״ח</span>
            </button>

            <button
              ref={dockNewsBtnRef}
              type="button"
              data-dock-popover-trigger="news"
              onClick={(e) => toggleDockPopover('news', e.currentTarget)}
              aria-expanded={activeDockPopover === 'news'}
              aria-label="חדשות ומבזקים"
              title="חדשות ומבזקים"
              style={
                activeDockPopover === 'news'
                  ? {
                      backgroundColor: 'var(--theme-accent-soft)',
                      color: 'var(--theme-accent-text)',
                      borderColor: 'color-mix(in srgb, var(--theme-accent) 40%, transparent)',
                    }
                  : undefined
              }
              className={`h-9 w-9 rounded-xl text-xs font-bold inline-flex items-center justify-center whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                activeDockPopover === 'news'
                  ? ''
                  : 'border-transparent bg-black/[0.04] dark:bg-white/[0.07] text-slate-800 dark:text-slate-100 hover:bg-black/[0.08] dark:hover:bg-white/[0.14]'
              }`}
            >
              <Flame className="w-4 h-4 shrink-0 text-[var(--theme-accent)]" />
            </button>

            <button
              ref={dockWeatherBtnRef}
              type="button"
              data-dock-popover-trigger="weather"
              onClick={(e) => toggleDockPopover('weather', e.currentTarget)}
              aria-expanded={activeDockPopover === 'weather'}
              title="תחזית מזג אוויר"
              style={
                activeDockPopover === 'weather'
                  ? {
                      backgroundColor: 'var(--theme-accent-soft)',
                      color: 'var(--theme-accent-text)',
                      borderColor: 'color-mix(in srgb, var(--theme-accent) 40%, transparent)',
                    }
                  : undefined
              }
              className={`h-9 px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                activeDockPopover === 'weather'
                  ? ''
                  : 'border-transparent bg-black/[0.04] dark:bg-white/[0.07] text-slate-800 dark:text-slate-100 hover:bg-black/[0.08] dark:hover:bg-white/[0.14]'
              }`}
            >
              <CloudSun className="w-3.5 h-3.5 shrink-0 text-amber-500" />
              <span className="hidden xl:inline">תחזית</span>
            </button>

            <button
              ref={dockCalendarBtnRef}
              type="button"
              data-dock-popover-trigger="calendar"
              onClick={(e) => toggleDockPopover('calendar', e.currentTarget)}
              aria-expanded={activeDockPopover === 'calendar'}
              title="לוח שנה וחגים"
              style={
                activeDockPopover === 'calendar'
                  ? {
                      backgroundColor: 'var(--theme-accent-soft)',
                      color: 'var(--theme-accent-text)',
                      borderColor: 'color-mix(in srgb, var(--theme-accent) 40%, transparent)',
                    }
                  : undefined
              }
              className={`h-9 px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                activeDockPopover === 'calendar'
                  ? ''
                  : 'border-transparent bg-black/[0.04] dark:bg-white/[0.07] text-slate-800 dark:text-slate-100 hover:bg-black/[0.08] dark:hover:bg-white/[0.14]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 shrink-0 text-[var(--theme-accent)]" />
              <span className="hidden 2xl:inline">לוח שנה</span>
            </button>

            <span
              aria-hidden="true"
              className="h-6 w-px bg-[#d8dfd5] dark:bg-[#1c352c] mx-0.5 shrink-0"
            />

            {/* Play / Pause Music */}
            <button
              type="button"
              data-bird-perch="music"
              onClick={() => setDockTogglePlaySignal((n) => n + 1)}
              aria-label={mediaPlayback.isPlaying ? 'השהה נגן מוזיקה' : 'הפעל נגן מוזיקה'}
              title={
                mediaPlayback.isPlaying
                  ? mediaPlayback.titleHe
                    ? `מנגן עכשיו: ${mediaPlayback.titleHe} — לחץ להשהיה`
                    : 'השהה מוזיקה'
                  : 'הפעל מוזיקה'
              }
              style={
                mediaPlayback.isPlaying
                  ? undefined
                  : {
                      backgroundColor: 'var(--theme-accent-soft)',
                      color: 'var(--theme-accent-text)',
                    }
              }
              className={`h-9 w-9 rounded-xl inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                mediaPlayback.isPlaying
                  ? 'theme-accent-btn shadow-sm'
                  : 'hover:opacity-90'
              }`}
            >
              {mediaPlayback.isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
            </button>

            {/* Full Music & 107.5 FM Megamix Player Drawer */}
            <button
              ref={dockMusicBtnRef}
              type="button"
              data-dock-popover-trigger="music"
              onClick={() => toggleDockPopover('music')}
              aria-expanded={activePanel === 'music'}
              aria-pressed={activePanel === 'music'}
              title={
                mediaPlayback.isPlaying && mediaPlayback.titleHe
                  ? `מתנגן: ${mediaPlayback.titleHe}`
                  : 'פתח נגן מוזיקה, מגה-מיקס 107.5 FM ורדיו'
              }
              style={
                activePanel === 'music' || mediaPlayback.isPlaying
                  ? {
                      backgroundColor: 'var(--theme-accent-soft)',
                      color: 'var(--theme-accent-text)',
                      borderColor: 'color-mix(in srgb, var(--theme-accent) 40%, transparent)',
                    }
                  : undefined
              }
              className={`h-9 px-2.5 lg:px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                activePanel === 'music' || mediaPlayback.isPlaying
                  ? ''
                  : 'border-transparent bg-black/[0.04] dark:bg-white/[0.07] text-slate-800 dark:text-slate-100 hover:bg-black/[0.08] dark:hover:bg-white/[0.14]'
              }`}
            >
              <Headphones className="w-4 h-4 shrink-0" />
              <span className="max-w-[96px] truncate hidden lg:inline">
                {mediaPlayback.isPlaying && mediaPlayback.titleHe ? mediaPlayback.titleHe : 'מוזיקה'}
              </span>
            </button>

            {/* Compact Sound & Birds Control (Open Mini-Player + 1-Tap Quick Mute) */}
            <div
              className="inline-flex items-center rounded-xl overflow-hidden border shrink-0"
              style={{
                borderColor: 'color-mix(in srgb, var(--theme-accent) 30%, transparent)',
                backgroundColor: 'var(--theme-accent-soft)',
              }}
            >
              <button
                ref={dockMoreBtnRef}
                type="button"
                data-dock-popover-trigger="sounds"
                onClick={() => toggleDockPopover('sounds')}
                aria-expanded={dockMoreOpen}
                title="קולות וציפורים"
                style={
                  dockMoreOpen
                    ? { backgroundColor: 'var(--theme-accent)', color: '#ffffff' }
                    : { color: 'var(--theme-accent-text)' }
                }
                className="h-9 px-2.5 text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer hover:opacity-90"
              >
                <SoundBarsIndicator active={ambientNature.anyActive} />
                <span className="hidden lg:inline">קולות וציפורים</span>
              </button>
              <button
                type="button"
                onClick={() => ambientNature.toggleMaster()}
                aria-label={ambientNature.anyActive ? 'השתק קולות רקע וציפורים' : 'הפעל קולות רקע וציפורים'}
                title={ambientNature.anyActive ? 'השתק קולות רקע וציפורים בלחיצה' : 'הפעל מחדש קולות רקע וציפורים'}
                style={
                  ambientNature.anyActive
                    ? {
                        borderColor: 'color-mix(in srgb, var(--theme-accent) 25%, transparent)',
                        color: 'var(--theme-accent-text)',
                      }
                    : {
                        borderColor: 'color-mix(in srgb, var(--theme-accent) 25%, transparent)',
                      }
                }
                className={`h-9 w-8 border-r inline-flex items-center justify-center transition-colors cursor-pointer ${
                  ambientNature.anyActive
                    ? 'hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                }`}
              >
                {ambientNature.anyActive ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {/* Companion Pet Play */}
            <button
              ref={dockPetBtnRef}
              type="button"
              data-dock-popover-trigger="pet"
              onClick={() => toggleDockPopover('pet')}
              aria-expanded={petPlayOpen}
              className={`h-9 px-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                petPlayOpen
                  ? 'bg-amber-500/22 text-amber-900 dark:text-amber-200 border border-amber-500/40'
                  : 'bg-black/[0.04] dark:bg-white/[0.07] text-amber-800 dark:text-[#f2c464] hover:bg-amber-500/15'
              }`}
              title="החבר הקטן שלי — החלף חיה או זרוק פינוק"
            >
              <span aria-hidden="true" className="text-base leading-none">
                {crittersVisible ? getCompanionPetSpec(petId).emoji : '🥭'}
              </span>
              <span className="hidden xl:inline">פנק חיה</span>
            </button>

            {/* Direct Skins & Artistic Themes Studio Button */}
            <button
              ref={dockThemesBtnRef}
              type="button"
              data-dock-popover-trigger="themes"
              onClick={() => toggleDockPopover('themes')}
              aria-expanded={ambiancePickerOpen}
              title={`ערכות עיצוב ותלבושות — פעיל עכשיו: ${activeAmbiance.labelHe}`}
              style={
                ambiancePickerOpen
                  ? {
                      backgroundColor: 'var(--theme-accent-soft)',
                      color: 'var(--theme-accent-text)',
                      borderColor: 'color-mix(in srgb, var(--theme-accent) 40%, transparent)',
                    }
                  : undefined
              }
              className={`h-9 px-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                ambiancePickerOpen
                  ? ''
                  : 'border-transparent bg-black/[0.04] dark:bg-white/[0.07] text-slate-800 dark:text-slate-100 hover:bg-black/[0.08] dark:hover:bg-white/[0.14]'
              }`}
            >
              <Palette className="w-4 h-4 shrink-0 text-[var(--theme-accent)]" />
              <span className="hidden 2xl:inline">ערכות עיצוב</span>
            </button>
          </div>
        </div>
      </nav>

      {/* ── SLEEK COMPACT SOUND & NATURE MINI-PLAYER (Anchored directly above "קולות וציפורים") ── */}
      <AnchoredBottomPopover
        open={dockMoreOpen}
        onClose={closeAllDockPopovers}
        anchorEl={dockMoreBtnRef.current}
        preferredWidth={356}
        ariaLabel="קולות וציפורים"
        className="rounded-[20px] bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.22)] p-3.5 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-neutral-200/70 dark:border-white/10 shrink-0">
          <span className="inline-flex items-center gap-2 text-[13px] font-bold text-neutral-900 dark:text-white">
            <Waves className="w-4 h-4 text-[var(--theme-accent)]" />
            <span>קולות וציפורים</span>
          </span>
          <button
            type="button"
            onClick={closeAllDockPopovers}
            aria-label="סגור קולות וציפורים"
            className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto">
          <AmbientNatureInlineControls
            prefs={ambientNature.prefs}
            updatePrefs={ambientNature.updatePrefs}
            toggleMaster={ambientNature.toggleMaster}
            applyPreset={ambientNature.applyPreset}
            triggerSfx={ambientNature.triggerSfx}
            sleepTimerMinutes={ambientNature.sleepTimerMinutes}
            sleepRemainingSec={ambientNature.sleepRemainingSec}
            onSelectSleepTimer={ambientNature.setSleepTimerMinutes}
          />
        </div>
      </AnchoredBottomPopover>

      {/* ── FOCUSED BOTTOM-BAR INFO POPUPS (One open at a time, zero background blur) ── */}
      <BottomBarInfoPopups
        activeKind={
          activeDockPopover === 'stocks' ||
          activeDockPopover === 'forex' ||
          activeDockPopover === 'news' ||
          activeDockPopover === 'weather' ||
          activeDockPopover === 'calendar'
            ? activeDockPopover
            : null
        }
        anchorEl={
          infoPopupAnchorEl ??
          (activeDockPopover === 'stocks'
            ? dockStocksBtnRef.current
            : activeDockPopover === 'forex'
              ? dockForexBtnRef.current
              : activeDockPopover === 'news'
                ? dockNewsBtnRef.current
                : activeDockPopover === 'weather'
                  ? dockWeatherBtnRef.current
                  : activeDockPopover === 'calendar'
                    ? dockCalendarBtnRef.current
                    : null)
        }
        onClose={closeAllDockPopovers}
        onStartTopicFromHeadline={handleStartTopicFromHeadline}
        onSelectLocationPreset={(preset) => {
          setManualUserLocation(preset);
          setDetectedCity(preset.city);
          setGpsCoords({ lat: preset.lat, lng: preset.lng });
          notify(`המיקום עודכן ל-${preset.city} (${preset.country})`);
        }}
        onRequestBrowserGps={requestBrowserLocation}
      />

      {/* ── AUTO-POP CASCADING RIGHT DRAWER (RTL Start Side · Hubs -> Nested Sub-Categories) ── */}
      <PortalHubsDrawer
        open={drawerOpen}
        pinned={drawerPinned}
        activeSubsite={activeSubsite}
        isHomeHubOpen={showHomeHubOverview}
        unreadBySubsite={unreadBySubsite}
        customDomains={customDomains}
        activeInterestId={activeInterestId}
        pinnedInterests={pinnedInterests}
        travelZoneId={travelZoneId}
        onClose={handleCloseDrawer}
        onTogglePin={() => setDrawerPinned((p) => !p)}
        onDrawerMouseEnter={clearDrawerHoverTimer}
        onDrawerMouseLeave={handleScheduleAutoCloseDrawer}
        onSelectHub={handleSelectHub}
        onSelectSubItem={handleSelectDrawerSubItem}
        onSelectHomeOverview={handleSelectHomeOverview}
        onSelectInterest={handleSelectInterest}
        onTogglePinInterest={handleTogglePinInterest}
        onSelectTravelZone={handleSelectTravelZone}
        onOpenHoroscope={() => handleOpenSpirituality('horoscope')}
        onOpenTradition={() => handleOpenSpirituality('tradition', { utilitySection: 'shabbat' })}
        onOpenMysticTools={() => handleOpenSpirituality('mystic_tools')}
        onOpenAirportLoad={() => handleOpenSpirituality('mystic_tools', { utilitySection: 'airport' })}
        activeSpiritualityModule={activeTab === 'spirituality' ? spiritualityModule : null}
        traditionLevel={traditionSettings.traditionLevel}
      />

      {/* Full-width PortalMegaMenuDrawer overlay removed — unique links now live inside PortalHubsDrawer above */}

      {/* ── LOGIN v3 MODAL (Google 1-Tap SSO + Hardened 6-Digit Email OTP) ── */}
      {loginV3ModalOpen && (
        <Suspense fallback={null}>
          <LoginV3Modal
            open={loginV3ModalOpen}
            signingInGoogle={signingIn}
            onClose={() => setLoginV3ModalOpen(false)}
            onSignInGoogle={async () => {
              await handleGoogleSignIn();
            }}
            onEmailPasswordAuth={handleEmailPasswordAuth}
            onOtpAuthenticated={handleOtpAuthenticated}
          />
        </Suspense>
      )}

      {/* ── CROSS-DEVICE QR LOGIN APPROVAL MODAL (Phone -> Desktop 1-Tap) ── */}
      <QrLoginApproveModal
        open={qrApproveModalOpen}
        initialPair={pendingQrApproval}
        userDisplayName={effectiveProfile?.displayName || authUser?.displayName || 'חבר chatfxp'}
        userEmail={effectiveEmail || ''}
        userAvatarUrl={effectiveProfile?.avatarUrl || authUser?.photoURL || ''}
        getAuthToken={async () => (authUser ? await authUser.getIdToken() : otpSession?.token || null)}
        onClose={handleCloseQrApproveModal}
        onApproved={() => notify('הכניסה למחשב אושרה בהצלחה!')}
      />

      {/* ── MOBILE / TABLET SLIDE-OVER LIVE CHAT DRAWER ────────────── */}
      {chatDrawerOpen && (
        <div
          className="fixed inset-0 z-[115] md:hidden bg-neutral-950/55 flex justify-end"
          onClick={() => setChatDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="צ׳אט חי"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:w-[400px] h-dvh bg-white dark:bg-[#1c1c1e] border-s border-neutral-200/70 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden"
          >
            {chatPanelElement(true)}
          </div>
        </div>
      )}

      {/* ── NATIVE iOS ROOM HUB SHEET (Latest Episode/Reel · Live Chat · Minimalist Post) ── */}
      <RoomHubSheetModal
        open={Boolean(activeRoomHub)}
        room={activeRoomHub}
        initialPrefill={roomHubPrefill}
        currentUid={effectiveUid}
        currentProfile={effectiveProfile}
        detectedCity={detectedCity}
        onClose={() => {
          setActiveRoomHub(null);
          setRoomHubPrefill(null);
        }}
        onRequireLogin={() => void handleGoogleSignIn()}
        onPublishPost={handleAdaptiveComposerSubmit}
      />

      {/* ── ADAPTIVE CREATE POST MODAL (Matches Active Community / Vertical) ──── */}
      <AdaptiveHubComposerModal
        open={composerOpen}
        hub={showHomeHubOverview ? getPortalHubById('forum') : activeHub}
        currentUid={effectiveUid}
        currentProfile={effectiveProfile}
        detectedCity={detectedCity}
        personaAlias={personaAlias}
        onChangePersonaAlias={setPersonaAlias}
        canUseEditorialPersonas={canUseEditorialPersonas}
        systemPersonas={systemPersonas}
        initialPrefill={composerPrefill}
        onClose={() => {
          setComposerOpen(false);
          setComposerPrefill(null);
        }}
        onRequireLogin={() => void handleGoogleSignIn()}
        onSubmit={handleAdaptiveComposerSubmit}
      />

      {/* ── CLEAN TOP PROGRESS LINE + SINGLE UNIFIED COMPANION PET + HELPFUL MAIL BIRD ── */}
      <InteractiveScrollEnhancer />
      <PetCompanionPopover
        open={petPlayOpen}
        onClose={closeAllDockPopovers}
        anchorEl={dockPetBtnRef.current}
        petId={petId}
        onSelectPet={(nextPet) => {
          const safePet = normalizeCompanionPetId(nextPet);
          handleEnsureCrittersVisible();
          setPetId(safePet);
          savePetChoice(safePet);
          setPetCombo(0);
          emitPetHappyHop();
        }}
        petVisible={crittersVisible}
        onTogglePetVisible={handleToggleCritters}
        onEnsurePetVisible={handleEnsureCrittersVisible}
        onThrowTreat={(treat) => {
          handleEnsureCrittersVisible();
          emitPetPlayToss(treat);
        }}
        onPetCuddle={() => {
          handleEnsureCrittersVisible();
          emitPetCuddle();
        }}
        comboCount={petCombo}
      />
      <JungleCrittersBar
        visible={crittersVisible}
        petId={petId}
        feedSignal={feedAnimalSignal}
        audioPlaying={mediaPlayback.isPlaying || jungleAudioOn || ambientNature.anyActive}
        subsiteMood={
          !showHomeHubOverview && activeTab === 'home' && activeSubsite === 'stage'
            ? 'cozy'
            : !showHomeHubOverview && activeTab === 'home' && activeSubsite === 'nightlife'
              ? 'nightlife'
              : 'default'
        }
        unreadCount={unreadCount}
        onOpenInbox={() => {
          openPanel('mail');
          setActiveTab('inbox');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onCatchReward={(petNameHe, treatLabelHe, xpAmount, combo) => {
          setPetCombo(combo);
          awardCompanionXp(
            xpAmount,
            combo > 1
              ? `${petNameHe} תפס את ה${treatLabelHe}! קומבו x${combo} (+${xpAmount} XP)`
              : `${petNameHe} תפס את ה${treatLabelHe}! (+${xpAmount} XP)`,
          );
        }}
        ambientContext={{
          dayPhase: smartAmbient.dayPhase,
          weatherCue: smartAmbient.weatherCue,
          isStormy: smartAmbient.isStormy,
          ambientEnabled: smartAmbient.enabled,
          reducedMotion: smartAmbient.reducedMotion,
        }}
      />
      {peekProfile && (
        <Suspense fallback={null}>
          <ProfilePeekDrawer
            profile={peekProfile}
            onClose={() => setPeekProfile(null)}
            onStartDirectChat={(uid, name, prompt) => void handleStartDirectChat(uid, name, prompt)}
            onStartDirectCall={(uid, name, mode) => void handleStartDirectCall(uid, name, mode)}
            onSendFlowerXp={(name) => awardCompanionXp(5, `שלחת פרח ל-${name}! 🌸 (+5 XP)`)}
          />
        </Suspense>
      )}
      <LogoClickHapticOverlay bursts={logoHapticBursts} />
      <IsraelPrideFlagEasterEgg
        triggerKey={prideEggKey}
        origin={prideEggOrigin}
        onClose={() => setPrideEggKey(0)}
        onCycleVariant={() => {
          setPrideEggKey((k) => k + 1);
          jungleAudioEngine.playPrideRainbowChime();
        }}
      />
      <CompanionAndRetentionEngine
        state={companionState}
        onUpdateState={updateCompanionState}
        companionNudgeHe={brokerTrends?.companionNudgeHe}
        toastMessage={companionToast}
        onDismissToast={() => setCompanionToast(null)}
        onJumpToGames={() => {
          setActiveTab('games');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onJumpToLiveBroker={() => openElaboration('broker')}
      />
      {elaborationModal.open && activePanel === 'dataBar' && (
        <Suspense fallback={null}>
          <LiveElaborationModal
            open={elaborationModal.open && activePanel === 'dataBar'}
            initialTab={elaborationModal.tab}
            cityHe={detectedCity}
            displayLabel={userLocation.displayLabel || detectedCity}
            countryCode={userLocation.countryCode}
            timeZone={userLocation.timeZone}
            holidays={userLocation.holidays}
            coords={gpsCoords}
            destLabelHe={pulseCompanionZone.shortHe}
            destCoords={{ lat: pulseCompanionZone.lat, lng: pulseCompanionZone.lng }}
            onClose={() => {
              setElaborationModal((prev) => ({ ...prev, open: false }));
              closePanel('dataBar');
            }}
            onStartTopicFromHeadline={handleStartTopicFromHeadline}
            onJumpToFullHub={(tab) => {
              setElaborationModal((prev) => ({ ...prev, open: false }));
              closePanel('dataBar');
              if (tab === 'radar') handleSelectHub('sector51');
              else if (tab === 'broker') handleSelectHub('news');
            }}
          />
        </Suspense>
      )}
      <FloatingTtsPill offsetBottomClass="bottom-[88px] md:bottom-[74px]" />

      {/* Non-intrusive 1-tap contextual ambient sound suggestion pill (e.g. Grand Library fireplace + rain) */}
      {ambientPromptVisible && activeSubsiteTheme?.ambientSuggestion && !mediaPlayback.isPlaying && (
        <div
          role="status"
          dir="rtl"
          className="fixed bottom-[76px] md:bottom-[72px] left-1/2 -translate-x-1/2 z-[36] max-w-[calc(100vw-24px)] sm:max-w-lg px-3.5 py-2 rounded-2xl bg-[#FCF7EE]/95 dark:bg-[#1c140e]/95 border border-amber-700/30 dark:border-amber-400/30 shadow-[0_12px_32px_rgba(32,16,4,0.28)] flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-2 duration-300"
        >
          <span className="text-xs font-semibold text-[#2d1a0b] dark:text-[#f8ebd2] truncate">
            {activeSubsiteTheme.ambientSuggestion.promptHe}
          </span>
          <button
            type="button"
            onClick={() => {
              const defaultPreset = activeSubsiteTheme.ambientSuggestion!.defaultPresetId;
              requestAmbientPresetPlayback(defaultPreset);
              dismissAmbientPrompt(true);
            }}
            className="h-7 px-3 rounded-xl bg-gradient-to-l from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white text-xs font-extrabold inline-flex items-center gap-1 shrink-0 shadow-xs transition-all cursor-pointer"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>נגן</span>
          </button>
          <button
            type="button"
            onClick={() => dismissAmbientPrompt(true)}
            aria-label="סגור הצעת אווירה"
            className="w-6 h-6 rounded-lg text-[#5a3b20] dark:text-amber-200/75 hover:bg-amber-900/10 dark:hover:bg-amber-400/15 inline-flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <ErrorBoundary compact fallbackTitle="שגיאה בנגן המדיה">
        <ContextMediaDock
          activeSubsite={activeSubsite}
          activeRoomId={activeRoomId}
          chatOpen={chatDrawerOpen || desktopChatDocked}
          dbSettings={contextMediaSettings}
          musicMoodCue={livingProfile.musicMoodCue}
          externalRequest={dockExternalRequest}
          canManageContextMedia={canManageContextMedia}
          onOpenContextMediaEditor={() => setContextMediaModalOpen(true)}
          onPlaybackStatusChange={setMediaPlayback}
          panelOpen={activePanel === 'music'}
          onRequestPanelOpen={(open) => (open ? openDockPopover('music') : closeAllDockPopovers())}
          anchorEl={
            dockMusicBtnRef.current && dockMusicBtnRef.current.offsetParent !== null
              ? dockMusicBtnRef.current
              : mobileMusicBtnRef.current
          }
          openSignalNonce={dockOpenSignal}
          stopSignalNonce={dockStopSignal}
          togglePlaySignalNonce={dockTogglePlaySignal}
          chromeHidden={false}
        />
      </ErrorBoundary>

      <ErrorBoundary compact fallbackTitle="שגיאה בחלון הצ׳אט הצף">
        <FloatingDmDock
          onOpenProfile={(uid) => {
            const found = findSimulatedProfile(uid);
            if (found) setPeekProfile(found);
          }}
          chromeHidden={false}
        />
      </ErrorBoundary>

      <SocialCircleInviteToast
        pendingInvite={socialCircle.pendingInvite}
        latestMessage={isViewingNonCirclePersonalDm ? null : socialCircle.latestBubbleToast}
        stage={socialCircle.state.stage}
        onAccept={socialCircle.acceptFriendRequest}
        onDefer={socialCircle.deferFriendRequest}
        onDismissMessage={socialCircle.dismissBubbleToast}
        onOpenChat={() => {
          setDesktopChatDocked(true);
          openPanel('chat');
        }}
      />

      <Suspense fallback={null}>
        <ArticleReaderModal onStartTopicFromHeadline={handleStartTopicFromHeadline} />
      </Suspense>

      {/* ── MONOGRAMMED SKINS & SEASONAL COSTUMES STUDIO ───────────── */}
      <SkinStudioModal
        open={ambiancePickerOpen}
        onClose={closeAllDockPopovers}
        anchorEl={dockThemesBtnRef.current}
        activeSkinId={ambianceId}
        manualSkinId={skinPrefs.manualSkinId}
        activeHoliday={resolvedSkin.activeHoliday}
        isAutoHolidayApplied={resolvedSkin.isAutoHolidayApplied}
        autoHolidayEnabled={skinPrefs.autoHolidayEnabled}
        decorationsMode={skinPrefs.decorationsMode}
        theme={theme}
        milkGlassEnabled={milkGlassEnabled}
        mediaPlaying={mediaPlayback.isPlaying}
        mediaTitleHe={mediaPlayback.titleHe}
        onSelectSkin={handleSelectSkin}
        onResetToAutoOrDefault={handleResetSkinToAutoOrDefault}
        onToggleAutoHoliday={handleToggleAutoHoliday}
        onToggleDecorationsMode={handleToggleDecorationsMode}
        onSetTheme={setTheme}
        onToggleMilkGlass={() => {
          setMilkGlassEnabled((v) => {
            const next = !v;
            notify(next ? 'זכוכית חלבית נוזלית הופעלה ✨' : 'עברת לכרטיסים אטומים');
            socialCircle.recordInteraction('aura', next ? 'זכוכית חלבית' : 'אווירה נקייה');
            return next;
          });
        }}
        onStopMedia={() => setDockStopSignal((n) => n + 1)}
      />

      {/* ── SHARED EDIT PROFILE & MY DATA MODAL ────────────────────── */}
      {profileModalOpen && (
        <Suspense fallback={null}>
          <ProfileStudioModal
            open={profileModalOpen}
            initialTab={profileModalTab}
            currentUid={authUser?.uid || null}
            currentRole={effectiveRole}
            canOpenGovernance={canOpenGovernance}
            privacyConsent={privacyConsent}
            onUpdateConsent={handleUpdateConsent}
            onOpenGovernance={() => {
              setProfileModalOpen(false);
              setGovernanceOpen(true);
            }}
            onAccountDeleted={() => {
              setProfileModalOpen(false);
              void clearCrossSubdomainSsoSession();
              void signOut(auth);
              notify('החשבון והנתונים האישיים נמחקו');
            }}
            profile={currentUserProfile}
            userEmail={authUser?.email || null}
            googlePhotoUrl={authUser?.photoURL || null}
            detectedCity={detectedCity}
            onRequestGps={handleRequestGps}
            onSaveProfile={handleSaveProfile}
            onShareYoutubeToForum={handleShareYoutubeToForum}
            onShareYoutubeToChat={handleShareYoutubeToChat}
            onDomainsChanged={(map) => setCustomDomains(map)}
            onSignOut={handleSignOut}
            onClose={() => setProfileModalOpen(false)}
            streakDays={streakDays}
            karmaPoints={karmaPoints}
          />
        </Suspense>
      )}

      {/* ── MY POSTS & PERSONAL SPACE MODALS ───────────────────────── */}
      {myPostsOpen && (
        <Suspense fallback={null}>
          <MyPostsDrawer
            open={myPostsOpen}
            currentUid={authUser?.uid || null}
            posts={allPosts}
            postStatsById={postStatsById}
            onClose={() => setMyPostsOpen(false)}
            onRequestAuth={() => void handleGoogleSignIn()}
            onOpenNewPost={() => {
              setMyPostsOpen(false);
              setComposerOpen(true);
            }}
            onJumpToPost={(post) => {
              setMyPostsOpen(false);
              handleSelectHub(post.subsite);
              setHighlightedArticleId(post.id);
            }}
            onUpdatePost={handleUpdatePost}
            onDeletePost={handleDeletePost}
          />
        </Suspense>
      )}

      {personalSpaceOpen && (
        <Suspense fallback={null}>
          <MyPersonalSpaceModal
            open={personalSpaceOpen}
            initialTab={personalSpaceTab}
            profile={currentUserProfile}
            googlePhotoUrl={authUser?.photoURL || null}
            detectedCity={detectedCity}
            personalSpace={personalSpace}
            streakDays={streakDays}
            karmaPoints={karmaPoints}
            onClose={() => setPersonalSpaceOpen(false)}
            onSavePersonalSpace={(nextSpace, profilePatch) => {
              setPersonalSpace(nextSpace);
              savePersonalSpace(authUser?.uid || null, nextSpace);
              if (profilePatch?.avatarUrl) {
                saveLocalAvatarOverride(effectiveUid, profilePatch.avatarUrl);
                setLocalAvatarOverride(profilePatch.avatarUrl);
              }
              if (profilePatch) {
                setCurrentUserProfile((prev) =>
                  prev
                    ? {
                        ...prev,
                        ...(profilePatch.avatarUrl ? { avatarUrl: profilePatch.avatarUrl } : {}),
                        ...(profilePatch.city ? { city: profilePatch.city } : {}),
                        ...(profilePatch.gender ? { gender: profilePatch.gender } : {}),
                      }
                    : prev,
                );
              }
              if (authUser && profilePatch) {
                const hasPublicPatch = Boolean(profilePatch.avatarUrl || profilePatch.city);
                const hasPrivatePatch = Boolean(profilePatch.gender);
                if (hasPublicPatch || hasPrivatePatch) {
                  const spaceBatch = writeBatch(db);
                  if (hasPublicPatch) {
                    spaceBatch.update(doc(db, 'publicProfiles', authUser.uid), {
                      ...(profilePatch.avatarUrl ? { avatarUrl: profilePatch.avatarUrl } : {}),
                      ...(profilePatch.city ? { city: profilePatch.city } : {}),
                      updatedAt: serverTimestamp(),
                    });
                  }
                  if (hasPrivatePatch) {
                    spaceBatch.update(doc(db, 'users', authUser.uid), {
                      gender: profilePatch.gender,
                      updatedAt: serverTimestamp(),
                    });
                  }
                  void spaceBatch.commit().catch(() => {});
                }
              }
              notify('המרחב האישי נשמר');
              socialCircle.recordInteraction('aura', 'המרחב האישי והאווטאר');
            }}
            onPlayMusicUrl={(url, title) => handlePlayMediaUrl(url, title)}
            onOpenFullProfileSettings={() => {
              setPersonalSpaceOpen(false);
              setProfileModalTab('profile');
              setProfileModalOpen(true);
            }}
            onRequestAuth={() => void handleGoogleSignIn()}
          />
        </Suspense>
      )}

      {/* ── CONTEXT MEDIA EDITOR (Founder / Sub-Admin) ─────────────── */}
      {authUser && canManageContextMedia && contextMediaModalOpen && (
        <Suspense fallback={null}>
          <ContextMediaQuickModal
            open={contextMediaModalOpen}
            onClose={() => setContextMediaModalOpen(false)}
            currentUid={authUser.uid}
            isGlobalAdmin={isActualGlobalAdmin}
            assignedSubsites={actualAssignedSubsites}
            dbSettings={contextMediaSettings}
            publicRooms={allRooms}
            initialSubsite={activeSubsite}
            initialRoomId={activeRoomId}
            onSaved={(msg) => notify(msg)}
          />
        </Suspense>
      )}

      {/* ── FOUNDER & ADMIN GOVERNANCE CONSOLE (5-Tier RBAC) ───────── */}
      {authUser && canOpenGovernance && governanceOpen && (
        <Suspense fallback={null}>
          <GovernanceConsoleModal
            open={governanceOpen}
            onClose={() => setGovernanceOpen(false)}
            currentUid={authUser.uid}
            currentEmail={authUser.email || ''}
            currentDisplayName={
              currentUserProfile?.displayName || authUser.displayName || 'מנהל'
            }
            currentRole={actualRole}
            isFounder={isActualFounder}
            rolePreview={rolePreview}
            onChangeRolePreview={setRolePreview}
            members={communityMembers}
            roleAssignments={roleAssignments}
            applications={applications}
            systemPersonas={systemPersonas}
            auditLogs={auditLogs}
            triageItems={triageItems}
            affiliateLinks={affiliateLinks}
            editorialArticles={editorialArticles}
            abExperiments={abExperiments}
            globalConfig={globalConfig}
            contextMediaSettings={contextMediaSettings}
            publicRooms={allRooms}
            assignedSubsites={actualAssignedSubsites}
            initialTab={governanceInitialTab}
            simulationState={simState}
            onChangeSimulationState={handleChangeSimState}
            scheduledSimActions={scheduledSimActions}
            executedSimActions={executedSimActions}
            onExecuteNextSimAction={handleExecuteNextSimAction}
            onRunFullSimMatrix={handleRunFullSimMatrix}
            simMatrixResult={simMatrixResult}
            simHealthChecks={simHealthChecks}
            onStartDirectChatWithMember={(member) => {
              setGovernanceOpen(false);
              void handleStartDirectChat(member.uid, member.displayName);
            }}
          />
        </Suspense>
      )}

      {/* ── SELF-SERVE SUB-COMMUNITY ADMIN APPLICATION MODAL ───────── */}
      {applyModSubsite && authUser && (
        <Suspense fallback={null}>
          <ApplyModeratorModal
            open={Boolean(applyModSubsite)}
            onClose={() => setApplyModSubsite(null)}
            subsite={applyModSubsite}
            profile={currentUserProfile}
            currentUid={authUser.uid}
            alreadyApplied={appliedSubsites.has(applyModSubsite)}
            onSubmitted={() => {
              setAppliedSubsites((prev) => new Set(prev).add(applyModSubsite));
              notify('בקשתך לניהול הקהילה נשלחה לבדיקה');
            }}
          />
        </Suspense>
      )}

      {/* ── LIVE WEBRTC CALL STAGE & P2P INVITES ───────────────────── */}
      <RemoteAudioBridge remoteMediaMap={callState.remoteMediaMap} />

      {callState.activeCallRoom && callState.expanded && authUser && currentUserProfile && (
        <LiveCallStage
          activeCallRoom={callState.activeCallRoom}
          currentUid={authUser.uid}
          currentUserName={currentUserProfile.displayName}
          currentUserAvatar={currentUserProfile.avatarUrl}
          localStream={callState.localStream}
          callPeers={callState.callRoomPeers}
          remoteMediaMap={callState.remoteMediaMap}
          micEnabled={callState.micEnabled}
          camEnabled={callState.camEnabled}
          screenSharing={callState.screenSharing}
          micLevel={callState.micLevel}
          callDurationSec={callState.callDurationSec}
          audioDevices={callState.audioDevices}
          videoDevices={callState.videoDevices}
          selectedAudioId={callState.selectedAudioId}
          selectedVideoId={callState.selectedVideoId}
          expanded={callState.expanded}
          onToggleExpanded={() => callState.setExpanded(false)}
          onToggleMic={callState.toggleMic}
          onToggleCamera={callState.toggleCamera}
          onToggleScreenShare={callState.toggleScreenShare}
          onSwitchDevice={callState.switchDevice}
          onLeaveCall={callState.leaveCall}
          variant="modal"
        />
      )}

      <P2PCallInviteOverlay
        incomingInvites={callState.incomingInvites}
        outgoingInvite={callState.outgoingInvite}
        joining={callState.joining}
        onApprove={(invite) => {
          const room = allRooms.find((r) => r.id === invite.roomId) || {
            id: invite.roomId,
            type: 'direct' as const,
            name: invite.callerName,
            topic: 'direct',
            isPublic: false,
            participantIds: invite.participantIds,
            lastMessageText: '',
            createdBy: invite.callerUid,
          };
          void callState.approveIncomingInvite(invite, room);
        }}
        onReject={callState.rejectIncomingInvite}
        onCancelOutgoing={callState.cancelOutgoingInvite}
      />

      {/* ── COMMUNITY SAFETY: REPORT / BLOCK & ADMIN MODERATION QUEUE ── */}
      <ReportAndBlockModal
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onSubmitReport={communitySafety.submitReport}
        onBlockOnly={communitySafety.blockAuthor}
      />

      <SafetyAndModerationQueueModal
        open={safetyQueueOpen}
        onClose={() => setSafetyQueueOpen(false)}
        isAdmin={isActualGlobalAdmin}
        reports={communitySafety.adminReports}
        loadingReports={communitySafety.loadingAdminReports}
        blockedUsers={communitySafety.blockedUsers}
        onRefreshReports={() => void communitySafety.loadAdminReports()}
        onResolveReport={communitySafety.resolveAdminReport}
        onUnblockUser={communitySafety.unblockAuthor}
      />

      {/* ── FLOATING TOAST ─────────────────────────────────────────── */}
      {toastMsg && (
        <div
          role="status"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-950/90 dark:bg-slate-100/95 text-white dark:text-slate-950 text-xs font-medium shadow-lg whitespace-nowrap"
        >
          {toastMsg}
        </div>
      )}

      {isEffectivelySignedIn && effectiveUid && onboardingOpen && (
        <Suspense fallback={null}>
          <FirstLoginOnboardingModal
            open={onboardingOpen}
            initialStep={onboardingStep}
            currentUid={effectiveUid}
            userEmail={effectiveEmail}
            userProfileRecord={userProfileRecord}
            profile={effectiveProfile}
            realFriendsCount={liveFriendshipsCount}
            acceptedInviteName={acceptedInviteName}
            onSaveProfile={async ({
              displayName,
              fullName,
              email,
              dob,
              username,
              altNickname,
              useAltNicknameDefault,
              city,
              topics,
              preferredTopics,
              avatarUrl,
              onboardingCompleted,
            }) => {
              try {
                const bearerToken =
                  otpSession?.token || (await authUser?.getIdToken?.().catch(() => null)) || null;
                const updatedRec = await upsertUserProfileRecord(
                  {
                    id: effectiveUid,
                    full_name: fullName || displayName,
                    email: email || effectiveEmail || '',
                    dob,
                    username: username || displayName,
                    alt_nickname: altNickname,
                    use_alt_nickname_default: useAltNicknameDefault,
                    preferred_topics: preferredTopics,
                    onboarding_completed: onboardingCompleted ?? userProfileRecord?.onboarding_completed ?? false,
                  },
                  bearerToken,
                );
                setUserProfileRecord(updatedRec);
                if (altNickname.trim()) {
                  setPersonaAlias({
                    enabled: useAltNicknameDefault,
                    aliasName: altNickname.trim().slice(0, 32),
                  });
                }
                if (avatarUrl) {
                  saveLocalAvatarOverride(effectiveUid, avatarUrl);
                  setLocalAvatarOverride(avatarUrl);
                  setCurrentUserProfile((prev) =>
                    prev ? { ...prev, displayName, city, topics, avatarUrl } : prev,
                  );
                }
                if (authUser) {
                  const payload: Record<string, unknown> = {
                    displayName,
                    city,
                    topics,
                    updatedAt: serverTimestamp(),
                  };
                  if (avatarUrl && avatarUrl.length <= VALIDATION_LIMITS.avatarUrlMax) {
                    payload.avatarUrl = avatarUrl;
                  }
                  await updateDoc(doc(db, 'publicProfiles', authUser.uid), payload).catch(() => {});
                }
                setDetectedCity(city);
                setManualUserLocation(city);
                return true;
              } catch (err) {
                console.error('Onboarding profile update failed:', err);
                notify('לא ניתן היה לשמור את הפרופיל כרגע.');
                return false;
              }
            }}
            onComplete={(preferredTopics) => {
              onboardingResolvedUidsRef.current.add(effectiveUid);
              try {
                window.localStorage.setItem(`chatfxp-onboarding-v1-${effectiveUid}`, '1');
              } catch {
                // ignore
              }
              setOnboardingOpen(false);
              notify('ברוך הבא ל-chatfxp! הפיד שלך מותאם אישית 🎉');
              void (async () => {
                try {
                  const bearerToken =
                    otpSession?.token || (await authUser?.getIdToken?.().catch(() => null)) || null;
                  const updatedRec = await upsertUserProfileRecord(
                    {
                      id: effectiveUid,
                      preferred_topics: preferredTopics,
                      onboarding_completed: true,
                    },
                    bearerToken,
                  );
                  setUserProfileRecord(updatedRec);
                } catch {
                  // Already closed cleanly & stored locally
                }
              })();
            }}
            onClose={() => {
              onboardingResolvedUidsRef.current.add(effectiveUid);
              try {
                window.localStorage.setItem(`chatfxp-onboarding-v1-${effectiveUid}`, '1');
              } catch {
                // ignore
              }
              setOnboardingOpen(false);
              void (async () => {
                try {
                  const bearerToken =
                    otpSession?.token || (await authUser?.getIdToken?.().catch(() => null)) || null;
                  const updatedRec = await upsertUserProfileRecord(
                    {
                      id: effectiveUid,
                      onboarding_completed: true,
                    },
                    bearerToken,
                  );
                  setUserProfileRecord(updatedRec);
                } catch {
                  // Already dismissed locally
                }
              })();
            }}
          />
        </Suspense>
      )}

      <OfflineIndicator />
    </div>
  );
}

export default App;
