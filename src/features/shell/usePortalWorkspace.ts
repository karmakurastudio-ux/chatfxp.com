import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  auth,
  db,
  detectSafeLocaleAndCountry,
  googleProvider,
  handleFirestoreError,
  OperationType,
  PRIVACY_POLICY_VERSION,
} from '../../firebase';
import {
  DEFAULT_TOPIC_ROOMS,
  INITIAL_COMMUNITY_POSTS,
  INITIAL_COMMUNITY_PROFILES,
  SEED_POST_COMMENTS,
} from '../../data/portalSeed';
import { STAGE_SEED_POSTS } from '../../data/stageSeed';
import { GIRLS_SEED_POSTS, NEW_SUBSITES_SEED_POSTS } from '../../data/newSubsitesSeed';
import { NEW_THREE_SUBSITES_POSTS } from '../../data/hevreMekusharimSectorSeed';
import {
  INSTANT_DISCOVERY_FEED_POSTS,
  SYSTEM_DISCOVERY_PROFILES,
  findDiscoverySystemProfile,
  isDiscoverySystemProfileUid,
  sortPostsByPreferredTopics,
} from '../../data/discoveryShowcaseSeed';
import {
  consumePendingRegistrationDraft,
  deleteUserProfileAccount,
  fetchUserProfileRecord,
  hasCompletedOnboardingLocal,
  upsertUserProfileRecord,
  type PortalUserProfileDraft,
  type PortalUserRecord,
} from '../../services/userProfileService';
import { loadCustomDomainMap } from '../../config/domains';
import { getSubsiteTheme } from '../../config/subsiteThemes';
import {
  PORTAL_HUBS,
  getPortalHubById,
  resolveInitialSubsiteFromUrl,
  syncBrowserUrlForHub,
} from '../../config/portalHubs';
import type { HubSubItemAction, PrimaryTopTabSpec } from '../../config/hubs';
import {
  getAmbianceSpec,
  loadSavedMilkGlass,
  loadSkinPrefs,
  resolveEffectiveSkin,
  saveMilkGlass,
  saveSkinPrefs,
  type AmbianceThemeId,
  type SkinUserPrefs,
} from '../../config/ambianceThemes';
import { useSmartAmbientWindow } from '../../hooks/useSmartAmbientWindow';
import { prefetchAllElaborationSnapshotsIdle } from '../../services/liveSnapshotCache';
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
} from '../../config/interestsAndTravel';
import {
  loadPersonalSpace,
  savePersonalSpace,
  type PersonalSpaceData,
} from '../../data/ageAndPersonalSpace';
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
  type SubsiteId,
  type SystemPersona,
  type TriageItem,
  type UserPrivacyConsent,
  type UserRoleAssignment,
  type UserRoleTier,
} from '../../types/portal';
import { normalizeHandleKey, sanitizeHandle } from '../../utils/formatters';
import { reportPortalFriction } from '../../utils/triageReporter';
import { extractMentionedSimProfile } from '../../components/ProfileMentionPicker';
import { clearFirstPartyExperimentCookies } from '../../utils/firstPartyAnalytics';
import {
  clearCrossSubdomainSsoSession,
  getCrossSubdomainSsoInfo,
  subscribeCrossSubdomainSso,
  syncCrossSubdomainSsoSession,
} from '../../utils/crossSubdomainSso';
import { useRoomCall } from '../../hooks/useRoomCall';
import { useSubsiteSeo } from '../../hooks/useSubsiteSeo';
import { usePostAnalytics } from '../../hooks/usePostAnalytics';
import { useFollowNotifications, type PortalNotification } from '../../hooks/useFollowNotifications';
import { useBrowserPushNotifications, type PushNavigationTarget } from '../../hooks/useBrowserPushNotifications';
import { useUserStreakAndKarma } from '../../hooks/useUserStreak';
import { useCommunitySafety, type ReportTargetDraft } from '../../hooks/useCommunitySafety';
import type { PersonaAliasState } from '../../components/UniversalSectionEngine';
import type { ProfileMainTab, ProfileSettingsSection } from '../../components/YouAccountView';
import type { LoginV3OtpSession } from '../../components/LoginV3Modal';
import type { GoogleAuthAttemptResult } from '../../components/JungleLoginGatePage';
import { isSafePublicGrowthPath } from '../../data/publicGrowthCatalog';
import {
  checkAndRecordDay7Return,
  consumePendingAuthReturn,
  recordFirstPostIfNeeded,
  recordSignupAndInviteConversion,
  savePendingAuthReturn,
} from '../../utils/growthClient';
import type { PendingQrApproval } from '../../components/QrLoginApproveModal';
import type {
  AdaptiveComposerPayload,
  AdaptiveComposerPrefill,
} from '../../components/AdaptiveHubComposerModal';
import { subscribeTopicFromMedia } from '../../utils/zeroApiMedia';
import { useUserLocation } from '../../hooks/useUserLocation';
import type { ElaborationTabId } from '../../components/LiveElaborationModal';
import {
  loadCompanionState,
  saveCompanionState,
  type CompanionProfileState,
} from '../../components/CompanionAndRetentionEngine';
import type { BrokerTrendsPayload } from '../../server/googleDataBroker';
import type { EditPostPayload, NewPostDraft } from '../../components/PostFeedSubsite';
import type { DatingConnectionIntent } from '../../components/DatingSubsite';
import type { MediaPlaybackStatus } from '../../components/ContextMediaDock';
import { useAmbientNatureAudio } from '../../components/AmbientNaturePopover';
import { useLivingProfile } from '../../hooks/useLivingProfile';
import { useMaslowSocialCircle } from '../../hooks/useMaslowSocialCircle';
import { useSocialContext } from '../../contexts/SocialContext';
import { sendCoreOsEvent, setCoreOsUserId } from '../../lib/coreOsClient';
import { readLocalAvatarOverride, saveLocalAvatarOverride } from '../../data/illustratedAvatars';
import { getDynamicOnlinePresence } from '../../utils/onlinePresence';
import {
  emitPetHappyHop,
  loadSavedPetChoice,
  savePetChoice,
  type CompanionPetId,
} from '../../utils/petCompanion';
import {
  loadLiveRefreshPrefs,
  saveLiveRefreshPrefs,
  type LiveRefreshPrefs,
} from '../../services/liveSources';
import {
  loadTraditionSettings,
  saveTraditionSettings,
  TRADITION_LEVEL_META,
} from '../../services/traditionModeService';
import type { LocationPreset } from '../../services/locationService';
import type {
  DailyUtilitySectionId,
  HoroscopeSignId,
  UserProfileTraditionSettings,
} from '../../types/portalSuite';
import type { SpiritualityModuleId } from '../../components/SpiritualityAndToolsHub';
import type { LivePrayerAlertKey } from '../../data/prayers';
import type { ExploreRoutePath } from '../../data/exploreData';
import { useSimDmLoop } from '../../hooks/useSimDmLoop';
import { useSimPostReactions } from '../../hooks/useSimPostReactions';
import { bumpDailyMission } from '../../utils/communityMissionsAndLeaderboard';
import {
  findSimulatedProfile,
  getSimDmRoomId,
  isSimulatedDmRoomId,
  isSimulatedProfileUid,
  saveSimDmRooms,
  type LocalSimRoomMeta,
} from '../../utils/simSocialEngine';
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
} from '../../data/systemProfiles50';
import type { RolePreviewState } from '../../components/GovernanceConsoleModal';
import type { YouTubeEpisode } from '../../components/YouTubePodcastTab';
import { matchesGlobalIsraeliHub, useLocale } from '../../core/locale/LocaleContext';
import { GLOBAL_ISRAELI_FEED_SEED_POSTS } from '../../data/feedSeedPosts';
import {
  resolveDeterministicInitialRoute,
  type ShellTabId,
} from '../../core/routing/usePortalRouter';
import { useUIStore } from '../../core/store/useUIStore';
import type { DockTriggerRefs } from '../popups/dockRefs';

