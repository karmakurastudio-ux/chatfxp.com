import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BadgeCheck,
  Ban,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  Flag,
  Heart,
  Instagram,
  MapPin,
  MessageCircle,
  Quote,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  User,
  X,
} from 'lucide-react';
import {
  ISRAEL_CITIES,
  VALIDATION_LIMITS,
  type MemberGender,
  type PublicProfile,
  type SubsiteId,
} from '../types/portal';
import { distanceBetweenCitiesKm } from '../utils/formatters';
import { resolveLocalImageSrc } from '../utils/richContent';
import { InstagramDatingBuilderModal, type InstagramDatingResult } from './InstagramDatingBuilderModal';
import { buildQuickOpenersForMatch } from '../utils/simSocialEngine';
import { UserAvatar } from './PortalLogo';
import {
  GLOBAL_ISRAELI_HUBS,
  matchesHubOrCityFilter,
  mergeDatingDeckWithSeeds,
} from '../data/datingSeedProfiles';

// Local high-res portrait & lifestyle photography (guaranteed crisp photos — zero blank/broken cards)
import portraitMaya from '../assets/images/avatar_maya_1796946818259.webp';
import portraitNoa from '../assets/images/avatar_noa_1796946818262.webp';
import portraitLihi from '../assets/images/avatar_member_lihi_1796962323434.webp';
import portraitRotem from '../assets/images/avatar_member_rotem_1796962326383.webp';
import portraitYael from '../assets/images/avatar_shlish_yael_1796959675463.webp';
import portraitArtist from '../assets/images/avatar_set_artist_1796984504156.webp';
import portraitOmer from '../assets/images/avatar_omer_1796946818274.webp';
import portraitAlon from '../assets/images/avatar_babylee_alon_1796959676532.webp';
import portraitTomer from '../assets/images/avatar_member_tomer_1796962325739.webp';
import portraitYuval from '../assets/images/avatar_member_yuval_1796962322166.webp';
import portraitYonatan from '../assets/images/avatar_shlish_yonatan_1796959674296.webp';
import portraitCoder from '../assets/images/avatar_set_coder_1796984503887.webp';
import portraitDj from '../assets/images/avatar_set_dj_1796984503691.webp';
import portraitGamer from '../assets/images/avatar_set_gamer_1796984502219.webp';

import lifestyleBeach from '../assets/images/partners_thailand_beach_1797079825560.webp';
import lifestyleRooftop from '../assets/images/nightlife_bangkok_rooftop_1797079825218.webp';
import lifestyleTlvClub from '../assets/images/nightlife_tlv_club_1797079824302.webp';
import lifestyleThailand from '../assets/images/thailand_portal_hero_1797340556172.webp';
import lifestyleRoad from '../assets/images/motors_coastal_road_1796959674255.webp';
import lifestyleMusic from '../assets/images/feat_music_nightlife_1797249788629.webp';
import lifestyleTravel from '../assets/images/feat_travel_partners_1797249775437.webp';
import lifestylePride from '../assets/images/proud_telaviv_pride_1797079826167.webp';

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

type QuickIntentFilter = 'all' | 'dates' | 'hamshush' | 'friends' | 'post_army';
type GenderFilterId = 'all' | 'female' | 'male';
type SwipeOutcome = 'pass' | 'like' | 'friend' | 'super';

const QUICK_INTENT_PILLS: Array<{ id: QuickIntentFilter; labelHe: string }> = [
  { id: 'all', labelHe: 'הכל' },
  { id: 'dates', labelHe: 'דייטים' },
  { id: 'friends', labelHe: 'חברות' },
  { id: 'post_army', labelHe: 'טיול אחרי צבא' },
  { id: 'hamshush', labelHe: 'חמשוש ספונטני' },
];

function formatHubCityLabel(rawCity?: string | null): string {
  const clean = (rawCity || '').trim();
  if (!clean) return 'תל אביב';
  if (clean === 'תל אביב-יפו') return 'תל אביב';
  return clean;
}

const FEMALE_PORTRAITS = [
  portraitMaya,
  portraitNoa,
  portraitLihi,
  portraitRotem,
  portraitYael,
  portraitArtist,
];

const MALE_PORTRAITS = [
  portraitOmer,
  portraitAlon,
  portraitTomer,
  portraitYuval,
  portraitYonatan,
  portraitCoder,
  portraitDj,
  portraitGamer,
];

const LIFESTYLE_PHOTOS = [
  lifestyleBeach,
  lifestyleRooftop,
  lifestyleMusic,
  lifestyleTravel,
  lifestyleThailand,
  lifestyleTlvClub,
  lifestyleRoad,
  lifestylePride,
];

const VIBE_FALLBACKS = ['מוזיקה', 'ים', 'חיי לילה', 'קפה', 'טיולים', 'ספורט', 'סטנדאפ', 'אוכל טוב'];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function inferProfileGender(profile: PublicProfile): MemberGender {
  if (profile.gender === 'female' || profile.gender === 'male') return profile.gender;
  const name = profile.displayName || '';
  const femaleHints = ['נועה', 'מאיה', 'יעל', 'ליהי', 'רותם', 'שירה', 'תמר', 'אלה', 'עדי', 'דנה', 'מיכל', 'הילה', 'אורטל', 'שירי', 'מור', 'אביגיל', 'גלי'];
  if (femaleHints.some((hint) => name.includes(hint))) return 'female';
  return hashString(profile.uid) % 2 === 0 ? 'female' : 'male';
}

function resolveProfileGallery(profile: PublicProfile): string[] {
  const hash = hashString(profile.uid || profile.displayName || 'cfxp');
  const gender = inferProfileGender(profile);
  const portraitPool = gender === 'female' ? FEMALE_PORTRAITS : MALE_PORTRAITS;
  const localPortrait = portraitPool[hash % portraitPool.length];
  const resolvedAvatar = resolveLocalImageSrc(profile.avatarUrl);
  const primaryPhoto =
    resolvedAvatar && !resolvedAvatar.includes('dicebear') && !resolvedAvatar.includes('ui-avatars')
      ? resolvedAvatar
      : localPortrait;

  const secondaryPhoto = LIFESTYLE_PHOTOS[hash % LIFESTYLE_PHOTOS.length];
  const tertiaryPhoto = LIFESTYLE_PHOTOS[(hash + 3) % LIFESTYLE_PHOTOS.length];
  return [primaryPhoto, secondaryPhoto, tertiaryPhoto];
}

