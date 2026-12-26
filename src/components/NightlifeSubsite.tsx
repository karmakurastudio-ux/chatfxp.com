import {
  lazy,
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
  Clock,
  Coffee,
  Disc3,
  Globe,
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
  SlidersHorizontal,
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
import { GENERATED_ASSETS, type PortalPost, type PostComment, type PublicProfile } from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';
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
} from './nightlife/NightlifeProfileCardDeck';
import {
  FALLBACK_TONIGHT_SPOTS,
  fetchNightlifeTonight,
  formatDistanceHe,
  type NightlifeTonightCategory,
  type NightlifeTonightSpot,
} from '../lib/nightlifeTonightClient';

const NightlifeProfileCardDeck = lazy(() => import('./nightlife/NightlifeProfileCardDeck'));
const GlobalCityNightlifeGuides = lazy(() => import('./nightlife/GlobalCityNightlifeGuides'));

type NightlifePrimaryTab = 'tonight' | 'guides' | 'events' | 'community';

interface NightlifeSubsiteProps {
  posts: PortalPost[];
  commentsByPost: Record<string, PostComment[]>;
  currentUserUid: string | null;
  currentUserProfile?: PublicProfile | null;
  searchQuery: string;
  onRequestAuth: () => void;
  onStartDirectChat?: (targetUid: string, targetName: string, prompt?: string) => void;
  onOpenProfilePeek?: (profile: PublicProfile) => void;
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

type NightlifeSectionFilter =
  | 'all'
  | 'parties'
  | 'dancebars'
  | 'cafes'
  | 'thailand'
  | 'cities'
  | 'galleries'
  | 'saved'
  | 'reminders';

type CuratedNightlifeSpot = NightlifeTonightSpot;

const NIGHTLIFE_RSVP_KEY = 'chatfxp_nightlife_rsvp_v1';
const NIGHTLIFE_SAVED_KEY = 'chatfxp_nightlife_saved_v1';
const NIGHTLIFE_REMINDERS_KEY = 'chatfxp_nightlife_reminders_v1';

interface SavedNightlifeReminder {
  createdAt: string;
  scheduleHe: string;
  venueName: string;
}

function loadJsonMap<T>(key: string): Record<string, T> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, T>) : {};
  } catch {
    return {};
  }
}

const DYNAMIC_CATEGORIES: ReadonlySet<NightlifeSectionFilter> = new Set([
  'all',
  'parties',
  'dancebars',
  'cafes',
  'thailand',
]);

