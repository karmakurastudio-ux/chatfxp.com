import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Baby,
  BadgeCheck,
  Bell,
  BellOff,
  BellRing,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  Flag,
  Globe,
  GraduationCap,
  Handshake,
  Heart,
  Instagram,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Quote,
  RefreshCw,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  Sparkles,
  Star,
  StickyNote,
  Tag,
  Trash2,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  ENRICHED_AVATARS,
  ISRAEL_CITIES,
  VALIDATION_LIMITS,
  type MemberGender,
  type PublicProfile,
  type SubsiteId,
} from '../types/portal';
import { distanceBetweenCitiesKm } from '../utils/formatters';
import { resolveLocalImageSrc } from '../utils/richContent';
import { InstagramDatingBuilderModal, type InstagramDatingResult } from './InstagramDatingBuilderModal';
import {
  buildQuickOpenersForMatch,
  isSimulatedProfileUid,
} from '../utils/simSocialEngine';
import { ResilientMedia, UserAvatar } from './PortalLogo';
import { InlineZeroApiMediaStrip } from './RichContentTools';
import {
  DatingGridSkeleton,
  DatingListSkeleton,
  DatingRetryCard,
  DatingSwipeSkeleton,
} from './dating/DatingResilienceUI';
import {
  buildFollowAlertsFromProfiles,
  formatSavedRelativeHe,
  loadDatingSocialState,
  saveDatingSocialState,
  type DatingSocialRetentionState,
} from './dating/datingSocialStorage';
import datingBannerImg from '../assets/images/banner_dating_connections_1797438179230.jpg';

export type DatingConnectionIntent =
  | 'חברות ושיחה (לא רומנטי)'
  | 'קשר רציני'
  | 'חברות ודייטים'
  | 'שותפים לתחביבים';

export interface ExtendedDatingExtras {
  verified?: boolean;
  quote?: string;
  icebreaker?: string;
  occupation?: string;
  datingIntent?: DatingConnectionIntent;
  gender?: MemberGender;
  heightCm?: number;
  languages?: string[];
  lifestyle?: string;
  education?: string;
  zodiac?: string;
}

interface DatingSubsiteProps {
  profiles: PublicProfile[];
  myProfile: PublicProfile | null;
  currentUid: string | null;
  myTopics?: string[];
  detectedCity: string;
  likedUids: Set<string>;
  matchedUids: Set<string>;
  onLikeProfile: (target: { uid: string; displayName: string }, isSuperLike?: boolean) => Promise<void>;
  onStartDirectChat: (target: { uid: string; displayName: string }, icebreakerPrompt?: string) => Promise<void>;
  onSaveInlineDatingProfile?: (
    core: {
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
    },
    extras: ExtendedDatingExtras,
  ) => Promise<void>;
  onOpenChatDrawer?: () => void;
  onNavigateSubsite?: (subsite: SubsiteId) => void;
  onRequireLogin: () => void;
  requestedIntentFilter?: 'הכל' | DatingConnectionIntent | null;
  onReportProfile?: (profile: PublicProfile) => void;
  isLoadingProfiles?: boolean;
  profilesError?: string | null;
  onRetryProfiles?: () => void;
}

type GenderFilterId = 'all' | 'female' | 'male';
type ViewModeId = 'swipe' | 'grid' | 'matches' | 'saved' | 'alerts';

interface LocalDatingSetup {
  displayName: string;
  gender: MemberGender;
  age: number;
  city: string;
  avatarUrl: string;
  bio: string;
  lookingFor: string;
  quote: string;
  icebreaker: string;
  occupation: string;
  intent: DatingConnectionIntent;
  heightCm: number;
  languages: string[];
  lifestyle: string;
  education: string;
  zodiac: string;
  topics: string[];
  verified: boolean;
  active: boolean;
}

const LOCAL_DATING_SETUP_KEY = 'chatfxp-dating-my-setup-v2';
const LOCAL_DATING_FILTERS_KEY = 'chatfxp-dating-filters-v1';

interface SavedDatingFilters {
  viewMode?: ViewModeId;
  toolbarExpanded?: boolean;
  genderFilter?: GenderFilterId;
  intentFilter?: 'הכל' | DatingConnectionIntent;
  regionFilter?: string;
  selectedTags?: string[];
  minAge?: number;
  maxAge?: number;
  verifiedOnly?: boolean;
  onlineOnly?: boolean;
}

function loadSavedDatingFilters(): SavedDatingFilters {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_DATING_FILTERS_KEY);
    return raw ? (JSON.parse(raw) as SavedDatingFilters) : {};
  } catch {
    return {};
  }
}

const REGIONS = ['הכל', 'תל אביב והמרכז', 'ירושלים', 'חיפה והצפון', 'באר שבע והדרום'] as const;
const INTENTS: readonly ('הכל' | DatingConnectionIntent)[] = [
  'הכל',
  'חברות ושיחה (לא רומנטי)',
  'חברות ודייטים',
  'שותפים לתחביבים',
  'קשר רציני',
];

const QUICK_TAGS = [
  'קפה',
  'טיולים',
  'מוזיקה',
  'ספורט',
  'טכנולוגיה',
  'קולינריה',
  'בעלי חיים',
  'צילום',
  'גיימינג',
  'עיצוב',
  'לימודים',
  'רכב',
] as const;

const LANGUAGE_OPTIONS = ['עברית', 'English', 'Español', 'Français', 'Русский', 'Deutsch', 'Italiano'] as const;
const ZODIAC_OPTIONS = [
  'טלה',
  'שור',
  'תאומים',
  'סרטן',
  'אריה',
  'בתולה',
  'מאזניים',
  'עקרב',
  'קשת',
  'גדי',
  'דלי',
  'דגים',
] as const;

const GENDER_LABEL_HE: Record<MemberGender, string> = {
  female: 'אישה',
  male: 'גבר',
  other: 'אחר / לא בינארי',
  unspecified: 'מעדיף/ה לא לציין',
};

function loadLocalSetup(detectedCity: string): Partial<LocalDatingSetup> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_DATING_SETUP_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<LocalDatingSetup>;
  } catch {
    return { city: detectedCity };
  }
}