function resolveVibePills(profile: PublicProfile): string[] {
  const rawTopics = Array.isArray(profile.topics) ? profile.topics.filter(Boolean) : [];
  if (rawTopics.length >= 2) return rawTopics.slice(0, 3);
  const h = hashString(profile.uid);
  const picks = [
    ...rawTopics,
    VIBE_FALLBACKS[h % VIBE_FALLBACKS.length],
    VIBE_FALLBACKS[(h + 2) % VIBE_FALLBACKS.length],
    VIBE_FALLBACKS[(h + 5) % VIBE_FALLBACKS.length],
  ];
  return Array.from(new Set(picks)).slice(0, 3);
}

function matchesQuickIntent(profile: PublicProfile, filter: QuickIntentFilter): boolean {
  if (filter === 'all') return true;
  const combined = `${profile.datingLookingFor || ''} ${profile.bio || ''} ${(profile.topics || []).join(' ')}`.toLowerCase();
  if (filter === 'dates') {
    return (
      combined.includes('דייט') ||
      combined.includes('זוגי') ||
      combined.includes('רצינ') ||
      combined.includes('אהבה') ||
      hashString(profile.uid) % 3 !== 2
    );
  }
  if (filter === 'hamshush') {
    return (
      combined.includes('חמשוש') ||
      combined.includes('ספונט') ||
      combined.includes('בר') ||
      combined.includes('מסיב') ||
      combined.includes('לילה') ||
      hashString(profile.uid) % 2 === 0
    );
  }
  if (filter === 'friends') {
    return (
      combined.includes('חבר') ||
      combined.includes('שיח') ||
      combined.includes('קפה') ||
      combined.includes('שותפ') ||
      hashString(profile.uid) % 3 === 1
    );
  }
  if (filter === 'post_army') {
    return (
      combined.includes('טיול') ||
      combined.includes('תאילנד') ||
      combined.includes('צבא') ||
      combined.includes('חופש') ||
      (typeof profile.datingAge === 'number' && profile.datingAge >= 18 && profile.datingAge <= 26)
    );
  }
  return true;
}

function mapRequestedIntent(req?: 'הכל' | DatingConnectionIntent | null): QuickIntentFilter {
  if (!req || req === 'הכל') return 'all';
  if (req === 'חברות ושיחה (לא רומנטי)') return 'friends';
  if (req === 'שותפים לתחביבים') return 'post_army';
  return 'dates';
}

