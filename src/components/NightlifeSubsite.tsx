import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  AlertCircle,
  Bell,
  BellRing,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Coffee,
  Disc3,
  Flame,
  Globe,
  Headphones,
  Heart,
  ImagePlus,
  LocateFixed,
  MapPin,
  Maximize2,
  MessageCircle,
  Music2,
  Navigation,
  PartyPopper,
  Plane,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  SendHorizontal,
  Shirt,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Users,
  Wine,
  X,
} from 'lucide-react';
import { useLocationContext } from '../contexts/LocationContext';
import { SYSTEM_SIMULATED_PROFILES_50 } from '../data/systemProfiles50';
import {
  NIGHTLIFE_CLUBS_CATALOG,
  type NightlifeClubOption,
} from '../data/newSubsitesSeed';
import {
  NIGHTLIFE_CITY_FILTERS,
  NIGHTLIFE_DAY_FILTERS,
  getSpotExtraMeta,
  matchesNightlifeCity,
  matchesNightlifeDay,
  type NightlifeDayFilter,
} from '../data/nightlifeHubData';
import {
  FALLBACK_TONIGHT_SPOTS,
  fetchNightlifeTonight,
  formatDistanceHe,
  type NightlifeTonightCategory,
  type NightlifeTonightSpot,
} from '../lib/nightlifeTonightClient';
import { GENERATED_ASSETS, type PortalPost, type PostComment, type PublicProfile } from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { lazyWithRetry } from '../utils/lazyWithRetry';
import {
  compressImageFileToDataUrl,
  resolveLocalImageSrc,
  saveLocalPhoto,
} from '../utils/richContent';
import { parseZeroApiMediaUrl, requestDockPlayback } from '../utils/zeroApiMedia';
import {
  FM_1075_MEGAMIX_ITEM,
  requestExternalLineupPlayback,
} from '../utils/megamixLineup';
import { ResilientMedia, UserAvatar } from './PortalLogo';
import { GifPickerPopover, LazyGifQuickBar, RichContentRenderer } from './RichContentTools';
import { NightlifeCardsSkeleton, NightlifeRetryCard } from './nightlife/NightlifeResilienceUI';
import {
  loadMyNightlifeCardPrefs,
  saveMyNightlifeCardPrefs,
  type MyNightlifeCardPrefs,
} from './nightlife/nightlifeCardPrefs';
import {
  NightlifeCardInteractions,
  NightlifeDatingSceneTab,
  NightlifeDrinksTab,
  NightlifeFashionTab,
  NightlifeMusicRavesTab,
  type NightlifeInteractionHandlers,
  type NightlifeLocalComment,
} from './nightlife/NightlifeHubTabs';

const NightlifeProfileCardDeck = lazyWithRetry(
  () => import('./nightlife/NightlifeProfileCardDeck'),
  'nightlife-profile-deck',
);
const GlobalCityNightlifeGuides = lazyWithRetry(
  () => import('./nightlife/GlobalCityNightlifeGuides'),
  'nightlife-city-guides',
);

export type NightlifeHubTab = 'hot' | 'music' | 'drinks' | 'dating' | 'fashion' | 'live';

interface NightlifeSubsiteProps {
  posts: PortalPost[];
  commentsByPost: Record<string, PostComment[]>;
  currentUserUid: string | null;
  currentUserProfile?: PublicProfile | null;
  searchQuery: string;
  onRequestAuth: () => void;
  onStartDirectChat?: (targetUid: string, targetName: string, prompt?: string) => void;
  onOpenProfilePeek?: (profile: PublicProfile) => void;
  onOpenDating?: () => void;
  onOpenLiveChat?: () => void;
  onCreatePost: (payload: {
    subsite: 'nightlife';
    category: string;
    title: string;
    body: string;
    city: string;
    price: number;
    imageUrl: string;
    isAnonymous: boolean;
    pollOptions: string[];
  }) => Promise<void>;
  onDeletePost: (postId: string) => Promise<void>;
  onLikePost: (postId: string) => Promise<void>;
  onAddComment: (postId: string, body: string, isAnonymous: boolean) => Promise<void>;
}

type HotCategoryFilter =
  | 'all'
  | 'parties'
  | 'dancebars'
  | 'cafes'
  | 'thailand'
  | 'saved'
  | 'reminders';

interface SavedNightlifeReminder {
  createdAt: string;
  scheduleHe: string;
  venueName: string;
}

interface LocalPulseEntry {
  id: string;
  authorName: string;
  authorAvatar: string;
  cityHe: string;
  venueHe: string;
  text: string;
  createdAtMs: number;
}

const NIGHTLIFE_RSVP_KEY = 'chatfxp_nightlife_rsvp_v1';
const NIGHTLIFE_SAVED_KEY = 'chatfxp_nightlife_saved_v1';
const NIGHTLIFE_REMINDERS_KEY = 'chatfxp_nightlife_reminders_v1';
const NIGHTLIFE_HUB_LIKES_KEY = 'chatfxp_nightlife_hub_likes_v1';
const NIGHTLIFE_HUB_SAVED_KEY = 'chatfxp_nightlife_hub_saved_v1';
const NIGHTLIFE_HUB_COMMENTS_KEY = 'chatfxp_nightlife_hub_comments_v1';
const NIGHTLIFE_LOCAL_PULSES_KEY = 'chatfxp_nightlife_local_pulses_v1';

const DYNAMIC_CATEGORIES: ReadonlySet<HotCategoryFilter> = new Set([
  'all',
  'parties',
  'dancebars',
  'cafes',
  'thailand',
]);

function loadJsonValue<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function getSpotAttendees(spotId: string): PublicProfile[] {
  const pool = SYSTEM_SIMULATED_PROFILES_50;
  if (pool.length === 0) return [];
  let hash = 0;
  for (let i = 0; i < spotId.length; i++) {
    hash = (hash * 31 + spotId.charCodeAt(i)) >>> 0;
  }
  const picks: PublicProfile[] = [];
  for (let i = 0; i < 4; i++) {
    const idx = (hash + i * 7) % pool.length;
    const candidate = pool[idx];
    if (candidate && !picks.some((p) => p.uid === candidate.uid)) {
      picks.push(candidate);
    }
  }
  return picks;
}

function formatPulseTime(ms: number): string {
  const diffMin = Math.max(0, Math.round((Date.now() - ms) / 60_000));
  if (diffMin < 1) return 'עכשיו';
  if (diffMin < 60) return `לפני ${diffMin} דק׳`;
  const h = Math.floor(diffMin / 60);
  if (h < 24) return `לפני ${h} שע׳`;
  return `לפני ${Math.floor(h / 24)} ימים`;
}

function detectInitialCityFilter(rawCity?: string): string {
  if (!rawCity) return 'all';
  const normalized = rawCity.toLowerCase();
  for (const option of NIGHTLIFE_CITY_FILTERS) {
    if (option.id === 'all') continue;
    if (option.matchTokens.some((tok) => normalized.includes(tok.toLowerCase()))) {
      return option.id;
    }
  }
  return 'all';
}