export function DatingSubsite({
  profiles,
  myProfile,
  currentUid,
  myTopics = [],
  detectedCity,
  likedUids,
  matchedUids,
  onLikeProfile,
  onStartDirectChat,
  onSaveInlineDatingProfile,
  onOpenChatDrawer,
  onNavigateSubsite,
  onRequireLogin,
  requestedIntentFilter = null,
  onReportProfile,
  isLoadingProfiles = false,
  profilesError = null,
  onRetryProfiles,
}: DatingSubsiteProps) {
  const initialSavedFilters = useMemo(() => loadSavedDatingFilters(), []);
  const [viewMode, setViewMode] = useState<ViewModeId>(initialSavedFilters.viewMode || 'swipe');
  const [toolbarExpanded, setToolbarExpanded] = useState<boolean>(
    Boolean(initialSavedFilters.toolbarExpanded),
  );
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [igBuilderOpen, setIgBuilderOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [localLoadError, setLocalLoadError] = useState<string | null>(null);
  const [socialState, setSocialState] = useState<DatingSocialRetentionState>(() =>
    loadDatingSocialState(currentUid),
  );
  const [actionToast, setActionToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [editingNoteUid, setEditingNoteUid] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [igProfile, setIgProfile] = useState<{
    instagramHandle: string;
    showInstagramGrid: boolean;
    hideHandleUntilMatch?: boolean;
    gridPhotos: string[];
  }>(() => {
    try {
      const raw = window.localStorage.getItem('chatfxp_dating_ig_grid_v1');
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {
      instagramHandle: '',
      showInstagramGrid: true,
      hideHandleUntilMatch: true,
      gridPhotos: [],
    };
  });
  const [matchOpenerDraft, setMatchOpenerDraft] = useState('');

  // Full customization filters (Persisted automatically so user never loses preferences)
  const [genderFilter, setGenderFilter] = useState<GenderFilterId>(
    initialSavedFilters.genderFilter || 'all',
  );
  const [intentFilter, setIntentFilter] = useState<'הכל' | DatingConnectionIntent>(
    requestedIntentFilter || initialSavedFilters.intentFilter || 'הכל',
  );
  const [regionFilter, setRegionFilter] = useState<string>(initialSavedFilters.regionFilter || 'הכל');
  const [selectedTags, setSelectedTags] = useState<string[]>(initialSavedFilters.selectedTags || []);
  const [minAge, setMinAge] = useState<number>(initialSavedFilters.minAge ?? 18);
  const [maxAge, setMaxAge] = useState<number>(initialSavedFilters.maxAge ?? 45);
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(Boolean(initialSavedFilters.verifiedOnly));
  const [onlineOnly, setOnlineOnly] = useState<boolean>(Boolean(initialSavedFilters.onlineOnly));

  // Reload per-user bookmarks & follow alerts when account changes
  useEffect(() => {
    setSocialState(loadDatingSocialState(currentUid));
  }, [currentUid]);

  // Persist bookmarks & follow alerts safely
  useEffect(() => {
    saveDatingSocialState(currentUid, socialState);
  }, [currentUid, socialState]);

  // Hydrate follow alerts from live profile states (e.g., followed person is now online)
  useEffect(() => {
    if (socialState.followedUids.length === 0 || profiles.length === 0) return;
    setSocialState((prev) => {
      const nextAlerts = buildFollowAlertsFromProfiles(profiles, prev.followedUids, prev.alerts);
      if (nextAlerts.length === prev.alerts.length) return prev;
      return { ...prev, alerts: nextAlerts };
    });
  }, [profiles, socialState.followedUids]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setActionToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setActionToast(null);
    }, 2800);
  }, []);

  // Apply intent deep-link from the cascading Right Drawer whenever chosen
  useEffect(() => {
    if (requestedIntentFilter) {
      setIntentFilter(requestedIntentFilter);
      setToolbarExpanded(true);
    }
  }, [requestedIntentFilter]);

  // Persist user's exact Dating customization immediately
  useEffect(() => {
    try {
      const payload: SavedDatingFilters = {
        viewMode,
        toolbarExpanded,
        genderFilter,
        intentFilter,
        regionFilter,
        selectedTags,
        minAge,
        maxAge,
        verifiedOnly,
        onlineOnly,
      };
      window.localStorage.setItem(LOCAL_DATING_FILTERS_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [
    viewMode,
    toolbarExpanded,
    genderFilter,
    intentFilter,
    regionFilter,
    selectedTags,
    minAge,
    maxAge,
    verifiedOnly,
    onlineOnly,
  ]);

  // Swipe & Match interactive state
  const [swipedHistory, setSwipedHistory] = useState<
    Array<{ uid: string; action: 'pass' | 'like' | 'friendly' | 'super' }>
  >([]);
  const [passedUids, setPassedUids] = useState<Set<string>>(() => new Set());
  const [localMatchedUids, setLocalMatchedUids] = useState<Set<string>>(() => new Set());
  const [localFriendlyUids, setLocalFriendlyUids] = useState<Set<string>>(() => new Set());
  const [justMatchedProfile, setJustMatchedProfile] = useState<{
    profile: PublicProfile;
    kind: 'romantic' | 'friendly';
  } | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  // Drag-to-swipe gesture state
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  // My Setup Profile State (persisted locally immediately + Firestore when signed in)
  const [mySetup, setMySetup] = useState<LocalDatingSetup>(() => {
    const saved = loadLocalSetup(detectedCity);
    return {
      displayName: saved.displayName || myProfile?.displayName || 'הפרופיל שלי',
      gender: saved.gender || myProfile?.gender || 'unspecified',
      age: saved.age || myProfile?.datingAge || 25,
      city: saved.city || myProfile?.city || detectedCity,
      avatarUrl: saved.avatarUrl || myProfile?.avatarUrl || ENRICHED_AVATARS[0].url,
      bio: saved.bio || myProfile?.bio || '',
      lookingFor: saved.lookingFor || myProfile?.datingLookingFor || 'חברים חדשים, שיחות טובות או דייט',
      quote: saved.quote || myProfile?.quote || '',
      icebreaker: saved.icebreaker || myProfile?.icebreaker || '',
      occupation: saved.occupation || myProfile?.occupation || '',
      intent: saved.intent || myProfile?.datingIntent || 'חברות ושיחה (לא רומנטי)',
      heightCm: saved.heightCm || myProfile?.heightCm || 172,
      languages:
        saved.languages && saved.languages.length > 0
          ? saved.languages
          : myProfile?.languages && myProfile.languages.length > 0
            ? myProfile.languages
            : ['עברית', 'English'],
      lifestyle: saved.lifestyle || myProfile?.lifestyle || 'לא מעשן/ת · קפה וטיולים',
      education: saved.education || myProfile?.education || '',
      zodiac: saved.zodiac || myProfile?.zodiac || 'מאזניים',
      topics:
        saved.topics && saved.topics.length > 0
          ? saved.topics
          : myProfile?.topics && myProfile.topics.length > 0
            ? myProfile.topics
            : ['קפה', 'טיולים', 'מוזיקה'],
      verified: saved.verified ?? myProfile?.verified ?? true,
      active: saved.active ?? myProfile?.datingActive ?? true,
    };
  });
  const [customTagInput, setCustomTagInput] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (!myProfile) return;
    setMySetup((prev) => ({
      ...prev,
      displayName: myProfile.displayName || prev.displayName,
      gender: myProfile.gender || prev.gender,
      age: myProfile.datingAge || prev.age,
      city: myProfile.city || prev.city,
      avatarUrl: myProfile.avatarUrl || prev.avatarUrl,
      bio: myProfile.bio || prev.bio,
      lookingFor: myProfile.datingLookingFor || prev.lookingFor,
      quote: myProfile.quote || prev.quote,
      icebreaker: myProfile.icebreaker || prev.icebreaker,
      occupation: myProfile.occupation || prev.occupation,
      intent: myProfile.datingIntent || prev.intent,
      topics: myProfile.topics && myProfile.topics.length > 0 ? myProfile.topics : prev.topics,
    }));
  }, [myProfile]);

  const effectiveMyTopics = mySetup.topics.length > 0 ? mySetup.topics : myTopics;

  const allMatchesSet = useMemo(() => {
    const merged = new Set<string>(matchedUids);
    localMatchedUids.forEach((u) => merged.add(u));
    localFriendlyUids.forEach((u) => merged.add(u));
    return merged;
  }, [matchedUids, localMatchedUids, localFriendlyUids]);

  const allLikedSet = useMemo(() => {
    const merged = new Set<string>(likedUids);
    localMatchedUids.forEach((u) => merged.add(u));
    localFriendlyUids.forEach((u) => merged.add(u));
    return merged;
  }, [likedUids, localMatchedUids, localFriendlyUids]);

  const visibleProfiles = useMemo(() => {
    const low = Math.min(minAge, maxAge);
    const high = Math.max(minAge, maxAge);

    const active = profiles.filter((p) => {
      if (!p.datingActive || p.uid === currentUid) return false;
      if (passedUids.has(p.uid)) return false;
      if (viewMode === 'swipe' && allLikedSet.has(p.uid)) return false;

      if (genderFilter !== 'all' && p.gender && p.gender !== genderFilter) {
        return false;
      }
      if (regionFilter !== 'הכל') {
        const cityMeta = ISRAEL_CITIES.find((c) => c.name === p.city);
        if (cityMeta?.region !== regionFilter) return false;
      }
      if (intentFilter !== 'הכל' && p.datingIntent && p.datingIntent !== intentFilter) {
        return false;
      }
      if (p.datingAge && (p.datingAge < low || p.datingAge > high)) return false;
      if (verifiedOnly && !p.verified) return false;
      if (onlineOnly && !p.isOnline) return false;
      if (selectedTags.length > 0) {
        const matchesAny = selectedTags.some((tag) =>
          p.topics.some((t) => t.toLowerCase().includes(tag.toLowerCase())),
        );
        if (!matchesAny) return false;
      }
      return true;
    });

    return [...active].sort((a, b) => {
      const sharedA = effectiveMyTopics.filter((t) => a.topics.includes(t)).length;
      const sharedB = effectiveMyTopics.filter((t) => b.topics.includes(t)).length;
      if (sharedB !== sharedA) return sharedB - sharedA;
      const distA = distanceBetweenCitiesKm(mySetup.city || detectedCity, a.city) ?? 999;
      const distB = distanceBetweenCitiesKm(mySetup.city || detectedCity, b.city) ?? 999;
      return distA - distB;
    });
  }, [
    profiles,
    currentUid,
    passedUids,
    viewMode,
    allLikedSet,
    genderFilter,
    regionFilter,
    intentFilter,
    minAge,
    maxAge,
    verifiedOnly,
    onlineOnly,
    selectedTags,
    effectiveMyTopics,
    mySetup.city,
    detectedCity,
  ]);

  const matchedProfilesList = useMemo(
    () => profiles.filter((p) => allMatchesSet.has(p.uid)),
    [profiles, allMatchesSet],
  );

  const bookmarkedUidsSet = useMemo(
    () => new Set(Object.keys(socialState.bookmarks)),
    [socialState.bookmarks],
  );

  const followedUidsSet = useMemo(
    () => new Set(socialState.followedUids),
    [socialState.followedUids],
  );

  const savedProfilesList = useMemo(() => {
    const entries = profiles.filter((p) => Boolean(socialState.bookmarks[p.uid]));
    return entries.sort((a, b) => {
      const ta = Date.parse(socialState.bookmarks[a.uid]?.savedAt || '') || 0;
      const tb = Date.parse(socialState.bookmarks[b.uid]?.savedAt || '') || 0;
      return tb - ta;
    });
  }, [profiles, socialState.bookmarks]);

  const followedProfilesList = useMemo(
    () => profiles.filter((p) => followedUidsSet.has(p.uid)),
    [profiles, followedUidsSet],
  );

  const unreadAlertsCount = useMemo(
    () => socialState.alerts.filter((a) => !a.read).length,
    [socialState.alerts],
  );

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (genderFilter !== 'all') count += 1;
    if (intentFilter !== 'הכל') count += 1;
    if (regionFilter !== 'הכל') count += 1;
    if (verifiedOnly) count += 1;
    if (onlineOnly) count += 1;
    if (selectedTags.length > 0) count += selectedTags.length;
    if (minAge !== 18 || maxAge !== 45) count += 1;
    return count;
  }, [genderFilter, intentFilter, regionFilter, verifiedOnly, onlineOnly, selectedTags.length, minAge, maxAge]);

  const toggleBookmarkProfile = useCallback(
    (profile: PublicProfile) => {
      try {
        setSocialState((prev) => {
          const nextBookmarks = { ...prev.bookmarks };
          if (nextBookmarks[profile.uid]) {
            delete nextBookmarks[profile.uid];
            showToast(`הוסר מהשמורים: ${profile.displayName}`);
          } else {
            nextBookmarks[profile.uid] = {
              uid: profile.uid,
              savedAt: new Date().toISOString(),
            };
            showToast(`נשמר בסימניות: ${profile.displayName}`);
          }
          return { ...prev, bookmarks: nextBookmarks };
        });
      } catch {
        setLocalLoadError('לא הצלחנו לעדכן את הסימנייה כרגע. נסה שוב.');
      }
    },
    [showToast],
  );

  const saveBookmarkNote = useCallback(
    (uid: string, note: string) => {
      setSocialState((prev) => {
        const existing = prev.bookmarks[uid];
        if (!existing) return prev;
        return {
          ...prev,
          bookmarks: {
            ...prev.bookmarks,
            [uid]: { ...existing, note: note.trim().slice(0, 140) },
          },
        };
      });
      setEditingNoteUid(null);
      setNoteDraft('');
      showToast('ההערה האישית נשמרה בהצלחה');
    },
    [showToast],
  );

  const toggleFollowAlert = useCallback(
    (profile: PublicProfile) => {
      try {
        setSocialState((prev) => {
          const isFollowing = prev.followedUids.includes(profile.uid);
          if (isFollowing) {
            showToast(`התראות מעקב הופסקו עבור ${profile.displayName}`);
            return {
              ...prev,
              followedUids: prev.followedUids.filter((u) => u !== profile.uid),
              alerts: prev.alerts.filter((a) => a.uid !== profile.uid),
            };
          }
          showToast(`מעקב והתראות הופעלו עבור ${profile.displayName}`);
          const nextAlerts = [
            {
              id: `follow:${profile.uid}:${Date.now()}`,
              uid: profile.uid,
              displayName: profile.displayName,
              avatarUrl: profile.avatarUrl,
              kind: 'follow' as const,
              messageHe: profile.isOnline
                ? `${profile.displayName} מחובר/ת עכשיו! תקבל/י התראה על עדכונים והתאמות.`
                : `נרשמת להתראות מ-${profile.displayName}. נעדכן כשיהיה חיבור או פעילות.`,
              createdAt: new Date().toISOString(),
              read: false,
            },
            ...prev.alerts,
          ].slice(0, 40);
          return {
            ...prev,
            followedUids: [profile.uid, ...prev.followedUids],
            alerts: nextAlerts,
          };
        });
      } catch {
        setLocalLoadError('לא הצלחנו לעדכן את המעקב כרגע. נסה שוב.');
      }
    },
    [showToast],
  );

  const markAllAlertsRead = useCallback(() => {
    setSocialState((prev) => ({
      ...prev,
      alerts: prev.alerts.map((a) => ({ ...a, read: true })),
    }));
    showToast('כל ההתראות סומנו כנקראו');
  }, [showToast]);

  const dismissAlert = useCallback((alertId: string) => {
    setSocialState((prev) => ({
      ...prev,
      alerts: prev.alerts.filter((a) => a.id !== alertId),
    }));
  }, []);

  const handleRefreshFeed = useCallback(() => {
    setLocalLoadError(null);
    setIsRefreshing(true);
    try {
      onRetryProfiles?.();
    } catch {
      setLocalLoadError('שגיאה זמנית ברענון הפרופילים. נסה שוב בעוד רגע.');
      setIsRefreshing(false);
      return;
    }
    window.setTimeout(() => {
      setIsRefreshing(false);
      showToast('הרשימה עודכנה');
    }, 520);
  }, [onRetryProfiles, showToast]);

  const isViewLoading = isLoadingProfiles || isRefreshing;
  const activeErrorMessage = profilesError || localLoadError;

  const computeMatchPct = useCallback(
    (profile: PublicProfile, dist: number | null) => {
      const shared = effectiveMyTopics.filter((t) => profile.topics.includes(t)).length;
      const distBonus = dist !== null && dist <= 15 ? 14 : dist !== null && dist <= 45 ? 8 : 3;
      const verBonus = profile.verified ? 3 : 0;
      const intentBonus = profile.datingIntent === mySetup.intent ? 6 : 0;
      return Math.min(99, 70 + Math.min(18, shared * 6) + distBonus + verBonus + intentBonus);
    },
    [effectiveMyTopics, mySetup.intent],
  );

  const activeSwipeCard = visibleProfiles[0] || null;

  const handleSwipeAction = useCallback(
    async (profile: PublicProfile, action: 'pass' | 'like' | 'friendly' | 'super') => {
      if (busyUid) return;
      setDragOffset({ x: 0, y: 0 });
      setIsDragging(false);

      if (action === 'pass') {
        setPassedUids((prev) => new Set(prev).add(profile.uid));
        setSwipedHistory((prev) => [...prev, { uid: profile.uid, action: 'pass' }]);
        return;
      }

      setBusyUid(profile.uid);
      try {
        if (currentUid || isSimulatedProfileUid(profile.uid)) {
          await onLikeProfile(
            { uid: profile.uid, displayName: profile.displayName },
            action === 'super',
          );
        }
        setSwipedHistory((prev) => [...prev, { uid: profile.uid, action }]);
        setMatchOpenerDraft('');

        if (action === 'friendly') {
          setLocalFriendlyUids((prev) => new Set(prev).add(profile.uid));
          setJustMatchedProfile({ profile, kind: 'friendly' });
        } else {
          setLocalMatchedUids((prev) => new Set(prev).add(profile.uid));
          setJustMatchedProfile({
            profile,
            kind:
              profile.datingIntent === 'חברות ושיחה (לא רומנטי)' ||
              profile.datingIntent === 'שותפים לתחביבים'
                ? 'friendly'
                : 'romantic',
          });
        }
      } finally {
        setBusyUid(null);
      }
    },
    [busyUid, currentUid, onLikeProfile],
  );

  const handleUndoSwipe = useCallback(() => {
    if (swipedHistory.length === 0) return;
    const last = swipedHistory[swipedHistory.length - 1];
    setSwipedHistory((prev) => prev.slice(0, -1));
    if (last.action === 'pass') {
      setPassedUids((prev) => {
        const next = new Set(prev);
        next.delete(last.uid);
        return next;
      });
    } else {
      setLocalMatchedUids((prev) => {
        const next = new Set(prev);
        next.delete(last.uid);
        return next;
      });
      setLocalFriendlyUids((prev) => {
        const next = new Set(prev);
        next.delete(last.uid);
        return next;
      });
    }
    setJustMatchedProfile(null);
  }, [swipedHistory]);

  // Keyboard shortcuts for Swipe Mode
  useEffect(() => {
    if (viewMode !== 'swipe' || editorOpen || !activeSwipeCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        void handleSwipeAction(activeSwipeCard, 'like');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        void handleSwipeAction(activeSwipeCard, 'pass');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, editorOpen, activeSwipeCard, handleSwipeAction]);

  const toggleFilterTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const toggleMySetupTag = (tag: string) => {
    setMySetup((prev) => {
      if (prev.topics.includes(tag)) {
        return { ...prev, topics: prev.topics.filter((t) => t !== tag) };
      }
      if (prev.topics.length >= VALIDATION_LIMITS.maxTopics) return prev;
      return { ...prev, topics: [...prev.topics, tag] };
    });
  };

  const addCustomSetupTag = () => {
    const clean = customTagInput.trim().replace(/^#/, '').slice(0, 24);
    if (!clean) return;
    setMySetup((prev) => {
      if (prev.topics.includes(clean) || prev.topics.length >= VALIDATION_LIMITS.maxTopics) return prev;
      return { ...prev, topics: [...prev.topics, clean] };
    });
    setCustomTagInput('');
  };

  const toggleMyLanguage = (lang: string) => {
    setMySetup((prev) => {
      if (prev.languages.includes(lang)) {
        return prev.languages.length > 1
          ? { ...prev, languages: prev.languages.filter((l) => l !== lang) }
          : prev;
      }
      return { ...prev, languages: [...prev.languages, lang] };
    });
  };

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setSavedSuccess(false);
    try {
      window.localStorage.setItem(LOCAL_DATING_SETUP_KEY, JSON.stringify(mySetup));
    } catch {
      // ignore storage errors
    }

    try {
      if (currentUid && myProfile && onSaveInlineDatingProfile) {
        await onSaveInlineDatingProfile(
          {
            displayName: mySetup.displayName.trim().slice(0, VALIDATION_LIMITS.displayNameMax) || myProfile.displayName,
            handle: myProfile.handle,
            avatarUrl: mySetup.avatarUrl.slice(0, VALIDATION_LIMITS.avatarUrlMax),
            bio: mySetup.bio.trim().slice(0, VALIDATION_LIMITS.bioMax),
            city: mySetup.city,
            topics: mySetup.topics.slice(0, VALIDATION_LIMITS.maxTopics),
            datingActive: mySetup.active,
            datingAge: Math.min(99, Math.max(18, Number(mySetup.age) || 25)),
            datingLookingFor: mySetup.lookingFor.trim().slice(0, 80) || mySetup.intent,
            gender: mySetup.gender,
          },
          {
            verified: mySetup.verified,
            quote: mySetup.quote.trim().slice(0, 140),
            icebreaker: mySetup.icebreaker.trim().slice(0, 140),
            occupation: mySetup.occupation.trim().slice(0, 60),
            datingIntent: mySetup.intent,
            gender: mySetup.gender,
            heightCm: Math.min(220, Math.max(140, Number(mySetup.heightCm) || 172)),
            languages: mySetup.languages,
            lifestyle: mySetup.lifestyle.trim().slice(0, 60),
            education: mySetup.education.trim().slice(0, 60),
            zodiac: mySetup.zodiac,
          },
        );
      }
      setSavedSuccess(true);
      setTimeout(() => {
        setSavedSuccess(false);
        setEditorOpen(false);
      }, 900);
    } finally {
      setSavingProfile(false);
    }
  };

  const resetAllFilters = () => {
    setGenderFilter('all');
    setIntentFilter('הכל');
    setRegionFilter('הכל');
    setSelectedTags([]);
    setMinAge(18);
    setMaxAge(65);
    setVerifiedOnly(false);
    setOnlineOnly(false);
    setPassedUids(new Set());
  };

  const VIEW_MODE_LABEL: Record<ViewModeId, string> = {
    swipe: `סוויפ (${visibleProfiles.length})`,
    grid: `רשת (${visibleProfiles.length})`,
    matches: `התאמות (${matchedProfilesList.length})`,
    saved: `שמורים (${savedProfilesList.length})`,
    alerts: `מעקב (${followedProfilesList.length})`,
  };

  return (
    <div dir="rtl" className="space-y-4 sm:space-y-5 pb-8">
      {/* ── COMPACT HERO BANNER WITH COLLAPSIBLE SUBSITE TOOLBAR TOGGLE ── */}
      <section className="relative rounded-3xl overflow-hidden border border-[#e2e5dc] dark:border-[#1c352c] bg-[#071310] text-white shadow-md">
        <img
          src={datingBannerImg}
          alt="היכרויות וחברים · סוויפ והתאמות מותאמות אישית"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-[#06140f]/95 via-[#071a14]/82 to-[#071310]/55" />

        <div className="relative z-10 p-3.5 sm:p-4 space-y-2.5">
          {/* Primary Compact Row: Title + Quick Status + Collapsible Toolbar Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-semibold text-[#e2b35b] flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 shrink-0" />
                <span>היכרויות, חברים והתאמות · {VIEW_MODE_LABEL[viewMode]}</span>
              </div>
              <h1 className="font-display text-lg sm:text-xl font-extrabold text-white leading-tight truncate">
                להכיר בדיוק מי שמתאים לך
              </h1>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Quick Retention Counters when Toolbar is Collapsed */}
              <button
                type="button"
                onClick={() => setViewMode('saved')}
                aria-label="פתח שמורים"
                className={`h-9 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                  viewMode === 'saved'
                    ? 'bg-[#e2b35b] text-slate-950 border-[#e2b35b]'
                    : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span className="tabular-nums">{savedProfilesList.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('alerts')}
                aria-label="פתח התראות מעקב"
                className={`relative h-9 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                  viewMode === 'alerts'
                    ? 'bg-[#e2b35b] text-slate-950 border-[#e2b35b]'
                    : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                <span className="tabular-nums">{followedProfilesList.length}</span>
                {unreadAlertsCount > 0 && (
                  <span className="absolute -top-1 -left-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadAlertsCount > 9 ? '9+' : unreadAlertsCount}
                  </span>
                )}
              </button>

              {/* Collapsible Subsite Toolbar Toggle */}
              <button
                type="button"
                onClick={() =>
                  setToolbarExpanded((v) => {
                    if (v) setFiltersExpanded(false);
                    return !v;
                  })
                }
                aria-expanded={toolbarExpanded}
                aria-controls="dating-collapsible-toolbar"
                className={`h-9 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shadow-sm transition-colors ${
                  toolbarExpanded
                    ? 'bg-white text-slate-950 border-white'
                    : 'theme-gold-btn border-transparent'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>{toolbarExpanded ? 'סגור כלים' : 'כלים וסינון'}</span>
                {activeFiltersCount > 0 && !toolbarExpanded && (
                  <span className="min-w-[16px] h-4 px-1 rounded-full bg-slate-950/20 text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                    {activeFiltersCount}
                  </span>
                )}
                {toolbarExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Collapsible Subsite Toolbar Drawer (All Secondary Bars Consolidated Here) */}
          {toolbarExpanded && (
            <div
              id="dating-collapsible-toolbar"
              className="pt-2.5 border-t border-white/15 space-y-2.5"
            >
              {/* View Mode Switcher incl. Bookmarks & Follow Alerts */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-0.5 rounded-xl bg-black/35 backdrop-blur-md border border-white/15 overflow-x-auto max-w-full">
                  {(
                    [
                      { id: 'swipe', label: `סוויפ (${visibleProfiles.length})`, icon: Sparkles },
                      { id: 'grid', label: `רשת (${visibleProfiles.length})`, icon: LayoutGrid },
                      { id: 'matches', label: `התאמות (${matchedProfilesList.length})`, icon: Heart },
                      { id: 'saved', label: `שמורים (${savedProfilesList.length})`, icon: Bookmark },
                      {
                        id: 'alerts',
                        label:
                          unreadAlertsCount > 0
                            ? `מעקב (${unreadAlertsCount} חדש)`
                            : `מעקב (${followedProfilesList.length})`,
                        icon: unreadAlertsCount > 0 ? BellRing : Bell,
                      },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = viewMode === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setViewMode(tab.id)}
                        className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? tab.id === 'matches' || tab.id === 'saved' || tab.id === 'alerts'
                              ? 'bg-[#e2b35b] text-slate-950 shadow-xs'
                              : 'bg-white text-slate-950 shadow-xs'
                            : 'text-emerald-50/85 hover:text-white'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Secondary Action Tools */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIgBuilderOpen(true)}
                    className="h-8 px-2.5 rounded-xl bg-gradient-to-l from-fuchsia-600 via-rose-500 to-amber-500 hover:brightness-110 text-white text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <Instagram className="w-3.5 h-3.5" />
                    <span>{igProfile.instagramHandle ? `@${igProfile.instagramHandle}` : 'אינסטגרם'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditorOpen((v) => !v)}
                    className="h-8 px-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    {editorOpen ? <X className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
                    <span>{editorOpen ? 'סגור עריכה' : 'פרופיל שלי'}</span>
                  </button>

                  {onOpenChatDrawer && (
                    <button
                      type="button"
                      onClick={onOpenChatDrawer}
                      className="h-8 px-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>צ׳אט ({allMatchesSet.size})</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleRefreshFeed}
                    disabled={isViewLoading}
                    title="רענן פרופילים"
                    className="h-8 px-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isViewLoading ? 'animate-spin' : ''}`} />
                    <span>רענן</span>
                  </button>
                </div>
              </div>

              {/* Quick Filter Row */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setOnlineOnly((v) => !v)}
                  className={`h-8 px-2.5 rounded-xl text-xs font-semibold border whitespace-nowrap transition-colors ${
                    onlineOnly
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                  }`}
                >
                  מחוברים עכשיו
                </button>
                <button
                  type="button"
                  onClick={() => setVerifiedOnly((v) => !v)}
                  className={`h-8 px-2.5 rounded-xl text-xs font-semibold border whitespace-nowrap inline-flex items-center gap-1 transition-colors ${
                    verifiedOnly
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                  }`}
                >
                  <BadgeCheck className="w-3.5 h-3.5" />
                  <span>מאומתים</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFiltersExpanded((v) => !v)}
                  className={`h-8 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    filtersExpanded
                      ? 'bg-white text-slate-950 border-white'
                      : 'bg-white/12 hover:bg-white/20 border-white/20 text-white'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>
                    {filtersExpanded ? 'סגור סינון מתקדם' : 'סינון מתקדם'}
                    {activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Inline Action Feedback Toast */}
      {actionToast && (
        <div
          role="status"
          className="rounded-xl bg-[#071a14] text-[#e2b35b] border border-[#e2b35b]/40 px-4 py-2 text-xs font-bold flex items-center justify-between gap-2 shadow-sm"
        >
          <span className="inline-flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 shrink-0" />
            {actionToast}
          </span>
          <button
            type="button"
            onClick={() => setActionToast(null)}
            aria-label="סגור הודעה"
            className="text-white/70 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ── FULL PROFILE SETUP STUDIO ("הגדר את הפרופיל שלי") ── */}
      {editorOpen && (
        <form
          onSubmit={handleSaveEditor}
          className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#0f5e43]/35 dark:border-emerald-700/60 p-5 sm:p-6 space-y-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#e2e5dc] dark:border-[#1c352c]">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white flex items-center gap-2">
                <span>הגדרת הכרטיס האישי שלי</span>
                {mySetup.verified && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f5e43] dark:text-emerald-400">
                    <BadgeCheck className="w-4 h-4" />
                    מאומת
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                בחר מי אתה, מה אתה מחפש (חברות / שותפים לתחביבים / זוגיות), תחומי עניין ושאלת שובר קרח.
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-200 font-medium">
                <input
                  type="checkbox"
                  checked={mySetup.active}
                  onChange={(e) => setMySetup((p) => ({ ...p, active: e.target.checked }))}
                  className="rounded border-slate-300"
                />
                כרטיס פעיל וגלוי להתאמות
              </label>
              {!currentUid && (
                <button
                  type="button"
                  onClick={onRequireLogin}
                  className="text-xs font-semibold text-[#0f5e43] dark:text-emerald-400 hover:underline"
                >
                  התחבר לסנכרון בענן ←
                </button>
              )}
            </div>
          </div>

          {/* Avatar Picker */}
          <div className="flex flex-wrap items-center gap-3">
            <UserAvatar src={mySetup.avatarUrl} name={mySetup.displayName || 'אני'} size="lg" />
            <div className="flex flex-wrap gap-1.5 flex-1">
              {ENRICHED_AVATARS.slice(0, 10).map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setMySetup((p) => ({ ...p, avatarUrl: av.url }))}
                  title={av.label}
                  className={`p-0.5 rounded-full border-2 transition-colors ${
                    mySetup.avatarUrl === av.url
                      ? 'border-[#0f5e43] dark:border-emerald-400'
                      : 'border-transparent hover:border-slate-300'
                  }`}
                >
                  <UserAvatar src={av.url} name={av.label} size="sm" />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                שם תצוגה
              </label>
              <input
                type="text"
                required
                maxLength={VALIDATION_LIMITS.displayNameMax}
                value={mySetup.displayName}
                onChange={(e) => setMySetup((p) => ({ ...p, displayName: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                מגדר
              </label>
              <select
                value={mySetup.gender}
                onChange={(e) => setMySetup((p) => ({ ...p, gender: e.target.value as MemberGender }))}
                className="w-full h-10 px-3 rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="male">גבר</option>
                <option value="female">אישה</option>
                <option value="other">אחר / לא בינארי</option>
                <option value="unspecified">מעדיף/ה לא לציין</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                גיל
              </label>
              <input
                type="number"
                min={18}
                max={99}
                value={mySetup.age}
                onChange={(e) => setMySetup((p) => ({ ...p, age: Number(e.target.value) || 25 }))}
                className="w-full h-10 px-3 rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                עיר מגורים
              </label>
              <select
                value={mySetup.city}
                onChange={(e) => setMySetup((p) => ({ ...p, city: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-sm text-slate-900 dark:text-slate-100"
              >
                {ISRAEL_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                מטרת החיבור (חברות / רומנטי)
              </label>
              <select
                value={mySetup.intent}
                onChange={(e) =>
                  setMySetup((p) => ({ ...p, intent: e.target.value as DatingConnectionIntent }))
                }
                className="w-full h-10 px-3 rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="חברות ושיחה (לא רומנטי)">חברות ושיחה (לא רומנטי)</option>
                <option value="שותפים לתחביבים">שותפים לתחביבים</option>
                <option value="חברות ודייטים">חברות ודייטים</option>
                <option value="קשר רציני">קשר רציני</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              maxLength={60}
              value={mySetup.occupation}
              onChange={(e) => setMySetup((p) => ({ ...p, occupation: e.target.value }))}
              placeholder="עיסוק / מקצוע (לדוגמה: סטודנט, מעצב, הייטק)"
              className="h-10 px-3 rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-sm text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              maxLength={60}
              value={mySetup.education}
              onChange={(e) => setMySetup((p) => ({ ...p, education: e.target.value }))}
              placeholder="השכלה / תחום לימודים"
              className="h-10 px-3 rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-sm text-slate-900 dark:text-slate-100"
            />
            <input
              type="number"
              min={140}
              max={220}
              value={mySetup.heightCm}
              onChange={(e) => setMySetup((p) => ({ ...p, heightCm: Number(e.target.value) || 172 }))}
              placeholder="גובה (ס״מ)"
              className="h-10 px-3 rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
            <select
              value={mySetup.zodiac}
              onChange={(e) => setMySetup((p) => ({ ...p, zodiac: e.target.value }))}
              className="h-10 px-3 rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-sm text-slate-900 dark:text-slate-100"
            >
              {ZODIAC_OPTIONS.map((z) => (
                <option key={z} value={z}>
                  מזל {z}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <textarea
              rows={2}
              maxLength={VALIDATION_LIMITS.bioMax}
              value={mySetup.bio}
              onChange={(e) => setMySetup((p) => ({ ...p, bio: e.target.value }))}
              placeholder="על עצמי (כמה מילים אותנטיות, תחביבים ומה כיף לעשות יחד)..."
              className="w-full p-2.5 rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-sm text-slate-900 dark:text-slate-100"
            />
            <textarea
              rows={2}
              maxLength={140}
              value={mySetup.quote}
              onChange={(e) => setMySetup((p) => ({ ...p, quote: e.target.value }))}
              placeholder="ציטוט או משפט שמייצג אותי..."
              className="w-full p-2.5 rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-sm text-slate-900 dark:text-slate-100"
            />
            <textarea
              rows={2}
              maxLength={140}
              value={mySetup.icebreaker}
              onChange={(e) => setMySetup((p) => ({ ...p, icebreaker: e.target.value }))}
              placeholder="שאלת שובר קרח לשיחה (למשל: היעד הבא בדרכון שלך?)..."
              className="w-full p-2.5 rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* My Interests */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                תחומי העניין שלי (עד 8 — משפר את אחוזי ההתאמה)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TAGS.map((tag) => {
                  const selected = mySetup.topics.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleMySetupTag(tag)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                        selected
                          ? 'theme-accent-btn border-transparent'
                          : 'bg-[#f8f7f2] dark:bg-[#0a1915] border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      #{tag}
                    </button>
                  );
                })}
                {mySetup.topics
                  .filter((t) => !(QUICK_TAGS as readonly string[]).includes(t))
                  .map((custom) => (
                    <button
                      key={custom}
                      type="button"
                      onClick={() => toggleMySetupTag(custom)}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium theme-accent-btn"
                    >
                      #{custom} ×
                    </button>
                  ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={24}
                  value={customTagInput}
                  onChange={(e) => setCustomTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomSetupTag();
                    }
                  }}
                  placeholder="הוסף תחום עניין מותאם (למשל: טיפוס, ספרות, טניס)"
                  className="h-9 flex-1 px-3 rounded-lg bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-xs text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={addCustomSetupTag}
                  className="h-9 px-3 rounded-lg theme-accent-soft text-xs font-semibold"
                >
                  הוסף
                </button>
              </div>
            </div>

            {/* Languages & Lifestyle */}
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  שפות מדוברות
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {LANGUAGE_OPTIONS.map((lang) => {
                    const active = mySetup.languages.includes(lang);
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => toggleMyLanguage(lang)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                          active
                            ? 'theme-gold-btn border-transparent'
                            : 'bg-[#f8f7f2] dark:bg-[#0a1915] border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {lang}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  maxLength={60}
                  value={mySetup.lifestyle}
                  onChange={(e) => setMySetup((p) => ({ ...p, lifestyle: e.target.value }))}
                  placeholder="סגנון חיים (למשל: ספורט, כלבים, קפה)"
                  className="h-9 px-3 rounded-lg bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-xs text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  maxLength={80}
                  value={mySetup.lookingFor}
                  onChange={(e) => setMySetup((p) => ({ ...p, lookingFor: e.target.value }))}
                  placeholder="במשפט אחד — את מי אשמח להכיר?"
                  className="h-9 px-3 rounded-lg bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#e2e5dc] dark:border-[#1c352c]">
            {savedSuccess && (
              <span className="text-xs font-semibold text-[#0f5e43] dark:text-emerald-400 inline-flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                הפרופיל נשמר ומוכן לסוויפ!
              </span>
            )}
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-[#eff3ee] dark:hover:bg-[#132922]"
            >
              סגור
            </button>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-xl text-xs font-bold theme-accent-btn disabled:opacity-60"
            >
              {savingProfile ? 'שומר...' : 'שמור והתחל להחליק'}
            </button>
          </div>
        </form>
      )}

      {/* ── FULL CUSTOMIZATION FILTER BAR (GENDER + FRIENDLY/ROMANTIC + AGE + INTERESTS) ── */}
      {filtersExpanded && (
        <section
          aria-label="התאמה אישית של פרופילים להצגה"
          className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Gender Filter: Everyone / Women / Men */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">הצג לי:</span>
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#f4f3ec] dark:bg-[#0a1915]">
                {(
                  [
                    { id: 'all', label: 'כולם (נשים וגברים)' },
                    { id: 'female', label: 'נשים' },
                    { id: 'male', label: 'גברים' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGenderFilter(g.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      genderFilter === g.id
                        ? 'theme-accent-btn shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Connection Type: Friendly (Non-Romantic) / Hobbies / Casual / Serious */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">סוג קשר:</span>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#f4f3ec] dark:bg-[#0a1915] overflow-x-auto max-w-full">
                {INTENTS.map((intent) => (
                  <button
                    key={intent}
                    type="button"
                    onClick={() => setIntentFilter(intent)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      intentFilter === intent
                        ? 'theme-gold-btn shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    {intent}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#e2e5dc] dark:border-[#1c352c] text-xs">
            <div className="flex flex-wrap items-center gap-4">
              {/* Region Selector */}
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
                <select
                  aria-label="אזור בארץ"
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value)}
                  className="h-8 px-2.5 rounded-lg bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-xs font-medium text-slate-900 dark:text-slate-100"
                >
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r === 'הכל' ? 'כל הארץ' : r}
                    </option>
                  ))}
                </select>
              </div>

              {/* Age Range */}
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 dark:text-slate-400 font-medium">גילאים:</span>
                <input
                  type="number"
                  aria-label="גיל מינימלי"
                  min={18}
                  max={70}
                  value={minAge}
                  onChange={(e) => setMinAge(Math.max(18, Math.min(70, Number(e.target.value) || 18)))}
                  className="w-14 h-8 px-2 rounded-lg bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] font-mono tabular-nums text-center text-slate-900 dark:text-slate-100"
                />
                <span className="text-slate-400">—</span>
                <input
                  type="number"
                  aria-label="גיל מקסימלי"
                  min={18}
                  max={75}
                  value={maxAge}
                  onChange={(e) => setMaxAge(Math.max(18, Math.min(75, Number(e.target.value) || 45)))}
                  className="w-14 h-8 px-2 rounded-lg bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] font-mono tabular-nums text-center text-slate-900 dark:text-slate-100"
                />
              </div>

              <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => setVerifiedOnly(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <BadgeCheck className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
                מאומתים בלבד
              </label>

              <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlineOnly}
                  onChange={(e) => setOnlineOnly(e.target.checked)}
                  className="rounded border-slate-300"
                />
                מחוברים כרגע
              </label>
            </div>

            {(genderFilter !== 'all' ||
              intentFilter !== 'הכל' ||
              regionFilter !== 'הכל' ||
              selectedTags.length > 0 ||
              passedUids.size > 0) && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-[#0f5e43] dark:text-emerald-400 hover:underline"
              >
                אפס סינונים ושחזר הכל
              </button>
            )}
          </div>

          {/* Multi-Interest Tag Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs">
            <Tag className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
            <span className="text-slate-500 dark:text-slate-400 shrink-0">תחומי עניין:</span>
            {QUICK_TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleFilterTag(tag)}
                  className={`px-2.5 py-1 rounded-lg font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'theme-accent-btn border-transparent'
                      : 'bg-[#f8f7f2] dark:bg-[#0a1915] border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-300 hover:border-[#0f5e43]'
                  }`}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* ── INSTANT MATCH / FRIENDLY CONNECTION CELEBRATION WITH 1-TAP HEBREW OPENERS ── */}
      {justMatchedProfile && (
        <section className="rounded-3xl bg-gradient-to-l from-[#071a14] via-[#0b261d] to-[#1a1628] text-white border border-[#e2b35b]/60 p-4 sm:p-5 space-y-3.5 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <UserAvatar
                src={justMatchedProfile.profile.avatarUrl}
                name={justMatchedProfile.profile.displayName}
                size="lg"
              />
              <div className="space-y-0.5 min-w-0">
                <div className="text-xs font-extrabold text-[#e2b35b] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {justMatchedProfile.kind === 'friendly'
                      ? 'חיבור חברי חדש!'
                      : 'יש התאמה הדדית! Match חדש 💖'}
                  </span>
                </div>
                <div className="text-base font-extrabold truncate">
                  {justMatchedProfile.profile.displayName}, {justMatchedProfile.profile.datingAge} ·{' '}
                  {justMatchedProfile.profile.city}
                </div>
                <div className="text-xs text-emerald-100/85 truncate">
                  {justMatchedProfile.profile.icebreaker || 'אפשר לשלוח פתיח ישיר ולקבל תשובה מיידית בעברית'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setJustMatchedProfile(null)}
              aria-label="המשך להחליק"
              className="self-start sm:self-center min-h-[36px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white shrink-0"
            >
              המשך להחליק
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {buildQuickOpenersForMatch(justMatchedProfile.profile).map((opener) => (
              <button
                key={opener}
                type="button"
                onClick={() => {
                  const target = justMatchedProfile.profile;
                  if (!currentUid && !isSimulatedProfileUid(target.uid)) {
                    onRequireLogin();
                    return;
                  }
                  void onStartDirectChat(
                    { uid: target.uid, displayName: target.displayName },
                    opener,
                  );
                  setJustMatchedProfile(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-[#e2b35b] hover:text-slate-950 border border-white/15 text-[11px] font-semibold transition-colors text-right"
              >
                {opener}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const target = justMatchedProfile.profile;
              if (!currentUid && !isSimulatedProfileUid(target.uid)) {
                onRequireLogin();
                return;
              }
              const text =
                matchOpenerDraft.trim() ||
                target.icebreaker ||
                'היי! שמח/ה שהתאמנו כאן, מה נשמע?';
              void onStartDirectChat(
                { uid: target.uid, displayName: target.displayName },
                text,
              );
              setMatchOpenerDraft('');
              setJustMatchedProfile(null);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={matchOpenerDraft}
              onChange={(e) => setMatchOpenerDraft(e.target.value)}
              placeholder={`כתוב/י משפט פתיחה ל-${justMatchedProfile.profile.displayName.split(' ')[0]}...`}
              className="flex-1 h-10 px-3.5 rounded-xl bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/55 focus:outline-none focus:border-[#e2b35b]"
            />
            <button
              type="submit"
              className="h-10 px-4 rounded-xl theme-gold-btn text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>שלח ופתח צ׳אט</span>
            </button>
          </form>
        </section>
      )}

      {/* ── VIEW SWITCHER WITH SHIMMER SKELETONS & RETRY CARDS ── */}
      {isViewLoading ? (
        viewMode === 'swipe' ? (
          <DatingSwipeSkeleton />
        ) : viewMode === 'grid' ? (
          <DatingGridSkeleton count={6} />
        ) : (
          <DatingListSkeleton rows={4} />
        )
      ) : activeErrorMessage ? (
        <DatingRetryCard
          description={activeErrorMessage}
          onRetry={handleRefreshFeed}
          secondaryLabel={activeFiltersCount > 0 ? 'אפס סינונים' : undefined}
          onSecondaryAction={activeFiltersCount > 0 ? resetAllFilters : undefined}
        />
      ) : viewMode === 'swipe' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Primary Swipe Deck (7 columns on wide desktop) */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            {!activeSwipeCard ? (
              <div className="rounded-3xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-10 text-center space-y-4">
                <Users className="w-10 h-10 mx-auto text-[#0f5e43] dark:text-emerald-400" />
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                    עברת על כל הפרופילים בסינון הנוכחי
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    אפשר להרחיב את טווח הגילאים, לשנות סינון מגדר/מטרה או לשחזר פרופילים שדולגו.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="min-h-[42px] px-5 rounded-xl theme-accent-btn text-xs font-bold"
                  >
                    הצג שוב את כל הפרופילים
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className="min-h-[42px] px-4 rounded-xl bg-[#f4f3ec] dark:bg-[#132922] text-xs font-semibold text-slate-800 dark:text-slate-100"
                  >
                    עבור לתצוגת רשת
                  </button>
                </div>
              </div>
            ) : (
              (() => {
                const card = activeSwipeCard;
                const dist = distanceBetweenCitiesKm(mySetup.city || detectedCity, card.city);
                const matchPct = computeMatchPct(card, dist);
                const swipeLabel =
                  dragOffset.x > 45
                    ? { text: 'התאמה ♥', color: 'border-emerald-400 text-emerald-300 bg-emerald-950/70' }
                    : dragOffset.x < -45
                      ? { text: 'דלג ✕', color: 'border-rose-400 text-rose-300 bg-rose-950/70' }
                      : null;

                return (
                  <div className="space-y-4">
                    {/* Tactile Draggable Swipe Card */}
                    <article
                      onPointerDown={(e) => {
                        if ((e.target as HTMLElement).closest('button, a')) return;
                        dragStartRef.current = { x: e.clientX, y: e.clientY };
                        setIsDragging(true);
                      }}
                      onPointerMove={(e) => {
                        if (!dragStartRef.current) return;
                        const dx = e.clientX - dragStartRef.current.x;
                        const dy = (e.clientY - dragStartRef.current.y) * 0.25;
                        setDragOffset({ x: dx, y: dy });
                      }}
                      onPointerUp={() => {
                        if (!dragStartRef.current) return;
                        const dx = dragOffset.x;
                        dragStartRef.current = null;
                        setIsDragging(false);
                        if (dx > 95) {
                          void handleSwipeAction(card, 'like');
                        } else if (dx < -95) {
                          void handleSwipeAction(card, 'pass');
                        } else {
                          setDragOffset({ x: 0, y: 0 });
                        }
                      }}
                      onPointerLeave={() => {
                        if (dragStartRef.current) {
                          dragStartRef.current = null;
                          setIsDragging(false);
                          setDragOffset({ x: 0, y: 0 });
                        }
                      }}
                      style={{
                        transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0) rotate(${dragOffset.x * 0.03}deg)`,
                        transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                      className="rounded-3xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] overflow-hidden shadow-lg select-none cursor-grab active:cursor-grabbing grid grid-cols-1 md:grid-cols-12"
                    >
                      {/* Photo Half */}
                      <div className="md:col-span-6 relative aspect-[4/4] md:aspect-auto md:min-h-[440px] bg-slate-100 dark:bg-slate-900 overflow-hidden">
                        <ResilientMedia
                          src={card.avatarUrl}
                          alt={card.displayName}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-5 flex items-end justify-between gap-2">
                          <div className="text-white min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h2 className="font-display text-2xl font-extrabold leading-tight truncate">
                                {card.displayName}, {card.datingAge}
                              </h2>
                              {card.verified && (
                                <BadgeCheck className="w-5 h-5 text-sky-300 shrink-0" />
                              )}
                            </div>
                            <div className="text-xs text-white/90 flex items-center gap-1.5 mt-1 flex-wrap">
                              <MapPin className="w-3.5 h-3.5 shrink-0" />
                              <span>{card.city}</span>
                              {dist !== null && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">
                                    {dist === 0 ? 'באותה עיר' : `${dist} ק״מ`}
                                  </span>
                                </>
                              )}
                              {card.gender && card.gender !== 'unspecified' && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{GENDER_LABEL_HE[card.gender]}</span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="text-left text-[#e2b35b] font-mono tabular-nums text-sm font-bold shrink-0">
                            {matchPct}% התאמה
                          </div>
                        </div>

                        {swipeLabel && (
                          <div
                            className={`absolute top-5 right-5 px-4 py-1.5 rounded-xl border-2 text-base font-extrabold backdrop-blur-sm ${swipeLabel.color}`}
                          >
                            {swipeLabel.text}
                          </div>
                        )}
                      </div>

                      {/* Details Half */}
                      <div className="md:col-span-6 p-5 sm:p-6 flex flex-col justify-between gap-4">
                        <div className="space-y-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 font-bold text-[#0f5e43] dark:text-emerald-300">
                              {card.datingIntent || 'פתוח/ה לחברות או דייטים'}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {card.isOnline && (
                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                  מחובר/ת עכשיו
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => toggleBookmarkProfile(card)}
                                title={bookmarkedUidsSet.has(card.uid) ? 'הסר מהשמורים' : 'שמור בסימניות'}
                                aria-label={bookmarkedUidsSet.has(card.uid) ? 'הסר מהשמורים' : 'שמור בסימניות'}
                                aria-pressed={bookmarkedUidsSet.has(card.uid)}
                                className={`h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                                  bookmarkedUidsSet.has(card.uid)
                                    ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                                    : 'text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                                }`}
                              >
                                {bookmarkedUidsSet.has(card.uid) ? (
                                  <BookmarkCheck className="w-3.5 h-3.5" />
                                ) : (
                                  <Bookmark className="w-3.5 h-3.5" />
                                )}
                                <span className="hidden sm:inline">
                                  {bookmarkedUidsSet.has(card.uid) ? 'נשמר' : 'שמור'}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleFollowAlert(card)}
                                title={followedUidsSet.has(card.uid) ? 'בטל התראות מעקב' : 'עקוב לקבלת התראות'}
                                aria-label={followedUidsSet.has(card.uid) ? 'בטל התראות מעקב' : 'עקוב לקבלת התראות'}
                                aria-pressed={followedUidsSet.has(card.uid)}
                                className={`h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                                  followedUidsSet.has(card.uid)
                                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-[#0f5e43] dark:text-emerald-300'
                                    : 'text-slate-500 hover:text-[#0f5e43] hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                                }`}
                              >
                                {followedUidsSet.has(card.uid) ? (
                                  <BellRing className="w-3.5 h-3.5" />
                                ) : (
                                  <Bell className="w-3.5 h-3.5" />
                                )}
                                <span className="hidden sm:inline">
                                  {followedUidsSet.has(card.uid) ? 'עוקב' : 'עקוב'}
                                </span>
                              </button>
                              {onReportProfile && (
                                <button
                                  type="button"
                                  onClick={() => onReportProfile(card)}
                                  title="דווח או חסום פרופיל"
                                  aria-label="דווח או חסום פרופיל"
                                  className="h-7 px-2 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1 transition-colors"
                                >
                                  <Flag className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                            {card.occupation && (
                              <div className="flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
                                <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>{card.occupation}</span>
                              </div>
                            )}
                            {card.education && (
                              <div className="flex items-center gap-1.5">
                                <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>{card.education}</span>
                              </div>
                            )}
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                              {card.heightCm && (
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <Ruler className="w-3 h-3" />
                                  {card.heightCm} ס״מ
                                </span>
                              )}
                              {card.languages && card.languages.length > 0 && (
                                <span className="inline-flex items-center gap-1">
                                  <Globe className="w-3 h-3" />
                                  {card.languages.join(' / ')}
                                </span>
                              )}
                              {card.zodiac && <span>· מזל {card.zodiac}</span>}
                            </div>
                          </div>

                          <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                            {card.bio}
                          </p>

                          {card.datingLookingFor && (
                            <div className="text-xs text-slate-600 dark:text-slate-300">
                              <span className="font-semibold text-slate-900 dark:text-white">מחפש/ת: </span>
                              {card.datingLookingFor}
                            </div>
                          )}

                          {card.quote && (
                            <blockquote className="text-xs italic text-slate-700 dark:text-slate-300 bg-[#f8f7f2] dark:bg-[#0a1915] rounded-xl px-3.5 py-2.5 flex items-start gap-2">
                              <Quote className="w-3.5 h-3.5 text-[#c79236] shrink-0 mt-0.5" />
                              <span>"{card.quote}"</span>
                            </blockquote>
                          )}

                          {card.icebreaker && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!currentUid) {
                                  onRequireLogin();
                                  return;
                                }
                                void onStartDirectChat(
                                  { uid: card.uid, displayName: card.displayName },
                                  card.icebreaker,
                                );
                              }}
                              className="w-full text-right rounded-xl border border-[#e2e5dc] dark:border-[#1c352c] hover:border-[#0f5e43] dark:hover:border-emerald-400 bg-[#fbfaf6] dark:bg-[#0a1915] px-3.5 py-2.5 transition-colors"
                            >
                              <div className="text-[10px] font-bold text-[#0f5e43] dark:text-emerald-400">
                                שובר קרח · לחץ לענות בצ׳אט 1-על-1
                              </div>
                              <div className="text-xs text-slate-800 dark:text-slate-200 mt-0.5">
                                {card.icebreaker}
                              </div>
                            </button>
                          )}

                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                            {card.topics.map((t) => {
                              const shared = effectiveMyTopics.includes(t);
                              return (
                                <span
                                  key={t}
                                  className={
                                    shared
                                      ? 'font-bold text-[#0f5e43] dark:text-emerald-400'
                                      : ''
                                  }
                                >
                                  #{t}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <InlineZeroApiMediaStrip
                          text={`${card.bio || ''}\n${card.quote || ''}`}
                          compact
                        />
                      </div>
                    </article>

                    {/* Tactile 5-Action Swipe Control Bar */}
                    <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-3.5 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                      <button
                        type="button"
                        onClick={handleUndoSwipe}
                        disabled={swipedHistory.length === 0}
                        title="חזור לפרופיל הקודם"
                        className="min-h-[46px] px-3.5 rounded-xl bg-[#f4f3ec] dark:bg-[#132922] disabled:opacity-40 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>חזור</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleSwipeAction(card, 'pass')}
                        className="min-h-[48px] px-5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
                      >
                        <X className="w-5 h-5" />
                        <span>דלג</span>
                      </button>

                      <button
                        type="button"
                        disabled={busyUid === card.uid}
                        onClick={() => void handleSwipeAction(card, 'friendly')}
                        className="min-h-[48px] px-5 rounded-xl theme-accent-soft border border-[#0f5e43]/25 hover:opacity-90 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
                      >
                        <Handshake className="w-5 h-5" />
                        <span>חיבור חברי</span>
                      </button>

                      <button
                        type="button"
                        disabled={busyUid === card.uid}
                        onClick={() => void handleSwipeAction(card, 'like')}
                        className="min-h-[48px] px-6 rounded-xl theme-accent-btn text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-sm"
                      >
                        <Heart className="w-5 h-5" />
                        <span>אהבתי · התאמה</span>
                      </button>

                      <button
                        type="button"
                        disabled={busyUid === card.uid}
                        onClick={() => void handleSwipeAction(card, 'super')}
                        title="סופר-התאמה מיידית"
                        className="min-h-[48px] px-4 rounded-xl theme-gold-btn text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
                      >
                        <Star className="w-4 h-4" />
                        <span>סופר</span>
                      </button>
                    </div>

                    <div className="text-center text-[11px] text-slate-500 dark:text-slate-400">
                      טיפ: אפשר לגרור את הכרטיס ימינה (התאמה) או שמאלה (דלג), או להשתמש בחצי המקלדת ← / →
                    </div>
                  </div>
                );
              })()
            )}
          </div>

          {/* Side Column: My Active Profile Setup + My Matches (5 columns on wide desktop) */}
          <aside className="lg:col-span-5 xl:col-span-4 space-y-4">
            {/* My Profile Card Summary */}
            <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar src={mySetup.avatarUrl} name={mySetup.displayName} size="md" />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-950 dark:text-white truncate">
                      {mySetup.displayName}, {mySetup.age}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {mySetup.city} · {GENDER_LABEL_HE[mySetup.gender]}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditorOpen(true)}
                  className="h-8 px-3 rounded-lg theme-accent-soft text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  ערוך
                </button>
              </div>

              <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 pt-2 border-t border-[#e2e5dc] dark:border-[#1c352c]">
                <div>
                  <span className="font-semibold text-slate-950 dark:text-white">מטרה: </span>
                  <span className="text-[#0f5e43] dark:text-emerald-400 font-semibold">
                    {mySetup.intent}
                  </span>
                </div>
                {mySetup.lookingFor && (
                  <div className="text-slate-600 dark:text-slate-400">{mySetup.lookingFor}</div>
                )}
                <div className="flex flex-wrap gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                  {mySetup.topics.map((t) => (
                    <span key={t}>#{t}</span>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Saved & Follow Alerts Retention Summary */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setViewMode('saved')}
                className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] hover:border-[#e2b35b] p-3.5 text-right space-y-1 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <BookmarkCheck className="w-4 h-4 text-amber-500" />
                  <span className="text-lg font-extrabold font-mono tabular-nums text-slate-950 dark:text-white">
                    {savedProfilesList.length}
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">פרופילים שמורים</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">סימניות והערות</div>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('alerts')}
                className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] hover:border-[#0f5e43] p-3.5 text-right space-y-1 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <BellRing className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
                  <span className="text-lg font-extrabold font-mono tabular-nums text-slate-950 dark:text-white">
                    {unreadAlertsCount > 0 ? unreadAlertsCount : followedProfilesList.length}
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">התראות מעקב</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {unreadAlertsCount > 0 ? `${unreadAlertsCount} חדשות` : `${followedProfilesList.length} במעקב`}
                </div>
              </button>
            </div>

            {/* My Matches & Friendly Connections */}
            <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                  התאמות וחיבורים שלי ({matchedProfilesList.length})
                </h3>
                {onOpenChatDrawer && matchedProfilesList.length > 0 && (
                  <button
                    type="button"
                    onClick={onOpenChatDrawer}
                    className="text-xs font-semibold text-[#0f5e43] dark:text-emerald-400 hover:underline"
                  >
                    פתח צ׳אט
                  </button>
                )}
              </div>

              {matchedProfilesList.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  עדיין אין התאמות — החלק ימינה או לחץ על ״חיבור חברי״ / ״אהבתי״ כדי להתחיל לשוחח ב-1-על-1.
                </p>
              ) : (
                <div className="divide-y divide-[#e2e5dc] dark:divide-[#1c352c]">
                  {matchedProfilesList.map((m) => (
                    <div
                      key={m.uid}
                      className="py-2.5 first:pt-0.5 last:pb-0.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserAvatar src={m.avatarUrl} name={m.displayName} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-950 dark:text-white truncate">
                            {m.displayName}, {m.datingAge}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {m.city} · {localFriendlyUids.has(m.uid) ? 'חיבור חברי' : m.datingIntent || 'התאמה'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentUid) {
                            onRequireLogin();
                            return;
                          }
                          void onStartDirectChat(
                            { uid: m.uid, displayName: m.displayName },
                            m.icebreaker || 'היי! כיף שהתחברנו כאן',
                          );
                        }}
                        className="h-8 px-3 rounded-lg theme-accent-btn text-[11px] font-semibold whitespace-nowrap shrink-0"
                      >
                        הודעה
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sister Dedicated Pathways */}
            {onNavigateSubsite && (
              <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 space-y-2">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  מסלולים ייעודיים נוספים:
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateSubsite('shlish')}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] hover:bg-[#eff3ee] dark:hover:bg-[#132922] text-right text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors"
                  >
                    שליש · היכרויות למגזר הדתי והמסורתי ←
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateSubsite('babylee')}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] hover:bg-[#eff3ee] dark:hover:bg-[#132922] text-right text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Baby className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
                    <span>בייבילי · הורות משותפת שקופה ←</span>
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      ) : viewMode === 'grid' ? (
        /* ── VIEW 2: WIDE RESPONSIVE PROFILE GRID (3-4 COLS ON DESKTOP) ── */
        visibleProfiles.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              אין כרגע פרופילים שמתאימים לסינון שבחרת
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-4 py-2 rounded-xl theme-accent-btn text-xs font-bold"
            >
              אפס את כל הסינונים
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
            {visibleProfiles.map((profile) => {
              const dist = distanceBetweenCitiesKm(mySetup.city || detectedCity, profile.city);
              const isMatched = allMatchesSet.has(profile.uid);
              const matchPct = computeMatchPct(profile, dist);

              return (
                <article
                  key={profile.uid}
                  className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] overflow-hidden flex flex-col justify-between shadow-2xs"
                >
                  <div>
                    <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-900 overflow-hidden">
                      <ResilientMedia
                        src={profile.avatarUrl}
                        alt={profile.displayName}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-end justify-between p-4 gap-2">
                        <div className="text-white min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-lg font-bold leading-tight truncate">
                              {profile.displayName}
                              {profile.datingAge ? `, ${profile.datingAge}` : ''}
                            </h3>
                            {profile.verified && (
                              <BadgeCheck className="w-4 h-4 text-sky-300 shrink-0" />
                            )}
                          </div>
                          <div className="text-xs text-white/90 flex items-center gap-1.5 mt-0.5 flex-wrap">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span>{profile.city}</span>
                            {dist !== null && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  {dist === 0 ? 'באותה עיר' : `${dist} ק״מ`}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="text-xs font-mono font-bold tabular-nums text-[#e2b35b] shrink-0">
                          {matchPct}%
                        </div>
                      </div>
                    </div>

                    <div className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 font-semibold text-[#0f5e43] dark:text-emerald-300 truncate">
                          {profile.datingIntent || 'חברות ודייטים'}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {profile.gender && profile.gender !== 'unspecified' && (
                            <span className="text-slate-500 dark:text-slate-400 ml-0.5">
                              {GENDER_LABEL_HE[profile.gender]}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleBookmarkProfile(profile)}
                            title={bookmarkedUidsSet.has(profile.uid) ? 'הסר מהשמורים' : 'שמור בסימניות'}
                            aria-label={bookmarkedUidsSet.has(profile.uid) ? 'הסר מהשמורים' : 'שמור בסימניות'}
                            aria-pressed={bookmarkedUidsSet.has(profile.uid)}
                            className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${
                              bookmarkedUidsSet.has(profile.uid)
                                ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-300'
                                : 'text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                            }`}
                          >
                            {bookmarkedUidsSet.has(profile.uid) ? (
                              <BookmarkCheck className="w-3.5 h-3.5" />
                            ) : (
                              <Bookmark className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleFollowAlert(profile)}
                            title={followedUidsSet.has(profile.uid) ? 'בטל מעקב' : 'הפעל התראת מעקב'}
                            aria-label={followedUidsSet.has(profile.uid) ? 'בטל מעקב' : 'הפעל התראת מעקב'}
                            aria-pressed={followedUidsSet.has(profile.uid)}
                            className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${
                              followedUidsSet.has(profile.uid)
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-[#0f5e43] dark:text-emerald-300'
                                : 'text-slate-400 hover:text-[#0f5e43] hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                            }`}
                          >
                            {followedUidsSet.has(profile.uid) ? (
                              <BellRing className="w-3.5 h-3.5" />
                            ) : (
                              <Bell className="w-3.5 h-3.5" />
                            )}
                          </button>
                          {onReportProfile && (
                            <button
                              type="button"
                              onClick={() => onReportProfile(profile)}
                              title="דווח או חסום פרופיל"
                              aria-label="דווח או חסום פרופיל"
                              className="w-7 h-7 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center transition-colors"
                            >
                              <Flag className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed line-clamp-3">
                        {profile.bio}
                      </p>

                      <div className="flex flex-wrap gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                        {profile.topics.slice(0, 5).map((t) => (
                          <span key={t}>#{t}</span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-2 border-t border-[#e2e5dc] dark:border-[#1c352c] flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSwipeAction(profile, 'pass')}
                      className="h-9 px-3 rounded-xl bg-[#f4f3ec] dark:bg-[#132922] text-slate-600 dark:text-slate-300 text-xs font-semibold hover:text-rose-600"
                    >
                      דלג
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSwipeAction(profile, 'friendly')}
                      className="h-9 px-3 rounded-xl theme-accent-soft text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Handshake className="w-3.5 h-3.5" />
                      <span>חברות</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isMatched) {
                          if (!currentUid) {
                            onRequireLogin();
                            return;
                          }
                          void onStartDirectChat(
                            { uid: profile.uid, displayName: profile.displayName },
                            profile.icebreaker || 'היי!',
                          );
                        } else {
                          void handleSwipeAction(profile, 'like');
                        }
                      }}
                      className="flex-1 h-9 px-3 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      {isMatched ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>שלח הודעה</span>
                        </>
                      ) : (
                        <>
                          <Heart className="w-3.5 h-3.5" />
                          <span>התאמה</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : viewMode === 'matches' ? (
        <section className="space-y-4">
          {matchedProfilesList.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-10 text-center space-y-3">
              <Heart className="w-10 h-10 mx-auto text-rose-400" />
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                עדיין אין התאמות הדדיות — בוא/י נתחיל להחליק!
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                כל החלקה ימינה או לחיצה על ״חברות״ פותחת חיבור והודעת היכרות חיה.
              </p>
              <button
                type="button"
                onClick={() => setViewMode('swipe')}
                className="px-5 py-2.5 rounded-xl theme-accent-btn text-xs font-bold"
              >
                חזור לסוויפ והתאמות
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {matchedProfilesList.map((profile) => (
                <article
                  key={`match-${profile.uid}`}
                  className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2b35b]/45 overflow-hidden shadow-sm flex flex-col justify-between p-4 gap-3"
                >
                  <div className="flex items-start gap-3">
                    <UserAvatar src={profile.avatarUrl} name={profile.displayName} size="lg" />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                            {profile.displayName}, {profile.datingAge || 26}
                          </h3>
                          {profile.verified && <BadgeCheck className="w-4 h-4 text-sky-500 shrink-0" />}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleBookmarkProfile(profile)}
                            aria-label="שמור התאמה"
                            className={`w-7 h-7 rounded-md flex items-center justify-center ${
                              bookmarkedUidsSet.has(profile.uid)
                                ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-600'
                                : 'text-slate-400 hover:text-amber-600'
                            }`}
                          >
                            {bookmarkedUidsSet.has(profile.uid) ? (
                              <BookmarkCheck className="w-3.5 h-3.5" />
                            ) : (
                              <Bookmark className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleFollowAlert(profile)}
                            aria-label="הפעל התראה"
                            className={`w-7 h-7 rounded-md flex items-center justify-center ${
                              followedUidsSet.has(profile.uid)
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-[#0f5e43] dark:text-emerald-300'
                                : 'text-slate-400 hover:text-[#0f5e43]'
                            }`}
                          >
                            {followedUidsSet.has(profile.uid) ? (
                              <BellRing className="w-3.5 h-3.5" />
                            ) : (
                              <Bell className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {profile.city} · {profile.datingIntent || 'חברות ודייטים'}
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2 pt-1">
                        {profile.icebreaker || profile.bio}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-[#e2e5dc] dark:border-[#1c352c]">
                    <button
                      type="button"
                      onClick={() => {
                        if (!currentUid && !isSimulatedProfileUid(profile.uid)) {
                          onRequireLogin();
                          return;
                        }
                        void onStartDirectChat(
                          { uid: profile.uid, displayName: profile.displayName },
                          profile.icebreaker || `היי ${profile.displayName.split(' ')[0]}! שמח/ה שהתאמנו ✨`,
                        );
                      }}
                      className="flex-1 h-9 px-3 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>פתח צ׳אט אישי</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : viewMode === 'saved' ? (
        /* ── VIEW 4: SAVED PROFILES & BOOKMARKS WITH PRIVATE NOTES ── */
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
                <BookmarkCheck className="w-5 h-5 text-amber-500" />
                <span>פרופילים שמורים וסימניות ({savedProfilesList.length})</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                שמור/י פרופילים מעניינים, הוסף/י הערה פרטית וחזור/י אליהם בכל רגע.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setViewMode('swipe')}
              className="h-9 px-3.5 rounded-xl bg-[#f4f3ec] dark:bg-[#132922] text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              חזור לסוויפ
            </button>
          </div>

          {savedProfilesList.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-10 text-center space-y-3">
              <Bookmark className="w-10 h-10 mx-auto text-amber-400" />
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                עדיין לא שמרת פרופילים בסימניות
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                לחץ/י על סמל הסימנייה בכל כרטיס בסוויפ או ברשת כדי לשמור אותו כאן עם הערה אישית.
              </p>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className="px-5 py-2.5 rounded-xl theme-accent-btn text-xs font-bold"
              >
                גלה פרופילים ברשת
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {savedProfilesList.map((profile) => {
                const bookmark = socialState.bookmarks[profile.uid];
                const isEditingNote = editingNoteUid === profile.uid;
                return (
                  <article
                    key={`saved-${profile.uid}`}
                    className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-amber-300/50 dark:border-amber-700/40 p-4 flex flex-col justify-between gap-3 shadow-xs"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start gap-3">
                        <UserAvatar src={profile.avatarUrl} name={profile.displayName} size="lg" />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1 min-w-0">
                              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                                {profile.displayName}, {profile.datingAge || 26}
                              </h3>
                              {profile.verified && <BadgeCheck className="w-4 h-4 text-sky-500 shrink-0" />}
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleBookmarkProfile(profile)}
                              title="הסר מהשמורים"
                              aria-label="הסר מהשמורים"
                              className="w-7 h-7 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                            <span>{profile.city}</span>
                            <span>·</span>
                            <span>{bookmark ? formatSavedRelativeHe(bookmark.savedAt) : 'שמור'}</span>
                          </div>
                          {profile.isOnline && (
                            <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              מחובר/ת עכשיו
                            </div>
                          )}
                        </div>
                      </div>

                      {isEditingNote ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            saveBookmarkNote(profile.uid, noteDraft);
                          }}
                          className="space-y-2"
                        >
                          <input
                            type="text"
                            maxLength={140}
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="הערה פרטית (לדוגמה: אוהבת טיולים וקפה — לכתוב הערב)"
                            className="w-full h-9 px-3 rounded-lg bg-[#f8f7f2] dark:bg-[#0a1915] border border-[#e2e5dc] dark:border-[#1c352c] text-xs text-slate-900 dark:text-slate-100"
                          />
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNoteUid(null);
                                setNoteDraft('');
                              }}
                              className="h-7 px-2.5 rounded-lg text-[11px] font-semibold text-slate-500 hover:bg-[#f4f3ec] dark:hover:bg-[#132922]"
                            >
                              ביטול
                            </button>
                            <button
                              type="submit"
                              className="h-7 px-3 rounded-lg theme-accent-btn text-[11px] font-bold"
                            >
                              שמור הערה
                            </button>
                          </div>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteUid(profile.uid);
                            setNoteDraft(bookmark?.note || '');
                          }}
                          className="w-full text-right rounded-xl bg-[#f8f7f2] dark:bg-[#0a1915] border border-dashed border-[#d8dcd1] dark:border-[#1f3c32] px-3 py-2 text-xs text-slate-600 dark:text-slate-300 hover:border-[#0f5e43] flex items-start gap-1.5 transition-colors"
                        >
                          <StickyNote className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                          <span className="truncate">
                            {bookmark?.note ? bookmark.note : 'הוסף הערה פרטית על פרופיל זה...'}
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#e2e5dc] dark:border-[#1c352c]">
                      <button
                        type="button"
                        onClick={() => toggleFollowAlert(profile)}
                        className={`h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                          followedUidsSet.has(profile.uid)
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-[#0f5e43] dark:text-emerald-300'
                            : 'bg-[#f4f3ec] dark:bg-[#132922] text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {followedUidsSet.has(profile.uid) ? (
                          <BellRing className="w-3.5 h-3.5" />
                        ) : (
                          <Bell className="w-3.5 h-3.5" />
                        )}
                        <span>{followedUidsSet.has(profile.uid) ? 'במעקב' : 'התראת מעקב'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentUid && !isSimulatedProfileUid(profile.uid)) {
                            onRequireLogin();
                            return;
                          }
                          void onStartDirectChat(
                            { uid: profile.uid, displayName: profile.displayName },
                            profile.icebreaker || `היי ${profile.displayName.split(' ')[0]}!`,
                          );
                        }}
                        className="flex-1 h-9 px-3 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>הודעה</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* ── VIEW 5: FOLLOW ALERTS & WATCHLIST ── */
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
                <BellRing className="w-5 h-5 text-[#0f5e43] dark:text-emerald-400" />
                <span>התראות מעקב ורשימת עוקבים ({followedProfilesList.length})</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                עקוב/י אחרי פרופילים מועדפים וקבל/י התראה כשמתחברים או כשיש פתיח שיחה חדש.
              </p>
            </div>
            {unreadAlertsCount > 0 && (
              <button
                type="button"
                onClick={markAllAlertsRead}
                className="h-9 px-3.5 rounded-xl theme-accent-soft text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>סמן הכל כנקרא ({unreadAlertsCount})</span>
              </button>
            )}
          </div>

          {socialState.alerts.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] divide-y divide-[#e2e5dc] dark:divide-[#1c352c] overflow-hidden">
              {socialState.alerts.slice(0, 8).map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3.5 flex items-center justify-between gap-3 ${
                    alert.read ? '' : 'bg-emerald-50/70 dark:bg-emerald-950/25'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar src={alert.avatarUrl} name={alert.displayName} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                        {!alert.read && (
                          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 ml-1.5 align-middle" />
                        )}
                        {alert.messageHe}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {formatSavedRelativeHe(alert.createdAt)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (!currentUid && !isSimulatedProfileUid(alert.uid)) {
                          onRequireLogin();
                          return;
                        }
                        void onStartDirectChat({ uid: alert.uid, displayName: alert.displayName });
                      }}
                      className="h-8 px-2.5 rounded-lg theme-accent-btn text-[11px] font-bold whitespace-nowrap"
                    >
                      שיחה
                    </button>
                    <button
                      type="button"
                      onClick={() => dismissAlert(alert.id)}
                      aria-label="הסר התראה"
                      className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white flex items-center justify-center"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {followedProfilesList.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-10 text-center space-y-3">
              <Bell className="w-10 h-10 mx-auto text-[#0f5e43] dark:text-emerald-400" />
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                עדיין לא הפעלת התראות מעקב
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                לחץ/י על סמל הפעמון בכרטיסי הסוויפ, הרשת או ההתאמות כדי לקבל התראה מיידית כשהם מחוברים.
              </p>
              <button
                type="button"
                onClick={() => setViewMode('swipe')}
                className="px-5 py-2.5 rounded-xl theme-accent-btn text-xs font-bold"
              >
                חזור לסוויפ ובחר מעקב
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {followedProfilesList.map((profile) => (
                <article
                  key={`follow-${profile.uid}`}
                  className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <UserAvatar src={profile.avatarUrl} name={profile.displayName} size="md" />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                          {profile.displayName}, {profile.datingAge || 26}
                        </h3>
                        {profile.verified && <BadgeCheck className="w-4 h-4 text-sky-500 shrink-0" />}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {profile.city} · {profile.isOnline ? 'מחובר/ת עכשיו' : 'לא מחובר/ת כרגע'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-[#e2e5dc] dark:border-[#1c352c]">
                    <button
                      type="button"
                      onClick={() => toggleFollowAlert(profile)}
                      className="h-9 px-3 rounded-xl bg-[#f4f3ec] dark:bg-[#132922] text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 hover:text-rose-600"
                    >
                      <BellOff className="w-3.5 h-3.5" />
                      <span>הפסק מעקב</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!currentUid && !isSimulatedProfileUid(profile.uid)) {
                          onRequireLogin();
                          return;
                        }
                        void onStartDirectChat(
                          { uid: profile.uid, displayName: profile.displayName },
                          profile.icebreaker || `היי ${profile.displayName.split(' ')[0]}!`,
                        );
                      }}
                      className="flex-1 h-9 px-3 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>פתח צ׳אט</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Active Instagram Grid Showcase Strip (controlled independently by user privacy toggle) */}
      {igProfile.showInstagramGrid && igProfile.gridPhotos.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-rose-200/80 dark:border-rose-500/25 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
              <Instagram className="w-4 h-4 text-rose-500" />
              <span>
                גריד האינסטגרם שלך בפרופיל ההיכרויות
                {igProfile.instagramHandle ? ` · @${igProfile.instagramHandle}` : ''}
                {igProfile.hideHandleUntilMatch && igProfile.instagramHandle ? ' · נחשף לאחר התאמה 🔒' : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIgBuilderOpen(true)}
              className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline"
            >
              ערוך גריד ופרטיות
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {igProfile.gridPhotos.map((src, i) => (
              <div
                key={`${src}-${i}`}
                className="aspect-square rounded-xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-800"
              >
                <img
                  src={resolveLocalImageSrc(src)}
                  alt={`תמונת פרופיל ${i + 1}`}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <InstagramDatingBuilderModal
        open={igBuilderOpen}
        cityHe={mySetup.city || detectedCity || 'תל אביב-יפו'}
        displayName={mySetup.displayName || myProfile?.displayName || 'את/ה'}
        age={mySetup.age || myProfile?.datingAge || 27}
        initialHandle={igProfile.instagramHandle}
        initialShowGrid={igProfile.showInstagramGrid}
        initialHideHandleUntilMatch={igProfile.hideHandleUntilMatch ?? true}
        initialGridPhotos={igProfile.gridPhotos}
        onClose={() => setIgBuilderOpen(false)}
        onApply={(res: InstagramDatingResult) => {
          const nextIg = {
            instagramHandle: res.instagramHandle,
            showInstagramGrid: res.showInstagramGrid,
            hideHandleUntilMatch: res.hideHandleUntilMatch,
            gridPhotos: res.gridPhotos,
          };
          setIgProfile(nextIg);
          try {
            window.localStorage.setItem('chatfxp_dating_ig_grid_v1', JSON.stringify(nextIg));
          } catch {
            // ignore
          }
          setMySetup((prev) => ({
            ...prev,
            bio: res.bioHe || prev.bio,
            icebreaker: res.icebreakerHe || prev.icebreaker,
            topics: res.suggestedInterests.length > 0 ? res.suggestedInterests : prev.topics,
            active: true,
          }));
          setEditorOpen(true);
        }}
      />
    </div>
  );
}