function loadSavedRsvps(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(NIGHTLIFE_RSVP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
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

export function NightlifeSubsite({
  posts,
  commentsByPost,
  currentUserUid,
  currentUserProfile = null,
  searchQuery,
  onRequestAuth,
  onStartDirectChat,
  onOpenProfilePeek,
  onCreatePost,
  onDeletePost,
  onLikePost,
  onAddComment,
}: NightlifeSubsiteProps) {
  const { location: globalLocation } = useLocationContext();
  const [primaryTab, setPrimaryTab] = useState<NightlifePrimaryTab>('tonight');
  const [guideFocusCity, setGuideFocusCity] = useState<string | undefined>(undefined);
  const [myCardPrefs, setMyCardPrefs] = useState<MyNightlifeCardPrefs>(() =>
    loadMyNightlifeCardPrefs(
      globalLocation.displayLabel || globalLocation.city || 'תל אביב-יפו',
      globalLocation.country || 'ישראל',
    ),
  );
  const [sectionFilter, setSectionFilter] = useState<NightlifeSectionFilter>('all');
  const [cityFilter, setCityFilter] = useState<string>('הכל');
  const [onlyGoing, setOnlyGoing] = useState<boolean>(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState<boolean>(false);
  const [rsvpMap, setRsvpMap] = useState<Record<string, boolean>>(() => loadSavedRsvps());
  const [savedSpots, setSavedSpots] = useState<Record<string, string>>(() =>
    loadJsonMap<string>(NIGHTLIFE_SAVED_KEY),
  );
  const [reminders, setReminders] = useState<Record<string, SavedNightlifeReminder>>(() =>
    loadJsonMap<SavedNightlifeReminder>(NIGHTLIFE_REMINDERS_KEY),
  );
  const [composerOpen, setComposerOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [tonightSpots, setTonightSpots] = useState<NightlifeTonightSpot[]>(() => FALLBACK_TONIGHT_SPOTS);
  const [detectedCityHe, setDetectedCityHe] = useState<string>(
    () => globalLocation.displayLabel || globalLocation.city || 'תל אביב-יפו',
  );
  const [availableCities, setAvailableCities] = useState<string[]>(() =>
    Array.from(new Set(['הכל', ...FALLBACK_TONIGHT_SPOTS.map((s) => s.cityHe)])),
  );
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsLocating, setGpsLocating] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toastHe, setToastHe] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const nextCity = globalLocation.displayLabel || globalLocation.city;
    if (nextCity) setDetectedCityHe(nextCity);
  }, [globalLocation.displayLabel, globalLocation.city]);

  const handleUpdateMyCard = (next: MyNightlifeCardPrefs) => {
    setMyCardPrefs(next);
    saveMyNightlifeCardPrefs(next);
  };

  // Event / Recommendation / Gallery upload state
  const [clubQuery, setClubQuery] = useState('');
  const [selectedClub, setSelectedClub] = useState<NightlifeClubOption | null>(null);
  const [showClubDropdown, setShowClubDropdown] = useState(false);
  const [venueKind, setVenueKind] = useState<'מסיבה / מועדון' | 'דאנסבר / גג' | 'בר / בית קפה' | 'גלריית לילה'>('מסיבה / מועדון');
  const [musicLineup, setMusicLineup] = useState('');
  const [shootTitle, setShootTitle] = useState('');
  const [shootNotes, setShootNotes] = useState('');
  const [uploadedTokens, setUploadedTokens] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Lightbox + Comments
  const [lightboxItem, setLightboxItem] = useState<{ src: string; title: string; club: string } | null>(null);
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [failedReplies, setFailedReplies] = useState<Record<string, string>>({});
  const [gifOpenForPost, setGifOpenForPost] = useState<string | null>(null);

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
    if (!mobileFilterOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileFilterOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileFilterOpen]);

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

  const toggleRsvp = (spotId: string) => {
    setRsvpMap((prev) => {
      const nextGoing = !prev[spotId];
      showToast(nextGoing ? 'נרשמת לאירוע! הוא שמור ברשימה שלך' : 'הרשמה לאירוע בוטלה');
      return { ...prev, [spotId]: nextGoing };
    });
  };

  const toggleSaveSpot = (spot: CuratedNightlifeSpot) => {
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

  const toggleReminder = (spot: CuratedNightlifeSpot) => {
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

  // Dynamic Tonight Fetch only when Events tab is active (keeps initial hub instant)
  useEffect(() => {
    if (primaryTab !== 'events') return;
    if (!DYNAMIC_CATEGORIES.has(sectionFilter)) return;
    const category = sectionFilter as NightlifeTonightCategory;
    const controller = new AbortController();
    let active = true;

    setLoadError(null);
    setIsRefreshing(true);

    void fetchNightlifeTonight({
      category,
      city: cityFilter,
      lat: gpsCoords?.lat,
      lng: gpsCoords?.lng,
      signal: controller.signal,
    })
      .then((result) => {
        if (!active) return;
        setTonightSpots(result.spots);
        if (result.detectedCityHe) {
          setDetectedCityHe(result.detectedCityHe);
        }
        if (result.availableCities.length > 0) {
          setAvailableCities(result.availableCities);
        }
      })
      .catch((err) => {
        if (!active || (err instanceof DOMException && err.name === 'AbortError')) return;
        setLoadError('לא הצלחנו לטעון את מקומות הבילוי כרגע. נסה לרענן.');
      })
      .finally(() => {
        if (active) setIsRefreshing(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [primaryTab, sectionFilter, cityFilter, gpsCoords, refreshNonce]);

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
        setCityFilter('הכל');
        showToast('מציג מקומות קרובים אליך ממוינים לפי מרחק');
      },
      () => {
        setGpsLocating(false);
        showToast('לא ניתן לאתר מיקום — אפשר לבחור עיר ידנית מהרשימה');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 120000 },
    );
  };

  const handleRefreshEvents = () => {
    setLoadError(null);
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setLoadError('אין חיבור לרשת כרגע — לא ניתן לרענן את לוח האירועים.');
      return;
    }
    setRefreshNonce((n) => n + 1);
    showToast('לוח הבילויים והליינים עודכן');
  };

  const resetAllFilters = () => {
    setSectionFilter('all');
    setCityFilter('הכל');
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

  const savedCount = Object.keys(savedSpots).length;
  const remindersCount = Object.keys(reminders).length;
  const activeFilterCount =
    (sectionFilter !== 'all' ? 1 : 0) +
    (cityFilter !== 'הכל' ? 1 : 0) +
    (gpsCoords ? 1 : 0) +
    (onlyGoing ? 1 : 0);

  const combinedSpotsCatalog = useMemo(() => {
    const byId = new Map<string, NightlifeTonightSpot>();
    for (const s of tonightSpots) byId.set(s.id, s);
    for (const s of FALLBACK_TONIGHT_SPOTS) {
      if (!byId.has(s.id)) byId.set(s.id, s);
    }
    return Array.from(byId.values());
  }, [tonightSpots]);

  const filteredCuratedSpots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sourcePool =
      sectionFilter === 'saved' || sectionFilter === 'reminders'
        ? combinedSpotsCatalog
        : tonightSpots;

    return sourcePool.filter((spot) => {
      if (sectionFilter === 'saved' && !savedSpots[spot.id]) return false;
      if (sectionFilter === 'reminders' && !reminders[spot.id]) return false;
      if (sectionFilter === 'cities' || sectionFilter === 'galleries') return false;
      if (onlyGoing && !rsvpMap[spot.id]) return false;
      if (q) {
        const hay = `${spot.titleHe} ${spot.venueName} ${spot.cityHe} ${spot.countryHe} ${spot.musicVibeHe} ${spot.descriptionHe}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [tonightSpots, combinedSpotsCatalog, sectionFilter, searchQuery, onlyGoing, rsvpMap, savedSpots, reminders]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (sectionFilter === 'saved' || sectionFilter === 'reminders') return [];
    return posts.filter((post) => {
      if (sectionFilter === 'thailand' && !post.category.includes('תאילנד') && !post.body.includes('תאילנד')) {
        return false;
      }
      if (sectionFilter === 'cafes' && !`${post.title} ${post.body} ${post.category}`.includes('קפה') && !`${post.title} ${post.body} ${post.category}`.includes('בר')) {
        return false;
      }
      if (cityFilter !== 'הכל' && !post.city.includes(cityFilter)) return false;
      if (q) {
        const hay = `${post.title} ${post.body} ${post.city} ${post.category} ${post.authorName}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [posts, sectionFilter, searchQuery, cityFilter]);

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

  const handleSubmitShare = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUserUid) {
      onRequestAuth();
      return;
    }
    const clubName = selectedClub?.name || clubQuery.trim() || 'בילוי מומלץ';
    const clubCity = selectedClub?.cityHe || 'תל אביב-יפו';
    const clubCountry = selectedClub?.countryHe || 'ישראל';
    const finalTitle = shootTitle.trim() || `${venueKind} ב-${clubName} · ${clubCity}`;

    const coverImage = uploadedTokens[0] || GENERATED_ASSETS.nightlifeTlvClub;
    const extraPhotoLines = uploadedTokens.slice(1).map((tok) => tok);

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

  const totalGoingTonight = useMemo(
    () =>
      tonightSpots.reduce(
        (sum, spot) => sum + spot.baseGoing + (rsvpMap[spot.id] ? 1 : 0),
        0,
      ),
    [tonightSpots, rsvpMap],
  );

  const filterTabs: Array<{
    id: NightlifeSectionFilter;
    label: string;
    icon: typeof PartyPopper;
    badge?: number;
  }> = [
    { id: 'all', label: 'הלילה והסופ״ש', icon: Sparkles },
    { id: 'parties', label: 'מסיבות ומועדונים', icon: PartyPopper },
    { id: 'dancebars', label: 'דאנסבארים וגגות', icon: Disc3 },
    { id: 'cafes', label: 'ברים ובתי קפה', icon: Coffee },
    { id: 'thailand', label: 'תאילנד וחו״ל', icon: Plane },
    { id: 'saved', label: 'שמורים', icon: Bookmark, badge: savedCount },
    { id: 'reminders', label: 'תזכורות', icon: Bell, badge: remindersCount },
  ];

  const activeLocationLabel = gpsCoords
    ? `${detectedCityHe} · קרוב אליי`
    : `${cityFilter !== 'הכל' ? cityFilter : detectedCityHe}${
        globalLocation.country && globalLocation.country !== detectedCityHe
          ? ` · ${globalLocation.country}`
          : ''
      }`;

  const primaryTabs: Array<{
    id: NightlifePrimaryTab;
    label: string;
    icon: typeof Users;
    count?: number;
  }> = [
    { id: 'tonight', label: 'הערב ומי יוצא', icon: Users },
    { id: 'guides', label: 'מדריכי ערים וצ׳ק-אין', icon: Globe },
    { id: 'events', label: 'מסיבות ואירועים', icon: PartyPopper, count: tonightSpots.length },
    { id: 'community', label: 'קהילה וגלריות', icon: Camera, count: posts.length },
  ];

  return (
    <div className="space-y-4 max-w-[1720px] mx-auto pb-28 md:pb-16" dir="rtl">
      {/* Compact Theme-Aware Hero Header */}
      <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-gradient-to-l from-[#120b24] via-[#1a1330] to-[#0a231c] border border-white/15 shadow-lg">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(217,70,239,0.18),transparent_48%),radial-gradient(circle_at_15%_80%,rgba(226,179,91,0.2),transparent_45%)] pointer-events-none"
        />
        <div className="relative z-10 px-4 py-3.5 sm:px-5 sm:py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-300 font-medium">
              <span className="font-bold text-emerald-300">{activeLocationLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{totalGoingTonight.toLocaleString('he-IL')} יוצאים הלילה</span>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="hidden sm:inline">ישראל וישראלים בעולם</span>
            </div>
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white truncate">
              חיי לילה ובילויים · איפה יוצאים הערב?
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={play1075MegamixInDock}
              title="פתח מגה-מיקס 107.5 FM בנגן המאוחד"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 text-amber-100 border border-amber-300/35 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5 text-amber-300" />
              <span>107.5 FM</span>
            </button>
            <button
              type="button"
              onClick={() =>
                playNightlifeVibe(
                  'https://www.youtube.com/watch?v=jfKfPfyJRdk',
                  'סט חימום ללילה · תל אביב – שנגחאי – לונדון',
                )
              }
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-white/12 hover:bg-white/20 text-white border border-white/20 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current text-amber-300" />
              <span>סט חימום</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!currentUserUid) {
                  onRequestAuth();
                  return;
                }
                setPrimaryTab('community');
                setComposerOpen((prev) => !prev);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl theme-accent-btn text-xs font-bold transition-transform active:scale-[0.98] whitespace-nowrap cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>שתף מסיבה / גלריה</span>
            </button>
          </div>
        </div>
      </div>

      {/* Fast 4-Tab Primary Hub Switcher (Lazy-Mounted Panels) */}
      <nav
        aria-label="אזורי חיי לילה"
        className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-white/95 dark:bg-[#091a15]/95 border border-slate-200/85 dark:border-[#1c392f] overflow-x-auto no-scrollbar"
      >
        {primaryTabs.map((tab) => {
          const Icon = tab.icon;
          const active = primaryTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => setPrimaryTab(tab.id)}
              className={`flex-1 min-w-fit min-h-[44px] px-3.5 sm:px-4 rounded-xl text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-[background-color,color,transform] duration-150 active:scale-[0.99] cursor-pointer ${
                active
                  ? 'theme-accent-btn shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-[#122b23] hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span
                  className={`text-[11px] font-mono tabular-nums ${
                    active ? 'text-white/85' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Inline Toast Feedback */}
      {toastHe && (
        <div
          role="status"
          className="rounded-xl bg-[#0e211b] text-emerald-100 border border-[var(--theme-accent)]/45 px-4 py-2.5 text-xs font-bold flex items-center justify-between gap-2 shadow-sm"
        >
          <span className="inline-flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 shrink-0" />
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

      {/* TAB 1: Rich Nightlife Profile Cards ("הערב ומי יוצא") */}
      {primaryTab === 'tonight' && (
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
              setPrimaryTab('guides');
            }}
            onNotify={showToast}
          />
        </Suspense>
      )}

      {/* TAB 2: Global Israel + Overseas Hebrew City Guides & Live Check-Ins */}
      {primaryTab === 'guides' && (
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
              showToast(`צ׳ק-אין חי ב-${venue.nameHe} (${guide.cityHe}) — כרטיס הבליין שלך עודכן`);
            }}
            onPickVenueForPhoto={(venue) => {
              setClubQuery(venue.name);
              setShootTitle(`${venue.name} · ${venue.cityHe}`);
              setPrimaryTab('community');
              setComposerOpen(true);
            }}
          />
        </Suspense>
      )}

      {/* TAB 3: Events & Tonight Spots (Lazy-Mounted Only When Active) */}
      {primaryTab === 'events' && (
      <>
      {/* Mobile Slide-Out Filter Trigger Bar + Desktop Category Strip */}
      <div className="flex items-center justify-between gap-2 md:hidden">
        <button
          type="button"
          onClick={() => setMobileFilterOpen(true)}
          className="flex-1 h-10 px-3.5 rounded-xl bg-white dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] text-xs font-extrabold text-slate-900 dark:text-white flex items-center justify-between gap-2 shadow-xs"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <SlidersHorizontal className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400 shrink-0" />
            <span className="truncate">
              סינון: {filterTabs.find((t) => t.id === sectionFilter)?.label}
              {cityFilter !== 'הכל' ? ` · ${cityFilter}` : ''}
            </span>
          </span>
          {activeFilterCount > 0 && (
            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-fuchsia-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              {activeFilterCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={handleRequestGpsNearby}
          disabled={gpsLocating}
          className={`h-10 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors ${
            gpsCoords
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-white dark:bg-[var(--portal-surface)] border-[var(--portal-border)] text-slate-800 dark:text-slate-100'
          }`}
        >
          <LocateFixed className={`w-3.5 h-3.5 ${gpsLocating ? 'animate-spin' : ''}`} />
          <span>קרוב אליי</span>
        </button>

        <button
          type="button"
          onClick={handleRefreshEvents}
          disabled={isRefreshing}
          aria-label="רענן אירועים"
          className="h-10 w-10 rounded-xl bg-white dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Desktop Category & Controls Strip */}
      <div className="hidden md:flex flex-wrap items-center justify-between gap-2 py-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterTabs.map((tab) => {
            const Icon = tab.icon;
            const active = sectionFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSectionFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'bg-gradient-to-l from-fuchsia-600 to-amber-500 text-white shadow-md shadow-fuchsia-500/20'
                    : 'bg-white/92 dark:bg-[var(--portal-surface)]/92 text-slate-700 dark:text-slate-200 border border-[var(--portal-border)] hover:border-fuchsia-400/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span
                    className={`min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums ${
                      active ? 'bg-white/25 text-white' : 'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label="סינון לפי עיר"
            value={cityFilter}
            onChange={(e) => {
              setCityFilter(e.target.value);
              if (e.target.value !== 'הכל') setGpsCoords(null);
            }}
            className="h-8 px-2.5 rounded-xl bg-white dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] text-xs font-semibold text-slate-800 dark:text-slate-100"
          >
            {availableCities.map((c) => (
              <option key={c} value={c}>
                {c === 'הכל' ? `כל הערים (${detectedCityHe})` : c}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleRequestGpsNearby}
            disabled={gpsLocating}
            aria-pressed={Boolean(gpsCoords)}
            className={`h-8 px-2.5 rounded-xl border text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              gpsCoords
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                : 'bg-white dark:bg-[var(--portal-surface)] border-[var(--portal-border)] text-slate-700 dark:text-slate-200 hover:border-emerald-500'
            }`}
          >
            <LocateFixed className={`w-3.5 h-3.5 shrink-0 ${gpsLocating ? 'animate-spin' : ''}`} />
            <span>{gpsLocating ? 'מאתר...' : '🎯 קרוב אליי'}</span>
          </button>

          <button
            type="button"
            onClick={() => setOnlyGoing((v) => !v)}
            className={`h-8 px-2.5 rounded-xl border text-xs font-bold whitespace-nowrap transition-colors ${
              onlyGoing
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white dark:bg-[var(--portal-surface)] border-[var(--portal-border)] text-slate-700 dark:text-slate-200'
            }`}
          >
            רק שאני בא/ה
          </button>

          <button
            type="button"
            onClick={handleRefreshEvents}
            disabled={isRefreshing}
            title="רענן לוח אירועים"
            className="h-8 px-2.5 rounded-xl bg-white dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 hover:border-fuchsia-400 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>רענן</span>
          </button>
        </div>
      </div>

      {/* Mobile Slide-Out Filter Drawer (RTL Right Slide-Over) */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-[90] md:hidden flex justify-start">
          <div
            className="absolute inset-0 bg-slate-950/55 backdrop-blur-xs"
            onClick={() => setMobileFilterOpen(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="סינון חיי לילה ואירועים"
            className="relative z-10 w-[86vw] max-w-[340px] h-full bg-white dark:bg-[var(--portal-surface)] border-l border-[var(--portal-border)] shadow-2xl flex flex-col"
          >
            <div className="px-4 py-3.5 border-b border-slate-200 dark:border-[var(--portal-border)] flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold text-sm text-slate-950 dark:text-white">
                <SlidersHorizontal className="w-4 h-4 text-fuchsia-600" />
                <span>סינון וקטגוריות</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="סגור סינון"
                className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-[var(--theme-accent-soft)] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              <div className="space-y-2">
                <div className="text-xs font-extrabold text-slate-500 dark:text-slate-400">קטגוריה</div>
                <div className="grid grid-cols-1 gap-1.5">
                  {filterTabs.map((tab) => {
                    const Icon = tab.icon;
                    const active = sectionFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setSectionFilter(tab.id);
                          setMobileFilterOpen(false);
                        }}
                        className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-colors ${
                          active
                            ? 'bg-gradient-to-l from-fuchsia-600 to-amber-500 text-white'
                            : 'bg-slate-50 dark:bg-[var(--theme-accent-soft)] text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{tab.label}</span>
                        </span>
                        {typeof tab.badge === 'number' && tab.badge > 0 && (
                          <span className="text-[11px] font-mono tabular-nums">{tab.badge}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-extrabold text-slate-500 dark:text-slate-400">עיר</div>
                <div className="flex flex-wrap gap-1.5">
                  {availableCities.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setCityFilter(city)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                        cityFilter === city
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-transparent'
                          : 'bg-white dark:bg-[var(--theme-accent-soft)] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[var(--portal-border)]'
                      }`}
                    >
                      {city === 'הכל' ? 'כל הערים' : city}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-[var(--theme-accent-soft)] text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer">
                <span>הצג רק אירועים שסימנתי ״אני בא/ה״</span>
                <input
                  type="checkbox"
                  checked={onlyGoing}
                  onChange={(e) => setOnlyGoing(e.target.checked)}
                  className="rounded border-slate-300"
                />
              </label>
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-[var(--portal-border)] flex items-center gap-2">
              <button
                type="button"
                onClick={resetAllFilters}
                className="h-10 px-4 rounded-xl bg-slate-100 dark:bg-[var(--theme-accent-soft)] text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                אפס
              </button>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 h-10 px-4 rounded-xl bg-gradient-to-l from-fuchsia-600 to-amber-500 text-white text-xs font-extrabold"
              >
                הצג תוצאות ({filteredCuratedSpots.length})
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Events Skeleton / Retry / Content */}
      {isRefreshing ? (
        <NightlifeCardsSkeleton count={6} />
      ) : loadError ? (
        <NightlifeRetryCard
          description={loadError}
          onRetry={handleRefreshEvents}
          secondaryLabel={activeFilterCount > 0 ? 'אפס סינונים' : undefined}
          onSecondaryAction={activeFilterCount > 0 ? resetAllFilters : undefined}
        />
      ) : (
        <>
          {/* Empty State for Bookmarks / Reminders / Strict Filters */}
          {filteredCuratedSpots.length === 0 &&
            (sectionFilter === 'saved' || sectionFilter === 'reminders' || sectionFilter !== 'galleries') && (
              <div className="rounded-3xl bg-white dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] p-8 sm:p-10 text-center space-y-3">
                {sectionFilter === 'saved' ? (
                  <Bookmark className="w-9 h-9 mx-auto text-amber-500" />
                ) : sectionFilter === 'reminders' ? (
                  <Bell className="w-9 h-9 mx-auto text-emerald-500" />
                ) : (
                  <Sparkles className="w-9 h-9 mx-auto text-fuchsia-500" />
                )}
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {sectionFilter === 'saved'
                    ? 'עדיין לא שמרת אירועים במועדפים'
                    : sectionFilter === 'reminders'
                      ? 'אין לך עדיין תזכורות פעילות לאירועים'
                      : 'אין אירועים שתואמים לסינון שבחרת'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  {sectionFilter === 'saved'
                    ? 'לחץ/י על סמל הסימנייה בכרטיס אירוע כדי לשמור אותו כאן לגישה מהירה.'
                    : sectionFilter === 'reminders'
                      ? 'לחץ/י על סמל הפעמון בכרטיס אירוע כדי להפעיל תזכורת לפני שמתחילים.'
                      : 'אפשר לאפס את הסינונים כדי לראות שוב את כל הליינים והמסיבות השבוע.'}
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-fuchsia-600 to-amber-500 text-white text-xs font-extrabold"
                >
                  הצג את כל האירועים
                </button>
              </div>
            )}

          {/* Tonight's Curated Parties, Dance-Bars, Cafes & Thailand Spots */}
          {filteredCuratedSpots.length > 0 && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>
                    {sectionFilter === 'saved'
                      ? `אירועים שמורים (${filteredCuratedSpots.length})`
                      : sectionFilter === 'reminders'
                        ? `אירועים עם תזכורת (${filteredCuratedSpots.length})`
                        : 'הליינים, הגגות ובתי הקפה החמים של השבוע'}
                  </span>
                </h2>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  שמור/י במועדפים או הפעל/י תזכורת לערב
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
                {filteredCuratedSpots.map((spot) => {
                  const isGoing = Boolean(rsvpMap[spot.id]);
                  const isSaved = Boolean(savedSpots[spot.id]);
                  const hasReminder = Boolean(reminders[spot.id]);
                  const goingCount = spot.baseGoing + (isGoing ? 1 : 0);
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
                      className="group rounded-2xl bg-white dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] overflow-hidden shadow-sm hover:shadow-lg hover:border-fuchsia-400/50 transition-all flex flex-col"
                    >
                      <div className="relative h-52 overflow-hidden bg-slate-900">
                        <ResilientMedia
                          src={spot.imageUrl}
                          alt={spot.titleHe}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

                        <div className="absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/65 backdrop-blur-md text-white text-[11px] font-bold">
                              <MapPin className="w-3 h-3 text-amber-300 shrink-0" />
                              <span className="truncate">{spot.cityHe}</span>
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg backdrop-blur-md text-[10.5px] font-bold ${
                                spot.openNow
                                  ? 'bg-emerald-500/90 text-white'
                                  : 'bg-black/65 text-slate-200'
                              }`}
                            >
                              {spot.openNow ? 'פתוח עכשיו' : spot.openingHoursHe}
                            </span>
                            <span className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-black/65 backdrop-blur-md text-amber-300 text-[10.5px] font-bold tabular-nums">
                              <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                              <span>{spot.rating.toFixed(1)}</span>
                            </span>
                            {typeof spot.distanceKm === 'number' && (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-500/90 backdrop-blur-md text-white text-[10.5px] font-bold tabular-nums">
                                {formatDistanceHe(spot.distanceKm)}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleSaveSpot(spot)}
                              title={isSaved ? 'הסר מהשמורים' : 'שמור אירוע'}
                              aria-label={isSaved ? 'הסר מהשמורים' : 'שמור אירוע'}
                              aria-pressed={isSaved}
                              className={`w-7 h-7 rounded-lg flex items-center justify-center backdrop-blur-md transition-colors ${
                                isSaved
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-black/60 hover:bg-black/80 text-white'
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
                              title={hasReminder ? 'בטל תזכורת' : 'הפעל תזכורת לאירוע'}
                              aria-label={hasReminder ? 'בטל תזכורת' : 'הפעל תזכורת לאירוע'}
                              aria-pressed={hasReminder}
                              className={`w-7 h-7 rounded-lg flex items-center justify-center backdrop-blur-md transition-colors ${
                                hasReminder
                                  ? 'bg-emerald-400 text-slate-950'
                                  : 'bg-black/60 hover:bg-black/80 text-white'
                              }`}
                            >
                              {hasReminder ? (
                                <BellRing className="w-3.5 h-3.5" />
                              ) : (
                                <Bell className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => playNightlifeVibe(spot.vibeTrackUrl, spot.vibeTrackLabel)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400/95 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold shadow-sm transition-colors"
                              title="האזן לווייב של המקום בנגן הרקע"
                            >
                              <Music2 className="w-3 h-3" />
                              <span>נגן וייב</span>
                            </button>
                          </div>
                        </div>

                        <div className="absolute bottom-3 right-3 left-3">
                          <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                            <Clock className="w-3 h-3" />
                            <span>{spot.scheduleHe}</span>
                            {spot.openNow && (
                              <span className="text-white/80 font-medium">· {spot.openingHoursHe}</span>
                            )}
                          </div>
                          <h3 className="text-base font-extrabold text-white leading-snug mt-0.5 line-clamp-2">
                            {spot.venueName}
                          </h3>
                        </div>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div className="space-y-2.5">
                          <div className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                            {spot.titleHe}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {spot.descriptionHe}
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <div className="font-semibold text-fuchsia-700 dark:text-fuchsia-300 flex items-center gap-1.5 min-w-0">
                              <Disc3 className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{spot.musicVibeHe}</span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <a
                                href={spot.wazeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60 hover:bg-sky-100 dark:hover:bg-sky-900/50 font-bold transition-colors"
                                title={`ניווט ב-Waze אל ${spot.venueName}`}
                              >
                                <Navigation className="w-3 h-3" />
                                <span>Waze</span>
                              </a>
                              <a
                                href={spot.mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-[var(--theme-accent-soft)] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-[var(--portal-border)] hover:border-emerald-400 font-bold transition-colors"
                                title={`פתח במפות Google: ${spot.venueName}`}
                              >
                                <MapPin className="w-3 h-3 text-[var(--theme-accent-text)]" />
                                <span>מפה</span>
                              </a>
                            </div>
                          </div>

                          {/* Attending Active Profiles Stack */}
                          {attendees.length > 0 && (
                            <div className="pt-2 flex items-center justify-between gap-2 bg-[var(--theme-accent-soft)] dark:bg-[var(--theme-accent-soft)] rounded-xl px-2.5 py-2 border border-[var(--portal-border)]">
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
                                            `היי ${person.displayName.split(' ')[0]}! ראיתי שאת/ה מגיע/ה ל-${spot.venueName} 🎉 באיזו שעה מתכננים להגיע?`,
                                          );
                                        }
                                      }}
                                      title={`הצג כרטיס פרופיל של ${person.displayName} (${person.city})`}
                                      className="rounded-full ring-2 ring-white dark:ring-[var(--portal-surface)] hover:scale-110 hover:z-10 transition-transform"
                                    >
                                      <UserAvatar
                                        name={person.displayName}
                                        src={person.avatarUrl}
                                        size="xs"
                                      />
                                    </button>
                                  ))}
                                </div>
                                <div className="text-[11px] text-slate-700 dark:text-slate-200 leading-tight truncate">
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
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--theme-accent-text)] shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                אונליין
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="pt-3 border-t border-slate-100 dark:border-[var(--portal-border)] flex items-center justify-between gap-2">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 min-w-0">
                            <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                              <Users className="w-3.5 h-3.5 text-[var(--theme-accent-text)]" />
                              <span>{goingCount} מגיעים</span>
                            </div>
                            <div className="truncate max-w-[130px]">{spot.dressHintHe}</div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {onStartDirectChat && leadAttendee && (
                              <button
                                type="button"
                                onClick={() =>
                                  onStartDirectChat(
                                    leadAttendee.uid,
                                    leadAttendee.displayName,
                                    `היי ${leadAttendee.displayName.split(' ')[0]}! ראיתי שאת/ה מגיע/ה ל-${spot.venueName} (${spot.cityHe}) 🎉 באיזו שעה מתכננים להגיע?`,
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold bg-fuchsia-50 dark:bg-fuchsia-950/50 text-fuchsia-700 dark:text-fuchsia-300 border border-fuchsia-200/80 dark:border-fuchsia-800/70 hover:bg-fuchsia-100 dark:hover:bg-fuchsia-900/50 transition-colors whitespace-nowrap"
                                title={`פתח צ׳אט מסיבה מהיר עם ${leadAttendee.displayName}`}
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>צ׳אט המסיבה</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => toggleRsvp(spot.id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition-all shrink-0 ${
                                isGoing
                                  ? 'bg-emerald-600 text-white shadow-sm'
                                  : 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:bg-fuchsia-600 dark:hover:bg-amber-300'
                              }`}
                            >
                              {isGoing ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>רשום/ה!</span>
                                </>
                              ) : (
                                <>
                                  <Calendar className="w-3.5 h-3.5" />
                                  <span>אני בא/ה</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

        </>
      )}
      </>
      )}

      {/* TAB 4: Community Nightlife Galleries & Member Recommendations */}
      {primaryTab === 'community' && (
          <section className="space-y-4 pt-1 animate-fade-in">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Camera className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400" />
                <span>תמונות מהרחבה והמלצות מהקהילה</span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  if (!currentUserUid) {
                    onRequestAuth();
                    return;
                  }
                  setComposerOpen(true);
                }}
                className="text-xs font-bold text-fuchsia-700 dark:text-fuchsia-300 hover:underline"
              >
                + הוסף רגע או המלצה שלך
              </button>
            </div>

            {/* Share Party / Recommendation / Photo Gallery Composer */}
            {composerOpen && (
              <form
                onSubmit={(e) => void handleSubmitShare(e)}
                className="rounded-2xl bg-white dark:bg-[var(--portal-surface)] border border-fuchsia-200 dark:border-fuchsia-500/30 p-5 space-y-4 shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                      <PartyPopper className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400" />
                      <span>שתף מסיבה, המלצה על בר או תמונות מהערב</span>
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      בחר מקום מהרשימה או כתוב שם של מקום אהוב בארץ או בכל עיר בעולם
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setComposerOpen(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    aria-label="סגור"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(['מסיבה / מועדון', 'דאנסבר / גג', 'בר / בית קפה', 'גלריית לילה'] as const).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setVenueKind(kind)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        venueKind === kind
                          ? 'bg-fuchsia-600 text-white'
                          : 'bg-slate-100 dark:bg-[var(--theme-accent-soft)] text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {kind}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="relative">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      איפה זה קורה? (מועדון, בר, בית קפה או עיר)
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
                      placeholder="למשל: גג אברהם, שוק מחנה יהודה, שנגחאי, לונדון, בנגקוק..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white outline-none focus:border-fuchsia-500"
                    />
                    {showClubDropdown && clubSuggestions.length > 0 && (
                      <div className="absolute z-30 top-full mt-1 inset-x-0 max-h-56 overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl divide-y divide-slate-100 dark:divide-slate-800">
                        {clubSuggestions.map((club) => (
                          <button
                            key={club.id}
                            type="button"
                            onClick={() => handleSelectClub(club)}
                            className="w-full px-3 py-2 text-right hover:bg-fuchsia-50 dark:hover:bg-fuchsia-950/30 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {club.name}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {club.cityHe} · {club.vibeHe}
                              </div>
                            </div>
                            <span className="text-[10px] font-bold text-fuchsia-600 dark:text-fuchsia-300 shrink-0">
                              {club.countryHe}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      ליינאפ / סגנון מוזיקה (אופציונלי)
                    </label>
                    <input
                      type="text"
                      value={musicLineup}
                      onChange={(e) => setMusicLineup(e.target.value)}
                      placeholder="למשל: האוס, ישראלי, היפ-הופ, הופעה אקוסטית..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white outline-none focus:border-fuchsia-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={shootTitle}
                    onChange={(e) => setShootTitle(e.target.value)}
                    placeholder="כותרת קצרה ומזמינה (למשל: שישי צהריים על הגג בנמל!)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white outline-none focus:border-fuchsia-500"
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
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[var(--theme-accent-soft)] hover:bg-slate-200 dark:hover:bg-[var(--theme-accent-soft)] text-slate-800 dark:text-slate-100 text-xs font-bold transition-colors"
                    >
                      <Upload className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400" />
                      <span>{uploading ? 'מעלה תמונות...' : `הוסף תמונות מהערב (${uploadedTokens.length}/5)`}</span>
                    </button>
                  </div>
                </div>

                {uploadedTokens.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {uploadedTokens.map((tok, idx) => (
                      <div
                        key={tok}
                        className="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700"
                      >
                        <img
                          src={resolveLocalImageSrc(tok)}
                          alt={`תמונה ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setUploadedTokens((prev) => prev.filter((t) => t !== tok))}
                          className="absolute top-1 left-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center"
                          aria-label="הסר תמונה"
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
                  placeholder="ספר בקצרה מה מיוחד שם — האווירה, שעות, טיפ לכניסה או מי מגיע..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white outline-none focus:border-fuchsia-500 resize-none"
                />

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setComposerOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    ביטול
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-gradient-to-l from-fuchsia-600 to-amber-500 hover:brightness-110 text-white text-xs font-extrabold shadow-sm disabled:opacity-50"
                  >
                    {submitting ? 'מפרסם...' : 'פרסם למתחם חיי הלילה'}
                  </button>
                </div>
              </form>
            )}

            {filteredPosts.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] p-8 text-center space-y-2">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  עוד לא פורסמו תמונות בקטגוריה הזו
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  היה הראשון לשתף המלצה על בר, מסיבה או גלריה מהסופ״ש האחרון.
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
                      className="rounded-2xl bg-white dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] overflow-hidden shadow-sm flex flex-col"
                    >
                      {resolvedImg && (
                        <div className="relative h-52 bg-slate-900 overflow-hidden group">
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
                            className="absolute top-3 left-3 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                          </button>
                          <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-white text-[11px] font-bold">
                            {post.city || 'ישראל'}
                          </span>
                        </div>
                      )}

                      <div className="ps-4 pe-4 py-3.5 flex-1 flex flex-col justify-between gap-3">
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-3 min-w-0 flex-1">
                              <div className="shrink-0 pt-0.5">
                                <UserAvatar
                                  name={post.authorName}
                                  src={post.authorAvatar}
                                  size="xs"
                                />
                              </div>
                              <div className="min-w-0 flex-1 text-right">
                                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {post.authorName}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {formatHebrewTimeAgo(post.createdAt)}
                                </div>
                              </div>
                            </div>
                            {isOwner && (
                              <button
                                type="button"
                                onClick={() => void onDeletePost(post.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 transition-colors"
                                aria-label="מחק פוסט"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                            {post.title}
                          </h3>

                          <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-4">
                            <RichContentRenderer text={post.body} />
                          </div>
                        </div>

                        <div className="pt-2.5 border-t border-slate-100 dark:border-[var(--portal-border)] space-y-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <button
                              type="button"
                              onClick={() => void onLikePost(post.id)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-bold transition-colors"
                            >
                              <Heart className="w-3.5 h-3.5" />
                              <span>{post.likesCount}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setExpandedPostId((prev) => (prev === post.id ? null : post.id))
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-slate-600 dark:text-slate-300 hover:text-fuchsia-600 hover:bg-fuchsia-50 dark:hover:bg-fuchsia-950/30 font-bold transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>{comments.length || post.commentsCount} תגובות</span>
                            </button>
                          </div>

                          {isExpanded && (
                            <div className="space-y-2 pt-1">
                              {comments.map((c) => (
                                <div
                                  key={c.id}
                                  className="rounded-xl bg-slate-50 dark:bg-[var(--theme-accent-soft)] px-3 py-2 text-xs"
                                >
                                  <div className="font-bold text-slate-900 dark:text-white">
                                    {c.authorName}
                                  </div>
                                  <div className="text-slate-700 dark:text-slate-200 mt-0.5">
                                    <RichContentRenderer text={c.body} />
                                  </div>
                                </div>
                              ))}

                              <div className="relative space-y-1.5">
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
                                    placeholder="כתוב תגובה או שאלה על המקום..."
                                    className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white outline-none focus:border-fuchsia-500"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => void handleSendReply(post.id)}
                                    className="px-3 py-1.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-700 text-white text-xs font-bold"
                                  >
                                    שלח
                                  </button>
                                </div>

                                {failedReplies[post.id] && (
                                  <div
                                    role="alert"
                                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] text-rose-700 dark:text-rose-300"
                                  >
                                    <span className="inline-flex items-center gap-1 truncate">
                                      <AlertCircle className="w-3 h-3 shrink-0" />
                                      שליחת התגובה נכשלה
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => void handleSendReply(post.id, failedReplies[post.id])}
                                      className="font-bold inline-flex items-center gap-1 underline shrink-0"
                                    >
                                      <RotateCcw className="w-3 h-3" />
                                      <span>נסה שוב</span>
                                    </button>
                                  </div>
                                )}

                                <div className="flex items-center justify-between">
                                  <LazyGifQuickBar
                                    onQuickSendGif={(gif: string) =>
                                      setReplyDrafts((prev) => ({
                                        ...prev,
                                        [post.id]: `${prev[post.id] || ''} ${gif}`.trim(),
                                      }))
                                    }
                                    onOpenFullPicker={() =>
                                      setGifOpenForPost((prev) =>
                                        prev === post.id ? null : post.id,
                                      )
                                    }
                                  />
                                </div>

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

      {/* Fullscreen Photo Lightbox */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="relative max-w-4xl w-full rounded-2xl overflow-hidden bg-slate-950 border border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="סגור"
              className="absolute top-3 left-3 z-10 w-9 h-9 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxItem.src}
              alt={lightboxItem.title}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="p-4 flex items-center justify-between text-white">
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