export function NightlifeSubsite({
  posts,
  commentsByPost,
  currentUserUid,
  currentUserProfile = null,
  searchQuery,
  onRequestAuth,
  onStartDirectChat,
  onOpenProfilePeek,
  onOpenDating,
  onOpenLiveChat,
  onCreatePost,
  onDeletePost,
  onLikePost,
  onAddComment,
}: NightlifeSubsiteProps) {
  const { location: globalLocation } = useLocationContext();
  const [activeTab, setActiveTab] = useState<NightlifeHubTab>('hot');
  const [cityFilter, setCityFilter] = useState<string>(() =>
    detectInitialCityFilter(globalLocation.city || globalLocation.displayLabel),
  );
  const [dayFilter, setDayFilter] = useState<NightlifeDayFilter>('tonight');
  const [hotCategory, setHotCategory] = useState<HotCategoryFilter>('all');
  const [onlyGoing, setOnlyGoing] = useState(false);

  // Lazy secondary tools nested cleanly inside Tab 1 ("חם הלילה")
  const [showProfileDeck, setShowProfileDeck] = useState(false);
  const [showCityGuides, setShowCityGuides] = useState(false);
  const [guideFocusCity, setGuideFocusCity] = useState<string | undefined>(undefined);
  const [myCardPrefs, setMyCardPrefs] = useState<MyNightlifeCardPrefs>(() =>
    loadMyNightlifeCardPrefs(
      globalLocation.displayLabel || globalLocation.city || 'תל אביב-יפו',
      globalLocation.country || 'ישראל',
    ),
  );

  // API & fallback tonight spots state
  const [tonightSpots, setTonightSpots] = useState<NightlifeTonightSpot[]>(() => FALLBACK_TONIGHT_SPOTS);
  const [detectedCityHe, setDetectedCityHe] = useState<string>(
    () => globalLocation.displayLabel || globalLocation.city || 'תל אביב-יפו',
  );
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsLocating, setGpsLocating] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Persisted interactions across all 6 tabs
  const [rsvpMap, setRsvpMap] = useState<Record<string, boolean>>(() =>
    loadJsonValue<Record<string, boolean>>(NIGHTLIFE_RSVP_KEY, {}),
  );
  const [savedSpots, setSavedSpots] = useState<Record<string, string>>(() =>
    loadJsonValue<Record<string, string>>(NIGHTLIFE_SAVED_KEY, {}),
  );
  const [reminders, setReminders] = useState<Record<string, SavedNightlifeReminder>>(() =>
    loadJsonValue<Record<string, SavedNightlifeReminder>>(NIGHTLIFE_REMINDERS_KEY, {}),
  );
  const [hubLikesMap, setHubLikesMap] = useState<Record<string, boolean>>(() =>
    loadJsonValue<Record<string, boolean>>(NIGHTLIFE_HUB_LIKES_KEY, {}),
  );
  const [hubSavedMap, setHubSavedMap] = useState<Record<string, boolean>>(() =>
    loadJsonValue<Record<string, boolean>>(NIGHTLIFE_HUB_SAVED_KEY, {}),
  );
  const [hubCommentsMap, setHubCommentsMap] = useState<Record<string, NightlifeLocalComment[]>>(() =>
    loadJsonValue<Record<string, NightlifeLocalComment[]>>(NIGHTLIFE_HUB_COMMENTS_KEY, {}),
  );
  const [localPulses, setLocalPulses] = useState<LocalPulseEntry[]>(() =>
    loadJsonValue<LocalPulseEntry[]>(NIGHTLIFE_LOCAL_PULSES_KEY, []),
  );

  // Inline Live Pulse composer (Tab 6) + full photo/gallery composer
  const [quickPulseText, setQuickPulseText] = useState('');
  const [quickPulseVenue, setQuickPulseVenue] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [clubQuery, setClubQuery] = useState('');
  const [selectedClub, setSelectedClub] = useState<NightlifeClubOption | null>(null);
  const [showClubDropdown, setShowClubDropdown] = useState(false);
  const [venueKind, setVenueKind] = useState<
    'מסיבה / מועדון' | 'דאנסבר / גג' | 'בר / בית קפה' | 'גלריית לילה'
  >('מסיבה / מועדון');
  const [musicLineup, setMusicLineup] = useState('');
  const [shootTitle, setShootTitle] = useState('');
  const [shootNotes, setShootNotes] = useState('');
  const [uploadedTokens, setUploadedTokens] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Community post replies + lightbox
  const [lightboxItem, setLightboxItem] = useState<{ src: string; title: string; club: string } | null>(
    null,
  );
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [failedReplies, setFailedReplies] = useState<Record<string, string>>({});
  const [gifOpenForPost, setGifOpenForPost] = useState<string | null>(null);

  // Inline toast
  const [toastHe, setToastHe] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const currentUserName = currentUserProfile?.displayName || 'אורח/ת ב-chatfxp';
  const currentUserAvatar = currentUserProfile?.avatarUrl || '';

  const showToast = (msg: string) => {
    setToastHe(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastHe(null), 2600);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const nextCity = globalLocation.displayLabel || globalLocation.city;
    if (nextCity) setDetectedCityHe(nextCity);
  }, [globalLocation.displayLabel, globalLocation.city]);

  useEffect(() => {
    try {
      window.localStorage.setItem(NIGHTLIFE_RSVP_KEY, JSON.stringify(rsvpMap));
    } catch {
      // ignore storage quota
    }
  }, [rsvpMap]);

  useEffect(() => {
    try {
      window.localStorage.setItem(NIGHTLIFE_SAVED_KEY, JSON.stringify(savedSpots));
    } catch {
      // ignore storage quota
    }
  }, [savedSpots]);

  useEffect(() => {
    try {
      window.localStorage.setItem(NIGHTLIFE_REMINDERS_KEY, JSON.stringify(reminders));
    } catch {
      // ignore storage quota
    }
  }, [reminders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(NIGHTLIFE_HUB_LIKES_KEY, JSON.stringify(hubLikesMap));
    } catch {
      // ignore storage quota
    }
  }, [hubLikesMap]);

  useEffect(() => {
    try {
      window.localStorage.setItem(NIGHTLIFE_HUB_SAVED_KEY, JSON.stringify(hubSavedMap));
    } catch {
      // ignore storage quota
    }
  }, [hubSavedMap]);

  useEffect(() => {
    try {
      window.localStorage.setItem(NIGHTLIFE_HUB_COMMENTS_KEY, JSON.stringify(hubCommentsMap));
    } catch {
      // ignore storage quota
    }
  }, [hubCommentsMap]);

  useEffect(() => {
    try {
      window.localStorage.setItem(NIGHTLIFE_LOCAL_PULSES_KEY, JSON.stringify(localPulses.slice(0, 30)));
    } catch {
      // ignore storage quota
    }
  }, [localPulses]);

  // Fetch trending venues when Tab 1 ("חם הלילה") is active
  useEffect(() => {
    if (activeTab !== 'hot') return;
    if (!DYNAMIC_CATEGORIES.has(hotCategory)) return;

    const category = hotCategory as NightlifeTonightCategory;
    const apiCity = cityFilter === 'all' || cityFilter === 'חו״ל' ? 'הכל' : cityFilter;
    const controller = new AbortController();
    let active = true;

    setLoadError(null);
    setIsRefreshing(true);

    void fetchNightlifeTonight({
      category,
      city: apiCity,
      lat: gpsCoords?.lat,
      lng: gpsCoords?.lng,
      signal: controller.signal,
    })
      .then((result) => {
        if (!active) return;
        setTonightSpots(result.spots.length > 0 ? result.spots : FALLBACK_TONIGHT_SPOTS);
        if (result.detectedCityHe) setDetectedCityHe(result.detectedCityHe);
      })
      .catch((err) => {
        if (!active || (err instanceof DOMException && err.name === 'AbortError')) return;
        // Keep fallback spots visible and surface a compact retry banner
        setLoadError('מוצגים המקומות השמורים — לא הצלחנו לעדכן כרגע מהשרת.');
      })
      .finally(() => {
        if (active) setIsRefreshing(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [activeTab, hotCategory, cityFilter, gpsCoords, refreshNonce]);

  const handleUpdateMyCard = (next: MyNightlifeCardPrefs) => {
    setMyCardPrefs(next);
    saveMyNightlifeCardPrefs(next);
  };

  const interactions: NightlifeInteractionHandlers = useMemo(
    () => ({
      likesMap: hubLikesMap,
      savedMap: hubSavedMap,
      commentsMap: hubCommentsMap,
      currentUserName,
      currentUserAvatar,
      onToggleLike: (id: string) => {
        setHubLikesMap((prev) => ({ ...prev, [id]: !prev[id] }));
      },
      onToggleSave: (id: string) => {
        setHubSavedMap((prev) => {
          const nextVal = !prev[id];
          showToast(nextVal ? 'נשמר במועדפים שלך' : 'הוסר מהשמורים');
          return { ...prev, [id]: nextVal };
        });
      },
      onAddComment: (id: string, text: string) => {
        const entry: NightlifeLocalComment = {
          id: `nlc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          authorName: currentUserName,
          authorAvatar: currentUserAvatar,
          text,
          createdAtMs: Date.now(),
        };
        setHubCommentsMap((prev) => ({
          ...prev,
          [id]: [...(prev[id] || []), entry],
        }));
        showToast('התגובה נוספה');
      },
    }),
    [hubLikesMap, hubSavedMap, hubCommentsMap, currentUserName, currentUserAvatar],
  );

  const toggleRsvp = (spotId: string) => {
    setRsvpMap((prev) => {
      const nextGoing = !prev[spotId];
      showToast(nextGoing ? 'נרשמת לאירוע! הוא שמור ברשימה שלך' : 'הרשמה לאירוע בוטלה');
      return { ...prev, [spotId]: nextGoing };
    });
  };

  const toggleSaveSpot = (spot: NightlifeTonightSpot) => {
    setSavedSpots((prev) => {
      const next = { ...prev };
      if (next[spot.id]) {
        delete next[spot.id];
        showToast(`הוסר מהשמורים: ${spot.venueName}`);
      } else {
        next[spot.id] = new Date().toISOString();
        showToast(`נשמר במועדפים: ${spot.venueName}`);
      }
      return next;
    });
  };

  const toggleReminder = (spot: NightlifeTonightSpot) => {
    setReminders((prev) => {
      const next = { ...prev };
      if (next[spot.id]) {
        delete next[spot.id];
        showToast(`תזכורת בוטלה עבור ${spot.venueName}`);
      } else {
        next[spot.id] = {
          createdAt: new Date().toISOString(),
          scheduleHe: spot.scheduleHe,
          venueName: spot.venueName,
        };
        showToast(`תזכורת הופעלה ל-${spot.venueName} (${spot.scheduleHe})`);
      }
      return next;
    });
  };

  const handleRequestGpsNearby = () => {
    if (gpsCoords) {
      setGpsCoords(null);
      showToast('מיון לפי מיקום מדויק כובה');
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('הדפדפן לא תומך בשיתוף מיקום');
      return;
    }
    setGpsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLocating(false);
        setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setCityFilter('all');
        showToast('מציג מקומות קרובים אליך לפי מרחק');
      },
      () => {
        setGpsLocating(false);
        showToast('לא ניתן לאתר מיקום — אפשר לבחור עיר ידנית');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 120000 },
    );
  };

  const handleRefreshEvents = () => {
    setLoadError(null);
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setLoadError('אין חיבור לרשת כרגע — מוצגים הנתונים השמורים.');
      return;
    }
    setRefreshNonce((n) => n + 1);
    showToast('לוח הבילויים והליינים עודכן');
  };

  const resetHotFilters = () => {
    setHotCategory('all');
    setCityFilter('all');
    setDayFilter('tonight');
    setGpsCoords(null);
    setOnlyGoing(false);
  };

  const playNightlifeVibe = (url: string, label: string) => {
    const parsed = parseZeroApiMediaUrl(url);
    if (parsed) {
      requestDockPlayback(parsed, label);
      showToast(`נטען בנגן המאוחד: ${label}`);
    }
  };

  const play1075MegamixInDock = () => {
    requestExternalLineupPlayback(FM_1075_MEGAMIX_ITEM);
    showToast('מגה-מיקס 107.5 FM נפתח בנגן המאוחד');
  };

  const combinedSpotsCatalog = useMemo(() => {
    const byId = new Map<string, NightlifeTonightSpot>();
    for (const s of tonightSpots) byId.set(s.id, s);
    for (const s of FALLBACK_TONIGHT_SPOTS) {
      if (!byId.has(s.id)) byId.set(s.id, s);
    }
    return Array.from(byId.values());
  }, [tonightSpots]);

  const filteredHotSpots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const isSpecialList = hotCategory === 'saved' || hotCategory === 'reminders';
    const pool = isSpecialList ? combinedSpotsCatalog : tonightSpots;

    const strictMatches = pool.filter((spot) => {
      if (hotCategory === 'saved' && !savedSpots[spot.id]) return false;
      if (hotCategory === 'reminders' && !reminders[spot.id]) return false;
      if (onlyGoing && !rsvpMap[spot.id]) return false;
      if (!isSpecialList && !matchesNightlifeCity(cityFilter, spot.cityHe, spot.countryHe)) {
        return false;
      }
      const meta = getSpotExtraMeta(spot.id, spot.baseGoing);
      if (!isSpecialList && !matchesNightlifeDay(dayFilter, meta.days)) return false;
      if (q) {
        const hay = `${spot.titleHe} ${spot.venueName} ${spot.cityHe} ${spot.countryHe} ${spot.musicVibeHe} ${spot.descriptionHe}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });

    if (strictMatches.length > 0 || isSpecialList || onlyGoing) {
      return { list: strictMatches, fallbackUsed: false };
    }
    return { list: FALLBACK_TONIGHT_SPOTS.slice(0, 6), fallbackUsed: true };
  }, [
    tonightSpots,
    combinedSpotsCatalog,
    hotCategory,
    onlyGoing,
    cityFilter,
    dayFilter,
    searchQuery,
    savedSpots,
    reminders,
    rsvpMap,
  ]);

  const clubSuggestions = useMemo(() => {
    const q = clubQuery.trim().toLowerCase();
    if (!q) return NIGHTLIFE_CLUBS_CATALOG.slice(0, 10);
    return NIGHTLIFE_CLUBS_CATALOG.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.cityHe.toLowerCase().includes(q) ||
        c.countryHe.includes(q) ||
        c.vibeHe.toLowerCase().includes(q),
    ).slice(0, 10);
  }, [clubQuery]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (!matchesNightlifeCity(cityFilter, post.city || '', '')) return false;
      if (q) {
        const hay = `${post.title} ${post.body} ${post.city} ${post.category} ${post.authorName}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [posts, searchQuery, cityFilter]);

  const totalGoingTonight = useMemo(
    () =>
      tonightSpots.reduce(
        (sum, spot) => sum + spot.baseGoing + (rsvpMap[spot.id] ? 1 : 0),
        0,
      ),
    [tonightSpots, rsvpMap],
  );

  const savedCount = Object.keys(savedSpots).length;
  const remindersCount = Object.keys(reminders).length;

  const activeCityLabel = useMemo(() => {
    if (gpsCoords) return `${detectedCityHe} · קרוב אליי`;
    if (cityFilter === 'all') return detectedCityHe;
    return NIGHTLIFE_CITY_FILTERS.find((c) => c.id === cityFilter)?.labelHe || cityFilter;
  }, [gpsCoords, cityFilter, detectedCityHe]);

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const nextTokens: string[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await compressImageFileToDataUrl(file, 1100);
        const token = saveLocalPhoto(dataUrl);
        nextTokens.push(token);
      }
      setUploadedTokens((prev) => [...prev, ...nextTokens].slice(0, 5));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSelectClub = (club: NightlifeClubOption) => {
    setSelectedClub(club);
    setClubQuery(club.name);
    setShowClubDropdown(false);
    if (!shootTitle.trim()) {
      setShootTitle(`ערב בלתי נשכח ב-${club.name} · ${club.cityHe}`);
    }
  };

  const handleSubmitQuickPulse = async (e: FormEvent) => {
    e.preventDefault();
    const clean = quickPulseText.trim();
    if (!clean) return;
    const cityLabel =
      cityFilter === 'all'
        ? detectedCityHe
        : NIGHTLIFE_CITY_FILTERS.find((c) => c.id === cityFilter)?.labelHe || cityFilter;
    const venueLabel = quickPulseVenue.trim() || 'עדכון לייב מהרחבה';

    // Always render optimistically inside the Live Pulse list
    const optimistic: LocalPulseEntry = {
      id: `pulse-${Date.now()}`,
      authorName: currentUserName,
      authorAvatar: currentUserAvatar,
      cityHe: cityLabel,
      venueHe: venueLabel,
      text: clean.slice(0, 320),
      createdAtMs: Date.now(),
    };
    setLocalPulses((prev) => [optimistic, ...prev].slice(0, 30));
    setQuickPulseText('');
    setQuickPulseVenue('');
    showToast('העדכון שלך עלה לדופק הלילה!');

    if (currentUserUid) {
      try {
        await onCreatePost({
          subsite: 'nightlife',
          category: 'דופק לילה חי',
          title: quickPulseVenue.trim() ? `${quickPulseVenue.trim()} · ${cityLabel}` : `איפה אני הלילה · ${cityLabel}`,
          body: clean,
          city: cityLabel,
          price: 0,
          imageUrl: '',
          isAnonymous: false,
          pollOptions: [],
        });
      } catch {
        // Already shown locally so the user never loses their update
      }
    }
  };

  const handleSubmitShare = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUserUid) {
      onRequestAuth();
      return;
    }
    const clubName = selectedClub?.name || clubQuery.trim() || 'בילוי מומלץ';
    const clubCity = selectedClub?.cityHe || detectedCityHe || 'תל אביב-יפו';
    const clubCountry = selectedClub?.countryHe || 'ישראל';
    const finalTitle = shootTitle.trim() || `${venueKind} ב-${clubName} · ${clubCity}`;
    const coverImage = uploadedTokens[0] || GENERATED_ASSETS.nightlifeTlvClub;
    const extraPhotoLines = uploadedTokens.slice(1);

    const bodyLines = [
      `מקום: ${clubName} (${clubCity}, ${clubCountry})`,
      `סוג בילוי: ${venueKind}`,
      musicLineup.trim() ? `מוזיקה ווייב: ${musicLineup.trim()}` : '',
      '',
      shootNotes.trim() || 'אווירה מחשמלת, אנשים טובים ומוזיקה שעושה חשק להישאר עד הבוקר.',
      ...extraPhotoLines,
    ].filter(Boolean);

    setSubmitting(true);
    try {
      await onCreatePost({
        subsite: 'nightlife',
        category: `${venueKind} · ${clubCountry}`,
        title: finalTitle,
        body: bodyLines.join('\n'),
        city: clubCity,
        price: 0,
        imageUrl: coverImage,
        isAnonymous: false,
        pollOptions: [],
      });
      setShootTitle('');
      setShootNotes('');
      setMusicLineup('');
      setClubQuery('');
      setSelectedClub(null);
      setUploadedTokens([]);
      setComposerOpen(false);
      showToast('הפוסט והתמונות פורסמו למתחם!');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (postId: string, overrideText?: string) => {
    if (!currentUserUid) {
      onRequestAuth();
      return;
    }
    const text = (overrideText ?? replyDrafts[postId] ?? '').trim();
    if (!text) return;
    setFailedReplies((prev) => {
      const next = { ...prev };
      delete next[postId];
      return next;
    });
    try {
      await onAddComment(postId, text, false);
      setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
      setGifOpenForPost(null);
      showToast('התגובה פורסמה');
    } catch {
      setFailedReplies((prev) => ({ ...prev, [postId]: text }));
      showToast('שליחת התגובה נכשלה — לחץ לנסות שוב');
    }
  };

  const sixHubTabs: Array<{
    id: NightlifeHubTab;
    emoji: string;
    label: string;
    icon: typeof Flame;
  }> = [
    { id: 'hot', emoji: '🔥', label: 'חם הלילה', icon: Flame },
    { id: 'music', emoji: '🎧', label: 'DJ, היפ-הופ, R&B ורייבים', icon: Headphones },
    { id: 'drinks', emoji: '🍸', label: 'אלכוהול וקוקטיילים', icon: Wine },
    { id: 'dating', emoji: '💘', label: 'סצנת היכרויות', icon: Heart },
    { id: 'fashion', emoji: '👗', label: 'אופנה וקוד לבוש', icon: Shirt },
    { id: 'live', emoji: '💬', label: 'צ׳אט לייב', icon: MessageCircle },
  ];

  const hotCategoryChips: Array<{
    id: HotCategoryFilter;
    label: string;
    icon: typeof Sparkles;
    badge?: number;
  }> = [
    { id: 'all', label: 'הכל', icon: Sparkles },
    { id: 'parties', label: 'מסיבות ומועדונים', icon: PartyPopper },
    { id: 'dancebars', label: 'דאנסבארים וגגות', icon: Disc3 },
    { id: 'cafes', label: 'ברים ובתי קפה', icon: Coffee },
    { id: 'thailand', label: 'תאילנד וחו״ל', icon: Plane },
    { id: 'saved', label: 'שמורים', icon: Bookmark, badge: savedCount },
    { id: 'reminders', label: 'תזכורות', icon: Bell, badge: remindersCount },
  ];

  const crowdBadgeClass = (level: 'רגוע' | 'תוסס' | 'מפוצץ') => {
    if (level === 'מפוצץ') return 'bg-rose-600 text-white';
    if (level === 'תוסס') return 'bg-amber-500 text-slate-950';
    return 'bg-emerald-600 text-white';
  };

  return (
    <div className="space-y-4 max-w-[1680px] mx-auto pb-28 md:pb-16" dir="rtl">
      {/* Compact Zero-Blur Hero Strip */}
      <header className="rounded-3xl bg-[#0e1915] dark:bg-[#081511] border border-slate-800/80 dark:border-white/10 shadow-md overflow-hidden">
        <div className="px-4 py-4 sm:px-6 sm:py-4.5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 min-w-0 flex-1 text-start">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-emerald-200/90 font-medium">
              <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                <MapPin className="w-3.5 h-3.5" />
                {activeCityLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {totalGoingTonight.toLocaleString('he-IL')} יוצאים הלילה
              </span>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="hidden sm:inline text-slate-300">ישראל וחו״ל</span>
            </div>
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white truncate">
              חיי לילה ויציאות · איפה הכי חם הערב?
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={play1075MegamixInDock}
              title="פתח מגה-מיקס 107.5 FM בנגן המאוחד"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-amber-400/20 hover:bg-amber-400/30 text-amber-100 border border-amber-300/35 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5 text-amber-300" />
              <span>107.5 FM</span>
            </button>
            <button
              type="button"
              onClick={() =>
                playNightlifeVibe(
                  'https://www.youtube.com/watch?v=jfKfPfyJRdk',
                  'סט חימום ללילה · chatfxp Nightlife',
                )
              }
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current text-amber-300" />
              <span>סט חימום</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('live');
                setComposerOpen(true);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full theme-accent-btn text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>שתף מסיבה</span>
            </button>
          </div>
        </div>

        {/* City & Day Quick Filter Bar (Zero Blur, Solid Surface) */}
        <div className="px-4 py-3 sm:px-6 bg-[#13221d] dark:bg-[#0c1d18] border-t border-white/10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          {/* City Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-bold text-slate-300 whitespace-nowrap shrink-0 me-1">
              עיר:
            </span>
            {NIGHTLIFE_CITY_FILTERS.map((city) => {
              const active = cityFilter === city.id;
              return (
                <button
                  key={city.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setCityFilter(city.id);
                    if (city.id !== 'all') setGpsCoords(null);
                  }}
                  className={`h-8 px-3 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'bg-white/10 text-slate-200 hover:bg-white/18'
                  }`}
                >
                  {city.labelHe}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleRequestGpsNearby}
              disabled={gpsLocating}
              aria-pressed={Boolean(gpsCoords)}
              className={`h-8 px-3 rounded-full text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors cursor-pointer ${
                gpsCoords
                  ? 'bg-emerald-500 text-white'
                  : 'bg-white/10 text-emerald-200 hover:bg-white/18'
              }`}
            >
              <LocateFixed className={`w-3.5 h-3.5 ${gpsLocating ? 'animate-spin' : ''}`} />
              <span>{gpsLocating ? 'מאתר...' : 'קרוב אליי'}</span>
            </button>
          </div>

          {/* Day Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-bold text-slate-300 whitespace-nowrap shrink-0 me-1">
              מתי:
            </span>
            {NIGHTLIFE_DAY_FILTERS.map((day) => {
              const active = dayFilter === day.id;
              return (
                <button
                  key={day.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDayFilter(day.id)}
                  className={`h-8 px-3 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white/10 text-slate-200 hover:bg-white/18'
                  }`}
                >
                  {day.labelHe}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* 6 Sub-Tabs Navigation Bar (iOS-Inspired Solid Pills, Zero Blur) */}
      <nav
        aria-label="אזורי חיי לילה"
        className="rounded-2xl bg-white dark:bg-[var(--portal-surface)] border border-slate-200/90 dark:border-white/10 p-1.5 shadow-xs flex items-center gap-1.5 overflow-x-auto no-scrollbar"
      >
        {sixHubTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[42px] px-3.5 rounded-xl text-xs sm:text-[13px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'theme-accent-btn shadow-xs'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.08]'
              }`}
            >
              <span aria-hidden="true">{tab.emoji}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Inline Toast Feedback */}
      {toastHe && (
        <div
          role="status"
          className="rounded-2xl bg-[#0e211b] text-emerald-100 border border-emerald-500/40 px-4 py-2.5 text-xs font-bold flex items-center justify-between gap-2 shadow-sm"
        >
          <span className="inline-flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
            {toastHe}
          </span>
          <button
            type="button"
            onClick={() => setToastHe(null)}
            aria-label="סגור"
            className="text-white/70 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ── TAB 1: 🔥 חם הלילה (Trending Places) ─────────────────────────── */}
      {activeTab === 'hot' && (
        <section className="space-y-4" aria-label="חם הלילה — מקומות מומלצים">
          {/* Sub-category chips + refresh */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-0.5">
              {hotCategoryChips.map((chip) => {
                const Icon = chip.icon;
                const active = hotCategory === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setHotCategory(chip.id)}
                    className={`h-8 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-transparent'
                        : 'bg-white dark:bg-[var(--portal-surface)] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-[var(--theme-accent)]/50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{chip.label}</span>
                    {typeof chip.badge === 'number' && chip.badge > 0 && (
                      <span
                        className={`min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums ${
                          active
                            ? 'bg-white/25 dark:bg-slate-900/15'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {chip.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                aria-pressed={onlyGoing}
                onClick={() => setOnlyGoing((v) => !v)}
                className={`h-8 px-3 rounded-full border text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  onlyGoing
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white dark:bg-[var(--portal-surface)] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200'
                }`}
              >
                רק שאני בא/ה
              </button>
              <button
                type="button"
                onClick={handleRefreshEvents}
                disabled={isRefreshing}
                aria-label="רענן מקומות"
                className="h-8 w-8 rounded-full bg-white dark:bg-[var(--portal-surface)] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 flex items-center justify-center disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {loadError && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/50 px-3.5 py-2 text-xs font-medium text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={handleRefreshEvents}
                className="font-bold underline whitespace-nowrap cursor-pointer"
              >
                רענן
              </button>
            </div>
          )}

          {filteredHotSpots.fallbackUsed && (
            <div className="rounded-2xl bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-between gap-2">
              <span>אין התאמה מדויקת לסינון שנבחר — מוצגים המקומות הכי חמים הלילה בכל הערים.</span>
              <button
                type="button"
                onClick={resetHotFilters}
                className="font-bold text-[var(--theme-accent-text)] underline whitespace-nowrap cursor-pointer"
              >
                אפס סינון
              </button>
            </div>
          )}

          {isRefreshing && filteredHotSpots.list.length === 0 ? (
            <NightlifeCardsSkeleton count={6} />
          ) : filteredHotSpots.list.length === 0 ? (
            <NightlifeRetryCard
              description={
                hotCategory === 'saved'
                  ? 'עדיין לא שמרת מקומות במועדפים.'
                  : hotCategory === 'reminders'
                    ? 'אין לך עדיין תזכורות פעילות.'
                    : 'אין מקומות שתואמים לסינון שבחרת.'
              }
              onRetry={resetHotFilters}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
              {filteredHotSpots.list.map((spot) => {
                const isGoing = Boolean(rsvpMap[spot.id]);
                const isSaved = Boolean(savedSpots[spot.id]);
                const hasReminder = Boolean(reminders[spot.id]);
                const goingCount = spot.baseGoing + (isGoing ? 1 : 0);
                const meta = getSpotExtraMeta(spot.id, spot.baseGoing);
                const attendees = getSpotAttendees(spot.id);
                const leadAttendee = attendees[0];
                const firstNames = attendees
                  .slice(0, 3)
                  .map((p) => p.displayName.split(' ')[0])
                  .join(', ');
                const othersCount = Math.max(0, goingCount - attendees.length);

                return (
                  <article
                    key={spot.id}
                    className="group rounded-3xl bg-white dark:bg-[var(--portal-surface)] border border-slate-200/90 dark:border-white/10 overflow-hidden shadow-[0_4px_20px_-8px_rgba(15,23,42,0.10)] flex flex-col"
                  >
                    <div className="relative h-48 overflow-hidden bg-slate-900">
                      <ResilientMedia
                        src={spot.imageUrl}
                        alt={spot.titleHe}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

                      <div className="absolute top-3 start-3 end-3 flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${crowdBadgeClass(
                              meta.crowdLevel,
                            )}`}
                          >
                            {meta.crowdLevel}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-black/80 text-white text-[10.5px] font-bold">
                            {meta.ageRange}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-black/80 text-amber-300 text-[10.5px] font-bold inline-flex items-center gap-0.5 tabular-nums">
                            <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                            {spot.rating.toFixed(1)}
                          </span>
                          {typeof spot.distanceKm === 'number' && (
                            <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10.5px] font-bold tabular-nums">
                              {formatDistanceHe(spot.distanceKm)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleSaveSpot(spot)}
                            aria-label={isSaved ? 'הסר מהשמורים' : 'שמור מקום'}
                            aria-pressed={isSaved}
                            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                              isSaved
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-black/75 hover:bg-black text-white'
                            }`}
                          >
                            {isSaved ? (
                              <BookmarkCheck className="w-3.5 h-3.5" />
                            ) : (
                              <Bookmark className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleReminder(spot)}
                            aria-label={hasReminder ? 'בטל תזכורת' : 'הפעל תזכורת'}
                            aria-pressed={hasReminder}
                            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                              hasReminder
                                ? 'bg-emerald-400 text-slate-950'
                                : 'bg-black/75 hover:bg-black text-white'
                            }`}
                          >
                            {hasReminder ? (
                              <BellRing className="w-3.5 h-3.5" />
                            ) : (
                              <Bell className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="absolute bottom-3 start-3 end-3 flex items-end justify-between gap-2">
                        <div className="min-w-0 text-start">
                          <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5 flex-wrap">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {spot.openNow ? `פתוח · ${spot.openingHoursHe}` : spot.openingHoursHe}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{spot.cityHe}</span>
                          </div>
                          <h3 className="text-[15.5px] font-extrabold text-white leading-snug mt-0.5 truncate">
                            {spot.venueName}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => playNightlifeVibe(spot.vibeTrackUrl, spot.vibeTrackLabel)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10.5px] font-extrabold shrink-0 cursor-pointer"
                          title="האזן לווייב של המקום"
                        >
                          <Music2 className="w-3 h-3" />
                          <span>ווייב</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-2.5 text-start">
                        <div className="text-[13.5px] font-bold text-slate-950 dark:text-white leading-snug">
                          {spot.titleHe}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {spot.descriptionHe}
                        </p>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-[var(--theme-accent-text)] inline-flex items-center gap-1 min-w-0">
                            <Disc3 className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{spot.musicVibeHe}</span>
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <a
                              href={spot.wazeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/60 font-bold"
                            >
                              <Navigation className="w-3 h-3" />
                              <span>Waze</span>
                            </a>
                            <a
                              href={spot.mapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/[0.08] text-slate-700 dark:text-slate-200 font-bold"
                            >
                              <MapPin className="w-3 h-3 text-[var(--theme-accent)]" />
                              <span>מפה</span>
                            </a>
                          </div>
                        </div>

                        {attendees.length > 0 && (
                          <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-white/[0.05] rounded-2xl px-3 py-2 border border-slate-200/70 dark:border-white/10">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="flex items-center -space-x-2 space-x-reverse shrink-0">
                                {attendees.map((person) => (
                                  <button
                                    key={person.uid}
                                    type="button"
                                    onClick={() => {
                                      if (onOpenProfilePeek) {
                                        onOpenProfilePeek(person);
                                      } else {
                                        onStartDirectChat?.(
                                          person.uid,
                                          person.displayName,
                                          `היי ${person.displayName.split(' ')[0]}! ראיתי שאת/ה מגיע/ה ל-${spot.venueName} — באיזו שעה מגיעים?`,
                                        );
                                      }
                                    }}
                                    title={`כרטיס פרופיל של ${person.displayName}`}
                                    className="rounded-full ring-2 ring-white dark:ring-[var(--portal-surface)] cursor-pointer"
                                  >
                                    <UserAvatar name={person.displayName} src={person.avatarUrl} size="xs" />
                                  </button>
                                ))}
                              </div>
                              <div className="text-[11px] text-slate-700 dark:text-slate-200 truncate">
                                <span className="font-bold">
                                  {isGoing ? `את/ה, ${firstNames}` : firstNames}
                                </span>
                                {othersCount > 0 && (
                                  <span className="text-slate-500 dark:text-slate-400">
                                    {' '}
                                    ועוד {othersCount}
                                  </span>
                                )}
                              </div>
                            </div>

                            {onStartDirectChat && leadAttendee && (
                              <button
                                type="button"
                                onClick={() =>
                                  onStartDirectChat(
                                    leadAttendee.uid,
                                    leadAttendee.displayName,
                                    `היי ${leadAttendee.displayName.split(' ')[0]}! מגיעים הערב ל-${spot.venueName}?`,
                                  )
                                }
                                className="text-[11px] font-bold text-[var(--theme-accent-text)] whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                דבר איתם
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <div className="text-slate-600 dark:text-slate-300 font-semibold flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-[var(--theme-accent)]" />
                            <span className="tabular-nums">{goingCount} מגיעים</span>
                            <span className="text-slate-400">·</span>
                            <span className="truncate max-w-[140px]">{spot.dressHintHe}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleRsvp(spot.id)}
                            className={`h-8 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer ${
                              isGoing
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:opacity-90'
                            }`}
                          >
                            {isGoing ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>רשום/ה</span>
                              </>
                            ) : (
                              <>
                                <Calendar className="w-3.5 h-3.5" />
                                <span>אני בא/ה</span>
                              </>
                            )}
                          </button>
                        </div>

                        <NightlifeCardInteractions
                          itemId={spot.id}
                          baseLikes={Math.max(12, Math.round(spot.baseGoing * 0.45))}
                          interactions={interactions}
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Optional Expandable Drawers: Global City Guides & Nightlife Profile Deck */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowProfileDeck((v) => !v)}
              className="rounded-2xl bg-white dark:bg-[var(--portal-surface)] border border-slate-200 dark:border-white/10 px-4 py-3 text-xs font-bold text-slate-900 dark:text-white flex items-center justify-between gap-2 cursor-pointer hover:border-[var(--theme-accent)]/50"
            >
              <span className="inline-flex items-center gap-2">
                <Users className="w-4 h-4 text-[var(--theme-accent)]" />
                <span>כרטיסי הבליינים ומי יוצא הערב</span>
              </span>
              {showProfileDeck ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setShowCityGuides((v) => !v)}
              className="rounded-2xl bg-white dark:bg-[var(--portal-surface)] border border-slate-200 dark:border-white/10 px-4 py-3 text-xs font-bold text-slate-900 dark:text-white flex items-center justify-between gap-2 cursor-pointer hover:border-[var(--theme-accent)]/50"
            >
              <span className="inline-flex items-center gap-2">
                <Globe className="w-4 h-4 text-[var(--theme-accent)]" />
                <span>מדריכי ערים וצ׳ק-אין (ישראל וחו״ל)</span>
              </span>
              {showCityGuides ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {showProfileDeck && (
            <Suspense fallback={<NightlifeCardsSkeleton count={3} />}>
              <NightlifeProfileCardDeck
                currentUserProfile={currentUserProfile}
                currentUserUid={currentUserUid}
                myCardPrefs={myCardPrefs}
                onUpdateMyCard={handleUpdateMyCard}
                onStartDirectChat={onStartDirectChat}
                onOpenProfilePeek={onOpenProfilePeek}
                onJumpToCityGuides={(cityName) => {
                  setGuideFocusCity(cityName);
                  setShowCityGuides(true);
                }}
                onNotify={showToast}
              />
            </Suspense>
          )}

          {showCityGuides && (
            <Suspense fallback={<NightlifeCardsSkeleton count={4} />}>
              <GlobalCityNightlifeGuides
                initialCityName={guideFocusCity || myCardPrefs.cityOverride || detectedCityHe}
                activeCheckedInVenue={myCardPrefs.checkedInVenue}
                onCheckInVenue={(venue, guide) => {
                  const next: MyNightlifeCardPrefs = {
                    ...myCardPrefs,
                    checkedInVenue: venue.nameHe,
                    checkedInCity: guide.cityHe,
                    cityOverride: guide.cityHe,
                    countryOverride: guide.countryHe,
                  };
                  handleUpdateMyCard(next);
                  showToast(`צ׳ק-אין חי ב-${venue.nameHe} (${guide.cityHe})`);
                }}
                onPickVenueForPhoto={(venue) => {
                  setClubQuery(venue.name);
                  setShootTitle(`${venue.name} · ${venue.cityHe}`);
                  setActiveTab('live');
                  setComposerOpen(true);
                }}
              />
            </Suspense>
          )}
        </section>
      )}

      {/* ── TAB 2: 🎧 DJ, היפ-הופ, R&B ורייבים ──────────────────────────── */}
      {activeTab === 'music' && (
        <NightlifeMusicRavesTab
          cityFilter={cityFilter}
          dayFilter={dayFilter}
          searchQuery={searchQuery}
          interactions={interactions}
          onPlayInDock={playNightlifeVibe}
        />
      )}

      {/* ── TAB 3: 🍸 אלכוהול וקוקטיילים ──────────────────────────────────── */}
      {activeTab === 'drinks' && (
        <NightlifeDrinksTab
          cityFilter={cityFilter}
          dayFilter={dayFilter}
          searchQuery={searchQuery}
          interactions={interactions}
        />
      )}

      {/* ── TAB 4: 💘 סצנת היכרויות ────────────────────────────────────────── */}
      {activeTab === 'dating' && (
        <NightlifeDatingSceneTab
          cityFilter={cityFilter}
          dayFilter={dayFilter}
          interactions={interactions}
          currentUserName={currentUserName}
          onStartDirectChat={onStartDirectChat}
          onOpenProfilePeek={onOpenProfilePeek}
          onOpenDating={onOpenDating}
          onNotify={showToast}
        />
      )}

      {/* ── TAB 5: 👗 אופנה וקוד לבוש ────────────────────────────────────── */}
      {activeTab === 'fashion' && <NightlifeFashionTab interactions={interactions} />}

      {/* ── TAB 6: 💬 צ׳אט לייב ודופק הלילה ──────────────────────────────── */}
      {activeTab === 'live' && (
        <section className="space-y-4" aria-label="צ׳אט לייב וקהילת חיי הלילה">
          {/* Live Nightlife Chat Room Banner */}
          <div className="rounded-3xl bg-white dark:bg-[var(--portal-surface)] border border-slate-200/90 dark:border-white/10 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-[0_4px_20px_-8px_rgba(15,23,42,0.08)]">
            <div className="space-y-1 text-start min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>חדר הצ׳אט של חיי הלילה פתוח עכשיו</span>
              </div>
              <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
                איפה אתם הלילה? דווחו מהשטח, תשאלו על תורים או מצאו חבר׳ה
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  if (onOpenLiveChat) {
                    onOpenLiveChat();
                  } else {
                    showToast('חדר הצ׳אט זמין בסרגל התחתון');
                  }
                }}
                className="h-9 px-4 rounded-full theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>היכנס לחדר הצ׳אט החי</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!currentUserUid) {
                    onRequestAuth();
                    return;
                  }
                  setComposerOpen((v) => !v);
                }}
                className="h-9 px-3.5 rounded-full bg-slate-100 dark:bg-white/[0.08] text-slate-900 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>העלה תמונות מהערב</span>
              </button>
            </div>
          </div>

          {/* Inline Quick Pulse Composer ("איפה אתם הלילה?") */}
          <form
            onSubmit={(e) => void handleSubmitQuickPulse(e)}
            className="rounded-3xl bg-white dark:bg-[var(--portal-surface)] border border-slate-200/90 dark:border-white/10 p-4 space-y-2.5 shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <UserAvatar src={currentUserAvatar} name={currentUserName} size="sm" className="shrink-0" />
              <input
                type="text"
                value={quickPulseText}
                maxLength={320}
                onChange={(e) => setQuickPulseText(e.target.value)}
                placeholder="איפה אתם הלילה? יש תור בכניסה? שתפו בשורה אחת..."
                className="flex-1 min-w-0 h-10 px-4 rounded-full bg-slate-100 dark:bg-white/[0.07] text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!quickPulseText.trim()}
                className="h-10 px-4 rounded-full theme-accent-btn disabled:bg-slate-200 dark:disabled:bg-white/10 disabled:text-slate-500 disabled:bg-none text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:cursor-default"
              >
                <SendHorizontal className="w-3.5 h-3.5 rotate-180" />
                <span className="hidden sm:inline">פרסם</span>
              </button>
            </div>
            <div className="flex items-center gap-2 ps-11">
              <MapPin className="w-3.5 h-3.5 text-[var(--theme-accent)] shrink-0" />
              <input
                type="text"
                value={quickPulseVenue}
                maxLength={80}
                onChange={(e) => setQuickPulseVenue(e.target.value)}
                placeholder="שם המקום (אופציונלי, למשל: כולי עלמא / נמל חיפה)"
                className="flex-1 min-w-0 bg-transparent text-xs text-slate-700 dark:text-slate-200 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          </form>

          {/* Local Live Pulses Feed */}
          {localPulses.length > 0 && (
            <div className="space-y-2">
              {localPulses.map((pulse) => (
                <div
                  key={pulse.id}
                  className="rounded-2xl bg-white dark:bg-[var(--portal-surface)] border border-emerald-500/25 px-4 py-3 flex items-start gap-3"
                >
                  <UserAvatar src={pulse.authorAvatar} name={pulse.authorName} size="xs" className="mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1 text-start">
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <span className="font-bold text-slate-950 dark:text-white">{pulse.authorName}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 text-[10.5px] font-bold">
                        {pulse.venueHe} · {pulse.cityHe}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {formatPulseTime(pulse.createdAtMs)}
                      </span>
                    </div>
                    <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 mt-1 leading-relaxed">
                      {pulse.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Full Photo / Gallery Composer */}
          {composerOpen && (
            <form
              onSubmit={(e) => void handleSubmitShare(e)}
              className="rounded-3xl bg-white dark:bg-[var(--portal-surface)] border border-slate-200 dark:border-white/15 p-5 space-y-4 shadow-md"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-start">
                  <h3 className="text-base font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
                    <PartyPopper className="w-4 h-4 text-[var(--theme-accent)]" />
                    <span>שתף מסיבה, המלצה על בר או גלריה מהערב</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    בחר מקום מהרשימה או כתוב שם של מקום אהוב בארץ או בעולם
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  aria-label="סגור"
                  className="p-1.5 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(['מסיבה / מועדון', 'דאנסבר / גג', 'בר / בית קפה', 'גלריית לילה'] as const).map(
                  (kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setVenueKind(kind)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        venueKind === kind
                          ? 'theme-accent-btn'
                          : 'bg-slate-100 dark:bg-white/[0.08] text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {kind}
                    </button>
                  ),
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="relative">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 text-start">
                    איפה זה קורה?
                  </label>
                  <input
                    type="text"
                    value={clubQuery}
                    onFocus={() => setShowClubDropdown(true)}
                    onChange={(e) => {
                      setClubQuery(e.target.value);
                      setSelectedClub(null);
                      setShowClubDropdown(true);
                    }}
                    placeholder="למשל: כולי עלמא, שוק מחנה יהודה, בנגקוק..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.06] text-sm text-slate-900 dark:text-white outline-none focus:border-[var(--theme-accent)]"
                  />
                  {showClubDropdown && clubSuggestions.length > 0 && (
                    <div className="absolute z-30 top-full mt-1 inset-x-0 max-h-56 overflow-y-auto rounded-xl bg-white dark:bg-[#0d1c17] border border-slate-200 dark:border-white/15 shadow-xl divide-y divide-slate-100 dark:divide-white/10">
                      {clubSuggestions.map((club) => (
                        <button
                          key={club.id}
                          type="button"
                          onClick={() => handleSelectClub(club)}
                          className="w-full px-3 py-2 text-start hover:bg-slate-50 dark:hover:bg-white/[0.08] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {club.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {club.cityHe} · {club.vibeHe}
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-[var(--theme-accent-text)] shrink-0">
                            {club.countryHe}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 text-start">
                    ליינאפ / סגנון מוזיקה (אופציונלי)
                  </label>
                  <input
                    type="text"
                    value={musicLineup}
                    onChange={(e) => setMusicLineup(e.target.value)}
                    placeholder="היפ-הופ, טכנו, ישראלי..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.06] text-sm text-slate-900 dark:text-white outline-none focus:border-[var(--theme-accent)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={shootTitle}
                  onChange={(e) => setShootTitle(e.target.value)}
                  placeholder="כותרת קצרה (למשל: שישי צהריים על הגג)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.06] text-sm text-slate-900 dark:text-white outline-none focus:border-[var(--theme-accent)]"
                />
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => void handleFilesSelected(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.08] text-slate-800 dark:text-white text-xs font-bold cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-[var(--theme-accent)]" />
                    <span>{uploading ? 'מעלה...' : `הוסף תמונות (${uploadedTokens.length}/5)`}</span>
                  </button>
                </div>
              </div>

              {uploadedTokens.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {uploadedTokens.map((tok, idx) => (
                    <div
                      key={tok}
                      className="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-200 dark:border-white/15"
                    >
                      <img
                        src={resolveLocalImageSrc(tok)}
                        alt={`תמונה ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setUploadedTokens((prev) => prev.filter((t) => t !== tok))}
                        aria-label="הסר תמונה"
                        className="absolute top-1 left-1 w-5 h-5 rounded-full bg-black/80 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <textarea
                rows={2}
                value={shootNotes}
                onChange={(e) => setShootNotes(e.target.value)}
                placeholder="ספר בקצרה על האווירה, שעות וטיפ לכניסה..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.06] text-sm text-slate-900 dark:text-white outline-none focus:border-[var(--theme-accent)] resize-none"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  ביטול
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-full theme-accent-btn text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'מפרסם...' : 'פרסם לקהילה'}
                </button>
              </div>
            </form>
          )}

          {/* Community Posts & Galleries Grid */}
          {filteredPosts.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-[var(--portal-surface)] border border-slate-200 dark:border-white/10 p-8 text-center space-y-2">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                עדיין לא פורסמו פוסטים לעיר שבחרת
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                שתף/י את העדכון הראשון מהערב בתיבה למעלה.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
              {filteredPosts.map((post) => {
                const comments = commentsByPost[post.id] || [];
                const isExpanded = expandedPostId === post.id;
                const resolvedImg = post.imageUrl ? resolveLocalImageSrc(post.imageUrl) : '';
                const isOwner = currentUserUid && post.authorId === currentUserUid;

                return (
                  <article
                    key={post.id}
                    className="rounded-3xl bg-white dark:bg-[var(--portal-surface)] border border-slate-200/90 dark:border-white/10 overflow-hidden shadow-[0_4px_20px_-8px_rgba(15,23,42,0.08)] flex flex-col"
                  >
                    {resolvedImg && (
                      <div className="relative h-48 bg-slate-900 overflow-hidden group">
                        <ResilientMedia
                          src={resolvedImg}
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxItem({
                              src: resolvedImg,
                              title: post.title,
                              club: post.city || 'חיי לילה',
                            })
                          }
                          aria-label="הגדל תמונה"
                          className="absolute top-3 left-3 w-8 h-8 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center cursor-pointer"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                        <span className="absolute bottom-3 start-3 px-2.5 py-0.5 rounded-full bg-black/75 text-white text-[11px] font-bold">
                          {post.city || 'ישראל'}
                        </span>
                      </div>
                    )}

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-2 text-start">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <UserAvatar name={post.authorName} src={post.authorAvatar} size="xs" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {post.authorName}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {formatHebrewTimeAgo(post.createdAt)}
                              </div>
                            </div>
                          </div>
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => void onDeletePost(post.id)}
                              aria-label="מחק פוסט"
                              className="p-1.5 rounded-full text-slate-400 hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <h3 className="text-sm font-extrabold text-slate-950 dark:text-white leading-snug">
                          {post.title}
                        </h3>
                        <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-4">
                          <RichContentRenderer text={post.body} />
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-slate-200/80 dark:border-white/10 space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <button
                            type="button"
                            onClick={() => void onLikePost(post.id)}
                            className="h-8 px-2.5 rounded-full inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:bg-rose-500/10 hover:text-rose-600 font-bold cursor-pointer"
                          >
                            <Heart className="w-3.5 h-3.5" />
                            <span className="font-mono tabular-nums">{post.likesCount}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPostId((prev) => (prev === post.id ? null : post.id))
                            }
                            className="h-8 px-2.5 rounded-full inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] font-bold cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>{comments.length || post.commentsCount} תגובות</span>
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="space-y-2">
                            {comments.map((c) => (
                              <div
                                key={c.id}
                                className="rounded-2xl bg-slate-100 dark:bg-white/[0.06] px-3 py-2 text-xs text-start"
                              >
                                <div className="font-bold text-slate-900 dark:text-white">
                                  {c.authorName}
                                </div>
                                <div className="text-slate-700 dark:text-slate-200 mt-0.5">
                                  <RichContentRenderer text={c.body} />
                                </div>
                              </div>
                            ))}

                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={replyDrafts[post.id] || ''}
                                onChange={(e) =>
                                  setReplyDrafts((prev) => ({
                                    ...prev,
                                    [post.id]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    void handleSendReply(post.id);
                                  }
                                }}
                                placeholder="כתוב תגובה או שאלה..."
                                className="flex-1 h-9 px-3.5 rounded-full bg-slate-100 dark:bg-white/[0.07] text-xs text-slate-900 dark:text-white focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => void handleSendReply(post.id)}
                                className="h-9 px-3.5 rounded-full theme-accent-btn text-xs font-bold cursor-pointer"
                              >
                                שלח
                              </button>
                            </div>

                            {failedReplies[post.id] && (
                              <div
                                role="alert"
                                className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] text-rose-700 dark:text-rose-300"
                              >
                                <span className="inline-flex items-center gap-1 truncate">
                                  <AlertCircle className="w-3 h-3 shrink-0" />
                                  שליחת התגובה נכשלה
                                </span>
                                <button
                                  type="button"
                                  onClick={() => void handleSendReply(post.id, failedReplies[post.id])}
                                  className="font-bold inline-flex items-center gap-1 underline shrink-0 cursor-pointer"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>נסה שוב</span>
                                </button>
                              </div>
                            )}

                            <LazyGifQuickBar
                              onQuickSendGif={(gif: string) =>
                                setReplyDrafts((prev) => ({
                                  ...prev,
                                  [post.id]: `${prev[post.id] || ''} ${gif}`.trim(),
                                }))
                              }
                              onOpenFullPicker={() =>
                                setGifOpenForPost((prev) => (prev === post.id ? null : post.id))
                              }
                            />

                            {gifOpenForPost === post.id && (
                              <GifPickerPopover
                                onSelectGif={(gifUrl: string) => {
                                  setReplyDrafts((prev) => ({
                                    ...prev,
                                    [post.id]: `${prev[post.id] || ''} ${gifUrl}`.trim(),
                                  }));
                                  setGifOpenForPost(null);
                                }}
                                onClose={() => setGifOpenForPost(null)}
                              />
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Fullscreen Photo Lightbox (Zero Blur) */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-black/92 flex items-center justify-center p-4"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="relative max-w-4xl w-full rounded-3xl overflow-hidden bg-slate-950 border border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="סגור"
              className="absolute top-3 left-3 z-10 w-9 h-9 rounded-full bg-black/80 text-white flex items-center justify-center hover:bg-black cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxItem.src}
              alt={lightboxItem.title}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="p-4 flex items-center justify-between text-white text-start">
              <div>
                <div className="text-sm font-bold">{lightboxItem.title}</div>
                <div className="text-xs text-amber-300">{lightboxItem.club}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