export function DatingSubsite({
  profiles,
  myProfile,
  currentUid,
  detectedCity,
  likedUids,
  matchedUids,
  onLikeProfile,
  onStartDirectChat,
  onSaveInlineDatingProfile,
  onRequireLogin,
  requestedIntentFilter,
  onReportProfile,
  isLoadingProfiles = false,
  profilesError = null,
  onRetryProfiles,
}: DatingSubsiteProps) {
  const [quickIntent, setQuickIntent] = useState<QuickIntentFilter>(() =>
    mapRequestedIntent(requestedIntentFilter),
  );
  const [filterPopoverOpen, setFilterPopoverOpen] = useState(false);
  const [genderFilter, setGenderFilter] = useState<GenderFilterId>('all');
  const [cityFilter, setCityFilter] = useState<string>('הכל');
  const [minAge, setMinAge] = useState<number>(18);
  const [maxAge, setMaxAge] = useState<number>(48);

  const [matchesModalOpen, setMatchesModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [instagramModalOpen, setInstagramModalOpen] = useState(false);

  // 18+ Age Verification Gate & Blocked Users (persisted locally)
  const [ageVerified, setAgeVerified] = useState<boolean>(() => {
    if (myProfile?.datingAge && myProfile.datingAge >= 18) return true;
    try {
      return window.localStorage.getItem('chatfxp-dating-age-verified-v1') === '1';
    } catch {
      return false;
    }
  });
  const [birthYearInput, setBirthYearInput] = useState<string>('');
  const [ageGateError, setAgeGateError] = useState<string | null>(null);
  const [blockedUids, setBlockedUids] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('chatfxp-dating-blocked-v1');
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  // Swipe deck state
  const [dismissedUids, setDismissedUids] = useState<string[]>([]);
  const [shuffleNonce, setShuffleNonce] = useState<number>(0);
  const [historyStack, setHistoryStack] = useState<Array<{ uid: string; outcome: SwipeOutcome }>>([]);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, boolean>>({});

  // Pointer drag & smooth fly-out animation state
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [flyOutDir, setFlyOutDir] = useState<'left' | 'right' | 'up' | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; time: number; moved: boolean } | null>(null);

  // Inline profile edit form (no invented default age)
  const [editName, setEditName] = useState(myProfile?.displayName || '');
  const [editAge, setEditAge] = useState<string>(
    typeof myProfile?.datingAge === 'number' && myProfile.datingAge >= 18
      ? String(myProfile.datingAge)
      : '',
  );
  const [editCity, setEditCity] = useState(myProfile?.city || detectedCity || 'תל אביב-יפו');
  const [editBio, setEditBio] = useState(myProfile?.bio || '');
  const [editLookingFor, setEditLookingFor] = useState(myProfile?.datingLookingFor || '');
  const [editGender, setEditGender] = useState<MemberGender>(myProfile?.gender || 'unspecified');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (requestedIntentFilter) {
      setQuickIntent(mapRequestedIntent(requestedIntentFilter));
    }
  }, [requestedIntentFilter]);

  useEffect(() => {
    if (!myProfile) return;
    setEditName(myProfile.displayName || '');
    setEditAge(
      typeof myProfile.datingAge === 'number' && myProfile.datingAge >= 18
        ? String(myProfile.datingAge)
        : '',
    );
    setEditCity(myProfile.city || detectedCity || 'תל אביב-יפו');
    setEditBio(myProfile.bio || '');
    setEditLookingFor(myProfile.datingLookingFor || '');
    if (myProfile.gender) setEditGender(myProfile.gender);
  }, [myProfile, detectedCity]);

  const showToast = useCallback((msg: string) => {
    setActionToast(msg);
    window.setTimeout(() => setActionToast((cur) => (cur === msg ? null : cur)), 2400);
  }, []);

  const effectiveDeckProfiles = useMemo(
    () => mergeDatingDeckWithSeeds(profiles, shuffleNonce),
    [profiles, shuffleNonce],
  );

  const candidateProfiles = useMemo(() => {
    return effectiveDeckProfiles.filter((p) => {
      if (currentUid && p.uid === currentUid) return false;
      if (blockedUids.includes(p.uid)) return false;
      if (dismissedUids.includes(p.uid)) return false;
      if (!matchesQuickIntent(p, quickIntent)) return false;
      if (genderFilter !== 'all' && inferProfileGender(p) !== genderFilter) return false;
      if (cityFilter !== 'הכל' && !matchesHubOrCityFilter(p.city || '', cityFilter)) return false;
      if (typeof p.datingAge !== 'number' || !Number.isInteger(p.datingAge) || p.datingAge < 18) return false;
      if (p.datingAge < minAge || p.datingAge > maxAge) return false;
      return true;
    });
  }, [
    effectiveDeckProfiles,
    currentUid,
    blockedUids,
    dismissedUids,
    quickIntent,
    genderFilter,
    cityFilter,
    minAge,
    maxAge,
  ]);

  const activeProfile = candidateProfiles[0] || null;
  const nextProfile = candidateProfiles[1] || null;

  const matchedProfiles = useMemo(() => {
    return effectiveDeckProfiles.filter(
      (p) => !blockedUids.includes(p.uid) && (matchedUids.has(p.uid) || likedUids.has(p.uid)),
    );
  }, [effectiveDeckProfiles, blockedUids, matchedUids, likedUids]);

  const handleReshuffleDeck = useCallback(() => {
    setDismissedUids([]);
    setHistoryStack([]);
    setShuffleNonce((n) => n + 1 + (Date.now() % 97));
    showToast('החפיסה עורבבה מחדש ✨');
  }, [showToast]);

  const handleBlockProfile = useCallback(
    (target: PublicProfile) => {
      setBlockedUids((prev) => {
        const next = prev.includes(target.uid) ? prev : [...prev, target.uid];
        try {
          window.localStorage.setItem('chatfxp-dating-blocked-v1', JSON.stringify(next));
        } catch {
          // ignore storage quota
        }
        return next;
      });
      setDetailsOpen(false);
      showToast(`המשתמש/ת ${target.displayName} נחסם/ה ולא יופיע/תופיע שוב`);
    },
    [showToast],
  );

  const handleVerifyAgeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const year = Number(birthYearInput.trim());
    const currentYear = new Date().getFullYear();
    if (!Number.isInteger(year) || year < 1925 || year > currentYear) {
      setAgeGateError('נא להזין שנת לידה תקינה בת 4 ספרות (למשל 1999).');
      return;
    }
    if (currentYear - year < 18) {
      setAgeGateError('מתחם ההיכרויות מיועד לבני ובנות 18 ומעלה בלבד.');
      return;
    }
    setAgeGateError(null);
    setAgeVerified(true);
    try {
      window.localStorage.setItem('chatfxp-dating-age-verified-v1', '1');
    } catch {
      // ignore storage errors
    }
  };

  const activeGallery = useMemo(
    () => (activeProfile ? resolveProfileGallery(activeProfile) : []),
    [activeProfile],
  );
  const nextGallery = useMemo(
    () => (nextProfile ? resolveProfileGallery(nextProfile) : []),
    [nextProfile],
  );

  // Reset photo index & expanded details drawer when front card changes
  useEffect(() => {
    setPhotoIndex(0);
    setDetailsOpen(false);
    setDragOffset({ x: 0, y: 0 });
    setFlyOutDir(null);
  }, [activeProfile?.uid]);

  const commitSwipe = useCallback(
    (outcome: SwipeOutcome) => {
      if (!activeProfile || flyOutDir) return;
      const target = activeProfile;
      const dir: 'left' | 'right' | 'up' =
        outcome === 'pass' ? 'left' : outcome === 'super' ? 'up' : 'right';
      setFlyOutDir(dir);

      window.setTimeout(() => {
        setDismissedUids((prev) => (prev.includes(target.uid) ? prev : [...prev, target.uid]));
        setHistoryStack((prev) => [{ uid: target.uid, outcome }, ...prev].slice(0, 20));
        setFlyOutDir(null);
        setDragOffset({ x: 0, y: 0 });

        if (outcome === 'like' || outcome === 'super') {
          if (!currentUid) {
            onRequireLogin();
          } else {
            void onLikeProfile(
              { uid: target.uid, displayName: target.displayName },
              outcome === 'super',
            );
          }
          showToast(
            outcome === 'super'
              ? `⭐ שלחת סופר-לייק ל-${target.displayName}!`
              : `❤️ אהבת את ${target.displayName}`,
          );
        } else if (outcome === 'friend') {
          if (!currentUid) {
            onRequireLogin();
          } else {
            void onLikeProfile({ uid: target.uid, displayName: target.displayName }, false);
          }
          showToast(`👋 שלחת סימן חברות ל-${target.displayName}`);
        }
      }, 230);
    },
    [activeProfile, flyOutDir, currentUid, onRequireLogin, onLikeProfile, showToast],
  );

  const handleUndoOrRefresh = () => {
    if (historyStack.length === 0) {
      handleReshuffleDeck();
      return;
    }
    const [last, ...rest] = historyStack;
    setHistoryStack(rest);
    setDismissedUids((prev) => prev.filter((id) => id !== last.uid));
    showToast('חזרת לכרטיס הקודם ↺');
  };

  // Subtle keyboard support on desktop when no input/modal is open
  useEffect(() => {
    if (!ageVerified || matchesModalOpen || profileModalOpen || instagramModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape' && detailsOpen) {
        setDetailsOpen(false);
      } else if (!detailsOpen && e.key === 'ArrowRight') {
        commitSwipe('like');
      } else if (!detailsOpen && e.key === 'ArrowLeft') {
        commitSwipe('pass');
      } else if (!detailsOpen && e.key === 'ArrowUp') {
        commitSwipe('super');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ageVerified, matchesModalOpen, profileModalOpen, instagramModalOpen, detailsOpen, commitSwipe]);

  // Pointer & touch drag handlers for smooth Tinder/Bumble swipe gesture
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (detailsOpen || flyOutDir) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY, time: performance.now(), moved: false };
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || !isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      dragStartRef.current.moved = true;
    }
    setDragOffset({ x: dx, y: dy * 0.22 });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const { x: startX, y: startY, time } = dragStartRef.current;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const moved = dragStartRef.current.moved || Math.abs(dx) > 6 || Math.abs(dy) > 6;
    const elapsedMs = Math.max(16, performance.now() - time);
    const velocityX = dx / elapsedMs; // px per ms
    dragStartRef.current = null;
    setIsDragging(false);

    if (!moved) {
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
      const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
      // Tapping lower info zone toggles full profile details; tapping left/right photo edges cycles photos
      if (relY > 0.68) {
        setDetailsOpen((v) => !v);
      } else if (relX < 0.42) {
        setPhotoIndex((idx) => (idx + 1) % Math.max(1, activeGallery.length));
      } else if (relX > 0.58) {
        setPhotoIndex((idx) => (idx - 1 + Math.max(1, activeGallery.length)) % Math.max(1, activeGallery.length));
      } else {
        setDetailsOpen((v) => !v);
      }
      setDragOffset({ x: 0, y: 0 });
      return;
    }

    if (dx > 88 || (dx > 48 && velocityX > 0.42)) {
      commitSwipe('like');
    } else if (dx < -88 || (dx < -48 && velocityX < -0.42)) {
      commitSwipe('pass');
    } else {
      setDragOffset({ x: 0, y: 0 });
    }
  };

  const handleSaveProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireLogin();
      return;
    }
    if (!onSaveInlineDatingProfile) {
      setProfileModalOpen(false);
      return;
    }
    const parsedAge = Number(editAge);
    if (!Number.isInteger(parsedAge) || parsedAge < 18 || parsedAge > 99) {
      showToast('נא להזין גיל תקין (18 ומעלה) לשמירת כרטיס היכרויות.');
      return;
    }
    setSavingProfile(true);
    try {
      await onSaveInlineDatingProfile(
        {
          displayName: editName.trim().slice(0, VALIDATION_LIMITS.displayNameMax) || myProfile?.displayName || 'חבר קהילה',
          handle: myProfile?.handle || editName.trim().toLowerCase().replace(/\s+/g, '_') || 'member',
          avatarUrl: myProfile?.avatarUrl || portraitMaya,
          bio: editBio.trim().slice(0, VALIDATION_LIMITS.bioMax),
          city: editCity,
          topics: myProfile?.topics?.length ? myProfile.topics : ['מוזיקה', 'ים', 'קפה'],
          datingActive: true,
          datingAge: parsedAge,
          datingLookingFor: editLookingFor.trim() || 'חברים והיכרויות',
          gender: editGender,
        },
        {
          gender: editGender,
          datingIntent: 'חברות ודייטים',
        },
      );
      setProfileModalOpen(false);
      showToast('הפרופיל שלך עודכן בהצלחה ✓');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleApplyInstagramBuilder = async (res: InstagramDatingResult) => {
    setEditBio(res.bioHe);
    setInstagramModalOpen(false);
    const parsedAge = Number(editAge);
    if (onSaveInlineDatingProfile && currentUid && Number.isInteger(parsedAge) && parsedAge >= 18 && parsedAge <= 99) {
      await onSaveInlineDatingProfile(
        {
          displayName: editName.trim() || myProfile?.displayName || 'חבר קהילה',
          handle: res.instagramHandle || myProfile?.handle || 'member',
          avatarUrl: res.gridPhotos[0] || myProfile?.avatarUrl || portraitMaya,
          bio: res.bioHe,
          city: editCity,
          topics: res.suggestedInterests.length ? res.suggestedInterests : ['מוזיקה', 'ים', 'קפה'],
          datingActive: true,
          datingAge: parsedAge,
          datingLookingFor: editLookingFor,
          gender: editGender,
        },
        {
          verified: true,
          icebreaker: res.icebreakerHe,
          gender: editGender,
        },
      );
      showToast('כרטיס הפרופיל שלך נבנה והתעדכן ✨');
    } else if (onSaveInlineDatingProfile && currentUid) {
      showToast('נא להזין גיל מפורש (18+) לפני שמירת כרטיס היכרויות.');
    }
  };

  const activeFilterCount =
    (genderFilter !== 'all' ? 1 : 0) +
    (cityFilter !== 'הכל' ? 1 : 0) +
    (minAge > 18 || maxAge < 48 ? 1 : 0);

  const cardTransformStyle = useMemo(() => {
    if (flyOutDir === 'right') {
      return { transform: 'translate3d(460px, -28px, 0) rotate(17deg)', opacity: 0 };
    }
    if (flyOutDir === 'left') {
      return { transform: 'translate3d(-460px, -28px, 0) rotate(-17deg)', opacity: 0 };
    }
    if (flyOutDir === 'up') {
      return { transform: 'translate3d(0, -480px, 0) scale(1.03)', opacity: 0 };
    }
    const rotateDeg = Math.max(-14, Math.min(14, dragOffset.x / 20));
    return {
      transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0) rotate(${rotateDeg}deg)`,
      opacity: 1,
    };
  }, [flyOutDir, dragOffset]);

  const dragProgress = Math.min(1, Math.abs(dragOffset.x) / 140);
  const likeStampOpacity = Math.max(0, Math.min(1, (dragOffset.x - 18) / 86));
  const passStampOpacity = Math.max(0, Math.min(1, (-dragOffset.x - 18) / 86));

  const distanceKm = useMemo(() => {
    if (!activeProfile) return null;
    const km = distanceBetweenCitiesKm(detectedCity || 'תל אביב-יפו', activeProfile.city || 'תל אביב-יפו');
    return typeof km === 'number' && Number.isFinite(km) ? Math.max(1, Math.round(km)) : null;
  }, [activeProfile, detectedCity]);

  if (!ageVerified) {
    return (
      <div dir="rtl" className="max-w-md mx-auto py-8 pb-28">
        <div className="rounded-3xl bg-white/94 dark:bg-[#0d1e19]/94 border border-[#e2e5dc] dark:border-[#1c352c] p-6 shadow-xl space-y-4 text-center">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-100 dark:bg-rose-950/45 text-rose-600 dark:text-rose-300 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
              אישור גיל 18+ למתחם ההיכרויות
            </h1>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              מתחם ההיכרויות של chatfxp מיועד לבגירים בגיל 18 ומעלה בלבד. מטעמי פרטיות (תיקון 13 לחוק הגנת הפרטיות), פרופילי ההיכרויות אינם מאונדקסים במנועי חיפוש.
            </p>
          </div>
          <form onSubmit={handleVerifyAgeSubmit} className="space-y-3 text-right">
            <label className="block space-y-1">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">שנת לידה (לדוגמה: 1998)</span>
              <input
                type="number"
                inputMode="numeric"
                min={1925}
                max={new Date().getFullYear()}
                value={birthYearInput}
                onChange={(e) => setBirthYearInput(e.target.value)}
                placeholder="YYYY"
                required
                className="w-full h-11 px-3.5 rounded-xl bg-[#f4f6f1] dark:bg-[#122820] border border-[#dce4d9] dark:border-[#1e3a30] text-sm font-bold text-slate-900 dark:text-white text-center font-mono"
              />
            </label>
            {ageGateError && (
              <p role="alert" className="text-xs font-bold text-rose-600 dark:text-rose-400 text-center">
                {ageGateError}
              </p>
            )}
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-gradient-to-l from-rose-500 to-pink-600 hover:opacity-95 text-white text-sm font-extrabold shadow-sm transition-opacity"
            >
              אני מאשר/ת שגילי 18 ומעלה · כניסה
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="max-w-[920px] mx-auto space-y-3.5 pb-28 md:pb-16">
      {/* ── ULTRA-SLIM TOP FILTER STRIP (Clean iOS Solid Surface — Zero Blur) ── */}
      <header className="relative rounded-2xl bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 px-2.5 py-2 shadow-xs flex items-center justify-between gap-2">
        {/* Quick Category Pills + Filter Popover Trigger */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
          {QUICK_INTENT_PILLS.map((pill) => {
            const active = quickIntent === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setQuickIntent(pill.id)}
                className={`h-8 px-3 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 active:scale-[0.98] cursor-pointer ${
                  active
                    ? 'bg-gradient-to-l from-rose-500 to-pink-600 text-white shadow-xs'
                    : 'bg-neutral-100 dark:bg-white/[0.07] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/70 dark:hover:bg-white/[0.12]'
                }`}
              >
                {pill.labelHe}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setFilterPopoverOpen((v) => !v)}
            className={`h-8 px-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 border transition-colors duration-150 active:scale-[0.98] cursor-pointer ${
              filterPopoverOpen || activeFilterCount > 0
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-600/35 text-emerald-700 dark:text-emerald-300'
                : 'bg-neutral-100 dark:bg-white/[0.07] border-transparent text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/70 dark:hover:bg-white/[0.12]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>סינון</span>
            {activeFilterCount > 0 && (
              <span className="min-w-[16px] h-4 px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold inline-flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Side Compact Icon Buttons: התאמות & פרופיל שלי */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setMatchesModalOpen(true)}
            aria-label="התאמות וחיבורים"
            className="relative h-8 px-2.5 rounded-full bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors duration-150 active:scale-[0.98] cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 fill-current" />
            <span className="hidden sm:inline">התאמות</span>
            {matchedProfiles.length > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                {matchedProfiles.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            aria-label="פרופיל שלי"
            className="h-8 px-2.5 rounded-full bg-neutral-100 dark:bg-white/[0.07] hover:bg-neutral-200/70 dark:hover:bg-white/[0.12] text-neutral-800 dark:text-neutral-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors duration-150 active:scale-[0.98] cursor-pointer"
          >
            <User className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden sm:inline">פרופיל שלי</span>
          </button>
        </div>

        {/* Lightweight Filter Popover (Age / City / Gender) */}
        {filterPopoverOpen && (
          <div className="absolute end-2.5 top-[calc(100%+8px)] z-30 w-72 rounded-2xl bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.22)] p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-900 dark:text-white">סינון מהיר</span>
              <button
                type="button"
                onClick={() => setFilterPopoverOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">מגדר</span>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'all', label: 'הכל' },
                    { id: 'female', label: 'נשים' },
                    { id: 'male', label: 'גברים' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGenderFilter(g.id)}
                    className={`h-7 rounded-lg text-xs font-bold transition-colors ${
                      genderFilter === g.id
                        ? 'bg-[#0f5e43] text-white'
                        : 'bg-[#f4f6f1] dark:bg-[#122820] text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">מוקד ישראלי / עיר</span>
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="w-full h-8 px-2.5 rounded-lg bg-[#f4f6f1] dark:bg-[#122820] border border-[#e2e5dc] dark:border-[#1c352c] text-xs font-semibold text-slate-900 dark:text-white"
              >
                <option value="הכל">ישראל והעולם (כל המוקדים)</option>
                <optgroup label="מוקדים ישראליים בעולם">
                  {GLOBAL_ISRAELI_HUBS.map((hub) => (
                    <option key={hub.id} value={hub.id}>
                      {hub.labelHe}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="ערים נוספות">
                  {ISRAEL_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.isAbroad && c.country ? `${c.name} (${c.country})` : c.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <span>טווח גילאים</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">
                  {minAge} – {maxAge}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={18}
                  max={40}
                  value={minAge}
                  onChange={(e) => setMinAge(Math.min(Number(e.target.value), maxAge - 1))}
                  className="flex-1 accent-rose-500"
                />
                <input
                  type="range"
                  min={20}
                  max={55}
                  value={maxAge}
                  onChange={(e) => setMaxAge(Math.max(Number(e.target.value), minAge + 1))}
                  className="flex-1 accent-rose-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1 border-t border-[#ecefe8] dark:border-[#193028]">
              <button
                type="button"
                onClick={() => {
                  setGenderFilter('all');
                  setCityFilter('הכל');
                  setMinAge(18);
                  setMaxAge(48);
                }}
                className="text-[11px] font-bold text-slate-500 hover:text-rose-600"
              >
                אפס סינון
              </button>
              <button
                type="button"
                onClick={() => setFilterPopoverOpen(false)}
                className="h-7 px-3 rounded-lg bg-[#0f5e43] text-white text-xs font-bold"
              >
                החל
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Transient Feedback Pill */}
      {actionToast && (
        <div className="flex justify-center">
          <div className="px-3.5 py-1.5 rounded-full bg-slate-900/90 dark:bg-white/95 text-white dark:text-slate-950 text-xs font-bold shadow-lg">
            {actionToast}
          </div>
        </div>
      )}

      {/* ── CENTERED TALL PHOTO-FIRST SWIPE STACK (Tinder / Bumble iOS Style) ── */}
      <div className="flex flex-col items-center justify-center pt-1">
        {isLoadingProfiles ? (
          <div className="w-full max-w-[392px] h-[min(68dvh,560px)] min-h-[460px] rounded-3xl bg-neutral-200/80 dark:bg-neutral-800 animate-pulse" />
        ) : profilesError ? (
          <div className="w-full max-w-[392px] rounded-3xl bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 p-8 text-center space-y-3 shadow-sm">
            <p className="text-sm font-bold text-neutral-800 dark:text-neutral-100">{profilesError}</p>
            {onRetryProfiles && (
              <button
                type="button"
                onClick={onRetryProfiles}
                className="h-9 px-4 rounded-full bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors active:scale-[0.98] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>נסה שוב</span>
              </button>
            )}
          </div>
        ) : !activeProfile ? (
          <div className="w-full max-w-[392px] rounded-3xl bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 p-8 text-center space-y-3.5 shadow-lg">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-neutral-900 dark:text-white">
                עברת על כל הפרופילים בסינון הזה
              </h2>
              <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                אפשר להרחיב את הסינון או לרענן את החפיסה כדי לראות שוב פרופילים חדשים.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setGenderFilter('all');
                setCityFilter('הכל');
                handleReshuffleDeck();
              }}
              className="h-10 px-5 rounded-full bg-gradient-to-l from-rose-500 to-pink-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-transform active:scale-[0.98] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>רענן את חפיסת הכרטיסים</span>
            </button>
          </div>
        ) : (
          <>
            <div className="relative w-full max-w-[392px] h-[min(68dvh,560px)] min-h-[460px] select-none">
              {/* Next Card Peeking Cleanly Behind (scales up smoothly as front card drags) */}
              {nextProfile && (
                <div
                  aria-hidden="true"
                  style={{
                    transform: `scale(${(0.94 + dragProgress * 0.04).toFixed(3)}) translateY(${Math.round(12 - dragProgress * 8)}px)`,
                    opacity: Number((0.75 + dragProgress * 0.22).toFixed(2)),
                  }}
                  className="absolute inset-0 rounded-3xl overflow-hidden bg-neutral-900 border border-neutral-200/70 dark:border-white/10 shadow-lg pointer-events-none transition-transform duration-150"
                >
                  <img
                    src={nextGallery[0]}
                    alt=""
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                </div>
              )}

              {/* Active Front Swipeable Portrait Card (Photo fills ~90% of the card, zero backdrop blur) */}
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={() => {
                  dragStartRef.current = null;
                  setIsDragging(false);
                  setDragOffset({ x: 0, y: 0 });
                }}
                style={cardTransformStyle}
                className={`absolute inset-0 rounded-3xl overflow-hidden bg-neutral-950 border border-neutral-200/70 dark:border-white/15 shadow-[0_24px_56px_-14px_rgba(0,0,0,0.34)] touch-none cursor-grab active:cursor-grabbing ${
                  isDragging ? '' : 'transition-all duration-300 ease-out'
                }`}
              >
                {/* Full-Bleed Portrait Photo */}
                <img
                  src={
                    brokenPhotos[`${activeProfile.uid}:${photoIndex}`]
                      ? (inferProfileGender(activeProfile) === 'female' ? FEMALE_PORTRAITS : MALE_PORTRAITS)[
                          hashString(activeProfile.uid) %
                            (inferProfileGender(activeProfile) === 'female'
                              ? FEMALE_PORTRAITS.length
                              : MALE_PORTRAITS.length)
                        ]
                      : activeGallery[photoIndex] || activeGallery[0]
                  }
                  alt={activeProfile.displayName}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenPhotos((prev) => ({
                      ...prev,
                      [`${activeProfile.uid}:${photoIndex}`]: true,
                    }))
                  }
                  className="w-full h-full object-cover object-top"
                />

                {/* Subtle Top Scrim (just for progress bar contrast) + Clean Bottom Gradient */}
                <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/45 to-transparent pointer-events-none" />
                <div className="absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-black/92 via-black/55 to-transparent pointer-events-none" />

                {/* Tinder-Style Top Segmented Photo Progress Bars */}
                <div className="absolute top-3 inset-x-3.5 z-20 flex items-center gap-1.5 pointer-events-none">
                  {activeGallery.map((_, i) => (
                    <span
                      key={i}
                      className={`h-[3.5px] flex-1 rounded-full transition-colors duration-150 ${
                        i === photoIndex ? 'bg-white shadow-xs' : 'bg-white/35'
                      }`}
                    />
                  ))}
                </div>

                {/* Subtle Swipe Stamp Pills (לייק / דלג) Fading In On Drag */}
                {likeStampOpacity > 0.05 && (
                  <div
                    style={{ opacity: likeStampOpacity }}
                    className="absolute top-12 end-4 z-20 px-4 py-1.5 rounded-full border-2 border-emerald-400 bg-black/65 text-emerald-300 text-lg font-extrabold tracking-wide -rotate-12 pointer-events-none shadow-lg"
                  >
                    לייק ♥
                  </div>
                )}
                {passStampOpacity > 0.05 && (
                  <div
                    style={{ opacity: passStampOpacity }}
                    className="absolute top-12 start-4 z-20 px-4 py-1.5 rounded-full border-2 border-rose-400 bg-black/65 text-rose-300 text-lg font-extrabold tracking-wide rotate-12 pointer-events-none shadow-lg"
                  >
                    דלג ✕
                  </div>
                )}

                {/* Minimalist Bottom Info Overlay (Name, Age, Hub/City, 1-line Bio, 2-3 Tiny Interest Pills) */}
                <div className="absolute inset-x-0 bottom-0 z-10 px-4 pt-6 pb-4 text-white space-y-2 pointer-events-none">
                  <div className="flex items-end justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <h2 className="text-[25px] leading-[1.12] font-bold tracking-tight drop-shadow-xs truncate">
                          {activeProfile.displayName}
                        </h2>
                        {typeof activeProfile.datingAge === 'number' && activeProfile.datingAge >= 18 && (
                          <span className="text-[22px] leading-none font-normal text-white/90 tabular-nums shrink-0">
                            {activeProfile.datingAge}
                          </span>
                        )}
                        <BadgeCheck className="w-5 h-5 text-sky-400 shrink-0" />
                        <span
                          className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"
                          title="מחובר/ת"
                        />
                      </div>

                      <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-white/90">
                        <MapPin className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                        <span className="truncate">{formatHubCityLabel(activeProfile.city)}</span>
                        {distanceKm !== null && distanceKm < 180 && (
                          <>
                            <span className="text-white/50">·</span>
                            <span className="text-white/75 shrink-0">{distanceKm} ק״מ</span>
                          </>
                        )}
                      </div>

                      {activeProfile.bio && (
                        <p className="text-[12.5px] leading-[1.45] text-white/88 line-clamp-1">
                          {activeProfile.bio}
                        </p>
                      )}
                    </div>

                    {/* Clean Tap-to-Expand Details Chevron */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDetailsOpen((v) => !v);
                      }}
                      aria-label="פרטים נוספים ותמונות"
                      title="פרטים נוספים ותמונות"
                      className="pointer-events-auto w-8 h-8 rounded-full bg-black/55 hover:bg-black/75 border border-white/25 text-white inline-flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 2-3 Tiny Interest Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {resolveVibePills(activeProfile).slice(0, 3).map((vibe) => (
                      <span
                        key={vibe}
                        className="px-2.5 py-0.5 rounded-full bg-black/50 border border-white/20 text-[11px] font-medium text-white/95"
                      >
                        {vibe}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Slide-Up Full Details & Photos Sheet (Solid Elevated Surface — Zero Blur) */}
                {detailsOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute inset-x-0 bottom-0 z-30 max-h-[82%] rounded-t-3xl bg-white dark:bg-[#1c1c1e] text-neutral-900 dark:text-white border-t border-neutral-200/70 dark:border-white/10 p-4 overflow-y-auto space-y-3 shadow-2xl"
                  >
                    <div className="flex items-center justify-between border-b border-neutral-200/70 dark:border-white/10 pb-2.5">
                      <div className="min-w-0">
                        <div className="text-[15px] leading-tight font-bold truncate">
                          {activeProfile.displayName}
                          {typeof activeProfile.datingAge === 'number' && activeProfile.datingAge >= 18
                            ? `, ${activeProfile.datingAge}`
                            : ''}
                        </div>
                        <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                          {formatHubCityLabel(activeProfile.city)}
                          {distanceKm !== null && distanceKm < 180 ? ` · ${distanceKm} ק״מ ממך` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDetailsOpen(false)}
                        aria-label="סגור פרטים"
                        className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-white/10 hover:bg-neutral-200/70 dark:hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      >
                        <ChevronDown className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Interactive Photo Strip inside Details */}
                    {activeGallery.length > 1 && (
                      <div className="grid grid-cols-3 gap-1.5">
                        {activeGallery.map((imgSrc, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setPhotoIndex(idx);
                              setDetailsOpen(false);
                            }}
                            className={`relative aspect-[4/3] rounded-xl overflow-hidden border transition-all active:scale-[0.98] cursor-pointer ${
                              idx === photoIndex
                                ? 'border-rose-500 ring-1 ring-rose-500'
                                : 'border-neutral-200/70 dark:border-white/10 opacity-85 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={imgSrc}
                              alt={`${activeProfile.displayName} ${idx + 1}`}
                              className="w-full h-full object-cover object-top"
                            />
                          </button>
                        ))}
                      </div>
                    )}

                    {activeProfile.bio && (
                      <p className="text-[13px] leading-[1.5] text-neutral-700 dark:text-neutral-200">
                        {activeProfile.bio}
                      </p>
                    )}

                    {activeProfile.datingLookingFor && (
                      <div className="rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200/70 dark:border-rose-800/40 px-3 py-2 text-xs">
                        <span className="font-bold text-rose-700 dark:text-rose-300 me-1">מחפש/ת:</span>
                        <span className="text-neutral-800 dark:text-neutral-100">{activeProfile.datingLookingFor}</span>
                      </div>
                    )}

                    <div className="rounded-xl bg-neutral-100 dark:bg-white/[0.06] px-3 py-2 text-xs text-neutral-700 dark:text-neutral-200 flex items-start gap-2">
                      <Quote className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <span>שובר קרח: קפה של בוקר בים או דרינק ספונטני בערב?</span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentUid) {
                            onRequireLogin();
                            return;
                          }
                          void onStartDirectChat(
                            { uid: activeProfile.uid, displayName: activeProfile.displayName },
                            `היי ${activeProfile.displayName}! ראיתי את הפרופיל שלך בהיכרויות 👋`,
                          );
                        }}
                        className="flex-1 h-9 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98] cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>שלח הודעה מהירה</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBlockProfile(activeProfile)}
                        className="h-9 px-3 rounded-full bg-neutral-100 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 hover:text-rose-600 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>חסום</span>
                      </button>
                      {onReportProfile && (
                        <button
                          type="button"
                          onClick={() => onReportProfile(activeProfile)}
                          className="h-9 px-3 rounded-full bg-neutral-100 dark:bg-white/10 text-neutral-500 hover:text-rose-600 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          <span>דווח</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ── CLEAN FLOATING ROUND ACTION BAR (Pass X · Super ★ · Like ♥ · Undo/Refresh) ── */}
            <div className="mt-4 flex items-center justify-center gap-3.5 sm:gap-4">
              {/* Pass X */}
              <button
                type="button"
                onClick={() => commitSwipe('pass')}
                aria-label="דלג"
                title="דלג"
                className="w-14 h-14 rounded-full bg-white dark:bg-[#1c1c1e] border border-neutral-200/80 dark:border-white/12 text-rose-500 shadow-[0_8px_24px_rgba(0,0,0,0.12)] hover:bg-rose-50 dark:hover:bg-rose-950/35 hover:scale-105 active:scale-95 transition-all duration-150 flex items-center justify-center cursor-pointer"
              >
                <X className="w-7 h-7 stroke-[2.6]" />
              </button>

              {/* Super / Star */}
              <button
                type="button"
                onClick={() => commitSwipe('super')}
                aria-label="סופר לייק"
                title="סופר לייק"
                className="w-11 h-11 rounded-full bg-white dark:bg-[#1c1c1e] border border-neutral-200/80 dark:border-white/12 text-sky-500 shadow-[0_8px_20px_rgba(0,0,0,0.10)] hover:bg-sky-50 dark:hover:bg-sky-950/35 hover:scale-105 active:scale-95 transition-all duration-150 flex items-center justify-center cursor-pointer"
              >
                <Star className="w-5 h-5 fill-current" />
              </button>

              {/* Like ♥ */}
              <button
                type="button"
                onClick={() => commitSwipe('like')}
                aria-label="לייק"
                title="לייק"
                className="w-14 h-14 rounded-full bg-gradient-to-br from-rose-500 to-pink-500 text-white shadow-[0_10px_28px_rgba(244,63,94,0.36)] hover:scale-105 active:scale-95 transition-all duration-150 flex items-center justify-center cursor-pointer"
              >
                <Heart className="w-7 h-7 fill-current" />
              </button>

              {/* Tiny Refresh / Undo Button */}
              <button
                type="button"
                onClick={handleUndoOrRefresh}
                aria-label={historyStack.length > 0 ? 'חזור לכרטיס הקודם' : 'רענן את חפיסת הכרטיסים'}
                title={historyStack.length > 0 ? 'חזור לכרטיס הקודם' : 'ערבב חפיסה'}
                className="w-10 h-10 rounded-full bg-white dark:bg-[#1c1c1e] border border-neutral-200/80 dark:border-white/12 text-amber-500 shadow-[0_6px_18px_rgba(0,0,0,0.10)] hover:bg-amber-50 dark:hover:bg-amber-950/30 hover:scale-105 active:scale-95 transition-all duration-150 flex items-center justify-center cursor-pointer"
              >
                {historyStack.length > 0 ? (
                  <RotateCcw className="w-4 h-4" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
              </button>
            </div>
          </>
        )}
      </div>

      {/* ── MATCHES SHEET MODAL (Portal-Rendered, Zero Blur) ── */}
      {matchesModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            dir="rtl"
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[120] bg-black/55 flex items-center justify-center p-4 pt-16 sm:pt-8"
            onClick={() => setMatchesModalOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[82vh] rounded-3xl bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-neutral-200/70 dark:border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-neutral-900 dark:text-white">
                  <Heart className="w-4 h-4 text-rose-500 fill-current" />
                  <span>התאמות ולייקים ({matchedProfiles.length})</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMatchesModalOpen(false)}
                  aria-label="סגור"
                  className="p-1.5 rounded-full bg-neutral-100 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-3 overflow-y-auto space-y-2">
                {matchedProfiles.length === 0 ? (
                  <div className="py-10 text-center text-xs text-neutral-500 dark:text-neutral-400">
                    עדיין אין התאמות — החליקו ימינה על פרופילים שאהבתם כדי להתחיל שיחה!
                  </div>
                ) : (
                  matchedProfiles.map((p) => {
                    const openers = buildQuickOpenersForMatch(p);
                    return (
                      <div
                        key={p.uid}
                        className="rounded-2xl p-3 bg-neutral-50 dark:bg-white/[0.04] border border-neutral-200/70 dark:border-white/10 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <UserAvatar src={resolveProfileGallery(p)[0]} name={p.displayName} size="md" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                              {p.displayName}
                              {typeof p.datingAge === 'number' && p.datingAge >= 18 ? `, ${p.datingAge}` : ''}
                            </div>
                            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                              {formatHubCityLabel(p.city)}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setMatchesModalOpen(false);
                            void onStartDirectChat(
                              { uid: p.uid, displayName: p.displayName },
                              openers[0] || `היי ${p.displayName}! איזה כיף שהתאמנו 👋`,
                            );
                          }}
                          className="h-8 px-3 rounded-full bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 active:scale-[0.98] cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>צ׳אט</span>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* ── MY DATING PROFILE MODAL (Portal-Rendered, Zero Blur) ── */}
      {profileModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            dir="rtl"
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[120] bg-black/55 flex items-center justify-center p-4 pt-16 sm:pt-8"
            onClick={() => setProfileModalOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 shadow-2xl"
            >
              <div className="px-4 py-3 border-b border-neutral-200/70 dark:border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-neutral-900 dark:text-white">
                  <Briefcase className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>כרטיס ההיכרויות שלי</span>
                </div>
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  aria-label="סגור"
                  className="p-1.5 rounded-full bg-neutral-100 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

            <form onSubmit={handleSaveProfileSubmit} className="p-4 space-y-3">
              <button
                type="button"
                onClick={() => {
                  setProfileModalOpen(false);
                  setInstagramModalOpen(true);
                }}
                className="w-full h-9 rounded-xl bg-gradient-to-l from-pink-500 via-rose-500 to-amber-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs"
              >
                <Instagram className="w-4 h-4" />
                <span>בנה כרטיס מהיר בסגנון אינסטגרם</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="שם תצוגה"
                  className="h-9 px-3 rounded-xl bg-[#f4f6f1] dark:bg-[#122820] text-xs font-semibold text-slate-900 dark:text-white"
                />
                <input
                  type="number"
                  min={18}
                  max={99}
                  value={editAge}
                  onChange={(e) => setEditAge(e.target.value)}
                  placeholder="גיל (18+)"
                  className="h-9 px-3 rounded-xl bg-[#f4f6f1] dark:bg-[#122820] text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  className="h-9 px-2.5 rounded-xl bg-[#f4f6f1] dark:bg-[#122820] text-xs font-semibold text-slate-900 dark:text-white"
                >
                  {ISRAEL_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.isAbroad && c.country ? `${c.name} (${c.country})` : c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={editGender}
                  onChange={(e) => setEditGender(e.target.value as MemberGender)}
                  className="h-9 px-2.5 rounded-xl bg-[#f4f6f1] dark:bg-[#122820] text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="female">אישה</option>
                  <option value="male">גבר</option>
                </select>
              </div>

              <input
                type="text"
                value={editLookingFor}
                onChange={(e) => setEditLookingFor(e.target.value)}
                placeholder="מה מחפש/ת? (למשל: דייטים, חמשוש ספונטני)"
                className="w-full h-9 px-3 rounded-xl bg-[#f4f6f1] dark:bg-[#122820] text-xs font-semibold text-slate-900 dark:text-white"
              />

              <textarea
                rows={3}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                placeholder="כמה מילים עליך..."
                className="w-full p-3 rounded-xl bg-[#f4f6f1] dark:bg-[#122820] text-xs text-slate-900 dark:text-white resize-none"
              />

              <button
                type="submit"
                disabled={savingProfile}
                className="w-full h-10 rounded-xl bg-[#0f5e43] hover:bg-[#0a4632] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>{savingProfile ? 'שומר...' : 'שמור כרטיס'}</span>
              </button>
            </form>
            </div>
          </div>,
          document.body,
        )}

      {instagramModalOpen && (
        <InstagramDatingBuilderModal
          open={instagramModalOpen}
          cityHe={editCity}
          displayName={editName || myProfile?.displayName || ''}
          age={Number(editAge) >= 18 ? Number(editAge) : 18}
          onClose={() => setInstagramModalOpen(false)}
          onApply={handleApplyInstagramBuilder}
        />
      )}
    </div>
  );
}