const FOUNDER_EMAIL = 'karmakurastudio@gmail.com';
const THEME_STORAGE_KEY = 'chatfxp-theme';
const LIKES_STORAGE_KEY = 'chatfxp-liked-posts-v2';
const FAVORITES_STORAGE_KEY = 'chatfxp-fav-posts-v2';
const VOTED_POLLS_STORAGE_KEY = 'chatfxp-voted-polls-v1';
const ALIAS_STORAGE_KEY = 'chatfxp-persona-alias-v1';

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

export function usePortalWorkspace() {
  const locale = useLocale();
  const ui = useUIStore();

  // ── Deterministic Start-Screen Routing (Zero silent localStorage hijacks on `/`) ──
  const [customDomains, setCustomDomains] = useState<Partial<Record<SubsiteId, string>>>(() =>
    loadCustomDomainMap(),
  );
  const [initialRoute] = useState(() => resolveDeterministicInitialRoute(loadCustomDomainMap()));
  const [activeSubsite, setActiveSubsite] = useState<SubsiteId>(initialRoute.activeSubsite);
  const [activeTab, setActiveTab] = useState<ShellTabId>(initialRoute.activeTab);
  const [showHomeHubOverview, setShowHomeHubOverview] = useState<boolean>(
    initialRoute.showHomeHubOverview,
  );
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

  const dockStocksBtnRef = useRef<HTMLButtonElement | null>(null);
  const dockNewsBtnRef = useRef<HTMLButtonElement | null>(null);
  const dockWeatherBtnRef = useRef<HTMLButtonElement | null>(null);
  const dockCalendarBtnRef = useRef<HTMLButtonElement | null>(null);
  const dockMusicBtnRef = useRef<HTMLButtonElement | null>(null);
  const mobileMusicBtnRef = useRef<HTMLButtonElement | null>(null);
  const dockSoundsBtnRef = useRef<HTMLButtonElement | null>(null);
  const dockPetBtnRef = useRef<HTMLButtonElement | null>(null);
  const dockThemesBtnRef = useRef<HTMLButtonElement | null>(null);

  const dockRefs = useMemo<DockTriggerRefs>(
    () => ({
      stocks: dockStocksBtnRef,
      news: dockNewsBtnRef,
      weather: dockWeatherBtnRef,
      calendar: dockCalendarBtnRef,
      music: dockMusicBtnRef,
      mobileMusic: mobileMusicBtnRef,
      sounds: dockSoundsBtnRef,
      pet: dockPetBtnRef,
      themes: dockThemesBtnRef,
    }),
    [],
  );

  // Unified Drawer & Docked Chat State (from useUIStore)
  const drawerOpen = ui.activePopup === 'hubs_drawer';
  const drawerPinned = ui.drawerPinned;
  const setDrawerPinned = ui.setDrawerPinned;
  const desktopChatDocked = ui.desktopChatDocked;
  const setDesktopChatDocked = ui.setDesktopChatDocked;
  const drawerHoverTimerRef = useRef<number | null>(null);
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);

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
  const [isPageScrolled, setIsPageScrolled] = useState(false);
  const [pulseHotEvents, setPulseHotEvents] = useState<IsraelPulseData['events']>([]);
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerPrefill, setComposerPrefill] = useState<AdaptiveComposerPrefill | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [stageCategory, setStageCategory] = useState('הכל');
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
  const [loginV3ModalOpen, setLoginV3ModalOpen] = useState(false);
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
  const [qrApproveModalOpen, setQrApproveModalOpen] = useState(false);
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
  const [globalSortMode, setGlobalSortMode] = useState<UnifiedFeedSortMode>('best');
  const [activeInterestId, setActiveInterestId] = useState<string | null>(null);
  const [pinnedInterests, setPinnedInterests] = useState<string[]>(loadPinnedInterests);
  const [blockedTags, setBlockedTags] = useState<string[]>(loadBlockedTags);

  const [signingIn, setSigningIn] = useState(false);
  const [currentUserProfile, setCurrentUserProfile] = useState<PublicProfile | null>(null);
  const {
    location: userLocation,
    setManualLocation: setManualUserLocation,
    requestBrowserLocation,
  } = useUserLocation();
  const [detectedCity, setDetectedCity] = useState<string>(locale.region.defaultCountryLabel);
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
      if (ui.activePopup === 'dataBar' && elaborationModal.open && elaborationModal.tab === tab) {
        setElaborationModal((prev) => ({ ...prev, open: false }));
        ui.closePopup('dataBar');
        return;
      }
      setElaborationModal({ open: true, tab });
      ui.openPopup('dataBar');
    },
    [ui, elaborationModal.open, elaborationModal.tab],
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
  const logoClickTimestampsRef = useRef<number[]>([]);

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
            if (!hasCompletedOnboardingLocal(user.uid)) {
              onboardingResolvedUidsRef.current.add(user.uid);
              // Open first-login onboarding & invite-friends flow once for newly provisioned real users
              setOnboardingStep(1);
              setOnboardingOpen(true);
            } else {
              onboardingResolvedUidsRef.current.add(user.uid);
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
              if (
                !onboardingResolvedUidsRef.current.has(user.uid) &&
                !hasCompletedOnboardingLocal(user.uid)
              ) {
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
    for (const p of [...livePosts, ...olderLivePosts]) {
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
      ...GLOBAL_ISRAELI_FEED_SEED_POSTS.map((p) => ({
        ...p,
        isSeed: true,
        author_type: 'ai_worker' as const,
        source: p.source || ('sim_planner' as const),
      })),
      ...INSTANT_DISCOVERY_FEED_POSTS.map((p) => ({
        ...p,
        isSeed: true,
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
        isSeed: true,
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
    if (locale.activeHub === 'all') {
      return merged;
    }
    // Keep real posts strictly before seed posts, prioritizing posts matching the active Global Israeli Hub
    const realHub: PortalPost[] = [];
    const realOther: PortalPost[] = [];
    const seedHub: PortalPost[] = [];
    const seedOther: PortalPost[] = [];
    for (const post of merged) {
      const isSeedPost = Boolean(post.isSeed || post.isDemo || post.source !== 'firestore');
      const inHub = matchesGlobalIsraeliHub(locale.activeHub, post.city, post.hubId);
      if (!isSeedPost) {
        if (inHub) realHub.push(post);
        else realOther.push(post);
      } else if (inHub) {
        seedHub.push(post);
      } else {
        seedOther.push(post);
      }
    }
    return [...realHub, ...realOther, ...seedHub, ...seedOther];
  }, [livePosts, olderLivePosts, aiWorkerCronPosts, simState.enabled, simGeneratedPosts, locale.activeHub]);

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
    const merged: GirlsPost[] = [...liveGirlsPosts];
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
      const base = merged[postId] || [];
      const seen = new Set(base.map((c) => c.id));
      const extras = list.filter((c) => !seen.has(c.id));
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
    const merged = [...simNotifications, ...followNotifications];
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
            avatar_url:
              baseRecord?.avatar_url ||
              currentUserProfile?.avatarUrl ||
              authUser?.photoURL ||
              '',
            auth_provider: authUser ? 'google' : 'email_otp',
            onboarding_completed:
              Boolean(baseRecord?.onboarding_completed) || hasCompletedOnboardingLocal(effectiveUid),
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
      const alreadyCompleted =
        Boolean(finalRecord.onboarding_completed) || hasCompletedOnboardingLocal(effectiveUid);
      if (alreadyCompleted) {
        onboardingResolvedUidsRef.current.add(effectiveUid);
        setOnboardingOpen(false);
      } else if (!onboardingResolvedUidsRef.current.has(effectiveUid)) {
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
    ui.closeAllPopups();
    notify('התנתקת מכל מתחמי chatfxp.com');
  }, [otpSession, notify, ui]);

  const openProfileSection = useCallback(
    (tab: ProfileMainTab, settingsSec: ProfileSettingsSection = 'profile') => {
      setProfileInitialTab(tab);
      setProfileInitialSettingsTab(settingsSec);
      setActiveTab('you');
      ui.closePopup('account');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [ui],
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
      ui.openPopup('hubs_drawer');
      drawerHoverTimerRef.current = null;
    }, 130);
  }, [clearDrawerHoverTimer, drawerOpen, ui]);

  const handleScheduleAutoCloseDrawer = useCallback(() => {
    if (drawerPinned) return;
    clearDrawerHoverTimer();
    drawerHoverTimerRef.current = window.setTimeout(() => {
      ui.closePopup('hubs_drawer');
      drawerHoverTimerRef.current = null;
    }, 240);
  }, [clearDrawerHoverTimer, drawerPinned, ui]);

  const handleOpenDrawerPinned = useCallback(() => {
    clearDrawerHoverTimer();
    setDrawerPinned(true);
    ui.openPopup('hubs_drawer');
  }, [clearDrawerHoverTimer, setDrawerPinned, ui]);

  const handleCloseDrawer = useCallback(() => {
    clearDrawerHoverTimer();
    setDrawerPinned(false);
    ui.closePopup('hubs_drawer');
  }, [clearDrawerHoverTimer, setDrawerPinned, ui]);

  // Keep drawer pin & elaboration modal aligned with Single Active Popup store
  useEffect(() => {
    if (ui.activePopup !== 'hubs_drawer') {
      clearDrawerHoverTimer();
      setDrawerPinned(false);
    }
    if (ui.activePopup !== 'dataBar') {
      setElaborationModal((prev) => (prev.open ? { ...prev, open: false } : prev));
    }
  }, [ui.activePopup, clearDrawerHoverTimer, setDrawerPinned]);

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

      const officialPersona = draft.postedAsPersonaId
        ? systemPersonas.find((p) => p.id === draft.postedAsPersonaId)
        : undefined;

      const postData: Record<string, unknown> = {
        subsite: draft.subsite,
        category: (draft.category || 'כללי').slice(0, VALIDATION_LIMITS.categoryMax),
        title: draft.title.trim().slice(0, VALIDATION_LIMITS.titleMax),
        body: draft.body.trim().slice(0, VALIDATION_LIMITS.bodyMax),
        authorId: officialPersona ? `persona_${officialPersona.id}` : authUser.uid,
        authorName: officialPersona
          ? officialPersona.displayName.slice(0, VALIDATION_LIMITS.displayNameMax)
          : draft.isAnonymous
            ? 'אנונימי'
            : currentUserProfile.displayName.slice(0, VALIDATION_LIMITS.displayNameMax),
        authorAvatar: officialPersona
          ? officialPersona.avatarUrl.slice(0, VALIDATION_LIMITS.avatarUrlMax)
          : draft.isAnonymous
            ? ''
            : (currentUserProfile.avatarUrl || '').slice(0, VALIDATION_LIMITS.avatarUrlMax),
        city: (draft.city || currentUserProfile.city || detectedCity).slice(
          0,
          VALIDATION_LIMITS.cityMax,
        ),
        price: Math.max(0, Number(draft.price) || 0),
        imageUrl: (draft.imageUrl || '').slice(0, VALIDATION_LIMITS.avatarUrlMax),
        isAnonymous: Boolean(draft.isAnonymous),
        isPinned: false,
        isOfficialEditorial: Boolean(officialPersona),
        pollOptions: (draft.pollOptions || []).slice(0, VALIDATION_LIMITS.maxPollOptions),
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
        const batch = writeBatch(db);
        batch.set(postRef, postData);
        if (!officialPersona) {
          batch.update(doc(db, 'publicProfiles', authUser.uid), {
            postsCount: increment(1),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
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


  const handleToggleAmbientAudio = useCallback(() => {
    const nextActive = !ambientNature.anyActive;
    ambientNature.toggleMaster();
    notify(nextActive ? 'צלילי הטבע הופעלו ברקע 🌿' : 'צלילי הרקע הושתקו');
  }, [ambientNature, notify]);

  const handleTriggerLogoPrideEgg = useCallback(() => {
    setPrideEggKey((k) => k + 1);
    ambientNature.triggerSfx('chime');
    awardCompanionXp(15, 'גילית את דגל ישראל בצבעי הגאווה! 🇮🇱🏳️‍🌈');
  }, [ambientNature, awardCompanionXp]);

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

  const handleOpenLiveChat = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setChatDrawerOpen(true);
    } else {
      setDesktopChatDocked(true);
    }
  }, [setDesktopChatDocked]);

  const handleJoinHeadsetAudio = useCallback(() => {
    handleOpenLiveChat();
    if (!authUser) {
      void handleGoogleSignIn();
      return;
    }
    if (viewedRoom) {
      void callState.joinCall(viewedRoom, 'audio');
      notify(`התחברת לחדר האוזניות של ${activeHub.shortLabelHe}`);
    }
  }, [handleOpenLiveChat, authUser, viewedRoom, callState, activeHub.shortLabelHe, notify]);

  const handleJoinRoomVideoCall = useCallback(() => {
    handleOpenLiveChat();
    if (!authUser) {
      void handleGoogleSignIn();
      return;
    }
    if (viewedRoom) {
      void callState.joinCall(viewedRoom, 'video');
    }
  }, [handleOpenLiveChat, authUser, viewedRoom, callState]);

  const handleJoinTopBarVideoCall = useCallback(() => {
    ui.closeAllPopups();
    setDesktopChatDocked(true);
    if (!authUser) {
      setLoginV3ModalOpen(true);
      return;
    }
    if (viewedRoom) void callState.joinCall(viewedRoom, 'video');
  }, [ui, setDesktopChatDocked, authUser, viewedRoom, callState]);

  const handleSelectPrimaryTab = useCallback(
    (spec: PrimaryTopTabSpec) => {
      if (spec.targetKind === 'home_overview') {
        handleSelectHomeOverview();
        return;
      }
      if (spec.targetKind === 'shell_tab' && spec.shellTab) {
        setActiveEntityView(null);
        setActiveTab(spec.shellTab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (spec.subsite) {
        handleSelectHub(spec.subsite);
      }
    },
    [handleSelectHomeOverview, handleSelectHub],
  );

  const handleSelectLocationPreset = useCallback(
    (preset: LocationPreset) => {
      setManualUserLocation(preset);
      setDetectedCity(preset.city);
      setGpsCoords({ lat: preset.lat, lng: preset.lng });
      notify(`המיקום עודכן ל-${preset.city} (${preset.country})`);
    },
    [setManualUserLocation, notify],
  );

  const handleTogglePrayerAlerts = useCallback(() => {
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
  }, [traditionSettings, handleUpdateTraditionSettings, notify]);

  const handleToggleMilkGlass = useCallback(() => {
    setMilkGlassEnabled((v) => {
      const next = !v;
      saveMilkGlass(next);
      notify(next ? 'זכוכית חלבית נוזלית הופעלה ✨' : 'עברת לכרטיסים אטומים');
      socialCircle.recordInteraction('aura', next ? 'זכוכית חלבית' : 'אווירה נקייה');
      return next;
    });
  }, [notify, socialCircle]);

  const handleSelectPet = useCallback((nextPet: CompanionPetId) => {
    setPetId(nextPet);
    savePetChoice(nextPet);
    setPetCombo(0);
    emitPetHappyHop();
  }, []);

  const handleSendTreatXp = useCallback(
    (prof: PublicProfile, treat: 'coffee' | 'mango', message: string) => {
      const treatLabel = treat === 'coffee' ? 'קפה חם' : 'מנגו טרי';
      awardCompanionXp(5, `שלחת ${treatLabel} ל-${prof.displayName}! (+5 XP)`);
      void handleStartDirectChat(prof.uid, prof.displayName, message);
    },
    [awardCompanionXp, handleStartDirectChat],
  );

  const handleOpenComposer = useCallback(() => {
    setComposerPrefill(null);
    setComposerOpen(true);
  }, []);

  const handleOpenInbox = useCallback(() => {
    setActiveTab('inbox');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleToggleSmartAmbient = useCallback(() => {
    smartAmbient.toggleEnabled();
    notify(
      !smartAmbient.enabled
        ? 'חלון האווירה החכם הופעל'
        : 'חלון האווירה החכם כובה',
    );
  }, [smartAmbient, notify]);

  const handleOpenSafetyQueue = useCallback(() => {
    setSafetyQueueOpen(true);
    if (isActualGlobalAdmin) void communitySafety.loadAdminReports();
  }, [isActualGlobalAdmin, communitySafety]);

  const handleOpenGovernanceTab = useCallback((tab: 'triage' | 'simulation') => {
    setGovernanceInitialTab(tab);
    setGovernanceOpen(true);
  }, []);

  const handleMobileSelectHome = useCallback(() => {
    if (activeTab === 'home') {
      setShowHomeHubOverview((v) => !v);
    } else {
      setActiveTab('home');
      setShowHomeHubOverview(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab]);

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
  }, [
    detectedCity,
    gpsCoords,
    pulseCompanionZone.shortHe,
    pulseCompanionZone.lat,
    pulseCompanionZone.lng,
  ]);

  /**
   * VIEWPORT BUDGET CONTRACT (Single-Source-of-Truth Invariants):
   * - At most 1 date/weather/time widget mounted on screen
   * - At most 1 primary navigation header bar
   * - At most 1 news ticker bar mounted on screen
   */
  useEffect(() => {
    if (!isEffectivelySignedIn || typeof document === 'undefined') return;
    const dateWeatherCount = document.querySelectorAll(
      '[data-viewport-widget="single-date-weather-pill"]',
    ).length;
    const primaryHeaderCount = document.querySelectorAll(
      '[data-viewport-widget="single-primary-header"]',
    ).length;
    const newsTickerCount = document.querySelectorAll(
      '[data-viewport-widget="single-news-ticker"]',
    ).length;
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

  useEffect(() => {
    const suggestion = activeSubsiteTheme?.ambientSuggestion;
    if (!suggestion || mediaPlayback.isPlaying || ambientNature.anyActive) {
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
  }, [activeSubsiteTheme, mediaPlayback.isPlaying, ambientNature.anyActive]);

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

  return {
    locale,
    ui,
    // Public route & auth
    publicPathname,
    publicSearch,
    isExploreRoute,
    isEffectivelySignedIn,
    authReady,
    authUser,
    otpSession,
    effectiveUid,
    effectiveEmail,
    effectiveProfile,
    currentUserProfile,
    setCurrentUserProfile,
    loggedOutAuthMode,
    pendingQrApproval,
    signingIn,
    loginV3ModalOpen,
    setLoginV3ModalOpen,
    qrApproveModalOpen,
    setQrApproveModalOpen,
    ssoInfo,
    // Navigation & routing
    customDomains,
    setCustomDomains,
    activeSubsite,
    setActiveSubsite,
    activeTab,
    setActiveTab,
    showHomeHubOverview,
    setShowHomeHubOverview,
    activeHub,
    activeEntityView,
    setActiveEntityView,
    drawerOpen,
    drawerPinned,
    setDrawerPinned,
    desktopChatDocked,
    setDesktopChatDocked,
    chatDrawerOpen,
    setChatDrawerOpen,
    // Theme & ambiance
    theme,
    setTheme,
    skinPrefs,
    resolvedSkin,
    ambianceId,
    activeAmbiance,
    activeSubsiteTheme,
    milkGlassEnabled,
    smartAmbient,
    isPageScrolled,
    // Audio, media & pet
    ambientNature,
    mediaPlayback,
    setMediaPlayback,
    dockRefs,
    dockExternalRequest,
    dockOpenSignal,
    setDockOpenSignal,
    dockStopSignal,
    setDockStopSignal,
    dockTogglePlaySignal,
    setDockTogglePlaySignal,
    contextMediaSettings,
    canManageContextMedia,
    contextMediaModalOpen,
    setContextMediaModalOpen,
    ambientPromptVisible,
    dismissAmbientPrompt,
    petId,
    petCombo,
    setPetCombo,
    crittersVisible,
    feedAnimalSignal,
    setFeedAnimalSignal,
    prideEggKey,
    setPrideEggKey,
    // Location & feeds
    userLocation,
    setManualUserLocation,
    requestBrowserLocation,
    detectedCity,
    setDetectedCity,
    gpsCoords,
    pulseHotEvents,
    setPulseHotEvents,
    pulseCompanionZone,
    travelZoneId,
    explicitTravelZoneSelected,
    traditionSettings,
    liveRefreshPrefs,
    brokerTrends,
    elaborationModal,
    setElaborationModal,
    openElaboration,
    // Posts, search & filters
    allPosts,
    curatedPosts,
    allGirlsPosts,
    myOwnPostsList,
    myOwnPostsCount,
    savedPostsList,
    upvotedPostsList,
    combinedCommentsMap,
    setLiveCommentsByPost,
    likedPostIds,
    setLikedPostIds,
    favoritePostIds,
    followedPostIds,
    votedPollMap,
    votesMap,
    globalSortMode,
    setGlobalSortMode,
    searchOpen,
    setSearchOpen,
    searchQuery,
    setSearchQuery,
    stageCategory,
    setStageCategory,
    requestedDatingIntent,
    highlightedArticleId,
    setHighlightedArticleId,
    prefillForumDraft,
    setPrefillForumDraft,
    activeInterestId,
    pinnedInterests,
    blockedTags,
    hasMoreLivePosts,
    loadingMorePosts,
    loadMorePosts,
    postStatsById,
    getPostStat,
    recordPostView,
    authorStatsSummary,
    markPostSeen,
    // Social, chat, calls & notifications
    communityMembers,
    dynamicOnlineEntries,
    friendUids,
    liveFriendshipsCount,
    allRooms,
    liveDirectRooms,
    simDirectChatRooms,
    activeRoomId,
    setActiveRoomId,
    unreadCountByRoom,
    unreadBySubsite,
    simDmMessagesMap,
    simTypingByRoom,
    callState,
    notifications,
    unreadCount,
    markRead,
    markAllRead,
    browserPush,
    socialCircle,
    isViewingNonCirclePersonalDm,
    livingProfile,
    matchedProfiles,
    liveDatingCards,
    datingLikedUids,
    matchedUids,
    // Profile, streak, companion, onboarding & personal space
    personaAlias,
    setPersonaAlias,
    personalSpace,
    setPersonalSpace,
    personalSpaceOpen,
    setPersonalSpaceOpen,
    personalSpaceTab,
    setPersonalSpaceTab,
    profileModalOpen,
    setProfileModalOpen,
    profileModalTab,
    setProfileModalTab,
    profileInitialTab,
    profileInitialSettingsTab,
    myPostsOpen,
    setMyPostsOpen,
    peekProfile,
    setPeekProfile,
    streakDays,
    karmaPoints,
    claimedToday,
    justCelebratedStreak,
    claimDailyStreak,
    companionState,
    updateCompanionState,
    companionToast,
    setCompanionToast,
    awardCompanionXp,
    onboardingOpen,
    setOnboardingOpen,
    onboardingStep,
    setOnboardingStep,
    onboardingResolvedUidsRef,
    userProfileRecord,
    setUserProfileRecord,
    acceptedInviteName,
    setLocalAvatarOverride,
    // Spirituality
    spiritualityModule,
    setSpiritualityModule,
    spiritualitySign,
    spiritualityUtilitySection,
    spiritualityPrayerContext,
    spiritualityPrayerNonce,
    // Composer & modals
    composerOpen,
    setComposerOpen,
    composerPrefill,
    setComposerPrefill,
    toastMsg,
    notify,
    // Governance, moderation & monetization
    globalConfig,
    feedNativeCards,
    chatNativeCard,
    privacyConsent,
    actualRole,
    effectiveRole,
    isActualFounder,
    isActualGlobalAdmin,
    actualAssignedSubsites,
    canModerateActiveSubsite,
    canOpenGovernance,
    canUseEditorialPersonas,
    rolePreview,
    setRolePreview,
    roleAssignments,
    applications,
    systemPersonas,
    auditLogs,
    triageItems,
    affiliateLinks,
    editorialArticles,
    abExperiments,
    governanceOpen,
    setGovernanceOpen,
    governanceInitialTab,
    applyModSubsite,
    setApplyModSubsite,
    appliedSubsites,
    setAppliedSubsites,
    canAccessGirls,
    reportTarget,
    setReportTarget,
    safetyQueueOpen,
    setSafetyQueueOpen,
    communitySafety,
    simState,
    scheduledSimActions,
    executedSimActions,
    simMatrixResult,
    simHealthChecks,
    // Handlers
    handleNavigateExplore,
    handleExitExploreToLogin,
    handleBackToPublicHome,
    handleOpenPublicAuth,
    handleNavigatePublicUrl,
    handleGoogleSignIn,
    handleGoogleSignInRedirect,
    handleEmailPasswordAuth,
    handlePasswordReset,
    handleOtpAuthenticated,
    handleSignOut,
    handleCloseQrApproveModal,
    handleSelectHub,
    handleSelectHomeOverview,
    handleSelectPrimaryTab,
    handleSelectDrawerSubItem,
    handleSelectInterest,
    handleTogglePinInterest,
    handleToggleBlockPolitical,
    handleAddBlockedTag,
    handleRemoveBlockedTag,
    handleSelectTravelZone,
    handleOpenSpirituality,
    handleOpenTopicHub,
    handleOpenCreatorHub,
    handleAutoOpenDrawer,
    handleScheduleAutoCloseDrawer,
    handleOpenDrawerPinned,
    handleCloseDrawer,
    clearDrawerHoverTimer,
    handleSelectSkin,
    handleResetSkinToAutoOrDefault,
    handleToggleAutoHoliday,
    handleToggleDecorationsMode,
    handleDismissHolidayNotice,
    handleToggleMilkGlass,
    handleToggleTheme,
    handleToggleAmbientAudio,
    handleTriggerLogoPrideEgg,
    handleToggleCritters,
    handleToggleSmartAmbient,
    handleSelectPet,
    handleUpdateTraditionSettings,
    handleUpdateLiveRefreshPrefs,
    handleTogglePrayerAlerts,
    handleSelectLocationPreset,
    handleRequestGps,
    handleOpenLiveChat,
    handleJoinHeadsetAudio,
    handleJoinRoomVideoCall,
    handleJoinTopBarVideoCall,
    handleCreateTopicRoom,
    handleStartDirectChat,
    handleStartDirectCall,
    handleSendSimMessage,
    handleDeleteSimMessage,
    handleIncomingLiveChatMessage,
    handleSendTreatXp,
    handleOpenNotification,
    handleQuickReplyToPostFromInbox,
    handleOpenInbox,
    handleOpenComposer,
    handleAdaptiveComposerSubmit,
    handleStartTopicFromHeadline,
    createPortalPost,
    createGirlsPost,
    handleUpdatePost,
    handleDeletePost,
    handlePinPost,
    handleSharePost,
    handleReactPost,
    handleLikePostById,
    handleToggleFavorite,
    toggleFollowPost,
    voteOnTarget,
    handleAddComment,
    handleDeleteComment,
    handleLikeDatingProfile,
    handleUpdateGender,
    handleSaveProfile,
    handleUpdateConsent,
    handlePlayMediaUrl,
    handleShareYoutubeToForum,
    handleShareYoutubeToChat,
    openProfileSection,
    openReportModalForPost,
    openReportModalForProfile,
    handleOpenSafetyQueue,
    handleOpenGovernanceTab,
    handleChangeSimState,
    handleExecuteNextSimAction,
    handleRunFullSimMatrix,
    handleMobileSelectHome,
  };
}

export type PortalWorkspace = ReturnType<typeof usePortalWorkspace>;

